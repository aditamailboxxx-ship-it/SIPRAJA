import { cookies, headers } from 'next/headers';
import { QueryBuilder, RpcBuilder } from './builder';
import { getUserById } from './auth';
import { SESSION_COOKIE } from './config';
import { executeQuery } from './query';
import { executeRpc } from './rpc';
import { claimsFromPayload, verifySessionToken } from './session';
import {
  createSignedObject,
  getReadableObject,
  readObjectFile,
  removeObjects,
  toStorageFault,
} from './storage';
import type { DbClaims } from './pool';

type StorageErr = { message: string; statusCode?: string; error?: string };

async function appOrigin(): Promise<string> {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/+$/, '');
  try {
    const h = await headers();
    const host = h.get('x-forwarded-host') || h.get('host') || 'localhost:3000';
    const proto = h.get('x-forwarded-proto') || (host.startsWith('localhost') || host.startsWith('127.') ? 'http' : 'https');
    return `${proto}://${host}`;
  } catch {
    return 'http://localhost:3000';
  }
}

/**
 * Klien sisi server (route handler / server component). Identitas diambil dari cookie sesi
 * dan query langsung ke database dengan role + RLS yang sama seperti di browser.
 */
export async function createServerClient() {
  const cookieStore = await cookies();
  const payload = await verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value);
  const claims: DbClaims | null = claimsFromPayload(payload);

  return {
    from<T = any>(table: string) {
      return new QueryBuilder<T>((spec) => executeQuery(spec, claims), table);
    },
    rpc<T = any>(fn: string, args?: Record<string, unknown>) {
      return new RpcBuilder<T>(() => executeRpc({ fn, args }, claims));
    },
    auth: {
      async getUser() {
        const user = payload ? await getUserById(payload.sub) : null;
        if (!user) {
          return {
            data: { user: null },
            error: { message: 'Auth session missing!', name: 'AuthSessionMissingError', status: 400 },
          };
        }
        return { data: { user }, error: null };
      },
      async getSession() {
        const user = payload ? await getUserById(payload.sub) : null;
        return {
          data: {
            session: user && payload
              ? {
                  access_token: 'cookie-session',
                  refresh_token: '',
                  token_type: 'bearer' as const,
                  expires_in: Math.max(0, payload.exp - Math.floor(Date.now() / 1000)),
                  expires_at: payload.exp,
                  user,
                }
              : null,
          },
          error: null,
        };
      },
    },
    storage: {
      from(bucket: string) {
        return {
          async download(path: string): Promise<{ data: Blob | null; error: StorageErr | null }> {
            try {
              const obj = await getReadableObject(claims, bucket, path);
              if (!obj) return { data: null, error: { message: 'Object not found', statusCode: '404' } };
              const buf = await readObjectFile(bucket, path);
              if (!buf) return { data: null, error: { message: 'Object not found', statusCode: '404' } };
              const type = typeof obj.metadata?.mimetype === 'string' ? obj.metadata.mimetype : 'application/octet-stream';
              return { data: new Blob([new Uint8Array(buf)], { type }), error: null };
            } catch (e) {
              return { data: null, error: toStorageFault(e).error };
            }
          },
          async createSignedUrl(path: string, expiresIn: number) {
            try {
              const r = await createSignedObject(claims, bucket, path, expiresIn);
              return { data: { signedUrl: `${await appOrigin()}${r.signedURL}`, path: r.path, token: r.token }, error: null };
            } catch (e) {
              return { data: null, error: toStorageFault(e).error };
            }
          },
          async remove(paths: string[]) {
            try {
              return { data: await removeObjects(claims, bucket, paths), error: null };
            } catch (e) {
              return { data: null, error: toStorageFault(e).error };
            }
          },
        };
      },
    },
  };
}
