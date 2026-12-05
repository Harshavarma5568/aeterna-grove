import { useMemo } from 'react';
import { useDB } from '@/store/db';
import { useCustomer } from './useAuth';
import { getRewardBalance } from '@/domain/wallet';
import { getReferralStatistics, getDirectReferrals, getReferralAncestors } from '@/domain/referral';

// Everything the account pages need, derived from the single database.
export function useMe() {
  const customer = useCustomer()!;
  const db = useDB((s) => s.db);
  return useMemo(() => {
    const orders = db.orders.filter((o) => o.customerId === customer.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const txns = db.txns.filter((t) => t.customerId === customer.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return {
      db, customer, orders, txns, balance: getRewardBalance(db, customer.id), stats: getReferralStatistics(db, customer.id),
      directs: getDirectReferrals(db, customer.id), referrer: db.customers.find((c) => c.id === customer.referrerId) ?? null,
      ancestors: getReferralAncestors(db, customer.id),
      pendingWithdrawals: db.withdrawals.filter((w) => w.customerId === customer.id && ['PENDING_REVIEW', 'APPROVED', 'PROCESSING'].includes(w.status)),
    };
  }, [db, customer]);
}
