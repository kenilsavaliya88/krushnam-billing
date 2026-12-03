import { prisma } from '@/lib/db';
import { getSettings } from '@/lib/settings';
import { handle, ok, readJson, str } from '@/lib/server';

export const dynamic = 'force-dynamic';

export const GET = handle(async () => ok(await getSettings()));

export const PUT = handle(async (req) => {
  const b = await readJson(req);
  await getSettings();
  const data = {
    companyName: str(b.companyName) || 'Company',
    address: str(b.address),
    state: str(b.state) || 'Gujarat',
    phone: str(b.phone),
    email: str(b.email),
    contact: str(b.contact),
    gstin: str(b.gstin).toUpperCase(),
    bankName: str(b.bankName),
    bankBranch: str(b.bankBranch),
    bankAccount: str(b.bankAccount),
    bankIFSC: str(b.bankIFSC).toUpperCase(),
    invoicePrefix: str(b.invoicePrefix) || 'INV',
    dueDays: Math.max(0, parseInt(b.dueDays, 10) || 0),
    terms: str(b.terms),
  };
  return ok(await prisma.setting.update({ where: { id: 1 }, data }));
});
