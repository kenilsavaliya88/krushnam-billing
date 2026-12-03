// Pure helpers shared by the browser and the server.
export const GSTIN_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
export const STATE_LIST = ["Gujarat","Maharashtra","Rajasthan","Madhya Pradesh","Delhi","Uttar Pradesh","Karnataka","Tamil Nadu","Punjab","Haryana","West Bengal","Andhra Pradesh","Telangana","Kerala","Chhattisgarh","Bihar","Odisha","Goa","Other"];
export const PAY_MODES = ["Cash","UPI","Bank Transfer","Cheque","Other"];

export const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const pad = (n, w) => String(n).padStart(w, '0');

export function localISO(d = new Date()) {
  return d.getFullYear() + '-' + pad(d.getMonth() + 1, 2) + '-' + pad(d.getDate(), 2);
}
export function parseISO(iso) {
  const p = String(iso).split('-').map(Number);
  return new Date(p[0], p[1] - 1, p[2]);
}
export function addDays(iso, n) {
  const d = parseISO(iso);
  d.setDate(d.getDate() + n);
  return localISO(d);
}
// Indian financial year: April – March, e.g. "2026-27"
export function fyOf(iso) {
  const p = iso.split('-').map(Number);
  const s = p[1] >= 4 ? p[0] : p[0] - 1;
  return s + '-' + pad((s + 1) % 100, 2);
}
export function fyRange(fy) {
  const s = Number(fy.slice(0, 4));
  return [s + '-04-01', (s + 1) + '-03-31'];
}
export function periodRange(key) {
  const now = new Date(), y = now.getFullYear(), m = now.getMonth(), today = localISO(now);
  const first = (yy, mm) => localISO(new Date(yy, mm, 1));
  const last = (yy, mm) => localISO(new Date(yy, mm + 1, 0));
  if (key === 'thismonth') return [first(y, m), last(y, m)];
  if (key === 'lastmonth') return [first(y, m - 1), last(y, m - 1)];
  if (key === 'last3') return [first(y, m - 2), today];
  if (key === 'fy') return fyRange(fyOf(today));
  if (key === 'lastfy') {
    const s = Number(fyOf(today).slice(0, 4)) - 1;
    return fyRange(s + '-' + pad((s + 1) % 100, 2));
  }
  return ['', ''];
}

// Discount reduces taxable value first; GST is then charged on the reduced value.
export function computeTotals({ items, discount, customerState }, companyState) {
  let subtotal = 0, rawTax = 0;
  (items || []).forEach((it) => {
    const amt = (Number(it.qty) || 0) * (Number(it.rate) || 0);
    subtotal += amt;
    rawTax += (amt * (Number(it.gst) || 0)) / 100;
  });
  subtotal = r2(subtotal);
  const disc = r2(Math.min(Math.max(Number(discount) || 0, 0), subtotal));
  const factor = subtotal > 0 ? (subtotal - disc) / subtotal : 0;
  const taxable = r2(subtotal - disc);
  const taxTotal = r2(rawTax * factor);
  const exact = taxable + taxTotal;
  const grandTotal = Math.round(exact);
  const roundOff = r2(grandTotal - exact);
  const taxMode = customerState && customerState === companyState ? 'cgst_sgst' : 'igst';
  return { subtotal, discount: disc, taxable, taxTotal, roundOff, grandTotal, taxMode };
}

export const paidAmt = (i) => r2((i.payments || []).reduce((s, p) => s + (Number(p.amount) || 0), 0));
export const balanceOf = (i) => r2(i.grandTotal - paidAmt(i));
export function statusOf(i) {
  const b = balanceOf(i), p = paidAmt(i);
  if (b <= 0.005) return 'paid';
  return p > 0 ? 'partial' : 'unpaid';
}
export const isOverdue = (i) => statusOf(i) !== 'paid' && !!i.dueDate && i.dueDate < localISO();
export const cgstOf = (i) => (i.taxMode === 'igst' ? 0 : r2(i.taxTotal / 2));
export const sgstOf = cgstOf;
export const igstOf = (i) => (i.taxMode === 'igst' ? r2(i.taxTotal) : 0);

export function numToWords(num) {
  num = Math.round(Number(num) || 0);
  if (num <= 0) return 'Zero Rupees Only';
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const two = (n) => (n < 20 ? ones[n] : tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : ''));
  const three = (n) => (n >= 100 ? ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + two(n % 100) : '') : two(n));
  const parts = [];
  const crore = Math.floor(num / 10000000); num %= 10000000;
  const lakh = Math.floor(num / 100000); num %= 100000;
  const th = Math.floor(num / 1000); num %= 1000;
  if (crore) parts.push(three(crore) + ' Crore');
  if (lakh) parts.push(three(lakh) + ' Lakh');
  if (th) parts.push(three(th) + ' Thousand');
  if (num) parts.push(three(num));
  return parts.join(' ') + ' Rupees Only';
}
