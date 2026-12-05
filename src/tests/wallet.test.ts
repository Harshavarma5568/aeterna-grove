import { describe, expect, it } from 'vitest';
import { advanceWithdrawal, getRewardBalance, requestWithdrawal, reviewWithdrawal, validateWithdrawal } from '../domain/wallet';
import { maxRedeemablePoints, priceOrder } from '../domain/pricing';
import { placeOrder, updateOrderStatus, associateBatches, canTransition, requestReturn, adminNextStatuses } from '../domain/orders';
import { advance, chainDB, deliver, giveAvailablePoints, ORDER_LINE, placeFor, unwrap } from './helpers';
import { createSeedDB } from '../domain/seed';
import { calculateReferralRewards } from '../domain/referral';

const bank = { holder: 'Test Person', accountNumber: '123456789012', ifsc: 'DEMO0000001', bankName: 'Demo Bank' };
const withPoints = (n: number) => giveAvailablePoints(chainDB(3), 'a2', n);

describe('withdrawals', () => {
  it('₹499 fails', () => {
    expect(requestWithdrawal(withPoints(2000), 'a2', 499, bank).ok).toBe(false);
  });
  it('₹500 passes when the balance is there and reserves the points', () => {
    const r = unwrap(requestWithdrawal(withPoints(2000), 'a2', 500, bank));
    const b = getRewardBalance(r.db, 'a2');
    expect(b.available).toBe(1500);
    expect(b.reservedForWithdrawal).toBe(500);
    expect(r.value.status).toBe('PENDING_REVIEW');
  });
  it('above the configured maximum fails', () => {
    const db = withPoints(20000); db.settings.withdrawal.maxAmount = 3000;
    expect(validateWithdrawal(db, 'a2', 3001)).toContain('maximum');
    expect(requestWithdrawal(db, 'a2', 3001, bank).ok).toBe(false);
    expect(requestWithdrawal(db, 'a2', 3000, bank).ok).toBe(true);
  });
  it('above the available balance fails', () => {
    expect(requestWithdrawal(withPoints(700), 'a2', 800, bank).ok).toBe(false);
  });
  it('the same balance cannot be reserved twice', () => {
    const first = unwrap(requestWithdrawal(withPoints(700), 'a2', 600, bank));
    expect(requestWithdrawal(first.db, 'a2', 500, bank).ok).toBe(false);
  });
  it('a rejected request restores the reserved points', () => {
    const r = unwrap(requestWithdrawal(withPoints(2000), 'a2', 500, bank));
    const rej = unwrap(reviewWithdrawal(r.db, r.value.id, 'REJECT', 'Bank details unclear', 'finance'));
    expect(getRewardBalance(rej.db, 'a2').available).toBe(2000);
    expect(rej.value.status).toBe('REJECTED');
  });
  it('rejection needs a reason', () => {
    const r = unwrap(requestWithdrawal(withPoints(2000), 'a2', 500, bank));
    expect(reviewWithdrawal(r.db, r.value.id, 'REJECT', '', 'finance').ok).toBe(false);
  });
  it('completing a withdrawal updates the withdrawn balance', () => {
    const r = unwrap(requestWithdrawal(withPoints(2000), 'a2', 500, bank));
    const a = unwrap(reviewWithdrawal(r.db, r.value.id, 'APPROVE', '', 'finance'));
    const p = unwrap(advanceWithdrawal(a.db, r.value.id, 'PROCESSING', 'finance'));
    const c = unwrap(advanceWithdrawal(p.db, r.value.id, 'COMPLETED', 'finance'));
    const b = getRewardBalance(c.db, 'a2');
    expect(b.withdrawn).toBe(500);
    expect(b.reservedForWithdrawal).toBe(0);
    expect(b.available).toBe(1500);
  });
  it('duplicate processing is prevented', () => {
    const r = unwrap(requestWithdrawal(withPoints(2000), 'a2', 500, bank));
    expect(advanceWithdrawal(r.db, r.value.id, 'COMPLETED', 'finance').ok).toBe(false);
    const a = unwrap(reviewWithdrawal(r.db, r.value.id, 'APPROVE', '', 'finance'));
    expect(reviewWithdrawal(a.db, r.value.id, 'APPROVE', '', 'finance').ok).toBe(false);
    const p = unwrap(advanceWithdrawal(a.db, r.value.id, 'PROCESSING', 'finance'));
    expect(advanceWithdrawal(p.db, r.value.id, 'PROCESSING', 'finance').ok).toBe(false);
    const c = unwrap(advanceWithdrawal(p.db, r.value.id, 'COMPLETED', 'finance'));
    expect(advanceWithdrawal(c.db, r.value.id, 'COMPLETED', 'finance').ok).toBe(false);
    expect(reviewWithdrawal(c.db, r.value.id, 'REJECT', 'too late', 'finance').ok).toBe(false);
    expect(getRewardBalance(c.db, 'a2').withdrawn).toBe(500);
  });
  it('only a masked account number is stored', () => {
    const r = unwrap(requestWithdrawal(withPoints(2000), 'a2', 500, bank));
    expect(r.value.bank.accountMasked).toBe('XXXXXX9012');
    expect(JSON.stringify(r.db)).not.toContain('123456789012');
  });
  it('automatic approval is configurable and manual review stays available', () => {
    const db = withPoints(2000); db.settings.withdrawal.autoApprove = true; db.settings.withdrawal.autoApproveBelow = 600;
    expect(unwrap(requestWithdrawal(db, 'a2', 500, bank)).value.status).toBe('APPROVED');
    expect(unwrap(requestWithdrawal(db, 'a2', 800, bank)).value.status).toBe('PENDING_REVIEW');
  });
});

