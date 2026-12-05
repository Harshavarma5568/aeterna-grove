import type { Customer, DB, Result, RewardAction, WalletTxn } from './types';
import { addDays, clone, fail, nextId, nowISO, notify, ok } from './util';
export { getRewardBalance } from './wallet';

export const getCustomer = (db: DB, id: string) => db.customers.find((c) => c.id === id);

export function getDirectReferrals(db: DB, customerId: string): Customer[] {
  return db.customers.filter((c) => c.referrerId === customerId);
}

// Ancestors in order: index 0 is the direct referrer (generation 1). Cycle-safe.
export function getReferralAncestors(db: DB, customerId: string, maxDepth: number = db.settings.rewards.depth): Customer[] {
  const out: Customer[] = [];
  const seen = new Set<string>([customerId]);
  let cur = getCustomer(db, customerId);
  while (cur?.referrerId && out.length < maxDepth) {
    const parent = getCustomer(db, cur.referrerId);
    if (!parent || seen.has(parent.id)) break;
    out.push(parent); seen.add(parent.id); cur = parent;
  }
  return out;
}

// Which generation `ancestorId` is, counted up from `customerId`. null when not an ancestor within the cap.
export function getReferralGeneration(db: DB, customerId: string, ancestorId: string): number | null {
  const i = getReferralAncestors(db, customerId, 32).findIndex((a) => a.id === ancestorId);
  return i === -1 ? null : i + 1;
}

export function getDescendants(db: DB, customerId: string, maxDepth = 32): { customer: Customer; generation: number }[] {
  const byRef = new Map<string, Customer[]>();
  for (const c of db.customers) if (c.referrerId) (byRef.get(c.referrerId) ?? byRef.set(c.referrerId, []).get(c.referrerId)!).push(c);
  const out: { customer: Customer; generation: number }[] = [];
  let level = [customerId];
  for (let g = 1; g <= maxDepth && level.length; g++) {
    const nxt: string[] = [];
    for (const id of level) for (const c of byRef.get(id) ?? []) { out.push({ customer: c, generation: g }); nxt.push(c.id); }
    level = nxt;
  }
  return out;
}

export const rewardForGeneration = (db: DB, generation: number): number => {
  const r = db.settings.rewards;
  return generation >= 1 && generation <= r.depth ? Math.max(0, r.generationRewards[generation - 1] ?? 0) : 0;
};

export interface RewardLine { beneficiaryId: string; generation: number; points: number; inr: number; }
export interface RewardCalc { orderId: string; eligible: boolean; reason?: string; rewards: RewardLine[]; total: number; }

export function calculateReferralRewards(db: DB, orderId: string): RewardCalc {
  const none = (reason: string): RewardCalc => ({ orderId, eligible: false, reason, rewards: [], total: 0 });
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) return none('Order not found.');
  if (order.status !== 'DELIVERED') return none('Rewards are only calculated for delivered orders.');
  if (order.subtotal < db.settings.rewards.minOrderValue) return none(`Order is below the minimum qualifying value of ₹${db.settings.rewards.minOrderValue}.`);
  const rewards = getReferralAncestors(db, order.customerId).map((a, i) => {
    const points = rewardForGeneration(db, i + 1);
    return { beneficiaryId: a.id, generation: i + 1, points, inr: points * db.settings.rewards.conversionRate };
  }).filter((r) => r.points > 0);
  return { orderId, eligible: true, rewards, total: rewards.reduce((n, r) => n + r.points, 0) };
}

export function creditReferralRewards(db: DB, orderId: string, at: string = nowISO()): Result<{ credited: WalletTxn[]; skipped: string[]; reason?: string }> {
  const calc = calculateReferralRewards(db, orderId);
  if (!calc.eligible) return ok(db, { credited: [], skipped: [], reason: calc.reason });
  const next = clone(db);
  const order = next.orders.find((o) => o.id === orderId)!;
  const credited: WalletTxn[] = [];
  const skipped: string[] = [];
  const hold = next.settings.rewards.holdDays;
  for (const r of calc.rewards) {
    const key = `${orderId}:${r.beneficiaryId}`; // one reward per order and beneficiary, ever
    if (next.txns.some((t) => t.key === key)) { skipped.push(r.beneficiaryId); continue; }
    const availableAt = addDays(order.deliveredAt ?? at, hold);
    const txn: WalletTxn = {
      id: nextId(next, 'txn', 'TX-', 6), customerId: r.beneficiaryId, type: 'REFERRAL_REWARD', orderId, sourceCustomerId: order.customerId,
      generation: r.generation, points: r.points, inr: r.inr, status: hold > 0 && availableAt > at ? 'PENDING' : 'AVAILABLE',
      createdAt: at, availableAt: hold > 0 ? availableAt : undefined, key,
      description: `Generation ${r.generation} reward for order ${order.number}`,
    };
    next.txns.push(txn); credited.push(txn);
    notify(next, r.beneficiaryId, 'Referral reward earned', `${r.points} points (₹${r.inr}) from a delivered order in your referral network.`, at);
  }
  return ok(next, { credited, skipped });
}

