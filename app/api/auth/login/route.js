import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { signSession, COOKIE } from '@/lib/auth';

export const dynamic = 'force-dynamic';

function same(a, b) {
  const A = crypto.createHash('sha256').update(String(a)).digest();
  const B = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(A, B);
}

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const U = process.env.ADMIN_USER, P = process.env.ADMIN_PASSWORD;
  if (!U || !P || !process.env.AUTH_SECRET) {
    return NextResponse.json({ error: 'Server is not configured. Set ADMIN_USER, ADMIN_PASSWORD and AUTH_SECRET.' }, { status: 500 });
  }
  const userOk = same(body.username || '', U);
  const passOk = same(body.password || '', P);
  if (!(userOk && passOk)) {
    await new Promise((r) => setTimeout(r, 800)); // slows down password guessing
    return NextResponse.json({ error: 'Wrong username or password.' }, { status: 401 });
  }
  const token = await signSession(U);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 3600,
  });
  return res;
}
