import type { DbError } from './types';

/** Error terkontrol yang dilempar kode kita sendiri (meniru error PostgREST). */
export class DbFault extends Error {
  code: string;
  status: number;
  details: string | null;
  hint: string | null;
  constructor(message: string, code = 'PGRST000', status = 400, details: string | null = null, hint: string | null = null) {
    super(message);
    this.code = code;
    this.status = status;
    this.details = details;
    this.hint = hint;
  }
}

const PG_STATUS: Record<string, number> = {
  '42501': 403, // insufficient_privilege / pelanggaran RLS
  '23505': 409, // unique_violation
  '23503': 409, // foreign_key_violation
  '23502': 400, // not_null_violation
  '23514': 400, // check_violation
  '22P02': 400, // invalid_text_representation
  '42P01': 404, // undefined_table
  '42703': 400, // undefined_column
  '42883': 404, // undefined_function
  '57014': 504, // query_canceled (timeout)
  P0001: 400, // raise_exception
};

export function toDbError(e: unknown): { error: DbError; status: number } {
  if (e instanceof DbFault) {
    return {
      error: { message: e.message, details: e.details, hint: e.hint, code: e.code },
      status: e.status,
    };
  }
  const err = e as { code?: string; message?: string; detail?: string; hint?: string };
  const code = typeof err?.code === 'string' ? err.code : 'XX000';
  const isPg = /^[0-9A-Z]{5}$/.test(code);
  return {
    error: {
      message: err?.message || 'Terjadi kesalahan pada database.',
      details: err?.detail || null,
      hint: err?.hint || null,
      code,
    },
    status: isPg ? PG_STATUS[code] || 400 : 500,
  };
}
