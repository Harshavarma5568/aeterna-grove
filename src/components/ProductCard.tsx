import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Star } from 'lucide-react';
import type { Product } from '@/domain/types';
import { categoryName } from '@/domain/config';
import { sellingPrice } from '@/domain/pricing';
import { useCart } from '@/store/cart';
import { useToast } from '@/store/toast';
import { inr } from '@/utils/format';
import { ProductImage } from './ProductArt';
import { Badge } from './ui';

export const stockInfo = (n: number, low = 20) => (n <= 0 ? { t: 'Out of stock', tone: 'red' as const } : n < low ? { t: `Only ${n} left`, tone: 'gold' as const } : { t: 'In stock', tone: 'green' as const });

export default function ProductCard({ product }: { product: Product }) {
  const first = product.sizes.find((s) => s.stock > 0) ?? product.sizes[0];
  const [sizeId, setSizeId] = useState(first.id);
  const size = product.sizes.find((s) => s.id === sizeId) ?? first;
  const add = useCart((s) => s.add), open = useCart((s) => s.openDrawer), push = useToast((s) => s.push);
  const st = stockInfo(size.stock);

  return (
    <article className="card group flex flex-col overflow-hidden transition hover:-translate-y-1">
      <Link to={`/products/${product.id}`} className="relative block bg-cream px-6 pt-6" aria-label={`${product.name} details`}>
        {product.discountPct > 0 && <span className="absolute left-3 top-3 rounded-full bg-forest px-2.5 py-1 text-xs font-semibold text-gold">{product.discountPct}% off</span>}
        <ProductImage product={product} className="mx-auto h-48 transition duration-500 group-hover:scale-105" />
      </Link>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div>
          <p className="text-xs font-medium text-organic">{categoryName(product.category)}</p>
          <h3 className="text-2xl font-semibold leading-tight text-forest">{product.name}</h3>
          <p className="mt-1 flex items-center gap-1 text-xs text-charcoal/60"><Star size={12} className="fill-gold text-gold" />{product.rating.toFixed(1)} ({product.ratingCount} demo ratings)</p>
        </div>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Bottle size">
          {product.sizes.map((s) => <button key={s.id} role="radio" aria-checked={s.id === sizeId} onClick={() => setSizeId(s.id)} className={`rounded-full border px-3 py-1 text-xs font-semibold ${s.id === sizeId ? 'border-forest bg-forest text-cream' : 'border-forest/20'} ${s.stock <= 0 ? 'opacity-50' : ''}`}>{s.label}</button>)}
        </div>
        <div className="flex items-baseline gap-2"><span className="text-xl font-bold">{inr(sellingPrice(product, size))}</span><span className="text-sm text-charcoal/45 line-through">{inr(size.mrp)}</span></div>
        <Badge tone={st.tone}>{st.t}</Badge>
        <button className="btn-forest mt-auto w-full" disabled={!product.active || size.stock <= 0} onClick={() => { add(product.id, size.id, 1); push('success', `${product.name} (${size.label}) added to cart`); open(); }}><ShoppingBag size={16} />Add to cart</button>
      </div>
    </article>
  );
}
