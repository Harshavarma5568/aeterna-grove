import { Bell, Gift, GitBranch, Home, MapPin, Package, QrCode, Settings, Share2, Ticket, User, Wallet, Banknote } from 'lucide-react';
import PanelLayout, { type PanelLink } from './PanelLayout';
import { useCustomer } from '@/hooks/useAuth';
import { useDB } from '@/store/db';

export default function AccountLayout() {
  const c = useCustomer();
  const unread = useDB((s) => s.db.notifications.filter((n) => n.customerId === c?.id && !n.read).length);
  const links: PanelLink[] = [
    { to: '/account', label: 'Overview', icon: Home, end: true }, { to: '/account/orders', label: 'My orders', icon: Package },
    { to: '/account/referrals', label: 'Referral link', icon: Share2 }, { to: '/account/network', label: 'Referral network', icon: GitBranch },
    { to: '/account/rewards', label: 'My rewards', icon: Gift }, { to: '/account/wallet', label: 'Reward wallet', icon: Wallet },
    { to: '/account/redeem', label: 'Redeem points', icon: Ticket }, { to: '/account/withdrawals', label: 'Withdrawals', icon: Banknote },
    { to: '/account/batches', label: 'Batch history', icon: QrCode }, { to: '/account/addresses', label: 'Saved addresses', icon: MapPin },
    { to: '/account/notifications', label: 'Notifications', icon: Bell, badge: unread }, { to: '/account/profile', label: 'Profile', icon: User },
    { to: '/account/settings', label: 'Settings', icon: Settings },
  ];
  return <PanelLayout links={links} title="My account" who={c?.name ?? ''} />;
}
