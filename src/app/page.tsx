import Image from 'next/image';
import { Handshake, Landmark, MapPinned } from 'lucide-react';
import Link from 'next/link';
import localFont from 'next/font/local';
import AppFooter from '@/components/layout/AppFooter';
import logoSipraja from '../../public/logo-sipraja.png';
import logoWbs from '../../public/logo-wbs-bontang.png';
import logoCity from '../../public/logo-bontang.png';
import AboutSipraja from './AboutSipraja';
import styles from './landing.module.css';

const jakarta = localFont({ src: './plus-jakarta-sans.woff2', weight: '200 800', display: 'swap' });

export default function HomePage() {
  return (
    <div className={styles.landing}>
      <div className={styles.scenery} aria-hidden="true">
        <Image alt="" className="object-cover object-center" fill priority sizes="100vw" src="/images/hero-bg.webp" />
      </div>
      {/* Map the original blue ink to white and the warm ink to gold, retaining alpha. */}
      <svg aria-hidden="true" width="0" height="0" className="absolute">
        <defs>
          <filter id="sipraja-gold" colorInterpolationFilters="sRGB">
            <feColorMatrix values="0 0 0 0 1
                                  -0.34 0 0.34 0 1
                                  -1.4 0 1.4 0 1
                                   0 0 0 1 0" />
          </filter>
        </defs>
      </svg>
      <header className={styles.header}>
        <div className={styles.brand}>
          <Image src={logoCity} alt="Pemerintah Kota Bontang" className="h-9 md:h-10 w-auto" />
          <Image src={logoSipraja} alt="SIPRAJA" className="h-8 md:h-9 w-auto brightness-0 invert" />
          <a href="https://wbs.bontangkota.go.id/" target="_blank" rel="noopener noreferrer"
            aria-label="Buka WBS Kota Bontang di tab baru" title="Whistleblowing System Kota Bontang"
            className="rounded-full bg-white p-0.5 transition duration-300 hover:brightness-110">
            <Image src={logoWbs} alt="WBS Bontang" className="h-9 md:h-10 w-auto" />
          </a>
        </div>
        <nav aria-label="Akses akun" className={styles.actions}>
          <Link href="/register">+ Daftar</Link>
          <Link href="/login">→ Login Portal</Link>
        </nav>
      </header>
      <main className={`${styles.hero} ${jakarta.className}`}>
        <div className={styles.intro}>
          <h1 className={styles.mark}>
            <Image src={logoSipraja} alt="SIPRAJA — Sistem Informasi Pemerintahan dan Kerja Sama"
              className={styles.identity} priority sizes="(max-width: 640px) 86vw, 550px" />
          </h1>
          <p>Platform digital terintegrasi untuk mendukung data, administrasi, dan proses kerja pemerintahan yang efektif, efisien, dan kolaboratif.</p>
        </div>
        <ul className={styles.services} aria-label="Bidang layanan SIPRAJA">
          <li><Handshake strokeWidth={1.5} aria-hidden="true" />Otonomi Daerah &amp; Kerja Sama</li>
          <li><Landmark strokeWidth={1.5} aria-hidden="true" />Administrasi Pemerintahan</li>
          <li><MapPinned strokeWidth={1.5} aria-hidden="true" />Administrasi Kewilayahan</li>
        </ul>
        <AboutSipraja />
      </main>
      <AppFooter landing />
    </div>
  );
}
