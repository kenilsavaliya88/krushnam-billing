import { getSettings } from '@/lib/settings';
import { nextNumber } from '@/lib/invoiceServer';
import { localISO } from '@/lib/calc';
import { handle, ok } from '@/lib/server';

export const dynamic = 'force-dynamic';

export const GET = handle(async (req) => {
  const date = new URL(req.url).searchParams.get('date') || localISO();
  const settings = await getSettings();
  return ok({ number: await nextNumber(/^\d{4}-\d{2}-\d{2}$/.test(date) ? date : localISO(), settings) });
});
