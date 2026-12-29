import { createHash } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { withOwnerContext } from './pool';
import { signSessionToken } from './session';
import { getSessionTtlSeconds } from './config';
import type { AuthApiError, AuthSession, AuthUser } from './types';

/**
 * Operasi autentikasi (pengganti Supabase Auth) di atas tabel auth.users.
 * Kata sandi di-hash dengan bcrypt (format sama dengan Supabase: $2a$/$2b$).
 */

const MIN_PASSWORD = 6;
const MAX_PASSWORD_BYTES = 72; // batas bcrypt
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BCRYPT_COST = 10;
// Hash palsu untuk menyamakan waktu respons saat email tidak ditemukan.
let dummyHash: string | null = null;
const getDummyHash = () => (dummyHash ??= bcrypt.hashSync('tidak-dipakai', BCRYPT_COST));

export class AuthFault extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export const toAuthApiError = (e: unknown): AuthApiError => {
  if (e instanceof AuthFault) return { message: e.message, status: e.status, name: 'AuthApiError' };
  console.error('[auth] error:', (e as Error)?.message);
  return { message: 'Terjadi kesalahan pada layanan autentikasi.', status: 500, name: 'AuthUnknownError' };
};

// Reservasi atomik sebelum bcrypt, berlaku lintas proses.
async function checkRate(key: string) {
  const digest = createHash('sha256').update(key).digest('hex');
  const count = await withOwnerContext(async c => {
    await c.query('DELETE FROM auth.login_limits WHERE until_at <= now()');
    const result = await c.query(
      "INSERT INTO auth.login_limits AS l (id, tries, until_at) VALUES ($1,1,now()+interval '10 minutes') ON CONFLICT(id) DO UPDATE SET tries=least(l.tries+1,9) RETURNING tries",
      [digest]
    );
    return result.rows[0].tries;
  });
  if (count > 8) throw new AuthFault('Terlalu banyak percobaan login. Coba lagi dalam 10 menit.',429);
  return digest;
}

// --- util --------------------------------------------------------------------
function toUser(row: any): AuthUser {
  return {
    id: row.id,
    aud: 'authenticated',
    role: 'authenticated',
    email: row.email,
    email_confirmed_at: row.email_confirmed_at ? new Date(row.email_confirmed_at).toISOString() : null,
    phone: '',
    app_metadata: row.raw_app_meta_data || {},
    user_metadata: row.raw_user_meta_data || {},
    created_at: row.created_at ? new Date(row.created_at).toISOString() : null,
    updated_at: row.updated_at ? new Date(row.updated_at).toISOString() : null,
    last_sign_in_at: row.last_sign_in_at ? new Date(row.last_sign_in_at).toISOString() : null,
  };
}

/**
 * user_metadata bisa diisi sendiri oleh pengguna, jadi JANGAN dipercaya untuk hak akses.
 * Role di metadata dibatasi hanya MITRA/TAMU (role internal hanya lewat tabel user_profiles).
 */
function sanitizeMetadata(data: unknown, isSignUp: boolean): Record<string, any> {
  const out: Record<string, any> = {};
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    for (const [k, v] of Object.entries(data as Record<string, any>)) {
      if (k === 'role') continue;
      out[k] = v;
    }
  }
  if (isSignUp) {
    const r = typeof (data as any)?.role === 'string' ? String((data as any).role).toUpperCase() : '';
    out.role = r === 'TAMU' ? 'TAMU' : 'MITRA';
  }
  return out;
}

function checkPassword(password: unknown): string {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD) {
    throw new AuthFault(`Kata sandi minimal ${MIN_PASSWORD} karakter.`, 422);
  }
  if (Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES) {
    throw new AuthFault(`Kata sandi terlalu panjang (maksimal ${MAX_PASSWORD_BYTES} byte).`, 422);
  }
  return password;
}

function normEmail(email: unknown): string {
  const e = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!EMAIL_RE.test(e) || e.length > 254) throw new AuthFault('Alamat email tidak valid.', 422);
  return e;
}

export function buildSession(user: AuthUser, token: string, expiresAt: number): AuthSession {
  return {
    access_token: token,
    refresh_token: '',
    token_type: 'bearer',
    expires_in: Math.max(0, expiresAt - Math.floor(Date.now() / 1000)),
    expires_at: expiresAt,
    user,
  };
}

// --- operasi -------------------------------------------------------------------
export async function getUserById(id: string): Promise<AuthUser | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  return withOwnerContext(async (c) => {
    const r = await c.query(
      `SELECT id, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
              created_at, updated_at, last_sign_in_at, banned_until
         FROM auth.users WHERE id = $1`,
      [id]
    );
    const row = r.rows[0];
    if (!row) return null;
    if (row.banned_until && new Date(row.banned_until) > new Date()) return null;
    return toUser(row);
  });
}

