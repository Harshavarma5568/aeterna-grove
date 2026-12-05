import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Trash2, X } from 'lucide-react';
import { useCart } from '@/store/cart';
import { useDB } from '@/store/db';
import { priceOrder } from '@/domain/pricing';
import { inr } from '@/utils/format';
import { ProductImage } from './ProductArt';
import { QtyStepper } from './ui';

export default function CartDrawer() {
  const { lines, drawerOpen, closeDrawer, setQty, remove } = useCart();
  const db = useDB((s) => s.db);
  const nav = useNavigate();
  const p = priceOrder(db.settings, db.products, lines, 0, 0);
  const rows = lines.map((l) => { const pr = db.products.find((x) => x.id === l.productId); const sz = pr?.sizes.find((s) => s.id === l.sizeId); const it = p.items.find((i) => i.productId === l.productId && i.sizeId === l.sizeId); return pr && sz ? { l, pr, sz, it } : null; }).filter(Boolean) as { l: (typeof lines)[number]; pr: (typeof db.products)[number]; sz: (typeof db.products)[number]['sizes'][number]; it?: (typeof p.items)[number] }[];
  const subtotal = rows.reduce((n, r) => n + Math.round(r.sz.mrp * (1 - r.pr.discountPct / 100)) * r.l.qty, 0);

  return (
    <AnimatePresence>
      {drawerOpen && (
        <motion.div className="fixed inset-0 z-[80]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-forest-deep/50" onClick={closeDrawer} />
          <motion.aside initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 30, stiffness: 300 }} className="absolute inset-y-0 right-0 flex w-[min(26rem,100vw)] flex-col bg-cream shadow-lift" aria-label="Shopping cart">
            <div className="flex items-center justify-between border-b border-forest/10 p-5"><h2 className="text-3xl font-semibold text-forest">Your cart</h2><button onClick={closeDrawer} aria-label="Close cart"><X /></button></div>
            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {rows.length === 0 && <div className="py-16 text-center"><p className="font-display text-2xl text-forest">Your cart is empty</p><p className="mt-1 text-sm text-charcoal/60">Add a cold-pressed oil to get started.</p><Link to="/products" onClick={closeDrawer} className="btn-forest mt-5">Explore our oils</Link></div>}
              {rows.map(({ l, pr, sz }) => (
                <div key={l.productId + l.sizeId} className="flex gap-3 rounded-2xl bg-white p-3">
                  <ProductImage product={pr} className="h-20 w-14 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{pr.name}</p><p className="text-xs text-charcoal/55">{sz.label}</p>
                    <div className="mt-2 flex items-center justify-between"><QtyStepper value={l.qty} onChange={(n) => setQty(l.productId, l.sizeId, n)} max={Math.max(1, sz.stock)} /><span className="font-bold">{inr(Math.round(sz.mrp * (1 - pr.discountPct / 100)) * l.qty)}</span></div>
                  </div>
                  <button onClick={() => remove(l.productId, l.sizeId)} aria-label={`Remove ${pr.name}`} className="self-start text-charcoal/50 hover:text-red-600"><Trash2 size={16} /></button>
                </div>
              ))}
            </div>
            {rows.length > 0 && (
              <div className="space-y-2 border-t border-forest/10 p-5 text-sm">
                <div className="flex justify-between text-lg font-bold"><span>Subtotal</span><span>{inr(subtotal)}</span></div>
                <p className="text-xs text-charcoal/55">Delivery and reward points are applied at checkout.</p>
                <button className="btn-gold w-full" onClick={() => { closeDrawer(); nav('/checkout'); }}>Checkout</button>
                <Link to="/cart" onClick={closeDrawer} className="btn-ghost w-full !border-forest/20 text-forest">View full cart</Link>
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
