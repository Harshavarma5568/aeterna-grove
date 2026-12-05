import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useSession, type SessionRef } from '@/store/session';
import { useToast } from '@/store/toast';
import { DEMO_PASSWORD } from '@/domain/seed';
import OtpStep from '@/components/OtpStep';
import LeafMark from '@/components/LeafMark';

const ACCOUNTS = [
  { label: 'Customer with a network', email: 'customer@aeterna.demo' }, { label: 'Customer (member)', email: 'member@aeterna.demo' }, { label: 'Customer 32 generations deep', email: 'deep@aeterna.demo' },
  { label: 'Super Admin', email: 'admin@aeterna.demo' }, { label: 'Factory', email: 'factory@aeterna.demo' }, { label: 'Finance', email: 'finance@aeterna.demo' }, { label: 'Support', email: 'support@aeterna.demo' },
];

export default function Login() {
  const { login, pending, logout, session } = useSession();
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [error, setError] = useState('');
  const [step, setStep] = useState<'creds' | 'otp'>(pending ? 'otp' : 'creds');
  const nav = useNavigate(); const push = useToast((s) => s.push);
  const from = (useLocation().state as { from?: string } | null)?.from;

  const submit = (e: React.FormEvent) => { e.preventDefault(); const r = login(email, password); if (!r.ok) { setError(r.error); return; } setError(''); setStep('otp'); };
  const done = (ref: SessionRef) => {
    push('success', 'Signed in');
    const home = ref.kind === 'staff' ? '/admin' : '/account';
    nav(from && from.startsWith(home) ? from : from && ref.kind === 'customer' && ['/checkout', '/cart'].includes(from) ? from : home, { replace: true });
  };
  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 pb-24 md:grid-cols-2">
      <div className="rounded-[2rem] bg-forest-deep p-10 text-cream">
        <LeafMark size={52} /><h1 className="mt-6 text-5xl font-semibold leading-none">Welcome back</h1>
        <p className="mt-3 text-cream/75">Sign in to track orders, see your referral network and manage your reward wallet.</p>
        <div className="mt-6 rounded-2xl bg-white/10 p-4 text-sm"><p className="font-semibold text-gold">Demo accounts (password {DEMO_PASSWORD})</p>
          <ul className="mt-2 space-y-1.5">{ACCOUNTS.map((a) => <li key={a.email}><button type="button" className="w-full rounded-lg px-2 py-1 text-left hover:bg-white/10" onClick={() => { setEmail(a.email); setPassword(DEMO_PASSWORD); }}><span className="font-medium">{a.label}</span><span className="block text-xs text-cream/60">{a.email}</span></button></li>)}</ul></div>
      </div>
      <div className="card p-8">
        <h2 className="text-5xl font-semibold text-forest">{step === 'creds' ? 'Sign in' : 'Verify it is you'}</h2>
        {session && step === 'creds' && <p className="mt-2 rounded-xl bg-cream p-3 text-sm">You are already signed in. <Link to={session.kind === 'staff' ? '/admin' : '/account'} className="font-semibold underline">Open your area</Link> or <button className="font-semibold underline" onClick={logout}>sign out</button>.</p>}
        {step === 'creds' ? (
          <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
            <div><label className="label" htmlFor="em">Email</label><input id="em" type="email" autoComplete="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
            <div><label className="label" htmlFor="pw">Password</label><input id="pw" type="password" autoComplete="current-password" className="field" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
            {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}
            <button className="btn-forest w-full">Continue</button>
            <p className="text-center text-sm">New here? <Link to="/register" className="font-semibold text-organic underline">Create a free account</Link></p>
            <p className="text-center text-xs text-charcoal/55">Demo authentication only. Nothing here is a real login service.</p>
          </form>
        ) : <div className="mt-6"><OtpStep onVerified={done} /></div>}
      </div>
    </div>
  );
}
