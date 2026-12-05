import type { Address, DB, DeliveryInfo, Order, OrderStatus, Result, ReturnRequest, RewardAction } from './types';
import { addHours, clone, fail, nextId, nowISO, notify, ok } from './util';
import { priceOrder, type CartLineInput } from './pricing';
import { creditReferralRewards, lockRewardsForOrder, reverseReferralRewards, unlockRewardsForOrder } from './referral';
import { getRewardBalance, releaseMaturedRewards } from './wallet';

export const ORDER_FLOW: Record<OrderStatus, OrderStatus[]> = {
  ORDER_PLACED: ['ORDER_CONFIRMED', 'CANCELLED'],
  ORDER_CONFIRMED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['QUALITY_CHECK', 'CANCELLED'],
  QUALITY_CHECK: ['PACKAGED', 'CANCELLED'],
  PACKAGED: ['DISPATCHED', 'CANCELLED'],
  DISPATCHED: ['IN_TRANSIT', 'OUT_FOR_DELIVERY'],
  IN_TRANSIT: ['OUT_FOR_DELIVERY', 'DELIVERED'],
  OUT_FOR_DELIVERY: ['DELIVERED'],
  DELIVERED: ['RETURN_REQUESTED'],
  RETURN_REQUESTED: ['RETURNED', 'DELIVERED'],
  CANCELLED: [], RETURNED: [],
};
export const canTransition = (from: OrderStatus, to: OrderStatus) => ORDER_FLOW[from].includes(to);
// Statuses an admin may pick directly. Return outcomes go through decideReturn so rewards are handled deliberately.
export const adminNextStatuses = (from: OrderStatus): OrderStatus[] => ORDER_FLOW[from].filter((s) => s !== 'RETURN_REQUESTED' && s !== 'RETURNED' && !(from === 'RETURN_REQUESTED' && s === 'DELIVERED'));
export const STATUS_LABEL = (s: string) => s.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase());

export interface PlaceOrderInput { customerId: string; lines: CartLineInput[]; address: Address; redeemPoints: number; paymentMethod: string; }

export function placeOrder(db: DB, input: PlaceOrderInput, at: string = nowISO()): Result<Order> {
  const next = clone(db);
  const customer = next.customers.find((c) => c.id === input.customerId);
  if (!customer) return fail('Please sign in to place an order.');
  releaseMaturedRewards(next, at);
  const available = getRewardBalance(next, customer.id).available;
  const price = priceOrder(next.settings, next.products, input.lines, input.redeemPoints, available);
  if (!price.ok) return fail(price.error ?? 'Could not price this order.');
  if (!input.address?.line1?.trim() || !/^\d{6}$/.test(input.address.pincode)) return fail('Enter a complete delivery address with a 6-digit pincode.');
  const id = nextId(next, 'order', 'O-', 5);
  const number = `AG-${100000 + (next.counters.order ?? 0)}`;
  for (const it of price.items) {
    const s = next.products.find((p) => p.id === it.productId)!.sizes.find((x) => x.id === it.sizeId)!;
    s.stock -= it.qty;
    next.stockLog.unshift({ id: nextId(next, 'stock', 'SL-', 5), productId: it.productId, sizeId: it.sizeId, delta: -it.qty, reason: `Order ${number}`, type: 'ORDER', by: 'system', at });
  }
  const order: Order = {
    id, number, customerId: customer.id, items: price.items, address: input.address, subtotal: price.subtotal, mrpTotal: price.mrpTotal, discount: price.discount,
    deliveryCharge: price.deliveryCharge, redeemedPoints: price.redeemPoints, redeemedAmount: price.redeemAmount, payable: price.payable,
    paymentMethod: input.paymentMethod, paymentStatus: input.paymentMethod === 'COD' && price.payable > 0 ? 'DEMO_COD_PENDING' : 'DEMO_PAID',
    status: 'ORDER_PLACED', delivery: { method: 'UNASSIGNED' }, batchIds: [], createdAt: at,
    timeline: [{ at, status: 'ORDER_PLACED', note: 'Order placed (demo payment)', by: 'customer' }],
  };
  next.orders.unshift(order);
  if (price.redeemPoints > 0) {
    // One redemption entry per order: the key blocks a second redemption for the same order.
    next.txns.push({ id: nextId(next, 'txn', 'TX-', 6), customerId: customer.id, type: 'REDEMPTION', orderId: id, points: -price.redeemPoints, inr: -price.redeemAmount, status: 'AVAILABLE', createdAt: at, description: `Points redeemed on order ${number}`, key: `redeem:${id}` });
  }
  notify(next, customer.id, 'Order placed', `Order ${number} is placed. We will confirm it shortly.`, at);
  return ok(next, order);
}

