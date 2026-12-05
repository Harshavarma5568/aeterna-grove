import { useState, type ReactNode } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LogOut, Menu, X } from 'lucide-react';
import Logo from '@/components/Logo';
import { useSession } from '@/store/session';
import type { LucideIcon } from 'lucide-react';

export interface PanelLink {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  badge?: number;
}

export default function PanelLayout({ links, title, who, banner }: { links: PanelLink[]; title: string; who: string; banner?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const logout = useSession((s) => s.logout);
  const navigate = useNavigate();
  const out = () => { logout(); navigate('/'); };

  const nav = (
    <nav className="flex flex-col gap-1" aria-label={title}>
      {links.map(({ to, label, icon: Icon, end, badge }) => (
        <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)} className={({ isActive }) => `flex items-center gap-3 rounded-2xl px-4 py-2.5 text-sm font-medium transition ${isActive ? 'bg-gold text-forest-deep' : 'text-cream/80 hover:bg-white/10'}`}>
          <Icon size={18} /><span className="flex-1">{label}</span>{!!badge && <span className="rounded-full bg-red-500 px-1.5 text-[11px] font-bold text-white">{badge}</span>}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-cream lg:grid lg:grid-cols-[17rem_1fr]">
      <aside className="hidden flex-col gap-6 overflow-y-auto bg-forest-deep p-5 lg:sticky lg:top-0 lg:flex lg:h-screen">
        <Logo /><p className="px-2 text-sm font-semibold text-gold">{title}</p>{nav}
        <button onClick={out} className="mt-auto flex items-center gap-3 rounded-2xl px-4 py-2.5 text-sm text-cream/70 hover:bg-white/10"><LogOut size={18} />Sign out</button>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-forest/10 bg-cream/95 px-4 py-3 backdrop-blur sm:px-8">
          <button className="lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu /></button>
          <span className="hidden rounded-full bg-gold/25 px-3 py-1 text-xs font-semibold text-forest sm:inline-flex">DEMO. Simulated data, no real money moves.</span>
          <span className="truncate text-sm font-medium">{who}</span>
        </header>
        {banner}
        <main className="p-4 sm:p-8"><Outlet /></main>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 overflow-y-auto bg-forest-deep p-5">
            <div className="mb-6 flex items-center justify-between"><Logo /><button onClick={() => setOpen(false)} className="text-cream" aria-label="Close menu"><X /></button></div>{nav}
            <button onClick={out} className="mt-6 flex items-center gap-3 rounded-2xl px-4 py-2.5 text-sm text-cream/70"><LogOut size={18} />Sign out</button>
          </div>
        </div>
      )}
    </div>
  );
}
