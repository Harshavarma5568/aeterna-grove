import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, ShoppingBag, User as UserIcon, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import Logo from '@/components/Logo';
import CartDrawer from '@/components/CartDrawer';
import { useCart } from '@/store/cart';
import { useCustomer, useStaff } from '@/hooks/useAuth';
import { useDB } from '@/store/db';

const links = [{ to: '/products', label: 'Our oils' }, { to: '/manufacturing', label: 'Manufacturing' }, { to: '/traceability', label: 'Trace a batch' }];

export default function PublicLayout() {
  const [open, setOpen] = useState(false);
  const count = useCart((s) => s.lines.reduce((n, l) => n + l.qty, 0));
  const openDrawer = useCart((s) => s.openDrawer);
  const customer = useCustomer(); const staff = useStaff();
  const recovered = useDB((s) => s.recovered);
  const saveError = useDB((s) => s.saveError);
  const onHome = useLocation().pathname === '/';
  const accountTo = customer ? '/account' : staff ? '/admin' : '/login';
  const accountLabel = customer || staff ? 'My account' : 'Sign in';

  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[200] focus:rounded-full focus:bg-gold focus:px-4 focus:py-2">Skip to content</a>
      <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6">
        <nav className={`mx-auto flex max-w-6xl items-center justify-between rounded-full px-4 py-2.5 sm:px-6 ${onHome ? 'bg-forest-deep/70 backdrop-blur-md' : 'bg-forest shadow-lift'}`} aria-label="Main">
          <Logo />
          <ul className="hidden items-center gap-1 md:flex">{links.map((l) => <li key={l.to}><NavLink to={l.to} className={({ isActive }) => `rounded-full px-4 py-2 text-sm font-medium transition ${isActive ? 'bg-gold text-forest-deep' : 'text-cream/85 hover:text-cream'}`}>{l.label}</NavLink></li>)}</ul>
          <div className="flex items-center gap-2">
            <button onClick={openDrawer} className="relative grid h-10 w-10 place-items-center rounded-full text-cream hover:bg-white/10" aria-label={`Open cart, ${count} items`}><ShoppingBag size={20} />{count > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-[11px] font-bold text-forest-deep">{count}</span>}</button>
            <Link to={accountTo} className="hidden items-center gap-2 rounded-full bg-gold px-4 py-2 text-sm font-semibold text-forest-deep sm:flex"><UserIcon size={16} />{accountLabel}</Link>
            <button className="grid h-10 w-10 place-items-center rounded-full text-cream md:hidden" onClick={() => setOpen((v) => !v)} aria-label="Toggle menu" aria-expanded={open}>{open ? <X size={22} /> : <Menu size={22} />}</button>
          </div>
        </nav>
        <AnimatePresence>{open && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="mx-auto mt-2 max-w-6xl rounded-3xl bg-forest-deep p-4 md:hidden">
            {[...links, { to: accountTo, label: accountLabel }].map((l) => <Link key={l.label} to={l.to} onClick={() => setOpen(false)} className="block rounded-2xl px-4 py-3 text-cream hover:bg-white/10">{l.label}</Link>)}
          </motion.div>)}</AnimatePresence>
      </header>
      {(recovered || saveError) && <div className="relative z-40 bg-gold px-4 py-2 pt-24 text-center text-sm font-medium text-forest-deep" role="status">{recovered ? 'Saved demo data was damaged or outdated, so the demo was reset to its original state.' : 'Your browser storage is full, so recent changes may not survive a refresh.'}</div>}
      <CartDrawer />
      <main id="main" className={onHome ? '' : 'pt-24'}><Outlet /></main>
      <footer className="bg-forest-deep px-6 py-12 text-cream/80">
        <div className="mx-auto grid max-w-6xl gap-8 md:grid-cols-[1.3fr_1fr_1fr]">
          <div><Logo /><p className="mt-3 text-sm">From our manufacturing plant to your home.</p></div>
          <div className="text-sm"><p className="mb-2 font-semibold text-gold">Explore</p><ul className="space-y-1">{links.map((l) => <li key={l.to}><Link to={l.to} className="hover:text-cream">{l.label}</Link></li>)}<li><Link to="/register" className="hover:text-cream">Create account</Link></li></ul></div>
          <p className="text-xs leading-relaxed text-cream/60">Interactive demonstration by AETERNA WEBSITES. All products, batches, prices, rewards, wallets, payments and withdrawals are simulated demo data. Rewards are linked to delivered product purchases and are not guaranteed income. The referral reward model needs independent legal and tax review before any commercial launch.</p>
        </div>
      </footer>
    </div>
  );
}
