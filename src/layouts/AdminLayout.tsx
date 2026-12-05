import { Banknote, Boxes, Factory, GitBranch, Gift, LayoutDashboard, Package, Settings, ShoppingCart, Users } from 'lucide-react';
import PanelLayout, { type PanelLink } from './PanelLayout';
import { usePermission, useStaff } from '@/hooks/useAuth';
import { ROLE_LABEL } from '@/domain/rbac';
import type { Permission } from '@/domain/types';

const ALL: (PanelLink & { perm: Permission })[] = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true, perm: 'dashboard.view' },
  { to: '/admin/orders', label: 'Orders and returns', icon: ShoppingCart, perm: 'orders.view' },
  { to: '/admin/products', label: 'Products', icon: Package, perm: 'products.manage' },
  { to: '/admin/batches', label: 'Manufacturing batches', icon: Factory, perm: 'batches.view' },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes, perm: 'inventory.view' },
  { to: '/admin/customers', label: 'Customers', icon: Users, perm: 'customers.view' },
  { to: '/admin/referrals', label: 'Referral network', icon: GitBranch, perm: 'referrals.view' },
  { to: '/admin/rewards', label: 'Rewards', icon: Gift, perm: 'rewards.view' },
  { to: '/admin/withdrawals', label: 'Withdrawals', icon: Banknote, perm: 'withdrawals.view' },
  { to: '/admin/settings', label: 'Settings', icon: Settings, perm: 'settings.manage' },
];

export default function AdminLayout() {
  const staff = useStaff();
  const can = usePermission();
  const links = ALL.filter((l) => can(l.perm));
  return <PanelLayout links={links} title={staff ? `${ROLE_LABEL[staff.role]} console` : 'Admin'} who={staff ? `${staff.name} · ${ROLE_LABEL[staff.role]}` : ''} />;
}
