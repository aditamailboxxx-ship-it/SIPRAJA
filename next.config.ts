import type { NextConfig } from 'next';

const securityHeaders = [
  { key: 'Content-Security-Policy', value: "base-uri 'self'; frame-ancestors 'self'; object-src 'self' blob:; form-action 'self' https://accounts.google.com" },
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // Gunakan SAMEORIGIN agar tetap bisa di-embed di domain sendiri jika perlu
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  // HSTS aktif 1 tahun (pastikan production memakai HTTPS)
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
  // Mengizinkan lokasi/kamera hanya untuk domain sendiri jika ada fitur terkait
  { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=(self)' },
];

const nextConfig: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production',
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
    ];
  },
  async redirects() {
    return [
      {
        source: '/adpem/e-wilayah',
        destination: 'https://geoportal.bontangkota.go.id/catalogue/#/dashboard/86',
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
