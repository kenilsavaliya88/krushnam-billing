'use client';
import { useCallback, useMemo, useState } from 'react';
import { api } from '@/lib/api-client';
import { useLoad } from '@/lib/useLoad';
import { balanceOf, cgstOf, igstOf, periodRange, sgstOf } from '@/lib/calc';
import { downloadText, invoicesCSV, money } from '@/lib/format';

export default function ReportsPage() {
  const loader = useCallback(() => api('/api/invoices'), []);
  const { data, error, loading } = useLoad(loader);
  const [range, setRange] = useState(() => { const [from, to] = periodRange('fy'); return { from, to }; });

  const { keys, months, sum, inRange, outstanding } = useMemo(() => {
    const all = data || [];
    const inRange = all.filter((i) => i.date >= range.from && i.date <= range.to);
    const months = {};
    inRange.forEach((i) => {
      const k = i.date.slice(0, 7);
      const m = (months[k] = months[k] || { n: 0, tax: 0, c: 0, s: 0, g: 0, tot: 0 });
      m.n++; m.tax += i.taxable; m.c += cgstOf(i); m.s += sgstOf(i); m.g += igstOf(i); m.tot += i.grandTotal;
    });
    const keys = Object.keys(months).sort();
    const sum = keys.reduce((a, k) => {
      const m = months[k];
      return { n: a.n + m.n, tax: a.tax + m.tax, c: a.c + m.c, s: a.s + m.s, g: a.g + m.g, tot: a.tot + m.tot };
    }, { n: 0, tax: 0, c: 0, s: 0, g: 0, tot: 0 });
    const byCust = {};
    all.forEach((i) => {
      const b = balanceOf(i);
      if (b > 0.005) {
        const k = i.customerName + (i.customerCompany ? ' — ' + i.customerCompany : '');
        const c = (byCust[k] = byCust[k] || { n: 0, bal: 0 });
        c.n++; c.bal += b;
      }
    });
    const outstanding = Object.keys(byCust).sort((a, b) => byCust[b].bal - byCust[a].bal).map((k) => ({ name: k, ...byCust[k] }));
    return { keys, months, sum, inRange, outstanding };
  }, [data, range]);

  const monthName = (k) => { const [y, m] = k.split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }); };

  if (error) return <div className="banner">{error}</div>;
  if (loading && !data) return <div className="empty">Loading…</div>;

  return (
    <>
      <div className="topbar"><div><div className="pagetitle">Reports &amp; GST</div><div className="pagesub">Month-wise sales, tax collected, and who owes you money</div></div></div>

      <div className="panel">
        <div className="filters">
          <div className="field"><label>Quick period</label>
            <select value="" onChange={(e) => { if (e.target.value) { const [from, to] = periodRange(e.target.value); setRange({ from, to }); } }}>
              <option value="">Choose…</option><option value="thismonth">This month</option><option value="lastmonth">Last month</option>
              <option value="last3">Last 3 months</option><option value="fy">This financial year</option><option value="lastfy">Last financial year</option>
            </select></div>
          <div className="field"><label>From</label><input type="date" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} /></div>
          <div className="field"><label>To</label><input type="date" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} /></div>
          <button className="btn secondary sm" onClick={() => inRange.length ? downloadText(`gst-register-${range.from}_to_${range.to}.csv`, invoicesCSV([...inRange].reverse()), 'text/csv') : alert('No invoices in this period.')}>Download invoice-wise GST register (CSV)</button>
        </div>
        {keys.length ? (
          <div className="tablewrap"><table className="rt">
            <thead><tr><th>Month</th><th className="num">Invoices</th><th className="num">Taxable value</th><th className="num">CGST</th><th className="num">SGST</th><th className="num">IGST</th><th className="num">Total</th></tr></thead>
            <tbody>
              {keys.map((k) => { const m = months[k]; return (
                <tr key={k}><td className="rt-title">{monthName(k)}</td><td className="num" data-label="Invoices">{m.n}</td><td className="num" data-label="Taxable value">{money(m.tax)}</td><td className="num" data-label="CGST">{money(m.c)}</td><td className="num" data-label="SGST">{money(m.s)}</td><td className="num" data-label="IGST">{money(m.g)}</td><td className="num" data-label="Total">{money(m.tot)}</td></tr>
              ); })}
            </tbody>
            <tfoot><tr><td className="rt-title">Total</td><td className="num" data-label="Invoices">{sum.n}</td><td className="num" data-label="Taxable value">{money(sum.tax)}</td><td className="num" data-label="CGST">{money(sum.c)}</td><td className="num" data-label="SGST">{money(sum.s)}</td><td className="num" data-label="IGST">{money(sum.g)}</td><td className="num" data-label="Total">{money(sum.tot)}</td></tr></tfoot>
          </table></div>
        ) : <div className="empty">No invoices in this period.</div>}
      </div>

      <div className="panel">
        <div className="panel-head">Outstanding by customer (all time)</div>
        {outstanding.length ? (
          <div className="tablewrap"><table className="rt">
            <thead><tr><th>Customer</th><th className="num">Unpaid bills</th><th className="num">Balance due</th></tr></thead>
            <tbody>{outstanding.map((o) => <tr key={o.name}><td className="rt-title">{o.name}</td><td className="num" data-label="Unpaid bills">{o.n}</td><td className="num" data-label="Balance due">{money(o.bal)}</td></tr>)}</tbody>
          </table></div>
        ) : <div className="empty">Nothing outstanding. 🎉</div>}
      </div>
    </>
  );
}
