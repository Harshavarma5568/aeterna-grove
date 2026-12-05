import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Star } from 'lucide-react';
import { ProductViewer } from '@/scenes/HeroScene';
import { useDB } from '@/store/db';
import { useCart } from '@/store/cart';
import { useToast } from '@/store/toast';
import { Badge, Empty, QtyStepper, DemoNote } from '@/components/ui';
import ProductCard, { stockInfo } from '@/components/ProductCard';
import QrCode from '@/components/QrCode';
import { categoryName } from '@/domain/config';
import { sellingPrice } from '@/domain/pricing';
import { appUrl, fmtDate, inr } from '@/utils/format';

const TABS = ['Specifications', 'Manufacturing', 'Batch information'] as const;

export default function ProductDetail() {
  const { productId } = useParams();
  const db = useDB((s) => s.db);
  const add = useCart((s) => s.add), open = useCart((s) => s.openDrawer), push = useToast((s) => s.push);
  const nav = useNavigate();
  const p = db.products.find((x) => x.id === productId);
  const [sizeId, setSizeId] = useState<string>('');
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState<(typeof TABS)[number]>('Specifications');

  if (!p) return <div className="mx-auto max-w-xl px-6 py-16"><Empty title="Product not found" hint="It may have been removed." action={<Link to="/products" className="btn-forest">Back to oils</Link>} /></div>;
  const size = p.sizes.find((s) => s.id === sizeId) ?? p.sizes.find((s) => s.stock > 0) ?? p.sizes[0];
  const price = sellingPrice(p, size);
  const st = stockInfo(size.stock, db.settings.inventory.lowStockThreshold);
  const batches = db.batches.filter((b) => b.productId === p.id).sort((a, b) => b.productionDate.localeCompare(a.productionDate));
  const latest = batches[0];
  const related = db.products.filter((x) => x.active && x.id !== p.id).slice(0, 4);
  const canBuy = p.active && size.stock > 0;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
      <nav className="py-4 text-sm text-charcoal/60" aria-label="Breadcrumb"><Link to="/products" className="hover:underline">Oils</Link> / <Link to={`/products?cat=${p.category}`} className="hover:underline">{categoryName(p.category)}</Link></nav>
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="h-[440px] overflow-hidden rounded-[2rem] bg-cream shadow-lift ring-1 ring-forest/5 lg:h-[580px]">{p.image ? <img src={p.image} alt={p.name} className="h-full w-full object-contain p-8" /> : <ProductViewer category={p.category} name={p.name} />}</div>
        <div>
          <Badge tone="gold">{categoryName(p.category)}</Badge> {!p.active && <Badge tone="red">Unavailable</Badge>}
          <h1 className="mt-3 text-6xl font-semibold leading-none text-forest">{p.name}</h1>
          <p className="mt-2 flex items-center gap-1 text-sm text-charcoal/65"><Star size={14} className="fill-gold text-gold" />{p.rating.toFixed(1)} · {p.ratingCount} ratings <span className="text-xs">(demo data)</span></p>
          <p className="mt-4 max-w-prose text-charcoal/80">{p.description}</p>
          <p className="mt-5 text-4xl font-bold">{inr(price)} <span className="text-lg font-normal text-charcoal/45 line-through">{inr(size.mrp)}</span> {p.discountPct > 0 && <Badge tone="green">{p.discountPct}% off</Badge>}</p>
          <fieldset className="mt-5"><legend className="label">Bottle size</legend>
            <div className="flex flex-wrap gap-2">{p.sizes.map((s) => <button key={s.id} onClick={() => setSizeId(s.id)} aria-pressed={s.id === size.id} className={`rounded-2xl border px-4 py-2 text-sm font-semibold ${s.id === size.id ? 'border-forest bg-forest text-cream' : 'border-forest/20 bg-white'} ${s.stock <= 0 ? 'opacity-50' : ''}`}>{s.label}<span className="block text-xs font-normal opacity-80">{inr(sellingPrice(p, s))}</span></button>)}</div></fieldset>
          <p className="mt-3"><Badge tone={st.tone}>{st.t}</Badge></p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <QtyStepper value={qty} onChange={setQty} max={Math.max(1, size.stock)} />
            <button className="btn-forest" disabled={!canBuy} onClick={() => { add(p.id, size.id, qty); push('success', `${p.name} (${size.label}) added to cart`); open(); }}>Add to cart</button>
            <button className="btn-gold" disabled={!canBuy} onClick={() => { add(p.id, size.id, qty); nav('/checkout'); }}>Buy now</button>
          </div>
          <div className="mt-8 flex gap-2 border-b border-forest/10" role="tablist">{TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`-mb-px border-b-2 px-3 py-2 text-sm font-semibold ${tab === t ? 'border-gold text-forest' : 'border-transparent text-charcoal/55'}`}>{t}</button>)}</div>
          <div className="mt-4 text-sm text-charcoal/80">
            {tab === 'Specifications' && <dl className="divide-y divide-forest/10 rounded-2xl bg-white px-4">{p.specs.map((s) => <div key={s.label} className="flex justify-between gap-4 py-2.5"><dt className="text-charcoal/60">{s.label}</dt><dd className="text-right font-medium">{s.value}</dd></div>)}</dl>}
            {tab === 'Manufacturing' && <div className="space-y-3"><p>{p.manufacturingNote}</p><Link to="/manufacturing" className="font-semibold text-organic underline">See the full production journey</Link></div>}
            {tab === 'Batch information' && (latest ? (
              <div className="flex flex-wrap items-center gap-5 rounded-2xl bg-white p-4">
                <QrCode value={appUrl(`/traceability/${latest.id}`)} size={120} filename={latest.batchNo} download={false} />
                <div className="space-y-1"><p>Latest batch: <strong>{latest.batchNo}</strong></p><p>Produced {fmtDate(latest.productionDate)} · QC {latest.qcStatus.toLowerCase()}</p><Link to={`/traceability/${latest.id}`} className="font-semibold text-organic underline">Open traceability page</Link>{latest.isDemo && <p className="pt-1 text-xs font-semibold text-[#8a6410]">DEMO DATA, NOT A VERIFIED PRODUCTION RECORD.</p>}</div>
              </div>) : <p>No batch has been recorded for this product yet.</p>)}
          </div>
        </div>
      </div>
      {p.isDemo && <div className="mt-8"><DemoNote>Demo product and demo specifications. Replace with verified product details before launch.</DemoNote></div>}
      <h2 className="mb-5 mt-14 text-4xl font-semibold text-forest">More from our press</h2>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{related.map((x) => <ProductCard key={x.id} product={x} />)}</div>
    </div>
  );
}
