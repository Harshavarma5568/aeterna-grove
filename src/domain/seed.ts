import type { Address, Batch, Customer, DB, Order, OrderStatus, Product } from './types';
import { DB_VERSION, DEFAULT_SETTINGS, PRODUCTION_STAGES } from './config';
import { clone, demoHash } from './util';
import { associateBatches, decideReturn, nextNormalStatus, placeOrder, requestReturn, updateDelivery, updateOrderStatus } from './orders';
import { advanceWithdrawal, requestWithdrawal, reviewWithdrawal } from './wallet';
import { releaseMaturedRewards } from './wallet';

export const DEMO_PASSWORD = 'Demo@123';
const DAY = 86400000;
const FIRST = ['Lakshmi', 'Ravi', 'Sravani', 'Kiran', 'Anitha', 'Venkat', 'Madhavi', 'Suresh', 'Padmaja', 'Harish'];
const LAST = ['Narayana', 'Teja', 'Reddy', 'Kumar', 'Rao', 'Devi'];
const CITIES = ['Vijayawada', 'Guntur', 'Visakhapatnam', 'Tirupati', 'Hyderabad', 'Nellore', 'Rajahmundry', 'Kakinada'];
// Referrers for customers c034..c060 (index = customer number). c001 ends up with six direct referrals.
const EXTRA_REFERRERS = [1, 1, 1, 1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 8, 10, 10, 10, 12, 15, 18, 20, 20, 25, 28, 30, 31, 32];
const pad = (n: number, w = 3) => String(n).padStart(w, '0');

const OILS: { name: string; cat: string; sizes: [string, number, number][]; disc: number; seed: string; spec: [string, string][] }[] = [
  { name: 'Cold-Pressed Groundnut Oil', cat: 'groundnut', sizes: [['500 ml', 500, 260], ['1 L', 1000, 480], ['5 L', 5000, 2300]], disc: 10, seed: 'Groundnut kernels', spec: [['Extraction', 'Cold pressed'], ['Best for', 'Frying and everyday cooking']] },
  { name: 'Cold-Pressed Sesame Oil', cat: 'sesame', sizes: [['500 ml', 500, 330], ['1 L', 1000, 620], ['5 L', 5000, 2950]], disc: 12, seed: 'Sesame seeds', spec: [['Extraction', 'Cold pressed'], ['Best for', 'Tempering, pickles, oil pulling']] },
  { name: 'Cold-Pressed Coconut Oil', cat: 'coconut', sizes: [['500 ml', 500, 300], ['1 L', 1000, 560], ['5 L', 5000, 2700]], disc: 10, seed: 'Dried coconut (copra)', spec: [['Extraction', 'Cold pressed'], ['Best for', 'Cooking, hair and skin']] },
  { name: 'Cold-Pressed Sunflower Oil', cat: 'sunflower', sizes: [['500 ml', 500, 240], ['1 L', 1000, 450], ['5 L', 5000, 2150]], disc: 8, seed: 'Sunflower seeds', spec: [['Extraction', 'Cold pressed'], ['Best for', 'Light cooking and salads']] },
  { name: 'Cold-Pressed Rice Bran Oil', cat: 'rice-bran', sizes: [['500 ml', 500, 230], ['1 L', 1000, 430], ['5 L', 5000, 2050]], disc: 10, seed: 'Rice bran', spec: [['Extraction', 'Cold pressed'], ['Best for', 'Deep frying']] },
  { name: 'Cold-Pressed Mustard Oil', cat: 'mustard', sizes: [['500 ml', 500, 260], ['1 L', 1000, 480], ['5 L', 5000, 2300]], disc: 10, seed: 'Mustard seeds', spec: [['Extraction', 'Cold pressed'], ['Best for', 'Pickles and regional curries']] },
  { name: 'Cold-Pressed Safflower Oil', cat: 'safflower', sizes: [['500 ml', 500, 350], ['1 L', 1000, 660]], disc: 12, seed: 'Safflower seeds', spec: [['Extraction', 'Cold pressed'], ['Best for', 'Light sautéing']] },
  { name: 'Cold-Pressed Castor Oil', cat: 'castor', sizes: [['250 ml', 250, 190], ['500 ml', 500, 350], ['1 L', 1000, 640]], disc: 8, seed: 'Castor seeds', spec: [['Extraction', 'Cold pressed'], ['Use', 'External use as directed']] },
  { name: 'Cold-Pressed Almond Oil', cat: 'almond', sizes: [['250 ml', 250, 590], ['500 ml', 500, 1100]], disc: 10, seed: 'Almonds', spec: [['Extraction', 'Cold pressed'], ['Use', 'Culinary and personal care']] },
  { name: 'Cold-Pressed Flaxseed Oil', cat: 'flaxseed', sizes: [['250 ml', 250, 320], ['500 ml', 500, 600], ['1 L', 1000, 1150]], disc: 10, seed: 'Flaxseeds', spec: [['Extraction', 'Cold pressed'], ['Storage', 'Keep refrigerated after opening']] },
];

