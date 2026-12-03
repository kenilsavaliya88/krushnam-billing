import { SignJWT, jwtVerify } from 'jose';

export const COOKIE = 'kp_session';
const key = () => new TextEncoder().encode(process.env.AUTH_SECRET || '');

export async function signSession(user) {
  return new SignJWT({ u: user })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(key());
}
export async function verifySession(token) {
  try {
    if (!process.env.AUTH_SECRET) return null;
    const { payload } = await jwtVerify(token, key());
    return payload;
  } catch {
    return null;
  }
}
