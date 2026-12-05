import type { Batch, DB, Product, Result, StockEntry } from './types';
import { PRODUCTION_STAGES } from './config';
import { clone, fail, nextId, nowISO, ok } from './util';

export function upsertProduct(db: DB, p: Product): Result<Product> {
  if (p.name.trim().length < 3) return fail('Enter a product name.');
  if (p.discountPct < 0 || p.discountPct > 90) return fail('Discount must be between 0% and 90%.');
  if (!p.sizes.length) return fail('Add at least one bottle size.');
  for (const s of p.sizes) {
    if (!s.label.trim()) return fail('Every size needs a label.');
    if (!(s.mrp > 0)) return fail('Every size needs an MRP above zero.');
    if (!Number.isInteger(s.stock) || s.stock < 0) return fail('Stock must be a whole number, zero or more.');
  }
  const next = clone(db);
  const id = p.id || nextId(next, 'product', 'P-', 3);
  const clean = { ...p, id, name: p.name.trim(), sizes: p.sizes.map((s, i) => ({ ...s, id: s.id || `${id}-s${i + 1}` })) };
  next.products = next.products.some((x) => x.id === id) ? next.products.map((x) => (x.id === id ? clean : x)) : [clean, ...next.products];
  return ok(next, clean);
}

export function deleteOrDeactivateProduct(db: DB, id: string): Result<'deleted' | 'deactivated'> {
  const next = clone(db);
  const p = next.products.find((x) => x.id === id);
  if (!p) return fail('Product not found.');
  if (next.orders.some((o) => o.items.some((i) => i.productId === id)) || next.batches.some((b) => b.productId === id)) {
    p.active = false;
    return ok(next, 'deactivated'); // kept for order and batch history
  }
  next.products = next.products.filter((x) => x.id !== id);
  return ok(next, 'deleted');
}

export function adjustStock(db: DB, a: { productId: string; sizeId: string; delta: number; reason: string; batchId?: string; by: string }, at: string = nowISO()): Result<StockEntry> {
  const next = clone(db);
  const s = next.products.find((p) => p.id === a.productId)?.sizes.find((x) => x.id === a.sizeId);
  if (!s) return fail('Product size not found.');
  if (!Number.isInteger(a.delta) || a.delta === 0) return fail('Enter a non-zero whole number.');
  if (a.reason.trim().length < 3) return fail('Record a reason for the adjustment.');
  if (s.stock + a.delta < 0) return fail(`Stock cannot go below zero (currently ${s.stock}).`);
  s.stock += a.delta;
  const e: StockEntry = { id: nextId(next, 'stock', 'SL-', 5), productId: a.productId, sizeId: a.sizeId, delta: a.delta, reason: a.reason.trim(), type: a.batchId && a.delta > 0 ? 'PRODUCTION' : 'ADJUSTMENT', batchId: a.batchId, by: a.by, at };
  next.stockLog.unshift(e);
  return ok(next, e);
}

export const newBatchDraft = (db: DB, productId: string): Batch => {
  const today = new Date().toISOString().slice(0, 10);
  return {
    id: '', batchNo: '', productId, rawMaterial: '', sourcing: '', productionDate: today, facility: 'AETERNA GROVE plant (demo)', coldPressDate: today,
    qcStatus: 'PENDING', qcDocuments: [], packagingDate: today, bestBefore: '', qtyProduced: 0, qtyAvailable: 0, images: [], isDemo: true,
    stages: PRODUCTION_STAGES.map((s) => ({ key: s.key, title: s.title, status: 'PENDING' })),
  };
};

export function upsertBatch(db: DB, b: Batch): Result<Batch> {
  if (!db.products.some((p) => p.id === b.productId)) return fail('Choose a product for this batch.');
  if (!b.rawMaterial.trim()) return fail('Describe the raw material.');
  if (!(b.qtyProduced >= 0) || !(b.qtyAvailable >= 0) || b.qtyAvailable > b.qtyProduced) return fail('Quantity available cannot exceed quantity produced.');
  const next = clone(db);
  const id = b.id || nextId(next, 'batch', 'B-', 3);
  const prod = next.products.find((p) => p.id === b.productId)!;
  const batchNo = b.batchNo.trim() || `AG-${prod.category.slice(0, 2).toUpperCase()}-${b.productionDate.replace(/-/g, '').slice(2)}-${String((next.counters.batch ?? 0)).padStart(2, '0')}`;
  if (next.batches.some((x) => x.batchNo === batchNo && x.id !== id)) return fail(`Batch number ${batchNo} already exists.`);
  const clean = { ...b, id, batchNo };
  next.batches = next.batches.some((x) => x.id === id) ? next.batches.map((x) => (x.id === id ? clean : x)) : [clean, ...next.batches];
  return ok(next, clean);
}

export const findBatch = (db: DB, idOrNo: string) => db.batches.find((b) => b.id === idOrNo || b.batchNo === idOrNo);
