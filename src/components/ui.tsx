import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-4xl font-semibold text-forest">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm text-charcoal/65">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}

export function Stat({ label, value, hint, icon: Icon, tone = 'light' }: { label: string; value: ReactNode; hint?: string; icon?: LucideIcon; tone?: 'light' | 'dark' | 'gold' }) {
  const t = tone === 'dark' ? 'bg-forest text-cream' : tone === 'gold' ? 'bg-gold text-forest-deep' : 'bg-white';
  return (
    <div className={`rounded-3xl p-5 shadow-lift ${t}`}>
      <div className="flex items-center justify-between">
        <p className={`text-sm ${tone === 'light' ? 'text-charcoal/60' : 'opacity-80'}`}>{label}</p>
        {Icon && <Icon size={18} />}
      </div>
      <p className="mt-2 font-display text-4xl font-semibold leading-none">{value}</p>
      {hint && <p className={`mt-2 text-xs ${tone === 'light' ? 'text-charcoal/55' : 'opacity-75'}`}>{hint}</p>}
    </div>
  );
}

const tones: Record<string, string> = {
  green: 'bg-organic/15 text-organic', gold: 'bg-gold/25 text-[#8a6410]', grey: 'bg-charcoal/10 text-charcoal/70', red: 'bg-red-100 text-red-700', blue: 'bg-sky-100 text-sky-700',
};
export function Badge({ tone = 'grey', children }: { tone?: 'green' | 'gold' | 'grey' | 'red' | 'blue'; children: ReactNode }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${tones[tone]}`}>{children}</span>;
}

type Tone = 'green' | 'gold' | 'grey' | 'red' | 'blue';
const TONES: Record<string, Tone> = {
  DELIVERED: 'green', COMPLETED: 'green', AVAILABLE: 'green', APPROVED: 'green', PASSED: 'green', BUYER: 'green', ACTIVE: 'green', RESOLVED: 'green',
  PENDING: 'gold', PENDING_REVIEW: 'gold', PROCESSING: 'blue', REQUESTED: 'gold', ORDER_PLACED: 'gold', IN_PROGRESS: 'gold', LOCKED: 'gold', WITHDRAWAL_REQUESTED: 'gold', RETURN_REQUESTED: 'gold',
  ORDER_CONFIRMED: 'blue', PREPARING: 'blue', QUALITY_CHECK: 'blue', PACKAGED: 'blue', DISPATCHED: 'blue', IN_TRANSIT: 'blue', OUT_FOR_DELIVERY: 'blue', WITHDRAWN: 'blue',
  CANCELLED: 'red', REJECTED: 'red', REVERSED: 'red', FAILED: 'red', RETURNED: 'red', SUSPENDED: 'red', REGISTERED: 'grey', INACTIVE: 'grey',
};
export const statusTone = (s: string): Tone => TONES[s] ?? 'grey';
export const prettyStatus = (s: string) => s.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase());

export function ConfirmDialog({ open, title, body, confirmLabel = 'Confirm', danger, onConfirm, onClose }: { open: boolean; title: string; body: ReactNode; confirmLabel?: string; danger?: boolean; onConfirm: () => void; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="text-sm text-charcoal/80">{body}</div>
      <div className="mt-5 flex justify-end gap-2">
        <button className="btn-ghost !border-forest/25 text-forest" onClick={onClose}>Cancel</button>
        <button className={`btn ${danger ? 'bg-red-600 text-white' : 'bg-forest text-cream'}`} onClick={() => { onConfirm(); onClose(); }}>{confirmLabel}</button>
      </div>
    </Modal>
  );
}

export function Empty({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="rounded-3xl border border-dashed border-forest/20 bg-white/60 px-6 py-12 text-center">
      <p className="font-display text-2xl font-semibold text-forest">{title}</p>
      {hint && <p className="mx-auto mt-1 max-w-sm text-sm text-charcoal/60">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Card({ title, children, actions, className = '' }: { title?: string; children: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <section className={`card p-5 ${className}`}>
      {(title || actions) && (
        <div className="mb-3 flex items-center justify-between gap-2">
          {title && <h2 className="text-2xl font-semibold text-forest">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[90] grid place-items-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label={title}>
          <div className="absolute inset-0 bg-forest-deep/60 backdrop-blur-sm" onClick={onClose} />
          <motion.div initial={{ y: 24, scale: 0.97 }} animate={{ y: 0, scale: 1 }} exit={{ y: 24, opacity: 0 }} className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-cream p-6 shadow-lift">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-3xl font-semibold text-forest">{title}</h2>
              <button onClick={onClose} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full hover:bg-forest/10"><X size={18} /></button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function DemoNote({ children }: { children?: ReactNode }) {
  return <p className="rounded-2xl bg-gold/20 px-4 py-2 text-xs font-medium text-[#6d4f0c]">{children ?? 'Simulated demo values. No real money, payout or tax calculation is involved.'}</p>;
}

export function QtyStepper({ value, onChange, min = 1, max = 99 }: { value: number; onChange: (n: number) => void; min?: number; max?: number }) {
  return (
    <div className="inline-flex items-center rounded-full border border-forest/15 bg-white">
      <button type="button" className="h-9 w-9 text-lg" onClick={() => onChange(Math.max(min, value - 1))} aria-label="Decrease quantity">−</button>
      <span className="w-8 text-center text-sm font-semibold" aria-live="polite">{value}</span>
      <button type="button" className="h-9 w-9 text-lg" onClick={() => onChange(Math.min(max, value + 1))} aria-label="Increase quantity">+</button>
    </div>
  );
}
