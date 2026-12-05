import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { useCart } from '@/store/cart';
import { useDB } from '@/store/db';
import { useCustomer } from '@/hooks/useAuth';
import { useCheckout } from '@/store/checkout';
import { useToast } from '@/store/toast';
import { api } from '@/store/api';
import { priceOrder } from '@/domain/pricing';
import { getRewardBalance } from '@/domain/wallet';
import type { Address, Order } from '@/domain/types';
import { inr } from '@/utils/format';
import OrderSummary from '@/components/OrderSummary';
import RedeemControl from '@/components/RedeemControl';
import { DemoNote, Empty } from '@/components/ui';

const METHODS = [['UPI', 'UPI'], ['CARD', 'Card'], ['NETBANKING', 'Net banking'], ['COD', 'Cash on delivery']];
const blank = (name = '', phone = ''): Address => ({ id: '', label: 'Home', name, phone, line1: '', city: '', state: 'Andhra Pradesh', pincode: '', isDefault: false });

export default function Checkout() {
  const { lines, clear } = useCart();
  const db = useDB((s) => s.db);
  const customer = useCustomer();
  const { redeem, setRedeem } = useCheckout();
  const push = useToast((s) => s.push);
  const [pay, setPay] = useState('UPI');
  const saved = customer?.addresses ?? [];
  const [addrId, setAddrId] = useState<string>(saved.find((a) => a.isDefault)?.id ?? saved[0]?.id ?? 'new');
  const [form, setForm] = useState<Address>(blank(customer?.name, customer?.phone));
  const [saveIt, setSaveIt] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState<Order | null>(null);

  const available = customer ? getRewardBalance(db, customer.id).available : 0;
  const base = priceOrder(db.settings, db.products, lines, 0, available);
  const p = priceOrder(db.settings, db.products, lines, redeem, available);
  const shown = p.ok ? p : base;

  if (done) return (
    <div className="mx-auto max-w-lg px-6 pb-24 text-center">
      <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 220 }} className="mx-auto mt-10 grid h-24 w-24 place-items-center rounded-full bg-organic text-white"><Check size={48} /></motion.div>
      <h1 className="mt-6 text-5xl font-semibold text-forest">Order placed</h1>
      <p className="mt-2 text-charcoal/70">Order <strong>{done.number}</strong>. Payable {inr(done.payable)}{done.redeemedPoints > 0 ? ` after ${done.redeemedPoints} points` : ''}. This is a simulated payment, so no money was taken.</p>
      <p className="mt-1 text-sm text-charcoal/60">Follow every step on the order timeline.</p>
      <div className="mt-6 flex justify-center gap-3"><Link to={`/account/orders/${done.id}`} className="btn-forest">Track this order</Link><Link to="/products" className="btn-ghost !border-forest/25 text-forest">Keep shopping</Link></div>
    </div>
  );
  if (!lines.length) return <div className="mx-auto max-w-xl px-6"><Empty title="Nothing to check out" hint="Your cart is empty." action={<Link to="/products" className="btn-forest">Explore our oils</Link>} /></div>;
  if (!customer) return <div className="mx-auto max-w-xl px-6"><Empty title="Sign in to place your order" hint="You can register for free. Your cart is saved." action={<div className="flex justify-center gap-3"><Link to="/login" state={{ from: '/checkout' }} className="btn-forest">Sign in</Link><Link to="/register" className="btn-ghost !border-forest/25 text-forest">Create account</Link></div>} /></div>;

  const submit = () => {
    let address: Address | undefined = saved.find((a) => a.id === addrId);
    if (addrId === 'new') {
      const e: Record<string, string> = {};
      if (form.name.trim().length < 2) e.name = 'Enter the recipient name.';
      if (!/^[6-9]\d{9}$/.test(form.phone)) e.phone = 'Enter a 10-digit mobile number.';
      if (form.line1.trim().length < 5) e.line1 = 'Enter the full address.';
      if (form.city.trim().length < 2) e.city = 'Enter the city.';
      if (!/^\d{6}$/.test(form.pincode)) e.pincode = 'Enter a 6-digit pincode.';
      setErrors(e);
      if (Object.keys(e).length) { push('error', 'Please fix the highlighted fields.'); return; }
      address = { ...form, id: 'tmp' };
      if (saveIt) { const r = api.saveAddress({ ...form, id: '' }); if (r.ok) address = r.value; }
    }
    if (!address) { push('error', 'Choose a delivery address.'); return; }
    if (!p.ok) { push('error', p.error ?? 'Cannot place this order.'); return; }
    const r = api.placeOrder({ lines, address, redeemPoints: redeem, paymentMethod: pay });
    if (!r.ok) { push('error', r.error); return; }
    clear(); setRedeem(0); setDone(r.value); push('success', `Order ${r.value.number} placed`);
  };
  const inp = (k: keyof Address, label: string, type = 'text') => (
    <div><label className="label" htmlFor={`a-${k}`}>{label}</label><input id={`a-${k}`} type={type} className="field" value={String(form[k])} aria-invalid={!!errors[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />{errors[k] && <p className="mt-1 text-xs text-red-600" role="alert">{errors[k]}</p>}</div>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
      <h1 className="py-6 text-6xl font-semibold text-forest">Checkout</h1>
      <div className="grid gap-6 lg:grid-cols-[1fr_24rem]">
        <div className="space-y-5">
          <section className="card p-5"><h2 className="mb-3 text-3xl font-semibold text-forest">Delivery address</h2>
            <div className="space-y-2">{saved.map((a) => <label key={a.id} className={`flex cursor-pointer gap-3 rounded-2xl border p-3 text-sm ${addrId === a.id ? 'border-organic bg-organic/10' : 'border-forest/15'}`}><input type="radio" name="addr" className="mt-1 accent-[#13864B]" checked={addrId === a.id} onChange={() => setAddrId(a.id)} /><span><strong>{a.label}</strong> · {a.name}<br />{a.line1}, {a.city} {a.pincode}<br />{a.phone}</span></label>)}
              <label className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3 text-sm ${addrId === 'new' ? 'border-organic bg-organic/10' : 'border-forest/15'}`}><input type="radio" name="addr" className="accent-[#13864B]" checked={addrId === 'new'} onChange={() => setAddrId('new')} />Use a new address</label></div>
            {addrId === 'new' && <div className="mt-4 grid gap-4 sm:grid-cols-2">{inp('name', 'Recipient name')}{inp('phone', 'Mobile number', 'tel')}<div className="sm:col-span-2">{inp('line1', 'Address')}</div>{inp('city', 'City')}{inp('pincode', 'Pincode')}
              <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={saveIt} onChange={(e) => setSaveIt(e.target.checked)} className="accent-[#13864B]" />Save this address to my account</label></div>}
          </section>
          <section className="card p-5"><h2 className="mb-3 text-3xl font-semibold text-forest">Reward points</h2><RedeemControl subtotal={base.subtotal} error={p.ok ? undefined : p.error} /></section>
          <section className="card p-5"><h2 className="mb-3 text-3xl font-semibold text-forest">Payment (simulated)</h2>
            <div className="grid gap-2 sm:grid-cols-2" role="radiogroup">{METHODS.map(([v, l]) => <label key={v} className={`cursor-pointer rounded-2xl border px-4 py-3 text-sm font-medium ${pay === v ? 'border-organic bg-organic/10' : 'border-forest/15'}`}><input type="radio" name="pay" className="mr-2 accent-[#13864B]" checked={pay === v} onChange={() => setPay(v)} />{l}</label>)}</div>
            <div className="mt-3"><DemoNote>No payment gateway is connected. The method you choose only labels this demo order.</DemoNote></div></section>
        </div>
        <aside className="card h-fit space-y-3 p-5">
          <h2 className="text-3xl font-semibold text-forest">Order summary</h2>
          <ul className="space-y-1 text-sm">{base.items.map((i) => <li key={i.productId + i.sizeId} className="flex justify-between gap-2"><span className="truncate">{i.qty} × {i.name} ({i.sizeLabel})</span><span>{inr(i.unitPrice * i.qty)}</span></li>)}</ul>
          {!base.ok && base.error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">{base.error}</p>}
          <OrderSummary p={shown} />
          <button className="btn-gold w-full" onClick={submit} disabled={!base.ok}>Place order</button>
        </aside>
      </div>
    </div>
  );
}
