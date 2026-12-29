'use client';

import React, { useState, useMemo } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertTriangle,
  FileEdit,
  Eye,
  FileText,
  Search,
  Filter,
  Check,
  X,
  Send,
  Building2,
  Users,
  MapPin,
  Calendar,
  Sparkles,
  ArrowRight,
  ExternalLink,
  Printer,
  ChevronRight
} from 'lucide-react';
import {
  MonografiRecord,
  MonografiStatus,
  ALL_15_KELURAHAN,
  KELURAHAN_BY_KECAMATAN,
  exportMonografiToPDF
} from '@/lib/monografiStore';

interface MonografiVerifikatorTabProps {
  db: Record<string, MonografiRecord>;
  selectedYear: number;
  selectedSemester: 'Semester I' | 'Semester II';
  onApprove: (kelurahanName: string) => Promise<void>;
  onRejectWithNotes: (kelurahanName: string, notes: string) => Promise<void>;
  onOpenInputTab: (kelurahanName: string) => void;
  onOpenPdfPreview: (kelurahanName: string) => void;
}

export const MonografiVerifikatorTab: React.FC<MonografiVerifikatorTabProps> = ({
  db,
  selectedYear,
  selectedSemester,
  onApprove,
  onRejectWithNotes,
  onOpenInputTab,
  onOpenPdfPreview,
}) => {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | MonografiStatus>('ALL');

  // Preview / Review Sheet State
  const [reviewKelurahan, setReviewKelurahan] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  // Return with Notes Modal State
  const [isRejectModalOpen, setIsRejectModalOpen] = useState<boolean>(false);
  const [rejectNotes, setRejectNotes] = useState<string>('');

  // 15 Kelurahan Items with details
  const queueItems = useMemo(() => {
    return ALL_15_KELURAHAN.map((kel) => {
      let kec = 'Bontang Selatan';
      if (KELURAHAN_BY_KECAMATAN['Bontang Utara'].includes(kel)) kec = 'Bontang Utara';
      else if (KELURAHAN_BY_KECAMATAN['Bontang Barat'].includes(kel)) kec = 'Bontang Barat';

      const rec = db[kel];
      const status: MonografiStatus = rec?.status || 'draf';
      const lastUpdate = rec?.tanggal_pengiriman || rec?.updated_at;

      return {
        nama: kel,
        kecamatan: kec,
        status,
        catatan_verifikator: rec?.catatan_verifikator || '',
        tanggal_pengiriman: rec?.tanggal_pengiriman,
        updated_at: rec?.updated_at,
        record: rec,
      };
    });
  }, [db]);

  // Filtered Queue
  const filteredQueue = useMemo(() => {
    return queueItems.filter((item) => {
      const matchSearch =
        item.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.kecamatan.toLowerCase().includes(searchTerm.toLowerCase());
      const matchStatus = statusFilter === 'ALL' ? true : item.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [queueItems, searchTerm, statusFilter]);

  // Counts for filter pills
  const counts = useMemo(() => {
    const res = { ALL: 15, draf: 0, menunggu_verifikasi: 0, perlu_revisi: 0, terverifikasi: 0 };
    queueItems.forEach((it) => {
      if (res[it.status] !== undefined) {
        res[it.status]++;
      }
    });
    return res;
  }, [queueItems]);

  // Active Review Record
  const activeReviewRecord = useMemo(() => {
    if (!reviewKelurahan) return null;
    return db[reviewKelurahan] || null;
  }, [reviewKelurahan, db]);

  // Handle Approve Action
  const handleApproveClick = async () => {
    if (!reviewKelurahan) return;
    const confirm = window.confirm(`Apakah Anda yakin ingin menyetujui dan mengesahkan Buku Monografi Kelurahan ${reviewKelurahan}?`);
    if (!confirm) return;

    setIsProcessing(true);
    await onApprove(reviewKelurahan);
    setIsProcessing(false);
    setReviewKelurahan(null);
  };

  // Open Reject Modal
  const handleOpenRejectModal = () => {
    if (!reviewKelurahan) return;
    const currentNotes = db[reviewKelurahan]?.catatan_verifikator || '';
    setRejectNotes(currentNotes);
    setIsRejectModalOpen(true);
  };

  // Submit Reject with Notes
  const handleSubmitReject = async () => {
    if (!reviewKelurahan) return;
    if (!rejectNotes.trim()) {
      alert('Mohon masukkan catatan perbaikan untuk kelurahan sebelum mengembalikan berkas.');
      return;
    }

    setIsProcessing(true);
    await onRejectWithNotes(reviewKelurahan, rejectNotes.trim());
    setIsProcessing(false);
    setIsRejectModalOpen(false);
    setReviewKelurahan(null);
  };

  const renderStatusBadge = (status: MonografiStatus) => {
    switch (status) {
      case 'terverifikasi':
        return (
          <span className="px-3 py-1 rounded-full text-[11px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 inline-flex items-center gap-1.5 shadow-sm">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            Terverifikasi
          </span>
        );
      case 'menunggu_verifikasi':
        return (
          <span className="px-3 py-1 rounded-full text-[11px] font-extrabold bg-amber-500/20 text-amber-300 border border-amber-500/40 inline-flex items-center gap-1.5 shadow-sm animate-pulse">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            Menunggu Verifikasi
          </span>
        );
      case 'perlu_revisi':
        return (
          <span className="px-3 py-1 rounded-full text-[11px] font-extrabold bg-rose-500/20 text-rose-300 border border-rose-500/40 inline-flex items-center gap-1.5 shadow-sm">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
            Perlu Revisi
          </span>
        );
      default:
        return (
          <span className="px-3 py-1 rounded-full text-[11px] font-extrabold bg-slate-700/60 text-slate-300 border border-white/10 inline-flex items-center gap-1.5 shadow-sm">
            <FileEdit className="w-3.5 h-3.5 text-slate-400" />
            Draf
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* 1. Header Banner Panel Verifikator */}
      <div className="bg-[#0A2540] p-6 sm:p-7 rounded-3xl border-2 border-[#D4AF37]/40 shadow-2xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#D4AF37] to-amber-600 text-[#0A2540] font-black text-2xl flex items-center justify-center shadow-xl shrink-0">
              <ShieldCheck className="w-7 h-7 text-[#0A2540]" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <span className="px-3 py-0.5 bg-[#D4AF37]/20 border border-[#D4AF37]/50 text-[#D4AF37] text-[10px] font-black uppercase rounded-md tracking-wider">
                  Panel Verifikator Super Admin
                </span>
                <span className="px-2.5 py-0.5 bg-white/10 text-slate-300 text-[10px] font-bold rounded-md font-mono">
                  {selectedSemester} &bull; {selectedYear}
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                Antrean &amp; Verifikasi Monografi 15 Kelurahan
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                Periksa kelengkapan berkas, setujui &amp; sahkan monografi resmi, atau kembalikan dengan catatan perbaikan untuk kelurahan binaan.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="px-4 py-2 bg-amber-500/20 border border-amber-500/40 rounded-2xl text-center">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300 block">
                Perlu Ditinjau
              </span>
              <span className="text-2xl font-black text-amber-400">
                {counts.menunggu_verifikasi}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Filter & Search Controls */}
      <div className="bg-[#0A2540] p-4 rounded-2xl border border-white/10 shadow-lg flex flex-col sm:flex-row items-center justify-between gap-4">
        {/* Filter Pills */}
        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
          {[
            { id: 'ALL', label: 'Semua', count: counts.ALL, color: 'text-slate-200' },
            { id: 'menunggu_verifikasi', label: 'Menunggu Verifikasi', count: counts.menunggu_verifikasi, color: 'text-amber-300' },
            { id: 'perlu_revisi', label: 'Perlu Revisi', count: counts.perlu_revisi, color: 'text-rose-300' },
            { id: 'terverifikasi', label: 'Terverifikasi', count: counts.terverifikasi, color: 'text-emerald-300' },
            { id: 'draf', label: 'Draf', count: counts.draf, color: 'text-slate-400' },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setStatusFilter(f.id as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                statusFilter === f.id
                  ? 'bg-[#D4AF37] text-[#0A2540] shadow-md font-extrabold scale-[1.02]'
                  : 'bg-[#071526] text-slate-300 hover:bg-white/10 hover:text-white border border-white/10'
              }`}
            >
              <span>{f.label}</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${statusFilter === f.id ? 'bg-[#0A2540] text-[#D4AF37]' : 'bg-white/10 text-slate-300'}`}>
                {f.count}
              </span>
            </button>
          ))}
        </div>

        {/* Search Box */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            placeholder="Cari kelurahan / kecamatan..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-2.5 top-2 text-slate-400 hover:text-white text-xs font-bold"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {/* 3. Tabel Antrean 15 Kelurahan */}
      <div className="bg-[#0A2540] rounded-3xl border border-white/10 shadow-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-200">
            <thead className="bg-[#071526] text-[11px] uppercase tracking-wider text-slate-400 font-extrabold border-b border-white/10">
              <tr>
                <th className="py-4 px-5">No.</th>
                <th className="py-4 px-5">Nama Kelurahan &amp; Kecamatan</th>
                <th className="py-4 px-5">Status Keterisian</th>
                <th className="py-4 px-5">Tanggal Pengiriman Terakhir</th>
                <th className="py-4 px-5 text-right">Aksi Verifikasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-medium">
              {filteredQueue.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    <p className="text-sm font-bold">Tidak ada data kelurahan yang sesuai filter.</p>
                    <p className="text-xs mt-1">Coba ubah kata kunci pencarian atau status filter.</p>
                  </td>
                </tr>
              ) : (
                filteredQueue.map((item, idx) => (
                  <tr
                    key={item.nama}
                    className="hover:bg-white/[0.03] transition-colors group"
                  >
                    <td className="py-4 px-5 text-slate-500 font-mono text-center w-12">
                      {idx + 1}
                    </td>
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center font-bold shrink-0">
                          🏢
                        </div>
                        <div>
                          <div className="font-extrabold text-sm text-white group-hover:text-[#D4AF37] transition-colors">
                            Kelurahan {item.nama}
                          </div>
                          <div className="text-[11px] text-slate-400 flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-slate-500" />
                            <span>Kecamatan {item.kecamatan}</span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-5">
                      <div>
                        {renderStatusBadge(item.status)}
                        {item.status === 'perlu_revisi' && item.catatan_verifikator && (
                          <p className="text-[10px] text-rose-300 italic truncate max-w-xs mt-1">
                            Catatan: {item.catatan_verifikator}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-5">
                      {item.tanggal_pengiriman ? (
                        <div className="font-mono text-xs text-slate-300">
                          <div>
                            {new Date(item.tanggal_pengiriman).toLocaleDateString('id-ID', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {new Date(item.tanggal_pengiriman).toLocaleTimeString('id-ID', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}{' '}
                            WITA
                          </div>
                        </div>
                      ) : item.updated_at ? (
                        <span className="text-slate-400 text-xs">
                          Tersimpan (
                          {new Date(item.updated_at).toLocaleDateString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                          )
                        </span>
                      ) : (
                        <span className="text-slate-500 italic">Belum dikirim</span>
                      )}
                    </td>
                    <td className="py-4 px-5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setReviewKelurahan(item.nama)}
                          className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-md cursor-pointer transition-all hover:scale-105 active:scale-95 ${
                            item.status === 'menunggu_verifikasi'
                              ? 'bg-gradient-to-r from-[#D4AF37] to-amber-500 text-[#0A2540] font-black'
                              : 'bg-slate-700 hover:bg-slate-600 text-white'
                          }`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Periksa Berkas</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ====================================================================== */}
      {/* 4. MODAL / SHEET PRATINJAU BERKAS & AKSI VERIFIKATOR                     */}
      {/* ====================================================================== */}
      {reviewKelurahan && activeReviewRecord && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
          <div className="bg-[#0A2540] border-2 border-[#D4AF37] w-full max-w-4xl max-h-[90vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-scaleUp">
            
            {/* Modal Header */}
            <div className="p-5 sm:p-6 bg-gradient-to-r from-[#0A2540] via-[#0E1F33] to-[#0A2540] border-b border-white/10 flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <span className="px-2.5 py-0.5 bg-[#D4AF37]/20 text-[#D4AF37] text-[10px] font-black uppercase rounded-md">
                    Lembar Pemeriksaan Monografi
                  </span>
                  {renderStatusBadge(activeReviewRecord.status || 'draf')}
                </div>
                <h3 className="text-xl font-extrabold text-white">
                  Kelurahan {reviewKelurahan} &bull; {activeReviewRecord.kecamatan}
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  Periode: {activeReviewRecord.periode_semester || selectedSemester} TA {activeReviewRecord.tahun_anggaran || selectedYear}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => onOpenPdfPreview(reviewKelurahan)}
                  className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer transition-colors"
                  title="Lihat Pratinjau PDF Cetak"
                >
                  <Printer className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span className="hidden sm:inline">Pratinjau PDF</span>
                </button>
                <button
                  onClick={() => setReviewKelurahan(null)}
                  className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center font-bold cursor-pointer transition-colors"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Modal Content / Summary Data */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-6 text-xs text-slate-200 flex-1">
              
              {/* Status Note If In Review Or Rejected */}
              {activeReviewRecord.catatan_verifikator && (
                <div className="bg-rose-500/15 border border-rose-500/40 p-4 rounded-2xl">
                  <span className="text-[10px] font-black uppercase tracking-wider text-rose-400 block mb-1">
                    Catatan Revisi Saat Ini:
                  </span>
                  <p className="text-xs font-semibold text-rose-200 italic whitespace-pre-wrap">
                    &ldquo;{activeReviewRecord.catatan_verifikator}&rdquo;
                  </p>
                </div>
              )}

              {/* Ringkasan Identitas & Aparatur */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 space-y-2">
                  <h4 className="text-xs font-black text-[#D4AF37] uppercase tracking-wider flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Identitas Wilayah</span>
                  </h4>
                  <div className="space-y-1.5 text-[11px]">
                    <div className="flex justify-between border-b border-white/5 py-1">
                      <span className="text-slate-400">Kode Wilayah:</span>
                      <span className="font-bold text-white">{activeReviewRecord.kode_wilayah || '-'}</span>
                    </div>
                    <div className="flex justify-between border-b border-white/5 py-1">
                      <span className="text-slate-400">Kode Pos:</span>
                      <span className="font-bold text-white">{activeReviewRecord.kode_pos || '-'}</span>
                    </div>
                    <div className="flex justify-between border-b border-white/5 py-1">
                      <span className="text-slate-400">Tipologi:</span>
                      <span className="font-bold text-white">{activeReviewRecord.tipologi_kelurahan || '-'}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-400">Luas Wilayah:</span>
                      <span className="font-bold text-white">{activeReviewRecord.luas_wilayah || 0} Ha</span>
                    </div>
                  </div>
                </div>

                <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 space-y-2">
                  <h4 className="text-xs font-black text-[#D4AF37] uppercase tracking-wider flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" />
                    <span>Aparatur Pimpinan</span>
                  </h4>
                  <div className="space-y-1.5 text-[11px]">
                    <div className="flex justify-between border-b border-white/5 py-1">
                      <span className="text-slate-400">Lurah:</span>
                      <span className="font-bold text-white">{activeReviewRecord.lurah?.nama || '-'}</span>
                    </div>
                    <div className="flex justify-between border-b border-white/5 py-1">
                      <span className="text-slate-400">NIP Lurah:</span>
                      <span className="font-mono text-slate-300">{activeReviewRecord.lurah?.nip || '-'}</span>
                    </div>
                    <div className="flex justify-between border-b border-white/5 py-1">
                      <span className="text-slate-400">Sekretaris Lurah:</span>
                      <span className="font-bold text-white">{activeReviewRecord.sekretaris_lurah?.nama || '-'}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-400">Pegawai Gol III / IV:</span>
                      <span className="font-bold text-white">
                        {(activeReviewRecord.jumlah_pegawai?.gol_3 || 0) + (activeReviewRecord.jumlah_pegawai?.gol_4 || 0)} Orang
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Ringkasan Demografi & Sarana Prasarana */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="bg-[#071526] p-3.5 rounded-2xl border border-white/10">
                  <span className="text-[10px] text-slate-400 font-bold block uppercase">Penduduk Laki-Laki</span>
                  <span className="text-lg font-black text-white mt-1 block">
                    {(activeReviewRecord.jumlah_penduduk?.laki_laki || 0).toLocaleString('id-ID')}
                  </span>
                </div>
                <div className="bg-[#071526] p-3.5 rounded-2xl border border-white/10">
                  <span className="text-[10px] text-slate-400 font-bold block uppercase">Penduduk Perempuan</span>
                  <span className="text-lg font-black text-white mt-1 block">
                    {(activeReviewRecord.jumlah_penduduk?.perempuan || 0).toLocaleString('id-ID')}
                  </span>
                </div>
                <div className="bg-[#071526] p-3.5 rounded-2xl border border-white/10">
                  <span className="text-[10px] text-slate-400 font-bold block uppercase">Jumlah KK</span>
                  <span className="text-lg font-black text-[#D4AF37] mt-1 block">
                    {(activeReviewRecord.jumlah_penduduk?.jumlah_kk || 0).toLocaleString('id-ID')}
                  </span>
                </div>
                <div className="bg-[#071526] p-3.5 rounded-2xl border border-white/10">
                  <span className="text-[10px] text-slate-400 font-bold block uppercase">Jumlah RT</span>
                  <span className="text-lg font-black text-white mt-1 block">
                    {activeReviewRecord.rt_rw?.jumlah_rt || 0} RT
                  </span>
                </div>
              </div>

              <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 flex justify-between items-center text-xs">
                <span className="text-slate-400">
                  Ingin melihat seluruh detail 8 kategori lembar kerja?
                </span>
                <button
                  onClick={() => {
                    onOpenInputTab(reviewKelurahan);
                    setReviewKelurahan(null);
                  }}
                  className="px-3.5 py-1.5 bg-[#D4AF37]/20 hover:bg-[#D4AF37]/30 text-[#D4AF37] font-extrabold rounded-xl border border-[#D4AF37]/40 flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <span>Buka Lembar Kerja Penuh</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>

            </div>

            {/* Modal Action Footer with the 2 Primary Buttons */}
            <div className="p-5 bg-[#071526] border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3">
              <button
                onClick={() => setReviewKelurahan(null)}
                className="w-full sm:w-auto px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl cursor-pointer transition-colors"
              >
                Tutup
              </button>

              <div className="flex items-center gap-3 w-full sm:w-auto">
                {/* Tombol Merah/Oranye: Kembalikan dengan Catatan */}
                <button
                  disabled={isProcessing}
                  onClick={handleOpenRejectModal}
                  className="flex-1 sm:flex-none px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs rounded-xl shadow-lg flex items-center justify-center gap-2 cursor-pointer transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
                >
                  <AlertTriangle className="w-4 h-4" />
                  <span>Kembalikan dengan Catatan</span>
                </button>

                {/* Tombol Hijau: Setujui & Sahkan Monografi */}
                <button
                  disabled={isProcessing}
                  onClick={handleApproveClick}
                  className="flex-1 sm:flex-none px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-xs rounded-xl shadow-lg flex items-center justify-center gap-2 cursor-pointer transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Setujui &amp; Sahkan Monografi</span>
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ====================================================================== */}
      {/* 5. MODAL DIALOG TEXTAREA: KEMBALIKAN DENGAN CATATAN                     */}
      {/* ====================================================================== */}
      {isRejectModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-[#0A2540] border-2 border-rose-500/80 w-full max-w-lg rounded-3xl shadow-2xl p-6 space-y-4 animate-scaleUp">
            <div className="flex items-center gap-3 border-b border-white/10 pb-4">
              <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-white">
                  Kembalikan Berkas untuk Revisi
                </h3>
                <p className="text-xs text-rose-300">
                  Kelurahan {reviewKelurahan}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-200 block">
                Masukkan Catatan Perbaikan untuk Kelurahan {reviewKelurahan}:
              </label>
              <textarea
                rows={4}
                value={rejectNotes}
                onChange={(e) => setRejectNotes(e.target.value)}
                placeholder="Tuliskan butir-butir yang perlu diperbaiki (contoh: Jumlah penduduk usia produktif belum sesuai dengan agregasi KK, mohon perbarui data Lurah terbaru)..."
                className="w-full bg-[#071526] border border-white/20 focus:border-rose-400 rounded-xl p-3 text-xs text-white placeholder:text-slate-500 focus:outline-none leading-relaxed"
                autoFocus
              />
              <p className="text-[11px] text-slate-400">
                Catatan ini akan langsung tampil dalam kotak peringatan merah di halaman Kelurahan {reviewKelurahan} agar dapat segera ditindaklanjuti.
              </p>
            </div>

            <div className="pt-3 border-t border-white/10 flex justify-end gap-3">
              <button
                disabled={isProcessing}
                onClick={() => setIsRejectModalOpen(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl cursor-pointer"
              >
                Batal
              </button>
              <button
                disabled={isProcessing || !rejectNotes.trim()}
                onClick={handleSubmitReject}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs rounded-xl shadow-lg flex items-center gap-2 cursor-pointer transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isProcessing ? 'Mengirim...' : 'Kirim Catatan & Kembalikan'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
