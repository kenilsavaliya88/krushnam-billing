import { prisma } from '@/lib/db';
import { handle, ok, readJson, str, HttpError } from '@/lib/server';

export const dynamic = 'force-dynamic';

export const PUT = handle(async (req, { params }) => {
  const b = await readJson(req);
  if (!str(b.name)) throw new HttpError('Customer name is required.');
  const c = await prisma.customer.update({
    where: { id: params.id },
    data: {
      name: str(b.name), company: str(b.company), gstin: str(b.gstin).toUpperCase(),
      state: str(b.state) || 'Gujarat', phone: str(b.phone), email: str(b.email), address: str(b.address),
    },
  });
  return ok(c);
});

export const DELETE = handle(async (req, { params }) => {
  await prisma.customer.delete({ where: { id: params.id } });
  return ok({ ok: true });
});
