import { useMe } from '@/hooks/useMe';
import { api } from '@/store/api';
import { Card, Empty, PageHeader } from '@/components/ui';
import { fmtDateTime } from '@/utils/format';

export default function Notifications() {
  const { db, customer } = useMe();
  const list = db.notifications.filter((n) => n.customerId === customer.id);
  const unread = list.filter((n) => !n.read).length;
  return (
    <div className="space-y-5">
      <PageHeader title="Notifications" actions={unread > 0 ? <button className="btn-forest" onClick={() => api.markNotificationsRead()}>Mark all as read ({unread})</button> : undefined} />
      {list.length === 0 ? <Empty title="No notifications" hint="Order and reward updates will appear here." /> : <Card><ul className="divide-y divide-forest/10">{list.slice(0, 50).map((n) => <li key={n.id} className="flex gap-3 py-3"><span className={`mt-2 h-2.5 w-2.5 shrink-0 rounded-full ${n.read ? 'bg-charcoal/20' : 'bg-gold'}`} /><div><p className="font-semibold text-forest">{n.title}</p><p className="text-sm text-charcoal/75">{n.body}</p><p className="text-xs text-charcoal/50">{fmtDateTime(n.at)}</p></div></li>)}</ul></Card>}
    </div>
  );
}
