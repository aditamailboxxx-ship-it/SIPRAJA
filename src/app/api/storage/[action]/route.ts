import { NextResponse } from 'next/server';
import { DbFault } from '@/lib/localdb/errors';
import { claimsFromRequest, isSameOrigin } from '@/lib/localdb/request';
import { fileResponse, jsonError } from '@/lib/localdb/serve';
import {
  createSignedObject,
  getReadableObject,
  listObjects,
  readObjectFile,
  removeObjects,
  toStorageFault,
  uploadObject,
} from '@/lib/localdb/storage';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };
const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

function result(data: unknown, error: unknown = null, status = 200) {
  return NextResponse.json({ data, error }, { status, headers: NO_STORE });
}

/** GET /api/storage/object?bucket=...&path=...  -> unduh berkas (butuh login + lolos RLS) */
export async function GET(req: Request, ctx: { params: Promise<{ action: string }> }) {
  const { action } = await ctx.params;
  if (action !== 'object') return jsonError('Not found', 404);
  try {
    const url = new URL(req.url);
    const bucket = url.searchParams.get('bucket');
    const name = url.searchParams.get('path');
    const claims = await claimsFromRequest(req);
    const obj = await getReadableObject(claims, bucket, name);
    if (!obj) return jsonError('Object not found', 404);
    const data = await readObjectFile(bucket, name);
    if (!data) return jsonError('Object not found', 404);
    return fileResponse(data, String(name), obj.metadata, {
      download: url.searchParams.has('download') ? url.searchParams.get('download') || '' : null,
    });
  } catch (e) {
    const { error, status } = toStorageFault(e);
    return jsonError(error.message, status);
  }
}

export async function POST(req: Request, ctx: { params: Promise<{ action: string }> }) {
  const { action } = await ctx.params;
  if (!isSameOrigin(req)) return result(null, { message: 'Permintaan ditolak.', statusCode: '403', error: 'Forbidden' }, 403);
  try {
    const claims = await claimsFromRequest(req);

    if (action === 'upload') {
      if (!claims) return jsonError('Silakan masuk.',401);
      if (Number(req.headers.get('content-length')) > MAX_UPLOAD_BYTES + 1048576) return jsonError('Berkas terlalu besar.',413);
      const form = await req.formData();
      const file = form.get('file');
      if (!(file instanceof Blob)) throw new DbFault('Berkas tidak ditemukan pada permintaan.', 'STORAGE', 400);
      if (file.size > MAX_UPLOAD_BYTES) throw new DbFault('The object exceeded the maximum allowed size', 'STORAGE', 413);
      const contentType = String(form.get('contentType') || file.type || '');
      const upsert = String(form.get('upsert') || '') === 'true';
      const buf = Buffer.from(await file.arrayBuffer());
      const out = await uploadObject(claims, form.get('bucket'), form.get('path'), buf, contentType, upsert);
      return result(out);
    }

    const isJson = (req.headers.get('content-type') || '').includes('application/json');
    if (!isJson) throw new DbFault('Content-Type harus application/json.', 'STORAGE', 415);
    const body = (await req.json()) as Record<string, any>;

    if (action === 'sign') {
      const out = await createSignedObject(claims, body.bucket, body.path, Number(body.expiresIn));
      return result(out);
    }
    if (action === 'remove') {
      const out = await removeObjects(claims, body.bucket, body.paths);
      return result(out);
    }
    if (action === 'list') {
      const out = await listObjects(claims, body.bucket, body.prefix, {
        limit: body.limit,
        offset: body.offset,
        search: body.search,
      });
      return result(out);
    }
    return result(null, { message: 'Not found', statusCode: '404', error: 'not_found' }, 404);
  } catch (e) {
    const { error, status } = toStorageFault(e);
    return result(null, error, status >= 500 ? 500 : 200);
  }
}
