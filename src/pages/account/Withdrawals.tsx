import { useState } from 'react';
import { useMe } from '@/hooks/useMe';
import { api } from '@/store/api';
import { useToast } from '@/store/toast';
import { validateWithdrawal } from '@/domain/wallet';
import { Badge, Card, DemoNote, Empty, PageHeader, Stat, prettyStatus, statusTone } from '@/components/ui';
import { fmtDateTime, inr } from '@/utils/format';

export default function Withdrawals() {
  const m = useMe(); const s = m.db.settings.withdrawal; const push = useToast((x) => x.push);
  const [f, setF] = useState({ amount: '', holder: m.customer.name, accountNumber: '', ifsc: '', bankName: '' });
  const [err, setErr] = useState('');
  const mine = m.db.withdrawals.filter((w) => w.customerId === m.customer.id);
  const live = f.amount ? validateWithdrawal(m.db, m.customer.id, Number(f.amount)) : null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const r = api.requestWithdrawal(Number(f.amount), { holder: f.holder, accountNumber: f.accountNumber, ifsc: f.ifsc, bankName: f.bankName });
    if (!r.ok) { setErr(r.error); return; }
    setErr(''); setF({ ...f, amount: '', accountNumber: '' }); push('success', 'Demo withdrawal requested');
  };
  const inp = (k: keyof typeof f, label: string, extra = {}) => <div><label className="label" htmlFor={`w-${k}`}>{label}</label><input id={`w-${k}`} className="field" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} {...extra} /></div>;
  return (
    <div className="space-y-6">
      <PageHeader title="Withdrawals" subtitle="Request a payout of your available balance." />
      <div className="rounded-2xl bg-red-50 p-4 text-sm font-semibold text-red-800" role="note">DEMO ONLY. No real bank transfer occurs. Use dummy bank details. Only the last 4 digits of the account number are kept.</div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4"><Stat label="Available balance" value={inr(m.balance.balanceInr)} tone="dark" /><Stat label="Minimum" value={inr(s.minAmount)} /><Stat label="Maximum per request" value={inr(s.maxAmount)} hint="Configured by Super Admin" /><Stat label="Reserved" value={inr(m.balance.reservedForWithdrawal * m.db.settings.rewards.conversionRate)} hint="In pending requests" tone="gold" /></div>
      <Card title="New withdrawal request">
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
          {inp('amount', 'Amount (₹)', { type: 'number', min: 0, inputMode: 'numeric' })}{inp('holder', 'Account holder name')}{inp('accountNumber', 'Account number (demo)', { inputMode: 'numeric', autoComplete: 'off' })}{inp('ifsc', 'IFSC', { placeholder: 'DEMO0000001', autoComplete: 'off' })}{inp('bankName', 'Bank name')}
          <div className="sm:col-span-2">{(err || live) && <p className="mb-2 text-sm text-red-700" role="alert">{err || live}</p>}<button className="btn-gold">Submit demo request</button></div>
        </form>
      </Card>
      <Card title="Withdrawal history">
        {mine.length === 0 ? <Empty title="No withdrawals yet" hint="Requests you submit will be listed here." /> : <div className="overflow-x-auto"><table className="tbl"><thead><tr><th>ID</th><th>Requested</th><th>Amount</th><th>Account</th><th>Status</th></tr></thead><tbody>{mine.map((w) => <tr key={w.id}><td className="font-mono text-xs">{w.id}</td><td>{fmtDateTime(w.requestedAt)}</td><td>{inr(w.amount)}</td><td>{w.bank.bankName} {w.bank.accountMasked}</td><td><Badge tone={statusTone(w.status)}>{prettyStatus(w.status)}</Badge>{w.history.length > 0 && <span className="block text-xs text-charcoal/55">{w.history[w.history.length - 1].note ?? ''}</span>}</td></tr>)}</tbody></table></div>}
      </Card>
      <DemoNote />
    </div>
  );
}
