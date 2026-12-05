import { create } from 'zustand';

export interface CartLine { productId: string; sizeId: string; qty: number; }
const KEY = 'aeterna.cart.v2';

function load(): CartLine[] {
  try {
    const p: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    if (Array.isArray(p)) return p.filter((l): l is CartLine => !!l && typeof l.productId === 'string' && typeof l.sizeId === 'string' && Number.isInteger(l.qty) && l.qty > 0);
  } catch { /* ignore malformed cart */ }
  return [];
}

interface CartState {
  lines: CartLine[]; drawerOpen: boolean;
  add: (productId: string, sizeId: string, qty?: number) => void;
  setQty: (productId: string, sizeId: string, qty: number) => void;
  changeSize: (productId: string, from: string, to: string) => void;
  remove: (productId: string, sizeId: string) => void;
  clear: () => void; openDrawer: () => void; closeDrawer: () => void;
}

export const useCart = create<CartState>((set, get) => ({
  lines: load(), drawerOpen: false,
  add: (productId, sizeId, qty = 1) => {
    const l = get().lines; const ex = l.find((x) => x.productId === productId && x.sizeId === sizeId);
    set({ lines: ex ? l.map((x) => (x === ex ? { ...x, qty: x.qty + qty } : x)) : [...l, { productId, sizeId, qty }] });
  },
  setQty: (productId, sizeId, qty) => set({ lines: qty <= 0 ? get().lines.filter((x) => !(x.productId === productId && x.sizeId === sizeId)) : get().lines.map((x) => (x.productId === productId && x.sizeId === sizeId ? { ...x, qty } : x)) }),
  changeSize: (productId, from, to) => {
    if (from === to) return;
    const l = get().lines; const src = l.find((x) => x.productId === productId && x.sizeId === from); if (!src) return;
    const dst = l.find((x) => x.productId === productId && x.sizeId === to);
    const rest = l.filter((x) => x !== src && x !== dst);
    set({ lines: [...rest, { productId, sizeId: to, qty: src.qty + (dst?.qty ?? 0) }] });
  },
  remove: (productId, sizeId) => set({ lines: get().lines.filter((x) => !(x.productId === productId && x.sizeId === sizeId)) }),
  clear: () => set({ lines: [] }),
  openDrawer: () => set({ drawerOpen: true }), closeDrawer: () => set({ drawerOpen: false }),
}));
useCart.subscribe((s) => { try { localStorage.setItem(KEY, JSON.stringify(s.lines)); } catch { /* ignore */ } });
