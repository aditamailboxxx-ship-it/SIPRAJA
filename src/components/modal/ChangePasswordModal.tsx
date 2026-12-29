'use client';

import React, { useState, useMemo } from 'react';
import { 
  X, 
  Key, 
  Lock, 
  CheckCircle2, 
  AlertCircle, 
  Eye, 
  EyeOff, 
  Sparkles, 
  Circle, 
  RefreshCw,
  ShieldCheck
} from 'lucide-react';
import { supabase } from '@/lib/db';
import { logActivity } from '@/lib/auditLogger';

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({ isOpen, onClose }) => {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // 1. Kebijakan Kata Sandi Kuat (5 Kriteria Wajib)
  const passwordCriteria = useMemo(() => {
    return {
      minLength: newPassword.length >= 8,
      hasUpper: /[A-Z]/.test(newPassword),
      hasLower: /[a-z]/.test(newPassword),
      hasNumber: /\d/.test(newPassword),
      hasSymbol: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(newPassword),
    };
  }, [newPassword]);

  const fulfilledCriteriaCount = useMemo(() => {
    return Object.values(passwordCriteria).filter(Boolean).length;
  }, [passwordCriteria]);

  const isPasswordValid = fulfilledCriteriaCount === 5;
  const isPasswordMatch = confirmPassword.length > 0 && newPassword === confirmPassword;

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!isPasswordValid) {
      setErrorMessage('Kata sandi baru belum memenuhi seluruh 5 kriteria kata sandi kuat.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('Konfirmasi kata sandi baru tidak cocok. Silakan periksa kembali.');
      return;
    }

    setIsSubmitting(true);

    try {
      // Update password di Supabase Auth
      const { data, error } = await supabase.auth.updateUser({
        password: newPassword.trim(),
      });

      if (error) {
        throw error;
      }

      setSuccessMessage('Kata sandi berhasil diperbarui dengan aman.');
      
      // Catat log aktivitas universal
      try {
        await logActivity({
          action: 'UPDATE_PASSWORD',
          module: 'AUTH',
          record_id: data.user?.id,
          details: {
            timestamp: new Date().toISOString(),
          }
        });
      } catch {}

      // Reset form
      setNewPassword('');
      setConfirmPassword('');

      // Auto close after 2 seconds
      setTimeout(() => {
        onClose();
      }, 2000);
    } catch (err: any) {
      console.error('[ChangePasswordModal] Update error:', err);
      setErrorMessage(err?.message || 'Gagal memperbarui kata sandi. Silakan coba lagi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-[#071526]/80 backdrop-blur-md animate-fade-in font-sans">
      <div className="relative w-full max-w-md bg-[#0A2540] border border-[#D4AF37]/40 rounded-3xl shadow-2xl overflow-hidden text-white animate-scale-up">
        
        {/* Top Decorative Bar */}
        <div className="h-1.5 bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37]" />

        {/* Modal Header */}
        <div className="p-6 pb-4 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 border border-cyan-400/40 flex items-center justify-center text-cyan-400 shadow-md shrink-0">
              <Key className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white tracking-tight">
                Ganti Kata Sandi
              </h3>
              <p className="text-[11px] text-slate-400">
                Amankan akun SIPRAJA Anda dengan kata sandi baru yang kuat.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Tutup Modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Feedback Alerts */}
        <div className="px-6 pt-4">
          {successMessage && (
            <div className="p-3.5 bg-emerald-500/20 border border-emerald-500/50 rounded-2xl text-xs text-emerald-200 flex items-start gap-2.5 shadow-md animate-fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-emerald-300">Berhasil Diperbarui</p>
                <p className="mt-0.5 text-emerald-200/90 text-[11px]">{successMessage}</p>
              </div>
            </div>
          )}

          {errorMessage && (
            <div className="p-3.5 bg-red-500/20 border border-red-500/50 rounded-2xl text-xs text-red-200 flex items-start gap-2.5 shadow-md animate-shake">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-red-300">Terjadi Kendala</p>
                <p className="mt-0.5 text-red-200/90 text-[11px]">{errorMessage}</p>
              </div>
            </div>
          )}
        </div>

        {/* Modal Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          
          {/* 1. Kata Sandi Baru */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-200 flex items-center justify-between">
              <span>Kata Sandi Baru <span className="text-[#D4AF37]">*</span></span>
            </label>
            <div className="relative">
              <input
                type={showNewPassword ? 'text' : 'password'}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimal 8 karakter kuat..."
                className="w-full bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none transition-colors pr-10"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-white cursor-pointer"
              >
                {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* 2. Konfirmasi Kata Sandi Baru */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-200">
              Konfirmasi Kata Sandi Baru <span className="text-[#D4AF37]">*</span>
            </label>
            <div className="relative">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Ulangi kata sandi baru..."
                className={`w-full bg-[#071526] border rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none transition-colors pr-10 ${
                  confirmPassword
                    ? isPasswordMatch
                      ? 'border-emerald-500/60 focus:border-emerald-400'
                      : 'border-red-500/60 focus:border-red-400'
                    : 'border-white/15 focus:border-[#D4AF37]'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-white cursor-pointer"
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* 3. VISUAL CHECKLIST: Kebijakan Kata Sandi Kuat (5 Kriteria) */}
          <div className="bg-[#071526] p-3.5 rounded-2xl border border-white/10 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>Kriteria Kata Sandi Kuat:</span>
              </span>
              <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                isPasswordValid 
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' 
                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
              }`}>
                {fulfilledCriteriaCount}/5 Terpenuhi
              </span>
            </div>

            {/* Progress Bar Indikator Kekuatan */}
            <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
              <div 
                className={`h-full transition-all duration-300 ${
                  fulfilledCriteriaCount === 5 
                    ? 'bg-emerald-400 w-full' 
                    : fulfilledCriteriaCount >= 3 
                      ? 'bg-amber-400 w-3/5' 
                      : fulfilledCriteriaCount >= 1 
                        ? 'bg-red-400 w-1/5' 
                        : 'w-0'
                }`} 
              />
            </div>

            {/* Checklist 5 Syarat */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 text-[10.5px]">
              <div className={`flex items-center gap-1.5 ${passwordCriteria.minLength ? 'text-emerald-400 font-semibold' : 'text-slate-400'}`}>
                {passwordCriteria.minLength ? (
                  <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                ) : (
                  <Circle className="w-3 h-3 text-slate-500 shrink-0" />
                )}
                <span>Min. 8 Karakter</span>
              </div>

              <div className={`flex items-center gap-1.5 ${passwordCriteria.hasUpper ? 'text-emerald-400 font-semibold' : 'text-slate-400'}`}>
                {passwordCriteria.hasUpper ? (
                  <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                ) : (
                  <Circle className="w-3 h-3 text-slate-500 shrink-0" />
                )}
                <span>Huruf Besar (A-Z)</span>
              </div>

              <div className={`flex items-center gap-1.5 ${passwordCriteria.hasLower ? 'text-emerald-400 font-semibold' : 'text-slate-400'}`}>
                {passwordCriteria.hasLower ? (
                  <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                ) : (
                  <Circle className="w-3 h-3 text-slate-500 shrink-0" />
                )}
                <span>Huruf Kecil (a-z)</span>
              </div>

              <div className={`flex items-center gap-1.5 ${passwordCriteria.hasNumber ? 'text-emerald-400 font-semibold' : 'text-slate-400'}`}>
                {passwordCriteria.hasNumber ? (
                  <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                ) : (
                  <Circle className="w-3 h-3 text-slate-500 shrink-0" />
                )}
                <span>Angka (0-9)</span>
              </div>

              <div className={`flex items-center gap-1.5 sm:col-span-2 ${passwordCriteria.hasSymbol ? 'text-emerald-400 font-semibold' : 'text-slate-400'}`}>
                {passwordCriteria.hasSymbol ? (
                  <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                ) : (
                  <Circle className="w-3 h-3 text-slate-500 shrink-0" />
                )}
                <span>Karakter Khusus / Simbol (!@#$...)</span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-3 border-t border-white/10 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-white/15 hover:bg-white/5 text-slate-300 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Batal
            </button>

            <button
              type="submit"
              disabled={isSubmitting || !isPasswordValid || !isPasswordMatch}
              className="px-5 py-2.5 bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] hover:from-amber-300 hover:to-amber-400 text-[#0A2540] font-extrabold text-xs rounded-xl transition-all shadow-lg shadow-[#D4AF37]/20 hover:shadow-[#D4AF37]/40 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Memproses...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Perbarui Kata Sandi</span>
                </>
              )}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};

export default ChangePasswordModal;
