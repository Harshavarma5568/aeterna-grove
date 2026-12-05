import { useState } from 'react';
import { useDB } from '@/store/db';
import { calculateReferralRewards, getReferralAncestors, rewardForGeneration } from '@/domain/referral';
import { Badge, Card, DemoNote, PageHeader, prettyStatus, statusTone } from '@/components/ui';
import ReferralNetwork from '@/components/ReferralNetwork';
import { inr } from '@/utils/format';

export default function AdminReferrals() {
  const db = useDB((s) => s.db);
  const [q, setQ] = useState(''); const [rootId, setRootId] = useState('c001'); const [orderId, setOrderId] = useState('');
  const s = q.trim().toLowerCase();
  const matches = s.length >= 2 ? db.customers.filter((c) => c.name.toLowerCase().includes(s) || c.referralCode.toLowerCase().includes(s)).slice(0, 6) : [];
  const root = db.customers.find((c) => c.id === rootId);
  const ancestors = getReferralAncestors(db, rootId);
  const delivered = db.orders.filter((o) => o.deliveredAt);
  const calc = orderId ? calculateReferralRewards(db, orderId) : null;
  const credited = orderId ? db.txns.filter((t) => t.orderId === orderId && t.type === 'REFERRAL_REWARD') : [];
  return (
    <div className="space-y-6">
      <PageHeader title="Referral network" subtitle="Inspect any customer's ancestry, descendants and reward calculations." />
      <div className="relative max-w-md"><input className="field" placeholder="Find a customer by name or referral code" aria-label="Find customer" value={q} onChange={(e) => setQ(e.target.value)} />
        {matches.length > 0 && <ul className="absolute z-20 mt-1 w-full overflow-hidden rounded-2xl bg-white shadow-lift">{matches.map((c) => <li key={c.id}><button className="flex w-full justify-between px-4 py-2 text-left text-sm hover:bg-cream" onClick={() => { setRootId(c.id); setQ(''); }}><span>{c.name}</span><span className="font-mono text-xs text-charcoal/55">{c.referralCode}</span></button></li>)}</ul>}</div>
      <p className="text-sm">Viewing: <strong>{root?.name}</strong> <span className="font-mono text-xs">{root?.referralCode}</span></p>
      <Card title={`Ancestry of ${root?.name ?? ''} (${ancestors.length} ancestors, max ${db.settings.rewards.depth})`}>
        {ancestors.length === 0 ? <p className="text-sm text-charcoal/60">This customer has no referrer, so nobody earns from their orders.</p> : <div className="overflow-x-auto"><table className="tbl"><thead><tr><th>Generation</th><th>Ancestor</th><th>Code</th><th>Reward per delivered order</th></tr></thead><tbody>{ancestors.map((a, i) => <tr key={a.id}><td>{i + 1}</td><td className="font-semibold">{a.name}</td><td className="font-mono text-xs">{a.referralCode}</td><td>{rewardForGeneration(db, i + 1)} pts ({inr(rewardForGeneration(db, i + 1) * db.settings.rewards.conversionRate)})</td></tr>)}</tbody></table></div>}
      </Card>
      <ReferralNetwork key={rootId} rootId={rootId} adminMode />
      <Card title="Reward calculation inspector">
        <label className="label" htmlFor="oi">Pick a delivered order</label>
        <select id="oi" className="field max-w-md" value={orderId} onChange={(e) => setOrderId(e.target.value)}><option value="">Choose…</option>{delivered.map((o) => <option key={o.id} value={o.id}>{o.number} · {db.customers.find((c) => c.id === o.customerId)?.name}</option>)}</select>
        {calc && <div className="mt-4 text-sm">{!calc.eligible ? <p className="text-red-700">{calc.reason}</p> : <><p>Expected: <strong>{calc.rewards.length}</strong> beneficiaries, <strong>{calc.total}</strong> points in total.</p>
          <div className="mt-2 overflow-x-auto"><table className="tbl"><thead><tr><th>Gen.</th><th>Beneficiary</th><th>Expected</th><th>Credited</th><th>Status</th></tr></thead><tbody>{calc.rewards.map((r) => { const t = credited.find((x) => x.customerId === r.beneficiaryId); return <tr key={r.beneficiaryId}><td>{r.generation}</td><td>{db.customers.find((c) => c.id === r.beneficiaryId)?.name}</td><td>{r.points}</td><td>{t ? t.points : 0}</td><td>{t ? <Badge tone={statusTone(t.status)}>{prettyStatus(t.status)}</Badge> : '—'}</td></tr>; })}</tbody></table></div></>}</div>}
      </Card>
      <DemoNote>Demo customers. Rewards use the current reward table for new orders. Past transactions keep the values they were created with.</DemoNote>
    </div>
  );
}
