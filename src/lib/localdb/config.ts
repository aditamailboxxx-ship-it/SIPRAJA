import path from 'node:path';

/**
 * Konfigurasi server (dibaca dari environment / .env.local).
 */
export const SESSION_COOKIE = 'sipraja-auth';

export function getDatabaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      'DATABASE_URL belum diatur. Salin .env.example menjadi .env.local lalu isi koneksi PostgreSQL Anda.'
    );
  }
  return url;
}

export function getJwtSecret(): Uint8Array {
  const secret = process.env.AUTH_JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      'AUTH_JWT_SECRET belum diatur atau terlalu pendek (minimal 32 karakter). Jalankan "npm run db:setup" atau isi manual di .env.local.'
    );
  }
  return new TextEncoder().encode(secret);
}

export function getSessionTtlSeconds(): number {
  const hours = Number(process.env.SESSION_TTL_HOURS || 12);
  return Math.max(1, Math.round((Number.isFinite(hours) ? hours : 12) * 3600));
}

export function isCookieSecure(): boolean {
  return process.env.NODE_ENV === 'production' || String(process.env.COOKIE_SECURE || '').toLowerCase() === 'true';
}

export function getStorageDir(): string {
  const dir = process.env.STORAGE_DIR || './storage-data';
  return path.resolve(process.cwd(), dir);
}
