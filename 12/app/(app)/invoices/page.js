'use client';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api-client';
import { useLoad } from '@/lib/useLoad';
import { useToast } from '@/components/Providers';
import StatusPill from '@/components/StatusPill';
import { balanceOf, isOverdue, paidAmt, periodRange, statusOf } from '@/lib/calc';
import { downloadText, fmtDate, invoicesCSV, money } from '@/lib/format';

const EMPTY = { q: '', period: 'all', from: '', to: '', status: 'all' };

export default function InvoicesPage() {
  const toast = useToast();
  const [f, setF] = useState(EMPTY);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('q');
    if (q) setF((x) => ({ ...x, q }));
  }, []);

  const loader = useCallback(() => {
    const p = new URLSearchParams();
    if (f.from) p.set('from', f.from);
    if (f.to) p.set('to', f.to);
    return api('/api/invoices' + (p.toString() ? '?' + p : ''));
  }, [f.from, f.to]);
  const { data, error, loading, reload } = useLoad(loader);

  const list = useMemo(() => {
    const q = f.q.trim().toLowerCase();
    return (data || []).filter((i) => {
      if (f.status === 'overdue') { if (!isOverdue(i)) return false; }
      else if (f.status === 'unpaid_all') { if (statusOf(i) === 'paid') return false; }
      else if (f.status !== 'all' && statusOf(i) !== f.status) return false;
      if (q) {
        const hay = [i.number, i.customerName, i.customerCompany, i.customerGSTIN, i.poNo, i.vehicleNo, ...i.items.map((x) => x.name)].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data, f.q, f.status]);

  function setPeriod(p) {
    if (p === 'custom') return setF((x) => ({ ...x, period: p }));
    const [from, to] = periodRange(p);
    setF((x) => ({ ...x, period: p, from, to }));
  }
  async function del(i) {
    if (!confirm('Delete invoice ' + i.number + ' permanently? This cannot be undone.')) return;
    try { await api('/api/invoices/' + i.id, { method: 'DELETE' }); toast('Invoice deleted'); reload(); }
    catch (e) { alert(e.message); }
  }

  const tot = list.reduce((s, i) => s + i.grandTotal, 0);
  const paid = list.reduce((s, i) => s + paidAmt(i), 0);
  const bal = list.reduce((s, i) => s + Math.max(balanceOf(i), 0), 0);

  return (
    <>
      <div className="topbar">
        <div><div className="pagetitle">Invoices &amp; Old Bills</div><div className="pagesub">Search any bill by number, customer, product, or date</div></div>
        <Link className="btn" href="/invoices/new">+ New Invoice</Link>
      </div>

      <div className="panel">
        <div className="filters">
          <div className="field"><label>Search</label><input type="search" placeholder="Invoice no., customer, product…" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} /></div>
          <div className="field"><label>Period</label>
            <select value={f.period} onChange={(e) => setPeriod(e.target.value)}>
              <option value="all">All time</option><option value="thismonth">This month</option><option value="lastmonth">Last month</option>
              <option value="last3">Last 3 months</option><option value="fy">This financial year</option><option value="lastfy">Last financial year</option><option value="custom">Custom dates</option>
            </select></div>
          <div className="field"><label>From</label><input type="date" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value, period: 'custom' })} /></div>
          <div className="field"><label>To</label><input type="date" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value, period: 'custom' })} /></div>
          <div className="field"><label>Status</label>
            <select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>
              <option value="all">All</option><option value="unpaid">Unpaid</option><option value="partial">Partial</option><option value="paid">Paid</option>
              <option value="unpaid_all">Unpaid + Partial</option><option value="overdue">Overdue</option>
            </select></div>
          <button className="btn secondary sm" onClick={() => setF(EMPTY)}>Clear</button>
          <button className="btn secondary sm" onClick={() => list.length ? downloadText('krushnam-bills-' + new Date().toISOString().slice(0, 10) + '.csv', invoicesCSV(list), 'text/csv') : alert('No bills to export.')}>Download Excel/CSV</button>
        </div>

        {error ? <div className="banner" style={{ margin: 16 }}>{error}</div>
          : loading && !data ? <div className="empty">Loading…</div>
          : !list.length ? <div className="empty">No bills match these filters.</div>
          : (
            <div className="tablewrap"><table className="rt">
              <thead><tr><th>Invoice #</th><th>Date</th><th>Customer</th><th className="num">Amount</th><th className="num">Paid</th><th className="num">Balance</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {list.map((i) => (
                  <tr key={i.id}>
                    <td className="rt-title"><b>{i.number}</b></td><td data-label="Date">{fmtDate(i.date)}</td>
                    <td data-label="Customer"><span>{i.customerName}{i.customerCompany && <div className="hint">{i.customerCompany}</div>}</span></td>
                    <td className="num" data-label="Amount">{money(i.grandTotal)}</td><td className="num" data-label="Paid">{money(paidAmt(i))}</td><td className="num" data-label="Balance">{money(Math.max(balanceOf(i), 0))}</td>
                    <td data-label="Status"><StatusPill inv={i} /></td>
                    <td className="rt-actions"><div className="row-actions">
                      <Link className="link-btn" href={`/invoices/${i.id}`}>View</Link>
                      <Link className="link-btn" href={`/invoices/${i.id}/edit`}>Edit</Link>
                      <button className="link-btn red" onClick={() => del(i)}>Delete</button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
              <tfoot><tr><td colSpan={3} className="rt-title">{list.length} bill{list.length === 1 ? '' : 's'} shown</td><td className="num" data-label="Amount">{money(tot)}</td><td className="num" data-label="Paid">{money(paid)}</td><td className="num" data-label="Balance">{money(bal)}</td><td colSpan={2} className="rt-hide"></td></tr></tfoot>
            </table></div>
          )}
      </div>
    </>
  );
}
