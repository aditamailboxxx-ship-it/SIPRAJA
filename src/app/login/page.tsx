'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  Shield, 
  Mail, 
  Lock, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  AlertCircle,
  Clock,
  CloudUpload,
  Zap,
  ShieldCheck,
  Database
} from 'lucide-react';
import { Turnstile } from '@marsidev/react-turnstile';
import { loginWithSupabase, applyRememberMePreference } from '@/lib/simkerdaAuth';
import { GoogleAccess } from '@/components/auth/GoogleAccess';
import { AppFooter } from '@/components/layout/AppFooter';
import logoSipraja from '../../../public/logo-sipraja.png';

export default function LoginPage() {
  const router = useRouter();
  const [identity, setIdentity] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [idleNotice, setIdleNotice] = useState<boolean>(false);
  const [callbackUrl, setCallbackUrl] = useState<string | null>(null);
  // Mode lokal/intranet tanpa internet: set NEXT_PUBLIC_DISABLE_CAPTCHA=true di .env.local
  const captchaDisabled = process.env.NEXT_PUBLIC_DISABLE_CAPTCHA === 'true';
  const [captchaAttempt, setCaptchaAttempt] = useState(0);
  const [captchaToken, setCaptchaToken] = useState<string | null>(captchaDisabled ? 'captcha-dinonaktifkan-mode-lokal' : null);

  useEffect(() => {
    document.title = 'SIPRAJA - Sistem Informasi Pemerintahan dan Kerja Sama';
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      setCallbackUrl(params.get('callbackUrl'));
      if (params.get('reason') === 'idle_timeout') {
        setIdleNotice(true);
      }
    }
  }, []);

  useEffect(() => {
    if (cooldownSeconds > 0) {
      const timer = setTimeout(() => setCooldownSeconds(prev => prev - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [cooldownSeconds]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || cooldownSeconds > 0) return;
    setErrorMsg(null);

    // 1. Validasi Keberadaan Token Cloudflare Turnstile
    if (!captchaToken) {
      setErrorMsg('Silakan selesaikan verifikasi CAPTCHA terlebih dahulu.');
      return;
    }

    setIsSubmitting(true);

    const result = await loginWithSupabase(identity, password, rememberMe, captchaToken);
    setIsSubmitting(false);

    if (!result.success) {
      if (!captchaDisabled) {
        setCaptchaToken(null);
        setCaptchaAttempt(n => n + 1);
      }
      setErrorMsg(result.error || 'Email, NIP, atau kata sandi yang Anda masukkan salah.');
      setCooldownSeconds(3); // 3 seconds anti brute-force cooldown
      return;
    }

    // Tepat setelah respons login Supabase/Auth berhasil, perbarui govsphere_last_activity secara eksplisit
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('govsphere_last_activity', Date.now().toString());
      } catch {}
    }

    // Terapkan preferensi "Ingat Saya" ke cookie sesi (session cookie jika tidak dicentang)
    applyRememberMePreference(rememberMe);
    // Tandai bahwa login ini terjadi di tab saat ini, supaya TabSessionGuard
    // tidak keliru menganggap ini "tab yang dibuka setelah semua tab tertutup"
    try {
      sessionStorage.setItem('govsphere_fresh_login', '1');
    } catch {}

    const destination = callbackUrl ? callbackUrl : '/portal';
    router.push(destination);
  };

  return (
    <div className="min-h-screen bg-[#071526] text-white flex flex-col justify-between py-6 sm:px-6 lg:px-8 relative overflow-hidden bg-pattern-grid font-sans selection:bg-[#D4AF37] selection:text-[#0A2540]">
      
      {/* Background Glow */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[650px] bg-[#D4AF37]/10 rounded-full blur-[180px] pointer-events-none" />

      {/* Kontainer Utama 2 Kolom (Split Grid) */}
      <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 items-center gap-10 lg:gap-12 px-4 py-8 min-h-[calc(100vh-80px)] relative z-10 my-auto">
        
        {/* ========================================================================= */}
        {/* A. KOLOM SEBELAH KIRI (Branding, Narasi, & Kartu Fitur)                   */}
        {/* ========================================================================= */}
        <div className="flex flex-col justify-center">
          
          {/* Logo Header (Bontang + SIPRAJA dengan radial glow) - Center Aligned */}
          <div className="relative flex justify-center items-center w-full mb-6 py-2">
            <div className="absolute w-80 h-32 bg-white/70 rounded-full blur-[70px] pointer-events-none" />
            <div className="relative z-10 flex items-center justify-center gap-4">
              <img 
                src="/logo-bontang.png" 
                alt="Logo Resmi Kota Bontang" 
                className="h-14 sm:h-16 w-auto object-contain drop-shadow-md" 
              />
              <div className="h-8 w-px bg-white/20 hidden sm:block" />
              <Image 
                src={logoSipraja} 
                alt="Logo SIPRAJA" 
                className="h-12 sm:h-14 w-auto object-contain drop-shadow-md" 
                priority 
              />
            </div>
          </div>

          {/* Deskripsi Singkat Aplikasi (Rata Tengah) */}
          <p className="text-center text-sm text-slate-300 leading-relaxed font-normal max-w-xl mx-auto mb-8">
            SIPRAJA merupakan portal integrasi layanan administrasi pemerintahan, fasilitasi urusan otonomi daerah, serta tata kelola kerja sama daerah di lingkungan Pemerintah Kota Bontang yang dirancang untuk mewujudkan birokrasi modern yang terpadu, transparan, dan akuntabel.
          </p>

          {/* Grid 4 Kartu Keunggulan (2x2 Grid Modern - Center Aligned) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mx-auto w-full">
            {/* Kartu 1: Digital */}
            <div className="rounded-2xl p-4 bg-slate-900/60 border border-slate-800/80 shadow-md flex flex-col items-center text-center gap-2 hover:border-slate-700 transition">
              <div className="w-9 h-9 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400 mx-auto">
                <CloudUpload className="w-4.5 h-4.5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">Digital</h4>
                <p className="text-xs text-slate-400 leading-snug mt-0.5">
                  Paperless office, hemat biaya dan ramah lingkungan.
                </p>
              </div>
            </div>

            {/* Kartu 2: Cepat */}
            <div className="rounded-2xl p-4 bg-slate-900/60 border border-slate-800/80 shadow-md flex flex-col items-center text-center gap-2 hover:border-slate-700 transition">
              <div className="w-9 h-9 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400 mx-auto">
                <Zap className="w-4.5 h-4.5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">Cepat</h4>
                <p className="text-xs text-slate-400 leading-snug mt-0.5">
                  Memangkas birokrasi, mempercepat proses persetujuan.
                </p>
              </div>
            </div>

            {/* Kartu 3: Aman */}
            <div className="rounded-2xl p-4 bg-slate-900/60 border border-slate-800/80 shadow-md flex flex-col items-center text-center gap-2 hover:border-slate-700 transition">
              <div className="w-9 h-9 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400 mx-auto">
                <ShieldCheck className="w-4.5 h-4.5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">Aman</h4>
                <p className="text-xs text-slate-400 leading-snug mt-0.5">
                  Keamanan data terjamin dengan enkripsi standar industri.
                </p>
              </div>
            </div>

            {/* Kartu 4: Terdata */}
            <div className="rounded-2xl p-4 bg-slate-900/60 border border-slate-800/80 shadow-md flex flex-col items-center text-center gap-2 hover:border-slate-700 transition">
              <div className="w-9 h-9 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400 mx-auto">
                <Database className="w-4.5 h-4.5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">Terdata</h4>
                <p className="text-xs text-slate-400 leading-snug mt-0.5">
                  Database lengkap untuk pengambilan keputusan yang lebih baik.
                </p>
              </div>
            </div>
          </div>

          {/* Tombol Kembali ke Beranda */}
          <div className="mt-8 flex justify-center">
            <Link 
              href="/" 
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-700/80 bg-slate-900/60 text-slate-300 hover:text-white hover:bg-slate-800 transition text-xs font-semibold"
            >
              ← Kembali ke Beranda
            </Link>
          </div>

        </div>

        {/* ========================================================================= */}
        {/* B. KOLOM SEBELAH KANAN (Kartu Formulir Login)                             */}
        {/* ========================================================================= */}
        <div className="w-full max-w-md mx-auto lg:max-w-none">
          {/* Glassmorphism Card Form */}
          <div className="glass-card bg-[#0A2540]/90 py-8 px-6 sm:px-10 shadow-2xl rounded-2xl border border-[#D4AF37]/30 backdrop-blur-xl space-y-6">
            
            <div className="border-b border-white/10 pb-4">
              <h3 className="text-xl font-extrabold text-white tracking-tight">
                Masuk ke Portal
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Gunakan akun SSO Anda untuk mengakses layanan SIPRAJA
              </p>
            </div>
          
          {idleNotice && (
            <div className="p-3.5 bg-amber-500/15 border border-amber-500/40 rounded-xl text-xs text-amber-200 flex items-start gap-2.5 shadow-sm">
              <Clock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-bold text-amber-300">Sesi Berakhir Otomatis</p>
                <p className="text-[11px] text-amber-200/90 leading-relaxed">
                  Sesi Anda telah berakhir karena tidak ada aktivitas selama beberapa waktu demi keamanan akun. Silakan masuk kembali.
                </p>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 bg-red-500/20 border border-red-500/40 rounded-xl text-xs text-red-300 flex items-center gap-2 animate-shake">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <GoogleAccess remember={rememberMe} />
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            
            {/* Input Email / NIP */}
            <div>
              <label className="block text-xs font-bold text-slate-200 mb-1.5">
                Alamat Email atau NIP ASN
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  placeholder="Masukkan Email atau NIP..."
                  value={identity}
                  onChange={(e) => setIdentity(e.target.value)}
                  className="w-full bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl px-4 py-3 text-xs text-white placeholder-slate-500 focus:outline-none transition-colors"
                />
                <Mail className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />
              </div>
            </div>

            {/* Input Kata Sandi & Link Lupa kata sandi */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-200">Kata Sandi</label>
                <a 
                  href="#" 
                  onClick={(e) => { e.preventDefault(); alert('Silakan hubungi Administrator Bagian Pemerintahan Sekretariat Daerah Kota Bontang untuk riset kata sandi.'); }}
                  className="text-[11px] text-[#D4AF37] font-semibold hover:underline"
                >
                  Lupa kata sandi?
                </a>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl px-4 py-3 text-xs text-white placeholder-slate-500 focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3.5 text-slate-400 hover:text-white cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Checkbox Ingat Saya */}
            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                <input 
                  type="checkbox" 
                  checked={rememberMe} 
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded bg-[#071526] border-white/20 accent-[#D4AF37]" 
                />
                <span>Ingat Saya</span>
              </label>
            </div>

            {/* Cloudflare Turnstile CAPTCHA Widget (Centered & Dark Theme) */}
            {!captchaDisabled && (
            <div className="flex justify-center my-4">
              <Turnstile
                key={captchaAttempt}
                siteKey={process.env.NEXT_PUBLIC_CLOUDFLARE_TURNSTILE_SITE_KEY || ''}
                onSuccess={(token) => {
                  setCaptchaToken(token);
                  setErrorMsg(msg => msg === 'Silakan selesaikan verifikasi CAPTCHA terlebih dahulu.' ? null : msg);
                }}
                onError={() => {
                  setCaptchaToken(null);
                }}
                onExpire={() => {
                  setCaptchaToken(null);
                }}
                options={{
                  theme: 'dark',
                  size: 'normal',
                }}
              />
            </div>
            )}

            {/* Submit Button: "Masuk ke Sistem" */}
            <div className="pt-1">
              <button
                type="submit"
                disabled={isSubmitting || cooldownSeconds > 0}
                className="w-full py-3.5 px-4 bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] hover:from-amber-300 hover:to-amber-400 text-[#0A2540] font-extrabold text-xs rounded-xl transition-all shadow-xl shadow-[#D4AF37]/25 hover:shadow-[#D4AF37]/40 hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 cursor-pointer"
              >
                {isSubmitting ? (
                  <span className="animate-pulse font-bold">Memproses Login...</span>
                ) : cooldownSeconds > 0 ? (
                  <span className="font-bold">Tunggu ({cooldownSeconds}s)...</span>
                ) : (
                  <>
                    <span>Masuk ke Sistem</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>

          </form>

          {/* Link to Registration */}
          <div className="pt-4 border-t border-white/10 text-center">
            <p className="text-xs text-slate-300">
              Belum memiliki akun?{' '}
              <Link href="/register" className="text-[#D4AF37] font-extrabold hover:underline">
                Daftar Akun Baru
              </Link>
            </p>
          </div>

        </div>
      </div>

    </div>

    {/* Universal App Footer */}
    <div className="relative z-10 w-full mt-6">
      <AppFooter />
    </div>

  </div>
);
}
