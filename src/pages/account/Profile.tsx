import { useState } from 'react';
import { Lock } from 'lucide-react';
import { useMe } from '@/hooks/useMe';
import { api } from '@/store/api';
import { useToast } from '@/store/toast';
import { Card, PageHeader } from '@/components/ui';
import { fmtDate } from '@/utils/format';

export default function Profile() {
  const { customer, referrer } = useMe(); const push = useToast((s) => s.push);
  const [f, setF] = useState({ name: customer.name, phone: customer.phone, city: customer.city });
  const save = (e: React.FormEvent) => { e.preventDefault(); const r = api.updateProfile(f); push(r.ok ? 'success' : 'error', r.ok ? 'Profile saved' : r.error); };
  return (
    <div className="space-y-6">
      <PageHeader title="Profile" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Your details"><form onSubmit={save} className="space-y-4" noValidate>
          <div><label className="label" htmlFor="pn">Full name</label><input id="pn" className="field" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
          <div><label className="label" htmlFor="pe">Email</label><input id="pe" className="field opacity-70" value={customer.email} readOnly /></div>
          <div><label className="label" htmlFor="pp">Mobile number</label><input id="pp" className="field" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
          <div><label className="label" htmlFor="pc">City</label><input id="pc" className="field" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} /></div>
          <button className="btn-forest">Save changes</button></form></Card>
        <Card title="Referral details">
          <dl className="space-y-3 text-sm"><div><dt className="text-charcoal/60">Your referral code</dt><dd className="font-mono text-xl font-bold">{customer.referralCode}</dd></div><div><dt className="text-charcoal/60">Member since</dt><dd>{fmtDate(customer.registeredAt)}</dd></div>
            <div><dt className="flex items-center gap-1 text-charcoal/60"><Lock size={13} />Referred by</dt><dd>{referrer ? `${referrer.name} (${referrer.referralCode})` : 'No referrer'}</dd></div></dl>
          <p className="mt-4 rounded-xl bg-cream p-3 text-xs text-charcoal/70">Your referrer is set when you register and is permanent. It cannot be changed here. Contact support if you believe it was recorded wrongly.</p>
        </Card>
      </div>
    </div>
  );
}
