import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { useMe } from '@/hooks/useMe';
import { api } from '@/store/api';
import { useToast } from '@/store/toast';
import { Badge, Card, DemoNote, Empty, Modal, PageHeader, prettyStatus, statusTone } from '@/components/ui';
import Timeline from '@/components/Timeline';
import { fmtDate, inr } from '@/utils/format';

export default function OrderDetail() {
  const { orderId } = useParams();
  const { orders, db } = useMe();
  const push = useToast((s) => s.push);
  const [open, setOpen] = useState(false); const [reason, setReason] = useState('');
  const o = orders.find((x) => x.id === orderId);
  if (!o) return <Empty title="Order not found" hint="This order does not belong to your account." action={<Link to="/account/orders" className="btn-forest">Back to orders</Link>} />;
  const ret = db.returns.find((r) => r.id === o.returnId);
  const batches = o.batchIds.map((id) => db.batches.find((b) => b.id === id)).filter(Boolean);
  const d = o.delivery;
  const submit = () => { const r = api.requestReturn(o.id, reason); if (!r.ok) { push('error', r.error); return; } push('success', 'Return requested. Our team will review it.'); setOpen(false); setReason(''); };

  return (
    <div className="space-y-6">
      <PageHeader title={`Order ${o.number}`} subtitle={`Placed ${fmtDate(o.createdAt)}`} actions={<Badge tone={statusTone(o.status)}>{prettyStatus(o.status)}</Badge>} />
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <Card title="Order timeline"><Timeline entries={o.timeline} /></Card>
          <Card title="Items"><table className="tbl"><thead><tr><th>Oil</th><th>Size</th><th>Qty</th><th className="text-right">Price</th></tr></thead><tbody>{o.items.map((i) => <tr key={i.productId + i.sizeId}><td><Link className="underline" to={`/products/${i.productId}`}>{i.name}</Link></td><td>{i.sizeLabel}</td><td>{i.qty}</td><td className="text-right">{inr(i.unitPrice * i.qty)}</td></tr>)}</tbody></table></Card>
          <Card title="Batches in this order">
            {batches.length === 0 ? <p className="text-sm text-charcoal/60">Batch numbers are linked once your oil is prepared.</p> : <ul className="space-y-2 text-sm">{batches.map((b) => b && <li key={b.id} className="flex items-center justify-between rounded-xl bg-cream p-3"><span><strong>{b.batchNo}</strong><br /><span className="text-xs text-charcoal/60">Produced {fmtDate(b.productionDate)}</span></span><Link to={`/traceability/${b.id}`} className="font-semibold text-organic underline">Trace this batch</Link></li>)}</ul>}
          </Card>
        </div>
        <div className="space-y-6">
          <Card title="Payment">
            <dl className="space-y-1.5 text-sm">{[['Subtotal', inr(o.subtotal)], ['Delivery', o.deliveryCharge ? inr(o.deliveryCharge) : 'Free'], [`Points redeemed (${o.redeemedPoints})`, `−${inr(o.redeemedAmount)}`]].map(([k, v]) => <div key={k} className="flex justify-between"><dt className="text-charcoal/60">{k}</dt><dd>{v}</dd></div>)}<div className="flex justify-between border-t border-forest/10 pt-2 text-base font-bold"><dt>Payable</dt><dd>{inr(o.payable)}</dd></div></dl>
            <p className="mt-2 text-xs text-charcoal/55">{o.paymentMethod} · {o.paymentStatus === 'DEMO_PAID' ? 'Demo payment received' : 'Demo: pay on delivery'}</p>
          </Card>
          <Card title="Delivery">
            <div className="space-y-1 text-sm"><p><span className="text-charcoal/60">Method:</span> {d.method === 'OWN_TEAM' ? 'Our own delivery team' : d.method === 'COURIER' ? 'Third-party courier' : 'To be assigned'}</p>
              {d.method === 'COURIER' && <><p><span className="text-charcoal/60">Courier:</span> {d.courier}</p><p><span className="text-charcoal/60">Tracking no.:</span> {d.trackingNumber ?? '—'}</p>{d.trackingUrl && <a href={d.trackingUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-organic underline">Open courier tracking <ExternalLink size={14} /></a>}<p><span className="text-charcoal/60">Dispatched:</span> {fmtDate(d.dispatchDate)}</p><p><span className="text-charcoal/60">Expected:</span> {fmtDate(d.expectedDelivery)}</p></>}
              <p className="pt-2 text-xs text-charcoal/55">Shows status updates only, not live GPS tracking.</p></div>
            <p className="mt-3 border-t border-forest/10 pt-3 text-sm"><span className="text-charcoal/60">Deliver to:</span><br />{o.address.name}, {o.address.line1}, {o.address.city} {o.address.pincode}</p>
          </Card>
          {o.status === 'DELIVERED' && <button className="btn-ghost w-full !border-forest/25 text-forest" onClick={() => setOpen(true)}>Request a return</button>}
          {ret && <Card title="Return"><p className="text-sm"><Badge tone={statusTone(ret.status)}>{prettyStatus(ret.status)}</Badge></p><p className="mt-2 text-sm text-charcoal/70">{ret.reason}</p>{ret.decision && <p className="mt-2 text-sm"><strong>Decision:</strong> {ret.decision.reason}</p>}</Card>}
          <DemoNote>Demo order. Payment and tracking are simulated.</DemoNote>
        </div>
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Request a return">
        <label className="label" htmlFor="rr">What is wrong with the order?</label><textarea id="rr" rows={4} className="field" value={reason} onChange={(e) => setReason(e.target.value)} />
        <p className="mt-2 text-xs text-charcoal/60">Our team reviews every return individually. Requesting a return does not automatically cancel referral rewards linked to this order.</p>
        <button className="btn-forest mt-4 w-full" onClick={submit}>Submit request</button>
      </Modal>
    </div>
  );
}
