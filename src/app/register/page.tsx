'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import styles from './register.module.css';
import { registerWithSupabase, setSimkerdaSession } from '@/lib/simkerdaAuth';
import {
  CheckCircle2,
  ChevronDown,
  Check,
  Circle,
  Eye,
  EyeOff,
  CloudUpload,
  Zap,
  ShieldCheck,
  Database
} from 'lucide-react';
import { Turnstile } from '@marsidev/react-turnstile';
import { AppFooter } from '@/components/layout/AppFooter';
import logoSipraja from '../../../public/logo-sipraja.png';

import { categories as CATEGORY_OPTIONS, needsNip } from '@/lib/registration';
import { GoogleAccess } from '@/components/auth/GoogleAccess';

export default function RegisterPage() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [callbackUrl, setCallbackUrl] = useState<string | null>(null);
  // Mode lokal/intranet tanpa internet: set NEXT_PUBLIC_DISABLE_CAPTCHA=true di .env.local
  const captchaDisabled = process.env.NEXT_PUBLIC_DISABLE_CAPTCHA === 'true';
  const [captchaAttempt, setCaptchaAttempt] = useState(0);
  const [captchaToken, setCaptchaToken] = useState<string | null>(captchaDisabled ? 'captcha-dinonaktifkan-mode-lokal' : null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    document.title = 'Pendaftaran Akun | SIPRAJA - Sistem Informasi Pemerintahan dan Kerja Sama';
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      setCallbackUrl(params.get('callbackUrl'));
    }
  }, []);

  useEffect(() => {
    if (cooldownSeconds > 0) {
      const timer = setTimeout(() => setCooldownSeconds(prev => prev - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [cooldownSeconds]);

  const [form, setForm] = useState({
    category: CATEGORY_OPTIONS[0],
    fullName: '',
    nip: '',
    institution: '',
    cityOrigin: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });

  // 1. Kebijakan Kata Sandi Kuat (Strong Password Policy) - 5 Kriteria Wajib
  const passwordCriteria = useMemo(() => {
    const pwd = form.password;
    return {
      minLength: pwd.length >= 8,
      hasUpper: /[A-Z]/.test(pwd),
      hasLower: /[a-z]/.test(pwd),
      hasNumber: /\d/.test(pwd),
      hasSymbol: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(pwd),
    };
  }, [form.password]);

  const fulfilledCriteriaCount = useMemo(() => {
    return Object.values(passwordCriteria).filter(Boolean).length;
  }, [passwordCriteria]);

  const isPasswordValid = fulfilledCriteriaCount === 5;
  const isPasswordMatch = form.confirmPassword.length > 0 && form.password === form.confirmPassword;

  const showNipField = needsNip(form.category);

  type Field = keyof typeof form;
  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const locked = useRef(false);
  const progress = useRef<HTMLOListElement>(null);

  function changeStep(next: number) {
    setErrors({});
    setErrorMsg(null);
    if (!captchaDisabled) setCaptchaToken(null);
    setStep(next);
    requestAnimationFrame(() => progress.current?.focus());
  }

  async function handleRegister(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (locked.current) return;
    setErrorMsg(null);
    const invalid: typeof errors = {};
    const cleanPhone = form.phone.replace(/[\s\-\+]/g, '');
    if (step === 1) {
      if (!form.category) invalid.category = 'Pilih kategori instansi.';
      if (!form.institution.trim()) invalid.institution = 'Isi nama instansi, perusahaan, atau lembaga.';
      if (!form.cityOrigin.trim()) invalid.cityOrigin = 'Isi wilayah atau kota asal instansi.';
    } else if (step === 2) {
      if (!form.fullName.trim()) invalid.fullName = 'Isi nama lengkap penanggung jawab.';
      if (showNipField && !/^\d{18}$/.test(form.nip)) invalid.nip = 'NIP wajib terdiri dari 18 digit angka.';
      if (!/^(08|62)\d{8,13}$/.test(cleanPhone)) invalid.phone = 'Gunakan 10–15 digit yang diawali 08 atau 62.';
      if (!form.email.trim() || !e.currentTarget.querySelector<HTMLInputElement>('#email')?.validity.valid) {
        invalid.email = 'Masukkan alamat email yang valid.';
      }
    } else {
      if (!isPasswordValid) invalid.password = 'Penuhi kelima syarat kata sandi.';
      if (!isPasswordMatch) invalid.confirmPassword = 'Konfirmasi harus sama dengan kata sandi.';
    }
    setErrors(invalid);
    const first = Object.keys(invalid)[0];
    if (first) {
      e.currentTarget.querySelector<HTMLElement>('#' + first)?.focus();
      return;
    }
    if (step < 3) return changeStep(step + 1);
    if (cooldownSeconds > 0) return;
    if (!captchaToken) {
      setErrorMsg('Silakan selesaikan verifikasi CAPTCHA terlebih dahulu.');
      return;
    }

    locked.current = true;
    setIsSubmitting(true);
    try {
      const result = await registerWithSupabase({
        fullName: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        phone: cleanPhone,
        nip: showNipField ? form.nip.replace(/\s+/g, '') : undefined,
        institution: form.institution.trim(),
        institutionCategory: form.category,
        cityOrigin: form.cityOrigin.trim(),
        captchaToken: captchaToken,
      });
      if (!result.success) {
        setErrorMsg(result.error || 'Pendaftaran gagal. Silakan coba lagi.');
        setCooldownSeconds(result.retryAfter ?? 3);
        return;
      }
      if (result.user) setSimkerdaSession(result.user);
      setSubmitted(true);
    } catch {
      setErrorMsg('Pendaftaran gagal. Periksa koneksi Anda dan coba lagi.');
      setCooldownSeconds(3);
    } finally {
      if (!captchaDisabled) {
        setCaptchaToken(null);
        setCaptchaAttempt(n => n + 1);
      }
      locked.current = false;
      setIsSubmitting(false);
    }
  }

  function field(name: Field, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) {
    const secret = name === 'password' || name === 'confirmPassword';
    const visible = name === 'password' ? showPassword : showConfirmPassword;
    const toggle = name === 'password' ? setShowPassword : setShowConfirmPassword;
    const control = {
      id: name, name, required: true, value: form[name],
      'aria-invalid': !!errors[name],
      'aria-describedby': errors[name] ? name + '-error' : name === 'nip' ? 'nip-help' : undefined,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const value = e.target.value;
        setForm(prev => ({ ...prev, [name]: name === 'nip' ? value.replace(/\D/g, '') : value }));
        setErrors(prev => ({ ...prev, [name]: undefined }));
      },
    };
    return (
      <div>
        <label htmlFor={name}>{label} <span aria-hidden="true">*</span></label>
        <div className={styles.control}>
          {name === 'category' ? (
            <>
              <select {...control}>
                {CATEGORY_OPTIONS.map(option => <option key={option}>{option}</option>)}
              </select>
              <ChevronDown size={19} aria-hidden="true" />
            </>
          ) : (
            <input {...control} {...props} type={secret ? (visible ? 'text' : 'password') : props.type || 'text'} />
          )}
          {secret && (
            <button type="button" onClick={() => toggle(v => !v)}
              aria-label={(visible ? 'Sembunyikan ' : 'Tampilkan ') + label.toLowerCase()}>
              {visible ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          )}
        </div>
        {name === 'nip' && <small id="nip-help">Masukkan 18 digit NIP tanpa spasi.</small>}
        {errors[name] && <p role="alert" id={name + '-error'}>{errors[name]}</p>}
      </div>
    );
  }

  const loginUrlWithCallback = callbackUrl ? `/login?callbackUrl=${encodeURIComponent(callbackUrl)}` : '/login';

  return (
    <div className="min-h-screen bg-[#071526] text-white flex flex-col justify-between py-6 sm:px-6 lg:px-8 relative overflow-hidden bg-pattern-grid font-sans selection:bg-[#D4AF37] selection:text-[#0A2540]">
      
      {/* Background Glow */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[650px] bg-[#D4AF37]/15 rounded-full blur-[160px] pointer-events-none" />

      {/* Kontainer Utama 2 Kolom (Split Grid) */}
      <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 items-start gap-10 lg:gap-12 px-4 py-8 min-h-[calc(100vh-80px)] relative z-10 my-auto">
        
        {/* ========================================================================= */}
        {/* A. KOLOM SEBELAH KIRI (Branding, Narasi, & Kartu Fitur)                   */}
        {/* ========================================================================= */}
        <div className="flex flex-col justify-center lg:sticky lg:top-8">
          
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
        <section className={styles.panel} aria-labelledby="register-title">
          <div className={styles.content}>
            {submitted ? (
              <div className={styles.success} role="status">
                <CheckCircle2 size={48} />
                <h1 id="register-title">Pendaftaran SSO Berhasil!</h1>
                <p>Akun SSO SIPRAJA untuk <strong>{form.fullName}</strong> ({form.institution}) telah berhasil didaftarkan dan terverifikasi aktif.</p>
                <Link className={styles.primary} href={loginUrlWithCallback}>Masuk Sekarang</Link>
              </div>
            ) : (
              <>
                <h1 id="register-title">Pendaftaran Akun Baru</h1>
                <p>Lengkapi data berikut untuk membuat akun SIPRAJA.</p>
                <GoogleAccess register />
                <ol ref={progress} tabIndex={-1} className={styles.steps} aria-label={'Langkah ' + step + ' dari 3'}>
                  {['Data Instansi', 'Identitas PIC', 'Keamanan Akun'].map((title, i) => (
                    <li key={title} data-reached={i < step} aria-current={step === i + 1 ? 'step' : undefined}>
                      <span>{i + 1 < step ? <Check size={20} aria-label="Selesai" /> : i + 1}</span>
                      {title}
                    </li>
                  ))}
                </ol>
                <form noValidate onSubmit={handleRegister} aria-busy={isSubmitting}>
                  <fieldset key={step} disabled={isSubmitting} className={styles.stage}>
                    {step === 1 && <>
                      {field('category', 'Kategori Instansi/Lembaga')}
                      {field('institution', 'Nama Instansi/Perusahaan/Lembaga', { placeholder: 'Contoh: Pemerintah Kota Bontang', autoComplete: 'organization' })}
                      {field('cityOrigin', 'Asal Wilayah/Kota Instansi', { placeholder: 'Contoh: Kota Bontang', autoComplete: 'address-level2' })}
                    </>}
                    {step === 2 && <>
                      {field('fullName', 'Nama Lengkap Penanggung Jawab (PIC)', { autoComplete: 'name' })}
                      {showNipField && field('nip', 'Nomor Induk Pegawai (NIP)', { maxLength: 18, inputMode: 'numeric' })}
                      {field('phone', 'Nomor WhatsApp/Telepon', { type: 'tel', autoComplete: 'tel', placeholder: 'Contoh: 081234567890' })}
                      {field('email', 'Email Resmi/Aktif', { type: 'email', autoComplete: 'email', placeholder: 'nama@instansi.go.id' })}
                    </>}
                    {step === 3 && <>
                      {field('password', 'Kata Sandi', { autoComplete: 'new-password' })}
                      <div className={styles.policy}>
                        <progress value={fulfilledCriteriaCount} max={5} aria-label="Kekuatan kata sandi" />
                        <ul>
                          {Object.entries({
                            minLength: 'Minimal 8 karakter', hasUpper: 'Huruf besar', hasLower: 'Huruf kecil',
                            hasNumber: 'Angka', hasSymbol: 'Simbol',
                          }).map(([key, text]) => {
                            const ok = passwordCriteria[key as keyof typeof passwordCriteria];
                            return <li key={key} data-valid={ok}>
                              {ok ? <Check size={15} aria-label="Terpenuhi" /> : <Circle size={10} aria-hidden="true" />} {text}
                            </li>;
                          })}
                        </ul>
                      </div>
                      {field('confirmPassword', 'Konfirmasi Kata Sandi', { autoComplete: 'new-password' })}
                      {isPasswordMatch && <small className="text-emerald-700">Kata sandi cocok.</small>}
                      {!captchaDisabled && (
                        <Turnstile
                          key={captchaAttempt}
                          siteKey={process.env.NEXT_PUBLIC_CLOUDFLARE_TURNSTILE_SITE_KEY || ''}
                          onSuccess={token => {
                            setCaptchaToken(token);
                            setErrorMsg(msg => msg === 'Silakan selesaikan verifikasi CAPTCHA terlebih dahulu.' ? null : msg);
                          }}
                          onError={() => setCaptchaToken(null)}
                          onExpire={() => setCaptchaToken(null)}
                          options={{ theme: 'light', size: 'flexible' }}
                        />
                      )}
                    </>}
                    {errorMsg && <p role="alert">{errorMsg}</p>}
                    <div className={styles.actions}>
                      {step > 1 && <button type="button" onClick={() => changeStep(step - 1)}>← Sebelumnya</button>}
                      <button type="submit" className={styles.primary} disabled={isSubmitting || (step === 3 && cooldownSeconds > 0)}>
                        {step < 3 ? 'Selanjutnya →' : isSubmitting ? 'Mendaftar…' : cooldownSeconds ? 'Tunggu ' + cooldownSeconds + ' dtk' : 'Daftar Akun'}
                      </button>
                    </div>
                  </fieldset>
                </form>
                <p className={styles.login}>Sudah punya akun? <Link href={loginUrlWithCallback}>Masuk</Link></p>
              </>
            )}
          </div>
        </section>
      </div>

      <div className="relative z-10 w-full mt-6">
        <AppFooter />
      </div>
    </div>
  );
}
