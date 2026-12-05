import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { useDB } from '@/store/db';
import { api } from '@/store/api';
import { useToast } from '@/store/toast';
import { usePermission } from '@/hooks/useAuth';
import { adminNextStatuses, nextNormalStatus } from '@/domain/orders';
import type { Order, RewardAction } from '@/domain/types';
import { Badge, Card, DemoNote, Empty, Modal, PageHeader, prettyStatus, statusTone } from '@/components/ui';
import Timeline from '@/components/Timeline';
import { fmtDate, inr } from '@/utils/format';

function OrderModal({ id, onClose }: { id: string; onClose: () => void }) {
  const db = useDB((s) => s.db); const push = useToast((s) => s.push); const can = usePermission();
  const o = db.orders.find((x) => x.id === id) as Order;
  const canUpdate = can('orders.update');
  const [to, setTo] = useState(''); const [note, setNote] = useState('');
  const [d, setD] = useState({ method: o.delivery.method, courier: o.delivery.courier ?? '', trackingNumber: o.delivery.trackingNumber ?? '', trackingUrl: o.delivery.trackingUrl ?? '', dispatchDate: o.delivery.dispatchDate?.slice(0, 10) ?? '', expectedDelivery: o.delivery.expectedDelivery?.slice(0, 10) ?? '' });
  const customer = db.customers.find((c) => c.id === o.customerId);
  const next = adminNextStatuses(o.status); const quick = nextNormalStatus(o);
  const run = (status: typeof o.status) => { const r = api.updateOrderStatus(o.id, status, note || undefined); push(r.ok ? 'success' : 'error', r.ok ? `Order is now ${prettyStatus(status)}` : r.error); if (r.ok) { setNote(''); setTo(''); } };
  const saveDelivery = () => { const r = api.updateDelivery(o.id, { method: d.method, courier: d.courier || undefined, trackingNumber: d.trackingNumber || undefined, trackingUrl: d.trackingUrl || undefined, dispatchDate: d.dispatchDate || undefined, expectedDelivery: d.expectedDelivery || undefined }); push(r.ok ? 'success' : 'error', r.ok ? 'Delivery details saved' : r.error); };
  const sel = (id: string) => { const r = api.associateBatches(o.id, o.batchIds.includes(id) ? o.batchIds.filter((x) => x !== id) : [...o.batchIds, id]); if (!r.ok) push('error', r.error); };
  const productIds = o.items.map((i) => i.productId);
  const ret = db.returns.find((r) => r.id === o.returnId);

  return (
    <Modal open onClose={onClose} title={`Order ${o.number}`}>
      <div className="space-y-5 text-sm">
        <p><Badge tone={statusTone(o.status)}>{prettyStatus(o.status)}</Badge> · {customer?.name} · {fmtDate(o.createdAt)} · {inr(o.payable)}{o.redeemedPoints ? ` (after ${o.redeemedPoints} points)` : ''}</p>
        <ul className="rounded-xl bg-cream p-3">{o.items.map((i) => <li key={i.productId + i.sizeId}>{i.qty} × {i.name} ({i.sizeLabel})</li>)}</ul>
        <p className="rounded-xl bg-cream p-3">{o.address.name}, {o.address.line1}, {o.address.city} {o.address.pincode} · {o.address.phone}</p>
        {canUpdate && next.length > 0 && <div className="space-y-2 rounded-2xl border border-forest/10 p-3"><p className="font-semibold">Update status</p>
          <div className="flex flex-wrap gap-2">{quick && <button className="btn-forest !px-4 !py-2 text-xs" onClick={() => run(quick)}>Advance to {prettyStatus(quick)}<ChevronRight size={14} /></button>}
            <select className="field !w-auto !py-2" aria-label="Choose status" value={to} onChange={(e) => setTo(e.target.value)}><option value="">Choose status…</option>{next.map((s) => <option key={s} value={s}>{prettyStatus(s)}</option>)}</select>
            <button className="btn-ghost !border-forest/25 !px-4 !py-2 text-xs text-forest" disabled={!to} onClick={() => run(to as never)}>Apply</button></div>
          <input className="field !py-2" placeholder="Note (optional)" aria-label="Status note" value={note} onChange={(e) => setNote(e.target.value)} />
          <p className="text-xs text-charcoal/55">Setting Delivered credits referral rewards once. Cancelling returns stock and any redeemed points.</p></div>}
        {o.status === 'RETURN_REQUESTED' && <p className="rounded-xl bg-gold/25 p-3">A return is waiting for review in the Returns tab.</p>}
        <fieldset disabled={!canUpdate} className="space-y-2 rounded-2xl border border-forest/10 p-3"><legend className="px-1 font-semibold">Delivery</legend>
          <select className="field !py-2" aria-label="Delivery method" value={d.method} onChange={(e) => setD({ ...d, method: e.target.value as never })}><option value="UNASSIGNED">Unassigned</option><option value="OWN_TEAM">Own factory delivery team</option><option value="COURIER">Third-party courier</option></select>
          {d.method === 'COURIER' && <div className="grid grid-cols-2 gap-2"><input className="field !py-2" placeholder="Courier company" aria-label="Courier company" value={d.courier} onChange={(e) => setD({ ...d, courier: e.target.value })} /><input className="field !py-2" placeholder="Tracking number" aria-label="Tracking number" value={d.trackingNumber} onChange={(e) => setD({ ...d, trackingNumber: e.target.value })} /><input className="field col-span-2 !py-2" placeholder="Tracking URL (https://…)" aria-label="Tracking URL" value={d.trackingUrl} onChange={(e) => setD({ ...d, trackingUrl: e.target.value })} /></div>}
          <div className="grid grid-cols-2 gap-2"><label className="text-xs">Dispatch date<input type="date" className="field !py-2" value={d.dispatchDate} onChange={(e) => setD({ ...d, dispatchDate: e.target.value })} /></label><label className="text-xs">Expected delivery<input type="date" className="field !py-2" value={d.expectedDelivery} onChange={(e) => setD({ ...d, expectedDelivery: e.target.value })} /></label></div>
          {canUpdate && <button className="btn-forest !px-4 !py-2 text-xs" onClick={saveDelivery}>Save delivery details</button>}</fieldset>
        <fieldset disabled={!canUpdate} className="rounded-2xl border border-forest/10 p-3"><legend className="px-1 font-semibold">Production batches</legend>
          {db.batches.filter((b) => productIds.includes(b.productId)).map((b) => <label key={b.id} className="flex items-center gap-2 py-1"><input type="checkbox" className="accent-[#13864B]" checked={o.batchIds.includes(b.id)} onChange={() => sel(b.id)} />{b.batchNo} <span className="text-xs text-charcoal/50">· {fmtDate(b.productionDate)}</span></label>)}</fieldset>
        {ret && <p className="rounded-xl bg-cream p-3"><strong>Return {ret.id}:</strong> {ret.reason} <Badge tone={statusTone(ret.status)}>{prettyStatus(ret.status)}</Badge></p>}
        <div><p className="mb-2 font-semibold">Timeline</p><Timeline entries={o.timeline} /></div>
      </div>
    </Modal>
  );
}

