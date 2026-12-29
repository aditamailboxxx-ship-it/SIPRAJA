'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  Shield,
  Handshake,
  Globe2,
  Building,
  Lock,
  ArrowRight,
  LogOut,
  Sparkles,
  UserCheck,
  ShieldCheck,
  Building2,
  LockKeyhole
} from 'lucide-react';
import {
  getSimkerdaSession,
  clearSimkerdaSession,
  normalizeUserRole,
  isInternalRole,
  isSuperAdminRole,
  isTkksdRole,
  isAdminOpdRole,
  isAdminKecamatanRole,
  isAdminKelurahanRole,
  getCurrentUserFromSupabase,
  SimkerdaUser
} from '@/lib/simkerdaAuth';
import { AppFooter } from '@/components/layout/AppFooter';
import { UserProfileDropdown } from '@/components/layout/UserProfileDropdown';

export default function PortalPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<SimkerdaUser | null>(null);

  useEffect(() => {
    document.title = 'SIPRAJA Portal Hub | Setda Bontang';
    const session = getSimkerdaSession();
    setCurrentUser(session);

    // Sync fresh profile data from Supabase
    getCurrentUserFromSupabase().then((user) => {
      if (user) {
        setCurrentUser(user);
      }
    });
  }, []);

  const handleLogout = async () => {
    await clearSimkerdaSession();
    router.push('/');
  };

  // Strict RBAC Role Computations from Database Profile (Normalized)
  const userRole = normalizeUserRole(currentUser?.role);
  const isSuperAdmin = isSuperAdminRole(userRole);
  const isTkksd = isTkksdRole(userRole);
  const isAdminOpd = isAdminOpdRole(userRole);
  const isAdminKec = isAdminKecamatanRole(userRole);
  const isAdminKel = isAdminKelurahanRole(userRole);
  const isKecKel = isAdminKec || isAdminKel;

  // Card Access Rights
  const canAccessOtonomi = isSuperAdmin || isAdminOpd || isKecKel || isTkksd;
  const canAccessAdministrasi = isSuperAdmin || isKecKel || isAdminOpd;

  // SIMKERDA Module Destination URL based on Role
  const getSimkerdaTargetUrl = () => {
    if (isTkksd || userRole === 'TKKSD') {
      return '/simkerda/pembahasan-tkksd';
    } else if (isSuperAdmin || userRole === 'SUPER_ADMIN') {
      return '/simkerda/admin';
    } else {
      return '/simkerda/tamu';
    }
  };

  const getSimkerdaRoleLabel = () => {
    if (userRole === 'SUPER_ADMIN' || isSuperAdmin) return 'Dashboard Internal Super Admin';
    if (userRole === 'TKKSD' || isTkksd) return 'Dashboard Internal TKKSD';
    if (userRole === 'ADMIN_OPD' || isAdminOpd) return 'Portal Pengajuan Perangkat Daerah';
    if (isKecKel) return 'Portal Pengajuan Kecamatan & Kelurahan';
    return 'Portal Tamu & Publik';
  };

  const getRoleHeaderBadge = () => {
    if (!currentUser) {
      return {
        title: 'Pengguna Portal Hub',
        style: 'bg-blue-500/20 text-blue-300 border border-blue-500/40 font-bold',
        badgeText: 'TAMU / MITRA',
      };
    }

    if (isTkksd) {
      const unit = (currentUser.unit_kerja || currentUser.subUnit || '').toUpperCase();
      if (unit.includes('HUKUM')) {
        return {
          title: `${currentUser.name} - TKKSD Bagian Hukum`,
          style: 'bg-amber-400 text-[#0A2540] font-extrabold shadow-md',
          badgeText: 'TKKSD - HUKUM',
        };
      }
      if (unit.includes('BAPPERIDA')) {
        return {
          title: `${currentUser.name} - TKKSD Bapperida`,
          style: 'bg-amber-400 text-[#0A2540] font-extrabold shadow-md',
          badgeText: 'TKKSD - BAPPERIDA',
        };
      }
      if (unit.includes('INSPEKTORAT')) {
        return {
          title: `${currentUser.name} - TKKSD Inspektorat`,
          style: 'bg-amber-400 text-[#0A2540] font-extrabold shadow-md',
          badgeText: 'TKKSD - INSPEKTORAT',
        };
      }
      return {
        title: `${currentUser.name} - Tim TKKSD`,
        style: 'bg-amber-400 text-[#0A2540] font-extrabold shadow-md',
        badgeText: 'TIM TKKSD',
      };
    }
    if (isSuperAdmin) {
      return {
        title: `${currentUser.name} - Admin Bagian Pemerintahan`,
        style: 'bg-[#D4AF37] text-[#0A2540] font-extrabold shadow-md',
        badgeText: 'ADMIN BAGIAN PEMERINTAHAN',
      };
    }
    if (isAdminOpd) {
      return {
        title: `${currentUser.name} - Admin Perangkat Daerah`,
        style: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-extrabold',
        badgeText: 'ADMIN PERANGKAT DAERAH',
      };
    }
    if (isAdminKec) {
      return {
        title: `${currentUser.name} - Admin Kecamatan`,
        style: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-extrabold',
        badgeText: 'ADMIN KECAMATAN',
      };
    }
    if (isAdminKel) {
      return {
        title: `${currentUser.name} - Admin Kelurahan`,
        style: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-extrabold',
        badgeText: 'ADMIN KELURAHAN',
      };
    }
    return {
      title: `${currentUser.name} - Tamu / Mitra Kerja Sama`,
      style: 'bg-blue-500/20 text-blue-300 border border-blue-500/40 font-bold',
      badgeText: 'TAMU / MITRA',
    };
  };

  const headerInfo = getRoleHeaderBadge();

  return (
    <div className="min-h-screen bg-[#071526] text-white flex flex-col font-sans selection:bg-[#D4AF37] selection:text-[#0A2540] relative overflow-hidden bg-pattern-grid">

      {/* Background Glow */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[650px] bg-[#D4AF37]/15 rounded-full blur-[160px] pointer-events-none" />

      {/* Header Atas: Logo SIPRAJA (Kiri), Profile User + Logout (Kanan) */}
      <header className="bg-[#0A2540] border-b border-[#D4AF37]/30 py-4 px-4 sm:px-8 relative z-20 shadow-xl">
        
        {/* Ornamen Batik Pengisi Area Tengah Topbar */}
        <div className="absolute inset-0 pointer-events-none select-none z-0 overflow-hidden">
          <div 
            className="w-full h-full bg-repeat-x bg-center opacity-[0.15] contrast-125 brightness-150 grayscale"
            style={{ 
              backgroundImage: "url('/headersipraja.png')",
              backgroundSize: "auto 100%"
            }}
          />
        </div>

        <div className="max-w-7xl mx-auto flex items-center justify-between relative z-10">

          {/* Left: Logo SIPRAJA & Bontang - Dark Slate Capsule Badge */}
          <Link href="/" className="group focus:outline-none relative z-10">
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

          {/* Right: Profile User Dropdown */}
          <div className="flex items-center gap-3 relative z-10">
            <UserProfileDropdown currentUser={currentUser} />
          </div>

        </div>
      </header>

      {/* Konten Utama: 3 Menu Modul Lingkaran (Circle Cards) */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col justify-center relative z-10 my-auto">

        {/* Title Header */}
        <div className="text-center space-y-3 mb-12 relative z-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#D4AF37]/10 border border-[#D4AF37]/30 text-[#D4AF37] text-xs font-extrabold shadow-sm badge-gold-glow">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Pilih Modul Sistem Informasi Pemerintahan dan Kerja Sama Kota Bontang</span>
          </div>
          <p className="text-slate-300 text-xs sm:text-sm max-w-xl mx-auto leading-relaxed">
            Selamat datang, <strong className="text-white">{currentUser?.name || 'Pengguna SIPRAJA'}</strong>. Akses fitur modul disesuaikan dengan Role Hak Akses akun Anda.
          </p>
        </div>

        {/* 3 Circle Menu Cards with RBAC Rules */}
        {currentUser?.needsProfile && (
          <section className="mb-6 flex flex-wrap items-center gap-4 rounded-2xl border border-amber-300/40 bg-[#0A2540] p-5">
            <LockKeyhole className="text-amber-300" />
            <div className="min-w-48 flex-1">
              <h2 className="font-bold">Lengkapi profil untuk membuka modul</h2>
              <p className="mt-1 text-sm text-slate-300">Periksa nama, isi data instansi, jabatan, nomor WhatsApp, dan NIP bila diperlukan di Pengaturan Akun &amp; Password.</p>
            </div>
            <Link href="/profile" className="rounded-xl bg-[#D4AF37] px-5 py-3 text-sm font-bold text-[#071526] hover:bg-amber-300">Lengkapi Profil</Link>
          </section>
        )}
        <div inert={!currentUser || !!currentUser.needsProfile}
          className={`grid grid-cols-1 md:grid-cols-3 gap-8 ${!currentUser || currentUser.needsProfile ? 'opacity-50 grayscale' : ''}`}>

          {/* CARD 1: OTONOMI DAERAH (KHUSUS SUPER ADMIN) */}
          <div
            onClick={() => {
              if (canAccessOtonomi) router.push('/otda');
            }}
            className={`glass-card rounded-3xl p-6 border transition-all duration-300 flex flex-col h-full items-center text-center relative overflow-hidden group ${canAccessOtonomi
              ? 'border-emerald-500/50 hover:border-emerald-400 hover:scale-[1.04] shadow-2xl shadow-emerald-500/20 bg-[#0A2540]/90 cursor-pointer ring-2 ring-emerald-500/30'
              : 'border-white/10 opacity-50 bg-[#0A2540]/30 cursor-not-allowed select-none'
              }`}
          >
            {/* Status Badge - Only shown when restricted */}
            {!canAccessOtonomi && (
              <div className="absolute top-4 right-4">
                <span className="px-3 py-1 text-[10px] font-extrabold rounded-full bg-slate-800 text-slate-400 border border-white/10 shadow-sm">
                  🔒 Akses Terbatas
                </span>
              </div>
            )}

            {/* Circle Icon with Blink / Pulse Glow */}
            <div className="mt-4 mb-6 relative">
              <div className={`w-28 h-28 rounded-full flex items-center justify-center transition-transform duration-500 group-hover:scale-110 shadow-2xl ${canAccessOtonomi
                ? 'bg-gradient-to-br from-emerald-400 via-teal-400 to-emerald-500 p-1 shadow-emerald-500/30 animate-pulse'
                : 'bg-slate-800/80 p-1 opacity-40'
                }`}>
                <div className="w-full h-full bg-[#0A2540] rounded-full flex items-center justify-center">
                  <Globe2 className={`w-12 h-12 ${canAccessOtonomi ? 'text-emerald-400' : 'text-slate-500'}`} />
                </div>
              </div>
            </div>

            {/* Judul Modul */}
            <h3 className="text-lg font-bold text-white mb-2 group-hover:text-emerald-400 transition-colors">
              Otonomi Daerah
            </h3>

            {/* Subteks / Deskripsi (Kunci Rata Atas Sejajar) */}
            <div className="h-12 flex items-start justify-center mb-6">
              <p className="text-xs text-slate-300 leading-relaxed max-w-[280px]">
                Layanan fasilitasi urusan otonomi daerah, dan LPPD.
              </p>
            </div>

            {/* Garis Pembatas & Tombol Aksi */}
            <div className="mt-auto w-full pt-4 border-t border-slate-800/80">
              {canAccessOtonomi ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    router.push('/otda');
                  }}
                  className="w-full py-2.5 px-4 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-semibold text-xs rounded-xl transition shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Buka Modul Otonomi &rarr;</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled
                  className="w-full py-2.5 px-4 bg-slate-900/90 text-slate-400 font-semibold text-xs rounded-xl flex items-center justify-center gap-2 cursor-not-allowed border border-white/5"
                >
                  <LockKeyhole className="w-3.5 h-3.5 text-slate-400" />
                  <span>🔒 Akses Terbatas</span>
                </button>
              )}
            </div>
          </div>

          {/* CARD 2: FASILITASI KERJA SAMA (AKSES SEMUA ROLE & DIRECT BERDASARKAN ROLE) */}
          <div
            onClick={() => router.push(getSimkerdaTargetUrl())}
            className="glass-card rounded-3xl p-6 border border-[#D4AF37] hover:border-[#D4AF37] hover:scale-[1.04] shadow-2xl shadow-[#D4AF37]/30 bg-[#0A2540]/90 cursor-pointer ring-2 ring-[#D4AF37]/50 flex flex-col h-full items-center text-center relative overflow-hidden group transition-all"
          >
            {/* Circle Icon with Bright Gold Glow & Blink/Pulse Effect */}
            <div className="mt-4 mb-6 relative">
              <div className="w-28 h-28 rounded-full bg-gradient-to-br from-[#D4AF37] via-amber-400 to-[#D4AF37] p-1 flex items-center justify-center transition-transform duration-500 group-hover:scale-110 shadow-2xl badge-gold-glow animate-pulse">
                <div className="w-full h-full bg-[#0A2540] rounded-full flex items-center justify-center">
                  <Handshake className="w-12 h-12 text-[#D4AF37]" />
                </div>
              </div>
            </div>

            {/* Judul Modul */}
            <h3 className="text-lg font-bold text-white mb-2 group-hover:text-[#D4AF37] transition-colors">
              Fasilitasi Kerja Sama
            </h3>

            {/* Subteks / Deskripsi (Kunci Rata Atas Sejajar) */}
            <div className="h-12 flex items-start justify-center mb-6">
              <p className="text-xs text-slate-300 leading-relaxed max-w-[280px]">
                Sistem Informasi Manajemen Kerja Sama Daerah (KSDD &amp; KSDPK)
              </p>
            </div>

            {/* Garis Pembatas & Tombol Aksi */}
            <div className="mt-auto w-full pt-4 border-t border-slate-800/80">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  router.push(getSimkerdaTargetUrl());
                }}
                className="w-full py-2.5 px-4 bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] hover:from-amber-300 hover:to-amber-400 text-[#0A2540] font-semibold text-xs rounded-xl transition shadow-lg hover:shadow-[#D4AF37]/30 flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Buka Modul Kerja Sama &rarr;</span>
              </button>
            </div>
          </div>

          {/* CARD 3: ADMINISTRASI PEMERINTAHAN (SUB-PORTAL ADPEM) */}
          <div
            onClick={() => {
              if (canAccessAdministrasi) router.push('/adpem');
            }}
            className={`glass-card rounded-3xl p-6 border transition-all duration-300 flex flex-col h-full items-center text-center relative overflow-hidden group ${canAccessAdministrasi
              ? 'border-blue-500/50 hover:border-blue-400 hover:scale-[1.04] shadow-2xl shadow-blue-500/20 bg-[#0A2540]/90 cursor-pointer ring-2 ring-blue-500/30'
              : 'border-white/10 opacity-50 bg-[#0A2540]/30 cursor-not-allowed select-none'
              }`}
          >
            {/* Status Badge - Only shown when restricted */}
            {!canAccessAdministrasi && (
              <div className="absolute top-4 right-4">
                <span className="px-3 py-1 text-[10px] font-extrabold rounded-full bg-slate-800 text-slate-400 border border-white/10 shadow-sm">
                  🔒 Akses Terbatas
                </span>
              </div>
            )}

            {/* Circle Icon with Blue Glow & Blink/Pulse Effect */}
            <div className="mt-4 mb-6 relative">
              <div className={`w-28 h-28 rounded-full flex items-center justify-center transition-transform duration-500 group-hover:scale-110 shadow-2xl ${canAccessAdministrasi
                ? 'bg-gradient-to-br from-blue-400 via-cyan-400 to-blue-500 p-1 shadow-blue-500/40 animate-pulse'
                : 'bg-slate-800/80 p-1 opacity-40'
                }`}>
                <div className="w-full h-full bg-[#0A2540] rounded-full flex items-center justify-center">
                  <Building className={`w-12 h-12 ${canAccessAdministrasi ? 'text-blue-400' : 'text-slate-500'}`} />
                </div>
              </div>
            </div>

            {/* Judul Modul */}
            <h3 className="text-lg font-bold text-white mb-2 group-hover:text-blue-300 transition-colors">
              Administrasi Pemerintahan
            </h3>

            {/* Subteks / Deskripsi (Kunci Rata Atas Sejajar) */}
            <div className="h-12 flex items-start justify-center mb-6">
              <p className="text-xs text-slate-300 leading-relaxed max-w-[280px]">
                Tata kelola kewilayahan, Monografi 3 Kecamatan &amp; 15 Kelurahan, serta pemetaan spasial e-Wilayah.
              </p>
            </div>

            {/* Garis Pembatas & Tombol Aksi */}
            <div className="mt-auto w-full pt-4 border-t border-slate-800/80">
              {canAccessAdministrasi ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    router.push('/adpem');
                  }}
                  className="w-full py-2.5 px-4 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-400 hover:to-indigo-500 text-white font-semibold text-xs rounded-xl transition shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Buka Modul Administrasi &rarr;</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled
                  className="w-full py-2.5 px-4 bg-slate-900/90 text-slate-400 font-semibold text-xs rounded-xl flex items-center justify-center gap-2 cursor-not-allowed border border-white/5"
                >
                  <LockKeyhole className="w-3.5 h-3.5 text-slate-400" />
                  <span>🔒 Akses Terbatas</span>
                </button>
              )}
            </div>
          </div>

        </div>

      </main>

      {/* Universal App Footer */}
      <AppFooter />
    </div>
  );
}
