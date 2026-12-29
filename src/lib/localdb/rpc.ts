import { getCatalog } from './catalog';
import { requireModuleProfile } from './profileAccess';
import { DbFault, toDbError } from './errors';
import { withDbContext, type DbClaims } from './pool';
import type { QueryResult, RpcSpec } from './types';

const IDENT = /^[A-Za-z_][A-Za-z0-9_]*$/;

/**
 * Memanggil fungsi Postgres di schema `public` (setara supabase.rpc()).
 * Hak akses ditentukan oleh GRANT EXECUTE di database (role anon/authenticated).
 */
export async function executeRpc(spec: RpcSpec, claims: DbClaims | null): Promise<QueryResult> {
  try {
    if (!spec || typeof spec.fn !== 'string' || !IDENT.test(spec.fn)) {
      throw new DbFault('Nama fungsi tidak valid.', 'PGRST100');
    }
    if (spec.fn === 'admin_update_user_role') {
      throw new DbFault('Gunakan panel Super Admin dan verifikasi Authenticator.', '42501');
    }
    if (!['get_public_simkerda_stats', 'get_otda_fasilitasi_stats'].includes(spec.fn)) {
      throw new DbFault('Fungsi tidak tersedia.', '42501', 403);
    }
    const args = spec.args && typeof spec.args === 'object' && !Array.isArray(spec.args) ? spec.args : {};
    const argNames = Object.keys(args);
    for (const a of argNames) {
      if (!IDENT.test(a)) throw new DbFault(`Nama argumen tidak valid: ${a}`, 'PGRST100');
    }

    let meta = (await getCatalog()).functions.get(spec.fn);
    if (!meta) meta = (await getCatalog(true)).functions.get(spec.fn);
    if (!meta) {
      throw new DbFault(`Could not find the function public.${spec.fn} in the schema cache`, 'PGRST202', 404);
    }
    const fn = meta;

    const data = await withDbContext(claims, async (client) => {
      await requireModuleProfile(client, claims);
      const params: unknown[] = [];
      const argSql = argNames
        .map((name) => {
          const v = (args as Record<string, unknown>)[name];
          params.push(v !== null && typeof v === 'object' ? JSON.stringify(v) : v);
          return `"${name}" => $${params.length}`;
        })
        .join(', ');
      const r = await client.query(`SELECT * FROM public."${fn.name}"(${argSql})`, params as any[]);

      const isComposite = fn.returnType === 'c' || (fn.returnType === 'p' && fn.returnTypeName !== 'void');
      if (fn.returnsSet) {
        return isComposite ? r.rows : r.rows.map((row) => row[fn.name]);
      }
      if (isComposite) return r.rows[0] ?? null;
      return r.rows[0]?.[fn.name] ?? null;
    });

    return { data, error: null, count: null, status: 200, statusText: 'OK' };
  } catch (e) {
    const { error, status } = toDbError(e);
    if (status >= 500) console.error('[db] rpc error:', error.message);
    return { data: null, error, count: null, status, statusText: error.message };
  }
}
