import type { PriceResult } from '@/domain/pricing';
import { inr } from '@/utils/format';

export default function OrderSummary({ p }: { p: PriceResult }) {
  const row = (l: string, v: string, cls = '') => <div className={`flex justify-between ${cls}`}><span>{l}</span><span>{v}</span></div>;
  return (
    <div className="space-y-2 text-sm">
      {row('MRP total', inr(p.mrpTotal))}
      {p.discount > 0 && row('Discount', `−${inr(p.discount)}`, 'text-organic')}
      {row('Subtotal', inr(p.subtotal))}
      {row('Delivery', p.deliveryCharge ? inr(p.deliveryCharge) : 'Free')}
      {p.redeemAmount > 0 && row(`Reward points (${p.redeemPoints})`, `−${inr(p.redeemAmount)}`, 'text-organic')}
      <div className="border-t border-forest/10 pt-2 text-lg font-bold">{row('Payable now', inr(p.payable))}</div>
    </div>
  );
}