export function lockRewardsForOrder(db: DB, orderId: string): number {
  let n = 0;
  for (const t of db.txns) if (t.orderId === orderId && t.type === 'REFERRAL_REWARD' && (t.status === 'AVAILABLE' || t.status === 'PENDING')) { t.lockedFrom = t.status; t.status = 'LOCKED'; n++; }
  return n;
}
export function unlockRewardsForOrder(db: DB, orderId: string, at: string = nowISO()): number {
  let n = 0;
  for (const t of db.txns) if (t.orderId === orderId && t.type === 'REFERRAL_REWARD' && t.status === 'LOCKED') {
    t.status = t.lockedFrom === 'PENDING' && t.availableAt && t.availableAt > at ? 'PENDING' : 'AVAILABLE'; t.lockedFrom = undefined; n++;
  }
  return n;
}

export interface ReversalOptions { mode?: Exclude<RewardAction, 'RETAIN'>; partialPct?: number; reason?: string; by?: string; }

// Reverses (fully or partly) the rewards credited for one order. Never called automatically by a return request.
export function reverseReferralRewards(db: DB, orderId: string, opts: ReversalOptions = {}, at: string = nowISO()): Result<{ affected: number; points: number }> {
  const mode = opts.mode ?? 'REVERSE_ALL';
  if (mode === 'PARTIAL' && !(opts.partialPct && opts.partialPct > 0 && opts.partialPct < 100)) return fail('Enter a partial adjustment between 1% and 99%.');
  const next = clone(db);
  const rows = next.txns.filter((t) => t.orderId === orderId && t.type === 'REFERRAL_REWARD' && t.status !== 'REVERSED');
  let points = 0;
  for (const t of rows) {
    if (mode === 'REVERSE_ALL') {
      for (const a of next.txns) if (a.type === 'ADJUSTMENT' && a.refTxnId === t.id && a.status === 'AVAILABLE') a.status = 'REVERSED'; // void earlier partial adjustments
      points += t.points; t.status = 'REVERSED';
    } else {
      const cut = Math.round((t.points * (opts.partialPct as number)) / 100);
      if (cut <= 0) continue;
      points += cut;
      next.txns.push({ id: nextId(next, 'txn', 'TX-', 6), customerId: t.customerId, type: 'ADJUSTMENT', orderId, generation: t.generation, points: -cut, inr: -cut * next.settings.rewards.conversionRate, status: 'AVAILABLE', createdAt: at, refTxnId: t.id, description: `Partial reward adjustment (${opts.partialPct}%) for returned order. ${opts.reason ?? ''}`.trim(), key: `adj:${orderId}:${t.id}:${next.txns.length}` });
    }
    notify(next, t.customerId, 'Referral reward adjusted', `A reward from order ${next.orders.find((o) => o.id === orderId)?.number ?? orderId} was ${mode === 'REVERSE_ALL' ? 'reversed' : 'partly adjusted'} after a return.`, at);
  }
  return ok(next, { affected: rows.length, points });
}

export function getReferralStatistics(db: DB, customerId: string) {
  const desc = getDescendants(db, customerId, db.settings.rewards.depth);
  const byGeneration: number[] = Array.from({ length: db.settings.rewards.depth + 1 }, () => 0);
  for (const d of desc) byGeneration[d.generation]++;
  const earned = db.txns.filter((t) => t.customerId === customerId && t.type === 'REFERRAL_REWARD' && t.status !== 'REVERSED').reduce((n, t) => n + t.points, 0);
  return { directReferrals: getDirectReferrals(db, customerId).length, networkSize: desc.length, byGeneration, deepestGeneration: desc.reduce((m, d) => Math.max(m, d.generation), 0), pointsEarned: earned };
}

export const referralStatus = (db: DB, customerId: string): 'BUYER' | 'REGISTERED' =>
  db.orders.some((o) => o.customerId === customerId && o.status === 'DELIVERED') ? 'BUYER' : 'REGISTERED';
