'use client';
import { useEffect, useState } from 'react';
import InvoiceForm from '@/components/InvoiceForm';

export default function NewInvoicePage() {
  const [cloneId, setCloneId] = useState(undefined);
  useEffect(() => {
    setCloneId(new URLSearchParams(window.location.search).get('from') || null);
  }, []);
  if (cloneId === undefined) return <div className="empty">Loading…</div>;
  return <InvoiceForm cloneId={cloneId || undefined} />;
}
