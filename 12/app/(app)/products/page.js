'use client';
import { useCallback, useState } from 'react';
import { api } from '@/lib/api-client';
import { useLoad } from '@/lib/useLoad';
import { useToast } from '@/components/Providers';
import Modal from '@/components/Modal';
import { money } from '@/lib/format';
import { localISO } from '@/lib/calc';

const BLANK = { id: '', name: '', hsn: '3923', unit: 'Pcs', rate: '0', gst: '18', note: '', openingStock: '', lowStock: '0' };
const TYPE_LABEL = { IN: 'Stock added', OUT: 'Stock removed', SET: 'Stock corrected', SALE: 'Sold (invoice)', SALE_REVERSAL: 'Returned to stock' };
const nf = (n) => Number(n || 0).toLocaleString('en-IN');

export default function ProductsPage() {
  const toast = useToast();
  const loader = useCallback(() => api('/api/products'), []);
  const { data, error, loading, reload } = useLoad(loader);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [stockForm, setStockForm] = useState(null);
  const [history, setHistory] = useState(null);

  async function save() {
    if (!form.name.trim()) return alert('Enter a product name.');
    setSaving(true);
    try {
      if (form.id) await api('/api/products/' + form.id, { method: 'PUT', body: form });
      else await api('/api/products', { method: 'POST', body: form });
      toast('Product saved'); setForm(null); reload();
    } catch (e) { alert(e.message); }
    setSaving(false);
  }
  async function del(p) {
    if (!confirm('Delete "' + p.name + '"? Past invoices are not affected.')) return;
    try { await api('/api/products/' + p.id, { method: 'DELETE' }); toast('Product deleted'); reload(); }
    catch (e) { alert(e.message); }
  }
  async function saveStock() {
    const q = Number(stockForm.qty);
    if (!(q >= 0) || (stockForm.mode !== 'set' && q <= 0)) return alert('Enter a valid quantity.');
    setSaving(true);
    try {
      await api('/api/products/' + stockForm.p.id + '/stock', { method: 'POST', body: stockForm });
      toast('Stock updated'); setStockForm(null); reload();
    } catch (e) { alert(e.message); }
    setSaving(false);
  }
  async function openHistory(p) {
    setHistory({ p, rows: null });
    try { setHistory({ p, rows: await api('/api/products/' + p.id + '/stock') }); }
    catch (e) { alert(e.message); setHistory(null); }
  }
  const upd = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const updS = (k) => (e) => setStockForm({ ...stockForm, [k]: e.target.value });

  const stockCell = (p) => {
    if (!p.trackStock) return <span className="hint">Not tracked</span>;
    const out = p.stock <= 0, low = !out && p.lowStock > 0 && p.stock <= p.lowStock;
    return (
      <span>
        <b style={{ color: out ? 'var(--danger)' : low ? '#8A5417' : undefined }}>{nf(p.stock)}</b> <span className="hint">{p.unit}</span>
        {out && <span className="pill unpaid" style={{ marginLeft: 6 }}>Out of stock</span>}
        {low && <span className="pill partial" style={{ marginLeft: 6 }}>Low</span>}
      </span>
    );
  };

  return (
    <>
      <div className="topbar">
        <div><div className="pagetitle">Products &amp; Stock</div><div className="pagesub">Your bottle catalog, prices and stock in hand</div></div>
        <button className="btn" onClick={() => setForm({ ...BLANK })}>+ Add product</button>
      </div>
      <div className="panel">
        {error ? <div className="banner" style={{ margin: 16 }}>{error}</div>
          : loading && !data ? <div className="empty">Loading…</div>
          : !data.length ? <div className="empty">No products yet.</div>
          : (
            <div className="tablewrap"><table className="rt">
              <thead><tr><th>Product</th><th>HSN</th><th className="num">Default rate</th><th className="num">GST %</th><th className="num">In stock</th><th></th></tr></thead>
              <tbody>
                {data.map((p) => (
                  <tr key={p.id}>
                    <td className="rt-title"><b>{p.name}</b>{p.note && <div className="hint">{p.note}</div>}</td><td data-label="HSN">{p.hsn}</td>
                    <td className="num" data-label="Default rate">{money(p.rate)}</td><td className="num" data-label="GST %">{p.gst}%</td>
                    <td className="num" data-label="In stock">{stockCell(p)}</td>
                    <td className="rt-actions"><div className="row-actions">
                      <button className="link-btn" onClick={() => setStockForm({ p, mode: 'add', qty: '', note: '', date: localISO() })}>+ Stock</button>
                      <button className="link-btn" onClick={() => openHistory(p)}>History</button>
                      <button className="link-btn" onClick={() => setForm({ ...p, rate: String(p.rate), gst: String(p.gst), lowStock: String(p.lowStock || 0) })}>Edit</button>
                      <button className="link-btn red" onClick={() => del(p)}>Delete</button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )}
      </div>

      {form && (
        <Modal title={form.id ? 'Edit product' : 'Add product'} onClose={() => setForm(null)} onSave={save} saveLabel="Save product" saving={saving}>
          <div className="field full"><label>Product name</label><input value={form.name} onChange={upd('name')} autoFocus /></div>
          <div className="field"><label>HSN code</label><input value={form.hsn} onChange={upd('hsn')} /></div>
          <div className="field"><label>Unit</label><input value={form.unit} onChange={upd('unit')} /></div>
          <div className="field"><label>Default rate (₹)</label><input type="number" step="any" value={form.rate} onChange={upd('rate')} /></div>
          <div className="field"><label>GST %</label><input type="number" step="any" value={form.gst} onChange={upd('gst')} /></div>
          {!form.id && <div className="field"><label>Opening stock (optional)</label><input type="number" min="0" step="any" value={form.openingStock} onChange={upd('openingStock')} placeholder="e.g. 10000" /></div>}
          <div className="field"><label>Low-stock alert at (optional)</label><input type="number" min="0" step="any" value={form.lowStock} onChange={upd('lowStock')} /></div>
          <div className="field full"><label>Note (optional)</label><input value={form.note} onChange={upd('note')} /></div>
          {form.id && <div className="hint full">To change the stock quantity use the “+ Stock” button, so it is recorded in the history.</div>}
        </Modal>
      )}

      {stockForm && (
        <Modal title={'Stock — ' + stockForm.p.name} onClose={() => setStockForm(null)} onSave={saveStock} saveLabel="Update stock" saving={saving}>
          <div className="hint full">Currently in stock: <b>{stockForm.p.trackStock ? nf(stockForm.p.stock) : 0} {stockForm.p.unit}</b></div>
          <div className="field full"><label>What do you want to do?</label>
            <select value={stockForm.mode} onChange={updS('mode')}>
              <option value="add">Add stock (new purchase / production)</option>
              <option value="remove">Remove stock (damaged / lost)</option>
              <option value="set">Set exact count (after physical counting)</option>
            </select></div>
          <div className="field"><label>{stockForm.mode === 'set' ? 'Correct quantity' : 'Quantity'} ({stockForm.p.unit})</label>
            <input type="number" min="0" step="any" value={stockForm.qty} onChange={updS('qty')} autoFocus /></div>
          <div className="field"><label>Date</label><input type="date" value={stockForm.date} onChange={updS('date')} /></div>
          <div className="field full"><label>Note (optional)</label><input value={stockForm.note} onChange={updS('note')} placeholder="e.g. Received from production batch 12" /></div>
        </Modal>
      )}

      {history && (
        <div className="modal-backdrop" onClick={() => setHistory(null)}>
          <div className="modal wide" style={{ maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-head"><span>Stock history — {history.p.name}</span><button onClick={() => setHistory(null)} aria-label="Close">&times;</button></div>
            <div className="tablewrap" style={{ maxHeight: '60vh', overflow: 'auto' }}>
              {!history.rows ? <div className="empty">Loading…</div> : !history.rows.length ? <div className="empty">No stock movements yet.</div> : (
                <table className="rt">
                  <thead><tr><th>Date</th><th>What happened</th><th className="num">Qty</th><th className="num">Balance</th></tr></thead>
                  <tbody>
                    {history.rows.map((m) => (
                      <tr key={m.id}>
                        <td className="rt-title">{m.date}</td>
                        <td data-label="What happened">{TYPE_LABEL[m.type] || m.type}{m.ref && <> · <b>{m.ref}</b></>}{m.note && <div className="hint">{m.note}</div>}</td>
                        <td className="num" data-label="Qty" style={{ color: m.qty < 0 ? 'var(--danger)' : 'var(--primary-dark)', fontWeight: 700 }}>{m.qty > 0 ? '+' : ''}{nf(m.qty)}</td>
                        <td className="num" data-label="Balance">{nf(m.balance)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
