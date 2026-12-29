import type { PoolClient } from 'pg';
import { getCatalog, type ColumnMeta, type TableMeta } from './catalog';
import { DbFault, toDbError } from './errors';
import { withDbContext, type DbClaims } from './pool';
import { requireModuleProfile } from './profileAccess';
import type { FilterSpec, OrderSpec, QueryResult, QuerySpec } from './types';

/**
 * Penerjemah query ala PostgREST/Supabase -> SQL berparameter.
 * Semua nama tabel/kolom divalidasi terhadap katalog database (schema public);
 * semua nilai dikirim sebagai parameter ($1, $2, ...) sehingga aman dari SQL injection.
 */

const IDENT = /^[A-Za-z_][A-Za-z0-9_]*$/;
const MAX_ROWS_PER_WRITE = 5000;
const MAX_FILTERS = 60;

const q = (name: string): string => {
  if (!IDENT.test(name)) throw new DbFault(`Nama tidak valid: ${name}`, 'PGRST100');
  return `"${name}"`;
};

class Params {
  values: unknown[] = [];
  add(v: unknown): string {
    this.values.push(v);
    return `$${this.values.length}`;
  }
}

const colNotFound = (table: string, col: string) =>
  new DbFault(
    `Could not find the '${col}' column of '${table}' in the schema cache`,
    'PGRST204',
    400
  );

// ---------------------------------------------------------------------------
// Ekspresi kolom (mendukung path JSON: kolom->kunci, kolom->>kunci)
// ---------------------------------------------------------------------------
interface ColExpr {
  sql: string;
  col: ColumnMeta;
  jsonPath: boolean;
  /** tipe efektif untuk casting array (in/cs/cd/ov) */
  castType: string;
}

function colExpr(table: TableMeta, ref: string): ColExpr {
  const m = ref.trim().match(/^([A-Za-z_][A-Za-z0-9_]*)((?:->>?[A-Za-z0-9_]+)*)$/);
  if (!m) throw new DbFault(`Referensi kolom tidak valid: ${ref}`, 'PGRST100');
  const col = table.columns.get(m[1]);
  if (!col) throw colNotFound(table.name, m[1]);
  let sql = q(col.name);
  const parts = [...m[2].matchAll(/(->>?)([A-Za-z0-9_]+)/g)];
  if (parts.length === 0) {
    return { sql, col, jsonPath: false, castType: col.udt };
  }
  parts.forEach(([, arrow, key], idx) => {
    const isLast = idx === parts.length - 1;
    const k = /^\d+$/.test(key) ? key : `'${key}'`;
    sql += `${isLast ? arrow : '->'}${k}`;
  });
  const lastIsText = parts[parts.length - 1][1] === '->>';
  sql = lastIsText ? `(${sql})` : `((${sql}) #>> '{}')`;
  return { sql, col, jsonPath: true, castType: 'text' };
}

// ---------------------------------------------------------------------------
// Filter
// ---------------------------------------------------------------------------
const CMP: Record<string, string> = { eq: '=', neq: '<>', gt: '>', gte: '>=', lt: '<', lte: '<=' };

const scalar = (v: unknown): unknown =>
  v !== null && typeof v === 'object' ? JSON.stringify(v) : v;

/** Memecah string pada koma tingkat-atas (abaikan koma dalam tanda kurung / kutip). */
function splitTop(s: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let inQuote = false;
  let cur = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inQuote) {
      cur += ch;
      if (ch === '\\' && i + 1 < s.length) {
        cur += s[++i];
      } else if (ch === '"') {
        inQuote = false;
      }
      continue;
    }
    if (ch === '"') {
      inQuote = true;
      cur += ch;
    } else if (ch === '(' || ch === '{') {
      depth++;
      cur += ch;
    } else if (ch === ')' || ch === '}') {
      depth--;
      cur += ch;
    } else if (ch === ',' && depth === 0) {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.length > 0 || out.length > 0) out.push(cur);
  return out;
}