function address(i: number, name: string, city: string): Address {
  return { id: `A-${pad(i, 4)}`, label: 'Home', name, phone: `90000${pad(i, 5)}`, line1: `${10 + i}, Demo Street, Demo Nagar`, city, state: 'Andhra Pradesh', pincode: `5200${pad(i % 100, 2)}`, isDefault: true };
}

export function createSeedDB(nowDate: Date = new Date()): DB {
  const now = nowDate.getTime();
  const iso = (agoDays: number) => new Date(now - agoDays * DAY).toISOString();

  // ---------- customers: one 33-person chain (c001 is 32 generations above c033), plus extra branches ----------
  const customers: Customer[] = [];
  for (let n = 1; n <= 60; n++) {
    const name = n === 1 ? 'Lakshmi Narayana' : `${FIRST[n % FIRST.length]} ${LAST[(n * 7) % LAST.length]}`;
    const city = CITIES[n % CITIES.length];
    const referrerNo = n === 1 ? null : n <= 33 ? n - 1 : EXTRA_REFERRERS[n - 34];
    customers.push({
      id: `c${pad(n)}`, name, city, isDemo: true, status: 'ACTIVE', referralCode: `AGRO${100000 + n}`, referrerId: referrerNo ? `c${pad(referrerNo)}` : null,
      email: n === 1 ? 'customer@aeterna.demo' : n === 2 ? 'member@aeterna.demo' : n === 33 ? 'deep@aeterna.demo' : `demo.customer${pad(n)}@aeterna.demo`,
      phone: `9${pad(n, 9)}`, registeredAt: n <= 33 ? iso(120 - n) : iso(85 - (n - 34)),
      addresses: [address(n, name, city)], prefs: { orderEmails: true, rewardAlerts: true, whatsapp: false },
    });
  }

  // ---------- products and batches ----------
  const products: Product[] = OILS.map((o, i) => ({
    id: `P-${pad(i + 1)}`, name: o.name, category: o.cat, rating: 4.2 + ((i * 3) % 7) / 10, ratingCount: 18 + i * 7, discountPct: o.disc, active: true, isDemo: true,
    description: `${o.name} pressed slowly from ${o.seed.toLowerCase()} without chemical solvents. Demo product description for client review.`,
    sizes: o.sizes.map(([label, ml, mrp], k) => ({ id: `P-${pad(i + 1)}-s${k + 1}`, label, ml, mrp, stock: k === 2 ? 25 : 80 })),
    specs: [...o.spec.map(([label, value]) => ({ label, value })), { label: 'Raw material', value: o.seed }, { label: 'Additives', value: 'None declared (demo specification)' }],
    manufacturingNote: `Pressed at the AETERNA GROVE plant. Each bottle carries a batch number and QR code that opens its traceability page. Demo text: replace with verified factory details.`,
  }));

  const stagesFor = (doneUpTo: number, at: string) => PRODUCTION_STAGES.map((s, k) => ({ key: s.key, title: s.title, status: (k < doneUpTo ? 'COMPLETED' : k === doneUpTo ? 'IN_PROGRESS' : 'PENDING') as 'COMPLETED' | 'IN_PROGRESS' | 'PENDING', at: k <= doneUpTo ? new Date(new Date(at).getTime() + k * 5 * 3600000).toISOString() : undefined }));
  const batches: Batch[] = [];
  const addBatch = (pi: number, ago: number, qc: Batch['qcStatus'], progress: number) => {
    const p = products[pi]; const d = iso(ago);
    const n = batches.length + 1;
    batches.push({
      id: `B-${pad(n)}`, batchNo: `AG-${p.category.slice(0, 2).toUpperCase()}-${d.slice(2, 10).replace(/-/g, '')}-${pad(n, 2)}`, productId: p.id,
      rawMaterial: OILS[pi].seed, sourcing: 'Demo sourcing record: growers in Andhra Pradesh (not a verified record)', productionDate: d.slice(0, 10), facility: 'AETERNA GROVE plant (demo)',
      coldPressDate: d.slice(0, 10), qcStatus: qc, qcDocuments: qc === 'PASSED' ? [`QC-summary-${n}.pdf (demo placeholder)`] : [], packagingDate: iso(ago - 1).slice(0, 10),
      bestBefore: iso(ago - 270).slice(0, 10), qtyProduced: 400, qtyAvailable: qc === 'PENDING' ? 400 : 260 - pi * 5, stages: stagesFor(progress, d), images: [], isDemo: true,
      dispatchInfo: progress >= 9 ? 'Dispatched to customers in demo orders' : undefined,
    });
  };
  for (let i = 0; i < 10; i++) addBatch(i, 90 - i * 3, 'PASSED', 10);
  for (let i = 0; i < 4; i++) addBatch(i, 30 - i * 2, 'PASSED', 9);
  addBatch(9, 5, 'PENDING', 5);

  let db: DB = {
    version: DB_VERSION, seededAt: iso(0), customers, products, batches, orders: [], returns: [], txns: [], withdrawals: [], stockLog: [], notifications: [], auditLog: [],
    staff: [
      { id: 's1', name: 'Demo Super Admin', email: 'admin@aeterna.demo', role: 'SUPER_ADMIN' },
      { id: 's2', name: 'Demo Factory Lead', email: 'factory@aeterna.demo', role: 'FACTORY' },
      { id: 's3', name: 'Demo Finance Officer', email: 'finance@aeterna.demo', role: 'FINANCE' },
      { id: 's4', name: 'Demo Support Agent', email: 'support@aeterna.demo', role: 'SUPPORT' },
    ],
    credentials: {}, settings: clone(DEFAULT_SETTINGS), counters: { customer: 60, product: 10, batch: batches.length },
  };
  for (const c of customers) db.credentials[`customer:${c.id}`] = demoHash(DEMO_PASSWORD);
  for (const s of db.staff) db.credentials[`staff:${s.id}`] = demoHash(DEMO_PASSWORD);

  // ---------- orders, run through the real domain functions ----------
  type Target = OrderStatus | 'RETURN_PENDING' | 'RETURN_APPROVED';
  interface Plan { ci: number; items: [number, number, number][]; ago: number; target: Target; redeem?: number; courier?: boolean; pay?: string; }
  const plans: Plan[] = [];
  const add = (ci: number, items: [number, number, number][], ago: number, target: Target = 'DELIVERED', extra: Partial<Plan> = {}) => plans.push({ ci, items, ago, target, ...extra });
  [70, 62, 50, 36, 24].forEach((a, k) => add(2, [[k % 5, 1, 1]], a, 'DELIVERED', { courier: k % 2 === 0 }));
  for (let c = 34; c <= 38; c++) [68 - c % 5, 45 - c % 4, 28 - c % 3].forEach((a, k) => add(c, [[(c + k) % 10, k % 2, 1 + (k % 2)]], a, 'DELIVERED', { courier: c % 2 === 0 }));
  [66, 48, 30].forEach((a, k) => add(3, [[k, 1, 1]], a));
  [58, 33].forEach((a, k) => add(4, [[k + 3, 0, 2]], a));
  add(10, [[5, 1, 1]], 55); add(20, [[6, 0, 1], [0, 1, 1]], 52); add(33, [[1, 1, 1]], 60); add(33, [[2, 0, 2]], 40); add(30, [[7, 0, 1]], 45); add(25, [[8, 0, 1]], 47);
  add(1, [[0, 1, 2], [1, 0, 1]], 20, 'DELIVERED', { redeem: 200 });
  add(1, [[2, 1, 1]], 9, 'DELIVERED', { redeem: 150, courier: true });
  add(35, [[1, 1, 1]], 40, 'RETURN_APPROVED');
  add(36, [[0, 1, 1]], 6, 'RETURN_PENDING');
  add(40, [[0, 1, 1]], 8, 'OUT_FOR_DELIVERY'); add(41, [[1, 0, 2]], 7, 'IN_TRANSIT', { courier: true }); add(42, [[2, 1, 1]], 6, 'DISPATCHED', { courier: true });
  add(43, [[3, 1, 1]], 5, 'PACKAGED'); add(44, [[4, 0, 2]], 4, 'QUALITY_CHECK'); add(45, [[0, 0, 1]], 3, 'PREPARING', { pay: 'COD' });
  add(46, [[1, 1, 1]], 2, 'ORDER_CONFIRMED'); add(47, [[0, 1, 1]], 1, 'ORDER_PLACED'); add(48, [[3, 0, 1]], 1.5, 'CANCELLED');
  add(49, [[2, 0, 1]], 2.5, 'DELIVERED'); add(50, [[5, 0, 1]], 2, 'DELIVERED');
  plans.sort((a, b) => b.ago - a.ago);

  const must = <T,>(r: { ok: true; db: DB; value: T } | { ok: false; error: string }, what: string): { db: DB; value: T } => {
    if (!r.ok) throw new Error(`Seed failed at ${what}: ${r.error}`);
    return { db: r.db, value: r.value };
  };

  plans.forEach((p, idx) => {
    const customer = db.customers.find((c) => c.id === `c${pad(p.ci)}`)!;
    const at0 = now - p.ago * DAY;
    const lines = p.items.map(([pi, si, qty]) => ({ productId: products[pi].id, sizeId: products[pi].sizes[Math.min(si, products[pi].sizes.length - 1)].id, qty }));
    const placed = must(placeOrder(db, { customerId: customer.id, lines, address: customer.addresses[0], redeemPoints: p.redeem ?? 0, paymentMethod: p.pay ?? ['UPI', 'CARD', 'NETBANKING'][idx % 3] }, new Date(at0).toISOString()), `order ${idx}`);
    db = placed.db;
    const orderId = placed.value.id;
    const goal: OrderStatus = p.target === 'RETURN_PENDING' || p.target === 'RETURN_APPROVED' ? 'DELIVERED' : p.target;
    const stepMs = Math.min(6 * 3600000, Math.max(60000, (now - at0) / 12));
    let t = at0;
    const step = (to: OrderStatus, note?: string) => { t += stepMs; db = must(updateOrderStatus(db, orderId, to, 'seed', note, new Date(t).toISOString()), `${to} for order ${idx}`).db; };
    if (goal === 'CANCELLED') { step('CANCELLED', 'Cancelled at customer request (demo)'); return; }
    let cur = db.orders.find((o) => o.id === orderId)!;
    if (goal !== 'ORDER_PLACED') {
      while (cur.status !== goal) {
        if (cur.status === 'PACKAGED') {
          db = must(updateDelivery(db, orderId, p.courier ? { method: 'COURIER', courier: 'DemoCourier Express', trackingNumber: `DCX${pad(idx, 3)}${pad(p.ci, 3)}78`, trackingUrl: `https://example.com/track/DCX${pad(idx, 3)}${pad(p.ci, 3)}78`, expectedDelivery: iso(p.ago - 5).slice(0, 10) } : { method: 'OWN_TEAM' }, 'seed', new Date(t).toISOString()), 'delivery').db;
          const prodBatch = db.batches.filter((b) => b.productId === lines[0].productId).slice(-1)[0];
          if (prodBatch) db = must(associateBatches(db, orderId, [prodBatch.id], 'seed', new Date(t).toISOString()), 'batches').db;
        }
        const nxt = nextNormalStatus(db.orders.find((o) => o.id === orderId)!);
        if (!nxt) break;
        step(nxt);
        cur = db.orders.find((o) => o.id === orderId)!;
      }
    }
    if (p.target === 'RETURN_PENDING' || p.target === 'RETURN_APPROVED') {
      t += stepMs;
      const rq = must(requestReturn(db, orderId, customer.id, 'Bottle seal was damaged on arrival (demo)', new Date(t).toISOString()), 'return');
      db = rq.db;
      if (p.target === 'RETURN_APPROVED') db = must(decideReturn(db, rq.value.id, { approve: true, reason: 'Damage confirmed (demo)', rewardAction: 'REVERSE_ALL' }, 'Demo Super Admin', new Date(t + 3600000).toISOString()), 'decide').db;
    }
  });

  // ---------- withdrawals for the root customer (c001): completed, rejected and pending ----------
  const bank = { holder: 'Lakshmi Narayana', accountNumber: '123456789012', ifsc: 'DEMO0000001', bankName: 'Demo Bank' };
  const w1 = must(requestWithdrawal(db, 'c001', 500, bank, iso(14)), 'withdrawal 1'); db = w1.db;
  db = must(reviewWithdrawal(db, w1.value.id, 'APPROVE', 'Checked (demo)', 'Demo Finance Officer', iso(13.8)), 'approve').db;
  db = must(advanceWithdrawal(db, w1.value.id, 'PROCESSING', 'Demo Finance Officer', iso(13.6)), 'processing').db;
  db = must(advanceWithdrawal(db, w1.value.id, 'COMPLETED', 'Demo Finance Officer', iso(13.2)), 'complete').db;
  const w2 = must(requestWithdrawal(db, 'c001', 600, bank, iso(10)), 'withdrawal 2'); db = w2.db;
  db = must(reviewWithdrawal(db, w2.value.id, 'REJECT', 'Bank details need re-checking (demo)', 'Demo Finance Officer', iso(9.8)), 'reject').db;
  db = must(requestWithdrawal(db, 'c001', 500, bank, iso(1)), 'withdrawal 3').db;

  releaseMaturedRewards(db, nowDate.toISOString());
  return db;
}
