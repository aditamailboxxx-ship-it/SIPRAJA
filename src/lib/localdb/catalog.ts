import { withOwnerContext } from './pool';

/** Metadata kolom/tabel schema `public` (di-cache, dipakai memvalidasi nama kolom & tipe data). */
export interface ColumnMeta {
  name: string;
  dataType: string; // information_schema.data_type (mis. 'jsonb', 'ARRAY', 'text')
  udt: string; // nama tipe internal (mis. 'jsonb', '_text', 'int4')
  isJson: boolean;
  isArray: boolean;
}

export interface TableMeta {
  name: string;
  columns: Map<string, ColumnMeta>;
  primaryKey: string[];
}

export interface FunctionMeta {
  name: string;
  returnsSet: boolean;
  returnType: string; // typtype: 'b' base, 'c' composite, 'p' pseudo (record/void), ...
  returnTypeName: string;
}

interface Snapshot {
  at: number;
  tables: Map<string, TableMeta>;
  functions: Map<string, FunctionMeta>;
}

const TTL_MS = 60_000;
const g = globalThis as unknown as { __siprajaCatalog?: Snapshot; __siprajaCatalogLoading?: Promise<Snapshot> };

async function load(): Promise<Snapshot> {
  return withOwnerContext(async (client) => {
    const cols = await client.query(
      `SELECT c.table_name, c.column_name, c.data_type, c.udt_name
         FROM information_schema.columns c
        WHERE c.table_schema = 'public'
        ORDER BY c.table_name, c.ordinal_position`
    );
    const pks = await client.query(
      `SELECT t.relname AS table_name, a.attname AS column_name, k.ord
         FROM pg_index i
         JOIN pg_class t ON t.oid = i.indrelid
         JOIN pg_namespace n ON n.oid = t.relnamespace
         JOIN LATERAL unnest(i.indkey) WITH ORDINALITY AS k(attnum, ord) ON true
         JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = k.attnum
        WHERE i.indisprimary AND n.nspname = 'public'
        ORDER BY t.relname, k.ord`
    );
    const fns = await client.query(
      `SELECT p.proname, p.proretset, ty.typtype, ty.typname
         FROM pg_proc p
         JOIN pg_namespace n ON n.oid = p.pronamespace
         JOIN pg_type ty ON ty.oid = p.prorettype
        WHERE n.nspname = 'public' AND p.prokind = 'f'`
    );

    const tables = new Map<string, TableMeta>();
    for (const r of cols.rows) {
      let t = tables.get(r.table_name);
      if (!t) {
        t = { name: r.table_name, columns: new Map(), primaryKey: [] };
        tables.set(r.table_name, t);
      }
      const udt: string = r.udt_name;
      t.columns.set(r.column_name, {
        name: r.column_name,
        dataType: r.data_type,
        udt,
        isJson: udt === 'json' || udt === 'jsonb',
        isArray: r.data_type === 'ARRAY',
      });
    }
    for (const r of pks.rows) {
      tables.get(r.table_name)?.primaryKey.push(r.column_name);
    }

    const functions = new Map<string, FunctionMeta>();
    for (const r of fns.rows) {
      if (!functions.has(r.proname)) {
        functions.set(r.proname, {
          name: r.proname,
          returnsSet: r.proretset,
          returnType: r.typtype,
          returnTypeName: r.typname,
        });
      }
    }
    return { at: Date.now(), tables, functions };
  });
}

export async function getCatalog(forceRefresh = false): Promise<Snapshot> {
  const cur = g.__siprajaCatalog;
  if (!forceRefresh && cur && Date.now() - cur.at < TTL_MS) return cur;
  if (!g.__siprajaCatalogLoading) {
    g.__siprajaCatalogLoading = load()
      .then((snap) => {
        g.__siprajaCatalog = snap;
        return snap;
      })
      .finally(() => {
        g.__siprajaCatalogLoading = undefined;
      });
  }
  return g.__siprajaCatalogLoading;
}

export function invalidateCatalog() {
  g.__siprajaCatalog = undefined;
}
