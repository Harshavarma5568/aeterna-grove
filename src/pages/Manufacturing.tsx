import { useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Camera, CheckCircle2, CircleDashed, Loader2 } from 'lucide-react';
import { useDB } from '@/store/db';
import { PRODUCTION_STAGES } from '@/domain/config';
import { fmtDateTime } from '@/utils/format';
import { Badge, DemoNote, prettyStatus, statusTone } from '@/components/ui';
import { usePrefersReducedMotion } from '@/utils/webgl';

export default function Manufacturing() {
  const db = useDB((s) => s.db);
  const [batchId, setBatchId] = useState(db.batches.find((b) => b.stages.every((s) => s.status === 'COMPLETED'))?.id ?? db.batches[0]?.id);
  const batch = db.batches.find((b) => b.id === batchId);
  const product = db.products.find((p) => p.id === batch?.productId);
  const reduced = usePrefersReducedMotion();

  return (
    <div className="pb-24">
      <section className="bg-forest px-6 pb-16 pt-32 text-cream">
        <div className="mx-auto max-w-5xl"><p className="text-sm font-semibold tracking-widest text-gold">MANUFACTURING TRANSPARENCY</p>
          <h1 className="mt-3 text-6xl font-semibold leading-none md:text-7xl">From our manufacturing plant to your home</h1>
          <p className="mt-4 max-w-2xl text-cream/75">Ten steps take a seed to a sealed bottle. Pick a batch to see how far it has travelled through them.</p></div>
      </section>
      <div className="mx-auto max-w-5xl px-4 pt-8 sm:px-6">
        <DemoNote>Everything on this page is DEMO DATA. No verified factory record, certification or laboratory result has been loaded. Verified records will replace it once the plant supplies them.</DemoNote>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <label htmlFor="b" className="text-sm font-semibold">Show the journey of batch</label>
          <select id="b" className="field !w-auto" value={batchId} onChange={(e) => setBatchId(e.target.value)}>{db.batches.map((b) => <option key={b.id} value={b.id}>{b.batchNo} · {db.products.find((p) => p.id === b.productId)?.name.replace('Cold-Pressed ', '')}</option>)}</select>
          {batch && <Link to={`/traceability/${batch.id}`} className="font-semibold text-organic underline">Open its traceability page</Link>}
        </div>
        <ol className="relative mt-10 space-y-8 border-l-2 border-organic/25 pl-8">
          {PRODUCTION_STAGES.map((s, i) => {
            const st = batch?.stages.find((x) => x.key === s.key);
            const Icon = st?.status === 'COMPLETED' ? CheckCircle2 : st?.status === 'IN_PROGRESS' ? Loader2 : CircleDashed;
            return (
              <motion.li key={s.key} initial={reduced ? false : { opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.45 }} className="relative grid gap-4 md:grid-cols-[1fr_16rem]">
                <span className="absolute -left-[45px] top-1 grid h-8 w-8 place-items-center rounded-full bg-white text-organic ring-2 ring-organic/30"><Icon size={18} /></span>
                <div><p className="font-display text-xl text-gold">Step {String(i + 1).padStart(2, '0')}</p><h2 className="text-3xl font-semibold text-forest">{s.title}</h2><p className="mt-1 text-charcoal/75">{s.description}</p>
                  <p className="mt-2 flex flex-wrap items-center gap-2 text-sm"><Badge tone={statusTone(st?.status ?? 'PENDING')}>{prettyStatus(st?.status ?? 'PENDING')}</Badge><span className="text-charcoal/55">{st?.at ? fmtDateTime(st.at) : 'No timestamp recorded'}</span></p></div>
                <div className="grid h-32 place-items-center rounded-2xl border border-dashed border-forest/25 bg-white text-xs text-charcoal/50"><span className="flex items-center gap-2"><Camera size={16} />Photo or video placeholder</span></div>
              </motion.li>
            );
          })}
        </ol>
        {batch && product && <div className="mt-12 rounded-3xl bg-white p-6 shadow-lift"><p className="text-sm text-charcoal/60">Selected batch</p><p className="text-3xl font-semibold text-forest">{batch.batchNo}</p><p className="text-sm text-charcoal/70">{product.name} · QC {batch.qcStatus.toLowerCase()} · produced {batch.productionDate}</p></div>}
      </div>
    </div>
  );
}
