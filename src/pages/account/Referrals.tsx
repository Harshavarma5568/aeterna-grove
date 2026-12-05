import { Copy, Mail, MessageCircle, Share2 } from 'lucide-react';
import { useMe } from '@/hooks/useMe';
import { useToast } from '@/store/toast';
import { Badge, Card, Empty, PageHeader, statusTone } from '@/components/ui';
import QrCode from '@/components/QrCode';
import { appUrl, fmtDate } from '@/utils/format';
import { referralStatus } from '@/domain/referral';

export default function Referrals() {
  const m = useMe();
  const push = useToast((s) => s.push);
  const link = appUrl(`/register?ref=${m.customer.referralCode}`);
  const text = `I order cold-pressed oils from AETERNA GROVE, made at their own plant with a batch QR on every bottle. Register free with my code ${m.customer.referralCode}: ${link}`;
  const copy = async (v: string, label: string) => { try { await navigator.clipboard.writeText(v); push('success', `${label} copied`); } catch { push('error', 'Copy is blocked in this browser. Select the text and copy it manually.'); } };
  const nativeShare = async () => { if (navigator.share) { try { await navigator.share({ title: 'AETERNA GROVE', text, url: link }); } catch { /* cancelled */ } } else copy(link, 'Link'); };
  const enc = encodeURIComponent;
  return (
    <div className="space-y-6">
      <PageHeader title="My referral link" subtitle="Share your link. Registration is free for the people you invite. Rewards only come from delivered orders." />
      <div className="grid gap-5 md:grid-cols-[1fr_auto]">
        <div className="space-y-4">
          <div className="rounded-[2rem] bg-forest p-7 text-cream"><p className="text-sm text-cream/70">Your referral code</p><p className="mt-1 font-mono text-5xl font-bold tracking-widest text-gold">{m.customer.referralCode}</p>
            <div className="mt-5 flex flex-wrap gap-2"><button className="btn-gold" onClick={() => copy(m.customer.referralCode, 'Code')}><Copy size={16} />Copy code</button><button className="btn-ghost text-cream" onClick={() => copy(link, 'Link')}><Copy size={16} />Copy link</button></div></div>
          <Card title="Your personal link"><p className="break-all rounded-xl bg-cream p-3 text-sm">{link}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <a className="btn-forest !px-4 !py-2 text-sm" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${enc(text)}`}><MessageCircle size={16} />WhatsApp</a>
              <a className="btn-ghost !border-forest/25 !px-4 !py-2 text-sm text-forest" target="_blank" rel="noopener noreferrer" href={`https://t.me/share/url?url=${enc(link)}&text=${enc(text)}`}>Telegram</a>
              <a className="btn-ghost !border-forest/25 !px-4 !py-2 text-sm text-forest" target="_blank" rel="noopener noreferrer" href={`https://www.facebook.com/sharer/sharer.php?u=${enc(link)}`}>Facebook</a>
              <a className="btn-ghost !border-forest/25 !px-4 !py-2 text-sm text-forest" target="_blank" rel="noopener noreferrer" href={`https://twitter.com/intent/tweet?text=${enc(text)}`}>X</a>
              <a className="btn-ghost !border-forest/25 !px-4 !py-2 text-sm text-forest" href={`mailto:?subject=${enc('AETERNA GROVE cold-pressed oils')}&body=${enc(text)}`}><Mail size={16} />Email</a>
              <button className="btn-ghost !border-forest/25 !px-4 !py-2 text-sm text-forest" onClick={nativeShare}><Share2 size={16} />More…</button></div></Card>
        </div>
        <Card title="QR code"><QrCode value={link} size={170} filename={`referral-${m.customer.referralCode}`} /></Card>
      </div>
      <Card title="Who referred me">{m.referrer ? <p className="text-sm">You were referred by <strong>{m.referrer.name}</strong> (code {m.referrer.referralCode}). This cannot be changed from your profile.</p> : <p className="text-sm text-charcoal/70">You joined without a referrer.</p>}</Card>
      <Card title={`People I referred directly (${m.directs.length})`}>
        {m.directs.length === 0 ? <Empty title="No direct referrals yet" hint="Share your link to invite someone." /> : <div className="overflow-x-auto"><table className="tbl"><thead><tr><th>Name</th><th>City</th><th>Joined</th><th>Status</th></tr></thead><tbody>{m.directs.map((d) => <tr key={d.id}><td className="font-semibold">{d.name}</td><td>{d.city}</td><td>{fmtDate(d.registeredAt)}</td><td><Badge tone={statusTone(referralStatus(m.db, d.id))}>{referralStatus(m.db, d.id) === 'BUYER' ? 'Has delivered order' : 'Registered'}</Badge></td></tr>)}</tbody></table></div>}
      </Card>
    </div>
  );
}