export function updateOrderStatus(db: DB, orderId: string, to: OrderStatus, by: string, note?: string, at: string = nowISO(), internal = false): Result<Order> {
  const cur = db.orders.find((o) => o.id === orderId);
  if (!cur) return fail('Order not found.');
  if (!canTransition(cur.status, to)) return fail(`An order cannot move from ${STATUS_LABEL(cur.status)} to ${STATUS_LABEL(to)}.`);
  if (!internal && (to === 'RETURN_REQUESTED' || to === 'RETURNED' || (cur.status === 'RETURN_REQUESTED' && to === 'DELIVERED'))) return fail('Return outcomes are handled from the returns review.');
  let next = clone(db);
  const o = next.orders.find((x) => x.id === orderId)!;
  o.status = to;
  o.timeline.push({ at, status: to, note, by });
  if (to === 'DISPATCHED') o.delivery.dispatchDate = o.delivery.dispatchDate ?? at;
  if (to === 'CANCELLED') {
    for (const it of o.items) {
      next.products.find((p) => p.id === it.productId)!.sizes.find((s) => s.id === it.sizeId)!.stock += it.qty;
      next.stockLog.unshift({ id: nextId(next, 'stock', 'SL-', 5), productId: it.productId, sizeId: it.sizeId, delta: it.qty, reason: `Cancelled ${o.number}`, type: 'CANCEL', by, at });
    }
    const refundKey = `refund:${o.id}`;
    if (o.redeemedPoints > 0 && !next.txns.some((t) => t.key === refundKey)) {
      next.txns.push({ id: nextId(next, 'txn', 'TX-', 6), customerId: o.customerId, type: 'REDEMPTION_REFUND', orderId: o.id, points: o.redeemedPoints, inr: o.redeemedAmount, status: 'AVAILABLE', createdAt: at, description: `Points returned for cancelled order ${o.number}`, key: refundKey });
    }
    notify(next, o.customerId, 'Order cancelled', `Order ${o.number} was cancelled.`, at);
  }
  if (to === 'DELIVERED' && !o.deliveredAt) {
    o.deliveredAt = at;
    const credited = creditReferralRewards(next, o.id, at);
    if (credited.ok) next = credited.db;
    notify(next, o.customerId, 'Order delivered', `Order ${o.number} was delivered. Thank you!`, at);
  }
  return ok(next, next.orders.find((x) => x.id === orderId)!);
}

// Moves an order forward along its normal path (used by the demo "advance" button and by seed data).
export function nextNormalStatus(o: Order): OrderStatus | null {
  const opts = adminNextStatuses(o.status).filter((s) => s !== 'CANCELLED');
  if (!opts.length) return null;
  if (o.status === 'DISPATCHED' && o.delivery.method === 'OWN_TEAM') return 'OUT_FOR_DELIVERY';
  return opts[0];
}

