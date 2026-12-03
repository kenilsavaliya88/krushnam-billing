import { prisma } from '@/lib/db';
import { handle, ok, readJson, str, num, HttpError } from '@/lib/server';

export const dynamic = 'force-dynamic';

export const POST = handle(async (req, { params }) => {
  const b = await readJson(req);
  const amount = Math.round(num(b.amount) * 100) / 100;
  if (amount <= 0) throw new HttpError('Enter an amount greater than 0.');
  const date = str(b.date);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new HttpError('Payment date is invalid.');
  const inv = await prisma.invoice.findUnique({ where: { id: params.id }, select: { id: true } });
  if (!inv) throw new HttpError('Invoice not found.', 404);
  const p = await prisma.payment.create({
    data: { invoiceId: params.id, amount, date, mode: str(b.mode) || 'Cash', ref: str(b.ref) },
  });
  return ok(p, 201);
});
