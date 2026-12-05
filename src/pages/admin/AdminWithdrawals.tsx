import { useState } from 'react';
import { useDB } from '@/store/db';
import { api } from '@/store/api';
import { useToast } from '@/store/toast';
import { usePermission } from '@/hooks/useAuth';
import type { Withdrawal, WithdrawalStatus } from '@/domain/types';
import { Badge, Card, Empty, Modal, PageHeader, Stat, prettyStatus, statusTone } from '@/components/ui';
import { fmtDateTime, inr } from '@/utils/format';

const TABS: [string, WithdrawalStatus[]][] = [['Pending', ['PENDING_REVIEW']], ['Approved', ['APPROVED', 'PROCESSING']], ['Rejected', ['REJECTED']], ['Completed', ['COMPLETED']]];

export default function AdminWithdrawals() {
  const db = useDB((s) => s.db); const push = useToast((s) => s.push); const canReview = usePermission()('withdrawals.review');
  const [tab, setTab] = useState(0); const [id, setId] = useState<string | null>(null); const [reason, setReason] = useState('');
  const list = db.withdrawals.filter((w) => TABS[tab][1].includes(w.status));
  const w = db.withdrawals.find((x) => x.id === id) as Withdrawal | undefined;
  const c = w ? db.customers.find((x) => x.id === w.customerId) : undefined;
  const done = (r: { ok: boolean; error?: string }, msg: string) => { push(r.ok ? 'success' : 'error', r.ok ? msg : r.error ?? 'Failed'); if (r.ok) setReason(''); };
  const total = (s: WithdrawalStatus[]) => db.withdrawals.filter((x) => s.includes(x.status)).reduce((n, x) => n + x.amount, 0);

  return (
    <div className="space-y-5">
      <PageHeader title="Withdrawals" subtitle="Review requests and mark simulated payouts." />
      <div className="rounded-2xl bg-red-50 p-4 text-sm font-semibold text-red-800" role="note">DEMO ONLY. No bank transfer occurs. Completing a request only updates the demo ledger.</div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{TABS.map(([l, s]) => <Stat key={l} label={l} value={db.withdrawals.filter((x) => s.includes(x.status)).length} hint={inr(total(s))} tone={l === 'Pending' ? 'gold' : 'light'} />)}</div>
      <div role="tablist" className="flex flex-wrap gap-2">{TABS.map(([l], i) => <button key={l} role="tab" aria-selected={tab === i} onClick={() => setTab(i)} className={`rounded-full px-5 py-2 text-sm font-semibold ${tab === i ? 'bg-forest text-gold' : 'bg-white text-forest'}`}>{l}</button>)}</div>
      <Card>{list.length === 0 ? <Empty title={`No ${TABS[tab][0].toLowerCase()} requests`} /> : <div className="overflow-x-auto"><table className="tbl"><thead><tr><th>Request</th><th>Customer</th><th>Requested</th><th>Amount</th><th>Bank (masked)</th><th>Status</th><th /></tr></thead>
        <tbody>{list.map((x) => <tr key={x.id}><td className="font-mono text-xs">{x.id}</td><td className="font-semibold">{db.customers.find((y) => y.id === x.customerId)?.name}</td><td>{fmtDateTime(x.requestedAt)}</td><td>{inr(x.amount)}</td><td className="text-xs">{x.bank.bankName}<br />{x.bank.accountMasked}</td><td><Badge tone={statusTone(x.status)}>{prettyStatus(x.status)}</Badge>{x.autoApproved && <span className="block text-xs text-charcoal/55">Auto-checked</span>}</td><td><button className="btn-ghost !border-forest/25 !px-3 !py-1.5 text-xs text-forest" onClick={() => setId(x.id)}>{canReview ? 'Review' : 'View'}</button></td></tr>)}</tbody></table></div>}</Card>
      <Modal open={!!w} onClose={() => setId(null)} title={w ? `${w.id} · ${inr(w.amount)}` : ''}>
        {w && <div className="space-y-4 text-sm">
          <p className="rounded-xl bg-red-50 p-2 text-xs font-semibold text-red-800">DEMO ONLY</p>
          <dl className="grid grid-cols-2 gap-2"><div><dt className="text-charcoal/55">Customer</dt><dd className="font-semibold">{c?.name}</dd></div><div><dt className="text-charcoal/55">Referral code</dt><dd className="font-mono">{c?.referralCode}</dd></div><div><dt className="text-charcoal/55">Account holder</dt><dd>{w.bank.holder}</dd></div><div><dt className="text-charcoal/55">Bank</dt><dd>{w.bank.bankName} · {w.bank.accountMasked} · {w.bank.ifsc}</dd></div><div><dt className="text-charcoal/55">Points reserved</dt><dd>{w.points}</dd></div><div><dt className="text-charcoal/55">Status</dt><dd><Badge tone={statusTone(w.status)}>{prettyStatus(w.status)}</Badge></dd></div></dl>
          {canReview && (w.status === 'PENDING_REVIEW' || w.status === 'APPROVED' || w.status === 'PROCESSING') && <div className="space-y-2 rounded-2xl border border-forest/10 p-3">
            {(w.status === 'PENDING_REVIEW' || w.status === 'APPROVED') && <><label className="label" htmlFor="wr">Reason (required to reject)</label><input id="wr" className="field" value={reason} onChange={(e) => setReason(e.target.value)} /></>}
            <div className="flex flex-wrap gap-2">
              {w.status === 'PENDING_REVIEW' && <button className="btn-forest !px-4 !py-2 text-xs" onClick={() => done(api.reviewWithdrawal(w.id, 'APPROVE', reason), 'Request approved')}>Approve</button>}
              {(w.status === 'PENDING_REVIEW' || w.status === 'APPROVED') && <button className="btn-ghost !border-red-300 !px-4 !py-2 text-xs text-red-700" onClick={() => done(api.reviewWithdrawal(w.id, 'REJECT', reason), 'Request rejected and points restored')}>Reject</button>}
              {w.status === 'APPROVED' && <button className="btn-gold !px-4 !py-2 text-xs" onClick={() => done(api.advanceWithdrawal(w.id, 'PROCESSING'), 'Moved to processing')}>Move to processing</button>}
              {w.status === 'PROCESSING' && <button className="btn-gold !px-4 !py-2 text-xs" onClick={() => done(api.advanceWithdrawal(w.id, 'COMPLETED'), 'Marked completed (simulated)')}>Mark payout completed</button>}
            </div></div>}
          <div><p className="mb-1 font-semibold">Audit history</p><ul className="space-y-1.5">{w.history.map((h, i) => <li key={i} className="rounded-lg bg-cream p-2 text-xs"><strong>{h.action.replace(/_/g, ' ')}</strong> · {h.by} · {fmtDateTime(h.at)}{h.note ? <><br />{h.note}</> : null}</li>)}</ul></div>
        </div>}
      </Modal>
    </div>
  );
}
