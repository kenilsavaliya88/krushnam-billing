'use client';
import Link from 'next/link';
import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api-client';
import { useLoad } from '@/lib/useLoad';
import { useToast } from '@/components/Providers';
import InvoiceDoc from '@/components/InvoiceDoc';
import PaymentModal from '@/components/PaymentModal';
import StatusPill from '@/components/StatusPill';
import { balanceOf } from '@/lib/calc';
import { money, fmtDate } from '@/lib/format';

export default function InvoiceViewPage({ params }) {
  const { id } = params;
  const router = useRouter();
  const toast = useToast();
  const [payOpen, setPayOpen] = useState(false);
  const loader = useCallback(async () => {
    const [inv, settings] = await Promise.all([api('/api/invoices/' + id), api('/api/settings')]);
    return { inv, settings };
  }, [id]);
  const { data, error, loading, reload } = useLoad(loader);

  if (error) return <div className="banner">{error}</div>;
  if (loading && !data) return <div className="empty">Loading…</div>;
  const { inv, settings } = data;
  const bal = balanceOf(inv);

  async function delPayment(pid) {
    if (!confirm('Delete this payment entry?')) return;
    try { await api('/api/payments/' + pid, { method: 'DELETE' }); toast('Payment deleted'); reload(); }
    catch (e) { alert(e.message); }
  }
  async function delInvoice() {
    if (!confirm('Delete invoice ' + inv.number + ' permanently? This cannot be undone.\n\n(Tip: download a backup first from Data & Backup.)')) return;
    try { await api('/api/invoices/' + inv.id, { method: 'DELETE' }); toast('Invoice deleted'); router.push('/invoices'); }
    catch (e) { alert(e.message); }
  }

  return (
    <>
      <div className="topbar">
        <div><div className="pagetitle">Invoice {inv.number}</div><div className="pagesub">{fmtDate(inv.date)} · <StatusPill inv={inv} /></div></div>
        <div className="flexbar no-print">
          <Link className="btn secondary" href="/invoices">← Back</Link>
          <Link className="btn secondary" href={`/invoices/${inv.id}/edit`}>Edit</Link>
          <Link className="btn secondary" href={`/invoices/new?from=${inv.id}`}>Duplicate</Link>
          <button className="btn secondary" onClick={() => setPayOpen(true)}>Record payment</button>
          <button className="btn" onClick={() => window.print()}>Print / Save PDF</button>
        </div>
      </div>

      <InvoiceDoc inv={inv} settings={settings} />

      <div className="panel no-print">
        <div className="panel-head">Payments for this bill <button className="btn sm" onClick={() => setPayOpen(true)}>+ Record payment</button></div>
        {inv.payments.length ? (
          <div className="tablewrap"><table className="rt">
            <thead><tr><th>Date</th><th>Mode</th><th>Reference</th><th className="num">Amount</th><th></th></tr></thead>
            <tbody>
              {inv.payments.map((p) => (
                <tr key={p.id}><td className="rt-title">{fmtDate(p.date)}</td><td data-label="Mode">{p.mode}</td><td data-label="Reference">{p.ref || '—'}</td><td className="num" data-label="Amount">{money(p.amount)}</td>
                  <td className="rt-actions"><button className="link-btn red" onClick={() => delPayment(p.id)}>Delete</button></td></tr>
              ))}
            </tbody>
            <tfoot><tr><td colSpan={3} className="rt-title">Balance due</td><td className="num" data-label="Amount">{money(Math.max(bal, 0))}</td><td className="rt-hide"></td></tr></tfoot>
          </table></div>
        ) : <div className="empty">No payment recorded yet. Balance due: {money(inv.grandTotal)}</div>}
      </div>

      <div className="no-print" style={{ textAlign: 'right' }}>
        <button className="link-btn red" onClick={delInvoice}>Delete this invoice</button>
      </div>

      {payOpen && <PaymentModal invoice={inv} onClose={() => setPayOpen(false)} onSaved={() => { setPayOpen(false); toast('Payment recorded'); reload(); }} />}
    </>
  );
}
