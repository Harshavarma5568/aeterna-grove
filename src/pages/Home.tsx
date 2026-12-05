import { Suspense, lazy, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Factory, Home as HomeIcon, QrCode as QrIcon, Share2, ShieldCheck, Sprout, Users, Wallet, PackageCheck } from 'lucide-react';
import LeafMark from '@/components/LeafMark';
import ProductCard from '@/components/ProductCard';
import QrCode from '@/components/QrCode';
import ProductArt from '@/components/ProductArt';
import { useDB } from '@/store/db';
import { rewardForGeneration } from '@/domain/referral';
import { appUrl, inr } from '@/utils/format';
import SeedToBottle from './home/SeedToBottle';

const HeroScene = lazy(() => import('@/scenes/HeroScene').then((m) => ({ default: m.HeroScene })));

function Splash() {
  const [show, setShow] = useState(() => !sessionStorage.getItem('aeterna.splash'));
  useEffect(() => { if (!show) return; sessionStorage.setItem('aeterna.splash', '1'); const t = setTimeout(() => setShow(false), 1500); return () => clearTimeout(t); }, [show]);
  return (
    <AnimatePresence>{show && (
      <motion.div className="fixed inset-0 z-[120] grid place-items-center bg-forest-deep" exit={{ opacity: 0 }} transition={{ duration: 0.6 }}>
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.8 }}><LeafMark size={100} /></motion.div>
      </motion.div>)}
    </AnimatePresence>
  );
}

const WHY = [
  { icon: Factory, t: 'Our own manufacturing plant', d: 'We press the oil ourselves, so there is no middleman between the press and your kitchen.' },
  { icon: Sprout, t: 'Cold-pressed, slowly', d: 'Seeds are pressed at low temperature without chemical solvents.' },
  { icon: QrIcon, t: 'Batch-wise traceability', d: 'Every bottle carries a batch number and a QR code that opens its own record.' },
  { icon: HomeIcon, t: 'Direct to your home', d: 'Delivered by our own team or a courier, with a clear order timeline.' },
];

const TESTIMONIALS = [
  { n: 'Demo customer A', q: 'The batch QR on the bottle is a nice touch. I could see when my oil was pressed.' },
  { n: 'Demo customer B', q: 'Ordering was simple and the tracking timeline kept me informed.' },
  { n: 'Demo customer C', q: 'I liked sharing my referral link with family. Rewards only appear after their orders are delivered.' },
];

