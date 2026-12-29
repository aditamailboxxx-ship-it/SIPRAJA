import { randomBytes } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { SESSION_COOKIE } from '@/lib/localdb/config';
import { isSameOrigin, sessionCookieOptions, sessionFromRequest } from '@/lib/localdb/request';
import { withOwnerContext } from '@/lib/localdb/pool';
import { signSessionToken } from '@/lib/localdb/session';

const keys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
const challenge = 'sipraja-google-challenge';
const pending = 'sipraja-google-registration';
const path = '/api/auth/google';
const conflict = 'Email sudah terdaftar. Masuk dengan metode yang digunakan saat mendaftar.';

function reply(data: object, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control':'no-store' } });
}

function fail(error: string, status = 400) {
  return reply({ error }, status);
}

function temporary(response: NextResponse, name: string, value: string) {
  response.cookies.set(name, value, { ...sessionCookieOptions(value ? 900 : 0), path });
  return response;
}

async function login(user: { id: string; email: string; raw_user_meta_data: Record<string, unknown>; raw_app_meta_data: Record<string, unknown> }) {
  const { token } = await signSessionToken({ id:user.id, email:user.email, user_metadata:user.raw_user_meta_data, app_metadata:user.raw_app_meta_data });
  const result = reply({ signedIn:true });
  result.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
  temporary(result, challenge, '');
  return temporary(result, pending, '');
}

function field(value: unknown) {
  return typeof value === 'string' && value.length <= 256 ? value.trim() : '';
}

export async function POST(req: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  if (!isSameOrigin(req) || req.headers.get('content-type') !== 'application/json') return fail('Permintaan ditolak.',403);
  const body = await req.json().catch(() => null);
  if (!body || !clientId?.endsWith('.apps.googleusercontent.com')) return fail('Google belum diaktifkan.',503);
  if (await sessionFromRequest(req)) return fail('Keluar dari sesi aktif terlebih dahulu.',409);

  try {
    if (body.action === 'start') {
      const nonce = randomBytes(32).toString('hex');
      return temporary(reply({ clientId, nonce }), challenge, nonce);
    }
    if (body.action === 'verify') {
      const nonce = req.cookies.get(challenge)?.value;
      if (!nonce || typeof body.credential !== 'string') return fail('Ulangi pemilihan akun Google.');
      const verified = await jwtVerify(body.credential, keys, {
        audience:clientId, issuer:['accounts.google.com','https://accounts.google.com'],
        algorithms:['RS256'], requiredClaims:['sub','exp','iat'], maxTokenAge:'10m',
      }).catch(() => null);
      const identity = verified?.payload;
      const email = field(identity?.email).toLowerCase();
      if (!identity?.sub || identity.nonce !== nonce || identity.email_verified !== true || !email.includes('@')) {
        return fail('Identitas Google gagal diverifikasi. Muat ulang dan coba lagi.',401);
      }
      const user = await withOwnerContext(async db => {
        const result = await db.query(`SELECT u.id,u.email,u.raw_user_meta_data,u.raw_app_meta_data,u.google_sub,
          (u.banned_until IS NULL OR u.banned_until<=now()) AND p.is_active AND p.status='active' AS active
          FROM auth.users u LEFT JOIN public.user_profiles p ON p.auth_user_id=u.id
          WHERE u.google_sub=$1 OR lower(u.email)=$2 ORDER BY (u.google_sub=$1) DESC NULLS LAST LIMIT 1`,
          [identity.sub,email]);
        return result.rows[0];
      });
      if (user) {
        if (user.google_sub !== identity.sub) return fail(conflict,409);
        if (!user.active) return fail('Akun tidak aktif. Hubungi administrator.',403);
        return await login(user);
      }

      const avatar = field(identity.picture);
      const picture = /^https:\/\/[a-z0-9-]+\.googleusercontent\.com\//i.test(avatar) ? avatar : '';
      const name = field(identity.name) || email.split('@')[0];
      const created = await withOwnerContext(async db => {
        const { rows: [account] } = await db.query(`INSERT INTO auth.users
          (google_sub,email,raw_user_meta_data,raw_app_meta_data,last_sign_in_at)
          VALUES ($1,$2,$3,$4,now()) RETURNING id,email,raw_user_meta_data,raw_app_meta_data`,
          [identity.sub,email,{full_name:name,role:'MITRA'},{provider:'google',require_profile:true}]);
        await db.query(`INSERT INTO public.user_profiles
          (id,auth_user_id,full_name,nama,email,avatar_url,role,email_verified,is_active)
          VALUES ($1,$1,$2,$2,$3,$4,'MITRA',true,true)`,[account.id,name,email,picture]);
        return account;
      });
      return await login(created);
    }
    return fail('Silakan pilih akun Google kembali.');
  } catch (err) {
    if ((err as {code?:string}).code === '23505') return fail(conflict,409);
    return fail('Layanan Google belum dapat digunakan. Coba lagi nanti.',503);
  }
}
