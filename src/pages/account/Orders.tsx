import { Link } from 'react-router-dom';
import { useMe } from '@/hooks/useMe';
import { Badge, Card, Empty, PageHeader, prettyStatus, statusTone } from '@/components/ui';
import { fmtDate, inr } from '@/utils/format';

export default function Orders() {
  const { orders } = useMe();
  return (
    <div className="space-y-5">
      <PageHeader title="My orders" subtitle="Open an order to see its timeline, batches and delivery details." />
      {orders.length === 0 ? <Empty title="No orders yet" hint="Your orders will appear here." action={<Link to="/products" className="btn-forest">Explore our oils</Link>} /> : (
        <Card><div className="overflow-x-auto"><table className="tbl"><thead><tr><th>Order</th><th>Date</th><th>Items</th><th>Payable</th><th>Points used</th><th>Status</th></tr></thead>
          <tbody>{orders.map((o) => <tr key={o.id}><td><Link to={`/account/orders/${o.id}`} className="font-semibold text-forest underline">{o.number}</Link></td><td>{fmtDate(o.createdAt)}</td><td>{o.items.reduce((n, i) => n + i.qty, 0)}</td><td>{inr(o.payable)}</td><td>{o.redeemedPoints || '—'}</td><td><Badge tone={statusTone(o.status)}>{prettyStatus(o.status)}</Badge></td></tr>)}</tbody></table></div></Card>)}
    </div>
  );
}