describe('partial redemption', () => {
  it('₹1,500 order with 600 points, redeem 300 -> pay 1,200 (delivery free)', () => {
    const db = withPoints(600);
    db.settings.redemption.maxPercentOfOrder = 100; db.settings.delivery.charge = 0;
    db.products[0].discountPct = 0; db.products[0].sizes[0].mrp = 1500; db.products[0].sizes[0].stock = 5;
    const p = priceOrder(db.settings, db.products, ORDER_LINE(db), 300, 600);
    expect(p.ok).toBe(true);
    expect(p.subtotal).toBe(1500);
    expect(p.payable).toBe(1200);
    const placed = placeFor(db, 'a2', 300);
    expect(placed.value.payable).toBe(1200);
    expect(getRewardBalance(placed.db, 'a2').available).toBe(300);
    expect(getRewardBalance(placed.db, 'a2').redeemedOnShopping).toBe(300);
  });
  it('cannot redeem more than the available points', () => {
    const db = withPoints(100); db.settings.redemption.maxPercentOfOrder = 100;
    expect(placeOrder(db, { customerId: 'a2', lines: ORDER_LINE(db), address: db.customers[1].addresses[0], redeemPoints: 150, paymentMethod: 'UPI' }).ok).toBe(false);
  });
  it('cannot redeem more than the order amount, or the configured share', () => {
    const db = withPoints(100000);
    const sub = priceOrder(db.settings, db.products, ORDER_LINE(db), 0, 0).subtotal;
    db.settings.redemption.maxPercentOfOrder = 100;
    expect(priceOrder(db.settings, db.products, ORDER_LINE(db), sub + 1, 100000).ok).toBe(false);
    db.settings.redemption.maxPercentOfOrder = 50;
    expect(priceOrder(db.settings, db.products, ORDER_LINE(db), Math.floor(sub * 0.5) + 1, 100000).ok).toBe(false);
    expect(priceOrder(db.settings, db.products, ORDER_LINE(db), Math.floor(sub * 0.5), 100000).ok).toBe(true);
    expect(maxRedeemablePoints(db.settings, 100000, sub)).toBe(Math.floor(sub * 0.5));
  });
  it('payable amount can never be negative and fractions are rejected', () => {
    const db = withPoints(100000); db.settings.redemption.maxPercentOfOrder = 100;
    const full = priceOrder(db.settings, db.products, ORDER_LINE(db), 0, 0).subtotal;
    const p = priceOrder(db.settings, db.products, ORDER_LINE(db), full, 100000);
    expect(p.payable).toBeGreaterThanOrEqual(0);
    expect(priceOrder(db.settings, db.products, ORDER_LINE(db), 1.5, 100000).ok).toBe(false);
    expect(priceOrder(db.settings, db.products, ORDER_LINE(db), -5, 100000).ok).toBe(false);
  });
  it('a cancelled order returns the redeemed points exactly once', () => {
    const db = withPoints(600);
    const placed = placeFor(db, 'a2', 100);
    expect(getRewardBalance(placed.db, 'a2').available).toBe(500);
    const c = unwrap(updateOrderStatus(placed.db, placed.value.id, 'CANCELLED', 'admin'));
    expect(getRewardBalance(c.db, 'a2').available).toBe(600);
    expect(updateOrderStatus(c.db, placed.value.id, 'CANCELLED', 'admin').ok).toBe(false);
  });
  it('placing the order records one redemption and reduces stock', () => {
    const db = withPoints(600);
    const before = db.products[0].sizes[0].stock;
    const placed = placeFor(db, 'a2', 100);
    expect(placed.db.txns.filter((t) => t.type === 'REDEMPTION')).toHaveLength(1);
    expect(placed.db.products[0].sizes[0].stock).toBe(before - 1);
  });
});

