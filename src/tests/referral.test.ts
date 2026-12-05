import { describe, expect, it } from 'vitest';
import { calculateReferralRewards, creditReferralRewards, getReferralAncestors, getReferralGeneration, getReferralStatistics, getDirectReferrals, reverseReferralRewards } from '../domain/referral';
import { getRewardBalance } from '../domain/wallet';
import { decideReturn, requestReturn, updateOrderStatus } from '../domain/orders';
import { advance, chainDB, deliver, placeFor, unwrap } from './helpers';

const pts = (db: ReturnType<typeof chainDB>, id: string) => getRewardBalance(db, id).available;

describe('referral rewards', () => {
  it('1: A refers B, B buys -> A gets 100', () => {
    const { db } = deliver(chainDB(2), 'a2');
    expect(pts(db, 'a1')).toBe(100);
  });
  it('2: A>B>C>D, D buys -> C 100, B 50, A 25', () => {
    const { db } = deliver(chainDB(4), 'a4');
    expect([pts(db, 'a3'), pts(db, 'a2'), pts(db, 'a1')]).toEqual([100, 50, 25]);
  });
  it('3: six-person chain, F buys -> 100, 50, 25, 10, 10', () => {
    const { db } = deliver(chainDB(6), 'a6');
    expect([pts(db, 'a5'), pts(db, 'a4'), pts(db, 'a3'), pts(db, 'a2'), pts(db, 'a1')]).toEqual([100, 50, 25, 10, 10]);
  });
  it('4: a full 32-generation ancestry pays 465 in total', () => {
    const base = chainDB(33);
    expect(getReferralAncestors(base, 'a33')).toHaveLength(32);
    const { db } = deliver(base, 'a33');
    const total = db.customers.reduce((n, c) => n + pts(db, c.id), 0);
    expect(total).toBe(465);
    expect(pts(db, 'a1')).toBe(10);
    expect(getReferralGeneration(db, 'a33', 'a1')).toBe(32);
  });
  it('4b: nothing is paid beyond generation 32', () => {
    const { db } = deliver(chainDB(35), 'a35');
    expect(pts(db, 'a1')).toBe(0);
    expect(pts(db, 'a2')).toBe(0);
    expect(pts(db, 'a3')).toBe(10);
    expect(db.customers.reduce((n, c) => n + pts(db, c.id), 0)).toBe(465);
  });
  it('5: only three ancestors exist -> only three are paid', () => {
    const { db } = deliver(chainDB(4), 'a4');
    expect(db.txns.filter((t) => t.type === 'REFERRAL_REWARD')).toHaveLength(3);
  });
  it('5b: no referrer means no rewards and no invented ancestors', () => {
    const { db } = deliver(chainDB(3), 'a1');
    expect(db.txns).toHaveLength(0);
  });
  it('6: crediting the same order twice never duplicates', () => {
    const { db, orderId } = deliver(chainDB(4), 'a4');
    const again = unwrap(creditReferralRewards(db, orderId));
    expect(again.value.credited).toHaveLength(0);
    expect(again.value.skipped).toHaveLength(3);
    const third = unwrap(creditReferralRewards(again.db, orderId));
    expect(third.db.txns.filter((t) => t.type === 'REFERRAL_REWARD')).toHaveLength(3);
  });
  it('7: a placed (undelivered) order earns nothing', () => {
    const placed = placeFor(chainDB(4), 'a4');
    expect(calculateReferralRewards(placed.db, placed.value.id).eligible).toBe(false);
    const c = unwrap(creditReferralRewards(placed.db, placed.value.id));
    expect(c.db.txns).toHaveLength(0);
    const mid = advance(placed.db, placed.value.id, 'OUT_FOR_DELIVERY');
    expect(mid.txns).toHaveLength(0);
  });
  it('8: delivery credits rewards exactly once', () => {
    const placed = placeFor(chainDB(4), 'a4');
    const delivered = advance(placed.db, placed.value.id);
    expect(delivered.txns).toHaveLength(3);
    const second = updateOrderStatus(delivered, placed.value.id, 'DELIVERED', 'admin');
    expect(second.ok).toBe(false);
    expect(delivered.txns).toHaveLength(3);
  });
  it('registration alone and login never create rewards', () => {
    expect(chainDB(5).txns).toHaveLength(0);
  });
  it('a hold period keeps new rewards pending until they mature', () => {
    const { db } = deliver(chainDB(2, 3), 'a2');
    const b = getRewardBalance(db, 'a1');
    expect(b.pending).toBe(100);
    expect(b.available).toBe(0);
  });
  it('9: approving a return with reversal reverses the related rewards', () => {
    const { db, orderId } = deliver(chainDB(4), 'a4');
    const rq = unwrap(requestReturn(db, orderId, 'a4', 'Damaged on arrival'));
    const dec = unwrap(decideReturn(rq.db, rq.value.id, { approve: true, reason: 'Confirmed', rewardAction: 'REVERSE_ALL' }, 'admin'));
    expect(dec.db.orders.find((o) => o.id === orderId)!.status).toBe('RETURNED');
    expect(dec.db.txns.filter((t) => t.type === 'REFERRAL_REWARD').every((t) => t.status === 'REVERSED')).toBe(true);
    expect([pts(dec.db, 'a3'), pts(dec.db, 'a2'), pts(dec.db, 'a1')]).toEqual([0, 0, 0]);
    expect(getRewardBalance(dec.db, 'a3').reversed).toBe(100);
  });
  it('9b: approving a return but retaining rewards leaves them intact', () => {
    const { db, orderId } = deliver(chainDB(4), 'a4');
    const rq = unwrap(requestReturn(db, orderId, 'a4', 'Changed my mind'));
    const dec = unwrap(decideReturn(rq.db, rq.value.id, { approve: true, reason: 'Goodwill', rewardAction: 'RETAIN' }, 'admin'));
    expect([pts(dec.db, 'a3'), pts(dec.db, 'a2'), pts(dec.db, 'a1')]).toEqual([100, 50, 25]);
  });
  it('9c: partial adjustment reduces rewards by the chosen share', () => {
    const { db, orderId } = deliver(chainDB(4), 'a4');
    const rq = unwrap(requestReturn(db, orderId, 'a4', 'One bottle leaked'));
    const dec = unwrap(decideReturn(rq.db, rq.value.id, { approve: true, reason: 'Partial', rewardAction: 'PARTIAL', partialPct: 50 }, 'admin'));
    expect([pts(dec.db, 'a3'), pts(dec.db, 'a2'), pts(dec.db, 'a1')]).toEqual([50, 25, 12]); // 25 points: 50% cut = 12.5, rounded half up to 13, leaving 12
    expect(dec.db.returns[0].decision?.rewardAction).toBe('PARTIAL');
  });
  it('10: rejecting a return leaves rewards unchanged', () => {
    const { db, orderId } = deliver(chainDB(4), 'a4');
    const rq = unwrap(requestReturn(db, orderId, 'a4', 'Not satisfied'));
    const dec = unwrap(decideReturn(rq.db, rq.value.id, { approve: false, reason: 'Product was as described' }, 'admin'));
    expect(dec.db.orders.find((o) => o.id === orderId)!.status).toBe('DELIVERED');
    expect([pts(dec.db, 'a3'), pts(dec.db, 'a2'), pts(dec.db, 'a1')]).toEqual([100, 50, 25]);
  });
  it('a return request alone does not reverse rewards (they are only frozen, if configured)', () => {
    const { db, orderId } = deliver(chainDB(4), 'a4');
    const rq = unwrap(requestReturn(db, orderId, 'a4', 'Wrong size sent'));
    expect(rq.db.txns.some((t) => t.status === 'REVERSED')).toBe(false);
    expect(getRewardBalance(rq.db, 'a3').locked).toBe(100);
    const off = chainDB(4); off.settings.rewards.lockOnReturnRequest = false;
    const d2 = deliver(off, 'a4');
    const r2 = unwrap(requestReturn(d2.db, d2.orderId, 'a4', 'Wrong size sent'));
    expect(pts(r2.db, 'a3')).toBe(100);
  });
  it('direct returns need a decision: deciding twice fails', () => {
    const { db, orderId } = deliver(chainDB(3), 'a3');
    const rq = unwrap(requestReturn(db, orderId, 'a3', 'Damaged bottle'));
    const d1 = unwrap(decideReturn(rq.db, rq.value.id, { approve: false, reason: 'No damage seen' }, 'admin'));
    expect(decideReturn(d1.db, rq.value.id, { approve: true, reason: 'x y z', rewardAction: 'RETAIN' }, 'admin').ok).toBe(false);
  });
  it('only delivered orders can be returned', () => {
    const placed = placeFor(chainDB(3), 'a3');
    expect(requestReturn(placed.db, placed.value.id, 'a3', 'Changed my mind').ok).toBe(false);
  });
  it('reward changes apply to future orders only', () => {
    const first = deliver(chainDB(3), 'a3');
    const edited = JSON.parse(JSON.stringify(first.db)) as typeof first.db;
    edited.settings.rewards.generationRewards[0] = 200;
    const second = deliver(edited, 'a3');
    expect(pts(second.db, 'a2')).toBe(100 + 200);
  });
  it('minimum order value is configurable', () => {
    const base = chainDB(3); base.settings.rewards.minOrderValue = 100000;
    const { db } = deliver(base, 'a3');
    expect(db.txns).toHaveLength(0);
  });
  it('statistics, direct referrals and ancestry agree', () => {
    const db = chainDB(5);
    db.customers.push({ ...db.customers[1], id: 'x1', referrerId: 'a2', referralCode: 'X1', email: 'x1@t.dev', phone: '9111111111' });
    expect(getDirectReferrals(db, 'a2').map((c) => c.id).sort()).toEqual(['a3', 'x1']);
    const s = getReferralStatistics(db, 'a1');
    expect(s.directReferrals).toBe(1);
    expect(s.networkSize).toBe(5);
    expect(s.byGeneration[1]).toBe(1);
    expect(getReferralGeneration(db, 'a5', 'a2')).toBe(3);
    expect(getReferralGeneration(db, 'a2', 'a5')).toBe(null);
  });
  it('reverseReferralRewards works on its own and rejects a bad partial percentage', () => {
    const { db, orderId } = deliver(chainDB(3), 'a3');
    expect(reverseReferralRewards(db, orderId, { mode: 'PARTIAL', partialPct: 0 }).ok).toBe(false);
    const r = unwrap(reverseReferralRewards(db, orderId));
    expect(r.value.points).toBe(150);
  });
});
