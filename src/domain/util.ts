import type { DB, Result } from './types';

export const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
export const nowISO = () => new Date().toISOString();
export const addDays = (iso: string, d: number) => new Date(new Date(iso).getTime() + d * 86400000).toISOString();
export const addHours = (iso: string, h: number) => new Date(new Date(iso).getTime() + h * 3600000).toISOString();
export const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });
export const ok = <T,>(db: DB, value: T): Result<T> => ({ ok: true, db, value });

export function nextId(db: DB, kind: string, prefix: string, pad = 4): string {
  db.counters[kind] = (db.counters[kind] ?? 0) + 1;
  return `${prefix}${String(db.counters[kind]).padStart(pad, '0')}`;
}

export function notify(db: DB, customerId: string, title: string, body: string, at: string) {
  db.notifications.unshift({ id: nextId(db, 'notif', 'N'), customerId, title, body, at, read: false });
}

// Not cryptographic. Demo-only credential check so seeded and new demo accounts can sign in.
export function demoHash(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return `demo$${(h >>> 0).toString(16)}`;
}
