import { useDB } from '@/store/db';
import { useSession } from '@/store/session';
import { can } from '@/domain/rbac';
import type { Permission } from '@/domain/types';

export function useCustomer() {
  const session = useSession((s) => s.session);
  const customers = useDB((s) => s.db.customers);
  return session?.kind === 'customer' ? customers.find((c) => c.id === session.id) ?? null : null;
}

export function useStaff() {
  const session = useSession((s) => s.session);
  const staff = useDB((s) => s.db.staff);
  return session?.kind === 'staff' ? staff.find((c) => c.id === session.id) ?? null : null;
}

export function usePermission() {
  const staff = useStaff();
  const settings = useDB((s) => s.db.settings);
  return (perm: Permission) => can(settings, staff?.role, perm);
}
