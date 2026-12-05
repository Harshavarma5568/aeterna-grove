import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useMe } from '@/hooks/useMe';
import { Card, DemoNote, PageHeader, Stat } from '@/components/ui';
import TxnTable from '@/components/TxnTable';
import { inr } from '@/utils/format';

export default function Rewards() {
  const m = useMe();
  const rewards = m.txns.filter((t) => t.type === 'REFERRAL_REWARD' || t.type === 'ADJUSTMENT');
  const byGen = Array.from({ length: 32 }, (_, i) => ({ gen: i + 1, points: rewards.filter((t) => t.generation === i + 1 && t.status !== 'REVERSED').reduce((n, t) => n + t.points, 0) })).filter((d) => d.points !== 0);
  return (
    <div className="space-y-6">
      <PageHeader title="My rewards" subtitle="Every reward comes from one delivered order in your referral chain." />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4"><Stat label="Total earned" value={m.balance.totalEarned} hint={inr(m.balance.totalEarned * m.db.settings.rewards.conversionRate)} tone="dark" /><Stat label="Available" value={m.balance.available} /><Stat label="Pending / locked" value={m.balance.pending + m.balance.locked} hint="Becomes spendable after the hold period" /><Stat label="Reversed" value={m.balance.reversed} hint="After approved returns" /></div>
      <Card title="Points earned by generation">{byGen.length === 0 ? <p className="text-sm text-charcoal/60">No rewards yet.</p> : <div className="h-60"><ResponsiveContainer><BarChart data={byGen}><CartesianGrid strokeDasharray="3 3" stroke="#073D2B15" /><XAxis dataKey="gen" label={{ value: 'Generation', position: 'insideBottom', offset: -2 }} /><YAxis /><Tooltip /><Bar dataKey="points" fill="#13864B" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>}</Card>
      <Card title="Reward transactions"><TxnTable txns={rewards} db={m.db} /></Card>
      <DemoNote>Rewards are linked to delivered product orders. They are not guaranteed and registration alone earns nothing.</DemoNote>
    </div>
  );
}
