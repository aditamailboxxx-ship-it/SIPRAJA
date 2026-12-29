import type { DbError, FilterSpec, QueryAction, QueryResult, QuerySpec } from './types';

/**
 * Query builder yang kompatibel dengan API klien Supabase (supabase.from(...).select().eq() dst).
 * Builder hanya menyusun `QuerySpec`; eksekusinya diserahkan ke fungsi `exec`
 * (browser -> fetch ke /api/db/query, server -> langsung ke database).
 */
export type Executor = (spec: QuerySpec) => Promise<QueryResult>;

export function errorResult(message: string, code = 'CLIENT_ERROR', status = 0): QueryResult {
  const error: DbError = { message, details: null, hint: null, code };
  return { data: null, error, count: null, status, statusText: message };
}

export class QueryBuilder<T = any> implements PromiseLike<QueryResult<T>> {
  private spec: QuerySpec;
  private shouldThrow = false;

  constructor(private readonly exec: Executor, table: string) {
    this.spec = { table, action: 'select', filters: [], order: [] };
  }

  // --- aksi ---------------------------------------------------------------
  select(columns?: string, options?: { count?: 'exact' | 'planned' | 'estimated'; head?: boolean }): this {
    if (this.spec.action === 'select') {
      this.spec.columns = columns ?? '*';
    } else {
      this.spec.returning = true;
      this.spec.columns = columns ?? '*';
    }
    if (options?.count) this.spec.count = options.count;
    if (options?.head) this.spec.head = true;
    return this;
  }

  insert(values: unknown, _options?: { count?: string; defaultToNull?: boolean }): this {
    this.setAction('insert', values);
    return this;
  }

  upsert(
    values: unknown,
    options?: { onConflict?: string; ignoreDuplicates?: boolean; count?: string; defaultToNull?: boolean }
  ): this {
    this.setAction('upsert', values);
    if (options?.onConflict) this.spec.onConflict = options.onConflict;
    if (options?.ignoreDuplicates) this.spec.ignoreDuplicates = true;
    return this;
  }

  update(values: unknown, _options?: { count?: string }): this {
    this.setAction('update', values);
    return this;
  }

  delete(_options?: { count?: string }): this {
    this.setAction('delete');
    return this;
  }

  private setAction(action: QueryAction, values?: unknown) {
    this.spec.action = action;
    this.spec.values = values;
  }

  // --- filter -------------------------------------------------------------
  private op(column: string, op: string, value: unknown, negate = false): this {
    this.spec.filters.push({ kind: 'op', column, op, value, negate } as FilterSpec);
    return this;
  }
  eq(column: string, value: unknown) { return this.op(column, 'eq', value); }
  neq(column: string, value: unknown) { return this.op(column, 'neq', value); }
  gt(column: string, value: unknown) { return this.op(column, 'gt', value); }
  gte(column: string, value: unknown) { return this.op(column, 'gte', value); }
  lt(column: string, value: unknown) { return this.op(column, 'lt', value); }
  lte(column: string, value: unknown) { return this.op(column, 'lte', value); }
  like(column: string, pattern: string) { return this.op(column, 'like', pattern); }
  ilike(column: string, pattern: string) { return this.op(column, 'ilike', pattern); }
  is(column: string, value: unknown) { return this.op(column, 'is', value); }
  in(column: string, values: readonly unknown[]) { return this.op(column, 'in', Array.from(values)); }
  contains(column: string, value: unknown) { return this.op(column, 'cs', value); }
  containedBy(column: string, value: unknown) { return this.op(column, 'cd', value); }
  overlaps(column: string, value: unknown) { return this.op(column, 'ov', value); }

  not(column: string, operator: string, value: unknown): this {
    return this.op(column, operator, value, true);
  }

  filter(column: string, operator: string, value: unknown): this {
    return this.op(column, operator, value);
  }

  match(query: Record<string, unknown>): this {
    for (const [k, v] of Object.entries(query)) this.op(k, 'eq', v);
    return this;
  }

  or(filters: string, _options?: { foreignTable?: string }): this {
    this.spec.filters.push({ kind: 'logic', logic: 'or', raw: filters });
    return this;
  }

  and(filters: string, _options?: { foreignTable?: string }): this {
    this.spec.filters.push({ kind: 'logic', logic: 'and', raw: filters });
    return this;
  }

  // --- pengaturan hasil -----------------------------------------------------
  order(column: string, options?: { ascending?: boolean; nullsFirst?: boolean; foreignTable?: string }): this {
    this.spec.order.push({ column, ascending: options?.ascending !== false, nullsFirst: options?.nullsFirst });
    return this;
  }

  limit(count: number, _options?: { foreignTable?: string }): this {
    this.spec.limit = count;
    return this;
  }

  range(from: number, to: number, _options?: { foreignTable?: string }): this {
    this.spec.offset = from;
    this.spec.limit = to - from + 1;
    return this;
  }

  single(): this {
    this.spec.single = 'single';
    return this;
  }

  maybeSingle(): this {
    this.spec.single = 'maybeSingle';
    return this;
  }

  throwOnError(): this {
    this.shouldThrow = true;
    return this;
  }

  // no-op agar kode lama tetap valid
  abortSignal(_signal: AbortSignal): this { return this; }
  returns<U>(): QueryBuilder<U> { return this as unknown as QueryBuilder<U>; }
  csv(): never { throw new Error('csv() tidak didukung pada instalasi lokal.'); }

  // --- eksekusi -------------------------------------------------------------
  private async run(): Promise<QueryResult<T>> {
    let res: QueryResult;
    try {
      res = await this.exec(this.spec);
    } catch (e) {
      res = errorResult((e as Error)?.message || 'Gagal menghubungi server database.');
    }
    if (this.shouldThrow && res.error) {
      const err = new Error(res.error.message) as Error & DbError;
      Object.assign(err, res.error);
      throw err;
    }
    return res as QueryResult<T>;
  }

  then<R1 = QueryResult<T>, R2 = never>(
    onfulfilled?: ((value: QueryResult<T>) => R1 | PromiseLike<R1>) | null,
    onrejected?: ((reason: any) => R2 | PromiseLike<R2>) | null
  ): PromiseLike<R1 | R2> {
    return this.run().then(onfulfilled, onrejected);
  }
}

/** Hasil rpc(): thenable sederhana (mendukung .single() / .maybeSingle() sebagai no-op). */
export class RpcBuilder<T = any> implements PromiseLike<QueryResult<T>> {
  constructor(private readonly exec: () => Promise<QueryResult>) {}
  single() { return this; }
  maybeSingle() { return this; }
  then<R1 = QueryResult<T>, R2 = never>(
    onfulfilled?: ((value: QueryResult<T>) => R1 | PromiseLike<R1>) | null,
    onrejected?: ((reason: any) => R2 | PromiseLike<R2>) | null
  ): PromiseLike<R1 | R2> {
    return this.exec()
      .catch((e) => errorResult((e as Error)?.message || 'Gagal memanggil fungsi database.'))
      .then(onfulfilled as any, onrejected as any) as PromiseLike<R1 | R2>;
  }
}
