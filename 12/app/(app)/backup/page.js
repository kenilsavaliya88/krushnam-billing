'use client';
import { useCallback, useRef, useState } from 'react';
import { api } from '@/lib/api-client';
import { useLoad } from '@/lib/useLoad';
import { useToast } from '@/components/Providers';
import { downloadText, invoicesCSV } from '@/lib/format';
import { localISO } from '@/lib/calc';

export default function BackupPage() {
  const toast = useToast();
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const loader = useCallback(async () => {
    const [inv, cust, prod] = await Promise.all([api('/api/invoices'), api('/api/customers'), api('/api/products')]);
    return { inv, cust, prod };
  }, []);
  const { data, error, loading, reload } = useLoad(loader);

  function restore(file) {
    const rd = new FileReader();
    rd.onload = async () => {
      try {
        const d = JSON.parse(rd.result);
        if (!d || !Array.isArray(d.invoices) || !d.settings) throw new Error('This does not look like a Krushnam billing backup file.');
        const msg = `Restore backup with ${d.invoices.length} invoices?\n\nThis REPLACES ALL data currently in the database (${data ? data.inv.length : '?'} invoices). Download a backup first if you are unsure.`;
        if (!confirm(msg)) return;
        setBusy(true);
        const r = await api('/api/backup/restore', { method: 'POST', body: d });
        toast(`Restored ${r.invoices} invoices`);
        reload();
      } catch (e) { alert('Could not restore: ' + e.message); }
      setBusy(false);
    };
    rd.readAsText(file);
  }
  async function exportCsv() {
    const inv = await api('/api/invoices');
    downloadText('krushnam-all-bills-' + localISO() + '.csv', invoicesCSV([...inv].reverse()), 'text/csv');
  }

  return (
    <>
      <div className="topbar"><div><div className="pagetitle">Data &amp; Backup</div>
        <div className="pagesub">{loading && !data ? 'Loading…' : error ? error : `${data.inv.length} invoices · ${data.cust.length} customers · ${data.prod.length} products`}</div></div></div>

      <div className="banner ok"><span><b>✓ Your data is stored in a cloud PostgreSQL database</b>, not in this browser or PC. If your computer crashes, just sign in from any other device and all bills are there.</span></div>

      <div className="panel"><div className="panel-head">1. Download a backup file</div><div className="panel-body">
        <p style={{ marginTop: 0 }}>One file with everything (bills, payments, customers, products, settings). Keep a copy on a pen drive or Google Drive once a week — it is your extra safety net.</p>
        <div className="flexbar">
          <a className="btn" href="/api/backup" download>Download backup file</a>
          <button className="btn secondary" onClick={exportCsv}>Download all bills as Excel/CSV</button>
        </div></div></div>

      <div className="panel"><div className="panel-head">2. Restore / import</div><div className="panel-body">
        <p style={{ marginTop: 0 }}>Pick a backup file made by this software <b>or by the earlier single-file HTML version</b> (use this once to move your old bills here). <b>This replaces everything currently in the database.</b></p>
        <input ref={fileRef} type="file" accept=".json,application/json" style={{ display: 'none' }}
          onChange={(e) => { const f = e.target.files[0]; e.target.value = ''; if (f) restore(f); }} />
        <button className="btn secondary" disabled={busy} onClick={() => fileRef.current.click()}>{busy ? 'Restoring…' : 'Restore from backup file…'}</button></div></div>

      <div className="panel"><div className="panel-head">If something goes wrong</div><div className="panel-body"><ol>
        <li><b>PC crashed / new computer:</b> open your website address, sign in — everything is already there.</li>
        <li><b>Deleted a bill by mistake:</b> restore your latest backup file, or use the database provider’s point-in-time restore (Neon keeps recent history on its dashboard).</li>
        <li><b>Website not opening:</b> your data is safe in the database; check the Vercel dashboard for errors.</li></ol></div></div>
    </>
  );
}
