'use client';

import React, { useState } from 'react';
import { X, Shield, Lock, Mail, UserCheck, AlertCircle, Eye, EyeOff, ArrowRight } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: 'login' | 'register';
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, initialMode = 'login', onClose }) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [loginType, setLoginType] = useState<'nip' | 'email'>('email');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  // Form State
  const [formData, setFormData] = useState({
    identity: '',
    password: '',
    fullName: '',
    institution: '',
    partnerCategory: 'Pemerintah Daerah',
    email: '',
    phone: '',
  });

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSuccessMsg('');

    setTimeout(() => {
      setIsSubmitting(false);
      if (mode === 'login') {
        setSuccessMsg(`Berhasil login sebagai ${formData.identity || 'Pengguna SIMKERDA'}. Mengarahkan ke Dashboard...`);
        setTimeout(() => {
          onClose();
        }, 1500);
      } else {
        setSuccessMsg('Registrasi akun mitra berhasil dikirim. Tim TKKSD akan meninjau verifikasi email & dokumen Anda dalam 1x24 jam.');
        setTimeout(() => {
          setMode('login');
          setSuccessMsg('');
        }, 2500);
      }
    }, 1000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-slate-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden">
        
        {/* Header decoration */}
        <div className="h-2 bg-gradient-to-r from-emerald-500 via-teal-500 to-amber-500" />

        <div className="p-6">
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors focus:outline-none"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Modal Branding */}
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center">
              <Shield className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h3 className="text-white font-bold text-lg leading-tight">
                {mode === 'login' ? 'Portal Login SIMKERDA' : 'Pendaftaran Akun Mitra'}
              </h3>
              <p className="text-xs text-slate-400">
                Pemerintah Kota Bontang
              </p>
            </div>
          </div>

          {/* Tabs switch: Login vs Register */}
          <div className="grid grid-cols-2 gap-1 bg-slate-950 p-1 rounded-xl mb-6 border border-white/5">
            <button
              onClick={() => { setMode('login'); setSuccessMsg(''); }}
              className={`py-2 text-xs font-semibold rounded-lg transition-all ${
                mode === 'login'
                  ? 'bg-slate-800 text-emerald-400 shadow-sm border border-emerald-500/20'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Masuk Portal
            </button>
            <button
              onClick={() => { setMode('register'); setSuccessMsg(''); }}
              className={`py-2 text-xs font-semibold rounded-lg transition-all ${
                mode === 'register'
                  ? 'bg-slate-800 text-emerald-400 shadow-sm border border-emerald-500/20'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Daftar Mitra Baru
            </button>
          </div>

          {successMsg && (
            <div className="mb-4 p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400 text-xs leading-relaxed flex items-start gap-2">
              <UserCheck className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* LOGIN FORM */}
          {mode === 'login' && (
            <form onSubmit={handleSubmit} className="space-y-4">
              
              {/* Toggle NIP vs Email */}
              <div className="flex items-center justify-between text-xs text-slate-400 px-1">
                <span>Metode Login:</span>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="loginType"
                      checked={loginType === 'email'}
                      onChange={() => setLoginType('email')}
                      className="accent-emerald-500"
                    />
                    <span className={loginType === 'email' ? 'text-emerald-400 font-semibold' : ''}>Email Mitra</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="loginType"
                      checked={loginType === 'nip'}
                      onChange={() => setLoginType('nip')}
                      className="accent-emerald-500"
                    />
                    <span className={loginType === 'nip' ? 'text-emerald-400 font-semibold' : ''}>NIP ASN / TKKSD</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  {loginType === 'nip' ? 'Nomor Induk Pegawai (NIP 18 Digit)' : 'Alamat Email Terdaftar'}
                </label>
                <div className="relative">
                  <input
                    type={loginType === 'nip' ? 'text' : 'email'}
                    required
                    placeholder={loginType === 'nip' ? 'NIP 18 digit' : 'nama@mitra.or.id'}
                    value={formData.identity}
                    onChange={(e) => setFormData({ ...formData, identity: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none transition-colors"
                  />
                  {loginType === 'nip' ? (
                    <Shield className="w-4 h-4 text-slate-500 absolute right-3 top-3" />
                  ) : (
                    <Mail className="w-4 h-4 text-slate-500 absolute right-3 top-3" />
                  )}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-slate-300">Kata Sandi</label>
                  <a href="#" onClick={(e) => { e.preventDefault(); alert('Silakan hubungi Sekretariat TKKSD Kota Bontang untuk reset kata sandi NIP/Akun.'); }} className="text-[11px] text-emerald-400 hover:underline">
                    Lupa kata sandi?
                  </a>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3 text-slate-500 hover:text-slate-300 focus:outline-none"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-slate-400">
                  <input type="checkbox" className="rounded bg-slate-950 border-slate-800 accent-emerald-500" />
                  <span>Ingat saya di perangkat ini</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-bold text-xs rounded-xl transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 mt-2"
              >
                {isSubmitting ? (
                  <span className="animate-pulse">Memverifikasi Kredensial...</span>
                ) : (
                  <>
                    <span>Masuk ke Dashboard SIMKERDA</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* REGISTER FORM */}
          {mode === 'register' && (
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Kategori Calon Mitra</label>
                <select
                  value={formData.partnerCategory}
                  onChange={(e) => setFormData({ ...formData, partnerCategory: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                >
                  <option value="Pemerintah Daerah">Pemerintah Daerah (Pemprov/Pemkab/Pemkot)</option>
                  <option value="BUMN / BUMD">BUMN / BUMD</option>
                  <option value="Swasta / Industri">Perusahaan Swasta / Industri</option>
                  <option value="Perguruan Tinggi">Perguruan Tinggi / Akademisi</option>
                  <option value="Organisasi Non-Profit">LSM / Organisasi Masyarakat</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Nama Instansi / Perusahaan</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: PT Pupuk Kaltim / Universitas Mulawarman"
                  value={formData.institution}
                  onChange={(e) => setFormData({ ...formData, institution: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Nama Lengkap Penanggung Jawab</label>
                <input
                  type="text"
                  required
                  placeholder="Nama & Gelar Lengkap"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Email Resmi</label>
                  <input
                    type="email"
                    required
                    placeholder="official@instansi.go.id"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">No. WhatsApp / HP</label>
                  <input
                    type="tel"
                    required
                    placeholder="08123456789"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Kata Sandi Akun</label>
                <input
                  type="password"
                  required
                  placeholder="Minimal 8 karakter"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 bg-gradient-to-r from-emerald-500 to-amber-500 hover:from-emerald-400 hover:to-amber-400 text-slate-950 font-bold text-xs rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 mt-2"
              >
                {isSubmitting ? 'Memproses Pendaftaran...' : 'Kirim Permohonan Registrasi Mitra'}
              </button>
            </form>
          )}

          <div className="mt-4 text-center">
            <p className="text-[11px] text-slate-500">
              Sistem Informasi Manajemen Kerja Sama Daerah &bull; Kota Bontang
            </p>
          </div>

        </div>
      </div>
    </div>
  );
};
