import { useMemo, useState } from 'react';
import type { DB, TxnStatus, TxnType, WalletTxn } from '@/domain/types';
import { fmtDateTime, inr } from '@/utils/format';
import { Badge, Empty, prettyStatus, statusTone } from './ui';

const STATUSES: TxnStatus[] = ['PENDING', 'AVAILABLE', 'LOCKED', 'WITHDRAWAL_REQUESTED', 'WITHDRAWN', 'REVERSED'];
const TYPES: TxnType[] = ['REFERRAL_REWARD', 'REDEMPTION', 'REDEMPTION_REFUND', 'WITHDRAWAL', 'ADJUSTMENT'];
const PAGE = 15;

export default function TxnTable({ txns, db, showCustomer = false, filters = true }: { txns: WalletTxn[]; db: DB; showCustomer?: boolean; filters?: boolean }) {
  const [status, setStatus] = useState(''); const [type, setType] = useState(''); const [from, setFrom] = useState(''); const [to, setTo] = useState(''); const [page, setPage] = useState(0);
  const orderNo = (id?: string) => db.orders.find((o) => o.id === id)?.number ?? '—';
  const name = (id?: string) => db.customers.find((c) => c.id === id)?.name ?? '—';
  const rows = useMemo(() => txns.filter((t) => (!status || t.status === status) && (!type || t.type === type) && (!from || t.createdAt.slice(0, 10) >= from) && (!to || t.createdAt.slice(0, 10) <= to)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [txns, status, type, from, to]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const p = Math.min(page, pages - 1);
  const slice = rows.slice(p * PAGE, p * PAGE + PAGE);

  return (
    <div>
      {filters && <div className="mb-3 flex flex-wrap gap-2 text-sm">
        <select className="field !w-auto" aria-label="Filter by status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(0); }}><option value="">All statuses</option>{STATUSES.map((s) => <option key={s} value={s}>{prettyStatus(s)}</option>)}</select>
        <select className="field !w-auto" aria-label="Filter by type" value={type} onChange={(e) => { setType(e.target.value); setPage(0); }}><option value="">All types</option>{TYPES.map((s) => <option key={s} value={s}>{prettyStatus(s)}</option>)}</select>
        <label className="flex items-center gap-1">From <input type="date" className="field !w-auto !py-2" value={from} onChange={(e) => { setFrom(e.target.value); setPage(0); }} /></label>
        <label className="flex items-center gap-1">To <input type="date" className="field !w-auto !py-2" value={to} onChange={(e) => { setTo(e.target.value); setPage(0); }} /></label>
        {(status || type || from || to) && <button className="underline" onClick={() => { setStatus(''); setType(''); setFrom(''); setTo(''); }}>Clear</button>}
      </div>}
      {rows.length === 0 ? <Empty title="No transactions" hint="Nothing matches. Rewards appear after referred orders are delivered." /> : (
        <div className="overflow-x-auto"><table className="tbl">
          <thead><tr><th>ID</th>{showCustomer && <th>Customer</th>}<th>Order</th><th>Beneficiary</th><th>Gen.</th><th className="text-right">Points</th><th className="text-right">INR</th><th>Date</th><th>Status</th><th>Description</th></tr></thead>
          <tbody>{slice.map((t) => (
            <tr key={t.id}><td className="font-mono text-xs">{t.id}</td>{showCustomer && <td className="font-mono text-xs">{t.customerId}</td>}<td>{orderNo(t.orderId)}</td><td>{name(t.customerId)}</td><td>{t.generation ?? '—'}</td>
              <td className={`text-right font-semibold ${t.points < 0 ? 'text-red-600' : 'text-organic'}`}>{t.points > 0 ? '+' : ''}{t.points}</td><td className="text-right">{inr(t.inr)}</td><td className="whitespace-nowrap">{fmtDateTime(t.createdAt)}</td>
              <td><Badge tone={statusTone(t.status)}>{prettyStatus(t.status)}</Badge></td><td className="min-w-[14rem] text-xs text-charcoal/70">{t.description}{t.sourceCustomerId ? ` · from ${name(t.sourceCustomerId)}` : ''}</td></tr>))}</tbody></table></div>)}
      {rows.length > PAGE && <div className="mt-3 flex items-center justify-between text-sm"><span>{rows.length} transactions</span><span className="flex items-center gap-2"><button className="rounded-full bg-cream px-3 py-1 disabled:opacity-40" disabled={p === 0} onClick={() => setPage(p - 1)}>Prev</button>Page {p + 1} of {pages}<button className="rounded-full bg-cream px-3 py-1 disabled:opacity-40" disabled={p >= pages - 1} onClick={() => setPage(p + 1)}>Next</button></span></div>}
    </div>
  );
}
