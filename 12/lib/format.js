import { parseISO, paidAmt, balanceOf, statusOf, cgstOf, sgstOf, igstOf } from './calc';

export function money(n) {
  n = Number(n) || 0;
  return '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
export function fmtDate(iso) {
  if (!iso) return '';
  return parseISO(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
function csvCell(v) {
  v = v == null ? '' : String(v);
  return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
}
export function invoicesCSV(list) {
  const head = ['Invoice No', 'Date', 'Due Date', 'Customer', 'Company', 'GSTIN', 'State', 'PO No', 'Taxable Value', 'CGST', 'SGST', 'IGST', 'Round Off', 'Total', 'Paid', 'Balance', 'Status'];
  const rows = list.map((i) => [i.number, i.date, i.dueDate, i.customerName, i.customerCompany, i.customerGSTIN, i.customerState, i.poNo, i.taxable, cgstOf(i), sgstOf(i), igstOf(i), i.roundOff, i.grandTotal, paidAmt(i), balanceOf(i), statusOf(i)]);
  return '\ufeff' + [head].concat(rows).map((r) => r.map(csvCell).join(',')).join('\n');
}
export function downloadText(name, text, type = 'text/plain') {
  const b = new Blob([text], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(b);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 600);
}
