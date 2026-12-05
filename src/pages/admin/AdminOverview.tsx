import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Banknote, Boxes, Factory, Gift, Package, ShoppingCart, Truck, UserPlus, Users, XCircle, IndianRupee, Network } from 'lucide-react';
import { useDB } from '@/store/db';
import { usePermission, useStaff } from '@/hooks/useAuth';
import { Badge, Card, DemoNote, PageHeader, Stat, prettyStatus, statusTone } from '@/components/ui';
import { fmtDate, inr, num } from '@/utils/format';
import { ROLE_LABEL } from '@/domain/rbac';

const COLORS = ['#13864B', '#E6B94F', '#073D2B', '#C98B2B', '#7BC8A4', '#9AA39E', '#B0413E', '#4F7CAC'];

export default function AdminOverview() {
  const db = useDB((s) => s.db); const can = usePermission(); const staff = useStaff();
  const live = db.orders.filter((o) => o.status !== 'CANCELLED' && o.status !== 'RETURNED');
  const sales = live.reduce((n, o) => n + o.payable, 0);
  const rewardPts = db.txns.filter((t) => t.type === 'REFERRAL_REWARD' && t.status !== 'REVERSED').reduce((n, t) => n + t.points, 0);
  const pendingPts = db.txns.filter((t) => t.type === 'REFERRAL_REWARD' && (t.status === 'PENDING' || t.status === 'LOCKED')).reduce((n, t) => n + t.points, 0);
  const pendingWd = db.withdrawals.filter((w) => ['PENDING_REVIEW', 'APPROVED', 'PROCESSING'].includes(w.status));
  const stock = db.products.reduce((n, p) => n + p.sizes.reduce((m, s) => m + s.stock, 0), 0);
  const low = db.products.flatMap((p) => p.sizes.filter((s) => s.stock < db.settings.inventory.lowStockThreshold));
  const inNetwork = db.customers.filter((c) => c.referrerId || db.customers.some((x) => x.referrerId === c.id)).length;
  const week = Array.from({ length: 8 }, (_, i) => { const end = Date.now() - (7 - i) * 7 * 86400000, start = end - 7 * 86400000; return { week: `W${i + 1}`, Sales: live.filter((o) => +new Date(o.createdAt) > start && +new Date(o.createdAt) <= end).reduce((n, o) => n + o.payable, 0) }; });
  const byStatus = Object.entries(db.orders.reduce<Record<string, number>>((a, o) => ({ ...a, [o.status]: (a[o.status] ?? 0) + 1 }), {})).map(([name, value]) => ({ name: prettyStatus(name), value }));
  const byGen = Array.from({ length: 32 }, (_, i) => ({ gen: `G${i + 1}`, Points: db.txns.filter((t) => t.type === 'REFERRAL_REWARD' && t.generation === i + 1 && t.status !== 'REVERSED').reduce((n, t) => n + t.points, 0) })).filter((d) => d.Points > 0);

  return (
    <div className="space-y-6">
      <PageHeader title="Overview" subtitle={`Signed in as ${staff?.name} (${staff ? ROLE_LABEL[staff.role] : ''}). Tiles shown depend on your role.`} />
      <DemoNote>Demo data. Every figure is calculated from the same records as the other screens.</DemoNote>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {can('customers.view') && <><Stat label="Total customers" value={num(db.customers.length)} icon={Users} /><Stat label="Total registrations" value={num(db.customers.length)} hint="Free to register" icon={UserPlus} /><Stat label="Direct referral links" value={num(db.customers.filter((c) => c.referrerId).length)} icon={Network} /><Stat label="Customers in a network" value={num(inNetwork)} icon={Network} /></>}
        {can('orders.view') && <><Stat label="Total orders" value={num(db.orders.length)} icon={ShoppingCart} /><Stat label="Delivered" value={num(db.orders.filter((o) => o.status === 'DELIVERED').length)} icon={Truck} /><Stat label="Cancelled" value={num(db.orders.filter((o) => o.status === 'CANCELLED').length)} icon={XCircle} /><Stat label="Sales amount" value={inr(sales)} hint="Excl. cancelled and returned" icon={IndianRupee} tone="dark" /></>}
        {can('rewards.view') && <><Stat label="Referral rewards issued" value={`${num(rewardPts)} pts`} hint={inr(rewardPts * db.settings.rewards.conversionRate)} icon={Gift} tone="gold" /><Stat label="Pending reward points" value={num(pendingPts)} hint="In hold or locked" icon={Gift} /></>}
        {can('withdrawals.view') && <Stat label="Pending withdrawals" value={pendingWd.length} hint={inr(pendingWd.reduce((n, w) => n + w.amount, 0))} icon={Banknote} />}
        {can('inventory.view') && <><Stat label="Active products" value={db.products.filter((p) => p.active).length} icon={Package} /><Stat label="Bottles in stock" value={num(stock)} hint={`${low.length} sizes low on stock`} icon={Boxes} /></>}
        {can('batches.view') && <Stat label="Production batches" value={db.batches.length} icon={Factory} />}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        {can('orders.view') && <Card title="Weekly sales" className="lg:col-span-2"><div className="h-64"><ResponsiveContainer><BarChart data={week}><CartesianGrid strokeDasharray="3 3" stroke="#073D2B15" /><XAxis dataKey="week" /><YAxis /><Tooltip formatter={(v) => inr(Number(v))} /><Bar dataKey="Sales" fill="#13864B" radius={[8, 8, 0, 0]} /></BarChart></ResponsiveContainer></div></Card>}
        {can('orders.view') && <Card title="Orders by status"><div className="h-64"><ResponsiveContainer><PieChart><Pie data={byStatus} dataKey="value" nameKey="name" innerRadius={45} outerRadius={80} paddingAngle={2}>{byStatus.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip /><Legend wrapperStyle={{ fontSize: 11 }} /></PieChart></ResponsiveContainer></div></Card>}
      </div>
      {can('rewards.view') && <Card title="Reward points issued by generation"><div className="h-56"><ResponsiveContainer><BarChart data={byGen}><CartesianGrid strokeDasharray="3 3" stroke="#073D2B15" /><XAxis dataKey="gen" /><YAxis /><Tooltip /><Bar dataKey="Points" fill="#E6B94F" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div></Card>}
      {can('orders.view') && <Card title="Latest orders" actions={<Link to="/admin/orders" className="text-sm font-semibold text-organic">Manage orders</Link>}><div className="overflow-x-auto"><table className="tbl"><thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Payable</th><th>Status</th></tr></thead><tbody>{db.orders.slice(0, 6).map((o) => <tr key={o.id}><td className="font-semibold">{o.number}</td><td>{db.customers.find((c) => c.id === o.customerId)?.name}</td><td>{fmtDate(o.createdAt)}</td><td>{inr(o.payable)}</td><td><Badge tone={statusTone(o.status)}>{prettyStatus(o.status)}</Badge></td></tr>)}</tbody></table></div></Card>}
    </div>
  );
}
