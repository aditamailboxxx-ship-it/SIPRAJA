import { claimsFromRequest } from '@/lib/localdb/request';
import { fileResponse, jsonError } from '@/lib/localdb/serve';
import { verifyStorageToken } from '@/lib/localdb/session';
import {
  getReadableObject,
  isBucketPublic,
  normalizeObjectName,
  objectExistsAsOwner,
  readObjectFile,
  toStorageFault,
} from '@/lib/localdb/storage';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * URL berkas (format sama dengan Supabase agar data lama tetap terbaca):
 *   /storage/v1/object/sign/<bucket>/<path>?token=...   (URL bertanda tangan)
 *   /storage/v1/object/public/<bucket>/<path>           (bucket publik, mis. avatars)
 *   /storage/v1/object/authenticated/<bucket>/<path>    (butuh login + lolos RLS)
 */
export async function GET(
  req: Request,
  ctx: { params: Promise<{ mode: string; bucket: string; path: string[] }> }
) {
  try {
    const { mode, bucket, path: segs } = await ctx.params;
    const name = normalizeObjectName(segs.map((s) => decodeURIComponent(s)).join('/'));
    const url = new URL(req.url);
    const download = url.searchParams.has('download') ? url.searchParams.get('download') || '' : null;

    let metadata: Record<string, any> | null = null;

    if (mode === 'sign') {
      const t = await verifyStorageToken(url.searchParams.get('token'));
      if (!t || t.bucket !== bucket || t.name !== name) return jsonError('Invalid or expired token', 401);
      const obj = await getReadableObject(await claimsFromRequest(req), bucket, name);
      if (!obj) return jsonError('Object not found', 404);
      metadata = obj.metadata;
    } else if (mode === 'public') {
      if (!(await isBucketPublic(bucket))) return jsonError('Bucket not found', 404);
      const obj = await objectExistsAsOwner(bucket, name);
      if (!obj) return jsonError('Object not found', 404);
      metadata = obj.metadata;
    } else if (mode === 'authenticated') {
      const obj = await getReadableObject(await claimsFromRequest(req), bucket, name);
      if (!obj) return jsonError('Object not found', 404);
      metadata = obj.metadata;
    } else {
      return jsonError('Not found', 404);
    }

    const data = await readObjectFile(bucket, name);
    if (!data) return jsonError('Object not found', 404);
    return fileResponse(data, name, metadata, { download });
  } catch (e) {
    const { error, status } = toStorageFault(e);
    return jsonError(error.message, status);
  }
}