function unquote(s: string): string {
  const t = s.trim();
  if (t.length >= 2 && t.startsWith('"') && t.endsWith('"')) {
    return t.slice(1, -1).replace(/\\(.)/g, '$1');
  }
  return t;
}

/** "(a,b,"c d")" atau "{a,b}" -> ['a','b','c d'] */
function parseList(v: string): string[] {
  const t = v.trim();
  const inner = (t.startsWith('(') && t.endsWith(')')) || (t.startsWith('{') && t.endsWith('}')) ? t.slice(1, -1) : t;
  if (inner.trim() === '') return [];
  return splitTop(inner).map(unquote);
}

function opSql(table: TableMeta, ref: string, op: string, value: unknown, p: Params): string {
  const { sql, col, jsonPath, castType } = colExpr(table, ref);

  if (op in CMP) {
    if (value === null && (op === 'eq' || op === 'neq')) {
      return `${sql} IS ${op === 'neq' ? 'NOT ' : ''}NULL`;
    }
    return `${sql} ${CMP[op]} ${p.add(scalar(value))}`;
  }

  switch (op) {
    case 'like':
    case 'ilike': {
      const pattern = String(value ?? '').replace(/\*/g, '%');
      return `(${sql})::text ${op === 'like' ? 'LIKE' : 'ILIKE'} ${p.add(pattern)}`;
    }
    case 'is': {
      const v = String(value).toLowerCase();
      if (value === null || v === 'null') return `${sql} IS NULL`;
      if (v === 'true') return `${sql} IS TRUE`;
      if (v === 'false') return `${sql} IS FALSE`;
      if (v === 'unknown') return `${sql} IS UNKNOWN`;
      throw new DbFault(`Nilai tidak valid untuk operator "is": ${String(value)}`, 'PGRST100');
    }
    case 'in': {
      const list = Array.isArray(value) ? value.map((x) => (x === null ? null : String(x))) : parseList(String(value ?? ''));
      if (list.length === 0) return 'FALSE';
      return `${sql} = ANY(${p.add(list)}::${q(castType)}[])`;
    }
    case 'cs':
    case 'cd': {
      const operator = op === 'cs' ? '@>' : '<@';
      if (!jsonPath && col.isJson) {
        const js = typeof value === 'string' ? value : JSON.stringify(value);
        return `${sql} ${operator} ${p.add(js)}::jsonb`;
      }
      const arr = Array.isArray(value) ? value : parseList(String(value ?? ''));
      return `${sql} ${operator} ${p.add(arr)}::${q(castType)}`;
    }
    case 'ov': {
      const arr = Array.isArray(value) ? value : parseList(String(value ?? ''));
      return `${sql} && ${p.add(arr)}::${q(castType)}`;
    }
    default:
      throw new DbFault(`Operator filter tidak didukung: ${op}`, 'PGRST100');
  }
}

/** Parse string ala PostgREST untuk .or() / .and(): "a.eq.1,b.ilike.%x%,and(c.eq.2,d.eq.3)" */
function logicSql(table: TableMeta, raw: string, logic: 'and' | 'or', p: Params, depth = 0): string {
  if (depth > 6) throw new DbFault('Filter bersarang terlalu dalam.', 'PGRST100');
  const items = splitTop(raw).map((s) => s.trim()).filter(Boolean);
  if (items.length === 0) return 'TRUE';
  if (items.length > MAX_FILTERS) throw new DbFault('Terlalu banyak kondisi filter.', 'PGRST100');
  const parts = items.map((item) => {
    const g = item.match(/^(not\.)?(and|or)\(([\s\S]*)\)$/);
    if (g) {
      const inner = logicSql(table, g[3], g[2] as 'and' | 'or', p, depth + 1);
      return g[1] ? `NOT (${inner})` : `(${inner})`;
    }
    const m = item.match(/^([^.]+)\.(not\.)?([a-z]+)\.([\s\S]*)$/);
    if (!m) throw new DbFault(`Format filter tidak valid: ${item}`, 'PGRST100');
    const [, column, neg, op, rawValue] = m;
    const value: unknown = op === 'in' || op === 'cs' || op === 'cd' || op === 'ov' ? rawValue : unquote(rawValue);
    const sql = opSql(table, column, op, value, p);
    return neg ? `NOT (${sql})` : `(${sql})`;
  });
  return parts.join(logic === 'or' ? ' OR ' : ' AND ');
}

