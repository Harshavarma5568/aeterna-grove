import type { Settings } from './types';
import { DEFAULT_ROLE_PERMISSIONS } from './rbac';

export const DB_VERSION = 2;
export const REWARD_MAX_DEPTH = 32;
// Per-generation reward points. 1 point = ₹1. Generation 1 = direct referrer of the buyer.
export const DEFAULT_GENERATION_REWARDS: number[] = [100, 50, 25, ...Array.from({ length: 29 }, () => 10)];

// Every value below marked CONFIRM is a demo default that needs client confirmation.
export const DEFAULT_SETTINGS: Settings = {
  business: { name: 'AETERNA GROVE', tagline: 'From our manufacturing plant to your home.', email: 'hello@aeterna.demo', phone: '+91 90000 00000', address: 'Demo address, Andhra Pradesh, India' },
  rewards: {
    depth: REWARD_MAX_DEPTH, conversionRate: 1, generationRewards: DEFAULT_GENERATION_REWARDS,
    trigger: 'DELIVERED', scope: 'EVERY_ELIGIBLE_DELIVERED_ORDER', duplicateProtection: true,
    minOrderValue: 0, // CONFIRM: whether all delivered orders qualify regardless of value
    holdDays: 3, // CONFIRM: waiting period before rewards become spendable (demo default)
    lockOnReturnRequest: true, // CONFIRM: rewards on an order are locked (not reversed) while a return is under review
  },
  withdrawal: { minAmount: 500, maxAmount: 5000, autoApprove: false, autoApproveBelow: 1000 }, // maxAmount and auto rules: CONFIRM
  redemption: { maxPercentOfOrder: 50 }, // CONFIRM: share of an order payable with points
  delivery: { charge: 60, freeAbove: 999 },
  inventory: { lowStockThreshold: 20 },
  rolePermissions: DEFAULT_ROLE_PERMISSIONS,
};

export const OIL_CATEGORIES = [
  { id: 'groundnut', name: 'Groundnut Oil', color: '#E9B949' },
  { id: 'sesame', name: 'Sesame Oil', color: '#C98B2B' },
  { id: 'coconut', name: 'Coconut Oil', color: '#EFE6B8' },
  { id: 'sunflower', name: 'Sunflower Oil', color: '#F4D03F' },
  { id: 'rice-bran', name: 'Rice Bran Oil', color: '#D9A441' },
  { id: 'mustard', name: 'Mustard Oil', color: '#C9A227' },
  { id: 'safflower', name: 'Safflower Oil', color: '#E8A93B' },
  { id: 'castor', name: 'Castor Oil', color: '#CDB77A' },
  { id: 'almond', name: 'Almond Oil', color: '#D8B77A' },
  { id: 'flaxseed', name: 'Flaxseed Oil', color: '#B88A2E' },
];
export const categoryColor = (id: string) => OIL_CATEGORIES.find((c) => c.id === id)?.color ?? '#E6B94F';
export const categoryName = (id: string) => OIL_CATEGORIES.find((c) => c.id === id)?.name ?? id;

export const PRODUCTION_STAGES: { key: string; title: string; description: string }[] = [
  { key: 'sourcing', title: 'Raw seed sourcing', description: 'Seeds are bought from selected growers and logged against a lot number at the gate.' },
  { key: 'inspection', title: 'Raw material inspection', description: 'Each lot is checked for moisture, foreign matter and damage before it is accepted.' },
  { key: 'cleaning', title: 'Cleaning and sorting', description: 'Seeds are cleaned and graded so only sound seed reaches the press.' },
  { key: 'pressing', title: 'Cold pressing', description: 'Seeds are pressed slowly at low temperature, without chemical solvents.' },
  { key: 'filtration', title: 'Oil filtration', description: 'Oil is allowed to settle, then filtered to remove sediment.' },
  { key: 'qc', title: 'Quality inspection', description: 'Samples are checked and the result is recorded against the batch number.' },
  { key: 'bottling', title: 'Bottling', description: 'Approved oil is filled into clean bottles in the batch size.' },
  { key: 'labelling', title: 'Labelling', description: 'Bottles are labelled with the batch number, dates and the traceability QR code.' },
  { key: 'packaging', title: 'Packaging', description: 'Bottles are packed into protective cartons for transport.' },
  { key: 'dispatch', title: 'Dispatch', description: 'Orders leave the plant with our own delivery team or a third-party courier.' },
];
