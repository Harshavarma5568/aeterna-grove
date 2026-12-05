import type { DB, Customer, Result } from '../domain/types';
import { createSeedDB } from '../domain/seed';
import { clone } from '../domain/util';
import { nextNormalStatus, placeOrder, updateDelivery, updateOrderStatus } from '../domain/orders';

export function unwrap<T>(r: Result<T>): { db: DB; value: T } {
  if (!r.ok) throw new Error(r.error);
  return { db: r.db, value: r.value };
}

// A small, controlled database: a straight referral chain a1 -> a2 -> ... -> aN (a1 is the root).
export function chainDB(n: number, holdDays = 0): DB {
  const db = clone(createSeedDB(new Date('2026-12-01T00:00:00.000Z')));
  const addr = db.customers[0].addresses[0];
  db.customers = Array.from({ length: n }, (_, i): Customer => ({
    id: `a${i + 1}`, name: `Test ${i + 1}`, email: `t${i + 1}@test.dev`, phone: `9000000${String(i + 1).padStart(3, '0')}`, referralCode: `T${i + 1}`,
    referrerId: i === 0 ? null : `a${i}`, registeredAt: '2026-01-01T00:00:00.000Z', status: 'ACTIVE', city: 'Test', isDemo: true,
    addresses: [{ ...addr, id: `ad${i}` }], prefs: { orderEmails: true, rewardAlerts: true, whatsapp: false },
  }));
  db.orders = []; db.txns = []; db.returns = []; db.withdrawals = []; db.notifications = []; db.stockLog = [];
  db.settings.rewards.holdDays = holdDays;
  return db;
}

export const ORDER_LINE = (db: DB) => [{ productId: db.products[0].id, sizeId: db.products[0].sizes[0].id, qty: 1 }];

export function placeFor(db: DB, customerId: string, redeemPoints = 0, at = '2026-02-01T00:00:00.000Z') {
  const c = db.customers.find((x) => x.id === customerId)!;
  return unwrap(placeOrder(db, { customerId, lines: ORDER_LINE(db), address: c.addresses[0], redeemPoints, paymentMethod: 'UPI' }, at));
}

// Advances an order along its normal path until it reaches `target` (default DELIVERED).
export function advance(db: DB, orderId: string, target = 'DELIVERED', at = '2026-02-02T00:00:00.000Z'): DB {
  let cur = db;
  for (let guard = 0; guard < 20; guard++) {
    const o = cur.orders.find((x) => x.id === orderId)!;
    if (o.status === target) return cur;
    if (o.status === 'PACKAGED') cur = unwrap(updateDelivery(cur, orderId, { method: 'OWN_TEAM' }, 't', at)).db;
    const nxt = nextNormalStatus(cur.orders.find((x) => x.id === orderId)!);
    if (!nxt) throw new Error(`stuck at ${o.status}`);
    cur = unwrap(updateOrderStatus(cur, orderId, nxt, 't', undefined, at)).db;
  }
  throw new Error('did not reach target');
}

export function deliver(db: DB, customerId: string) {
  const placed = placeFor(db, customerId);
  return { db: advance(placed.db, placed.value.id), orderId: placed.value.id };
}

export function giveAvailablePoints(db: DB, customerId: string, points: number, key = `grant:${customerId}:${points}:${db.txns.length}`): DB {
  const next = clone(db);
  next.txns.push({ id: `G${next.txns.length}`, customerId, type: 'REFERRAL_REWARD', points, inr: points, status: 'AVAILABLE', createdAt: '2026-01-02T00:00:00.000Z', description: 'Test grant', key });
  return next;
}