function whereClause(table: TableMeta, filters: FilterSpec[], p: Params): string {
  if (!filters || filters.length === 0) return '';
  if (filters.length > MAX_FILTERS) throw new DbFault('Terlalu banyak filter.', 'PGRST100');
  const parts = filters.map((f) => {
    if (f.kind === 'logic') {
      const inner = logicSql(table, f.raw, f.logic, p);
      return f.negate ? `NOT (${inner})` : `(${inner})`;
    }
    const sql = opSql(table, f.column, f.op, f.value, p);
    return f.negate ? `NOT (${sql})` : `(${sql})`;
  });
  return ` WHERE ${parts.join(' AND ')}`;
}

function orderClause(table: TableMeta, order: OrderSpec[]): string {
  if (!order || order.length === 0) return '';
  const parts = order.map((o) => {
    const { sql } = colExpr(table, o.column);
    let s = `${sql} ${o.ascending === false ? 'DESC' : 'ASC'}`;
    if (o.nullsFirst === true) s += ' NULLS FIRST';
    else if (o.nullsFirst === false) s += ' NULLS LAST';
    return s;
  });
  return ` ORDER BY ${parts.join(', ')}`;
}

// ---------------------------------------------------------------------------
// Daftar kolom SELECT
// ---------------------------------------------------------------------------
function selectList(table: TableMeta, columns?: string): string {
  const raw = (columns ?? '*').trim();
  if (raw === '' || raw === '*') return '*';
  const items = splitTop(raw).map((s) => s.trim()).filter(Boolean);
  return items
    .map((item) => {
      if (item === '*') return '*';
      const m = item.match(
        /^(?:([A-Za-z_][A-Za-z0-9_]*)\s*:\s*)?([A-Za-z_][A-Za-z0-9_]*(?:->>?[A-Za-z0-9_]+)*)(?:::([A-Za-z_][A-Za-z0-9_ ]*))?$/
      );
      if (!m) {
        throw new DbFault(
          `Ekspresi select tidak didukung: "${item}" (relasi/agregat belum didukung).`,
          'PGRST100'
        );
      }
      const [, alias, ref, cast] = m;
      const ce = colExpr(table, ref);
      let expr = ce.sql;
      if (cast) expr = `(${expr})::${cast.trim().replace(/[^A-Za-z0-9_ ]/g, '')}`;
      const outName = alias || (ref.includes('->') ? ref.split(/->>?/).pop()! : ref);
      return `${expr} AS ${q(outName)}`;
    })
    .join(', ');
}

// ---------------------------------------------------------------------------
// Nilai untuk INSERT / UPDATE (dengan casting sesuai tipe kolom)
// ---------------------------------------------------------------------------
function valueParam(col: ColumnMeta, v: unknown, p: Params): string {
  if (v === null) {
    return col.isJson ? 'NULL' : `${p.add(null)}::${q(col.udt)}`;
  }
  if (col.isJson) {
    return `${p.add(JSON.stringify(v))}::${q(col.udt)}`;
  }
  if (col.isArray) {
    const arr = Array.isArray(v) ? v : typeof v === 'string' ? v : [v];
    return `${p.add(arr)}::${q(col.udt)}`;
  }
  const val = typeof v === 'object' ? JSON.stringify(v) : v;
  return `${p.add(val)}::${q(col.udt)}`;
}

