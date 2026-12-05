import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useDB } from '@/store/db';
import { api } from '@/store/api';
import { useToast } from '@/store/toast';
import { usePermission } from '@/hooks/useAuth';
import { PERMISSIONS, ROLE_LABEL } from '@/domain/rbac';
import type { Permission, Role } from '@/domain/types';
import { Card, ConfirmDialog, DemoNote, PageHeader } from '@/components/ui';

const ROLES: Role[] = ['SUPER_ADMIN', 'FACTORY', 'FINANCE', 'SUPPORT'];

export default function AdminSettings() {
  const db = useDB((s) => s.db); const s = db.settings; const push = useToast((x) => x.push); const canRoles = usePermission()('roles.manage');
  const [b, setB] = useState(s.business); const [w, setW] = useState(s.withdrawal); const [red, setRed] = useState(s.redemption.maxPercentOfOrder);
  const [dl, setDl] = useState(s.delivery); const [low, setLow] = useState(s.inventory.lowStockThreshold); const [confirm, setConfirm] = useState(false);
  const report = (r: { ok: boolean; error?: string }, msg: string) => push(r.ok ? 'success' : 'error', r.ok ? msg : r.error ?? 'Failed');

  const saveBusiness = () => report(api.updateSettings((st) => { if (b.name.trim().length < 2) return 'Enter the business name.'; st.business = { ...b }; return null; }), 'Business profile saved');
  const saveWithdrawal = () => report(api.updateSettings((st) => {
    if (!(w.minAmount > 0) || !(w.maxAmount >= w.minAmount)) return 'The maximum must be at least the minimum, and both above zero.';
    if (w.autoApprove && !(w.autoApproveBelow >= w.minAmount)) return 'The automatic approval limit must be at least the minimum withdrawal.';
    st.withdrawal = { ...w }; return null; }), 'Withdrawal limits saved');
  const saveRedemption = () => report(api.updateSettings((st) => { if (!(red > 0 && red <= 100)) return 'Enter a percentage between 1 and 100.'; st.redemption.maxPercentOfOrder = red; return null; }), 'Redemption limit saved');
  const saveDelivery = () => report(api.updateSettings((st) => { if (dl.charge < 0 || dl.freeAbove < 0) return 'Delivery values cannot be negative.'; st.delivery = { ...dl }; return null; }), 'Delivery settings saved');
  const saveInventory = () => report(api.updateSettings((st) => { if (!(low >= 0)) return 'Enter zero or more.'; st.inventory.lowStockThreshold = low; return null; }), 'Low-stock threshold saved');
  const togglePerm = (role: Role, perm: Permission) => { const cur = s.rolePermissions[role]; report(api.setRolePermissions(role, cur.includes(perm) ? cur.filter((p) => p !== perm) : [...cur, perm]), 'Permission updated'); };
  const num = (v: number, set: (n: number) => void, label: string, id: string) => <div><label className="label" htmlFor={id}>{label}</label><input id={id} type="number" min={0} className="field" value={v} onChange={(e) => set(Number(e.target.value))} /></div>;

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" subtitle="Items marked CONFIRM need a client decision before launch. Reward table, depth and hold rules are on the Rewards page." />
      <Card title="Business profile" actions={<button className="btn-forest" onClick={saveBusiness}>Save</button>}>
        <div className="grid gap-4 sm:grid-cols-2">{(['name', 'tagline', 'email', 'phone', 'address'] as const).map((k) => <div key={k} className={k === 'address' || k === 'tagline' ? 'sm:col-span-2' : ''}><label className="label capitalize" htmlFor={`bp-${k}`}>{k}</label><input id={`bp-${k}`} className="field" value={b[k]} onChange={(e) => setB({ ...b, [k]: e.target.value })} /></div>)}</div></Card>
      <Card title="Withdrawal limits (demo)" actions={<button className="btn-forest" onClick={saveWithdrawal}>Save</button>}>
        <div className="grid gap-4 sm:grid-cols-3">{num(w.minAmount, (n) => setW({ ...w, minAmount: n }), 'Minimum (₹), confirmed at 500', 'wmin')}{num(w.maxAmount, (n) => setW({ ...w, maxAmount: n }), 'Maximum per request (₹), CONFIRM', 'wmax')}{num(w.autoApproveBelow, (n) => setW({ ...w, autoApproveBelow: n }), 'Auto-approve up to (₹), CONFIRM', 'wauto')}</div>
        <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" className="accent-[#13864B]" checked={w.autoApprove} onChange={(e) => setW({ ...w, autoApprove: e.target.checked })} />Simulate automatic approval for small requests. Manual review is always available.</label></Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Points redemption limit" actions={<button className="btn-forest" onClick={saveRedemption}>Save</button>}>{num(red, setRed, 'Maximum share of an order payable with points (%), CONFIRM', 'red')}</Card>
        <Card title="Delivery" actions={<button className="btn-forest" onClick={saveDelivery}>Save</button>}><div className="grid grid-cols-2 gap-4">{num(dl.charge, (n) => setDl({ ...dl, charge: n }), 'Delivery charge (₹)', 'dc')}{num(dl.freeAbove, (n) => setDl({ ...dl, freeAbove: n }), 'Free above (₹)', 'df')}</div></Card>
      </div>
      <Card title="Inventory" actions={<button className="btn-forest" onClick={saveInventory}>Save</button>}>{num(low, setLow, 'Low-stock threshold (bottles)', 'low')}</Card>
      <Card title="Role permissions">
        {!canRoles && <p className="mb-2 text-sm text-charcoal/60">Only a Super Admin can edit permissions.</p>}
        <div className="overflow-x-auto"><table className="tbl"><thead><tr><th>Permission</th>{ROLES.map((r) => <th key={r}>{ROLE_LABEL[r]}</th>)}</tr></thead>
          <tbody>{PERMISSIONS.map((p) => <tr key={p.id}><td>{p.label}</td>{ROLES.map((r) => <td key={r} className="text-center"><input type="checkbox" aria-label={`${ROLE_LABEL[r]} can ${p.label}`} className="h-4 w-4 accent-[#13864B]" disabled={r === 'SUPER_ADMIN' || !canRoles} checked={r === 'SUPER_ADMIN' || s.rolePermissions[r].includes(p.id)} onChange={() => togglePerm(r, p.id)} /></td>)}</tr>)}</tbody></table></div>
        <p className="mt-2 text-xs text-charcoal/55">Confirmed rule: manufacturing and stock management are Super Admin only, so Factory is read-only for batches and inventory by default.</p>
        <h3 className="mt-4 text-2xl font-semibold text-forest">Demo staff users</h3>
        <ul className="mt-1 text-sm">{db.staff.map((x) => <li key={x.id}>{x.name} · <span className="text-charcoal/60">{x.email}</span> · {ROLE_LABEL[x.role]}</li>)}</ul>
      </Card>
      <Card title="Demo configuration">
        <p className="mb-3 text-sm text-charcoal/70">Restore all products, customers, orders, rewards and settings to the original demo data. Your cart is kept.</p>
        <button className="btn-ghost !border-red-300 text-red-700" onClick={() => setConfirm(true)}><RotateCcw size={16} />Reset demo data</button>
        <p className="mt-3 text-xs text-charcoal/55">Frontend permissions are demonstration logic only. A real system must enforce them on a server.</p></Card>
      <ConfirmDialog open={confirm} danger title="Reset all demo data?" confirmLabel="Reset" body="Every change made in this browser, including new customers and orders, will be lost." onClose={() => setConfirm(false)} onConfirm={() => { const r = api.resetDemo(); report(r, 'Demo data reset'); }} />
      <DemoNote />
    </div>
  );
}
