'use client';
import Link from 'next/link';
import { useCallback } from 'react';
import { api } from '@/lib/api-client';
import { useLoad } from '@/lib/useLoad';
import { balanceOf, paidAmt, isOverdue, localISO } from '@/lib/calc';
import { money, fmtDate } from '@/lib/format';
import StatusPill from '@/components/StatusPill';

export default function Dashboard() {
  const loader = useCallback(() => api('/api/invoices'), []);
  const { data, error, loading } = useLoad(loader);
  if (error) return <div className="banner">{error}</div>;
  if (loading && !data) return <div className="empty">Loading…</div>;

  const inv = data || [];
  const month = localISO().slice(0, 7);
  const thisMonth = inv.filter((i) => i.date.slice(0, 7) === month);
  const monthSales = thisMonth.reduce((s, i) => s + i.grandTotal, 0);
  const totalBilled = inv.reduce((s, i) => s + i.grandTotal, 0);
  const received = inv.reduce((s, i) => s + paidAmt(i), 0);
  const outstanding = inv.reduce((s, i) => s + Math.max(balanceOf(i), 0), 0);
  const overdue = inv.filter(isOverdue).length;
  const recent = inv.slice(0, 6); // API already returns newest first

  return (
    <>
      <div className="topbar">
        <div><div className="pagetitle">Dashboard</div><div className="pagesub">Overview of billing activity</div></div>
        <div className="flexbar">
          <Link className="btn secondary" href="/invoices">Find old bills</Link>
          <Link className="btn" href="/invoices/new">+ New Invoice</Link>
        </div>
      </div>

      <div className="cards">
        <div className="card"><div className="label">Sales this month</div><div className="value">{money(monthSales)}</div><div className="sub">{thisMonth.length} invoices</div></div>
        <div className="card"><div className="label">Total billed (all time)</div><div className="value">{money(totalBilled)}</div><div className="sub">{inv.length} invoices</div></div>
        <div className="card"><div className="label">Payments received</div><div className="value">{money(received)}</div><div className="sub">All time</div></div>
        <div className="card"><div className="label">Outstanding</div><div className="value">{money(outstanding)}</div><div className="sub">{overdue} overdue bill{overdue === 1 ? '' : 's'}</div></div>
      </div>

      <div className="panel">
        <div className="panel-head">Recent invoices <Link className="link-btn" href="/invoices">View all →</Link></div>
        {recent.length ? (
          <div className="tablewrap"><table className="rt">
            <thead><tr><th>Invoice #</th><th>Date</th><th>Customer</th><th className="num">Amount</th><th className="num">Balance</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {recent.map((i) => (
                <tr key={i.id}>
                  <td className="rt-title"><b>{i.number}</b></td><td data-label="Date">{fmtDate(i.date)}</td><td data-label="Customer">{i.customerName}</td>
                  <td className="num" data-label="Amount">{money(i.grandTotal)}</td><td className="num" data-label="Balance">{money(Math.max(balanceOf(i), 0))}</td>
                  <td data-label="Status"><StatusPill inv={i} /></td>
                  <td className="rt-actions"><Link className="link-btn" href={`/invoices/${i.id}`}>View</Link></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        ) : <div className="empty">No invoices yet. Create your first invoice to see it here.</div>}
      </div>
    </>
  );
}
