import { create } from 'zustand';
import type { DB } from '@/domain/types';
import { DB_VERSION } from '@/domain/config';
import { createSeedDB } from '@/domain/seed';
import { releaseMaturedRewards } from '@/domain/wallet';
import { clone } from '@/domain/util';

const KEY = 'aeterna.db.v2';

const ARRAYS: (keyof DB)[] = ['customers', 'staff', 'products', 'batches', 'orders', 'returns', 'txns', 'withdrawals', 'stockLog', 'notifications', 'auditLog'];

// Guards against malformed, outdated or hand-edited LocalStorage data.
export function isValidDB(x: unknown): x is DB {
  if (!x || typeof x !== 'object') return false;
  const d = x as Record<string, unknown>;
  if (d.version !== DB_VERSION) return false;
  if (!ARRAYS.every((k) => Array.isArray(d[k]))) return false;
  const s = d.settings as DB['settings'] | undefined;
  if (!s || !s.rewards || !Array.isArray(s.rewards.generationRewards) || s.rewards.generationRewards.length !== 32 || !s.withdrawal || !s.redemption || !s.delivery || !s.rolePermissions) return false;
  if (!d.counters || typeof d.counters !== 'object' || !d.credentials || typeof d.credentials !== 'object') return false;
  return (d.customers as unknown[]).every((c) => !!c && typeof (c as { id?: unknown }).id === 'string');
}

function load(): { db: DB; recovered: boolean } {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isValidDB(parsed)) return { db: parsed, recovered: false };
      return { db: createSeedDB(), recovered: true };
    }
  } catch { return { db: createSeedDB(), recovered: true }; }
  return { db: createSeedDB(), recovered: false };
}

interface DBState { db: DB; recovered: boolean; saveError: boolean; set: (db: DB) => void; reset: () => void; tick: () => void; }
const initial = load();

export const useDB = create<DBState>((set, get) => ({
  db: initial.db, recovered: initial.recovered, saveError: false,
  set: (db) => set({ db }),
  reset: () => set({ db: createSeedDB(), recovered: false, saveError: false }),
  // Releases rewards whose hold period has ended.
  tick: () => {
    const next = clone(get().db);
    if (releaseMaturedRewards(next) > 0) set({ db: next });
  },
}));

useDB.subscribe((s) => {
  try { localStorage.setItem(KEY, JSON.stringify(s.db)); if (s.saveError) useDB.setState({ saveError: false }); }
  catch { if (!s.saveError) useDB.setState({ saveError: true }); }
});
useDB.getState().tick();
if (typeof window !== 'undefined') setInterval(() => useDB.getState().tick(), 60000);
