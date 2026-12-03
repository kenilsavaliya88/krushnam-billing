import { prisma } from '@/lib/db';
import { logMovement } from '@/lib/stock';
import { handle, ok, readJson, str, num, HttpError } from '@/lib/server';

export const dynamic = 'force-dynamic';

// Stock history of one product (newest first)
export const GET = handle(async (req, { params }) => {
  const list = await prisma.stockMovement.findMany({
    where: { productId: params.id }, orderBy: { createdAt: 'desc' }, take: 200,
  });
  return ok(list);
});

// Add stock / remove stock / set exact count.  body: { mode: 'add' | 'remove' | 'set', qty, note, date }
export const POST = handle(async (req, { params }) => {
  const b = await readJson(req);
  const mode = str(b.mode) || 'add';
  const qty = num(b.qty);
  if (!['add', 'remove', 'set'].includes(mode)) throw new HttpError('Invalid stock action.');
  if (mode === 'set' ? qty < 0 : qty <= 0) throw new HttpError(mode === 'set' ? 'Stock cannot be negative.' : 'Enter a quantity greater than 0.');
  const date = /^\d{4}-\d{2}-\d{2}$/.test(str(b.date)) ? str(b.date) : new Date().toISOString().slice(0, 10);

  const product = await prisma.$transaction(async (tx) => {
    const p = await tx.product.findUnique({ where: { id: params.id } });
    if (!p) throw new HttpError('Product not found.', 404);
    let change, type;
    if (mode === 'add') { change = qty; type = 'IN'; }
    else if (mode === 'remove') {
      if (qty > p.stock) throw new HttpError(`Only ${p.stock} ${p.unit} in stock — cannot remove ${qty}.`, 409);
      change = -qty; type = 'OUT';
    } else { change = qty - p.stock; type = 'SET'; }
    // adding/setting stock turns tracking on for this product
    await tx.product.update({ where: { id: p.id }, data: { stock: { increment: change }, trackStock: true } });
    await logMovement(tx, { productId: p.id, qty: change, type, note: str(b.note), date });
    return tx.product.findUnique({ where: { id: p.id } });
  });
  return ok(product);
});
