import { SignJWT, jwtVerify } from 'jose';
import { getJwtSecret, getSessionTtlSeconds } from './config';
import type { DbClaims } from './pool';

/**
 * Token sesi (JWT HS256) yang disimpan di cookie httpOnly.
 * `aud` dibedakan agar token sesi tidak bisa dipakai sebagai token URL storage & sebaliknya.
 */
const AUD_SESSION = 'authenticated';
const AUD_STORAGE = 'storage-sign';

export interface SessionTokenPayload extends DbClaims {
  sub: string;
  email: string;
  iat: number;
  exp: number;
}

export async function signSessionToken(user: {
  id: string;
  email: string;
  user_metadata?: Record<string, any>;
  app_metadata?: Record<string, any>;
}): Promise<{ token: string; expiresAt: number }> {
  const ttl = getSessionTtlSeconds();
  const now = Math.floor(Date.now() / 1000);
  const token = await new SignJWT({
    email: user.email,
    role: 'authenticated',
    user_metadata: user.user_metadata || {},
    app_metadata: user.app_metadata || {},
  })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(user.id)
    .setAudience(AUD_SESSION)
    .setIssuedAt(now)
    .setExpirationTime(now + ttl)
    .sign(getJwtSecret());
  return { token, expiresAt: now + ttl };
}

export async function verifySessionToken(token: string | undefined | null): Promise<SessionTokenPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getJwtSecret(), {
      algorithms: ['HS256'],
      audience: AUD_SESSION,
    });
    if (!payload.sub || !payload.exp || !payload.iat) return null;
    return payload as unknown as SessionTokenPayload;
  } catch {
    return null;
  }
}

export async function signStorageToken(bucket: string, name: string, expiresInSeconds: number): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({ b: bucket, n: name })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setAudience(AUD_STORAGE)
    .setIssuedAt(now)
    .setExpirationTime(now + Math.max(1, Math.floor(expiresInSeconds)))
    .sign(getJwtSecret());
}

export async function verifyStorageToken(token: string | null | undefined): Promise<{ bucket: string; name: string } | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getJwtSecret(), {
      algorithms: ['HS256'],
      audience: AUD_STORAGE,
    });
    if (typeof payload.b !== 'string' || typeof payload.n !== 'string') return null;
    return { bucket: payload.b, name: payload.n };
  } catch {
    return null;
  }
}

export function claimsFromPayload(p: SessionTokenPayload | null): DbClaims | null {
  if (!p) return null;
  return {
    sub: p.sub,
    email: p.email,
    role: 'authenticated',
    user_metadata: p.user_metadata || {},
    app_metadata: p.app_metadata || {},
  };
}
