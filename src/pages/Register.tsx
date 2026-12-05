import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Check, UserCheck } from 'lucide-react';
import { useDB } from '@/store/db';
import { useSession } from '@/store/session';
import { useToast } from '@/store/toast';
import { api } from '@/store/api';
import { validateRegistration } from '@/domain/customers';
import OtpStep from '@/components/OtpStep';

export default function Register() {
  const [params] = useSearchParams();
  const nav = useNavigate();
  const db = useDB((s) => s.db);
  const begin = useSession((s) => s.beginOtp);
  const push = useToast((s) => s.push);
  const [step, setStep] = useState<'form' | 'otp' | 'done'>('form');
  const [f, setF] = useState({ name: '', email: '', phone: '', city: '', password: '', referralCode: (params.get('ref') ?? '').toUpperCase() });
  const [err, setErr] = useState<Record<string, string>>({});
  const [newId, setNewId] = useState('');

  const referrer = db.customers.find((c) => c.referralCode === f.referralCode.trim().toUpperCase());
  const me = db.customers.find((c) => c.id === newId);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateRegistration(db, f);
    setErr(errs);
    if (Object.keys(errs).length) return;
    const r = api.registerCustomer(f);
    if (!r.ok) { push('error', r.error); return; }
    setNewId(r.value.id); begin({ kind: 'customer', id: r.value.id }); setStep('otp');
  };
  const field = (k: 'name' | 'email' | 'phone' | 'city' | 'password', label: string, type = 'text', hint?: string) => (
    <div><label className="label" htmlFor={`r-${k}`}>{label}</label><input id={`r-${k}`} type={type} className="field" value={f[k]} aria-invalid={!!err[k]} autoComplete={k === 'password' ? 'new-password' : undefined} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
      {hint && !err[k] && <p className="mt-1 text-xs text-charcoal/55">{hint}</p>}{err[k] && <p className="mt-1 text-xs text-red-600" role="alert">{err[k]}</p>}</div>
  );

  if (step === 'done' && me) return (
    <div className="mx-auto max-w-lg px-6 pb-24 text-center">
      <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 200 }} className="mx-auto mt-8 grid h-24 w-24 place-items-center rounded-full bg-organic text-white"><Check size={48} /></motion.div>
      <h1 className="mt-6 text-5xl font-semibold text-forest">Welcome, {me.name.split(' ')[0]}</h1>
      <p className="mt-2 text-charcoal/70">Your referral code is <strong className="font-mono">{me.referralCode}</strong>.</p>
      <p className="mt-1 text-sm text-charcoal/60">{referrer ? `You were referred by ${referrer.name}.` : 'You joined without a referrer.'} Registration is free and earns nothing by itself. Rewards come from delivered orders.</p>
      <Link to="/account" className="btn-gold mt-6">Open my account</Link>
    </div>
  );

  return (
    <div className="mx-auto max-w-5xl px-4 pb-24">
      <div className="grid gap-8 md:grid-cols-2">
        <div className="rounded-[2rem] bg-forest-deep p-10 text-cream">
          <h1 className="text-6xl font-semibold leading-none">Create your account</h1>
          <p className="mt-4 text-cream/75">Registration is free and you can browse without buying. You need an account to place an order.</p>
          {referrer ? <div className="mt-8 rounded-2xl bg-white/10 p-5"><p className="flex items-center gap-2 font-semibold text-gold"><UserCheck size={18} />You were referred by</p><p className="mt-1 text-2xl font-semibold">{referrer.name}</p><p className="text-sm text-cream/70">{referrer.city} · code {referrer.referralCode}</p><p className="mt-2 text-xs text-cream/60">The referrer is fixed once you register and cannot be changed later from your profile.</p></div>
            : <p className="mt-8 rounded-2xl bg-white/10 p-4 text-sm">Have a referral code? Enter it on the form to see who referred you. You can leave it empty.</p>}
        </div>
        <div className="card p-8">
          {step === 'form' ? (
            <form onSubmit={submit} noValidate className="space-y-4">
              <h2 className="text-4xl font-semibold text-forest">Your details</h2>
              {field('name', 'Full name')}{field('email', 'Email', 'email')}{field('phone', 'Mobile number', 'tel', '10 digits')}{field('city', 'City (optional)')}{field('password', 'Password', 'password', 'At least 6 characters. Demo only.')}
              <div><label className="label" htmlFor="rc">Referral code (optional)</label><input id="rc" className="field font-mono uppercase" value={f.referralCode} aria-invalid={!!err.referralCode} onChange={(e) => setF({ ...f, referralCode: e.target.value })} placeholder="AGRO100001" />{err.referralCode && <p className="mt-1 text-xs text-red-600" role="alert">{err.referralCode}</p>}</div>
              <button className="btn-forest w-full">Continue to verification</button>
              <p className="text-center text-sm">Already registered? <Link to="/login" className="font-semibold text-organic underline">Sign in</Link></p>
            </form>
          ) : (
            <div><h2 className="mb-4 text-4xl font-semibold text-forest">Verify your number</h2><OtpStep onVerified={() => { push('success', 'Registration complete'); setStep('done'); }} /><button className="mt-3 text-sm underline" onClick={() => nav('/login')}>Skip to sign in</button></div>
          )}
        </div>
      </div>
    </div>
  );
}
