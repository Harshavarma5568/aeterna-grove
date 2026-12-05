import type { Address, Batch, DB, DeliveryInfo, OrderStatus, Permission, Product, Result, Role, Settings } from '@/domain/types';
import { useDB } from './db';
import { useSession } from './session';
import { can } from '@/domain/rbac';
import { registerCustomer, saveAddress, deleteAddress, updateProfile, type RegisterInput } from '@/domain/customers';
import { associateBatches, decideReturn, placeOrder, requestReturn, updateDelivery, updateOrderStatus, type PlaceOrderInput, type ReturnDecision } from '@/domain/orders';
import { advanceWithdrawal, requestWithdrawal, reviewWithdrawal, type BankInput } from '@/domain/wallet';
import { adjustStock, deleteOrDeactivateProduct, upsertBatch, upsertProduct } from '@/domain/catalog';
import { clone } from '@/domain/util';

export type Out<T> = { ok: true; value: T } | { ok: false; error: string };
const denied = (what: string): { ok: false; error: string } => ({ ok: false, error: `You do not have permission to ${what}.` });
const db = (): DB => useDB.getState().db;

function commit<T>(r: Result<T>): Out<T> {
  if (!r.ok) return r;
  useDB.getState().set(r.db);
  return { ok: true, value: r.value };
}

// Frontend permission enforcement for the demo. A real system must enforce this on the server.
function staffActor(perm: Permission): { name: string } | null {
  const s = useSession.getState().session;
  if (s?.kind !== 'staff') return null;
  const staff = db().staff.find((x) => x.id === s.id);
  if (!staff || !can(db().settings, staff.role, perm)) return null;
  return { name: `${staff.name} (${staff.role})` };
}
function customerId(): string | null {
  const s = useSession.getState().session;
  return s?.kind === 'customer' ? s.id : null;
}

export const api = {
  registerCustomer: (i: RegisterInput): Out<{ id: string }> => { const r = commit(registerCustomer(db(), i)); return r.ok ? { ok: true, value: { id: r.value.id } } : r; },

  // ----- customer actions (always bound to the signed-in customer) -----
  placeOrder: (i: Omit<PlaceOrderInput, 'customerId'>) => { const id = customerId(); return id ? commit(placeOrder(db(), { ...i, customerId: id })) : ({ ok: false, error: 'Please sign in to place an order.' } as const); },
  requestReturn: (orderId: string, reason: string) => { const id = customerId(); return id ? commit(requestReturn(db(), orderId, id, reason)) : denied('request a return'); },
  requestWithdrawal: (amount: number, bank: BankInput) => { const id = customerId(); return id ? commit(requestWithdrawal(db(), id, amount, bank)) : denied('request a withdrawal'); },
  saveAddress: (a: Address) => { const id = customerId(); return id ? commit(saveAddress(db(), id, a)) : denied('save addresses'); },
  deleteAddress: (addressId: string) => { const id = customerId(); return id ? commit(deleteAddress(db(), id, addressId)) : denied('delete addresses'); },
  updateProfile: (patch: Parameters<typeof updateProfile>[2]) => { const id = customerId(); return id ? commit(updateProfile(db(), id, patch)) : denied('edit the profile'); },
  markNotificationsRead: () => {
    const id = customerId(); if (!id) return;
    const next = clone(db()); next.notifications.forEach((n) => { if (n.customerId === id) n.read = true; }); useDB.getState().set(next);
  },

  // ----- staff actions -----
  updateOrderStatus: (orderId: string, to: OrderStatus, note?: string) => { const a = staffActor('orders.update'); return a ? commit(updateOrderStatus(db(), orderId, to, a.name, note)) : denied('update orders'); },
  updateDelivery: (orderId: string, patch: Partial<DeliveryInfo>) => { const a = staffActor('orders.update'); return a ? commit(updateDelivery(db(), orderId, patch, a.name)) : denied('update delivery details'); },
  associateBatches: (orderId: string, ids: string[]) => { const a = staffActor('orders.update'); return a ? commit(associateBatches(db(), orderId, ids, a.name)) : denied('link batches to orders'); },
  decideReturn: (id: string, d: ReturnDecision) => { const a = staffActor('returns.decide'); return a ? commit(decideReturn(db(), id, d, a.name)) : denied('decide returns'); },
  reviewWithdrawal: (id: string, decision: 'APPROVE' | 'REJECT', reason: string) => { const a = staffActor('withdrawals.review'); return a ? commit(reviewWithdrawal(db(), id, decision, reason, a.name)) : denied('review withdrawals'); },
  advanceWithdrawal: (id: string, to: 'PROCESSING' | 'COMPLETED') => { const a = staffActor('withdrawals.review'); return a ? commit(advanceWithdrawal(db(), id, to, a.name)) : denied('process withdrawals'); },
  upsertProduct: (p: Product) => (staffActor('products.manage') ? commit(upsertProduct(db(), p)) : denied('manage products')),
  deleteProduct: (id: string) => (staffActor('products.manage') ? commit(deleteOrDeactivateProduct(db(), id)) : denied('delete products')),
  upsertBatch: (b: Batch) => (staffActor('batches.manage') ? commit(upsertBatch(db(), b)) : denied('manage batches')),
  adjustStock: (a: { productId: string; sizeId: string; delta: number; reason: string; batchId?: string }) => { const s = staffActor('inventory.manage'); return s ? commit(adjustStock(db(), { ...a, by: s.name })) : denied('adjust stock'); },

  updateSettings: (mut: (s: Settings) => string | null, perm: Permission = 'settings.manage'): Out<undefined> => {
    if (!staffActor(perm)) return denied('change these settings');
    const next = clone(db()); const err = mut(next.settings);
    if (err) return { ok: false, error: err };
    useDB.getState().set(next); return { ok: true, value: undefined };
  },
  // Role permissions are a sensitive setting of their own.
  setRolePermissions: (roleName: Role, perms: Permission[]): Out<undefined> =>
    api.updateSettings((st) => { if (roleName === 'SUPER_ADMIN') return 'Super Admin always has full access.'; st.rolePermissions[roleName] = perms; return null; }, 'roles.manage'),
  resetDemo: (): Out<undefined> => { if (!staffActor('settings.manage')) return denied('reset demo data'); useDB.getState().reset(); return { ok: true, value: undefined }; },
};
