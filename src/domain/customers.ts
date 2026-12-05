import type { Address, Customer, DB, Result } from './types';
import { clone, demoHash, fail, nextId, nowISO, notify, ok } from './util';

export function generateReferralCode(db: DB): string {
  let code = '';
  do { code = `AGRO${Math.floor(100000 + Math.random() * 900000)}`; } while (db.customers.some((c) => c.referralCode === code));
  return code;
}

export interface RegisterInput { name: string; email: string; phone: string; city: string; password: string; referralCode?: string; }

export function validateRegistration(db: DB, i: RegisterInput): Record<string, string> {
  const e: Record<string, string> = {};
  if (i.name.trim().length < 2) e.name = 'Enter your full name.';
  if (!/^\S+@\S+\.\S+$/.test(i.email)) e.email = 'Enter a valid email address.';
  else if (db.customers.some((c) => c.email.toLowerCase() === i.email.trim().toLowerCase())) e.email = 'That email is already registered. Sign in instead.';
  if (!/^[6-9]\d{9}$/.test(i.phone)) e.phone = 'Enter a 10-digit Indian mobile number.';
  else if (db.customers.some((c) => c.phone === i.phone)) e.phone = 'That mobile number is already registered.';
  if (i.password.length < 6) e.password = 'Use at least 6 characters.';
  const code = i.referralCode?.trim().toUpperCase();
  if (code && !db.customers.some((c) => c.referralCode === code)) e.referralCode = 'This referral code was not found. Check it with the person who shared it.';
  return e;
}

export function registerCustomer(db: DB, i: RegisterInput, at: string = nowISO()): Result<Customer> {
  const errs = validateRegistration(db, i);
  if (Object.keys(errs).length) return fail(Object.values(errs)[0]);
  const next = clone(db);
  const code = i.referralCode?.trim().toUpperCase();
  const referrer = code ? next.customers.find((c) => c.referralCode === code) : undefined;
  const id = nextId(next, 'customer', 'c', 3);
  const c: Customer = {
    id, name: i.name.trim(), email: i.email.trim(), phone: i.phone, referralCode: generateReferralCode(next), referrerId: referrer?.id ?? null,
    registeredAt: at, status: 'ACTIVE', city: i.city.trim() || 'Not given', isDemo: true, addresses: [], prefs: { orderEmails: true, rewardAlerts: true, whatsapp: false },
  };
  next.customers.push(c);
  next.credentials[`customer:${id}`] = demoHash(i.password);
  notify(next, id, 'Welcome to AETERNA GROVE', 'Your account is ready. Registration is free and earns nothing by itself; rewards come from delivered purchases in your network.', at);
  if (referrer) notify(next, referrer.id, 'New referral', `${c.name} registered with your code.`, at);
  return ok(next, c);
}

export function saveAddress(db: DB, customerId: string, a: Address): Result<Address> {
  if (a.name.trim().length < 2 || a.line1.trim().length < 5 || a.city.trim().length < 2) return fail('Fill in the name, address and city.');
  if (!/^\d{6}$/.test(a.pincode)) return fail('Enter a 6-digit pincode.');
  if (!/^[6-9]\d{9}$/.test(a.phone)) return fail('Enter a 10-digit mobile number.');
  const next = clone(db);
  const c = next.customers.find((x) => x.id === customerId);
  if (!c) return fail('Customer not found.');
  const addr = { ...a, id: a.id || nextId(next, 'address', 'A-', 4), isDefault: a.isDefault || c.addresses.length === 0 };
  if (addr.isDefault) c.addresses.forEach((x) => (x.isDefault = false));
  c.addresses = c.addresses.some((x) => x.id === addr.id) ? c.addresses.map((x) => (x.id === addr.id ? addr : x)) : [...c.addresses, addr];
  return ok(next, addr);
}

export function deleteAddress(db: DB, customerId: string, addressId: string): Result {
  const next = clone(db);
  const c = next.customers.find((x) => x.id === customerId);
  if (!c) return fail('Customer not found.');
  c.addresses = c.addresses.filter((x) => x.id !== addressId);
  if (c.addresses.length && !c.addresses.some((x) => x.isDefault)) c.addresses[0].isDefault = true;
  return ok(next, undefined);
}

// The referrer is deliberately not editable here: the original referral relationship is permanent.
export function updateProfile(db: DB, customerId: string, patch: { name?: string; phone?: string; city?: string; prefs?: Customer['prefs'] }): Result {
  const next = clone(db);
  const c = next.customers.find((x) => x.id === customerId);
  if (!c) return fail('Customer not found.');
  if (patch.name !== undefined) { if (patch.name.trim().length < 2) return fail('Enter your name.'); c.name = patch.name.trim(); }
  if (patch.phone !== undefined) {
    if (!/^[6-9]\d{9}$/.test(patch.phone)) return fail('Enter a 10-digit Indian mobile number.');
    if (next.customers.some((x) => x.id !== c.id && x.phone === patch.phone)) return fail('That mobile number is already registered.');
    c.phone = patch.phone;
  }
  if (patch.city !== undefined) c.city = patch.city.trim();
  if (patch.prefs) c.prefs = patch.prefs;
  return ok(next, undefined);
}
