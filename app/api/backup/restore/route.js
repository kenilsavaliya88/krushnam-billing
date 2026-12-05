import crypto from 'crypto';
import { prisma } from '@/lib/db';
import { handle, ok, readJson, str, num, HttpError } from '@/lib/server';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const date = (v, fallback = '') => (DATE_RE.test(str(v)) ? str(v) : fallback);
const idOr = (v) => str(v) || crypto.randomUUID();

// Accepts backups made by this app AND by the earlier single-file HTML version.
export const POST = handle(async (req) => {
  const d = await readJson(req);
  if (!d || !Array.isArray(d.invoices) || !d.settings || typeof d.settings !== 'object') {
    throw new HttpError('This does not look like a Krushnam billing backup file.');
  }
  const S = d.settings;
  const settings = {
    id: 1,
    companyName: str(S.companyName) || 'Krushnam Polymer',
    address: str(S.address), state: str(S.state) || 'Gujarat', phone: str(S.phone), email: str(S.email),
    contact: str(S.contact), gstin: str(S.gstin), bankName: str(S.bankName), bankBranch: str(S.bankBranch),
    bankAccount: str(S.bankAccount), bankIFSC: str(S.bankIFSC), invoicePrefix: str(S.invoicePrefix) || 'KP',
    dueDays: Math.max(0, parseInt(S.dueDays, 10) || 0), terms: str(S.terms),
  };

  const products = (Array.isArray(d.products) ? d.products : []).map((p) => ({
    id: idOr(p.id), name: str(p.name) || 'Product', hsn: str(p.hsn), unit: str(p.unit) || 'Pcs',
    rate: num(p.rate), gst: num(p.gst), note: str(p.note),
    trackStock: !!p.trackStock, stock: num(p.stock), lowStock: num(p.lowStock),
  }));
  const productIds = new Set(products.map((p) => p.id));
  const movements = (Array.isArray(d.stockMovements) ? d.stockMovements : [])
    .filter((m) => productIds.has(str(m.productId)))
    .map((m) => ({
      id: idOr(m.id), productId: str(m.productId), qty: num(m.qty), balance: num(m.balance), type: str(m.type) || 'IN',
      ref: str(m.ref), note: str(m.note), date: date(m.date, '1970-01-01'),
    }));
  const customers = (Array.isArray(d.customers) ? d.customers : []).map((c) => ({
    id: idOr(c.id), name: str(c.name) || 'Customer', company: str(c.company), gstin: str(c.gstin),
    state: str(c.state) || 'Gujarat', phone: str(c.phone), email: str(c.email), address: str(c.address),
  }));

  const usedNumbers = new Set();
  const invoices = [], payments = [];
  for (const i of d.invoices) {
    let number = str(i.number) || 'IMPORTED';
    while (usedNumbers.has(number.toLowerCase())) number += '-dup';
    usedNumbers.add(number.toLowerCase());

    const id = idOr(i.id);
    const items = (Array.isArray(i.items) ? i.items : []).map((it) => ({
      productId: str(it.productId), name: str(it.name) || 'Item', hsn: str(it.hsn), unit: str(it.unit) || 'Pcs',
      qty: num(it.qty), rate: num(it.rate), gst: num(it.gst),
    }));
    const subtotal = num(i.subtotal);
    invoices.push({
      id, number,
      date: date(i.date, date(new Date().toISOString().slice(0, 10))),
      dueDate: date(i.dueDate),
      customerId: str(i.customerId),
      customerName: str(i.customerName) || 'Customer',
      customerCompany: str(i.customerCompany), customerAddress: str(i.customerAddress), shipAddress: str(i.shipAddress),
      customerState: str(i.customerState) || 'Gujarat', customerGSTIN: str(i.customerGSTIN),
      customerPhone: str(i.customerPhone), poNo: str(i.poNo), vehicleNo: str(i.vehicleNo),
      transport: str(i.transport), notes: str(i.notes),
      items, subtotal, discount: num(i.discount),
      taxable: i.taxable !== undefined ? num(i.taxable) : subtotal,
      taxTotal: num(i.taxTotal), roundOff: num(i.roundOff), grandTotal: num(i.grandTotal),
      taxMode: i.taxMode === 'igst' ? 'igst' : 'cgst_sgst',
    });

    let pays = Array.isArray(i.payments) ? i.payments : null;
    if (!pays) pays = i.status === 'paid' ? [{ amount: i.grandTotal, date: i.date, mode: 'Cash' }] : []; // old HTML version
    for (const p of pays) {
      const amount = num(p.amount);
      if (amount <= 0) continue;
      payments.push({
        id: idOr(p.id), invoiceId: id, amount, date: date(p.date, date(i.date, '1970-01-01')),
        mode: str(p.mode) || 'Cash', ref: str(p.ref),
      });
    }
  }

  await prisma.$transaction([
    prisma.stockMovement.deleteMany(),
    prisma.payment.deleteMany(),
    prisma.invoice.deleteMany(),
    prisma.customer.deleteMany(),
    prisma.product.deleteMany(),
    prisma.setting.upsert({ where: { id: 1 }, create: settings, update: settings }),
    prisma.product.createMany({ data: products }),
    prisma.stockMovement.createMany({ data: movements }),
    prisma.customer.createMany({ data: customers }),
    prisma.invoice.createMany({ data: invoices }),
    prisma.payment.createMany({ data: payments }),
  ]);
  return ok({ ok: true, invoices: invoices.length, customers: customers.length, products: products.length, payments: payments.length });
});
