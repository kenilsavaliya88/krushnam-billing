import { prisma } from '@/lib/db';
import { handle, ok, readJson, str, HttpError } from '@/lib/server';

export const dynamic = 'force-dynamic';

export const GET = handle(async () => ok(await prisma.customer.findMany({ orderBy: { createdAt: 'asc' } })));

export const POST = handle(async (req) => {
  const b = await readJson(req);
  if (!str(b.name)) throw new HttpError('Customer name is required.');
  const c = await prisma.customer.create({
    data: {
      name: str(b.name), company: str(b.company), gstin: str(b.gstin).toUpperCase(),
      state: str(b.state) || 'Gujarat', phone: str(b.phone), email: str(b.email), address: str(b.address),
    },
  });
  return ok(c, 201);
});
