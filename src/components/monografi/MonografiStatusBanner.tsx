'use client';

import React from 'react';
import {
  Clock,
  AlertTriangle,
  CheckCircle2,
  FileEdit,
  ShieldCheck,
  Info
} from 'lucide-react';
import { MonografiStatus } from '@/lib/monografiStore';

interface MonografiStatusBannerProps {
  status?: MonografiStatus;
  catatanVerifikator?: string;
  namaKelurahan: string;
  isKelurahanScope: boolean;
  tanggalPengiriman?: string;
}

export const MonografiStatusBanner: React.FC<MonografiStatusBannerProps> = ({
  status = 'draf',
  catatanVerifikator,
  namaKelurahan,
  isKelurahanScope,
  tanggalPengiriman,
}) => {
  if (!isKelurahanScope) {
    return null;
  }

  if (status === 'menunggu_verifikasi') {
    return (
      <div className="bg-gradient-to-r from-amber-500/20 via-amber-500/10 to-transparent border-2 border-amber-500/60 p-4 sm:p-5 rounded-2xl shadow-xl flex items-start gap-3.5 animate-fadeIn">
        <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/50 flex items-center justify-center text-amber-400 shrink-0">
          <Clock className="w-5 h-5 animate-pulse" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="px-2.5 py-0.5 bg-amber-500/30 text-amber-300 text-[10px] font-black uppercase rounded-md tracking-wider">
              Menunggu Verifikasi
            </span>
            {tanggalPengiriman && (
              <span className="text-[11px] text-amber-300/80 font-mono">
                Dikirim pada: {new Date(tanggalPengiriman).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm font-semibold text-amber-100">
            Data Monografi Semester ini telah dikirim dan sedang dalam proses verifikasi oleh Verifikator Bagian Pemerintahan.
          </p>
          <p className="text-[11px] text-amber-200/70 mt-1">
            Formulir saat ini terkunci (*read-only*) untuk menjaga keabsahan data selama proses peninjauan verifikator.
          </p>
        </div>
      </div>
    );
  }

  if (status === 'perlu_revisi') {
    return (
      <div className="bg-gradient-to-r from-rose-500/20 via-rose-500/10 to-transparent border-2 border-rose-500/70 p-4 sm:p-5 rounded-2xl shadow-xl flex items-start gap-3.5 animate-fadeIn">
        <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/60 flex items-center justify-center text-rose-400 shrink-0">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="px-2.5 py-0.5 bg-rose-500/30 text-rose-200 text-[10px] font-black uppercase rounded-md tracking-wider">
              Perlu Perbaikan / Revisi
            </span>
            <span className="text-[11px] text-rose-300/80">
              Formulir dapat diedit kembali oleh Kelurahan {namaKelurahan}
            </span>
          </div>
          <div className="bg-black/30 border border-rose-500/30 rounded-xl p-3 my-2">
            <p className="text-xs font-bold text-rose-300 mb-0.5">Catatan Verifikator Bagian Pemerintahan:</p>
            <p className="text-xs sm:text-sm font-medium text-rose-100 italic whitespace-pre-wrap">
              &ldquo;{catatanVerifikator && catatanVerifikator.trim().length > 0
                ? catatanVerifikator
                : 'Mohon periksa dan lengkapi kembali variabel data monografi yang belum sesuai.'}&rdquo;
            </p>
          </div>
          <p className="text-[11px] text-rose-200/80">
            Silakan perbaiki data sesuai catatan di atas, kemudian klik tombol <strong className="text-white">&ldquo;Kirim Ulang Hasil Perbaikan&rdquo;</strong>.
          </p>
        </div>
      </div>
    );
  }

  if (status === 'terverifikasi') {
    return (
      <div className="bg-gradient-to-r from-emerald-500/20 via-emerald-500/10 to-transparent border-2 border-emerald-500/60 p-4 sm:p-5 rounded-2xl shadow-xl flex items-start gap-3.5 animate-fadeIn">
        <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center text-emerald-400 shrink-0">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="px-2.5 py-0.5 bg-emerald-500/30 text-emerald-300 text-[10px] font-black uppercase rounded-md tracking-wider flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              Telah Terverifikasi &amp; Disahkan
            </span>
          </div>
          <p className="text-xs sm:text-sm font-semibold text-emerald-100">
            Buku Monografi Kelurahan {namaKelurahan} untuk periode ini telah diverifikasi dan dinyatakan sah oleh Bagian Pemerintahan Setda Kota Bontang.
          </p>
          <p className="text-[11px] text-emerald-200/70 mt-0.5">
            Data terkunci dari perubahan lebih lanjut dan siap digunakan untuk laporan resmi, agregasi kecamatan, serta pencetakan buku monografi.
          </p>
        </div>
      </div>
    );
  }

  // Default: draf
  return (
    <div className="bg-[#0A2540]/60 border border-white/10 p-3.5 sm:p-4 rounded-2xl shadow-md flex items-center justify-between gap-3 text-xs">
      <div className="flex items-center gap-2.5 text-slate-300">
        <FileEdit className="w-4 h-4 text-[#D4AF37] shrink-0" />
        <span>
          Status: <strong className="text-amber-300">Draf</strong> &bull; Form dapat diedit bebas. Jika data semester ini sudah lengkap, kirimkan untuk proses verifikasi.
        </span>
      </div>
      <span className="px-2.5 py-0.5 bg-slate-700/80 text-slate-300 text-[10px] font-bold rounded-md uppercase tracking-wider shrink-0">
        Draf
      </span>
    </div>
  );
};