describe('orders', () => {
  it('status transitions are validated', () => {
    expect(canTransition('ORDER_PLACED', 'ORDER_CONFIRMED')).toBe(true);
    expect(canTransition('ORDER_PLACED', 'DELIVERED')).toBe(false);
    expect(canTransition('DELIVERED', 'CANCELLED')).toBe(false);
    expect(canTransition('RETURNED', 'DELIVERED')).toBe(false);
    const placed = placeFor(chainDB(2), 'a2');
    expect(updateOrderStatus(placed.db, placed.value.id, 'DELIVERED', 'admin').ok).toBe(false);
    expect(updateOrderStatus(placed.db, placed.value.id, 'RETURNED', 'admin').ok).toBe(false);
    expect(adminNextStatuses('DELIVERED')).toEqual([]);
  });
  it('batch associations appear on the order', () => {
    const placed = placeFor(chainDB(2), 'a2');
    const batch = placed.db.batches.find((b) => b.productId === placed.db.products[0].id)!;
    const r = unwrap(associateBatches(placed.db, placed.value.id, [batch.id], 'admin'));
    expect(r.db.orders[0].batchIds).toEqual([batch.id]);
    expect(associateBatches(placed.db, placed.value.id, ['nope'], 'admin').ok).toBe(false);
  });
  it('a return request does not automatically reverse rewards', () => {
    const d = deliver(chainDB(3), 'a3');
    const r = unwrap(requestReturn(d.db, d.orderId, 'a3', 'Damaged on arrival'));
    expect(r.db.txns.every((t) => t.status !== 'REVERSED')).toBe(true);
    expect(r.db.orders.find((o) => o.id === d.orderId)!.status).toBe('RETURN_REQUESTED');
  });
  it('cancelling before dispatch restores stock; after dispatch it is refused', () => {
    const placed = placeFor(chainDB(2), 'a2');
    const stock = placed.db.products[0].sizes[0].stock;
    const c = unwrap(updateOrderStatus(placed.db, placed.value.id, 'CANCELLED', 'admin'));
    expect(c.db.products[0].sizes[0].stock).toBe(stock + 1);
    const shipped = advance(placed.db, placed.value.id, 'DISPATCHED');
    expect(updateOrderStatus(shipped, placed.value.id, 'CANCELLED', 'admin').ok).toBe(false);
  });
  it('out-of-stock and empty carts are rejected', () => {
    const db = chainDB(2);
    db.products[0].sizes[0].stock = 0;
    expect(placeOrder(db, { customerId: 'a2', lines: ORDER_LINE(db), address: db.customers[1].addresses[0], redeemPoints: 0, paymentMethod: 'UPI' }).ok).toBe(false);
    expect(placeOrder(db, { customerId: 'a2', lines: [], address: db.customers[1].addresses[0], redeemPoints: 0, paymentMethod: 'UPI' }).ok).toBe(false);
  });
});

describe('seed data reconciles', () => {
  const db = createSeedDB(new Date('2026-12-01T00:00:00.000Z'));
  it('has the required demo volume', () => {
    expect(db.customers.length).toBeGreaterThanOrEqual(50);
    expect(db.products.length).toBeGreaterThanOrEqual(10);
    expect(db.orders.length).toBeGreaterThanOrEqual(20);
    expect(db.batches.length).toBeGreaterThanOrEqual(10);
    expect(db.withdrawals.length).toBeGreaterThanOrEqual(3);
    expect(db.returns.length).toBeGreaterThanOrEqual(2);
    expect(new Set(db.orders.map((o) => o.status)).size).toBeGreaterThanOrEqual(8);
  });
  it('contains a full 32-generation chain', () => {
    let depth = 0; let cur = db.customers.find((c) => c.id === 'c033')!;
    while (cur.referrerId) { cur = db.customers.find((c) => c.id === cur.referrerId)!; depth++; }
    expect(depth).toBe(32);
  });
  it('every reward transaction traces to a delivered order and matches the reward table', () => {
    const rewards = db.txns.filter((t) => t.type === 'REFERRAL_REWARD');
    expect(rewards.length).toBeGreaterThan(30);
    for (const t of rewards) {
      const o = db.orders.find((x) => x.id === t.orderId)!;
      expect(o.deliveredAt !== undefined).toBe(true);
      expect(t.points).toBe(db.settings.rewards.generationRewards[(t.generation as number) - 1]);
    }
    expect(new Set(rewards.map((t) => t.key)).size).toBe(rewards.length);
  });
  it('each delivered order is fully rewarded according to the table', () => {
    for (const o of db.orders.filter((x) => x.deliveredAt)) {
      const calc = calculateReferralRewards({ ...db, orders: db.orders.map((x) => (x.id === o.id ? { ...x, status: 'DELIVERED' } : x)) }, o.id);
      const paid = db.txns.filter((t) => t.orderId === o.id && t.type === 'REFERRAL_REWARD').reduce((n, t) => n + t.points, 0);
      expect(paid).toBe(calc.total);
    }
  });
  it('root wallet figures are derived from ledger rows', () => {
    const b = getRewardBalance(db, 'c001');
    expect(b.available).toBeGreaterThan(500);
    expect(b.withdrawn).toBe(500);
    expect(b.reservedForWithdrawal).toBe(500);
    expect(b.redeemedOnShopping).toBe(350);
  });
});
