import { useMemo, useState } from 'react';
import { ChevronsDownUp, ChevronsUpDown, Minus, Plus, Search } from 'lucide-react';
import { useDB } from '@/store/db';
import { useToast } from '@/store/toast';
import TreeScene from '@/scenes/TreeScene';
import { buildChildMap, countDescendants, layoutReferral, MAX_RENDERED_NODES } from '@/utils/tree';
import { getDescendants, getReferralAncestors, referralStatus, rewardForGeneration } from '@/domain/referral';
import { Badge, Card, DemoNote, Empty, Stat, statusTone } from './ui';
import { inr } from '@/utils/format';
import type { Customer } from '@/domain/types';

const fmt = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const initials = (n: string) => n.split(' ').map((w) => w[0]).slice(0, 2).join('');
const PAGE = 12;

export default function ReferralNetwork({ rootId, adminMode = false }: { rootId: string; adminMode?: boolean }) {
  const db = useDB((s) => s.db);
  const push = useToast((s) => s.push);
  const root = db.customers.find((c) => c.id === rootId);
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set([rootId]));
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [gen, setGen] = useState(0);
  const [query, setQuery] = useState('');
  const [zoom, setZoom] = useState(1);
  const [view, setView] = useState<'graph' | 'list'>('graph');
  const [page, setPage] = useState(0);

  const childMap = useMemo(() => buildChildMap(db), [db.customers]);
  const descCount = useMemo(() => countDescendants(childMap), [childMap]);
  const depth = db.settings.rewards.depth;
  const desc = useMemo(() => (root ? getDescendants(db, root.id, depth) : []), [db.customers, root, depth]);
  const genOf = useMemo(() => new Map(desc.map((d) => [d.customer.id, d.generation])), [desc]);
  const layout = useMemo(() => (root ? layoutReferral(childMap, root, expanded, depth) : null), [childMap, root, expanded, depth]);

  if (!root || !layout) return <Empty title="No referral network found" hint="This customer does not exist in the demo data." />;
  const genOfNode = (id: string) => (id === root.id ? 0 : genOf.get(id) ?? 0);
  const sel = db.customers.find((c) => c.id === (selected ?? root.id))!;
  const hov = hovered ? db.customers.find((c) => c.id === hovered) : null;
  const q = query.trim().toLowerCase();
  const results = q.length >= 2 ? desc.filter((d) => d.customer.name.toLowerCase().includes(q) || d.customer.referralCode.toLowerCase().includes(q)).slice(0, 8) : [];
  const byGen = Array.from({ length: depth + 1 }, (_, g) => desc.filter((d) => d.generation === g).length);
  const direct = byGen[1] ?? 0;
  const deepest = desc.reduce((m, d) => Math.max(m, d.generation), 0);
  const selGen = genOfNode(sel.id);
  const earnedFromSel = db.txns.filter((t) => t.customerId === root.id && t.sourceCustomerId === sel.id && t.type === 'REFERRAL_REWARD' && t.status !== 'REVERSED').reduce((n, t) => n + t.points, 0);

  const reveal = (id: string) => {
    const path = getReferralAncestors(db, id, 32).map((a) => a.id).filter((x) => x === root.id || genOf.has(x));
    setExpanded((e) => new Set([...e, ...path]));
    setSelected(id); setQuery(''); setView('graph');
  };
  const expandToGeneration = (g: number) => {
    const next = new Set<string>([root.id]);
    let count = 1;
    for (const d of desc) {
      if (d.generation < g) { next.add(d.customer.id); }
      if (d.generation <= g) count++;
    }
    if (count > MAX_RENDERED_NODES) push('info', `That would show ${count} members. The graph is capped at ${MAX_RENDERED_NODES}, so use the list view for the full network.`);
    setExpanded(next);
  };
  const toggle = (id: string) => setExpanded((e) => { const n = new Set(e); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  const sceneNodes = layout.nodes.map((n) => {
    const g = genOfNode(n.key);
    const st = referralStatus(db, n.key);
    return { key: n.key, x: n.x, depth: n.depth, parentKey: n.parentKey, hidden: n.hidden, label: initials(n.customer.name), dim: gen > 0 && g !== gen && n.key !== root.id, color: n.key === root.id ? '#E6B94F' : st === 'BUYER' ? '#13864B' : '#9AA39E' };
  });

  const rows = desc.filter((d) => (gen === 0 || d.generation === gen) && (!q || d.customer.name.toLowerCase().includes(q) || d.customer.referralCode.toLowerCase().includes(q)));
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const slice = rows.slice(Math.min(page, pages - 1) * PAGE, Math.min(page, pages - 1) * PAGE + PAGE);
  const tableView = (
    <div className="overflow-x-auto rounded-2xl bg-white p-3">
      <table className="tbl"><thead><tr><th>Name</th><th>Code</th><th>Gen.</th><th>Direct</th><th>Network</th><th>Status</th><th>Reward / order</th><th>Joined</th></tr></thead>
        <tbody>{slice.map((d) => (
          <tr key={d.customer.id} className="cursor-pointer hover:bg-cream" onClick={() => reveal(d.customer.id)}>
            <td className="font-semibold">{d.customer.name}</td><td className="font-mono text-xs">{d.customer.referralCode}</td><td>{d.generation}</td>
            <td>{(childMap.get(d.customer.id) ?? []).length}</td><td>{descCount.get(d.customer.id) ?? 0}</td>
            <td><Badge tone={statusTone(referralStatus(db, d.customer.id))}>{referralStatus(db, d.customer.id) === 'BUYER' ? 'Has delivered order' : 'Registered'}</Badge></td>
            <td>{rewardForGeneration(db, d.generation)} pts</td><td>{fmt(d.customer.registeredAt)}</td></tr>))}</tbody></table>
      {rows.length === 0 && <p className="p-4 text-center text-sm text-charcoal/60">No members match.</p>}
      <div className="mt-2 flex items-center justify-between text-sm"><span>{rows.length} members</span>
        <span className="flex items-center gap-2"><button className="rounded-full bg-cream px-3 py-1 disabled:opacity-40" disabled={page === 0} onClick={() => setPage(page - 1)}>Prev</button>Page {Math.min(page, pages - 1) + 1} of {pages}<button className="rounded-full bg-cream px-3 py-1 disabled:opacity-40" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>Next</button></span></div>
    </div>
  );

  const detail = (c: Customer) => (
    <div className="space-y-3 text-sm">
      <div><p className="text-3xl font-semibold text-forest">{c.name}</p><p className="font-mono text-xs text-charcoal/60">{c.referralCode}</p></div>
      <div className="flex flex-wrap gap-2"><Badge tone={statusTone(referralStatus(db, c.id))}>{referralStatus(db, c.id) === 'BUYER' ? 'Has delivered order' : 'Registered, no delivered order'}</Badge>{c.id !== root.id && <Badge tone="blue">Generation {selGen}</Badge>}<Badge tone="grey">Demo customer</Badge></div>
      <dl className="grid grid-cols-2 gap-2">
        {[['Direct referrals', (childMap.get(c.id) ?? []).length], ['Network size', descCount.get(c.id) ?? 0]].map(([k, v]) => <div key={k as string} className="rounded-xl bg-cream p-2.5"><dt className="text-xs text-charcoal/55">{k}</dt><dd className="text-lg font-bold">{v}</dd></div>)}
      </dl>
      <p><span className="text-charcoal/55">Referred by:</span> {db.customers.find((x) => x.id === c.referrerId)?.name ?? 'None (root of this network)'}</p>
      <p><span className="text-charcoal/55">Joined:</span> {fmt(c.registeredAt)} · {c.city}</p>
      {adminMode && <p><span className="text-charcoal/55">Contact:</span> {c.email} · {c.phone}</p>}
      {c.id !== root.id && selGen > 0 && <p className="rounded-xl bg-gold/20 p-3">Each delivered order by this member earns <strong>{rewardForGeneration(db, selGen)} points ({inr(rewardForGeneration(db, selGen) * db.settings.rewards.conversionRate)})</strong> for {root.name.split(' ')[0]}. Earned so far from this member: <strong>{earnedFromSel} pts</strong>.</p>}
      {(childMap.get(c.id) ?? []).length > 0 && <button className="btn-ghost w-full !border-forest/25 text-forest" onClick={() => toggle(c.id)}>{expanded.has(c.id) ? <><ChevronsDownUp size={16} />Collapse branch</> : <><ChevronsUpDown size={16} />Expand {(childMap.get(c.id) ?? []).length} direct referrals</>}</button>}
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Direct referrals" value={direct} />
        <Stat label="Total network" value={desc.length} hint={`Up to ${depth} generations`} tone="dark" />
        <Stat label="Deepest generation" value={deepest} />
        <Stat label="Showing in graph" value={layout.nodes.length} hint={layout.truncated ? 'Capped for performance' : 'Expand branches to see more'} tone="gold" />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[14rem] flex-1">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-charcoal/40" />
          <input className="field !pl-10" placeholder="Search by name or referral code" aria-label="Search network" value={query} onChange={(e) => { setQuery(e.target.value); setPage(0); }} />
          {results.length > 0 && view === 'graph' && (
            <ul className="absolute z-20 mt-1 w-full overflow-hidden rounded-2xl bg-white shadow-lift">{results.map((r) => <li key={r.customer.id}><button className="flex w-full items-center justify-between px-4 py-2 text-left text-sm hover:bg-cream" onClick={() => reveal(r.customer.id)}><span>{r.customer.name} <span className="font-mono text-xs text-charcoal/50">{r.customer.referralCode}</span></span><Badge tone="blue">Gen {r.generation}</Badge></button></li>)}</ul>)}
        </div>
        <select className="field !w-auto" aria-label="Filter by generation" value={gen} onChange={(e) => { setGen(Number(e.target.value)); setPage(0); }}>
          <option value={0}>All generations</option>{Array.from({ length: depth }, (_, i) => i + 1).filter((g) => byGen[g] > 0).map((g) => <option key={g} value={g}>Generation {g} · {inr(rewardForGeneration(db, g))} ({byGen[g]})</option>)}
        </select>
        <select className="field !w-auto" aria-label="Expand to generation" value="" onChange={(e) => e.target.value && expandToGeneration(Number(e.target.value))}>
          <option value="">Expand to…</option>{Array.from({ length: Math.min(depth, deepest) }, (_, i) => i + 1).map((g) => <option key={g} value={g}>Generation {g}</option>)}
        </select>
        <button className="btn-ghost !border-forest/25 !px-4 !py-2 text-sm text-forest" onClick={() => { setExpanded(new Set([root.id])); setSelected(null); setGen(0); }}>Collapse all</button>
        <div role="tablist" className="flex rounded-full bg-white p-1">{(['graph', 'list'] as const).map((v) => <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)} className={`rounded-full px-4 py-1.5 text-sm font-semibold capitalize ${view === v ? 'bg-forest text-gold' : 'text-forest'}`}>{v === 'graph' ? '3D graph' : 'List'}</button>)}</div>
      </div>

      {view === 'list' ? tableView : (
        <div className="grid gap-5 xl:grid-cols-[1fr_21rem]">
          <div className="relative h-[560px] overflow-hidden rounded-[2rem] bg-forest-deep shadow-lift">
            <TreeScene nodes={sceneNodes} width={layout.width} maxDepth={layout.maxDepth} selectedKey={selected} highlightKey={null} zoom={zoom} onSelect={(k) => setSelected(k)} onHover={setHovered}
              fallback={<div className="h-full overflow-auto p-4"><p className="mb-3 text-sm text-cream/80">3D is not available in this browser. Showing the searchable list instead.</p>{tableView}</div>} />
            {hov && <div className="pointer-events-none absolute left-4 top-4 w-56 rounded-2xl bg-cream/95 p-3 text-sm shadow-lift" role="status"><p className="font-semibold text-forest">{hov.name}</p><p className="text-xs text-charcoal/60">{hov.id === root.id ? 'Root' : `Generation ${genOfNode(hov.id)}`} · {(childMap.get(hov.id) ?? []).length} direct · {descCount.get(hov.id) ?? 0} in network</p></div>}
            <div className="absolute right-4 top-4 flex flex-col gap-1">
              <button className="grid h-9 w-9 place-items-center rounded-full bg-cream" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(3, z + 0.25))}><Plus size={16} /></button>
              <button className="grid h-9 w-9 place-items-center rounded-full bg-cream" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.4, z - 0.25))}><Minus size={16} /></button>
              <button className="rounded-full bg-cream px-2 py-1 text-xs" onClick={() => setZoom(1)}>Reset</button>
            </div>
            <div className="pointer-events-none absolute bottom-3 left-4 flex gap-4 text-xs text-cream/80"><span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-gold" />Root</span><span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-organic" />Has delivered order</span><span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-[#9AA39E]" />Registered only</span></div>
            <p className="pointer-events-none absolute bottom-3 right-4 text-xs text-cream/60">Drag to pan · scroll to zoom · click a member</p>
          </div>
          <Card title="Member details">{detail(sel)}</Card>
        </div>
      )}

      <Card title="Reward per generation">
        <div className="flex flex-wrap gap-2 text-sm">
          {[1, 2, 3].map((g) => <span key={g} className="rounded-full bg-cream px-3 py-1.5">Gen {g}: <strong>{inr(rewardForGeneration(db, g))}</strong></span>)}
          <span className="rounded-full bg-cream px-3 py-1.5">Gen 4 to {depth}: <strong>{inr(rewardForGeneration(db, 4))}</strong> each</span>
          <span className="rounded-full bg-gold/25 px-3 py-1.5">Maximum if all {depth} ancestors exist: <strong>{inr(Array.from({ length: depth }, (_, i) => rewardForGeneration(db, i + 1)).reduce((a, b) => a + b, 0))}</strong></span>
        </div>
      </Card>
      <DemoNote>Demo customers and simulated data. Rewards come only from delivered product orders. They are not income from registrations.</DemoNote>
    </div>
  );
}
