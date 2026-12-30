/**
 * Tipe bersama (dipakai browser & server) untuk lapisan database lokal.
 * Bentuk hasil sengaja meniru klien Supabase/PostgREST: { data, error, count }.
 */

export interface DbError {
  message: string;
  details: string | null;
  hint: string | null;
  code: string;
}

export interface QueryResult<T = any> {
  data: T | null;
  error: DbError | null;
  count: number | null;
  status: number;
  statusText: string;
}

export type FilterSpec =
  | { kind: 'op'; column: string; op: string; value: unknown; negate?: boolean }
  | { kind: 'logic'; logic: 'and' | 'or'; raw: string; negate?: boolean };

export interface OrderSpec {
  column: string;
  ascending: boolean;
  nullsFirst?: boolean;
}

export type QueryAction = 'select' | 'insert' | 'update' | 'delete' | 'upsert';

export interface QuerySpec {
  table: string;
  action: QueryAction;
  columns?: string;
  values?: unknown;
  filters: FilterSpec[];
  order: OrderSpec[];
  limit?: number;
  offset?: number;
  single?: 'single' | 'maybeSingle' | null;
  returning?: boolean;
  count?: 'exact' | 'planned' | 'estimated' | null;
  head?: boolean;
  onConflict?: string;
  ignoreDuplicates?: boolean;
}

export interface RpcSpec {
  fn: string;
  args?: Record<string, unknown>;
}

/** Bentuk user yang dikembalikan ke klien (mirip Supabase `User`). */
export interface AuthUser {
  id: string;
  aud: string;
  role: string;
  email: string;
  email_confirmed_at: string | null;
  phone: string;
  app_metadata: Record<string, any>;
  user_metadata: Record<string, any>;
  created_at: string | null;
  updated_at: string | null;
  last_sign_in_at: string | null;
}

export interface AuthSession {
  access_token: string;
  refresh_token: string;
  token_type: 'bearer';
  expires_in: number;
  expires_at: number;
  user: AuthUser;
}

export interface AuthApiError {
  retryAfter?: number;
  message: string;
  status: number;
  name?: string;
}