function plainObject(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function applySingle(rows: any[], mode: QuerySpec['single']): any {
  if (mode === 'single') {
    if (rows.length !== 1) {
      throw new DbFault(
        'JSON object requested, multiple (or no) rows returned',
        'PGRST116',
        406,
        `The result contains ${rows.length} rows`
      );
    }
    return rows[0];
  }
  if (mode === 'maybeSingle') {
    if (rows.length > 1) {
      throw new DbFault(
        'JSON object requested, multiple (or no) rows returned',
        'PGRST116',
        406,
        `The result contains ${rows.length} rows`
      );
    }
    return rows[0] ?? null;
  }
  return rows;
}

const toInt = (v: unknown, name: string): number => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0) throw new DbFault(`Nilai ${name} tidak valid.`, 'PGRST100');
  return n;
};

// ---------------------------------------------------------------------------
// Eksekusi
// ---------------------------------------------------------------------------
async function run(client: PoolClient, spec: QuerySpec, fresh: boolean): Promise<{ data: any; count: number | null; status: number }> {
  const catalog = await getCatalog(fresh);
  const table = catalog.tables.get(spec.table);
  if (!table) {
    throw new DbFault(`Could not find the table 'public.${spec.table}' in the schema cache`, 'PGRST205', 404);
  }
  const target = `public.${q(table.name)}`;
  const p = new Params();

  const finishReturn = (rows: any[]) => ({ data: spec.returning ? applySingle(rows, spec.single) : null, count: null as number | null });

  switch (spec.action) {
    case 'select': {
      const where = whereClause(table, spec.filters, p);
      let count: number | null = null;
      if (spec.count) {
        const cp = new Params();
        const cw = whereClause(table, spec.filters, cp);
        const cr = await client.query(`SELECT count(*)::bigint AS c FROM ${target}${cw}`, cp.values as any[]);
        count = Number(cr.rows[0].c);
      }
      if (spec.head) return { data: null, count, status: 200 };
      let sql = `SELECT ${selectList(table, spec.columns)} FROM ${target}${where}${orderClause(table, spec.order)}`;
      if (spec.limit != null) sql += ` LIMIT ${toInt(spec.limit, 'limit')}`;
      if (spec.offset) sql += ` OFFSET ${toInt(spec.offset, 'offset')}`;
      const r = await client.query(sql, p.values as any[]);
      return { data: applySingle(r.rows, spec.single), count, status: 200 };
    }

    case 'insert':
    case 'upsert': {
      const rows = Array.isArray(spec.values) ? spec.values : [spec.values];
      if (rows.length > MAX_ROWS_PER_WRITE) throw new DbFault('Terlalu banyak baris dalam satu operasi.', 'PGRST100');
      if (rows.length === 0) return { data: spec.returning ? applySingle([], spec.single) : null, count: null, status: 201 };
      const keySet = new Set<string>();
      for (const row of rows) {
        if (!plainObject(row)) throw new DbFault('Data yang disimpan harus berupa objek.', 'PGRST100');
        for (const [k, v] of Object.entries(row)) if (v !== undefined) keySet.add(k);
      }
      const cols = [...keySet];
      for (const c of cols) if (!table.columns.has(c)) throw colNotFound(table.name, c);

      let sql: string;
      if (cols.length === 0) {
        sql = `INSERT INTO ${target} DEFAULT VALUES`;
      } else {
        const valuesSql = rows
          .map((row) => {
            const r = row as Record<string, unknown>;
            return `(${cols.map((c) => (r[c] === undefined ? 'DEFAULT' : valueParam(table.columns.get(c)!, r[c], p))).join(', ')})`;
          })
          .join(', ');
        sql = `INSERT INTO ${target} (${cols.map(q).join(', ')}) VALUES ${valuesSql}`;
      }

      if (spec.action === 'upsert') {
        const conflict = (spec.onConflict ? spec.onConflict.split(',').map((s) => s.trim()).filter(Boolean) : table.primaryKey);
        if (conflict.length === 0) throw new DbFault('Upsert membutuhkan primary key atau onConflict.', 'PGRST100');
        for (const c of conflict) if (!table.columns.has(c)) throw colNotFound(table.name, c);
        const updatable = cols.filter((c) => !conflict.includes(c));
        sql += ` ON CONFLICT (${conflict.map(q).join(', ')}) `;
        sql +=
          spec.ignoreDuplicates || updatable.length === 0
            ? 'DO NOTHING'
            : `DO UPDATE SET ${updatable.map((c) => `${q(c)} = EXCLUDED.${q(c)}`).join(', ')}`;
      }
      if (spec.returning) sql += ` RETURNING ${selectList(table, spec.columns)}`;
      const r = await client.query(sql, p.values as any[]);
      return { ...finishReturn(r.rows), status: 201 };
    }

    case 'update': {
      if (!plainObject(spec.values)) throw new DbFault('Data update harus berupa objek.', 'PGRST100');
      const cols = Object.keys(spec.values).filter((k) => (spec.values as any)[k] !== undefined);
      for (const c of cols) if (!table.columns.has(c)) throw colNotFound(table.name, c);
      if (cols.length === 0) return { data: spec.returning ? applySingle([], spec.single) : null, count: null, status: 200 };
      const sets = cols.map((c) => `${q(c)} = ${valueParam(table.columns.get(c)!, (spec.values as any)[c], p)}`);
      let sql = `UPDATE ${target} SET ${sets.join(', ')}${whereClause(table, spec.filters, p)}`;
      if (spec.returning) sql += ` RETURNING ${selectList(table, spec.columns)}`;
      const r = await client.query(sql, p.values as any[]);
      return { ...finishReturn(r.rows), status: 200 };
    }

    case 'delete': {
      let sql = `DELETE FROM ${target}${whereClause(table, spec.filters, p)}`;
      if (spec.returning) sql += ` RETURNING ${selectList(table, spec.columns)}`;
      const r = await client.query(sql, p.values as any[]);
      return { ...finishReturn(r.rows), status: 200 };
    }

    default:
      throw new DbFault(`Aksi tidak dikenal: ${String((spec as any).action)}`, 'PGRST100');
  }
}

