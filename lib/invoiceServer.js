import { prisma } from './db';
import { computeTotals, fyOf } from './calc';
import { HttpError, str, num } from './server';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// Next invoice number for the financial year of `dateISO`, e.g. KP/2026-27/005
export async function nextNumber(dateISO, settings) {
  const fy = fyOf(dateISO);
  const prefix = `${settings.invoicePrefix}/${fy}/`;
  const rows = await prisma.invoice.findMany({ where: { number: { startsWith: prefix } }, select: { number: true } });
  let max = 0;
  for (const r of rows) {
    const n = parseInt(r.number.slice(prefix.length), 10);
    if (n > max) max = n;
  }
  return prefix + String(max + 1).padStart(3, '0');
}

// Validates the request and recomputes every total on the server (never trust the browser's maths).
export function buildInvoiceData(b, settings) {
  const customerName = str(b.customerName);
  if (!customerName) throw new HttpError('Customer name is required.');
  const date = str(b.date);
  if (!DATE_RE.test(date)) throw new HttpError('Invoice date is invalid.');
  const dueDate = str(b.dueDate);
  if (dueDate && !DATE_RE.test(dueDate)) throw new HttpError('Due date is invalid.');

  const items = (Array.isArray(b.items) ? b.items : [])
    .map((it) => ({
      productId: str(it.productId),
      name: str(it.name),
      hsn: str(it.hsn),
      unit: str(it.unit) || 'Pcs',
      qty: num(it.qty),
      rate: num(it.rate),
      gst: num(it.gst),
    }))
    .filter((it) => it.name);
  if (!items.length) throw new HttpError('Add at least one item.');
  if (items.some((it) => it.qty <= 0)) throw new HttpError('Quantity must be greater than 0 for every item.');
  if (items.some((it) => it.rate < 0 || it.gst < 0)) throw new HttpError('Rate and GST cannot be negative.');

  const customerState = str(b.customerState) || settings.state;
  const t = computeTotals({ items, discount: b.discount, customerState }, settings.state);
  return {
    date, dueDate,
    customerName,
    customerCompany: str(b.customerCompany),
    customerAddress: str(b.customerAddress),
    shipAddress: str(b.shipAddress),
    customerState,
    customerGSTIN: str(b.customerGSTIN).toUpperCase(),
    customerPhone: str(b.customerPhone),
    poNo: str(b.poNo), vehicleNo: str(b.vehicleNo), transport: str(b.transport), notes: str(b.notes),
    items,
    subtotal: t.subtotal, discount: t.discount, taxable: t.taxable, taxTotal: t.taxTotal,
    roundOff: t.roundOff, grandTotal: t.grandTotal, taxMode: t.taxMode,
  };
}