export async function signInWithPassword(
  email: unknown,
  password: unknown,
  clientKey: string
): Promise<{ user: AuthUser; token: string; expiresAt: number }> {
  const e = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const key = `${clientKey}|${e}`;
  const digest = await checkRate(key);
  if (!e || typeof password !== 'string' || !password) {
    throw new AuthFault('Email dan kata sandi wajib diisi.', 400);
  }

  const row = await withOwnerContext(async (c) => {
    const r = await c.query(
      `SELECT id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
              created_at, updated_at, last_sign_in_at, banned_until
         FROM auth.users u WHERE (lower(email) = $1 OR
            (position('@' in $1)=0 AND EXISTS (SELECT FROM public.user_profiles login
             WHERE login.auth_user_id=u.id AND (login.nip=$1 OR lower(login.username)=$1))))
           AND NOT EXISTS (SELECT FROM public.user_profiles p WHERE p.auth_user_id=u.id AND (p.is_active IS NOT TRUE OR p.status <> 'active'))`,
      [e]
    );
    return r.rows.length === 1 ? r.rows[0] : undefined;
  });

  const hash = row?.encrypted_password || getDummyHash();
  const ok = await bcrypt.compare(password, hash);
  if (!row || !row.encrypted_password || !ok) {
    throw new AuthFault('Invalid login credentials', 400);
  }
  if (row.banned_until && new Date(row.banned_until) > new Date()) {
    throw new AuthFault('Akun ini dinonaktifkan.', 403);
  }
  await withOwnerContext(c => c.query('DELETE FROM auth.login_limits WHERE id=$1', [digest]));

  await withOwnerContext((c) =>
    c.query('UPDATE auth.users SET last_sign_in_at = NOW() WHERE id = $1', [row.id])
  );
  const user = toUser({ ...row, last_sign_in_at: new Date() });
  const { token, expiresAt } = await signSessionToken(user);
  return { user, token, expiresAt };
}

export async function signUp(
  email: unknown,
  password: unknown,
  data: unknown
): Promise<{ user: AuthUser; token: string; expiresAt: number }> {
  const e = normEmail(email);
  const pw = checkPassword(password);
  const meta = sanitizeMetadata(data, true);
  const hash = await bcrypt.hash(pw, BCRYPT_COST);

  const row = await withOwnerContext(async (c) => {
    const exists = await c.query('SELECT 1 FROM auth.users WHERE lower(email) = $1', [e]);
    if (exists.rowCount) throw new AuthFault('User already registered', 422);
    const r = await c.query(
      `INSERT INTO auth.users (email, encrypted_password, raw_user_meta_data, last_sign_in_at)
       VALUES ($1, $2, $3::jsonb, NOW())
       RETURNING id, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
                 created_at, updated_at, last_sign_in_at`,
      [e, hash, JSON.stringify(meta)]
    );
    return r.rows[0];
  });
  const user = toUser(row);
  const { token, expiresAt } = await signSessionToken(user);
  return { user, token, expiresAt };
}

export async function updateUser(
  userId: string,
  attrs: { password?: unknown; data?: unknown; email?: unknown }
): Promise<{ user: AuthUser; token: string; expiresAt: number }> {
  if (attrs.email !== undefined) {
    throw new AuthFault('Perubahan email tidak didukung pada instalasi lokal.', 400);
  }
  const sets: string[] = [];
  const params: unknown[] = [userId];

  if (attrs.password !== undefined) {
    const pw = checkPassword(attrs.password);
    params.push(await bcrypt.hash(pw, BCRYPT_COST));
    sets.push(`encrypted_password = $${params.length}`);
  }
  let newMeta: Record<string, any> | null = null;
  if (attrs.data !== undefined && attrs.data !== null) {
    newMeta = sanitizeMetadata(attrs.data, false);
  }

  const row = await withOwnerContext(async (c) => {
    if (newMeta) {
      const cur = await c.query('SELECT raw_user_meta_data FROM auth.users WHERE id = $1', [userId]);
      if (!cur.rowCount) throw new AuthFault('User not found', 404);
      const merged: Record<string, any> = { ...(cur.rows[0].raw_user_meta_data || {}) };
      for (const [k, v] of Object.entries(newMeta)) {
        if (v === null) delete merged[k];
        else merged[k] = v;
      }
      params.push(JSON.stringify(merged));
      sets.push(`raw_user_meta_data = $${params.length}::jsonb`);
    }
    if (sets.length === 0) {
      const r = await c.query(
        `SELECT id, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, last_sign_in_at
           FROM auth.users WHERE id = $1`,
        [userId]
      );
      if (!r.rowCount) throw new AuthFault('User not found', 404);
      return r.rows[0];
    }
    sets.push('updated_at = NOW()');
    const r = await c.query(
      `UPDATE auth.users SET ${sets.join(', ')} WHERE id = $1
       RETURNING id, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, last_sign_in_at`,
      params as any[]
    );
    if (!r.rowCount) throw new AuthFault('User not found', 404);
    return r.rows[0];
  });
  const user = toUser(row);
  const { token, expiresAt } = await signSessionToken(user);
  return { user, token, expiresAt };
}

/** Sisa umur token < setengah TTL -> perlu diperpanjang (sliding session). */
export function shouldRenew(exp: number, iat: number): boolean {
  const ttl = getSessionTtlSeconds();
  const now = Math.floor(Date.now() / 1000);
  return exp - now < ttl / 2 && now - iat > 60;
}
