import type { AuditEntry, DB, Result, Withdrawal, WalletTxn } from './types';
import { addDays, clone, fail, nextId, nowISO, notify, ok } from './util';

export interface WalletSummary {
  totalEarned: number; available: number; pending: number; locked: number; withdrawn: number;
  reservedForWithdrawal: number; reversed: number; redeemedOnShopping: number; balanceInr: number;
}

const sum = (a: WalletTxn[]) => a.reduce((n, t) => n + t.points, 0);
const neg = (n: number) => (n === 0 ? 0 : -n); // avoids -0 in displayed balances

// Every figure is derived from ledger rows. Nothing here is stored or edited directly.
export function getRewardBalance(db: DB, customerId: string): WalletSummary {
  const t = db.txns.filter((x) => x.customerId === customerId);
  const rewards = t.filter((x) => x.type === 'REFERRAL_REWARD');
  const available =
    sum(rewards.filter((x) => x.status === 'AVAILABLE')) +
    sum(t.filter((x) => x.type === 'ADJUSTMENT' && x.status === 'AVAILABLE')) +
    sum(t.filter((x) => (x.type === 'REDEMPTION' || x.type === 'REDEMPTION_REFUND') && x.status === 'AVAILABLE')) +
    sum(t.filter((x) => x.type === 'WITHDRAWAL' && (x.status === 'WITHDRAWAL_REQUESTED' || x.status === 'WITHDRAWN')));
  const redeemed = neg(sum(t.filter((x) => (x.type === 'REDEMPTION' || x.type === 'REDEMPTION_REFUND') && x.status === 'AVAILABLE')));
  return {
    totalEarned: sum(rewards.filter((x) => x.status !== 'REVERSED')) + sum(t.filter((x) => x.type === 'ADJUSTMENT' && x.status === 'AVAILABLE' && x.points < 0)),
    available, pending: sum(rewards.filter((x) => x.status === 'PENDING')), locked: sum(rewards.filter((x) => x.status === 'LOCKED')),
    withdrawn: neg(sum(t.filter((x) => x.type === 'WITHDRAWAL' && x.status === 'WITHDRAWN'))),
    reservedForWithdrawal: neg(sum(t.filter((x) => x.type === 'WITHDRAWAL' && x.status === 'WITHDRAWAL_REQUESTED'))),
    reversed: sum(rewards.filter((x) => x.status === 'REVERSED')),
    redeemedOnShopping: redeemed,
    balanceInr: available * db.settings.rewards.conversionRate,
  };
}

// Pending rewards become spendable once their hold period has passed. Locked rewards stay locked.
export function releaseMaturedRewards(db: DB, at: string = nowISO()): number {
  let n = 0;
  for (const t of db.txns) {
    if (t.type === 'REFERRAL_REWARD' && t.status === 'PENDING' && t.availableAt && t.availableAt <= at) { t.status = 'AVAILABLE'; n++; }
  }
  return n;
}

export function validateWithdrawal(db: DB, customerId: string, amount: number): string | null {
  const w = db.settings.withdrawal;
  if (!Number.isFinite(amount) || !Number.isInteger(amount)) return 'Enter a whole rupee amount.';
  if (amount < w.minAmount) return `The minimum withdrawal is ₹${w.minAmount}.`;
  if (amount > w.maxAmount) return `The maximum withdrawal per request is ₹${w.maxAmount}.`;
  const points = amount / db.settings.rewards.conversionRate;
  if (points > getRewardBalance(db, customerId).available) return 'That is more than your available balance.';
  return null;
}

export interface BankInput { holder: string; accountNumber: string; ifsc: string; bankName: string; }

