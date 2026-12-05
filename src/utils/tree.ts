import type { Customer, DB } from '@/domain/types';

export interface TLayout { key: string; customer: Customer; depth: number; x: number; parentKey?: string; hidden: number; }

export function buildChildMap(db: DB): Map<string, Customer[]> {
  const m = new Map<string, Customer[]>();
  for (const c of db.customers) if (c.referrerId) { const a = m.get(c.referrerId); if (a) a.push(c); else m.set(c.referrerId, [c]); }
  for (const a of m.values()) a.sort((p, q) => p.registeredAt.localeCompare(q.registeredAt));
  return m;
}

export function countDescendants(map: Map<string, Customer[]>): Map<string, number> {
  const memo = new Map<string, number>();
  const f = (id: string, guard = 0): number => {
    if (memo.has(id)) return memo.get(id)!;
    if (guard > 64) return 0;
    const n = (map.get(id) ?? []).reduce((s, c) => s + 1 + f(c.id, guard + 1), 0);
    memo.set(id, n); return n;
  };
  for (const id of map.keys()) f(id);
  return memo;
}

export const MAX_RENDERED_NODES = 400;

// Tidy tree layout for any number of children. Only expanded nodes show their children (progressive expansion).
export function layoutReferral(map: Map<string, Customer[]>, root: Customer, expanded: Set<string>, maxGen = 32) {
  const nodes: TLayout[] = [];
  let truncated = false;
  const place = (c: Customer, depth: number, left: number, parentKey?: string): { w: number; cx: number } => {
    const kids = map.get(c.id) ?? [];
    const entry: TLayout = { key: c.id, customer: c, depth, x: 0, parentKey, hidden: 0 };
    nodes.push(entry);
    const open = expanded.has(c.id) && depth < maxGen && kids.length > 0;
    if (!open) { entry.hidden = kids.length; entry.x = left + 0.5; return { w: 1, cx: entry.x }; }
    let cursor = left; const centers: number[] = [];
    for (const k of kids) {
      if (nodes.length >= MAX_RENDERED_NODES) { truncated = true; entry.hidden += 1; continue; }
      const r = place(k, depth + 1, cursor, c.id); cursor += r.w; centers.push(r.cx);
    }
    if (!centers.length) { entry.x = left + 0.5; return { w: 1, cx: entry.x }; }
    entry.x = (centers[0] + centers[centers.length - 1]) / 2;
    return { w: Math.max(1, cursor - left), cx: entry.x };
  };
  const res = place(root, 0, 0);
  return { nodes, width: res.w, maxDepth: nodes.reduce((m, n) => Math.max(m, n.depth), 0), truncated };
}
