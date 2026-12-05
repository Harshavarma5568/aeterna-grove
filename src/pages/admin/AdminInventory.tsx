import { useState } from 'react';
import { useDB } from '@/store/db';
import { api } from '@/store/api';
import { useToast } from '@/store/toast';
import { usePermission } from '@/hooks/useAuth';
import { Badge, Card, DemoNote, Modal, PageHeader, Stat } from '@/components/ui';
import { fmtDateTime } from '@/utils/format';

export default function AdminInventory() {
  const db = useDB((s) => s.db); const push = useToast((s) => s.push); const manage = usePermission()('inventory.manage');
  const [adj, setAdj] = useState<{ productId: string; sizeId: string; label: string } | null>(null);
  const [delta, setDelta] = useState('0'); const [reason, setReason] = useState(''); const [batchId, setBatchId] = useState('');
  const th = db.settings.inventory.lowStockThreshold;
  const rows = db.products.flatMap((p) => p.sizes.map((s) => ({ p, s })));
  const low = rows.filter((r) => r.s.stock < th);
  const submit = (e: React.FormEvent) => { e.preventDefault(); if (!adj) return; const r = api.adjustStock({ productId: adj.productId, sizeId: adj.sizeId, delta: Number(delta), reason, batchId: batchId || undefined }); if (!r.ok) return push('error', r.error); push('success', 'Stock updated'); setAdj(null); setDelta('0'); setReason(''); setBatchId(''); };
  return (
    <div className="space-y-5">
      <PageHeader title="Inventory" subtitle="Stock by product and bottle size. Every change is recorded." />
      {!manage && <DemoNote>Your role can view stock but not change it. Stock is managed by Super Admin.</DemoNote>}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3"><Stat label="Bottles in stock" value={rows.reduce((n, r) => n + r.s.stock, 0)} tone="dark" /><Stat label="Low-stock sizes" value={low.length} hint={`Below ${th} bottles`} tone="gold" /><Stat label="Out of stock" value={rows.filter((r) => r.s.stock === 0).length} /></div>
      <Card title="Stock"><div className="overflow-x-auto"><table className="tbl"><thead><tr><th>Product</th><th>Size</th><th>Stock</th><th>Status</th><th /></tr></thead>
        <tbody>{rows.map(({ p, s }) => <tr key={s.id}><td className="font-semibold">{p.name}</td><td>{s.label}</td><td>{s.stock}</td><td>{s.stock === 0 ? <Badge tone="red">Out</Badge> : s.stock < th ? <Badge tone="gold">Low</Badge> : <Badge tone="green">OK</Badge>}</td><td>{manage && <button className="btn-ghost !border-forest/25 !px-3 !py-1.5 text-xs text-forest" onClick={() => setAdj({ productId: p.id, sizeId: s.id, label: `${p.name} (${s.label})` })}>Adjust</button>}</td></tr>)}</tbody></table></div></Card>
      <Card title="Stock history"><div className="overflow-x-auto"><table className="tbl"><thead><tr><th>When</th><th>Product</th><th>Change</th><th>Type</th><th>Reason</th><th>Batch</th><th>By</th></tr></thead>
        <tbody>{db.stockLog.slice(0, 30).map((e) => <tr key={e.id}><td className="whitespace-nowrap">{fmtDateTime(e.at)}</td><td>{db.products.find((p) => p.id === e.productId)?.name} ({db.products.find((p) => p.id === e.productId)?.sizes.find((s) => s.id === e.sizeId)?.label})</td><td className={e.delta < 0 ? 'text-red-600' : 'text-organic'}>{e.delta > 0 ? '+' : ''}{e.delta}</td><td>{e.type}</td><td>{e.reason}</td><td>{db.batches.find((b) => b.id === e.batchId)?.batchNo ?? '—'}</td><td>{e.by}</td></tr>)}</tbody></table></div></Card>
      <Modal open={!!adj} onClose={() => setAdj(null)} title="Adjust stock">
        <form onSubmit={submit} className="space-y-3" noValidate><p className="text-sm font-semibold">{adj?.label}</p>
          <div><label className="label" htmlFor="sd">Change (use a minus sign to remove)</label><input id="sd" type="number" className="field" value={delta} onChange={(e) => setDelta(e.target.value)} /></div>
          <div><label className="label" htmlFor="sr">Reason</label><input id="sr" className="field" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. New production, damaged bottles" /></div>
          <div><label className="label" htmlFor="sb">Linked batch (optional)</label><select id="sb" className="field" value={batchId} onChange={(e) => setBatchId(e.target.value)}><option value="">None</option>{db.batches.filter((b) => b.productId === adj?.productId).map((b) => <option key={b.id} value={b.id}>{b.batchNo}</option>)}</select></div>
          <button className="btn-forest w-full">Record adjustment</button></form>
      </Modal>
    </div>
  );
}
