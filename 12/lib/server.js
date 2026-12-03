import { NextResponse } from 'next/server';

export class HttpError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}
export const ok = (data, status = 200) => NextResponse.json(data, { status });
export const fail = (message, status = 400) => NextResponse.json({ error: message }, { status });

// Wraps a route handler so errors become clean JSON responses.
export function handle(fn) {
  return async (req, ctx) => {
    try {
      return await fn(req, ctx);
    } catch (e) {
      if (e instanceof HttpError) return fail(e.message, e.status);
      if (e && e.code === 'P2002') return fail('That value already exists (for example a duplicate invoice number).', 409);
      if (e && e.code === 'P2025') return fail('Record not found.', 404);
      console.error(e);
      return fail((e && e.message) || 'Server error', 500);
    }
  };
}
export async function readJson(req) {
  try { return await req.json(); } catch { throw new HttpError('Invalid request body'); }
}
export const str = (v) => (v == null ? '' : String(v)).trim();
export const num = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
