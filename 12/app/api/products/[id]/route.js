import { prisma } from '@/lib/db';
import { handle, ok, readJson, str, num, HttpError } from '@/lib/server';

export const dynamic = 'force-dynamic';

export const PUT = handle(async (req, { params }) => {
  const b = await readJson(req);
  if (!str(b.name)) throw new HttpError('Product name is required.');
  const p = await prisma.product.update({
    where: { id: params.id },
    data: { name: str(b.name), hsn: str(b.hsn), unit: str(b.unit) || 'Pcs', rate: num(b.rate), gst: num(b.gst), note: str(b.note), lowStock: Math.max(0, num(b.lowStock)) },
  });
  return ok(p);
});

export const DELETE = handle(async (req, { params }) => {
  await prisma.product.delete({ where: { id: params.id } });
  return ok({ ok: true });
});
