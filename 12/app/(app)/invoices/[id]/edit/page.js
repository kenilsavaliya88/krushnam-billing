'use client';
import { useCallback } from 'react';
import InvoiceForm from '@/components/InvoiceForm';
import { api } from '@/lib/api-client';
import { useLoad } from '@/lib/useLoad';

export default function EditInvoicePage({ params }) {
  const { id } = params;
  const loader = useCallback(() => api('/api/invoices/' + id), [id]);
  const { data, error, loading } = useLoad(loader);
  if (error) return <div className="banner">{error}</div>;
  if (loading || !data) return <div className="empty">Loading…</div>;
  return <InvoiceForm invoice={data} />;
}
