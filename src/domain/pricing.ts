import type { OrderItem, Product, ProductSize, Settings } from './types';

export const sellingPrice = (p: Product, size: ProductSize) => Math.round(size.mrp * (1 - p.discountPct / 100));

export interface CartLineInput { productId: string; sizeId: string; qty: number; }
export interface PriceResult {
  ok: boolean; error?: string; items: OrderItem[]; subtotal: number; mrpTotal: number; discount: number;
  deliveryCharge: number; maxRedeemable: number; redeemPoints: number; redeemAmount: number; payable: number;
}

export function maxRedeemablePoints(settings: Settings, availablePoints: number, eligibleAmount: number): number {
  const rate = settings.rewards.conversionRate;
  const byPercent = Math.floor((eligibleAmount * settings.redemption.maxPercentOfOrder) / 100 / rate);
  const byAmount = Math.floor(eligibleAmount / rate);
  return Math.max(0, Math.min(Math.floor(availablePoints), byPercent, byAmount));
}

export function priceOrder(settings: Settings, products: Product[], lines: CartLineInput[], redeemPoints: number, availablePoints: number): PriceResult {
  const empty: PriceResult = { ok: false, items: [], subtotal: 0, mrpTotal: 0, discount: 0, deliveryCharge: 0, maxRedeemable: 0, redeemPoints: 0, redeemAmount: 0, payable: 0 };
  if (!lines.length) return { ...empty, error: 'Your cart is empty.' };
  const items: OrderItem[] = [];
  for (const l of lines) {
    const p = products.find((x) => x.id === l.productId);
    const s = p?.sizes.find((x) => x.id === l.sizeId);
    if (!p || !s) return { ...empty, error: 'A product in your cart is no longer available.' };
    if (!p.active) return { ...empty, error: `${p.name} is currently unavailable.` };
    if (!Number.isInteger(l.qty) || l.qty < 1) return { ...empty, error: 'Quantity must be at least 1.' };
    if (s.stock < l.qty) return { ...empty, error: `Only ${s.stock} of ${p.name} (${s.label}) in stock.` };
    items.push({ productId: p.id, name: p.name, sizeId: s.id, sizeLabel: s.label, qty: l.qty, mrp: s.mrp, unitPrice: sellingPrice(p, s) });
  }
  const subtotal = items.reduce((n, i) => n + i.unitPrice * i.qty, 0);
  const mrpTotal = items.reduce((n, i) => n + i.mrp * i.qty, 0);
  const deliveryCharge = subtotal >= settings.delivery.freeAbove ? 0 : settings.delivery.charge;
  const maxRedeemable = maxRedeemablePoints(settings, availablePoints, subtotal);
  const base = { items, subtotal, mrpTotal, discount: mrpTotal - subtotal, deliveryCharge, maxRedeemable };
  const rate = settings.rewards.conversionRate;
  if (!Number.isInteger(redeemPoints) || redeemPoints < 0) return { ...empty, ...base, error: 'Enter a whole number of points.', payable: subtotal + deliveryCharge };
  if (redeemPoints > Math.floor(availablePoints)) return { ...empty, ...base, error: `You only have ${Math.floor(availablePoints)} points available.`, payable: subtotal + deliveryCharge };
  if (redeemPoints * rate > subtotal) return { ...empty, ...base, error: 'Points cannot exceed the order amount.', payable: subtotal + deliveryCharge };
  if (redeemPoints > maxRedeemable) return { ...empty, ...base, error: `You can redeem at most ${maxRedeemable} points on this order (${settings.redemption.maxPercentOfOrder}% limit).`, payable: subtotal + deliveryCharge };
  const redeemAmount = redeemPoints * rate;
  return { ok: true, ...base, redeemPoints, redeemAmount, payable: subtotal + deliveryCharge - redeemAmount };
}
