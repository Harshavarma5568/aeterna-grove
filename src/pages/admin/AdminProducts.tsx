import { useState } from 'react';
import { Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { useDB } from '@/store/db';
import { api } from '@/store/api';
import { useToast } from '@/store/toast';
import { Badge, Card, ConfirmDialog, DemoNote, Empty, Modal, PageHeader } from '@/components/ui';
import { ProductImage } from '@/components/ProductArt';
import { OIL_CATEGORIES, categoryName } from '@/domain/config';
import { sellingPrice } from '@/domain/pricing';
import type { Product } from '@/domain/types';
import { inr } from '@/utils/format';

const blank = (): Product => ({ id: '', name: '', category: 'groundnut', description: '', rating: 4.5, ratingCount: 0, discountPct: 10, active: true, isDemo: true, manufacturingNote: '', specs: [{ label: 'Extraction', value: 'Cold pressed' }], sizes: [{ id: '', label: '1 L', ml: 1000, mrp: 500, stock: 0 }] });
const MAX_IMG = 250 * 1024;

export default function AdminProducts() {
  const db = useDB((s) => s.db); const push = useToast((s) => s.push);
  const [edit, setEdit] = useState<Product | null>(null); const [specText, setSpecText] = useState(''); const [del, setDel] = useState<Product | null>(null); const [q, setQ] = useState('');
  const perf = (id: string) => { const lines = db.orders.filter((o) => o.status !== 'CANCELLED' && o.status !== 'RETURNED').flatMap((o) => o.items.filter((i) => i.productId === id)); return { units: lines.reduce((n, i) => n + i.qty, 0), revenue: lines.reduce((n, i) => n + i.qty * i.unitPrice, 0) }; };
  const open = (p: Product) => { setEdit(JSON.parse(JSON.stringify(p))); setSpecText(p.specs.map((s) => `${s.label}: ${s.value}`).join('\n')); };

  const onFile = (file?: File) => {
    if (!file || !edit) return;
    if (!file.type.startsWith('image/')) return push('error', 'Choose an image file.');
    if (file.size > MAX_IMG) return push('error', 'Image is too large for the demo. Use one under 250 KB.');
    const r = new FileReader(); r.onload = () => setEdit((e) => (e ? { ...e, image: String(r.result) } : e)); r.readAsDataURL(file);
  };
  const save = (e: React.FormEvent) => {
    e.preventDefault(); if (!edit) return;
    const specs = specText.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => { const i = l.indexOf(':'); return i > 0 ? { label: l.slice(0, i).trim(), value: l.slice(i + 1).trim() } : { label: l, value: '' }; });
    const r = api.upsertProduct({ ...edit, specs });
    if (!r.ok) return push('error', r.error);
    push('success', edit.id ? 'Product updated' : 'Product created'); setEdit(null);
  };
  const setSize = (i: number, patch: Partial<Product['sizes'][number]>) => setEdit((e) => (e ? { ...e, sizes: e.sizes.map((s, k) => (k === i ? { ...s, ...patch } : s)) } : e));
  const list = db.products.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="space-y-5">
      <PageHeader title="Products" subtitle="Cold-pressed oils only. Changes appear in the storefront straight away." actions={<button className="btn-gold" onClick={() => open(blank())}><Plus size={16} />Add product</button>} />
      <input className="field max-w-xs" placeholder="Search products" aria-label="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
      <Card>{list.length === 0 ? <Empty title="No products" /> : <div className="overflow-x-auto"><table className="tbl"><thead><tr><th /><th>Product</th><th>Category</th><th>Sizes and prices</th><th>Discount</th><th>Stock</th><th>Sold</th><th>Status</th><th /></tr></thead>
        <tbody>{list.map((p) => { const pf = perf(p.id); return (
          <tr key={p.id}><td><ProductImage product={p} className="h-14 w-10" /></td><td className="font-semibold">{p.name}</td><td>{categoryName(p.category)}</td>
            <td className="text-xs">{p.sizes.map((s) => <div key={s.id}>{s.label}: {inr(sellingPrice(p, s))} <span className="text-charcoal/45 line-through">{inr(s.mrp)}</span></div>)}</td><td>{p.discountPct}%</td><td>{p.sizes.reduce((n, s) => n + s.stock, 0)}</td><td className="text-xs">{pf.units} units<br />{inr(pf.revenue)}</td>
            <td>{p.active ? <Badge tone="green">Active</Badge> : <Badge tone="grey">Inactive</Badge>}</td>
            <td className="whitespace-nowrap"><button aria-label={`Edit ${p.name}`} className="mr-3" onClick={() => open(p)}><Pencil size={16} /></button><button aria-label={`Delete ${p.name}`} className="text-red-600" onClick={() => setDel(p)}><Trash2 size={16} /></button></td></tr>); })}</tbody></table></div>}</Card>
      <DemoNote>Selling price = MRP minus the product discount. Products with order or batch history are deactivated instead of deleted.</DemoNote>

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit product' : 'Add product'}>
        {edit && <form onSubmit={save} className="space-y-4" noValidate>
          <div><label className="label" htmlFor="pn">Name</label><input id="pn" className="field" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3"><div><label className="label" htmlFor="pc">Category</label><select id="pc" className="field" value={edit.category} onChange={(e) => setEdit({ ...edit, category: e.target.value })}>{OIL_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div><label className="label" htmlFor="pd">Discount %</label><input id="pd" type="number" min={0} max={90} className="field" value={edit.discountPct} onChange={(e) => setEdit({ ...edit, discountPct: Number(e.target.value) })} /></div></div>
          <div><label className="label" htmlFor="pds">Description</label><textarea id="pds" rows={3} className="field" value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></div>
          <fieldset><legend className="label">Bottle sizes</legend><div className="space-y-2">{edit.sizes.map((s, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_1fr_auto] items-center gap-2"><input aria-label="Size label" className="field !py-2" placeholder="1 L" value={s.label} onChange={(e) => setSize(i, { label: e.target.value })} /><input aria-label="MRP" type="number" min={0} className="field !py-2" placeholder="MRP" value={s.mrp} onChange={(e) => setSize(i, { mrp: Number(e.target.value) })} /><input aria-label="Stock" type="number" min={0} className="field !py-2" placeholder="Stock" value={s.stock} onChange={(e) => setSize(i, { stock: Number(e.target.value) })} /><button type="button" aria-label="Remove size" className="text-red-600" onClick={() => setEdit({ ...edit, sizes: edit.sizes.filter((_, k) => k !== i) })}><Trash2 size={16} /></button></div>))}
            <button type="button" className="text-sm font-semibold text-organic" onClick={() => setEdit({ ...edit, sizes: [...edit.sizes, { id: '', label: '', ml: 500, mrp: 0, stock: 0 }] })}>+ Add size</button></div></fieldset>
          <div><label className="label" htmlFor="ps">Specifications (one per line, Label: value)</label><textarea id="ps" rows={4} className="field" value={specText} onChange={(e) => setSpecText(e.target.value)} /></div>
          <div><label className="label" htmlFor="pm">Manufacturing information</label><textarea id="pm" rows={2} className="field" value={edit.manufacturingNote} onChange={(e) => setEdit({ ...edit, manufacturingNote: e.target.value })} /></div>
          <div className="flex items-center gap-3"><ProductImage product={edit} className="h-20 w-14" /><label className="btn-ghost cursor-pointer !border-forest/25 !px-4 !py-2 text-sm text-forest"><Upload size={14} />Upload image<input type="file" accept="image/*" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} /></label>{edit.image && <button type="button" className="text-sm underline" onClick={() => setEdit({ ...edit, image: undefined })}>Use placeholder</button>}</div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-[#13864B]" checked={edit.active} onChange={(e) => setEdit({ ...edit, active: e.target.checked })} />Active (visible in the shop)</label>
          <button className="btn-forest w-full">Save product</button></form>}
      </Modal>
      <ConfirmDialog open={!!del} title="Remove this product?" danger confirmLabel="Remove" onClose={() => setDel(null)} body={<>If <strong>{del?.name}</strong> has order or batch history it is deactivated instead of deleted, so records stay intact.</>} onConfirm={() => { if (!del) return; const r = api.deleteProduct(del.id); push(r.ok ? 'success' : 'error', r.ok ? `Product ${r.value}` : r.error); }} />
    </div>
  );
}
