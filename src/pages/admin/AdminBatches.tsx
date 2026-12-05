import { useState } from 'react';
import { Pencil, Plus, QrCode as QrIcon } from 'lucide-react';
import { useDB } from '@/store/db';
import { api } from '@/store/api';
import { useToast } from '@/store/toast';
import { usePermission } from '@/hooks/useAuth';
import { newBatchDraft } from '@/domain/catalog';
import type { Batch } from '@/domain/types';
import { Badge, Card, DemoNote, Empty, Modal, PageHeader, prettyStatus, statusTone } from '@/components/ui';
import QrCode from '@/components/QrCode';
import { appUrl, fmtDate } from '@/utils/format';

const MAX_IMG = 150 * 1024;

export default function AdminBatches() {
  const db = useDB((s) => s.db); const push = useToast((s) => s.push); const manage = usePermission()('batches.manage');
  const [edit, setEdit] = useState<Batch | null>(null); const [qr, setQr] = useState<Batch | null>(null); const [docs, setDocs] = useState('');
  const open = (b: Batch) => { setEdit(JSON.parse(JSON.stringify(b))); setDocs(b.qcDocuments.join('\n')); };
  const set = <K extends keyof Batch>(k: K, v: Batch[K]) => setEdit((e) => (e ? { ...e, [k]: v } : e));
  const setStage = (i: number, status: Batch['stages'][number]['status']) => setEdit((e) => e ? { ...e, stages: e.stages.map((s, k) => k === i ? { ...s, status, at: status === 'PENDING' ? undefined : s.at ?? new Date().toISOString() } : s) } : e);
  const onImg = (file?: File) => {
    if (!file || !edit) return; if (!file.type.startsWith('image/')) return push('error', 'Choose an image file.'); if (file.size > MAX_IMG) return push('error', 'Image too large for the demo. Use one under 150 KB.'); if (edit.images.length >= 3) return push('error', 'Up to 3 images per batch.');
    const r = new FileReader(); r.onload = () => setEdit((e) => e ? { ...e, images: [...e.images, String(r.result)] } : e); r.readAsDataURL(file);
  };
  const save = (e: React.FormEvent) => { e.preventDefault(); if (!edit) return; const r = api.upsertBatch({ ...edit, qcDocuments: docs.split('\n').map((d) => d.trim()).filter(Boolean) }); if (!r.ok) return push('error', r.error); push('success', edit.id ? 'Batch updated' : `Batch ${r.value.batchNo} created`); setEdit(null); };
  const f = (k: keyof Batch, label: string, type = 'text') => <div><label className="label" htmlFor={`b-${k}`}>{label}</label><input id={`b-${k}`} type={type} className="field" value={String(edit![k] ?? '')} onChange={(e) => set(k, (type === 'number' ? Number(e.target.value) : e.target.value) as never)} /></div>;

  return (
    <div className="space-y-5">
      <PageHeader title="Manufacturing batches" subtitle="Each batch has a unique number and a QR code that opens its public traceability page." actions={manage ? <button className="btn-gold" onClick={() => open(newBatchDraft(db, db.products[0]?.id ?? ''))}><Plus size={16} />New batch</button> : undefined} />
      {!manage && <DemoNote>Your role can view batches but not edit them. Manufacturing is managed by Super Admin.</DemoNote>}
      <Card>{db.batches.length === 0 ? <Empty title="No batches yet" /> : <div className="overflow-x-auto"><table className="tbl"><thead><tr><th>Batch</th><th>Product</th><th>Produced</th><th>QC</th><th>Quantity</th><th>Progress</th><th /></tr></thead>
        <tbody>{db.batches.map((b) => <tr key={b.id}><td className="font-semibold">{b.batchNo}{b.isDemo && <span className="block text-xs font-normal text-[#8a6410]">Demo data</span>}</td><td>{db.products.find((p) => p.id === b.productId)?.name}</td><td>{fmtDate(b.productionDate)}</td><td><Badge tone={statusTone(b.qcStatus)}>{prettyStatus(b.qcStatus)}</Badge></td><td>{b.qtyAvailable} / {b.qtyProduced}</td><td>{b.stages.filter((s) => s.status === 'COMPLETED').length}/{b.stages.length} steps</td>
          <td className="whitespace-nowrap"><button aria-label={`QR for ${b.batchNo}`} className="mr-3" onClick={() => setQr(b)}><QrIcon size={16} /></button>{manage && <button aria-label={`Edit ${b.batchNo}`} onClick={() => open(b)}><Pencil size={16} /></button>}</td></tr>)}</tbody></table></div>}</Card>

      <Modal open={!!qr} onClose={() => setQr(null)} title={qr?.batchNo ?? ''}>
        {qr && <div className="text-center"><QrCode value={appUrl(`/traceability/${qr.id}`)} size={220} filename={qr.batchNo} /><p className="mt-3 break-all text-xs text-charcoal/60">{appUrl(`/traceability/${qr.id}`)}</p></div>}
      </Modal>
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? `Edit ${edit.batchNo}` : 'New batch'}>
        {edit && <form onSubmit={save} className="space-y-3" noValidate>
          <div><label className="label" htmlFor="b-product">Product</label><select id="b-product" className="field" value={edit.productId} onChange={(e) => set('productId', e.target.value)}>{db.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
          {f('batchNo', 'Batch number (leave blank to generate)')}{f('rawMaterial', 'Raw material')}{f('sourcing', 'Sourcing information')}
          <div className="grid grid-cols-2 gap-3">{f('productionDate', 'Production date', 'date')}{f('coldPressDate', 'Cold-pressing date', 'date')}{f('packagingDate', 'Packaging date', 'date')}{f('bestBefore', 'Best before', 'date')}{f('qtyProduced', 'Quantity produced', 'number')}{f('qtyAvailable', 'Quantity available', 'number')}</div>
          {f('facility', 'Manufacturing facility')}{f('dispatchInfo', 'Dispatch information')}
          <div><label className="label" htmlFor="b-qc">QC status</label><select id="b-qc" className="field" value={edit.qcStatus} onChange={(e) => set('qcStatus', e.target.value as Batch['qcStatus'])}><option value="PENDING">Pending</option><option value="PASSED">Passed</option><option value="FAILED">Failed</option></select></div>
          <div><label className="label" htmlFor="b-docs">QC documents (one file name per line)</label><textarea id="b-docs" rows={2} className="field" value={docs} onChange={(e) => setDocs(e.target.value)} /><p className="mt-1 text-xs text-charcoal/55">Only record documents that really exist. Do not invent quality records.</p></div>
          <fieldset><legend className="label">Production timeline</legend><div className="space-y-1.5">{edit.stages.map((s, i) => <div key={s.key} className="flex items-center gap-2 text-sm"><span className="flex-1">{s.title}</span><select aria-label={`${s.title} status`} className="field !w-36 !py-1.5" value={s.status} onChange={(e) => setStage(i, e.target.value as never)}><option value="PENDING">Pending</option><option value="IN_PROGRESS">In progress</option><option value="COMPLETED">Completed</option></select></div>)}</div></fieldset>
          <div><p className="label">Manufacturing images ({edit.images.length}/3)</p><div className="flex flex-wrap items-center gap-2">{edit.images.map((src, i) => <button type="button" key={i} title="Remove" onClick={() => set('images', edit.images.filter((_, k) => k !== i))}><img src={src} alt="" className="h-14 w-14 rounded-lg object-cover" /></button>)}<label className="btn-ghost cursor-pointer !border-forest/25 !px-3 !py-2 text-xs text-forest">Add image<input type="file" accept="image/*" className="sr-only" onChange={(e) => onImg(e.target.files?.[0])} /></label></div></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-[#13864B]" checked={edit.isDemo} onChange={(e) => set('isDemo', e.target.checked)} />Mark as demo data (shows the “not a verified record” banner)</label>
          <button className="btn-forest w-full">Save batch</button></form>}
      </Modal>
    </div>
  );
}
