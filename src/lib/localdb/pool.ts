import { Pool, types, type PoolClient } from 'pg';
import { getDatabaseUrl } from './config';

// Samakan format angka/tanggal dengan PostgREST (angka -> number, date -> string).
types.setTypeParser(20, (v) => Number(v)); // int8 / bigint
types.setTypeParser(1700, (v) => Number(v)); // numeric
types.setTypeParser(1082, (v) => v); // date -> 'YYYY-MM-DD'

const g = globalThis as unknown as { __siprajaPool?: Pool };

export function getPool(): Pool {
  if (!g.__siprajaPool) {
    const max = Number(process.env.DB_POOL_MAX || 10);
    const pool = new Pool({
      connectionString: getDatabaseUrl(),
      max: Number.isFinite(max) && max > 0 ? max : 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    });
    pool.on('error', (err) => {
      console.error('[db] Pool error:', err.message);
    });
    g.__siprajaPool = pool;
  }
  return g.__siprajaPool;
}

/** Claims JWT yang dipasang ke transaksi (setara claims PostgREST). */
export interface DbClaims {
  sub?: string;
  email?: string;
  role?: string;
  aud?: string;
  user_metadata?: Record<string, any>;
  app_metadata?: Record<string, any>;
  [key: string]: unknown;
}

/**
 * Menjalankan `fn` di dalam satu transaksi dengan role Postgres yang sesuai:
 *   - ada claims.sub  -> role `authenticated`
 *   - tidak ada       -> role `anon`
 * Row Level Security di database akan berlaku, persis seperti di Supabase.
 */
export async function withDbContext<T>(
  claims: DbClaims | null,
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const isAuth = !!claims?.sub;
    if (isAuth) {
      const active = await client.query(
        "SELECT 1 FROM auth.users u LEFT JOIN public.user_profiles p ON p.auth_user_id=u.id WHERE u.id=$1 AND (u.banned_until IS NULL OR u.banned_until<=now()) AND (p.id IS NULL OR (p.is_active AND p.status='active'))",
        [claims!.sub]
      );
      if (!active.rowCount) throw Object.assign(new Error('Sesi tidak aktif.'), { code: '42501' });
    }
    const role = isAuth ? 'authenticated' : 'anon';
    // `role` adalah literal tetap (bukan input pengguna).
    await client.query(`SET LOCAL ROLE ${role}`);
    await client.query("SET LOCAL statement_timeout = '30s'");
    const claimObj = isAuth
      ? {
          sub: claims!.sub,
          email: claims!.email,
          role,
          aud: 'authenticated',
          user_metadata: claims!.user_metadata || {},
          app_metadata: claims!.app_metadata || {},
        }
      : { role };
    await client.query(`SELECT set_config('request.jwt.claims', $1, true)`, [JSON.stringify(claimObj)]);
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch {
      /* abaikan */
    }
    throw err;
  } finally {
    client.release();
  }
}

/** Menjalankan `fn` sebagai pemilik database (tanpa RLS). HANYA untuk kode server tepercaya. */
export async function withOwnerContext<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch {
      /* abaikan */
    }
    throw err;
  } finally {
    client.release();
  }
}
