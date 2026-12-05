import { useNavigate } from 'react-router-dom';
import { useMe } from '@/hooks/useMe';
import { api } from '@/store/api';
import { useSession } from '@/store/session';
import { useToast } from '@/store/toast';
import { Card, PageHeader } from '@/components/ui';

export default function Settings() {
  const { customer } = useMe(); const push = useToast((s) => s.push); const logout = useSession((s) => s.logout); const nav = useNavigate();
  const toggle = (k: keyof typeof customer.prefs, label: string) => (
    <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-cream p-4 text-sm"><span>{label}</span><input type="checkbox" className="h-5 w-5 accent-[#13864B]" checked={customer.prefs[k]} onChange={(e) => { api.updateProfile({ prefs: { ...customer.prefs, [k]: e.target.checked } }); push('success', 'Preference saved'); }} /></label>
  );
  return (
    <div className="space-y-6">
      <PageHeader title="Settings" />
      <Card title="Notification preferences"><div className="space-y-3">{toggle('orderEmails', 'Email me about my orders')}{toggle('rewardAlerts', 'Alert me when I earn rewards')}{toggle('whatsapp', 'Send updates on WhatsApp (not connected in this demo)')}</div></Card>
      <Card title="Session"><p className="mb-3 text-sm text-charcoal/70">Signing out keeps your demo data on this device.</p><button className="btn-forest" onClick={() => { logout(); nav('/'); }}>Sign out</button></Card>
    </div>
  );
}
