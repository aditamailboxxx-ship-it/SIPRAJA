'use client';

import React, { useMemo } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Clock,
  FileEdit,
  AlertTriangle,
  Building2,
  Users,
  MapPin,
  ArrowRight,
  TrendingUp,
  ShieldCheck,
  Award,
  ChevronRight
} from 'lucide-react';
import {
  MonografiRecord,
  KELURAHAN_BY_KECAMATAN,
  ALL_15_KELURAHAN,
  MonografiStatus
} from '@/lib/monografiStore';

interface MonografiDashboardTabProps {
  db: Record<string, MonografiRecord>;
  selectedYear: number;
  selectedSemester: 'Semester I' | 'Semester II';
  onSelectKelurahan: (kelurahanName: string, targetTab?: 'input' | 'verifikator') => void;
  isSuperAdmin: boolean;
}

export const MonografiDashboardTab: React.FC<MonografiDashboardTabProps> = ({
  db,
  selectedYear,
  selectedSemester,
  onSelectKelurahan,
  isSuperAdmin,
}) => {
  // Compute status counts across all 15 Kelurahan
  const stats = useMemo(() => {
    let terverifikasi = 0;
    let menungguVerifikasi = 0;
    let perluRevisi = 0;
    let draf = 0;

    ALL_15_KELURAHAN.forEach((kel) => {
      const rec = db[kel];
      const status: MonografiStatus = rec?.status || 'draf';
      if (status === 'terverifikasi') terverifikasi++;
      else if (status === 'menunggu_verifikasi') menungguVerifikasi++;
      else if (status === 'perlu_revisi') perluRevisi++;
      else draf++;
    });

    const total = ALL_15_KELURAHAN.length;
    const progressPercent = Math.round((terverifikasi / total) * 100);
    const submissionPercent = Math.round(((terverifikasi + menungguVerifikasi) / total) * 100);

    return {
      total,
      terverifikasi,
      menungguVerifikasi,
      perluRevisi,
      draf,
      belumSelesai: draf + perluRevisi,
      progressPercent,
      submissionPercent,
    };
  }, [db]);

  // Helper for status pill styling
  const getStatusBadge = (status: MonografiStatus = 'draf') => {
    switch (status) {
      case 'terverifikasi':
        return (
          <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex items-center gap-1 shadow-sm">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            Terverifikasi
          </span>
        );
      case 'menunggu_verifikasi':
        return (
          <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1 shadow-sm">
            <Clock className="w-3 h-3 text-amber-400 animate-pulse" />
            Menunggu Verifikasi
          </span>
        );
      case 'perlu_revisi':
        return (
          <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-rose-500/20 text-rose-300 border border-rose-500/40 flex items-center gap-1 shadow-sm">
            <AlertTriangle className="w-3 h-3 text-rose-400" />
            Perlu Revisi
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-slate-700/60 text-slate-300 border border-white/10 flex items-center gap-1 shadow-sm">
            <FileEdit className="w-3 h-3 text-slate-400" />
            Draf
          </span>
        );
    }
  };

  const kecamatanList = [
    {
      nama: 'Bontang Utara',
      kelurahan: KELURAHAN_BY_KECAMATAN['Bontang Utara'],
      accent: 'from-blue-600/20 via-sky-600/10 to-transparent',
      borderAccent: 'border-sky-500/30',
      iconColor: 'text-sky-400',
    },
    {
      nama: 'Bontang Selatan',
      kelurahan: KELURAHAN_BY_KECAMATAN['Bontang Selatan'],
      accent: 'from-amber-600/20 via-orange-600/10 to-transparent',
      borderAccent: 'border-amber-500/30',
      iconColor: 'text-amber-400',
    },
    {
      nama: 'Bontang Barat',
      kelurahan: KELURAHAN_BY_KECAMATAN['Bontang Barat'],
      accent: 'from-emerald-600/20 via-teal-600/10 to-transparent',
      borderAccent: 'border-emerald-500/30',
      iconColor: 'text-emerald-400',
    },
  ];

  return (
    <div className="space-y-7 animate-fadeIn">
      {/* 1. Header Banner & Progress Keterisian Kota Bontang */}
      <div className="bg-[#0A2540] p-6 sm:p-7 rounded-3xl border border-[#D4AF37]/30 shadow-2xl relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-[#D4AF37]/5 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-2">
              <span className="px-3 py-1 bg-[#D4AF37]/20 border border-[#D4AF37]/40 text-[#D4AF37] text-xs font-black uppercase rounded-lg tracking-wider">
                Matriks Kepatuhan Wilayah
              </span>
              <span className="px-3 py-1 bg-white/10 text-slate-300 text-xs font-bold rounded-lg font-mono">
                {selectedSemester} &bull; Tahun Anggaran {selectedYear}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white">
              Dashboard Keterisian Monografi Kelurahan se-Kota Bontang
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-3xl leading-relaxed">
              Monitoring real-time kepatuhan pelaporan monografi 15 Kelurahan dalam 3 Kecamatan untuk tertib administrasi kewilayahan, penyusunan profil statistik, dan agregasi data tingkat Kota Bontang.
            </p>
          </div>

          {/* Quick Gauge Progress */}
          <div className="bg-[#071526]/80 p-4 sm:p-5 rounded-2xl border border-white/10 lg:w-72 shrink-0">
            <div className="flex justify-between items-center text-xs font-bold mb-2">
              <span className="text-slate-300">Tingkat Pengesahan</span>
              <span className="text-emerald-400 text-sm font-black">{stats.progressPercent}%</span>
            </div>
            <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden p-0.5 border border-white/10">
              <div
                className="h-full bg-gradient-to-r from-[#D4AF37] via-emerald-400 to-emerald-500 rounded-full transition-all duration-700"
                style={{ width: `${stats.progressPercent}%` }}
              />
            </div>
            <div className="flex justify-between items-center text-[10px] text-slate-400 mt-2 font-mono">
              <span>{stats.terverifikasi} dari 15 Kelurahan Sah</span>
              <span>{stats.menungguVerifikasi} Antre Review</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Ringkasan 4 Kartu Metrik Keterisian */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        
        {/* Total Kelurahan */}
        <div className="bg-[#0A2540] p-5 rounded-2xl border border-white/10 shadow-lg hover:border-white/20 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Kelurahan</span>
            <div className="w-9 h-9 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-white">{stats.total}</span>
            <span className="text-xs text-slate-400 font-bold">Kelurahan (3 Kecamatan)</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-2">Cakupan 100% wilayah administrasi Kota Bontang</p>
        </div>

        {/* Terverifikasi */}
        <div className="bg-[#0A2540] p-5 rounded-2xl border border-emerald-500/30 shadow-lg hover:border-emerald-500/50 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">Terverifikasi &amp; Sah</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-emerald-400">{stats.terverifikasi}</span>
            <span className="text-xs text-emerald-300 font-bold">Kelurahan Selesai</span>
          </div>
          <p className="text-[11px] text-emerald-300/80 mt-2">Telah disetujui &amp; terkunci untuk cetak buku</p>
        </div>

        {/* Menunggu Verifikasi */}
        <div className="bg-[#0A2540] p-5 rounded-2xl border border-amber-500/30 shadow-lg hover:border-amber-500/50 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">Menunggu Verifikasi</span>
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-amber-400">{stats.menungguVerifikasi}</span>
            <span className="text-xs text-amber-300 font-bold">Kelurahan Dalam Antrean</span>
          </div>
          <p className="text-[11px] text-amber-300/80 mt-2">Sedang diteliti oleh verifikator Bagian Pemerintahan</p>
        </div>

        {/* Draf / Belum Selesai */}
        <div className="bg-[#0A2540] p-5 rounded-2xl border border-slate-700 shadow-lg hover:border-slate-600 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">Draf / Belum Selesai</span>
            <div className="w-9 h-9 rounded-xl bg-slate-800 text-slate-300 flex items-center justify-center">
              <FileEdit className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-200">{stats.belumSelesai}</span>
            <span className="text-xs text-slate-400 font-bold">
              ({stats.draf} draf, {stats.perluRevisi} revisi)
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-2">Belum dikirim atau membutuhkan perbaikan</p>
        </div>

      </div>

      {/* 3. Grid 3 Kelompok Kecamatan Beserta Pill Status Kelurahan */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold text-white flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#D4AF37]" />
            <span>Matriks Status 15 Kelurahan Berdasarkan 3 Kecamatan</span>
          </h3>
          <span className="text-xs text-slate-400 italic">
            Klik pada kelurahan untuk melihat / mengedit data monografi
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {kecamatanList.map((kec) => {
            const kecRecords = kec.kelurahan.map(k => db[k] || { status: 'draf' as MonografiStatus });
            const kecVerified = kecRecords.filter(r => r.status === 'terverifikasi').length;

            return (
              <div
                key={kec.nama}
                className={`bg-[#0A2540] rounded-3xl border ${kec.borderAccent} p-5 shadow-xl flex flex-col justify-between space-y-4 relative overflow-hidden`}
              >
                <div>
                  {/* Kecamatan Title Header */}
                  <div className="flex items-center justify-between border-b border-white/10 pb-3.5 mb-3.5">
                    <div>
                      <span className="text-[10px] font-black uppercase text-[#D4AF37] tracking-wider block">
                        Wilayah Pembinaan
                      </span>
                      <h4 className="text-base font-black text-white flex items-center gap-2 mt-0.5">
                        <Building2 className={`w-4 h-4 ${kec.iconColor}`} />
                        <span>Kecamatan {kec.nama}</span>
                      </h4>
                    </div>
                    <div className="text-right font-mono">
                      <span className="px-2 py-0.5 bg-white/10 text-slate-200 text-xs font-extrabold rounded-md">
                        {kecVerified} / {kec.kelurahan.length} Sah
                      </span>
                    </div>
                  </div>

                  {/* Kelurahan List with Interactive Cards & Pills */}
                  <div className="space-y-2.5">
                    {kec.kelurahan.map((kelName) => {
                      const rec = db[kelName];
                      const status: MonografiStatus = rec?.status || 'draf';
                      const lastUpdate = rec?.tanggal_pengiriman || rec?.updated_at;

                      return (
                        <div
                          key={kelName}
                          onClick={() => onSelectKelurahan(kelName, 'input')}
                          className="w-full bg-[#071526]/80 hover:bg-[#0E1F33] p-3 rounded-2xl border border-white/5 hover:border-[#D4AF37]/50 transition-all cursor-pointer group flex items-center justify-between gap-3 shadow-sm hover:scale-[1.01]"
                          role="button"
                          tabIndex={0}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-extrabold text-slate-200 group-hover:text-[#D4AF37] transition-colors truncate">
                                Kelurahan {kelName}
                              </span>
                            </div>
                            {rec?.lurah?.nama ? (
                              <p className="text-[10px] text-slate-400 truncate mt-0.5">
                                Lurah: {rec.lurah.nama}
                              </p>
                            ) : (
                              <p className="text-[10px] text-slate-500 italic mt-0.5">
                                Data aparatur belum diisi
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {getStatusBadge(status)}
                            <ChevronRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Kecamatan Footer Action */}
                <div className="pt-3 border-t border-white/10 flex justify-between items-center text-xs">
                  <span className="text-slate-400 text-[11px]">
                    Total: {kec.kelurahan.length} Kelurahan
                  </span>
                  <button
                    onClick={() => onSelectKelurahan(`KEC_${kec.nama.toUpperCase().replace(/\s+/g, '_')}`, 'input')}
                    className="text-[#D4AF37] hover:text-amber-300 font-bold text-xs flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <span>Kompilasi Kecamatan</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
