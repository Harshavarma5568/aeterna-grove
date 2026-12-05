import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { useCart } from '@/store/cart';
import { useDB } from '@/store/db';
import { useCustomer } from '@/hooks/useAuth';
import { useCheckout } from '@/store/checkout';
import { priceOrder, sellingPrice } from '@/domain/pricing';
import { getRewardBalance } from '@/domain/wallet';
import { inr } from '@/utils/format';
import { ProductImage } from '@/components/ProductArt';
import OrderSummary from '@/components/OrderSummary';
import RedeemControl from '@/components/RedeemControl';
import { Empty, QtyStepper } from '@/components/ui';

export default function Cart() {
  const { lines, setQty, remove, clear, changeSize } = useCart();
  const db = useDB((s) => s.db);
  const customer = useCustomer();
  const redeem = useCheckout((s) => s.redeem);
  const available = customer ? getRewardBalance(db, customer.id).available : 0;
  const p = priceOrder(db.settings, db.products, lines, customer ? redeem : 0, available);
  const base = priceOrder(db.settings, db.products, lines, 0, available);
  const shown = p.ok ? p : base;
  const rows = lines.map((l) => ({ l, pr: db.products.find((x) => x.id === l.productId) })).filter((r) => r.pr);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
      <h1 className="py-6 text-6xl font-semibold text-forest">Your cart</h1>
      {rows.length === 0 ? <Empty title="Your cart is empty" hint="Add a cold-pressed oil to get started." action={<Link to="/products" className="btn-forest">Explore our oils</Link>} /> : (
        <div className="grid gap-6 lg:grid-cols-[1fr_24rem]">
          <div className="space-y-3">
            {rows.map(({ l, pr }) => { const p0 = pr!; const sz = p0.sizes.find((s) => s.id === l.sizeId); return (
              <div key={l.productId + l.sizeId} className="card flex items-center gap-4 p-4">
                <ProductImage product={p0} className="h-24 w-16 shrink-0" />
                <div className="min-w-0 flex-1">
                  <Link to={`/products/${p0.id}`} className="text-2xl font-semibold text-forest hover:underline">{p0.name}</Link>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-sm">
                    <label className="sr-only" htmlFor={`sz-${l.sizeId}`}>Bottle size</label>
                    <select id={`sz-${l.sizeId}`} className="field !w-auto !py-1.5" value={l.sizeId} onChange={(e) => changeSize(l.productId, l.sizeId, e.target.value)}>{p0.sizes.map((s) => <option key={s.id} value={s.id} disabled={s.stock <= 0}>{s.label} · {inr(sellingPrice(p0, s))}</option>)}</select>
                    <QtyStepper value={l.qty} onChange={(n) => setQty(l.productId, l.sizeId, n)} max={Math.max(1, sz?.stock ?? 1)} />
                  </div>
                  {sz && sz.stock < l.qty && <p className="mt-1 text-xs text-red-700">Only {sz.stock} in stock.</p>}
                </div>
                <div className="text-right"><p className="text-lg font-bold">{sz ? inr(sellingPrice(p0, sz) * l.qty) : '—'}</p><button onClick={() => remove(l.productId, l.sizeId)} className="mt-2 inline-flex items-center gap-1 text-sm text-red-600"><Trash2 size={14} />Remove</button></div>
              </div>); })}
            <button onClick={clear} className="text-sm text-charcoal/60 underline">Clear cart</button>
          </div>
          <aside className="card h-fit space-y-4 p-5">
            <h2 className="text-3xl font-semibold text-forest">Order summary</h2>
            <RedeemControl subtotal={base.subtotal} error={p.ok ? undefined : p.error} />
            {!p.ok && p.error && redeem === 0 && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{p.error}</p>}
            <OrderSummary p={shown} />
            <Link to="/checkout" className="btn-gold w-full">Continue to checkout</Link>
          </aside>
        </div>
      )}
    </div>
  );
}
