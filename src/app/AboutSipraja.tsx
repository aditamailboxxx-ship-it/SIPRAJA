'use client';

import { useRef } from 'react';
import Image from 'next/image';
import { Info, X } from 'lucide-react';
import logo from '../../public/logo-sipraja.png';
import styles from './landing.module.css';

export default function AboutSipraja() {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <div className={styles.cta}>
        <button type="button" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
          <Info aria-hidden="true" size={18} /> Tentang SIPRAJA
        </button>
      </div>
      <dialog ref={dialog} aria-labelledby="about-title" className={styles.dialog}
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
        <div className="relative p-6 sm:p-9">
          <button type="button" aria-label="Tutup" onClick={() => dialog.current?.close()}
            className="absolute right-3 top-3 rounded-full p-3 hover:bg-white/10 cursor-pointer">
            <X size={21} />
          </button>
          <Image src={logo} alt="" width={156} className={styles.identity} />
          <h2 id="about-title" className="mt-5 mb-3 text-2xl font-bold text-white">Tentang SIPRAJA</h2>
          <p>Sistem Informasi Pemerintahan dan Kerja Sama (SIPRAJA) adalah portal layanan Pemerintah Kota Bontang. Portal ini membantu perangkat daerah dan mitra mengelola data, menyusun laporan, dan memantau usulan kerja sama dalam satu tempat.</p>
          <h3>Modul layanan</h3>
          <ul className="list-disc pl-5 space-y-2 marker:text-[#ffb800]">
            <li><strong>Otonomi Daerah</strong> — fasilitasi dan laporan penyelenggaraan pemerintahan daerah (LPPD).</li>
            <li><strong>Fasilitasi Kerja Sama</strong> — pengajuan, pembahasan, dan pemantauan kerja sama daerah.</li>
            <li><strong>Administrasi Pemerintahan</strong> — monografi wilayah, kinerja tematik, dan akses Geoportal Kota Bontang.</li>
          </ul>
          <h3>Pengelola</h3>
          <p>Bagian Pemerintahan Sekretariat Daerah Kota Bontang</p>
        </div>
      </dialog>
    </>
  );
}