export function updateDelivery(db: DB, orderId: string, patch: Partial<DeliveryInfo>, by: string, at: string = nowISO()): Result<Order> {
  const next = clone(db);
  const o = next.orders.find((x) => x.id === orderId);
  if (!o) return fail('Order not found.');
  if (patch.method === 'COURIER' && !(patch.courier ?? o.delivery.courier)) return fail('Enter the courier company.');
  if (patch.trackingUrl && !/^https?:\/\//.test(patch.trackingUrl)) return fail('Tracking URL must start with http:// or https://');
  o.delivery = { ...o.delivery, ...patch };
  if (patch.method === 'OWN_TEAM') { o.delivery.courier = undefined; o.delivery.trackingNumber = undefined; o.delivery.trackingUrl = undefined; }
  o.timeline.push({ at, status: o.status, note: `Delivery updated: ${o.delivery.method === 'COURIER' ? `courier ${o.delivery.courier ?? ''}` : o.delivery.method === 'OWN_TEAM' ? 'own delivery team' : 'unassigned'}`, by });
  return ok(next, o);
}

export function associateBatches(db: DB, orderId: string, batchIds: string[], by: string, at: string = nowISO()): Result<Order> {
  const next = clone(db);
  const o = next.orders.find((x) => x.id === orderId);
  if (!o) return fail('Order not found.');
  if (batchIds.some((id) => !next.batches.some((b) => b.id === id))) return fail('One of the selected batches does not exist.');
  o.batchIds = Array.from(new Set(batchIds));
  o.timeline.push({ at, status: o.status, note: `Batches linked: ${o.batchIds.map((id) => next.batches.find((b) => b.id === id)?.batchNo).join(', ') || 'none'}`, by });
  return ok(next, o);
}

export function requestReturn(db: DB, orderId: string, customerId: string, reason: string, at: string = nowISO()): Result<ReturnRequest> {
  const cur = db.orders.find((o) => o.id === orderId);
  if (!cur || cur.customerId !== customerId) return fail('Order not found.');
  if (cur.status !== 'DELIVERED') return fail('Only delivered orders can be returned.');
  if (reason.trim().length < 5) return fail('Please describe the reason for the return.');
  const next = clone(db);
  const o = next.orders.find((x) => x.id === orderId)!;
  const rr: ReturnRequest = { id: nextId(next, 'return', 'RT-', 4), orderId, customerId, reason: reason.trim(), requestedAt: at, status: 'REQUESTED' };
  next.returns.unshift(rr);
  o.status = 'RETURN_REQUESTED'; o.returnId = rr.id;
  o.timeline.push({ at, status: 'RETURN_REQUESTED', note: reason.trim(), by: 'customer' });
  // A request alone never reverses rewards. Optionally it only freezes them while an admin reviews (CONFIRM with client).
  if (next.settings.rewards.lockOnReturnRequest) lockRewardsForOrder(next, orderId);
  return ok(next, rr);
}

export interface ReturnDecision { approve: boolean; reason: string; rewardAction?: RewardAction; partialPct?: number; }

export function decideReturn(db: DB, returnId: string, d: ReturnDecision, by: string, at: string = nowISO()): Result<ReturnRequest> {
  const cur = db.returns.find((r) => r.id === returnId);
  if (!cur) return fail('Return request not found.');
  if (cur.status !== 'REQUESTED') return fail('This return has already been decided.');
  if (d.reason.trim().length < 3) return fail('Record a reason for your decision.');
  if (d.approve && !d.rewardAction) return fail('Choose what happens to the related rewards.');
  let next = clone(db);
  const rr = next.returns.find((r) => r.id === returnId)!;
  const o = next.orders.find((x) => x.id === rr.orderId)!;
  rr.decision = { at, by, reason: d.reason.trim(), rewardAction: d.approve ? d.rewardAction : undefined, partialPct: d.partialPct };
  if (!d.approve) {
    rr.status = 'REJECTED'; o.status = 'DELIVERED';
    o.timeline.push({ at, status: 'DELIVERED', note: `Return rejected: ${d.reason.trim()}`, by });
    unlockRewardsForOrder(next, o.id, at); // rewards stay exactly as they were
    notify(next, o.customerId, 'Return request rejected', `Your return for ${o.number} was not approved. ${d.reason.trim()}`, at);
    return ok(next, rr);
  }
  rr.status = 'APPROVED'; o.status = 'RETURNED';
  o.timeline.push({ at, status: 'RETURNED', note: `Return approved: ${d.reason.trim()}`, by });
  unlockRewardsForOrder(next, o.id, at);
  if (d.rewardAction === 'REVERSE_ALL' || d.rewardAction === 'PARTIAL') {
    const rev = reverseReferralRewards(next, o.id, { mode: d.rewardAction, partialPct: d.partialPct, reason: d.reason, by }, at);
    if (!rev.ok) return fail(rev.error);
    next = rev.db;
  }
  notify(next, o.customerId, 'Return approved', `Your return for ${o.number} was approved.`, at);
  return ok(next, next.returns.find((r) => r.id === returnId)!);
}
