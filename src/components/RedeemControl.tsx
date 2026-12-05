import { Link } from 'react-router-dom';
import { Coins } from 'lucide-react';
import { useDB } from '@/store/db';
import { useCustomer } from '@/hooks/useAuth';
import { useCheckout } from '@/store/checkout';
import { getRewardBalance } from '@/domain/wallet';
import { maxRedeemablePoints } from '@/domain/pricing';
import { inr } from '@/utils/format';

export default function RedeemControl({ subtotal, error }: { subtotal: number; error?: string }) {
  const customer = useCustomer();
  const db = useDB((s) => s.db);
  const { redeem, setRedeem } = useCheckout();
  if (!customer) return <p className="rounded-2xl bg-cream p-4 text-sm">Sign in to use your reward points. <Link to="/login" className="font-semibold underline">Sign in</Link></p>;
  const bal = getRewardBalance(db, customer.id);
  const max = maxRedeemablePoints(db.settings, bal.available, subtotal);
  const rate = db.settings.rewards.conversionRate;
  return (
    <div className="rounded-2xl border border-forest/10 bg-cream p-4 text-sm">
      <p className="flex items-center gap-2 font-semibold text-forest"><Coins size={16} />Redeem reward points</p>
      <p className="mt-1 text-charcoal/70">You have <strong>{bal.available}</strong> points ({inr(bal.available * rate)}). 1 point = {inr(rate)}. You can use up to <strong>{max}</strong> on this order.</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input type="number" min={0} max={max} className="field !w-28" aria-label="Points to redeem" value={redeem || ''} placeholder="0" onChange={(e) => setRedeem(Math.max(0, Math.floor(Number(e.target.value) || 0)))} />
        {[0.25, 0.5, 1].map((f) => <button key={f} className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold" onClick={() => setRedeem(Math.floor(max * f))} disabled={max === 0}>{f === 1 ? 'Max' : `${f * 100}%`}</button>)}
        <button className="text-xs underline" onClick={() => setRedeem(0)}>Clear</button>
      </div>
      <p className="mt-2 text-xs text-charcoal/60">Balance: <strong>{bal.available}</strong> → <strong>{Math.max(0, bal.available - redeem)}</strong> points after redemption.</p>
      {error && redeem > 0 && <p className="mt-1 text-xs text-red-700" role="alert">{error}</p>}
      <p className="mt-2 text-[11px] text-charcoal/50">Demo setting: at most {db.settings.redemption.maxPercentOfOrder}% of the order can be paid with points. This limit is configurable and needs client confirmation.</p>
    </div>
  );
}