function checkSpec(spec: unknown): asserts spec is QuerySpec {
  const s = spec as QuerySpec;
  if (!s || typeof s !== 'object') throw new DbFault('Permintaan tidak valid.', 'PGRST100');
  if (typeof s.table !== 'string' || !IDENT.test(s.table)) throw new DbFault('Nama tabel tidak valid.', 'PGRST100');
  if (!['select', 'insert', 'update', 'delete', 'upsert'].includes(s.action)) throw new DbFault('Aksi tidak valid.', 'PGRST100');
  if (!Array.isArray(s.filters)) s.filters = [];
  if (!Array.isArray(s.order)) s.order = [];
}

export async function executeQuery(spec: QuerySpec, claims: DbClaims | null): Promise<QueryResult> {
  try {
    checkSpec(spec);
    let attempt = 0;
    for (;;) {
      try {
        const out = await withDbContext(claims, async (client) => {
          if (spec.table !== 'user_profiles' && spec.table !== 'audit_logs') {
            await requireModuleProfile(client, claims);
          }
          return run(client, spec, attempt > 0);
        });
        return { data: out.data, error: null, count: out.count, status: out.status, statusText: 'OK' };
      } catch (e) {
        // Katalog bisa basi setelah migrasi: ulangi sekali dengan katalog baru.
        if (attempt === 0 && e instanceof DbFault && (e.code === 'PGRST204' || e.code === 'PGRST205')) {
          attempt++;
          continue;
        }
        throw e;
      }
    }
  } catch (e) {
    const { error, status } = toDbError(e);
    if (status >= 500) console.error('[db] query error:', error.message);
    return { data: null, error, count: null, status, statusText: error.message };
  }
}
