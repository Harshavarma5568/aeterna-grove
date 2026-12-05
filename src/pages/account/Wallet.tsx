import { Link } from 'react-router-dom';
import { useMe } from '@/hooks/useMe';
import { Card, DemoNote, PageHeader, Stat } from '@/components/ui';
import TxnTable from '@/components/TxnTable';
import { inr } from '@/utils/format';

export default function Wallet() {
  const m = useMe(); const b = m.balance; const rate = m.db.settings.rewards.conversionRate;
  return (
    <div className="space-y-6">
      <PageHeader title="Reward wallet" subtitle="Every figure here is calculated from your transaction history below." actions={<div className="flex gap-2"><Link to="/account/redeem" className="btn-forest">Redeem points</Link><Link to="/account/withdrawals" className="btn-gold">Withdraw</Link></div>} />
      <DemoNote>DEMO wallet. Points and rupees are simulated and no real money moves.</DemoNote>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Current balance" value={inr(b.balanceInr)} hint={`${b.available} points · 1 point = ${inr(rate)}`} tone="dark" />
        <Stat label="Total earned" value={b.totalEarned} hint="points" /><Stat label="Available" value={b.available} hint="points" tone="gold" /><Stat label="Pending" value={b.pending} hint="points, in hold period" />
        <Stat label="Locked" value={b.locked} hint="points, return under review" /><Stat label="Reserved for withdrawal" value={inr(b.reservedForWithdrawal * rate)} /><Stat label="Withdrawn" value={inr(b.withdrawn * rate)} /><Stat label="Reversed rewards" value={b.reversed} hint="points" />
      </div>
      <Card title="Transaction history"><TxnTable txns={m.txns} db={m.db} /></Card>
    </div>
  );
}
