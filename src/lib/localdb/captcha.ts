import { AuthFault } from './auth';

/**
 * Verifikasi Cloudflare Turnstile di server (wajib untuk produksi).
 * Aktif hanya bila TURNSTILE_SECRET_KEY diisi (butuh akses internet dari server).
 * Untuk mode lokal tanpa internet, biarkan kosong dan set NEXT_PUBLIC_DISABLE_CAPTCHA=true.
 */
export async function verifyCaptcha(token: unknown, ip: string): Promise<void> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  const siteKey = process.env.NEXT_PUBLIC_CLOUDFLARE_TURNSTILE_SITE_KEY?.trim();
  const disabled = process.env.NEXT_PUBLIC_DISABLE_CAPTCHA === 'true';
  const production = process.env.NODE_ENV === 'production';
  if (!production && disabled && !secret) return;
  // Cloudflare menyediakan kunci uji publik untuk skenario sukses, gagal, dan token terpakai.
  const testKey = /^[123]x0+(?:AA|AB|BB|FF)$/;
  const testing = !production && testKey.test(secret ?? '') && testKey.test(siteKey ?? '');
  if (!secret || !siteKey || disabled || (!testing && (testKey.test(secret) || testKey.test(siteKey)))) {
    throw new AuthFault('Konfigurasi CAPTCHA server belum lengkap.', 503);
  }
  // Gunakan origin yang dikonfigurasi operator, bukan header dari permintaan.
  let expectedHostname: string | undefined;
  if (!testing) {
    try {
      const url = new URL(process.env.APP_URL ?? '');
      if (url.protocol !== 'https:' || url.username || url.password ||
          url.pathname !== '/' || url.search || url.hash) throw new Error();
      expectedHostname = url.hostname;
    } catch {
      throw new AuthFault('Konfigurasi APP_URL untuk CAPTCHA tidak valid.', 503);
    }
  }
  if (typeof token !== 'string' || token.length < 10 || token.length > 2048) {
    throw new AuthFault('Verifikasi CAPTCHA diperlukan.', 400);
  }
  try {
    const body = new URLSearchParams({ secret, response: token });
    if (ip && ip !== 'local') body.set('remoteip', ip);
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body,
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error();
    const json = (await res.json()) as { success?: boolean; hostname?: string };
    if (json.success !== true || (expectedHostname &&
        (typeof json.hostname !== 'string' || json.hostname.toLowerCase() !== expectedHostname))) {
      throw new AuthFault('Verifikasi CAPTCHA gagal. Muat ulang halaman lalu coba lagi.', 400);
    }
  } catch (e) {
    if (e instanceof AuthFault) throw e;
    throw new AuthFault('Server tidak dapat memverifikasi CAPTCHA (periksa koneksi internet server).', 503);
  }
}
