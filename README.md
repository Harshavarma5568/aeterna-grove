# AETERNA GROVE

**Premium 3D cold-pressed oil e-commerce and 32-generation customer referral platform. Frontend demonstration.**

*From our manufacturing plant to your home.*

> **This is a demonstration.** There is no backend. Payments, OTP, withdrawals, couriers and manufacturing records are all
> simulated, and **no real money moves**. Everything is stored in your browser (LocalStorage).
> The 32-generation referral reward model **requires independent legal and tax review** before any commercial launch in India.
> Rewards come only from delivered product orders and are not guaranteed income. Registration earns nothing.

## Run it

Requires Node 18 or newer.

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # type-check + production build
npm run preview      # serve the production build
npm test             # business-logic tests (Vitest)
npm run typecheck
```

No environment variables are needed.

## Demo accounts

Password for every demo account: **`Demo@123`**. Simulated OTP: **`123456`** (shown on screen; no SMS is sent).

| Role | Email | What to look at |
|------|-------|-----------------|
| Customer, root of the network | `customer@aeterna.demo` | 6 direct referrals, large network, wallet with history, 3 withdrawals |
| Customer | `member@aeterna.demo` | A member inside the network |
| Customer, 32 generations below the root | `deep@aeterna.demo` | End of the full 32-generation chain |
| Super Admin | `admin@aeterna.demo` | Everything |
| Factory | `factory@aeterna.demo` | Orders (view and update), batches and inventory (read-only) |
| Finance | `finance@aeterna.demo` | Rewards, withdrawals, reports |
| Support | `support@aeterna.demo` | Customers and orders (view) |

A new customer who registers with referral code `AGRO100001` joins the root customer's network.

## Business model (confirmed)

This is **not** a binary MLM. There is no left/right placement, spillover, matching volume or pair commission.

- Free registration, unlimited direct referrals, one permanent referrer per customer.
- A reward is created **only when an order reaches DELIVERED**, for each real ancestor up to 32 generations.
- Generation 1: 100 points, generation 2: 50, generation 3: 25, generations 4 to 32: 10 each. 1 point = ₹1. Maximum 465 points.
- One reward per `orderId + beneficiaryId`, ever (duplicate protection).
- Returns are reviewed one by one by an admin who can approve or reject, then **retain**, **reverse all** or **partly adjust** the related rewards. A return request alone never reverses anything.
- Redemption: customers choose how many points to use at checkout. Withdrawal: minimum ₹500, 1 point = ₹1, points are reserved on request and restored if rejected.

### Demo defaults that still need client confirmation

These are visible, editable settings marked **CONFIRM**. They are not final policies.

| Setting | Demo default | Where |
|---------|-------------|-------|
| Minimum order value that earns rewards | ₹0 (all delivered orders) | Admin → Rewards |
| Reward hold period | 3 days before points are spendable | Admin → Rewards |
| Lock rewards while a return is reviewed | On (locked, not reversed) | Admin → Rewards |
| Maximum share of an order payable with points | 50% | Admin → Settings |
| Maximum withdrawal per request | ₹5,000 | Admin → Settings |
| Automatic withdrawal approval | Off (limit ₹1,000 when on) | Admin → Settings |
| Attribution corrections after registration | Not supported in the UI | n/a |

Manufacturing details, batch records, QC documents, testimonials and product specifications are **demo data**, clearly labelled. No certifications, awards or laboratory results are claimed.

## What is included

- **Landing page**: lazy-loaded 3D bottle, floating seeds and leaves, scroll-driven seed-to-bottle story, manufacturing, traceability and referral sections, labelled demo testimonials. Reduced-motion and no-WebGL fallbacks.
- **Shop**: 10 cold-pressed oils with sizes, MRP, discount, stock, specifications, batch info; filtering, search, sorting; cart with size change, delivery charge and points redemption.
- **Accounts**: registration with referral code (prefilled from `?ref=`), simulated OTP, referral link, QR download, WhatsApp and social sharing.
- **Customer area**: overview, orders with timeline and courier details, return requests, referral network (3D graph and searchable list), rewards, wallet with filters, redemption, withdrawals, batch history, addresses, notifications, settings.
- **Referral network viewer**: up to 32 generations, progressive expansion, zoom and pan, node details, generation filter, search, reward per generation.
- **Traceability**: public page per batch, unique QR code, manufacturing journey, "DEMO DATA, NOT A VERIFIED PRODUCTION RECORD" banner.
- **Admin**: dashboard, products, manufacturing batches with QR, inventory with history, orders and returns, customers, referral inspector, reward configuration, withdrawals with audit trail, settings, role permissions, reset demo data.
- **Roles**: Super Admin, Factory, Finance, Support. Route guards, hidden controls, and checks in the action layer.

## Project structure

```
src/
  domain/      pure TypeScript business logic (referral, wallet, orders, pricing, catalog, rbac, seed). No UI imports.
  store/       Zustand stores: database (LocalStorage, validated), session, cart, toasts, permission-checked actions
  components/  shared UI, referral network viewer, QR code, timeline, tables
  scenes/      React Three Fiber scenes (hero bottle, product viewer, referral graph)
  pages/       public pages, account/*, admin/*
  layouts/     public, account and admin shells
  tests/       Vitest tests for the business rules
```

All reward, wallet, order and withdrawal rules live in `src/domain` and are called from one place, so screens never recalculate them.
Wallet balances are always derived from the transaction ledger.

## Tests

`npm test` runs 50 tests covering the 10 required referral scenarios (1, 2, 3 and 6-chains, full 32-generation total of 465,
partial chains, duplicate protection, undelivered orders, single credit on delivery, return approve with reversal, return reject),
withdrawals (₹499, ₹500, maximum, balance, rejection restore, completion, duplicate processing, masked account),
partial redemption, order transitions, batch links, and reconciliation of the seed data.

## Known limitations

- Frontend only: LocalStorage is per browser, clearing site data resets the demo, and permissions are not real security.
- OTP, payment, courier tracking, bank transfers and WhatsApp messaging are simulated.
- Uploaded images are stored as data URLs in LocalStorage, so they are limited to a few hundred KB each.
- The reward hold, return lock, redemption share and withdrawal limits are placeholders until the client decides.
- A reversal can leave a customer's available balance below zero if they already spent the points. The ledger shows this clearly. A real system needs a recovery policy.
- No tax (TDS/GST) logic is included for rewards or withdrawals.

## Needs a real backend before launch

Authentication and real OTP, server-side permission checks, a database with transactions and audit logs, payment gateway,
payout/bank integration with KYC, courier APIs, image storage, tax handling, rate limiting, and legal review of the referral model.
