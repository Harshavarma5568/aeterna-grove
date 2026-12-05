import { Link } from 'react-router-dom';
import { Banknote, Coins, GitBranch, Package, Share2, Users, Wallet } from 'lucide-react';
import { useMe } from '@/hooks/useMe';
import { Badge, Card, DemoNote, PageHeader, Stat, prettyStatus, statusTone } from '@/components/ui';
import { fmtDate, inr } from '@/utils/format';

export default function AccountHome() {
  const m = useMe();
  const rewards = m.txns.filter((t) => t.type === 'REFERRAL_REWARD').slice(0, 5);
  const pendingWd = m.pendingWithdrawals.reduce((n, w) => n + w.amount, 0);
  return (
    <div className="space-y-6">
      <PageHeader title={`Hello, ${m.customer.name.split(' ')[0]}`} subtitle={`Referral code ${m.customer.referralCode}`} actions={<Link to="/products" className="btn-gold">Shop oils</Link>} />
      <DemoNote />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Total orders" value={m.orders.length} icon={Package} />
        <Stat label="Direct referrals" value={m.stats.directReferrals} icon={Share2} />
        <Stat label="Network size" value={m.stats.networkSize} hint={`Up to ${m.db.settings.rewards.depth} generations`} icon={Users} />
        <Stat label="Total referrals" value={m.stats.networkSize} hint="Everyone in your chain" icon={GitBranch} />
        <Stat label="Reward points earned" value={m.balance.totalEarned} icon={Coins} tone="dark" />
        <Stat label="Available balance" value={inr(m.balance.balanceInr)} hint={`${m.balance.available} points`} icon={Wallet} tone="gold" />
        <Stat label="Pending rewards" value={m.balance.pending + m.balance.locked} hint="Not yet spendable" icon={Coins} />
        <Stat label="Pending withdrawal" value={inr(pendingWd)} icon={Banknote} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Recent orders" actions={<Link to="/account/orders" className="text-sm font-semibold text-organic">All orders</Link>}>
          {m.orders.length === 0 ? <p className="text-sm text-charcoal/60">No orders yet. Browse our oils to place your first one.</p> : <table className="tbl"><tbody>{m.orders.slice(0, 5).map((o) => <tr key={o.id}><td><Link className="font-semibold text-forest underline" to={`/account/orders/${o.id}`}>{o.number}</Link></td><td>{fmtDate(o.createdAt)}</td><td>{inr(o.payable)}</td><td><Badge tone={statusTone(o.status)}>{prettyStatus(o.status)}</Badge></td></tr>)}</tbody></table>}
        </Card>
        <Card title="Recent referral rewards" actions={<Link to="/account/rewards" className="text-sm font-semibold text-organic">All rewards</Link>}>
          {rewards.length === 0 ? <p className="text-sm text-charcoal/60">No rewards yet. They appear when orders in your referral chain are delivered.</p> : <table className="tbl"><tbody>{rewards.map((t) => <tr key={t.id}><td>Gen {t.generation}</td><td>{fmtDate(t.createdAt)}</td><td className="font-semibold text-organic">+{t.points} pts</td><td><Badge tone={statusTone(t.status)}>{prettyStatus(t.status)}</Badge></td></tr>)}</tbody></table>}
        </Card>
      </div>
    </div>
  );
}
