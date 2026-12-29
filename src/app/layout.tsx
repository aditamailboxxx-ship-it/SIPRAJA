import type { Metadata } from 'next';
import './globals.css';
import IdleSessionManager from '@/components/auth/IdleSessionManager';
import TabSessionGuard from '@/components/auth/TabSessionGuard';
import { AuthProvider } from '@/context/AuthContext';

export const metadata: Metadata = {
  title: {
    default: 'SIPRAJA - Sistem Informasi Pemerintahan dan Kerja Sama',
    template: '%s | SIPRAJA - Sistem Informasi Pemerintahan dan Kerja Sama',
  },
  description: 'Sistem Informasi Pemerintahan dan Kerja Sama Sekretariat Daerah Kota Bontang',
  keywords: [
    'SIPRAJA',
    'SIPRAJA Kota Bontang',
    'Sistem Informasi Pemerintahan dan Kerja Sama',
    'SIMKERDA',
    'Setda Bontang',
    'Kota Bontang',
    'Kerja Sama Daerah',
    'TKKSD',
    'Pemerintah Kota Bontang',
    'Sekretariat Daerah',
  ],
  authors: [{ name: 'Bagian Pemerintahan Sekretariat Daerah Kota Bontang' }],
  icons: {
    icon: [
      { url: '/favicon.png', type: 'image/png' },
      { url: '/images/favicon-logo.png', type: 'image/png' },
    ],
    shortcut: '/favicon.png',
    apple: '/favicon.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className="scroll-smooth">
      <body className="min-h-screen bg-[#071328] text-white antialiased">
        <AuthProvider>
          <IdleSessionManager />
          <TabSessionGuard />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
