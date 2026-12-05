import { useMe } from '@/hooks/useMe';
import { PageHeader } from '@/components/ui';
import ReferralNetwork from '@/components/ReferralNetwork';

export default function Network() {
  const { customer } = useMe();
  return (<div><PageHeader title="Referral network" subtitle="Everyone below you in your referral chain, up to 32 generations. Open branches to explore." /><ReferralNetwork rootId={customer.id} /></div>);
}
