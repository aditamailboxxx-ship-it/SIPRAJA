import fs from 'node:fs/promises';
import path from 'node:path';
import { getStorageDir } from './config';
import { DbFault, toDbError } from './errors';
import { withDbContext, withOwnerContext, type DbClaims } from './pool';
import { signStorageToken } from './session';

/**
 * Penyimpanan file (pengganti Supabase Storage).
 *  - Berkas disimpan di disk: <STORAGE_DIR>/<bucket>/<path>
 *  - Metadata di tabel storage.objects. Akses (RLS) memakai policy yang sama dengan Supabase.
 */

export interface StorageFault {
  message: string;
  statusCode: string;
  error: string;
}

const BUCKET_RE = /^[A-Za-z0-9_-]{1,64}$/;

const EXT_MIME: Record<string, string> = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  txt: 'text/plain',
  csv: 'text/csv',
};

export function mimeFromName(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase() || '';
  return EXT_MIME[ext] || 'application/octet-stream';
}

export function toStorageFault(e: unknown): { error: StorageFault; status: number } {
  const { error, status } = toDbError(e);
  let message = error.message;
  let st = status;
  if (error.code === '42501') {
    message = 'new row violates row-level security policy';
    st = 403;
  } else if (error.code === '23505') {
    message = 'The resource already exists';
    st = 409;
  }
  return {
    error: {
      message,
      statusCode: String(st),
      error: st === 403 ? 'Unauthorized' : st === 404 ? 'not_found' : st === 409 ? 'Duplicate' : 'Error',
    },
    status: st,
  };
}

export function assertBucket(bucket: unknown): string {
  if (typeof bucket !== 'string' || !BUCKET_RE.test(bucket)) {
    throw new DbFault('Bucket tidak valid', 'STORAGE', 400);
  }
  return bucket;
}

export function normalizeObjectName(name: unknown): string {
  if (typeof name !== 'string') throw new DbFault('Path berkas tidak valid', 'STORAGE', 400);
  const n = name.replace(/\\/g, '/').replace(/^\/+/, '').replace(/\/{2,}/g, '/');
  if (!n || n.length > 1024 || n.includes('\0')) throw new DbFault('Path berkas tidak valid', 'STORAGE', 400);
  if (n.split('/').some((seg) => seg === '..' || seg === '.' || seg === '')) {
    throw new DbFault('Path berkas tidak valid', 'STORAGE', 400);
  }
  return n;
}

function diskPath(bucket: string, name: string): string {
  const root = path.resolve(getStorageDir(), bucket);
  const full = path.resolve(root, name);
  if (full !== root && !full.startsWith(root + path.sep)) {
    throw new DbFault('Path berkas tidak valid', 'STORAGE', 400);
  }
  return full;
}

interface BucketRow {
  id: string;
  public: boolean;
  file_size_limit: number | null;
  allowed_mime_types: string[] | null;
}

async function getBucket(bucket: string): Promise<BucketRow> {
  const row = await withOwnerContext(async (c) => {
    const r = await c.query(
      'SELECT id, public, file_size_limit, allowed_mime_types FROM storage.buckets WHERE id = $1',
      [bucket]
    );
    return r.rows[0] as BucketRow | undefined;
  });
  if (!row) throw new DbFault('Bucket not found', 'STORAGE', 404);
  return row;
}

export async function isBucketPublic(bucket: string): Promise<boolean> {
  try {
    return (await getBucket(assertBucket(bucket))).public === true;
  } catch {
    return false;
  }
}

