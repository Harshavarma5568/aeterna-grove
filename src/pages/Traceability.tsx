import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, CircleDashed, Loader2, ShieldAlert } from 'lucide-react';
import { useDB } from '@/store/db';
import { findBatch } from '@/domain/catalog';
import { categoryName } from '@/domain/config';
import { fmtDate, fmtDateTime, appUrl } from '@/utils/format';
import { Badge, Card, Empty, prettyStatus, statusTone } from '@/components/ui';
import QrCode from '@/components/QrCode';

export function TraceabilityLookup() {
  const db = useDB((s) => s.db);
  const [q, setQ] = useState('');
  const [err, setErr] = useState('');
  const nav = useNavigate();
  const go = (e: React.FormEvent) => { e.preventDefault(); const b = findBatch(db, q.trim()); if (!b) { setErr('No batch matches that number. Check the label on your bottle.'); return; } nav(`/traceability/${b.id}`); };
  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 sm:px-6">
      <h1 className="py-6 text-6xl font-semibold text-forest">Trace your bottle</h1>
      <p className="text-charcoal/70">Scan the QR code on your bottle, or type the batch number printed on the label.</p>
      <form onSubmit={go} className="mt-5 flex gap-2"><input className="field" aria-label="Batch number" placeholder="e.g. AG-GR-261101-01" value={q} onChange={(e) => { setQ(e.target.value); setErr(''); }} /><button className="btn-forest shrink-0">Find batch</button></form>
      {err && <p className="mt-2 text-sm text-red-700" role="alert">{err}</p>}
      <h2 className="mb-3 mt-10 text-3xl font-semibold text-forest">Recent demo batches</h2>
      <div className="grid gap-3 sm:grid-cols-2">{db.batches.slice(0, 8).map((b) => <Link key={b.id} to={`/traceability/${b.id}`} className="card p-4 hover:-translate-y-0.5"><p className="font-semibold text-forest">{b.batchNo}</p><p className="text-sm text-charcoal/60">{db.products.find((p) => p.id === b.productId)?.name} · {fmtDate(b.productionDate)}</p></Link>)}</div>
    </div>
  );
}

export default function Traceability() {
  const { batchId } = useParams();
  const db = useDB((s) => s.db);
  const batch = batchId ? findBatch(db, batchId) : undefined;
  if (!batch) return <div className="mx-auto max-w-xl px-6 py-16"><Empty title="Batch not found" hint="This QR code or batch number does not match any record." action={<Link to="/traceability" className="btn-forest">Search batches</Link>} /></div>;
  const product = db.products.find((p) => p.id === batch.productId);
  const url = appUrl(`/traceability/${batch.id}`);
  const rows: [string, string][] = [
    ['Batch number', batch.batchNo], ['Raw material', batch.rawMaterial], ['Sourcing', batch.sourcing], ['Production date', fmtDate(batch.productionDate)], ['Manufacturing facility', batch.facility],
    ['Cold-pressing date', fmtDate(batch.coldPressDate)], ['Packaging date', fmtDate(batch.packagingDate)], ['Best before', batch.bestBefore ? fmtDate(batch.bestBefore) : 'Not recorded'], ['Quantity produced', `${batch.qtyProduced} bottles`],
  ];
  return (
    <div className="mx-auto max-w-5xl px-4 pb-24 sm:px-6">
      {batch.isDemo && <div className="mb-5 flex items-center gap-3 rounded-2xl bg-gold/30 p-4 font-semibold text-[#6d4f0c]" role="note"><ShieldAlert />DEMO DATA — NOT A VERIFIED PRODUCTION RECORD.</div>}
      <div className="grid gap-6 md:grid-cols-[1fr_16rem]">
        <div><p className="text-sm font-semibold tracking-widest text-organic">BATCH TRACEABILITY</p><h1 className="text-5xl font-semibold text-forest md:text-6xl">{batch.batchNo}</h1>
          {product && <p className="mt-2 text-lg">{product.name} <span className="text-charcoal/60">· {categoryName(product.category)}</span></p>}
          <p className="mt-3 flex flex-wrap items-center gap-2 text-sm">Quality check: <Badge tone={statusTone(batch.qcStatus)}>{prettyStatus(batch.qcStatus)}</Badge></p></div>
        <div className="text-center"><QrCode value={url} size={150} filename={batch.batchNo} /><p className="mt-1 text-xs text-charcoal/55">Scans to this page</p></div>
      </div>
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card title="Batch details"><dl className="divide-y divide-forest/10 text-sm">{rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2.5"><dt className="text-charcoal/60">{k}</dt><dd className="text-right font-medium">{v}</dd></div>)}</dl></Card>
        <Card title="Quality and packaging">
          <p className="text-sm font-semibold">Quality documents</p>
          {batch.qcDocuments.length === 0 ? <p className="text-sm text-charcoal/60">No quality documents have been attached to this batch.</p> : <ul className="mt-1 list-inside list-disc text-sm">{batch.qcDocuments.map((d) => <li key={d}>{d}</li>)}</ul>}
          <p className="mt-4 text-sm font-semibold">Dispatch</p><p className="text-sm text-charcoal/70">{batch.dispatchInfo ?? 'No dispatch has been recorded for this batch yet.'}</p>
        </Card>
      </div>
      <Card title="Manufacturing journey" className="mt-6">
        <ol className="space-y-3">{batch.stages.map((s) => { const Icon = s.status === 'COMPLETED' ? CheckCircle2 : s.status === 'IN_PROGRESS' ? Loader2 : CircleDashed; return (
          <li key={s.key} className="flex items-center gap-3 text-sm"><Icon size={18} className={s.status === 'COMPLETED' ? 'text-organic' : 'text-charcoal/40'} /><span className="flex-1 font-medium">{s.title}</span><Badge tone={statusTone(s.status)}>{prettyStatus(s.status)}</Badge><span className="hidden w-44 text-right text-charcoal/55 sm:block">{s.at ? fmtDateTime(s.at) : '—'}</span></li>); })}</ol>
      </Card>
      {product && <p className="mt-6 text-center"><Link to={`/products/${product.id}`} className="btn-forest">View {product.name}</Link></p>}
    </div>
  );
}
