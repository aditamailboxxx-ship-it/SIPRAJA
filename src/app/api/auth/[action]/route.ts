import { NextResponse } from 'next/server';
import { SESSION_COOKIE } from '@/lib/localdb/config';
import {
  AuthFault,
  buildSession,
  getUserById,
  limitAuthRequests,
  shouldRenew,
  signInWithPassword,
  signUp,
  toAuthApiError,
  updateUser,
} from '@/lib/localdb/auth';
import { clientKey, isSameOrigin, sessionCookieOptions, sessionFromRequest } from '@/lib/localdb/request';
import { verifyCaptcha } from '@/lib/localdb/captcha';
import { signSessionToken } from '@/lib/localdb/session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };

function ok(body: unknown, init?: ResponseInit) {
  return NextResponse.json(body, { ...init, headers: { ...NO_STORE, ...(init?.headers || {}) } });
}

function fail(e: unknown) {
  const err = toAuthApiError(e);
  return NextResponse.json(
    { data: { user: null, session: null }, error: err },
    { status: err.status, headers: { ...NO_STORE, ...(err.retryAfter ? { 'Retry-After': String(err.retryAfter) } : {}) } }
  );
}

function clearCookie(res: NextResponse) {
  res.cookies.set(SESSION_COOKIE, '', { ...sessionCookieOptions(0), maxAge: 0 });
}

async function currentUser(req: Request) {
  const payload = await sessionFromRequest(req);
  if (!payload) return { payload: null, user: null };
  const user = await getUserById(payload.sub);
  return { payload, user };
}

export async function GET(req: Request, ctx: { params: Promise<{ action: string }> }) {
  const { action } = await ctx.params;
  try {
    if (action !== 'session' && action !== 'user') return ok({ error: { message: 'Not found' } }, { status: 404 });
    const { payload, user } = await currentUser(req);

    if (!payload || !user) {
      const res =
        action === 'session'
          ? ok({ data: { session: null }, error: null })
          : ok({
              data: { user: null },
              error: { message: 'Auth session missing!', name: 'AuthSessionMissingError', status: 400 },
            });
      if (payload && !user) clearCookie(res); // user sudah dihapus / dinonaktifkan
      return res;
    }

    let exp = payload.exp;
    let renewed: string | null = null;
    if (shouldRenew(payload.exp, payload.iat)) {
      const t = await signSessionToken(user);
      renewed = t.token;
      exp = t.expiresAt;
    }
    const res =
      action === 'session'
        ? ok({ data: { session: buildSession(user, 'cookie-session', exp) }, error: null })
        : ok({ data: { user }, error: null });
    if (renewed) res.cookies.set(SESSION_COOKIE, renewed, sessionCookieOptions());
    return res;
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request, ctx: { params: Promise<{ action: string }> }) {
  const { action } = await ctx.params;
  if (!isSameOrigin(req) || !(req.headers.get('content-type') || '').includes('application/json')) {
    return ok({ data: { user: null, session: null }, error: { message: 'Permintaan ditolak.', status: 403 } }, { status: 403 });
  }
  try {
    const ip = clientKey(req);
    if (action === 'signin' || action === 'signup') {
      if (ip === 'invalid') throw new AuthFault('Konfigurasi proxy login tidak valid.', 503);
      await limitAuthRequests(ip, action);
    }
    const body = (await req.json().catch(() => null) ?? {}) as Record<string, any>;

    if (action === 'signout') {
      const res = ok({ error: null });
      clearCookie(res);
      return res;
    }

    if (action === 'signin') {
      await verifyCaptcha(body.captchaToken, ip);
      const r = await signInWithPassword(body.email, body.password);
      const res = ok({ data: { user: r.user, session: buildSession(r.user, 'cookie-session', r.expiresAt) }, error: null });
      res.cookies.set(SESSION_COOKIE, r.token, sessionCookieOptions());
      return res;
    }

    if (action === 'signup') {
      await verifyCaptcha(body.captchaToken, ip);
      const r = await signUp(body.email, body.password, body.data);
      const res = ok({ data: { user: r.user, session: buildSession(r.user, 'cookie-session', r.expiresAt) }, error: null });
      res.cookies.set(SESSION_COOKIE, r.token, sessionCookieOptions());
      return res;
    }

    if (action === 'update') {
      const payload = await sessionFromRequest(req);
      if (!payload) throw new AuthFault('Auth session missing!', 401);
      const r = await updateUser(payload.sub, { password: body.password, data: body.data, email: body.email });
      const res = ok({ data: { user: r.user }, error: null });
      res.cookies.set(SESSION_COOKIE, r.token, sessionCookieOptions());
      return res;
    }

    return ok({ error: { message: 'Not found' } }, { status: 404 });
  } catch (e) {
    return fail(e);
  }
}
