import { useState } from 'react';
import { useDB } from '@/store/db';
import { api } from '@/store/api';
import { useToast } from '@/store/toast';
import { usePermission } from '@/hooks/useAuth';
import { Card, DemoNote, PageHeader, Stat } from '@/components/ui';
import TxnTable from '@/components/TxnTable';
import { inr } from '@/utils/format';

export default function AdminRewards() {
  const db = useDB((s) => s.db); const push = useToast((s) => s.push); const canConfig = usePermission()('rewards.configure');
  const r = db.settings.rewards;
  const [draft, setDraft] = useState({ depth: r.depth, rate: r.conversionRate, table: [...r.generationRewards], hold: r.holdDays, min: r.minOrderValue, lock: r.lockOnReturnRequest });
  const [tab, setTab] = useState<'all' | 'reversals'>('all');
  const sumBy = (f: (t: (typeof db.txns)[number]) => boolean) => db.txns.filter(f).reduce((n, t) => n + t.points, 0);
  const issued = sumBy((t) => t.type === 'REFERRAL_REWARD' && t.status !== 'REVERSED');
  const reversed = sumBy((t) => t.type === 'REFERRAL_REWARD' && t.status === 'REVERSED');
  const adjustments = sumBy((t) => t.type === 'ADJUSTMENT' && t.status === 'AVAILABLE');
  const maxTotal = draft.table.slice(0, draft.depth).reduce((a, b) => a + b, 0);
  const txns = tab === 'all' ? db.txns : db.txns.filter((t) => t.status === 'REVERSED' || t.type === 'ADJUSTMENT');

  const save = () => {
    const res = api.updateSettings((s) => {
      if (!Number.isInteger(draft.depth) || draft.depth < 1 || draft.depth > 32) return 'Reward depth must be a whole number from 1 to 32.';
      if (!(draft.rate > 0)) return 'The conversion rate must be above zero.';
      if (draft.table.some((x) => !Number.isInteger(x) || x < 0)) return 'Every generation reward must be a whole number, zero or more.';
      if (!Number.isInteger(draft.hold) || draft.hold < 0) return 'Hold days must be zero or more.';
      if (draft.min < 0) return 'Minimum order value cannot be negative.';
      s.rewards.depth = draft.depth; s.rewards.conversionRate = draft.rate; s.rewards.generationRewards = draft.table; s.rewards.holdDays = draft.hold; s.rewards.minOrderValue = draft.min; s.rewards.lockOnReturnRequest = draft.lock;
      return null;
    }, 'rewards.configure');
    push(res.ok ? 'success' : 'error', res.ok ? 'Reward configuration saved. It applies to orders delivered from now on.' : res.error);
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Rewards" subtitle="The reward table, every reward transaction and reversals." />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4"><Stat label="Points issued (net of reversals)" value={issued + adjustments} tone="dark" hint={inr((issued + adjustments) * r.conversionRate)} /><Stat label="Reversed points" value={reversed} /><Stat label="Partial adjustments" value={adjustments} /><Stat label="Transactions" value={db.txns.length} tone="gold" /></div>
      <Card title="Reward configuration" actions={canConfig ? <button className="btn-gold" onClick={save}>Save configuration</button> : undefined}>
        {!canConfig && <p className="mb-3 text-sm text-charcoal/60">Only a Super Admin can edit the reward table.</p>}
        <fieldset disabled={!canConfig} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
            <div><label className="label" htmlFor="rd">Reward depth (generations)</label><input id="rd" type="number" min={1} max={32} className="field" value={draft.depth} onChange={(e) => setDraft({ ...draft, depth: Number(e.target.value) })} /></div>
            <div><label className="label" htmlFor="rc">₹ per point</label><input id="rc" type="number" step="0.1" min={0.1} className="field" value={draft.rate} onChange={(e) => setDraft({ ...draft, rate: Number(e.target.value) })} /></div>
            <div><label className="label" htmlFor="rh">Hold days</label><input id="rh" type="number" min={0} className="field" value={draft.hold} onChange={(e) => setDraft({ ...draft, hold: Number(e.target.value) })} /></div>
            <div><label className="label" htmlFor="rm">Min. order value (₹)</label><input id="rm" type="number" min={0} className="field" value={draft.min} onChange={(e) => setDraft({ ...draft, min: Number(e.target.value) })} /></div>
            <label className="flex items-end gap-2 pb-3 text-sm"><input type="checkbox" className="accent-[#13864B]" checked={draft.lock} onChange={(e) => setDraft({ ...draft, lock: e.target.checked })} />Lock rewards while a return is reviewed</label>
          </div>
          <div><p className="label">Points per generation</p><div className="grid grid-cols-4 gap-2 sm:grid-cols-8">{draft.table.map((v, i) => <label key={i} className={`text-center text-xs ${i >= draft.depth ? 'opacity-40' : ''}`}>G{i + 1}<input aria-label={`Generation ${i + 1} points`} type="number" min={0} className="field !px-2 !py-1.5 text-center" value={v} onChange={(e) => setDraft({ ...draft, table: draft.table.map((x, k) => (k === i ? Number(e.target.value) : x)) })} /></label>)}</div></div>
          <p className="text-sm">Maximum total if all {draft.depth} ancestors exist: <strong>{maxTotal} points ({inr(maxTotal * draft.rate)})</strong>. Trigger: delivered orders only. Scope: every eligible delivered order. Duplicate protection: always on.</p>
        </fieldset>
        <p className="mt-2 text-xs text-charcoal/55">Hold days, minimum order value and the return lock are demo defaults that need client confirmation.</p>
      </Card>
      <div role="tablist" className="flex gap-2">{([['all', 'All transactions'], ['reversals', 'Reversals and adjustments']] as const).map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-full px-5 py-2 text-sm font-semibold ${tab === k ? 'bg-forest text-gold' : 'bg-white text-forest'}`}>{l}</button>)}</div>
      <Card><TxnTable txns={txns} db={db} showCustomer /></Card>
      <DemoNote>Simulated ledger. Wallet balances for every customer are calculated from these rows.</DemoNote>
    </div>
  );
}
