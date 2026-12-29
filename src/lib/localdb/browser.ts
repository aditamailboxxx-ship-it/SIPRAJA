import { QueryBuilder, RpcBuilder, errorResult } from './builder';
import type { AuthApiError, AuthSession, AuthUser, QueryResult, QuerySpec } from './types';

/**
 * Klien sisi browser. API-nya meniru klien Supabase supaya halaman-halaman aplikasi
 * tidak perlu diubah: supabase.from(), .rpc(), .auth.*, .storage.from().*
 * Semua permintaan dikirim ke API route aplikasi sendiri (/api/db, /api/auth, /api/storage).
 */

// ---------------------------------------------------------------------------
// Transport
// ---------------------------------------------------------------------------
async function postJson<T = any>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify(body ?? {}),
  });
  const text = await res.text();
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(`Server mengembalikan respons tidak valid (HTTP ${res.status}).`);
  }
}

async function getJson<T = any>(url: string): Promise<T> {
  const res = await fetch(url, { method: 'GET', credentials: 'same-origin', cache: 'no-store' });
  const text = await res.text();
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(`Server mengembalikan respons tidak valid (HTTP ${res.status}).`);
  }
}

const execQuery = (spec: QuerySpec): Promise<QueryResult> => postJson<QueryResult>('/api/db/query', spec);

const origin = () => (typeof window !== 'undefined' ? window.location.origin : '');

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------
export type AuthChangeEvent = 'INITIAL_SESSION' | 'SIGNED_IN' | 'SIGNED_OUT' | 'TOKEN_REFRESHED' | 'USER_UPDATED';
type AuthListener = (event: AuthChangeEvent, session: AuthSession | null) => void | Promise<void>;
type AuthResult<T> = { data: T; error: AuthApiError | null };

const CHANNEL_NAME = 'sipraja-auth';
const CACHE_MS = 2500;

class BrowserAuth {
  private listeners = new Map<number, AuthListener>();
  private nextId = 1;
  private sessionCache: { at: number; value: AuthSession | null } | null = null;
  private userCache: { at: number; value: AuthUser | null; error: AuthApiError | null } | null = null;
  private inflightSession: Promise<AuthSession | null> | null = null;
  private inflightUser: Promise<{ user: AuthUser | null; error: AuthApiError | null }> | null = null;
  private channel: BroadcastChannel | null = null;

  constructor() {
    if (typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined') {
      try {
        this.channel = new BroadcastChannel(CHANNEL_NAME);
        this.channel.onmessage = (ev) => {
          const event = ev.data?.event as AuthChangeEvent | undefined;
          if (!event) return;
          this.invalidate();
          if (event === 'SIGNED_OUT') {
            this.emitLocal('SIGNED_OUT', null);
          } else {
            void this.fetchSession().then((s) => this.emitLocal(event, s));
          }
        };
      } catch {
        this.channel = null;
      }
    }
  }

  private invalidate() {
    this.sessionCache = null;
    this.userCache = null;
  }

  private emitLocal(event: AuthChangeEvent, session: AuthSession | null) {
    for (const cb of Array.from(this.listeners.values())) {
      try {
        void Promise.resolve(cb(event, session)).catch((e) => console.warn('[auth] listener error:', e));
      } catch (e) {
        console.warn('[auth] listener error:', e);
      }
    }
  }

  private emit(event: AuthChangeEvent, session: AuthSession | null) {
    this.emitLocal(event, session);
    try {
      this.channel?.postMessage({ event, at: Date.now() });
    } catch {
      /* abaikan */
    }
  }

  private async fetchSession(): Promise<AuthSession | null> {
    const now = Date.now();
    if (this.sessionCache && now - this.sessionCache.at < CACHE_MS) return this.sessionCache.value;
    if (this.inflightSession) return this.inflightSession;
    this.inflightSession = getJson<{ data: { session: AuthSession | null } }>('/api/auth/session')
      .then((r) => {
        const s = r?.data?.session ?? null;
        this.sessionCache = { at: Date.now(), value: s };
        return s;
      })
      .catch(() => {
        // Jaringan/server bermasalah: jangan anggap logout, pakai cache terakhir bila ada.
        return this.sessionCache?.value ?? null;
      })
      .finally(() => {
        this.inflightSession = null;
      });
    return this.inflightSession;
  }

  async getSession(): Promise<AuthResult<{ session: AuthSession | null }>> {
    const session = await this.fetchSession();
    return { data: { session }, error: null };
  }

  async getUser(_jwt?: string): Promise<AuthResult<{ user: AuthUser | null }>> {
    const now = Date.now();
    if (this.userCache && now - this.userCache.at < CACHE_MS) {
      return { data: { user: this.userCache.value }, error: this.userCache.error };
    }
    if (!this.inflightUser) {
      this.inflightUser = getJson<{ data: { user: AuthUser | null }; error: AuthApiError | null }>('/api/auth/user')
        .then((r) => {
          const out = { user: r?.data?.user ?? null, error: r?.error ?? null };
          this.userCache = { at: Date.now(), value: out.user, error: out.error };
          return out;
        })
        .catch((e) => ({
          user: this.userCache?.value ?? null,
          error: { message: e?.message || 'Gagal menghubungi server.', status: 0, name: 'AuthRetryableFetchError' } as AuthApiError,
        }))
        .finally(() => {
          this.inflightUser = null;
        });
    }
    const out = await this.inflightUser;
    return { data: { user: out.user }, error: out.error };
  }

