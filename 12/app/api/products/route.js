import { prisma } from '@/lib/db';
import { getSettings } from '@/lib/settings';
import { logMovement } from '@/lib/stock';
import { handle, ok, readJson, str, num, HttpError } from '@/lib/server';

export const dynamic = 'force-dynamic';

export const GET = handle(async () => {
  await getSettings(); // makes sure starter products exist on first run
  return ok(await prisma.product.findMany({ orderBy: { createdAt: 'asc' } }));
});

export const POST = handle(async (req) => {
  const b = await readJson(req);
  if (!str(b.name)) throw new HttpError('Product name is required.');
  const opening = Math.max(0, num(b.openingStock));
  const p = await prisma.$transaction(async (tx) => {
    const created = await tx.product.create({
      data: {
        name: str(b.name), hsn: str(b.hsn), unit: str(b.unit) || 'Pcs', rate: num(b.rate), gst: num(b.gst), note: str(b.note),
        lowStock: Math.max(0, num(b.lowStock)),
        ...(opening > 0 ? { trackStock: true, stock: opening } : {}),
      },
    });
    if (opening > 0) await logMovement(tx, { productId: created.id, qty: opening, type: 'IN', note: 'Opening stock' });
    return tx.product.findUnique({ where: { id: created.id } });
  });
  return ok(p, 201);
});
