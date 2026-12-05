import { create } from 'zustand';
// Points the customer chooses to redeem on the current cart. Cleared after an order is placed.
export const useCheckout = create<{ redeem: number; setRedeem: (n: number) => void }>((set) => ({ redeem: 0, setRedeem: (n) => set({ redeem: n }) }));
