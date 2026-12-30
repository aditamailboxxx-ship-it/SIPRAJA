import { isIP } from 'node:net';
import { SESSION_COOKIE, getSessionTtlSeconds, isCookieSecure } from './config';
import { claimsFromPayload, verifySessionToken, type SessionTokenPayload } from './session';
import type { DbClaims } from './pool';

/** Ambil nilai cookie dari header "Cookie". */
export function readCookie(header: string | null | undefined, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    if (part.slice(0, idx).trim() === name) {
      try {
        return decodeURIComponent(part.slice(idx + 1).trim());
      } catch {
        return undefined;
      }
    }
  }
  return undefined;
}

export async function sessionFromRequest(req: Request): Promise<SessionTokenPayload | null> {
  return verifySessionToken(readCookie(req.headers.get('cookie'), SESSION_COOKIE));
}

export async function claimsFromRequest(req: Request): Promise<DbClaims | null> {
  return claimsFromPayload(await sessionFromRequest(req));
}

export function sessionCookieOptions(maxAge = getSessionTtlSeconds()) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: isCookieSecure(),
    path: '/',
    maxAge,
  };
}

/** IP klien (untuk pembatas percobaan login). */
export function clientKey(req: Request): string {
  if (process.env.TRUST_PROXY_IP !== 'true') return 'local';
  // Proxy terakhir wajib menimpa header dengan satu IP yang sudah diverifikasi.
  const ip = req.headers.get('x-forwarded-for')?.trim() || '';
  if (isIP(ip) === 4) return ip;
  if (isIP(ip) === 6 && !ip.includes('%')) {
    const canonical = new URL('http://[' + ip + ']').hostname.slice(1,-1);
    return canonical;
  }
  return 'invalid';
}

/**
 * Perlindungan CSRF tambahan: bila browser mengirim header Origin pada request
 * yang mengubah data, host-nya harus sama dengan host aplikasi.
 */
export function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return true; // non-browser / same-origin GET
  try {
    const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
    return !!host && new URL(origin).host === host;
  } catch {
    return false;
  }
}