function ReturnsTab() {
  const db = useDB((s) => s.db); const push = useToast((s) => s.push); const canDecide = usePermission()('returns.decide');
  const [id, setId] = useState<string | null>(null);
  const [approve, setApprove] = useState(true); const [reason, setReason] = useState(''); const [action, setAction] = useState<RewardAction>('RETAIN'); const [pct, setPct] = useState(50);
  const rr = db.returns.find((r) => r.id === id);
  const impacted = rr ? db.txns.filter((t) => t.orderId === rr.orderId && t.type === 'REFERRAL_REWARD') : [];
  const submit = () => { if (!rr) return; const r = api.decideReturn(rr.id, { approve, reason, rewardAction: approve ? action : undefined, partialPct: action === 'PARTIAL' ? pct : undefined }); if (!r.ok) return push('error', r.error); push('success', approve ? 'Return approved' : 'Return rejected'); setId(null); setReason(''); };
  return (
    <>
      <Card>{db.returns.length === 0 ? <Empty title="No return requests" /> : <div className="overflow-x-auto"><table className="tbl"><thead><tr><th>Return</th><th>Order</th><th>Customer</th><th>Reason</th><th>Status</th><th>Decision</th><th /></tr></thead>
        <tbody>{db.returns.map((r) => { const o = db.orders.find((x) => x.id === r.orderId); return <tr key={r.id}><td>{r.id}</td><td>{o?.number}</td><td>{db.customers.find((c) => c.id === r.customerId)?.name}</td><td className="max-w-xs text-xs">{r.reason}</td><td><Badge tone={statusTone(r.status)}>{prettyStatus(r.status)}</Badge></td>
          <td className="max-w-xs text-xs">{r.decision ? <>{r.decision.reason}<br /><span className="text-charcoal/55">{r.decision.rewardAction ? `Rewards: ${prettyStatus(r.decision.rewardAction)}${r.decision.partialPct ? ` ${r.decision.partialPct}%` : ''} · ` : ''}{r.decision.by}, {fmtDate(r.decision.at)}</span></> : '—'}</td>
          <td>{r.status === 'REQUESTED' && canDecide && <button className="btn-forest !px-3 !py-1.5 text-xs" onClick={() => setId(r.id)}>Review</button>}</td></tr>; })}</tbody></table></div>}</Card>
      <Modal open={!!rr} onClose={() => setId(null)} title={`Review ${rr?.id ?? ''}`}>
        {rr && <div className="space-y-3 text-sm"><p className="rounded-xl bg-cream p-3">{rr.reason}</p>
          <div className="flex gap-2">{[true, false].map((v) => <button key={String(v)} onClick={() => setApprove(v)} aria-pressed={approve === v} className={`flex-1 rounded-full border px-4 py-2 font-semibold ${approve === v ? 'border-forest bg-forest text-cream' : 'border-forest/20'}`}>{v ? 'Approve return' : 'Reject return'}</button>)}</div>
          {approve && <div className="space-y-2"><label className="label" htmlFor="ra">What happens to the referral rewards from this order?</label>
            <select id="ra" className="field" value={action} onChange={(e) => setAction(e.target.value as RewardAction)}><option value="RETAIN">Retain rewards</option><option value="REVERSE_ALL">Reverse all related rewards</option><option value="PARTIAL">Partial adjustment</option></select>
            {action === 'PARTIAL' && <label className="block text-xs">Adjustment percentage<input type="number" min={1} max={99} className="field mt-1" value={pct} onChange={(e) => setPct(Number(e.target.value))} /></label>}
            <p className="text-xs text-charcoal/60">{impacted.length} reward transaction(s) totalling {impacted.reduce((n, t) => n + t.points, 0)} points are linked to this order.</p></div>}
          {!approve && <p className="text-xs text-charcoal/60">Rejecting keeps all rewards exactly as they were.</p>}
          <div><label className="label" htmlFor="rd">Reason (recorded with your name and the time)</label><textarea id="rd" rows={2} className="field" value={reason} onChange={(e) => setReason(e.target.value)} /></div>
          <button className="btn-forest w-full" onClick={submit}>Record decision</button></div>}
      </Modal>
    </>
  );
}