export default function Home() {
  const db = useDB((s) => s.db);
  const featured = db.products.filter((p) => p.active).slice(0, 4);
  const batch = db.batches[0];
  const g = (n: number) => rewardForGeneration(db, n);

  return (
    <>
      <Splash />
      <section className="relative isolate flex min-h-screen items-center overflow-hidden bg-forest-deep pt-24" style={{ background: 'radial-gradient(ellipse at 70% 50%, rgba(19,134,75,.3), transparent 60%), #03271D' }}>
        <div className="mx-auto grid w-full max-w-7xl items-center gap-6 px-6 md:grid-cols-[1.1fr_1fr]">
          <div className="text-cream">
            <p className="text-xs font-semibold tracking-[0.3em] text-gold">FROM OUR MANUFACTURING PLANT TO YOUR HOME.</p>
            <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2, duration: 0.8 }} className="mt-4 text-6xl font-semibold leading-[0.95] md:text-8xl">PURENESS BEGINS AT THE SOURCE.</motion.h1>
            <p className="mt-6 max-w-lg text-lg text-cream/80">From carefully selected seeds to freshly bottled cold-pressed oils, discover the journey of purity from our manufacturing plant to your home.</p>
            <div className="mt-8 flex flex-wrap gap-3"><Link to="/products" className="btn-gold">Explore Our Oils</Link><Link to="/manufacturing" className="btn-ghost text-cream">Discover Our Process</Link></div>
          </div>
          <div className="relative h-[52vh] md:h-[74vh]">
            <Suspense fallback={<div className="grid h-full place-items-center"><ProductArt category="groundnut" className="h-[70%] animate-drift" /></div>}><HeroScene /></Suspense>
          </div>
        </div>
      </section>

      <SeedToBottle />

      <section className="bg-cream px-6 py-24" aria-label="Featured cold-pressed oils">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-wrap items-end justify-between gap-3"><h2 className="text-5xl font-semibold text-forest md:text-6xl">Featured cold-pressed oils</h2><Link to="/products" className="btn-forest">See all oils</Link></div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{featured.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </div>
      </section>

      <section className="bg-white px-6 py-24" aria-label="Why AETERNA GROVE">
        <div className="mx-auto max-w-6xl"><h2 className="text-5xl font-semibold text-forest md:text-6xl">Why AETERNA GROVE?</h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{WHY.map(({ icon: I, t, d }) => <div key={t} className="rounded-3xl bg-cream p-6"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-forest text-gold"><I /></span><h3 className="mt-4 text-3xl font-semibold text-forest">{t}</h3><p className="mt-1 text-sm text-charcoal/70">{d}</p></div>)}</div></div>
      </section>

      <section className="bg-forest px-6 py-24 text-cream" aria-label="Factory transparency">
        <div className="mx-auto grid max-w-6xl items-center gap-10 md:grid-cols-2">
          <div><h2 className="text-5xl font-semibold md:text-6xl">See how it is made</h2><p className="mt-3 max-w-md text-cream/75">Ten production steps, from seed sourcing to dispatch, with the status and time of each step for every batch.</p><Link to="/manufacturing" className="btn-gold mt-6">Visit the production journey</Link>
            <p className="mt-4 text-xs text-cream/55">Sample batch records shown on this site are demo data until verified factory records are loaded.</p></div>
          <div className="grid grid-cols-2 gap-3">{['Seed sourcing', 'Inspection', 'Cold pressing', 'Quality check', 'Bottling', 'Dispatch'].map((s, i) => <div key={s} className="rounded-2xl border border-white/15 p-4"><p className="font-display text-3xl text-gold">{String(i + 1).padStart(2, '0')}</p><p className="text-sm">{s}</p></div>)}</div>
        </div>
      </section>

      <section className="bg-cream px-6 py-24" aria-label="Batch traceability">
        <div className="mx-auto grid max-w-6xl items-center gap-10 md:grid-cols-[1fr_auto]">
          <div><h2 className="text-5xl font-semibold text-forest md:text-6xl">Every bottle has a story</h2><p className="mt-3 max-w-xl text-charcoal/75">Each batch gets a unique number and QR code. Scan the label to see the raw material, press date, quality-check status and packaging details for that batch.</p>
            <div className="mt-5 flex flex-wrap gap-3"><Link to="/traceability" className="btn-forest">Trace a batch</Link>{batch && <Link to={`/traceability/${batch.id}`} className="btn-ghost !border-forest/25 text-forest">Open a sample batch</Link>}</div></div>
          {batch && <div className="rounded-3xl bg-white p-5 text-center shadow-lift"><QrCode value={appUrl(`/traceability/${batch.id}`)} size={150} download={false} /><p className="mt-2 text-sm font-semibold">{batch.batchNo}</p><p className="text-xs text-charcoal/55">Demo batch QR</p></div>}
        </div>
      </section>

      <section id="referral" className="bg-white px-6 py-24" aria-label="Customer referral programme">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-5xl font-semibold text-forest md:text-6xl">Share what you trust</h2>
          <p className="mt-3 max-w-2xl text-charcoal/75">Registration is free. When someone you referred, or someone they referred, receives a delivered order, you earn reward points across up to 32 generations. Points can be used on future orders or requested for withdrawal.</p>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {[{ i: Share2, t: 'Share your link', d: 'Every customer gets a personal referral code and link.' }, { i: PackageCheck, t: 'Orders get delivered', d: 'Rewards are created only after an order is delivered. Never on registration.' }, { i: Wallet, t: 'Use or withdraw', d: 'Spend points on oils, or request a withdrawal from ₹500.' }].map(({ i: I, t, d }) => <div key={t} className="rounded-3xl bg-cream p-6"><I className="text-organic" /><h3 className="mt-3 text-3xl font-semibold text-forest">{t}</h3><p className="mt-1 text-sm text-charcoal/70">{d}</p></div>)}
          </div>
          <div className="mt-8 rounded-3xl bg-forest p-6 text-cream">
            <p className="font-semibold text-gold">Reward for each delivered order, per generation (1 point = ₹1)</p>
            <div className="mt-3 flex flex-wrap gap-2 text-sm">{[1, 2, 3].map((n) => <span key={n} className="rounded-full bg-white/10 px-4 py-2">Generation {n}: <strong>{inr(g(n))}</strong></span>)}<span className="rounded-full bg-white/10 px-4 py-2">Generations 4 to 32: <strong>{inr(g(4))}</strong> each</span></div>
            <p className="mt-4 text-xs text-cream/65">Rewards depend on eligible delivered orders in your actual referral chain and are not guaranteed. Only people who really exist in your chain can earn. Registration itself is not a source of income. Demo values: the reward model needs independent legal and tax review before launch.</p>
          </div>
          <div className="mt-6 flex flex-wrap gap-3"><Link to="/register" className="btn-gold"><Users size={16} />Create free account</Link><Link to="/login" className="btn-ghost !border-forest/25 text-forest">Try the demo</Link></div>
        </div>
      </section>

      <section className="bg-cream px-6 py-20" aria-label="Customer testimonials">
        <div className="mx-auto max-w-6xl"><h2 className="text-5xl font-semibold text-forest">What customers say</h2><p className="mt-1 text-xs font-semibold text-[#8a6410]">DEMO CONTENT. These are sample testimonials, not real customer reviews.</p>
          <div className="mt-8 grid gap-5 md:grid-cols-3">{TESTIMONIALS.map((t) => <figure key={t.n} className="rounded-3xl bg-white p-6 shadow-lift"><ShieldCheck className="text-organic" /><blockquote className="mt-3 text-charcoal/80">“{t.q}”</blockquote><figcaption className="mt-3 text-sm font-semibold text-forest">{t.n} (demo)</figcaption></figure>)}</div></div>
      </section>
    </>
  );
}
