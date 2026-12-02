import { HttpError } from './server';

const sum = (items, flaggedOnly) => {
  const m = new Map();
  for (const it of items || []) {
    if (!it.productId) continue;
    if (flaggedOnly && !it.stockDeducted) continue;
    m.set(it.productId, (m.get(it.productId) || 0) + (Number(it.qty) || 0));
  }
  return m;
};

// Records a stock movement and returns the new balance. `tx` is a Prisma transaction client.
export async function logMovement(tx, { productId, qty, type, ref = '', note = '', date }) {
  const p = await tx.product.findUnique({ where: { id: productId }, select: { stock: true } });
  await tx.stockMovement.create({
    data: { productId, qty, balance: p.stock, type, ref, note, date: date || new Date().toISOString().slice(0, 10) },
  });
  return p.stock;
}

// Brings stock in line with an invoice. Call inside a transaction.
//  create : oldItems = [],            newItems = items
//  edit   : oldItems = saved items,   newItems = edited items   (only the difference moves)
//  delete : oldItems = saved items,   newItems = []             (everything goes back)
// Returns newItems with `stockDeducted: true` on lines whose product is stock-tracked, so that
// editing/deleting later only gives back what was really taken out.
export async function syncInvoiceStock(tx, { oldItems = [], newItems = [], ref, date }) {
  const oldMap = sum(oldItems, true);
  const newMap = sum(newItems, false);
  const ids = [...new Set([...oldMap.keys(), ...newMap.keys()])];
  const products = ids.length ? await tx.product.findMany({ where: { id: { in: ids } } }) : [];
  const byId = new Map(products.map((p) => [p.id, p]));

  for (const id of ids) {
    const p = byId.get(id);
    if (!p || !p.trackStock) continue;
    const delta = (newMap.get(id) || 0) - (oldMap.get(id) || 0);
    if (delta > 0) {
      // atomic: only deducts if enough is there, so two invoices at once can't oversell
      const r = await tx.product.updateMany({ where: { id, stock: { gte: delta } }, data: { stock: { decrement: delta } } });
      if (r.count === 0) {
        const cur = await tx.product.findUnique({ where: { id }, select: { stock: true } });
        throw new HttpError(`Not enough stock for "${p.name}". Available: ${cur.stock} ${p.unit}, needed: ${delta} ${p.unit}.`, 409);
      }
      await logMovement(tx, { productId: id, qty: -delta, type: 'SALE', ref, date });
    } else if (delta < 0) {
      await tx.product.update({ where: { id }, data: { stock: { increment: -delta } } });
      await logMovement(tx, { productId: id, qty: -delta, type: 'SALE_REVERSAL', ref, note: newItems.length ? 'Invoice edited' : 'Invoice deleted', date });
    }
  }
  return newItems.map((it) => {
    const p = it.productId ? byId.get(it.productId) : null;
    return p && p.trackStock ? { ...it, stockDeducted: true } : it;
  });
}
