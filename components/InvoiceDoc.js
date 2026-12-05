'use client';
import { useEffect } from 'react';  
import { balanceOf, paidAmt, cgstOf, sgstOf, numToWords, r2 } from '@/lib/calc';
import { money, fmtDate } from '@/lib/format';


function Lines({ text }) {
  return String(text || '').split('\n').map((l, i, a) => <span key={i}>{l}{i < a.length - 1 && <br />}</span>);
}

export default function InvoiceDoc({ inv, settings: s }) {
  const paid = paidAmt(inv), bal = balanceOf(inv);
  const tax = inv.taxMode === 'igst'
    ? <div className="totals-row"><span className="muted">IGST</span><span>{money(inv.taxTotal)}</span></div>
    : <>
        <div className="totals-row"><span className="muted">CGST</span><span>{money(cgstOf(inv))}</span></div>
        <div className="totals-row"><span className="muted">SGST</span><span>{money(sgstOf(inv))}</span></div>
      </>;
useEffect(() => {
  const set = () => {
    const d = new Date().toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
    document.documentElement.style.setProperty('--printed', JSON.stringify(d));
  };
  set();
  window.addEventListener('beforeprint', set);
  return () => window.removeEventListener('beforeprint', set);
}, []);
  return (
    <div className="inv-doc"><style dangerouslySetInnerHTML={{ __html: `
@page{size:A4;margin:0 0 8mm 0;
  @bottom-left{content:var(--printed);font-size:10px;color:#666;padding-left:12mm;}
  @bottom-right{content:"Page " counter(page) " of " counter(pages);font-size:10px;color:#666;padding-right:12mm;}
}` }} />
      <div className="inv-top">
          <div className="inv-brand">
          <img src="/logo.png" alt="Krushnam Polymer" className="inv-logo" />
          <div className="inv-co-text">
            <h1>{s.companyName}</h1>
            <div className="muted" style={{ maxWidth: 330, lineHeight: 1.5 }}>{s.address}</div>
            <div className="muted" style={{ marginTop: 4 }}>{s.gstin ? 'GSTIN: ' + s.gstin + ' · ' : ''}{s.phone}{s.email ? ' · ' + s.email : ''}</div>
          </div>
        </div>
        <div className="inv-meta">
          <div className="big">TAX INVOICE</div>
          <div><b>No:</b> {inv.number}</div>
          <div><b>Date:</b> {fmtDate(inv.date)}</div>
          {inv.dueDate && <div><b>Due:</b> {fmtDate(inv.dueDate)}</div>}
          {inv.poNo && <div><b>PO No:</b> {inv.poNo}</div>}
          {inv.vehicleNo && <div><b>Vehicle No:</b> {inv.vehicleNo}</div>}
          {inv.transport && <div><b>Transport:</b> {inv.transport}</div>}
        </div>
      </div>

      <div className="inv-parties">
        <div className="block">
          <h4>Billed to</h4>
          <p><b>{inv.customerName}</b></p>
          {inv.customerCompany && <p>{inv.customerCompany}</p>}
          <p><Lines text={inv.customerAddress} /></p>
          <p>State: {inv.customerState}</p>
          {inv.customerGSTIN && <p>GSTIN: {inv.customerGSTIN}</p>}
          {inv.customerPhone && <p>Phone: {inv.customerPhone}</p>}
        </div>
        <div className="block">
          <h4>Place of supply</h4>
<p><Lines text={inv.shipAddress || inv.customerAddress} /></p>
          <h4 style={{ marginTop: 14 }}>Tax type</h4><p>{inv.taxMode === 'igst' ? 'IGST (inter-state)' : 'CGST + SGST (same state)'}</p>
        </div>
      </div>

      <div className="inv-items"><div className="tablewrap">
        <table>
          <thead><tr><th style={{ width: 26 }}>#</th><th>Item</th><th>HSN</th><th className="num">Qty</th><th className="num">Rate</th><th className="num">GST%</th><th className="num">Amount</th></tr></thead>
          <tbody>
            {inv.items.map((it, k) => (
              <tr key={k}>
                <td>{k + 1}</td><td>{it.name}</td><td>{it.hsn}</td>
                <td className="num">{it.qty} {it.unit}</td>
                <td className="num">{money(it.rate)}</td><td className="num">{it.gst}%</td>
                <td className="num">{money(r2(it.qty * it.rate))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div></div>

      <div className="inv-foot">
        <div>
          <div className="inv-words"><b>Amount in words:</b><br />{numToWords(inv.grandTotal)}</div>
          {(s.bankAccount || s.bankName) && (
            <div className="inv-bank"><b>Bank details</b><br />
              {s.bankName && <>Bank: {s.bankName}<br /></>}
              {s.bankBranch && <>Branch: {s.bankBranch}<br /></>}
              {s.bankAccount && <>A/c No: {s.bankAccount}<br /></>}
              {s.bankIFSC && <>IFSC: {s.bankIFSC}</>}
            </div>
          )}
          {inv.notes && <div className="inv-bank"><b>Notes</b><br />{inv.notes}</div>}
          {s.terms && <div className="inv-bank"><b>Terms</b><br />{s.terms}</div>}
        </div>
        <div className="inv-totals">
          <div className="totals-row"><span className="muted">Subtotal</span><span>{money(inv.subtotal)}</span></div>
          {inv.discount > 0 && <div className="totals-row"><span className="muted">Discount</span><span>-{money(inv.discount)}</span></div>}
          <div className="totals-row"><span className="muted">Taxable value</span><span>{money(inv.taxable)}</span></div>
          {tax}
          {inv.roundOff !== 0 && <div className="totals-row"><span className="muted">Round off</span><span>{inv.roundOff > 0 ? '+' : ''}{money(inv.roundOff)}</span></div>}
          <div className="totals-row grand"><span>Total</span><span>{money(inv.grandTotal)}</span></div>
          {paid > 0 && <>
            <div className="totals-row"><span className="muted">Received</span><span>{money(paid)}</span></div>
            <div className="totals-row"><b>Balance due</b><b>{money(Math.max(bal, 0))}</b></div>
          </>}
        </div>
      </div>

      <div className="inv-sign">
        <div style={{ width: 210, margin: '0 auto', borderTop: '1px solid var(--ink)', paddingTop: 6 }}>
          Authorised Signatory<br />{s.companyName}
        </div>
      </div>
    </div>
  );
}
