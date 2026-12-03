import { prisma } from '@/lib/db';
import { getSettings } from '@/lib/settings';
import { buildInvoiceData } from '@/lib/invoiceServer';
import { syncInvoiceStock } from '@/lib/stock';
import { handle, ok, readJson, str, HttpError } from '@/lib/server';

export const dynamic = 'force-dynamic';

export const GET = handle(async (req, { params }) => {
  const inv = await prisma.invoice.findUnique({
    where: { id: params.id },
    include: { payments: { orderBy: { createdAt: 'asc' } } },
  });
  if (!inv) throw new HttpError('Invoice not found.', 404);
  return ok(inv);
});

export const PUT = handle(async (req, { params }) => {
  const b = await readJson(req);
  const settings = await getSettings();
  const data = buildInvoiceData(b, settings);
  const number = str(b.number);
  if (!number) throw new HttpError('Invoice number cannot be empty.');
  const clash = await prisma.invoice.findFirst({ where: { number, NOT: { id: params.id } } });
  if (clash) throw new HttpError(`Invoice number "${number}" already exists. Please use a different number.`, 409);
  const inv = await prisma.$transaction(async (tx) => {
    const old = await tx.invoice.findUnique({ where: { id: params.id } });
    if (!old) throw new HttpError('Invoice not found.', 404);
    const items = await syncInvoiceStock(tx, { oldItems: old.items, newItems: data.items, ref: number, date: data.date });
    return tx.invoice.update({
      where: { id: params.id },
      data: { ...data, items, number, customerId: str(b.customerId) },
      include: { payments: true },
    });
  });
  return ok(inv);
});

export const DELETE = handle(async (req, { params }) => {
  await prisma.$transaction(async (tx) => {
    const old = await tx.invoice.findUnique({ where: { id: params.id } });
    if (!old) throw new HttpError('Invoice not found.', 404);
    // deleting an invoice puts its quantities back into stock
    await syncInvoiceStock(tx, { oldItems: old.items, newItems: [], ref: old.number, date: old.date });
    await tx.invoice.delete({ where: { id: params.id } });
  });
  return ok({ ok: true });
});
