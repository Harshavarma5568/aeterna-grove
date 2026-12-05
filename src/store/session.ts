import { create } from 'zustand';
import { useDB } from './db';
import { demoHash } from '@/domain/util';

export const DEMO_OTP = '123456';
export type SessionRef = { kind: 'customer' | 'staff'; id: string };
const KEY = 'aeterna.session.v2';

function load(): SessionRef | null {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? 'null') as SessionRef | null;
    if (p && (p.kind === 'customer' || p.kind === 'staff') && typeof p.id === 'string') return p;
  } catch { /* ignore malformed data */ }
  return null;
}

interface SessionState {
  session: SessionRef | null; pending: SessionRef | null;
  login: (email: string, password: string) => { ok: true } | { ok: false; error: string };
  beginOtp: (ref: SessionRef) => void;
  verifyOtp: (code: string) => { ok: true; ref: SessionRef } | { ok: false; error: string };
  logout: () => void;
}

export const useSession = create<SessionState>((set, get) => ({
  session: load(), pending: null,
  login: (email, password) => {
    const db = useDB.getState().db;
    const e = email.trim().toLowerCase();
    const c = db.customers.find((x) => x.email.toLowerCase() === e);
    const s = c ? undefined : db.staff.find((x) => x.email.toLowerCase() === e);
    const ref: SessionRef | null = c ? { kind: 'customer', id: c.id } : s ? { kind: 'staff', id: s.id } : null;
    if (!ref || db.credentials[`${ref.kind}:${ref.id}`] !== demoHash(password)) return { ok: false, error: 'Email or password is incorrect. Use one of the demo accounts shown on this page.' };
    if (c && c.status === 'SUSPENDED') return { ok: false, error: 'This account is suspended. Contact support.' };
    set({ pending: ref });
    return { ok: true };
  },
  beginOtp: (ref) => set({ pending: ref }),
  verifyOtp: (code) => {
    const p = get().pending;
    if (!p) return { ok: false, error: 'Your sign-in session expired. Start again.' };
    if (code !== DEMO_OTP) return { ok: false, error: 'That code is not right. The demo code is shown on screen.' };
    try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* storage full or blocked */ }
    set({ session: p, pending: null });
    return { ok: true, ref: p };
  },
  logout: () => { try { localStorage.removeItem(KEY); } catch { /* ignore */ } set({ session: null, pending: null }); },
}));
