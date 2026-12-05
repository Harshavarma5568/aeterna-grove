import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useMe } from '@/hooks/useMe';
import { api } from '@/store/api';
import { useToast } from '@/store/toast';
import { Badge, Card, ConfirmDialog, Empty, Modal, PageHeader } from '@/components/ui';
import type { Address } from '@/domain/types';

const blank = (): Address => ({ id: '', label: 'Home', name: '', phone: '', line1: '', city: '', state: 'Andhra Pradesh', pincode: '', isDefault: false });

export default function Addresses() {
  const { customer } = useMe(); const push = useToast((s) => s.push);
  const [edit, setEdit] = useState<Address | null>(null); const [del, setDel] = useState<Address | null>(null); const [err, setErr] = useState('');
  const save = (e: React.FormEvent) => { e.preventDefault(); if (!edit) return; const r = api.saveAddress(edit); if (!r.ok) { setErr(r.error); return; } push('success', 'Address saved'); setEdit(null); setErr(''); };
  const inp = (k: keyof Address, label: string) => <div><label className="label" htmlFor={`ad-${k}`}>{label}</label><input id={`ad-${k}`} className="field" value={String(edit![k])} onChange={(e) => setEdit({ ...edit!, [k]: e.target.value })} /></div>;
  return (
    <div className="space-y-5">
      <PageHeader title="Saved addresses" actions={<button className="btn-gold" onClick={() => { setEdit({ ...blank(), name: customer.name, phone: customer.phone }); setErr(''); }}><Plus size={16} />Add address</button>} />
      {customer.addresses.length === 0 ? <Empty title="No saved addresses" hint="Add one to speed up checkout." /> : <div className="grid gap-4 md:grid-cols-2">{customer.addresses.map((a) => (
        <Card key={a.id}><div className="flex items-start justify-between"><div><p className="font-semibold text-forest">{a.label} {a.isDefault && <Badge tone="green">Default</Badge>}</p><p className="mt-1 text-sm">{a.name}<br />{a.line1}, {a.city}, {a.state} {a.pincode}<br />{a.phone}</p></div>
          <div className="flex gap-3"><button aria-label="Edit address" onClick={() => { setEdit(a); setErr(''); }}><Pencil size={16} /></button><button aria-label="Delete address" className="text-red-600" onClick={() => setDel(a)}><Trash2 size={16} /></button></div></div></Card>))}</div>}
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit address' : 'Add address'}>
        {edit && <form onSubmit={save} className="space-y-3" noValidate>{inp('label', 'Label')}{inp('name', 'Recipient name')}{inp('phone', 'Mobile number')}{inp('line1', 'Address')}{inp('city', 'City')}{inp('state', 'State')}{inp('pincode', 'Pincode')}
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-[#13864B]" checked={edit.isDefault} onChange={(e) => setEdit({ ...edit, isDefault: e.target.checked })} />Make this my default address</label>
          {err && <p className="text-sm text-red-700" role="alert">{err}</p>}<button className="btn-forest w-full">Save address</button></form>}
      </Modal>
      <ConfirmDialog open={!!del} title="Delete this address?" body="It will be removed from your saved addresses. Past orders keep their delivery address." confirmLabel="Delete" danger onClose={() => setDel(null)} onConfirm={() => { if (del) { api.deleteAddress(del.id); push('info', 'Address deleted'); } }} />
    </div>
  );
}
