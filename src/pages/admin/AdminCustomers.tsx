import { useState } from 'react';
import { useDB } from '@/store/db';
import { usePermission } from '@/hooks/useAuth';
import { getReferralStatistics } from '@/domain/referral';
import { getRewardBalance } from '@/domain/wallet';
import { Badge, Card, Modal, PageHeader, prettyStatus, statusTone } from '@/components/ui';
import { fmtDate, inr } from '@/utils/format';

export default function AdminCustomers() {
  const db = useDB((s) => s.db); const canMoney = usePermission()('rewards.view');
  const [q, setQ] = useState(''); const [open, setOpen] = useState<string | null>(null); const [page, setPage] = useState(0);
  const s = q.trim().toLowerCase();
  const list = db.customers.filter((c) => !s || [c.name, c.referralCode, c.email, c.phone, c.id].some((v) => v.toLowerCase().includes(s)));
  const pages = Math.max(1, Math.ceil(list.length / 15)); const p = Math.min(page, pages - 1);
  const c = db.customers.find((x) => x.id === open);
  const orders = c ? db.orders.filter((o) => o.customerId === c.id) : [];
  return (
    <div className="space-y-5">
      <PageHeader title="Customers" subtitle={`${db.customers.length} demo customers.`} />
      <input className="field max-w-sm" placeholder="Search name, code, email or phone" aria-label="Search customers" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} />
      <Card><div className="overflow-x-auto"><table className="tbl"><thead><tr><th>ID</th><th>Name</th><th>Code</th><th>Referred by</th><th>City</th><th>Joined</th><th>Orders</th><th /></tr></thead>
        <tbody>{list.slice(p * 15, p * 15 + 15).map((x) => <tr key={x.id}><td className="font-mono text-xs">{x.id}</td><td className="font-semibold">{x.name} <Badge tone="grey">Demo</Badge></td><td className="font-mono text-xs">{x.referralCode}</td><td>{db.customers.find((r) => r.id === x.referrerId)?.name ?? '—'}</td><td>{x.city}</td><td>{fmtDate(x.registeredAt)}</td><td>{db.orders.filter((o) => o.customerId === x.id).length}</td><td><button className="btn-ghost !border-forest/25 !px-3 !py-1.5 text-xs text-forest" onClick={() => setOpen(x.id)}>View</button></td></tr>)}</tbody></table></div>
        <div className="mt-3 flex items-center justify-between text-sm"><span>{list.length} customers</span><span className="flex items-center gap-2"><button className="rounded-full bg-cream px-3 py-1 disabled:opacity-40" disabled={p === 0} onClick={() => setPage(p - 1)}>Prev</button>Page {p + 1} of {pages}<button className="rounded-full bg-cream px-3 py-1 disabled:opacity-40" disabled={p >= pages - 1} onClick={() => setPage(p + 1)}>Next</button></span></div></Card>
      <Modal open={!!c} onClose={() => setOpen(null)} title={c?.name ?? ''}>
        {c && (() => { const st = getReferralStatistics(db, c.id); const b = getRewardBalance(db, c.id); return (
          <div className="space-y-3 text-sm"><p><span className="text-charcoal/60">Contact:</span> {c.email} · {c.phone} · {c.city}</p>
            <p><span className="text-charcoal/60">Referral code:</span> <span className="font-mono">{c.referralCode}</span> · <span className="text-charcoal/60">Referred by:</span> {db.customers.find((r) => r.id === c.referrerId)?.name ?? 'No referrer'}</p>
            <p><span className="text-charcoal/60">Direct referrals:</span> {st.directReferrals} · <span className="text-charcoal/60">Network:</span> {st.networkSize}</p>
            {canMoney && <p><span className="text-charcoal/60">Reward balance:</span> {b.available} points ({inr(b.balanceInr)}) · earned {b.totalEarned}</p>}
            <div><p className="mb-1 font-semibold">Orders ({orders.length})</p>{orders.length === 0 ? <p className="text-charcoal/60">No orders.</p> : <ul className="space-y-1">{orders.map((o) => <li key={o.id} className="flex justify-between"><span>{o.number} · {fmtDate(o.createdAt)}</span><Badge tone={statusTone(o.status)}>{prettyStatus(o.status)}</Badge></li>)}</ul>}</div></div>); })()}
      </Modal>
    </div>
  );
}
