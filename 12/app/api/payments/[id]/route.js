import { prisma } from '@/lib/db';
import { handle, ok } from '@/lib/server';

export const dynamic = 'force-dynamic';

export const DELETE = handle(async (req, { params }) => {
  await prisma.payment.delete({ where: { id: params.id } });
  return ok({ ok: true });
});