export async function uploadObject(
  claims: DbClaims | null,
  bucketIn: unknown,
  nameIn: unknown,
  data: Buffer,
  contentType: string,
  upsert: boolean
): Promise<{ path: string; id: string; fullPath: string }> {
  const bucket = assertBucket(bucketIn);
  const name = normalizeObjectName(nameIn);
  const b = await getBucket(bucket);

  if (b.file_size_limit && data.length > Number(b.file_size_limit)) {
    throw new DbFault('The object exceeded the maximum allowed size', 'STORAGE', 413);
  }
  let mime = (contentType || '').split(';')[0].trim().toLowerCase();
  if (!mime || mime === 'application/octet-stream') mime = mimeFromName(name);
  if (b.allowed_mime_types && b.allowed_mime_types.length > 0 && !b.allowed_mime_types.includes(mime)) {
    throw new DbFault(`mime type ${mime} is not supported`, 'STORAGE', 415);
  }

  // Pemeriksaan awal format, bukan pengganti pemindaian antivirus.
  const ext = path.extname(name).slice(1).toLowerCase();
  const starts = (hex: string) => data.subarray(0,hex.length/2).equals(Buffer.from(hex,'hex'));
  const office = starts('504b0304') && data.includes('[Content_Types].xml');
  const valid = {
    pdf: starts('255044462d') && data.subarray(-2048).includes('%%EOF'),
    png: starts('89504e470d0a1a0a'), jpg: starts('ffd8ff'), jpeg: starts('ffd8ff'),
    webp: starts('52494646') && data.toString('ascii',8,12)==='WEBP',
    gif: starts('474946383761') || starts('474946383961'),
    doc: starts('d0cf11e0a1b11ae1'), xls: starts('d0cf11e0a1b11ae1'),
    docx: office && data.includes('word/document.xml'), xlsx: office && data.includes('xl/workbook.xml'),
  };
  if (data.length > 50*1024*1024 || mime !== mimeFromName(name) || !Object.hasOwn(valid,ext) || !valid[ext as keyof typeof valid]) {
    throw new DbFault('Format atau isi berkas tidak sesuai.', 'STORAGE', 415);
  }
  const target = diskPath(bucket, name);
  const id = await withDbContext(claims, async (c) => {
    const metadata = JSON.stringify({ size: data.length, mimetype: mime, cacheControl: 'max-age=3600' });
    const r = upsert
      ? await c.query(
          `INSERT INTO storage.objects (bucket_id, name, owner, metadata)
           VALUES ($1, $2, auth.uid(), $3::jsonb)
           ON CONFLICT (bucket_id, name)
           DO UPDATE SET updated_at = NOW(), last_accessed_at = NOW(), metadata = EXCLUDED.metadata
           RETURNING id`,
          [bucket, name, metadata]
        )
      : await c.query(
          `INSERT INTO storage.objects (bucket_id, name, owner, metadata)
           VALUES ($1, $2, auth.uid(), $3::jsonb) RETURNING id`,
          [bucket, name, metadata]
        );
    // Tulis file di dalam transaksi: bila gagal, catatan DB ikut dibatalkan.
    await fs.mkdir(path.dirname(target), { recursive: true });
    const tmp = `${target}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmp, data);
    await fs.rename(tmp, target);
    return r.rows[0].id as string;
  });
  return { path: name, id, fullPath: `${bucket}/${name}` };
}

/** Cek akses baca lewat RLS: mengembalikan metadata bila pemanggil boleh membaca objek. */
export async function getReadableObject(
  claims: DbClaims | null,
  bucketIn: unknown,
  nameIn: unknown
): Promise<{ id: string; metadata: Record<string, any> } | null> {
  const bucket = assertBucket(bucketIn);
  const name = normalizeObjectName(nameIn);
  return withDbContext(claims, async (c) => {
    const r = await c.query('SELECT id, metadata FROM storage.objects WHERE bucket_id = $1 AND name = $2', [bucket, name]);
    return (r.rows[0] as { id: string; metadata: Record<string, any> }) || null;
  });
}

/** Objek ada di database (tanpa RLS) — dipakai untuk URL bertanda tangan & bucket publik. */
export async function objectExistsAsOwner(bucketIn: unknown, nameIn: unknown): Promise<{ metadata: Record<string, any> } | null> {
  const bucket = assertBucket(bucketIn);
  const name = normalizeObjectName(nameIn);
  return withOwnerContext(async (c) => {
    const r = await c.query('SELECT metadata FROM storage.objects WHERE bucket_id = $1 AND name = $2', [bucket, name]);
    return (r.rows[0] as { metadata: Record<string, any> }) || null;
  });
}

export async function readObjectFile(bucketIn: unknown, nameIn: unknown): Promise<Buffer | null> {
  const bucket = assertBucket(bucketIn);
  const name = normalizeObjectName(nameIn);
  try {
    return await fs.readFile(diskPath(bucket, name));
  } catch (e: any) {
    if (e?.code === 'ENOENT') return null;
    throw e;
  }
}

export async function createSignedObject(
  claims: DbClaims | null,
  bucketIn: unknown,
  nameIn: unknown,
  expiresIn: number
): Promise<{ signedURL: string; path: string; token: string }> {
  const bucket = assertBucket(bucketIn);
  const name = normalizeObjectName(nameIn);
  const obj = await getReadableObject(claims, bucket, name);
  if (!obj) throw new DbFault('Object not found', 'STORAGE', 404);
  const ttl = Number.isFinite(expiresIn) && expiresIn > 0 ? Math.min(expiresIn, 900) : 900;
  const token = await signStorageToken(bucket, name, ttl);
  const encoded = name.split('/').map(encodeURIComponent).join('/');
  return { signedURL: `/storage/v1/object/authenticated/${bucket}/${encoded}`, path: name, token };
}

export async function removeObjects(
  claims: DbClaims | null,
  bucketIn: unknown,
  namesIn: unknown
): Promise<{ name: string }[]> {
  const bucket = assertBucket(bucketIn);
  if (!Array.isArray(namesIn)) throw new DbFault('Daftar path tidak valid', 'STORAGE', 400);
  const names = namesIn.map(normalizeObjectName);
  if (names.length === 0) return [];
  const removed = await withDbContext(claims, async (c) => {
    const r = await c.query(
      'DELETE FROM storage.objects WHERE bucket_id = $1 AND name = ANY($2::text[]) RETURNING name',
      [bucket, names]
    );
    return r.rows.map((x) => x.name as string);
  });
  for (const n of removed) {
    try {
      await fs.unlink(diskPath(bucket, n));
    } catch {
      /* file sudah tidak ada */
    }
  }
  return removed.map((name) => ({ name }));
}

export async function listObjects(
  claims: DbClaims | null,
  bucketIn: unknown,
  prefixIn: unknown,
  opts: { limit?: number; offset?: number; search?: string } = {}
): Promise<any[]> {
  const bucket = assertBucket(bucketIn);
  let prefix = typeof prefixIn === 'string' ? prefixIn.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '') : '';
  if (prefix.split('/').some((s) => s === '..')) throw new DbFault('Path tidak valid', 'STORAGE', 400);
  const like = (prefix ? prefix + '/' : '').replace(/[%_\\]/g, '\\$&') + '%';
  const limit = Math.min(Math.max(Number(opts.limit) || 100, 1), 1000);
  const offset = Math.max(Number(opts.offset) || 0, 0);
  return withDbContext(claims, async (c) => {
    const r = await c.query(
      `SELECT id, name, created_at, updated_at, last_accessed_at, metadata
         FROM storage.objects
        WHERE bucket_id = $1 AND name LIKE $2
        ORDER BY name LIMIT $3 OFFSET $4`,
      [bucket, like, limit, offset]
    );
    const seen = new Set<string>();
    const out: any[] = [];
    for (const row of r.rows) {
      const rest: string = row.name.slice(prefix ? prefix.length + 1 : 0);
      const first = rest.split('/')[0];
      if (rest.includes('/')) {
        if (seen.has(first)) continue;
        seen.add(first);
        out.push({ name: first, id: null, updated_at: null, created_at: null, last_accessed_at: null, metadata: null });
      } else {
        if (opts.search && !rest.toLowerCase().includes(String(opts.search).toLowerCase())) continue;
        out.push({ ...row, name: rest });
      }
    }
    return out;
  });
}
