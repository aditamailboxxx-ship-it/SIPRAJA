import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Pendaftaran Akun',
  description: 'Pendaftaran akun baru layanan terpadu SIPRAJA Sekretariat Daerah Kota Bontang',
};

export default function RegisterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
