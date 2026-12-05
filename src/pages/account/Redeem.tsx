import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMe } from '@/hooks/useMe';
import { Card, DemoNote, PageHeader, Stat } from '@/components/ui';
import { maxRedeemablePoints } from '@/domain/pricing';
import { inr, fmtDateTime } from '@/utils/format';

export default function Redeem() {
  const m = useMe(); const s = m.db.settings;
  const [amount, setAmount] = useState(1500); const [pts, setPts] = useState(300);
  const max = maxRedeemablePoints(s, m.balance.available, amount);
  const valid = pts >= 0 && pts <= max;
  const history = m.txns.filter((t) => t.type === 'REDEMPTION' || t.type === 'REDEMPTION_REFUND');
  return (
    <div className="space-y-6">
      <PageHeader title="Redeem points" subtitle="Pay part of any order with points. You choose how many." actions={<Link to="/products" className="btn-gold">Shop and redeem</Link>} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3"><Stat label="Available points" value={m.balance.available} tone="dark" /><Stat label="Value" value={inr(m.balance.balanceInr)} /><Stat label="Order limit" value={`${s.redemption.maxPercentOfOrder}%`} hint="Configurable. Needs client confirmation." tone="gold" /></div>
      <Card title="Try it on a sample order">
        <div className="grid gap-4 sm:grid-cols-2"><div><label className="label" htmlFor="oa">Order amount (₹)</label><input id="oa" type="number" min={0} className="field" value={amount} onChange={(e) => setAmount(Math.max(0, Number(e.target.value)))} /></div>
          <div><label className="label" htmlFor="op">Points to redeem</label><input id="op" type="number" min={0} className="field" value={pts} onChange={(e) => setPts(Math.max(0, Math.floor(Number(e.target.value))))} /></div></div>
        <div className="mt-4 rounded-2xl bg-cream p-4 text-sm">
          <p>You can redeem at most <strong>{max}</strong> points on a {inr(amount)} order.</p>
          {valid ? <p className="mt-1">Payable after redemption: <strong>{inr(amount - pts * s.rewards.conversionRate)}</strong>. Balance {m.balance.available} → <strong>{m.balance.available - pts}</strong> points.</p> : <p className="mt-1 text-red-700" role="alert">{pts > m.balance.available ? 'That is more than your available points.' : 'That is more than the limit for this order.'}</p>}
        </div>
        <p className="mt-3 text-xs text-charcoal/60">Real redemption happens at checkout, where the same rules apply and the amount can never go below zero.</p>
      </Card>
      <Card title="Redemption history">{history.length === 0 ? <p className="text-sm text-charcoal/60">You have not redeemed points yet.</p> : <table className="tbl"><thead><tr><th>Date</th><th>Description</th><th className="text-right">Points</th></tr></thead><tbody>{history.map((t) => <tr key={t.id}><td>{fmtDateTime(t.createdAt)}</td><td>{t.description}</td><td className={`text-right font-semibold ${t.points < 0 ? 'text-red-600' : 'text-organic'}`}>{t.points}</td></tr>)}</tbody></table>}</Card>
      <DemoNote />
    </div>
  );
}
