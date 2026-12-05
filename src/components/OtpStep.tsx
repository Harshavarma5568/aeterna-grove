import { useState } from 'react';
import { DEMO_OTP, useSession } from '@/store/session';
import type { SessionRef } from '@/store/session';

export default function OtpStep({ onVerified }: { onVerified: (ref: SessionRef) => void }) {
  const verify = useSession((s) => s.verifyOtp);
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const r = verify(code);
    if (!r.ok) { setErr(r.error); return; }
    onVerified(r.ref);
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-sm text-charcoal/70">Enter the 6-digit code. <strong>This is a simulated OTP.</strong> No SMS service is connected and nothing is sent.</p>
      <div className="rounded-2xl bg-gold/20 p-3 text-center text-sm">Demo code: <strong className="font-mono text-lg tracking-[0.3em]">{DEMO_OTP}</strong></div>
      <div>
        <label className="label" htmlFor="otp">Verification code</label>
        <input id="otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} className="field text-center font-mono text-xl tracking-[0.5em]" value={code} aria-invalid={!!err} onChange={(e) => { setCode(e.target.value.replace(/\D/g, '')); setErr(''); }} autoFocus />
        {err && <p className="mt-1 text-xs text-red-600" role="alert">{err}</p>}
      </div>
      <button className="btn-forest w-full" disabled={code.length !== 6}>Verify and continue</button>
    </form>
  );
}
