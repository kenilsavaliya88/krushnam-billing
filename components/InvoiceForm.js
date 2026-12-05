'use client';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api-client';
import { useToast } from './Providers';
import { GSTIN_RE, STATE_LIST, computeTotals, localISO, addDays, r2 } from '@/lib/calc';
import { money } from '@/lib/format';

const blankLine = () => ({ productId: '', name: '', hsn: '3923', unit: 'Pcs', qty: '1', rate: '0', gst: '18' });

// `invoice`  -> edit that invoice
// `cloneId`  -> start a new invoice copied from an existing one
export default function InvoiceForm({ invoice, cloneId }) {
  const router = useRouter();
  const toast = useToast();
  const [refs, setRefs] = useState(null);
  const [draft, setDraft] = useState(null);
  const [autoNumber, setAutoNumber] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    (async () => {
      const [settings, products, customers] = await Promise.all([api('/api/settings'), api('/api/products'), api('/api/customers')]);
      if (!alive) return;
      setRefs({ settings, products, customers });

      if (invoice) {
       setDraft({ ...invoice, items: invoice.items.map((x) => ({ ...x })), saveCustomer: false, sameShip: !invoice.shipAddress });
        return;
      }
      const date = localISO();
      const { number } = await api('/api/invoices/next-number?date=' + date);
      if (!alive) return;
      setAutoNumber(number);
      const base = {
        number, date, dueDate: settings.dueDays ? addDays(date, settings.dueDays) : '',
customerId: '', customerName: '', customerCompany: '', customerAddress: '', shipAddress: '', sameShip: true, customerState: settings.state,        customerGSTIN: '', customerPhone: '', poNo: '', vehicleNo: '', transport: '',
        items: [blankLine()], discount: '0', notes: '', saveCustomer: true,
      };
      if (cloneId) {
        const src = await api('/api/invoices/' + cloneId);
        Object.assign(base, {
          customerId: src.customerId, customerName: src.customerName, customerCompany: src.customerCompany,
customerAddress: src.customerAddress, shipAddress: src.shipAddress || '', sameShip: !src.shipAddress, customerState: src.customerState,          customerPhone: src.customerPhone, poNo: '', vehicleNo: src.vehicleNo, transport: src.transport,
          items: src.items.map((x) => ({ ...x })), discount: String(src.discount || 0), notes: src.notes,
          saveCustomer: false,
        });
      }
      setDraft(base);
    })().catch((e) => alive && setError(e.message));
    return () => { alive = false; };
  }, [invoice, cloneId]);

  const totals = useMemo(() => {
    if (!draft || !refs) return null;
    return computeTotals({ items: draft.items, discount: draft.discount, customerState: draft.customerState }, refs.settings.state);
  }, [draft, refs]);

  if (error) return <div className="banner">{error}</div>;
  if (!draft || !refs || !totals) return <div className="empty">Loading…</div>;

  const set = (k, v) => setDraft((d) => ({ ...d, [k]: v }));
  const setLine = (idx, patch) => setDraft((d) => ({ ...d, items: d.items.map((it, i) => (i === idx ? { ...it, ...patch } : it)) }));

  async function onDate(v) {
    const wasAuto = draft.number === autoNumber;
    set('date', v);
    if (wasAuto && v && !invoice) {
      try {
        const { number } = await api('/api/invoices/next-number?date=' + v);
        setAutoNumber(number);
        setDraft((d) => (d.number === autoNumber ? { ...d, number } : d));
      } catch { /* keep old number; server re-checks on save */ }
    }
  }
  function pickCustomer(id) {
    const c = refs.customers.find((x) => x.id === id);
    if (!c) { set('customerId', ''); return; }
    setDraft((d) => ({
      ...d, customerId: c.id, customerName: c.name, customerCompany: c.company || '', customerAddress: c.address || '',
      customerState: c.state || refs.settings.state, customerGSTIN: c.gstin || '', customerPhone: c.phone || '',
    }));
  }
  function pickProduct(idx, id) {
    const p = refs.products.find((x) => x.id === id);
    if (p) setLine(idx, { productId: p.id, name: p.name, hsn: p.hsn, unit: p.unit, rate: String(p.rate), gst: String(p.gst) });
    else setLine(idx, { productId: '', name: '' });
  }

  async function save() {
    const lines = draft.items.filter((it) => (it.name || '').trim() || it.productId);
    if (!draft.customerName.trim()) return alert('Please enter the customer name.');
    if (!lines.length) return alert('Add at least one item.');
    if (lines.some((it) => !(Number(it.qty) > 0))) return alert('Quantity must be greater than 0 for every item.');
    if (!draft.number.trim()) return alert('Invoice number cannot be empty.');
    for (const p of refs.products) {
      if (!p.trackStock) continue;
      const back = invoice ? invoice.items.filter((x) => x.productId === p.id && x.stockDeducted).reduce((a, x) => a + (Number(x.qty) || 0), 0) : 0;
      const used = lines.filter((x) => x.productId === p.id).reduce((a, x) => a + (Number(x.qty) || 0), 0);
      if (used > p.stock + back) return alert(`Not enough stock for "${p.name}". Available: ${p.stock + back}, on this invoice: ${used}.`);
    }
    if (lines.some((it) => !(Number(it.rate) > 0)) && !confirm('Some items have a rate of ₹0. Save anyway?')) return;
    const g = (draft.customerGSTIN || '').trim();
    if (g && !GSTIN_RE.test(g) && !confirm('The customer GSTIN looks invalid (should be 15 characters, like 24AAAAA0000A1Z5). Save anyway?')) return;

    setSaving(true);
    try {
const body = { ...draft, items: lines, customerGSTIN: g, shipAddress: draft.sameShip ? '' : draft.shipAddress };      const saved = invoice
        ? await api('/api/invoices/' + invoice.id, { method: 'PUT', body })
        : await api('/api/invoices', { method: 'POST', body });
      toast('Invoice saved');
      router.push('/invoices/' + saved.id);
    } catch (e) {
      alert(e.message);
      setSaving(false);
    }
  }
  function cancel() {
    if (!confirm('Discard this invoice?')) return;
    router.push(invoice ? '/invoices/' + invoice.id : '/');
  }

  const t = totals;
  return (
    <>
      <div className="topbar">
        <div><div className="pagetitle">{invoice ? 'Edit Invoice' : 'New Invoice'}</div><div className="pagesub">{draft.number}</div></div>
        <div className="flexbar">
          <button className="btn secondary" onClick={cancel}>Cancel</button>
          <button className="btn" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save Invoice'}</button>
        </div>
      </div>

      <div className="inv-layout has-savebar">
        <div>
          <div className="panel">
            <div className="panel-head">Invoice details</div>
            <div className="form-grid">
              <div className="field"><label>Invoice number</label><input value={draft.number} onChange={(e) => set('number', e.target.value)} /></div>
              <div className="field"><label>Invoice date</label><input type="date" value={draft.date} onChange={(e) => onDate(e.target.value)} /></div>
              <div className="field"><label>Due date</label><input type="date" value={draft.dueDate} onChange={(e) => set('dueDate', e.target.value)} /></div>
              <div className="field"><label>Customer PO number (optional)</label><input value={draft.poNo} onChange={(e) => set('poNo', e.target.value)} /></div>
              <div className="field"><label>Vehicle number (optional)</label><input value={draft.vehicleNo} onChange={(e) => set('vehicleNo', e.target.value)} /></div>
              <div className="field"><label>Transport (optional)</label><input value={draft.transport} onChange={(e) => set('transport', e.target.value)} /></div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">Customer</div>
            <div className="form-grid">
              <div className="field full"><label>Choose saved customer</label>
                <select value={draft.customerId} onChange={(e) => pickCustomer(e.target.value)}>
                  <option value="">— New / one-off customer —</option>
                  {refs.customers.map((c) => <option key={c.id} value={c.id}>{c.name}{c.company ? ' — ' + c.company : ''}</option>)}
                </select></div>
              <div className="field full"><label>Customer / contact name</label><input value={draft.customerName} onChange={(e) => set('customerName', e.target.value)} /></div>
              <div className="field full"><label>Company name</label><input value={draft.customerCompany} onChange={(e) => set('customerCompany', e.target.value)} /></div>
              <div className="field"><label>State</label>
                <select value={draft.customerState} onChange={(e) => set('customerState', e.target.value)}>{STATE_LIST.map((s) => <option key={s}>{s}</option>)}</select></div>
              <div className="field"><label>GSTIN</label><input value={draft.customerGSTIN} placeholder="24AAAAA0000A1Z5" onChange={(e) => set('customerGSTIN', e.target.value.toUpperCase())} /></div>
              <div className="field"><label>Phone</label><input value={draft.customerPhone} onChange={(e) => set('customerPhone', e.target.value)} /></div>
              <div className="field full"><label>Billing address</label><textarea value={draft.customerAddress} onChange={(e) => set('customerAddress', e.target.value)} /></div>
              <label className="check full"><input type="checkbox" checked={!!draft.sameShip} onChange={(e) => set('sameShip', e.target.checked)} /> Place of supply address is the same as the billing address</label>
{!draft.sameShip && <div className="field full"><label>Place of supply address</label><textarea value={draft.shipAddress || ''} placeholder="Delivery / supply address" onChange={(e) => set('shipAddress', e.target.value)} /></div>}
              {!draft.customerId && !invoice && (
                <label className="check full"><input type="checkbox" checked={!!draft.saveCustomer} onChange={(e) => set('saveCustomer', e.target.checked)} /> Save this customer for next time</label>
              )}
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">Line items</div>
            <div className="tablewrap">
              <table className="line-table" style={{ minWidth: 640 }}>
                <thead><tr><th style={{ width: '24%' }}>Product</th><th>HSN</th><th style={{ width: '9%' }}>Qty</th><th style={{ width: '8%' }}>Unit</th><th style={{ width: '13%' }}>Rate (₹)</th><th style={{ width: '8%' }}>GST%</th><th className="num">Amount</th><th></th></tr></thead>
                <tbody>
                  {draft.items.map((it, k) => (
                    <tr key={k}>
                      <td className="lt-product">
                        <select value={it.productId || ''} onChange={(e) => pickProduct(k, e.target.value)}>
                          <option value="">Custom item</option>
                          {refs.products.map((p) => <option key={p.id} value={p.id}>{p.name}{p.trackStock ? ` (stock: ${p.stock})` : ''}</option>)}
                        </select>
                        {(() => {
                          const p = it.productId && refs.products.find((x) => x.id === it.productId);
                          if (!p || !p.trackStock) return null;
                          // when editing, this invoice's own earlier quantity is already out of stock
                          const back = invoice ? invoice.items.filter((x) => x.productId === p.id && x.stockDeducted).reduce((a, x) => a + (Number(x.qty) || 0), 0) : 0;
                          const used = draft.items.filter((x) => x.productId === p.id).reduce((a, x) => a + (Number(x.qty) || 0), 0);
                          const left = p.stock + back - used;
                          return <div className="hint" style={{ marginTop: 4, color: left < 0 ? 'var(--danger)' : undefined, fontWeight: left < 0 ? 700 : 400 }}>
                            {left < 0 ? `Only ${p.stock + back} in stock — short by ${-left}` : `Stock after this invoice: ${left}`}
                          </div>;
                        })()}
                        {!it.productId && <input placeholder="Item name" value={it.name} onChange={(e) => setLine(k, { name: e.target.value })} style={{ marginTop: 6 }} />}
                      </td>
                      <td data-label="HSN"><input value={it.hsn} onChange={(e) => setLine(k, { hsn: e.target.value })} /></td>
                      <td data-label="Qty"><input type="number" inputMode="decimal" min="0" step="any" value={it.qty} onChange={(e) => setLine(k, { qty: e.target.value })} /></td>
                      <td data-label="Unit"><input value={it.unit} onChange={(e) => setLine(k, { unit: e.target.value })} /></td>
                      <td data-label="Rate (₹)"><input type="number" inputMode="decimal" min="0" step="any" value={it.rate} onChange={(e) => setLine(k, { rate: e.target.value })} /></td>
                      <td data-label="GST %"><input type="number" inputMode="decimal" min="0" step="any" value={it.gst} onChange={(e) => setLine(k, { gst: e.target.value })} /></td>
                      <td className="num lt-amount" data-label="Amount">{money(r2((Number(it.qty) || 0) * (Number(it.rate) || 0)))}</td>
                      <td className="lt-rm"><button className="rm-line" aria-label="Remove line" title="Remove line" onClick={() => setDraft((d) => ({ ...d, items: d.items.length > 1 ? d.items.filter((_, i) => i !== k) : [blankLine()] }))}>&times;</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button className="btn secondary sm add-line-btn" onClick={() => setDraft((d) => ({ ...d, items: [...d.items, blankLine()] }))}>+ Add line</button>
          </div>
        </div>

        <div>
          <div className="panel" style={{ position: 'sticky', top: 20 }}>
            <div className="panel-head">Summary</div>
            <div className="form-grid" style={{ gridTemplateColumns: '1fr' }}>
              <div className="field"><label>Discount (₹) — reduces taxable value</label><input type="number" min="0" step="any" value={draft.discount} onChange={(e) => set('discount', e.target.value)} /></div>
              <div className="field"><label>Notes (printed on invoice)</label><textarea value={draft.notes} onChange={(e) => set('notes', e.target.value)} /></div>
            </div>
            <div className="totals-box">
              <div className="totals-row"><span className="muted">Subtotal</span><span>{money(t.subtotal)}</span></div>
              {t.discount > 0 && <>
                <div className="totals-row"><span className="muted">Discount</span><span>-{money(t.discount)}</span></div>
                <div className="totals-row"><span className="muted">Taxable value</span><span>{money(t.taxable)}</span></div>
              </>}
              {t.taxMode === 'igst'
                ? <div className="totals-row"><span className="muted">IGST</span><span>{money(t.taxTotal)}</span></div>
                : <>
                    <div className="totals-row"><span className="muted">CGST</span><span>{money(t.taxTotal / 2)}</span></div>
                    <div className="totals-row"><span className="muted">SGST</span><span>{money(t.taxTotal / 2)}</span></div>
                  </>}
              {t.roundOff !== 0 && <div className="totals-row"><span className="muted">Round off</span><span>{t.roundOff > 0 ? '+' : ''}{money(t.roundOff)}</span></div>}
              <div className="totals-row grand"><span>Total</span><span>{money(t.grandTotal)}</span></div>
              <div className="hint" style={{ marginTop: 8 }}>{t.taxMode === 'igst' ? 'Other state → IGST applies.' : 'Same state as your company → CGST + SGST applies.'}</div>
            </div>
          </div>
        </div>
      </div>
      <div className="mobile-savebar no-print">
        <div><div className="hint">Total</div><b>{money(t.grandTotal)}</b></div>
        <button className="btn secondary" onClick={cancel}>Cancel</button>
        <button className="btn" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
      </div>
    </>
  );
}
