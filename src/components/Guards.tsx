import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useCustomer, usePermission, useStaff } from '@/hooks/useAuth';
import type { Permission } from '@/domain/types';
import { Empty } from './ui';

export function RequireCustomer() {
  const c = useCustomer(); const staff = useStaff(); const loc = useLocation();
  if (c) return <Outlet />;
  if (staff) return <Navigate to="/admin" replace />;
  return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
}

export function RequireStaff() {
  const s = useStaff(); const c = useCustomer(); const loc = useLocation();
  if (s) return <Outlet />;
  if (c) return <Navigate to="/account" replace />;
  return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
}

export function RequirePermission({ perm }: { perm: Permission }) {
  const allowed = usePermission()(perm);
  if (allowed) return <Outlet />;
  return <div className="mx-auto max-w-lg py-16"><Empty title="You do not have access to this area" hint="Your role does not include this permission. A Super Admin can change role permissions in Settings." /></div>;
}
