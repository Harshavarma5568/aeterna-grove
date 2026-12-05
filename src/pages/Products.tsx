import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useDB } from '@/store/db';
import { OIL_CATEGORIES } from '@/domain/config';
import { sellingPrice } from '@/domain/pricing';
import ProductCard from '@/components/ProductCard';
import { Empty } from '@/components/ui';

export default function Products() {
  const allProducts = useDB((s) => s.db.products);
  const products = useMemo(() => allProducts.filter((p) => p.active), [allProducts]);
  const [params, setParams] = useSearchParams();
  const cat = params.get('cat') ?? 'all';
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('featured');
  const cats = OIL_CATEGORIES.filter((c) => products.some((p) => p.category === c.id));
  const from = (p: (typeof products)[number]) => Math.min(...p.sizes.map((s) => sellingPrice(p, s)));

  const list = useMemo(() => {
    let l = products.filter((p) => (cat === 'all' || p.category === cat) && p.name.toLowerCase().includes(q.trim().toLowerCase()));
    if (sort === 'low') l = [...l].sort((a, b) => from(a) - from(b));
    if (sort === 'high') l = [...l].sort((a, b) => from(b) - from(a));
    if (sort === 'rating') l = [...l].sort((a, b) => b.rating - a.rating);
    if (sort === 'discount') l = [...l].sort((a, b) => b.discountPct - a.discountPct);
    return l;
  }, [products, cat, q, sort]);

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
      <div className="py-6"><h1 className="text-6xl font-semibold text-forest">Our cold-pressed oils</h1><p className="mt-1 max-w-2xl text-charcoal/65">Pressed at our own plant and sent straight to you. Every bottle carries a batch number and QR code.</p></div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[14rem] flex-1"><Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-charcoal/40" /><input className="field !pl-10" placeholder="Search oils" aria-label="Search oils" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select className="field !w-auto" aria-label="Sort oils" value={sort} onChange={(e) => setSort(e.target.value)}><option value="featured">Featured</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option><option value="rating">Best rated</option><option value="discount">Biggest discount</option></select>
      </div>
      <div className="mb-8 flex gap-2 overflow-x-auto pb-2" role="tablist" aria-label="Oil categories">
        {[{ id: 'all', name: 'All oils' }, ...cats].map((c) => <button key={c.id} role="tab" aria-selected={cat === c.id} onClick={() => (c.id === 'all' ? setParams({}) : setParams({ cat: c.id }))} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${cat === c.id ? 'bg-forest text-gold' : 'bg-white text-forest hover:bg-forest/10'}`}>{c.name}</button>)}
      </div>
      {list.length === 0 ? <Empty title="No oils match" hint="Try a different search or category." action={<button className="btn-forest" onClick={() => { setQ(''); setParams({}); }}>Clear filters</button>} /> : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{list.map((p) => <ProductCard key={p.id} product={p} />)}</div>}
    </div>
  );
}
