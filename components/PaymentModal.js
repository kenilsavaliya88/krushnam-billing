'use client';
import { useState } from 'react';
import Modal from './Modal';
import { api } from '@/lib/api-client';
import { balanceOf, paidAmt, localISO, PAY_MODES } from '@/lib/calc';
import { money } from '@/lib/format';

export default function PaymentModal({ invoice, onClose, onSaved }) {
  const bal = Math.max(balanceOf(invoice), 0);
  const [amount, setAmount] = useState(String(bal));
  const [date, setDate] = useState(localISO());
  const [mode, setMode] = useState('Cash');
  const [ref, setRef] = useState('');
  const [saving, setSaving] = useState(false);

  async function save() {
    const a = parseFloat(amount) || 0;
    if (a <= 0) { alert('Enter an amount greater than 0.'); return; }
    if (a > bal + 0.005 && !confirm('This is more than the balance due (' + money(bal) + '). Save anyway?')) return;
    setSaving(true);
    try {
      await api(`/api/invoices/${invoice.id}/payments`, { method: 'POST', body: { amount: a, date, mode, ref } });
      onSaved();
    } catch (e) {
      alert(e.message);
      setSaving(false);
    }
  }

  return (
    <Modal title={'Record payment — ' + invoice.number} onClose={onClose} onSave={save} saveLabel="Save payment" saving={saving}>
      <div className="field full"><div className="hint">Total {money(invoice.grandTotal)} · Received {money(paidAmt(invoice))} · <b>Balance {money(bal)}</b></div></div>
      <div className="field"><label>Amount received (₹)</label><input type="number" step="any" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
      <div className="field"><label>Date</label><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
      <div className="field"><label>Mode</label><select value={mode} onChange={(e) => setMode(e.target.value)}>{PAY_MODES.map((m) => <option key={m}>{m}</option>)}</select></div>
      <div className="field"><label>Reference (UTR / cheque no.)</label><input value={ref} onChange={(e) => setRef(e.target.value)} /></div>
    </Modal>
  );
}
