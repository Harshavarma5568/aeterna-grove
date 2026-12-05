import { Link } from 'react-router-dom';
import { useMe } from '@/hooks/useMe';
import { Card, Empty, PageHeader, Badge, prettyStatus, statusTone } from '@/components/ui';
import { fmtDate } from '@/utils/format';

export default function BatchHistory() {
  const { orders, db } = useMe();
  const rows = orders.flatMap((o) => o.batchIds.map((id) => ({ o, b: db.batches.find((x) => x.id === id) }))).filter((r) => r.b);
  return (
    <div className="space-y-5">
      <PageHeader title="Product batch history" subtitle="The batches behind the oil you have ordered." />
      {rows.length === 0 ? <Empty title="No batches linked yet" hint="Batch numbers appear once your order is being prepared." action={<Link to="/traceability" className="btn-forest">Trace a batch by number</Link>} /> : (
        <Card><div className="overflow-x-auto"><table className="tbl"><thead><tr><th>Order</th><th>Batch</th><th>Product</th><th>Produced</th><th>QC</th><th /></tr></thead>
          <tbody>{rows.map(({ o, b }) => b && <tr key={o.id + b.id}><td><Link to={`/account/orders/${o.id}`} className="underline">{o.number}</Link></td><td className="font-semibold">{b.batchNo}</td><td>{db.products.find((p) => p.id === b.productId)?.name}</td><td>{fmtDate(b.productionDate)}</td><td><Badge tone={statusTone(b.qcStatus)}>{prettyStatus(b.qcStatus)}</Badge></td><td><Link to={`/traceability/${b.id}`} className="font-semibold text-organic underline">Trace</Link></td></tr>)}</tbody></table></div></Card>)}
    </div>
  );
}