  async signInWithPassword(creds: {
    email?: string;
    password: string;
    options?: { captchaToken?: string };
  }): Promise<AuthResult<{ user: AuthUser | null; session: AuthSession | null }>> {
    try {
      const r = await postJson<AuthResult<{ user: AuthUser | null; session: AuthSession | null }>>('/api/auth/signin', {
        email: creds.email,
        password: creds.password,
        captchaToken: creds.options?.captchaToken,
      });
      this.invalidate();
      if (!r.error && r.data?.session) this.emit('SIGNED_IN', r.data.session);
      return r;
    } catch (e) {
      return {
        data: { user: null, session: null },
        error: { message: (e as Error).message, status: 0, name: 'AuthRetryableFetchError' },
      };
    }
  }

  async signUp(params: {
    email: string;
    password: string;
    options?: { data?: Record<string, unknown>; captchaToken?: string; emailRedirectTo?: string };
  }): Promise<AuthResult<{ user: AuthUser | null; session: AuthSession | null }>> {
    try {
      const r = await postJson<AuthResult<{ user: AuthUser | null; session: AuthSession | null }>>('/api/auth/signup', {
        email: params.email,
        password: params.password,
        data: params.options?.data,
        captchaToken: params.options?.captchaToken,
      });
      this.invalidate();
      if (!r.error && r.data?.session) this.emit('SIGNED_IN', r.data.session);
      return r;
    } catch (e) {
      return {
        data: { user: null, session: null },
        error: { message: (e as Error).message, status: 0, name: 'AuthRetryableFetchError' },
      };
    }
  }

  async signOut(_opts?: unknown): Promise<{ error: AuthApiError | null }> {
    try {
      await postJson('/api/auth/signout', {});
    } catch (e) {
      console.warn('[auth] signOut error:', e);
    }
    this.invalidate();
    this.emit('SIGNED_OUT', null);
    return { error: null };
  }

  async updateUser(attrs: {
    password?: string;
    data?: Record<string, unknown>;
    email?: string;
  }): Promise<AuthResult<{ user: AuthUser | null }>> {
    try {
      const r = await postJson<AuthResult<{ user: AuthUser | null }>>('/api/auth/update', attrs);
      this.invalidate();
      if (!r.error) {
        const s = await this.fetchSession();
        this.emit('USER_UPDATED', s);
      }
      return r;
    } catch (e) {
      return { data: { user: null }, error: { message: (e as Error).message, status: 0, name: 'AuthRetryableFetchError' } };
    }
  }

  async refreshSession(): Promise<AuthResult<{ session: AuthSession | null; user: AuthUser | null }>> {
    this.invalidate();
    const session = await this.fetchSession();
    return { data: { session, user: session?.user ?? null }, error: null };
  }

  async resetPasswordForEmail(_email: string): Promise<AuthResult<Record<string, never>>> {
    return {
      data: {},
      error: { message: 'Reset kata sandi lewat email tidak tersedia. Hubungi administrator.', status: 400, name: 'AuthApiError' },
    };
  }

  onAuthStateChange(callback: AuthListener) {
    const id = this.nextId++;
    this.listeners.set(id, callback);
    // Perilaku supabase-js: kirim INITIAL_SESSION setelah berlangganan.
    void this.fetchSession().then((s) => {
      if (this.listeners.has(id)) {
        try {
          void Promise.resolve(callback('INITIAL_SESSION', s)).catch((e) => console.warn('[auth] listener error:', e));
        } catch (e) {
          console.warn('[auth] listener error:', e);
        }
      }
    });
    return {
      data: {
        subscription: {
          id: String(id),
          callback,
          unsubscribe: () => {
            this.listeners.delete(id);
          },
        },
      },
    };
  }
}

// ---------------------------------------------------------------------------
// Storage
// ---------------------------------------------------------------------------
type StorageErr = { message: string; statusCode?: string; error?: string; name?: string };

function toBlob(body: unknown, contentType?: string): Blob {
  if (typeof Blob !== 'undefined' && body instanceof Blob) {
    return contentType && !body.type ? new Blob([body], { type: contentType }) : body;
  }
  if (body instanceof ArrayBuffer || ArrayBuffer.isView(body)) {
    return new Blob([body as BlobPart], { type: contentType || 'application/octet-stream' });
  }
  if (typeof body === 'string') return new Blob([body], { type: contentType || 'text/plain' });
  throw new Error('Tipe berkas tidak didukung untuk diunggah.');
}

class BrowserStorageBucket {
  constructor(private readonly bucket: string) {}

