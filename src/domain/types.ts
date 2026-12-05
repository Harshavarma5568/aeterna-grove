export type Role = 'SUPER_ADMIN' | 'FACTORY' | 'FINANCE' | 'SUPPORT';

export type Permission =
  | 'dashboard.view' | 'products.manage' | 'batches.view' | 'batches.manage' | 'inventory.view' | 'inventory.manage'
  | 'orders.view' | 'orders.update' | 'returns.decide' | 'customers.view' | 'referrals.view'
  | 'rewards.view' | 'rewards.configure' | 'withdrawals.view' | 'withdrawals.review' | 'reports.view'
  | 'settings.manage' | 'roles.manage';

export const ORDER_STATUSES = [
  'ORDER_PLACED', 'ORDER_CONFIRMED', 'PREPARING', 'QUALITY_CHECK', 'PACKAGED', 'DISPATCHED', 'IN_TRANSIT',
  'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'RETURN_REQUESTED', 'RETURNED',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type TxnType = 'REFERRAL_REWARD' | 'REDEMPTION' | 'REDEMPTION_REFUND' | 'WITHDRAWAL' | 'ADJUSTMENT';
export type TxnStatus = 'PENDING' | 'AVAILABLE' | 'LOCKED' | 'WITHDRAWAL_REQUESTED' | 'WITHDRAWN' | 'REVERSED';

export interface Address { id: string; label: string; name: string; phone: string; line1: string; city: string; state: string; pincode: string; isDefault: boolean; }

export interface Customer {
  id: string; name: string; email: string; phone: string; referralCode: string;
  referrerId: string | null; registeredAt: string; status: 'ACTIVE' | 'SUSPENDED'; city: string; isDemo: boolean;
  addresses: Address[]; prefs: { orderEmails: boolean; rewardAlerts: boolean; whatsapp: boolean };
}
export interface Staff { id: string; name: string; email: string; role: Role; }

export interface ProductSize { id: string; label: string; ml: number; mrp: number; stock: number; }
export interface Product {
  id: string; name: string; category: string; description: string; image?: string; rating: number; ratingCount: number;
  discountPct: number; active: boolean; sizes: ProductSize[]; specs: { label: string; value: string }[];
  manufacturingNote: string; isDemo: boolean;
}

export type StageStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
export interface BatchStage { key: string; title: string; status: StageStatus; at?: string; note?: string; }
export interface Batch {
  id: string; batchNo: string; productId: string; rawMaterial: string; sourcing: string; productionDate: string;
  facility: string; coldPressDate: string; qcStatus: 'PENDING' | 'PASSED' | 'FAILED'; qcDocuments: string[];
  packagingDate: string; bestBefore: string; qtyProduced: number; qtyAvailable: number;
  stages: BatchStage[]; images: string[]; dispatchInfo?: string; isDemo: boolean;
}

export interface OrderItem { productId: string; name: string; sizeId: string; sizeLabel: string; qty: number; mrp: number; unitPrice: number; }
export interface TimelineEntry { at: string; status: OrderStatus; note?: string; by?: string; }
export interface DeliveryInfo {
  method: 'UNASSIGNED' | 'OWN_TEAM' | 'COURIER'; courier?: string; trackingNumber?: string; trackingUrl?: string;
  dispatchDate?: string; expectedDelivery?: string;
}
export interface Order {
  id: string; number: string; customerId: string; items: OrderItem[]; address: Address;
  subtotal: number; mrpTotal: number; discount: number; deliveryCharge: number; redeemedPoints: number; redeemedAmount: number; payable: number;
  paymentMethod: string; paymentStatus: 'DEMO_PAID' | 'DEMO_COD_PENDING'; status: OrderStatus; delivery: DeliveryInfo;
  batchIds: string[]; timeline: TimelineEntry[]; createdAt: string; deliveredAt?: string; returnId?: string;
}

export type RewardAction = 'REVERSE_ALL' | 'RETAIN' | 'PARTIAL';
export interface ReturnRequest {
  id: string; orderId: string; customerId: string; reason: string; requestedAt: string; status: 'REQUESTED' | 'APPROVED' | 'REJECTED';
  decision?: { at: string; by: string; reason: string; rewardAction?: RewardAction; partialPct?: number };
}

export interface WalletTxn {
  id: string; customerId: string; type: TxnType; orderId?: string; sourceCustomerId?: string; generation?: number;
  points: number; inr: number; status: TxnStatus; createdAt: string; availableAt?: string; refTxnId?: string;
  lockedFrom?: 'PENDING' | 'AVAILABLE'; description: string; key?: string;
}

export interface AuditEntry { at: string; by: string; action: string; note?: string; }
export type WithdrawalStatus = 'PENDING_REVIEW' | 'APPROVED' | 'PROCESSING' | 'COMPLETED' | 'REJECTED';
export interface Withdrawal {
  id: string; customerId: string; amount: number; points: number; bank: { holder: string; accountMasked: string; ifsc: string; bankName: string };
  status: WithdrawalStatus; requestedAt: string; autoApproved: boolean; txnId: string; history: AuditEntry[];
}

export interface StockEntry { id: string; productId: string; sizeId: string; delta: number; reason: string; type: 'ORDER' | 'CANCEL' | 'ADJUSTMENT' | 'PRODUCTION'; batchId?: string; by: string; at: string; }
export interface Notification { id: string; customerId: string; title: string; body: string; at: string; read: boolean; }

export interface Settings {
  business: { name: string; tagline: string; email: string; phone: string; address: string };
  rewards: {
    depth: number; conversionRate: number; generationRewards: number[]; trigger: 'DELIVERED'; scope: 'EVERY_ELIGIBLE_DELIVERED_ORDER';
    duplicateProtection: boolean; minOrderValue: number; holdDays: number; lockOnReturnRequest: boolean;
  };
  withdrawal: { minAmount: number; maxAmount: number; autoApprove: boolean; autoApproveBelow: number };
  redemption: { maxPercentOfOrder: number };
  delivery: { charge: number; freeAbove: number };
  inventory: { lowStockThreshold: number };
  rolePermissions: Record<Role, Permission[]>;
}

export interface DB {
  version: number; seededAt: string;
  customers: Customer[]; staff: Staff[]; credentials: Record<string, string>;
  products: Product[]; batches: Batch[]; orders: Order[]; returns: ReturnRequest[];
  txns: WalletTxn[]; withdrawals: Withdrawal[]; stockLog: StockEntry[]; notifications: Notification[]; auditLog: AuditEntry[];
  settings: Settings; counters: Record<string, number>;
}

export type Result<T = undefined> = { ok: true; db: DB; value: T } | { ok: false; error: string };
