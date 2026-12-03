import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSettings } from '@/lib/settings';
import { localISO } from '@/lib/calc';
import { handle } from '@/lib/server';

export const dynamic = 'force-dynamic';

// Full export of everything — the file can be restored on the Backup page.
export const GET = handle(async () => {
  const settings = await getSettings();
  const [products, customers, invoices, stockMovements] = await Promise.all([
    prisma.product.findMany({ orderBy: { createdAt: 'asc' } }),
    prisma.customer.findMany({ orderBy: { createdAt: 'asc' } }),
    prisma.invoice.findMany({ include: { payments: { orderBy: { createdAt: 'asc' } } }, orderBy: [{ date: 'asc' }, { createdAt: 'asc' }] }),
    prisma.stockMovement.findMany({ orderBy: { createdAt: 'asc' } }),
  ]);
  const payload = { app: 'krushnam-billing', version: 4, exportedAt: new Date().toISOString(), settings, products, customers, invoices, stockMovements };
  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="krushnam-backup-${localISO()}.json"`,
      'Cache-Control': 'no-store',
    },
  });
});
