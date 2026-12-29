'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, usePathname } from 'next/navigation';
import { 
  getSimkerdaSession, 
  getCurrentUserFromSupabase,
  isSuperAdminRole,
  isTkksdRole,
  isAdminOpdRole,
  isAdminKecamatanRole,
  isAdminKelurahanRole,
  SimkerdaUser 
} from '@/lib/simkerdaAuth';
import { UserProfileDropdown } from '@/components/layout/UserProfileDropdown';

interface SimkerdaNavbarProps {
  title?: string;
  subtitle?: string;
}

export const SimkerdaNavbar: React.FC<SimkerdaNavbarProps> = ({ 
  title, 
  subtitle 
}) => {
  const router = useRouter();
  const pathname = usePathname() || '';
  const [currentUser, setCurrentUser] = useState<SimkerdaUser | null>(null);

  const getModuleTitle = (path: string, propTitle?: string): string => {
    if (path.startsWith('/otda/lppd')) return 'e-LPPD';
    if (path.startsWith('/otda/fasilitasi')) return 'Layanan Administrasi';
    if (path.startsWith('/otda')) return 'Fasilitasi Otonomi Daerah';
    if (path.startsWith('/adpem/monografi')) return 'e-Monografi';
    if (path.startsWith('/adpem/kinerja-tematik')) return 'e-kinerja';
    if (path.startsWith('/adpem')) return 'Fasilitasi Administrasi Pemerintahan';
    if (path.startsWith('/simkerda')) return 'Fasilitasi Kerja Sama Daerah';
    return propTitle || 'SIPRAJA';
  };

  const moduleTitle = getModuleTitle(pathname, title);

  useEffect(() => {
    const session = getSimkerdaSession();
    setCurrentUser(session);

    getCurrentUserFromSupabase().then((u) => {
      if (u) setCurrentUser(u);
    });

    const handleAuthChange = () => {
      setCurrentUser(getSimkerdaSession());
    };
    window.addEventListener('govsphere_auth_changed', handleAuthChange);
    return () => {
      window.removeEventListener('govsphere_auth_changed', handleAuthChange);
    };
  }, []);

  const getRoleBadge = (role?: string) => {
    if (!role) {
      return {
        label: 'TAMU / MITRA KERJA SAMA',
        style: 'bg-blue-500/20 text-blue-300 border border-blue-500/40 font-bold',
      };
    }

    if (isTkksdRole(role)) {
      const unit = (currentUser?.unit_kerja || currentUser?.subUnit || '').toUpperCase();
      if (unit.includes('HUKUM')) {
        return {
          label: 'TKKSD - BAGIAN HUKUM',
          style: 'bg-amber-400 text-[#0A2540] font-extrabold shadow-md',
        };
      }
      if (unit.includes('BAPPERIDA')) {
        return {
          label: 'TKKSD - BAPPERIDA',
          style: 'bg-amber-400 text-[#0A2540] font-extrabold shadow-md',
        };
      }
      if (unit.includes('INSPEKTORAT')) {
        return {
          label: 'TKKSD - INSPEKTORAT',
          style: 'bg-amber-400 text-[#0A2540] font-extrabold shadow-md',
        };
      }
      return {
        label: 'TIM TKKSD BONTANG',
        style: 'bg-amber-400 text-[#0A2540] font-extrabold shadow-md',
      };
    }

    if (isSuperAdminRole(role)) {
      return {
        label: 'ADMIN BAGIAN PEMERINTAHAN',
        style: 'bg-[#D4AF37] text-[#0A2540] font-extrabold shadow-md',
      };
    }

    if (isAdminOpdRole(role)) {
      const sub = (currentUser?.subUnit || currentUser?.institution || '').toUpperCase();
      let shortName = '';
      if (sub.includes('BAPPERIDA') || sub.includes('PERENCANAAN')) shortName = ' (BAPPERIDA)';
      else if (sub.includes('DISDIKBUD') || sub.includes('PENDIDIKAN')) shortName = ' (DISDIKBUD)';
      else if (sub.includes('DINKES') || sub.includes('KESEHATAN')) shortName = ' (DINKES)';
      else if (sub.includes('PUPR')) shortName = ' (PUPR)';
      else if (sub.includes('BPBD')) shortName = ' (BPBD)';

      return {
        label: `ADMIN PERANGKAT DAERAH${shortName}`,
        style: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-extrabold',
      };
    }

    if (isAdminKecamatanRole(role)) {
      return {
        label: 'ADMIN KECAMATAN',
        style: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-extrabold',
      };
    }

    if (isAdminKelurahanRole(role)) {
      return {
        label: 'ADMIN KELURAHAN',
        style: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-extrabold',
      };
    }

    return {
      label: 'TAMU / MITRA KERJA SAMA',
      style: 'bg-blue-500/20 text-blue-300 border border-blue-500/40 font-bold',
    };
  };

  const badgeInfo = getRoleBadge(currentUser?.role);

  return (
    <header className="bg-[#0A2540] border-b border-[#D4AF37]/30 py-3.5 px-4 sm:px-8 relative z-50 shadow-2xl font-sans">
      
      {/* Ornamen Batik Pengisi Area Tengah Topbar (overflow-hidden khusus pada wrapper ornamen) */}
      <div className="absolute inset-0 pointer-events-none select-none z-0 overflow-hidden">
        <div 
          className="w-full h-full bg-repeat-x bg-center opacity-[0.15] contrast-125 brightness-150 grayscale"
          style={{ 
            backgroundImage: "url('/headersipraja.png')",
            backgroundSize: "auto 100%"
          }}
        />
      </div>

      <div className="w-full mx-auto flex items-center justify-between relative z-10 gap-4">
        
        {/* 1. POSISI KIRI (CAPSULE LOGO + JUDUL MODUL DINAMIS) */}
        <div className="flex items-center shrink-0 relative z-10">
          <Link href="/portal" className="group focus:outline-none">
            <div className="flex items-center gap-3 px-3.5 py-1.5 rounded-full border border-slate-700/80 bg-slate-900 shadow-md group-hover:border-slate-600 transition">
              {/* Logo Pemkot Bontang */}
              <Image 
                src="/logo-bontang.png" 
                alt="Pemerintah Kota Bontang" 
                width={28} 
                height={34} 
                className="w-7 h-8 object-contain" 
                priority 
              />

              {/* Garis Pembatas Vertikal Halus */}
              <div className="w-px h-5 bg-slate-700" />

              {/* Logo SIPRAJA (Tampil putih kontras) */}
              <Image 
                src="/logo-sipraja.png" 
                alt="SIPRAJA" 
                width={120} 
                height={32} 
                className="h-7 w-auto object-contain brightness-0 invert opacity-95" 
                priority 
              />
            </div>
          </Link>

          {/* Judul Modul Dinamis di Sebelah Kanan Kapsul */}
          <div className="flex flex-col ml-3 text-left">
            <span className="text-sm md:text-base font-bold text-amber-500 leading-tight">
              {moduleTitle}
            </span>
            <span className="text-[11px] md:text-xs text-white/90 font-medium">
              Sekretariat Daerah Kota Bontang
            </span>
          </div>
        </div>

        {/* 2. POSISI KANAN: HANYA MENYISAKAN PILL PROFIL PENGGUNA */}
        <div className="flex items-center gap-3 shrink-0 relative z-10">
          {currentUser ? (
            <UserProfileDropdown currentUser={currentUser} />
          ) : (
            <Link
              href="/login"
              className="px-4 py-2 bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] text-[#0A2540] font-extrabold text-xs rounded-xl shadow-md"
            >
              Login Sistem
            </Link>
          )}
        </div>

      </div>
    </header>
  );
};

export default SimkerdaNavbar;

