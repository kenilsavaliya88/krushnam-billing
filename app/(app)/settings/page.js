'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api-client';
import { useLoad } from '@/lib/useLoad';
import { useToast } from '@/components/Providers';
import { GSTIN_RE, STATE_LIST } from '@/lib/calc';

export default function SettingsPage() {
  const toast = useToast();
  const loader = useCallback(() => api('/api/settings'), []);
  const { data, error, loading } = useLoad(loader);
  const [s, setS] = useState(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (data) setS({ ...data, dueDays: String(data.dueDays) }); }, [data]);

  if (error) return <div className="banner">{error}</div>;
  if (loading || !s) return <div className="empty">Loading…</div>;
  const upd = (k) => (e) => setS({ ...s, [k]: e.target.value });

  async function save() {
    const g = s.gstin.trim().toUpperCase();
    if (g && !GSTIN_RE.test(g) && !confirm('Your GSTIN looks invalid. Save anyway?')) return;
    setSaving(true);
    try { await api('/api/settings', { method: 'PUT', body: { ...s, gstin: g } }); toast('Settings saved'); }
    catch (e) { alert(e.message); }
    setSaving(false);
  }

  return (
    <>
      <div className="topbar"><div><div className="pagetitle">Settings</div><div className="pagesub">Company and invoice details</div></div></div>
      <div className="panel">
        <div className="panel-head">Company details</div>
        <div className="form-grid">
          <div className="field full"><label>Company name</label><input value={s.companyName} onChange={upd('companyName')} /></div>
          <div className="field full"><label>Address</label><textarea value={s.address} onChange={upd('address')} /></div>
          <div className="field"><label>State (decides CGST/SGST vs IGST)</label><select value={s.state} onChange={upd('state')}>{STATE_LIST.map((x) => <option key={x}>{x}</option>)}</select></div>
          <div className="field"><label>Your GSTIN</label><input value={s.gstin} placeholder="24AAAAA0000A1Z5" onChange={(e) => setS({ ...s, gstin: e.target.value.toUpperCase() })} /></div>
          <div className="field"><label>Phone</label><input value={s.phone} onChange={upd('phone')} /></div>
          <div className="field"><label>Email</label><input value={s.email} onChange={upd('email')} /></div>
          <div className="field full"><label>Contact person</label><input value={s.contact} onChange={upd('contact')} /></div>
          <div className="field"><label>Invoice number prefix</label><input value={s.invoicePrefix} onChange={upd('invoicePrefix')} /></div>
          <div className="field"><label>Default payment terms (days, 0 = none)</label><input type="number" min="0" value={s.dueDays} onChange={upd('dueDays')} /></div>
        </div>
        <div className="panel-head" style={{ borderTop: '1px solid var(--border)' }}>Bank details (printed on invoice)</div>
        <div className="form-grid">
          <div className="field"><label>Bank name</label><input value={s.bankName} onChange={upd('bankName')} /></div>
          <div className="field"><label>Branch</label><input value={s.bankBranch} onChange={upd('bankBranch')} /></div>
          <div className="field"><label>Account number</label><input value={s.bankAccount} onChange={upd('bankAccount')} /></div>
          <div className="field"><label>IFSC</label><input value={s.bankIFSC} onChange={upd('bankIFSC')} /></div>
        </div>
        <div className="panel-head" style={{ borderTop: '1px solid var(--border)' }}>Terms &amp; conditions</div>
        <div className="form-grid"><div className="field full"><textarea style={{ minHeight: 80 }} value={s.terms} onChange={upd('terms')} /></div></div>
        <div className="modal-foot"><button className="btn" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save settings'}</button></div>
      </div>
    </>
  );
}