export function requestWithdrawal(db: DB, customerId: string, amount: number, bank: BankInput, at: string = nowISO()): Result<Withdrawal> {
  const next = clone(db);
  releaseMaturedRewards(next, at);
  const err = validateWithdrawal(next, customerId, amount);
  if (err) return fail(err);
  if (bank.holder.trim().length < 3) return fail('Enter the account holder name.');
  if (!/^\d{9,18}$/.test(bank.accountNumber)) return fail('Enter a 9 to 18 digit demo account number.');
  if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(bank.ifsc.toUpperCase())) return fail('Enter a valid IFSC code, for example DEMO0000001.');
  if (bank.bankName.trim().length < 2) return fail('Enter the bank name.');
  const points = amount / next.settings.rewards.conversionRate;
  const id = nextId(next, 'withdrawal', 'WD-', 4);
  const txnId = nextId(next, 'txn', 'TX-', 6);
  // Reserve the points straight away so the same balance cannot be requested or spent twice.
  next.txns.push({ id: txnId, customerId, type: 'WITHDRAWAL', points: -points, inr: -amount, status: 'WITHDRAWAL_REQUESTED', createdAt: at, refTxnId: undefined, description: `Withdrawal request ${id} (DEMO ONLY)`, key: `withdrawal:${id}` });
  const auto = next.settings.withdrawal.autoApprove && amount <= next.settings.withdrawal.autoApproveBelow;
  const history: AuditEntry[] = [{ at, by: 'customer', action: 'REQUESTED', note: `₹${amount}` }];
  if (auto) history.push({ at, by: 'system', action: 'AUTO_APPROVED', note: 'Simulated automatic eligibility check passed (demo rule).' });
  const w: Withdrawal = {
    id, customerId, amount, points, status: auto ? 'APPROVED' : 'PENDING_REVIEW', requestedAt: at, autoApproved: auto, txnId, history,
    // Only a masked account number is ever stored. The full number is never kept.
    bank: { holder: bank.holder.trim(), accountMasked: `XXXXXX${bank.accountNumber.slice(-4)}`, ifsc: bank.ifsc.toUpperCase(), bankName: bank.bankName.trim() },
  };
  next.withdrawals.unshift(w);
  return ok(next, w);
}

export function reviewWithdrawal(db: DB, id: string, decision: 'APPROVE' | 'REJECT', reason: string, by: string, at: string = nowISO()): Result<Withdrawal> {
  const next = clone(db);
  const w = next.withdrawals.find((x) => x.id === id);
  if (!w) return fail('Withdrawal request not found.');
  if (w.status !== 'PENDING_REVIEW' && !(decision === 'REJECT' && w.status === 'APPROVED')) return fail(`This request is already ${w.status.toLowerCase().replace('_', ' ')}.`);
  if (decision === 'REJECT' && reason.trim().length < 3) return fail('Give a reason when rejecting a request.');
  const txn = next.txns.find((t) => t.id === w.txnId)!;
  if (decision === 'APPROVE') { w.status = 'APPROVED'; w.history.push({ at, by, action: 'APPROVED', note: reason || undefined }); }
  else {
    w.status = 'REJECTED'; txn.status = 'REVERSED'; // restores the reserved points
    w.history.push({ at, by, action: 'REJECTED', note: reason });
    notify(next, w.customerId, 'Withdrawal rejected', `${w.id} was rejected and ₹${w.amount} was returned to your wallet. Reason: ${reason}`, at);
  }
  return ok(next, w);
}

export function advanceWithdrawal(db: DB, id: string, to: 'PROCESSING' | 'COMPLETED', by: string, at: string = nowISO()): Result<Withdrawal> {
  const next = clone(db);
  const w = next.withdrawals.find((x) => x.id === id);
  if (!w) return fail('Withdrawal request not found.');
  const required = to === 'PROCESSING' ? 'APPROVED' : 'PROCESSING';
  if (w.status !== required) return fail(`Only ${required.toLowerCase()} requests can move to ${to.toLowerCase()}. This one is ${w.status.toLowerCase().replace('_', ' ')}.`);
  w.status = to;
  w.history.push({ at, by, action: to, note: 'Simulated. No real transfer occurs.' });
  if (to === 'COMPLETED') {
    next.txns.find((t) => t.id === w.txnId)!.status = 'WITHDRAWN';
    notify(next, w.customerId, 'Withdrawal completed (demo)', `${w.id}: ₹${w.amount} marked as paid out in this demo.`, at);
  }
  return ok(next, w);
}

export const addDaysISO = addDays;