export default function AdminOrders() {
  const db = useDB((s) => s.db);
  const [tab, setTab] = useState<'orders' | 'returns'>('orders'); const [q, setQ] = useState(''); const [st, setSt] = useState(''); const [open, setOpen] = useState<string | null>(null);
  const list = db.orders.filter((o) => (!st || o.status === st) && (o.number.toLowerCase().includes(q.toLowerCase()) || (db.customers.find((c) => c.id === o.customerId)?.name ?? '').toLowerCase().includes(q.toLowerCase())));
  const pendingReturns = db.returns.filter((r) => r.status === 'REQUESTED').length;
  return (
    <div className="space-y-5">
      <PageHeader title="Orders and returns" subtitle="Update statuses, assign delivery, link batches and review returns." />
      <div role="tablist" className="flex gap-2">{(['orders', 'returns'] as const).map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`rounded-full px-5 py-2 text-sm font-semibold capitalize ${tab === t ? 'bg-forest text-gold' : 'bg-white text-forest'}`}>{t}{t === 'returns' && pendingReturns > 0 ? ` (${pendingReturns})` : ''}</button>)}</div>
      {tab === 'returns' ? <ReturnsTab /> : (<>
        <div className="flex flex-wrap gap-2"><input className="field max-w-xs" placeholder="Search order or customer" aria-label="Search orders" value={q} onChange={(e) => setQ(e.target.value)} /><select className="field !w-auto" aria-label="Filter by status" value={st} onChange={(e) => setSt(e.target.value)}><option value="">All statuses</option>{['ORDER_PLACED', 'ORDER_CONFIRMED', 'PREPARING', 'QUALITY_CHECK', 'PACKAGED', 'DISPATCHED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'RETURN_REQUESTED', 'RETURNED'].map((s) => <option key={s} value={s}>{prettyStatus(s)}</option>)}</select></div>
        <Card>{list.length === 0 ? <Empty title="No orders match" /> : <div className="overflow-x-auto"><table className="tbl"><thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Items</th><th>Payable</th><th>Delivery</th><th>Status</th><th /></tr></thead>
          <tbody>{list.map((o) => <tr key={o.id}><td className="font-semibold">{o.number}</td><td>{db.customers.find((c) => c.id === o.customerId)?.name}</td><td>{fmtDate(o.createdAt)}</td><td>{o.items.reduce((n, i) => n + i.qty, 0)}</td><td>{inr(o.payable)}</td><td className="text-xs">{o.delivery.method === 'COURIER' ? o.delivery.courier : o.delivery.method === 'OWN_TEAM' ? 'Own team' : '—'}</td><td><Badge tone={statusTone(o.status)}>{prettyStatus(o.status)}</Badge></td><td><button className="btn-ghost !border-forest/25 !px-3 !py-1.5 text-xs text-forest" onClick={() => setOpen(o.id)}>Open</button></td></tr>)}</tbody></table></div>}</Card></>)}
      {open && <OrderModal id={open} onClose={() => setOpen(null)} />}
      <DemoNote>Status changes are simulated. No live courier tracking is connected.</DemoNote>
    </div>
  );
}