  async upload(
    path: string,
    body: unknown,
    options?: { upsert?: boolean; contentType?: string; cacheControl?: string }
  ): Promise<{ data: { path: string; id: string; fullPath: string } | null; error: StorageErr | null }> {
    try {
      const blob = toBlob(body, options?.contentType);
      const fd = new FormData();
      fd.append('bucket', this.bucket);
      fd.append('path', path);
      fd.append('upsert', options?.upsert ? 'true' : 'false');
      fd.append('contentType', options?.contentType || blob.type || '');
      const fileName = (typeof File !== 'undefined' && body instanceof File ? body.name : path.split('/').pop()) || 'file';
      fd.append('file', blob, fileName);
      const res = await fetch('/api/storage/upload', { method: 'POST', credentials: 'same-origin', body: fd });
      const r = (await res.json()) as { data: any; error: StorageErr | null };
      return { data: r.error ? null : r.data, error: r.error };
    } catch (e) {
      return { data: null, error: { message: (e as Error).message, name: 'StorageUnknownError' } };
    }
  }

  async download(path: string): Promise<{ data: Blob | null; error: StorageErr | null }> {
    try {
      const url = `/api/storage/object?bucket=${encodeURIComponent(this.bucket)}&path=${encodeURIComponent(path)}`;
      const res = await fetch(url, { credentials: 'same-origin', cache: 'no-store' });
      if (!res.ok) {
        let message = 'Object not found';
        try {
          message = (await res.json()).message || message;
        } catch {
          /* abaikan */
        }
        return { data: null, error: { message, statusCode: String(res.status) } };
      }
      return { data: await res.blob(), error: null };
    } catch (e) {
      return { data: null, error: { message: (e as Error).message, name: 'StorageUnknownError' } };
    }
  }

  async createSignedUrl(
    path: string,
    expiresIn: number
  ): Promise<{ data: { signedUrl: string; path: string; token: string } | null; error: StorageErr | null }> {
    try {
      const r = await postJson<{ data: { signedURL: string; path: string; token: string } | null; error: StorageErr | null }>(
        '/api/storage/sign',
        { bucket: this.bucket, path, expiresIn }
      );
      if (r.error || !r.data) return { data: null, error: r.error || { message: 'Object not found' } };
      return { data: { signedUrl: `${origin()}${r.data.signedURL}`, path: r.data.path, token: r.data.token }, error: null };
    } catch (e) {
      return { data: null, error: { message: (e as Error).message, name: 'StorageUnknownError' } };
    }
  }

  async createSignedUrls(paths: string[], expiresIn: number) {
    const data = await Promise.all(
      paths.map(async (p) => {
        const r = await this.createSignedUrl(p, expiresIn);
        return { path: p, signedUrl: r.data?.signedUrl ?? null, error: r.error?.message ?? null };
      })
    );
    return { data, error: null as StorageErr | null };
  }

  getPublicUrl(path: string): { data: { publicUrl: string } } {
    const encoded = path.split('/').map(encodeURIComponent).join('/');
    return { data: { publicUrl: `${origin()}/storage/v1/object/public/${this.bucket}/${encoded}` } };
  }

  async remove(paths: string[]): Promise<{ data: { name: string }[] | null; error: StorageErr | null }> {
    try {
      const r = await postJson<{ data: { name: string }[] | null; error: StorageErr | null }>('/api/storage/remove', {
        bucket: this.bucket,
        paths,
      });
      return { data: r.error ? null : r.data, error: r.error };
    } catch (e) {
      return { data: null, error: { message: (e as Error).message, name: 'StorageUnknownError' } };
    }
  }

  async list(
    prefix = '',
    options?: { limit?: number; offset?: number; search?: string }
  ): Promise<{ data: any[] | null; error: StorageErr | null }> {
    try {
      const r = await postJson<{ data: any[] | null; error: StorageErr | null }>('/api/storage/list', {
        bucket: this.bucket,
        prefix,
        ...options,
      });
      return { data: r.error ? null : r.data, error: r.error };
    } catch (e) {
      return { data: null, error: { message: (e as Error).message, name: 'StorageUnknownError' } };
    }
  }
}

class BrowserStorage {
  from(bucket: string) {
    return new BrowserStorageBucket(bucket);
  }
}

// ---------------------------------------------------------------------------
// Klien utama
// ---------------------------------------------------------------------------
export class LocalClient {
  readonly auth = new BrowserAuth();
  readonly storage = new BrowserStorage();

  from<T = any>(table: string): QueryBuilder<T> {
    return new QueryBuilder<T>(execQuery, table);
  }

  rpc<T = any>(fn: string, args?: Record<string, unknown>): RpcBuilder<T> {
    return new RpcBuilder<T>(() => postJson<QueryResult>('/api/db/rpc', { fn, args: args || {} }).catch((e) => errorResult(e.message)));
  }
}

let singleton: LocalClient | null = null;

/** Satu instans per tab browser (berbagi cache & event auth). */
export function getBrowserClient(): LocalClient {
  if (!singleton) singleton = new LocalClient();
  return singleton;
}
