import { prisma } from '@/lib/db';
import { getSettings } from '@/lib/settings';
import { buildInvoiceData, nextNumber } from '@/lib/invoiceServer';
import { syncInvoiceStock } from '@/lib/stock';
import { handle, ok, readJson, str, HttpError } from '@/lib/server';

export const dynamic = 'force-dynamic';

export const GET = handle(async (req) => {
  const sp = new URL(req.url).searchParams;
  const from = sp.get('from'), to = sp.get('to');
  const where = {};
  if (from || to) {
    where.date = {};
    if (from) where.date.gte = from;
    if (to) where.date.lte = to;
  }
  const list = await prisma.invoice.findMany({
    where,
    include: { payments: { orderBy: { createdAt: 'asc' } } },
    orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
  });
  return ok(list);
});

export const POST = handle(async (req) => {
  const b = await readJson(req);
  const settings = await getSettings();
  const data = buildInvoiceData(b, settings);

  let number = str(b.number);
  if (!number) number = await nextNumber(data.date, settings);
  const clash = await prisma.invoice.findUnique({ where: { number } });
  if (clash) throw new HttpError(`Invoice number "${number}" already exists. Please use a different number.`, 409);

  let customerId = str(b.customerId);
  if (!customerId && b.saveCustomer) {
    const existing = await prisma.customer.findFirst({
      where: { name: { equals: data.customerName, mode: 'insensitive' }, company: data.customerCompany },
    });
    if (existing) customerId = existing.id;
    else {
      const c = await prisma.customer.create({
        data: {
          name: data.customerName, company: data.customerCompany, gstin: data.customerGSTIN,
          state: data.customerState, phone: data.customerPhone, address: data.customerAddress,
        },
      });
      customerId = c.id;
    }
  }
  // invoice + stock deduction happen together: if stock is short, nothing is saved
  const inv = await prisma.$transaction(async (tx) => {
    const items = await syncInvoiceStock(tx, { newItems: data.items, ref: number, date: data.date });
    return tx.invoice.create({ data: { ...data, items, number, customerId }, include: { payments: true } });
  });
  return ok(inv, 201);
});
