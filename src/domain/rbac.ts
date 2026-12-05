import type { Permission, Role, Settings } from './types';

export const ROLE_LABEL: Record<Role, string> = { SUPER_ADMIN: 'Super Admin', FACTORY: 'Factory', FINANCE: 'Finance', SUPPORT: 'Support' };

export const PERMISSIONS: { id: Permission; label: string }[] = [
  { id: 'dashboard.view', label: 'View dashboard' }, { id: 'products.manage', label: 'Manage products' },
  { id: 'batches.view', label: 'View batches' }, { id: 'batches.manage', label: 'Manage batches' },
  { id: 'inventory.view', label: 'View inventory' }, { id: 'inventory.manage', label: 'Manage inventory' },
  { id: 'orders.view', label: 'View orders' }, { id: 'orders.update', label: 'Update order status' },
  { id: 'returns.decide', label: 'Decide returns and reward reversals' }, { id: 'customers.view', label: 'View customers' },
  { id: 'referrals.view', label: 'View referral network' }, { id: 'rewards.view', label: 'View reward transactions' },
  { id: 'rewards.configure', label: 'Edit reward configuration' }, { id: 'withdrawals.view', label: 'View withdrawals' },
  { id: 'withdrawals.review', label: 'Approve or reject withdrawals' }, { id: 'reports.view', label: 'View financial reports' },
  { id: 'settings.manage', label: 'Manage settings' }, { id: 'roles.manage', label: 'Manage role permissions' },
];

// Confirmed by client: manufacturing and stock management are Super Admin only.
// Factory gets read-only batch/inventory access plus order status updates. All editable by Super Admin in Settings.
export const DEFAULT_ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  SUPER_ADMIN: PERMISSIONS.map((p) => p.id),
  FACTORY: ['dashboard.view', 'batches.view', 'inventory.view', 'orders.view', 'orders.update'],
  FINANCE: ['dashboard.view', 'rewards.view', 'withdrawals.view', 'withdrawals.review', 'reports.view'],
  SUPPORT: ['dashboard.view', 'customers.view', 'orders.view'],
};

export function can(settings: Settings, role: Role | undefined, perm: Permission): boolean {
  if (!role) return false;
  if (role === 'SUPER_ADMIN') return true;
  return settings.rolePermissions[role]?.includes(perm) ?? false;
}
