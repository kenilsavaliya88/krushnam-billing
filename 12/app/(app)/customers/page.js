'use client';
import Link from 'next/link';
import { useCallback, useState } from 'react';
import { api } from '@/lib/api-client';
import { useLoad } from '@/lib/useLoad';
import { useToast } from '@/components/Providers';
import Modal from '@/components/Modal';
import { GSTIN_RE, STATE_LIST, balanceOf } from '@/lib/calc';
import { money } from '@/lib/format';

const BLANK = { id: '', name: '', company: '', gstin: '', state: 'Gujarat', phone: '', email: '', address: '' };

export default function CustomersPage() {
  const toast = useToast();
  const loader = useCallback(async () => {
    const [customers, invoices] = await Promise.all([api('/api/customers'), api('/api/invoices')]);
    return { customers, invoices };
  }, []);
  const { data, error, loading, reload } = useLoad(loader);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    if (!form.name.trim()) return alert('Enter a customer name.');
    const g = form.gstin.trim().toUpperCase();
    if (g && !GSTIN_RE.test(g) && !confirm('GSTIN looks invalid. Save anyway?')) return;
    setSaving(true);
    try {
      const body = { ...form, gstin: g };
      if (form.id) await api('/api/customers/' + form.id, { method: 'PUT', body });
      else await api('/api/customers', { method: 'POST', body });
      toast('Customer saved'); setForm(null); reload();
    } catch (e) { alert(e.message); }
    setSaving(false);
  }
  async function del(c) {
    if (!confirm('Delete "' + c.name + '"? Past invoices are not affected.')) return;
    try { await api('/api/customers/' + c.id, { method: 'DELETE' }); toast('Customer deleted'); reload(); }
    catch (e) { alert(e.message); }
  }
  const upd = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const owed = (c) => (data ? data.invoices.filter((i) => i.customerId === c.id).reduce((s, i) => s + Math.max(balanceOf(i), 0), 0) : 0);

  return (
    <>
      <div className="topbar">
        <div><div className="pagetitle">Customers</div><div className="pagesub">Buyers you invoice, with outstanding balance</div></div>
        <button className="btn" onClick={() => setForm({ ...BLANK })}>+ Add customer</button>
      </div>
      <div className="panel">
        {error ? <div className="banner" style={{ margin: 16 }}>{error}</div>
          : loading && !data ? <div className="empty">Loading…</div>
          : !data.customers.length ? <div className="empty">No customers yet. They are saved automatically when you create an invoice, or add one here.</div>
          : (
            <div className="tablewrap"><table className="rt">
              <thead><tr><th>Name</th><th>GSTIN</th><th>State</th><th>Phone</th><th className="num">Outstanding</th><th></th></tr></thead>
              <tbody>
                {data.customers.map((c) => (
                  <tr key={c.id}>
                    <td className="rt-title"><b>{c.name}</b>{c.company && <div className="hint">{c.company}</div>}</td>
                    <td data-label="GSTIN">{c.gstin || '—'}</td><td data-label="State">{c.state}</td><td data-label="Phone">{c.phone || '—'}</td><td className="num" data-label="Outstanding">{money(owed(c))}</td>
                    <td className="rt-actions"><div className="row-actions">
                      <Link className="link-btn" href={'/invoices?q=' + encodeURIComponent(c.name)}>All bills</Link>
                      <button className="link-btn" onClick={() => setForm({ ...c })}>Edit</button>
                      <button className="link-btn red" onClick={() => del(c)}>Delete</button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )}
      </div>

      {form && (
        <Modal title={form.id ? 'Edit customer' : 'Add customer'} onClose={() => setForm(null)} onSave={save} saveLabel="Save customer" saving={saving}>
          <div className="field full"><label>Customer / contact name</label><input value={form.name} onChange={upd('name')} autoFocus /></div>
          <div className="field full"><label>Company name</label><input value={form.company} onChange={upd('company')} /></div>
          <div className="field"><label>GSTIN</label><input value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })} /></div>
          <div className="field"><label>State</label><select value={form.state} onChange={upd('state')}>{STATE_LIST.map((s) => <option key={s}>{s}</option>)}</select></div>
          <div className="field"><label>Phone</label><input value={form.phone} onChange={upd('phone')} /></div>
          <div className="field"><label>Email</label><input value={form.email} onChange={upd('email')} /></div>
          <div className="field full"><label>Billing address</label><textarea value={form.address} onChange={upd('address')} /></div>
        </Modal>
      )}
    </>
  );
}
