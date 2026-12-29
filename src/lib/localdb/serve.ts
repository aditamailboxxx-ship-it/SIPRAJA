import { mimeFromName } from './storage';

/** Membuat Response untuk berkas storage dengan header aman. */
export function fileResponse(
  data: Buffer,
  name: string,
  metadata: Record<string, any> | null | undefined,
  opts: { download?: string | null } = {}
): Response {
  const storedMime = typeof metadata?.mimetype === 'string' ? metadata.mimetype : '';
  const mime = storedMime || mimeFromName(name);
  const fileName = name.split('/').pop() || 'berkas';
  const disposition = opts.download !== undefined && opts.download !== null
    ? `attachment; filename*=UTF-8''${encodeURIComponent(opts.download || fileName)}`
    : `inline; filename*=UTF-8''${encodeURIComponent(fileName)}`;

  const headers: Record<string, string> = {
    'Content-Type': mime,
    'Content-Length': String(data.length),
    'Content-Disposition': disposition,
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
  };
  // Berkas selain PDF/gambar dijalankan dalam sandbox agar skrip di dalamnya tidak aktif.
  if (!mime.startsWith('image/') && mime !== 'application/pdf') {
    headers['Content-Security-Policy'] = "default-src 'none'; sandbox";
  }
  return new Response(new Uint8Array(data), { status: 200, headers });
}

export function jsonError(message: string, status: number): Response {
  return new Response(JSON.stringify({ error: message, message, statusCode: String(status) }), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}
