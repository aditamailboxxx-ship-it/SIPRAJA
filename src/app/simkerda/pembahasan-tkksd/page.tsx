'use client';

import { reportingYear } from '@/lib/dateUtils';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import Navbar from '@/components/simkerda/Navbar';
import { AppFooter } from '@/components/layout/AppFooter';
import { supabase } from '@/lib/dbClient';
import { getCurrentUserFromSupabase, isSuperAdminRole, isTkksdRole, SimkerdaUser } from '@/lib/simkerdaAuth';
import { DocumentViewerModal } from '@/components/simkerda/DocumentViewerModal';
import { AdminAnalyticsCharts } from '@/components/simkerda/AdminAnalyticsCharts';
import { resolveFileToBlobUrl } from '@/lib/simkerdaFileStore';
import { 
  triggerFileDownload,
  getSimkerdaProposals,
  fetchProposalsFromSupabase,
  calculateEwsCategory,
  getLatestProposalFile,
  BONTANG_PRIORITY_PROGRAMS,
  SimkerdaProposal
} from '@/lib/simkerdaProposalStore';
import { getAvailableYearsUntilCurrent } from '@/lib/dateUtils';
import { 
  FileText, 
  ShieldCheck, 
  Users, 
  CheckCircle2, 
  ChevronRight, 
  ChevronLeft, 
  Download, 
  Eye, 
  Upload, 
  AlertCircle, 
  Building, 
  Building2, 
  Clock,
  Send,
  X,
  LayoutDashboard,
  FolderKanban,
  FileSearch,
  Search,
  AlertTriangle,
  ExternalLink
} from 'lucide-react';

interface ProposalData {
  id: string;
  nomor_registrasi?: string;
  nomorRegistrasi?: string;
  ticketCode?: string;
  judul?: string;
  judul_kerja_sama?: string;
  judulKerjaSama?: string;
  instansi_pengusul?: string;
  applicant_institution?: string;
  applicantInstitution?: string;
  nama_mitra?: string;
  contact_person?: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  category?: string;
  doc_type?: string;
  docType?: string;
  doc_format?: string;
  docFormat?: string;
  sub_category?: string;
  subCategory?: string;
  document_type?: string;
  documentType?: string;
  description?: string;
  status?: string;
  opd_pengampu?: string;
  opdPengampu?: string;
  opd?: string;
  admin_notes?: string;
  adminNotes?: string;
  created_at?: string;
  submittedDate?: string;
  submitted_date?: string;
  files?: Record<string, any>;
  file_urls?: Record<string, any>;
  fileUrls?: Record<string, any>;
  file_paths?: Record<string, any>;
  filePaths?: Record<string, any>;
  final_signed_pdf?: string;
  finalSignedPdf?: string;
  final_signed_pdf_url?: string;
  finalSignedPdfUrl?: string;
  driveUrl?: string;
  drive_url?: string;
  documentUrl?: string;
  document_url?: string;
  nomor_naskah?: string;
  nomorNaskah?: string;
  tanggal_mulai?: string;
  tanggalMulai?: string;
  tanggal_selesai?: string;
  tanggalSelesai?: string;
  signedDate?: string;
  validUntil?: string;
  priority_program_category?: string;
  priorityProgramCategory?: string;
  priority_program_sub?: string;
  priorityProgramSub?: string;
  tkksd_workflow?: {
    documentsReviewed?: boolean;
    bapperidaDone?: boolean;
    bapperidaNotes?: string;
    bapperidaDate?: string;
    inspektoratDone?: boolean;
    inspektoratNotes?: string;
    inspektoratDate?: string;
    hukumDone?: boolean;
    hukumNotes?: string;
    hukumDate?: string;
    adminDraftDone?: boolean;
    adminDraftCategory?: string;
    adminDraftFile?: string;
    adminDraftFileUrl?: string;
    internalBaFile?: string;
    internalBaFileUrl?: string;
    partnerBaFile?: string;
    partnerBaFileUrl?: string;
    finalCleanDraft?: string;
    finalCleanDraftUrl?: string;
    signerName?: string;
    stage2Done?: boolean;
    stage3Done?: boolean;
    internalScheduleDone?: boolean;
    isSentToSuperAdmin?: boolean;
  };
  tkksdWorkflow?: any;
  internal_meeting?: any;
  internalMeeting?: any;
  partner_meeting?: any;
  partnerMeeting?: any;
  jadwal_internal_tanggal?: string;
  jadwal_internal_jam?: string;
  jadwal_internal_lokasi?: string;
  surat_undangan_internal_url?: string;
  jadwal_mitra_tanggal?: string;
  jadwal_mitra_jam?: string;
  jadwal_mitra_lokasi?: string;
  surat_undangan_mitra_url?: string;
}

function normalizeDiscussion(p: ProposalData): ProposalData {
  const workflow = { ...p.tkksdWorkflow, ...p.tkksd_workflow };
  return {
    ...p,
    tkksd_workflow: workflow,
    tkksdWorkflow: workflow,
    internal_meeting: p.internal_meeting ?? p.internalMeeting,
    partner_meeting: p.partner_meeting ?? p.partnerMeeting,
    applicant_institution: p.applicant_institution || p.applicantInstitution,
    contact_person: p.contact_person || p.contactPerson,
    judul_kerja_sama: p.judul_kerja_sama || p.judulKerjaSama,
  };
}

function discussionProgress(p: ProposalData) {
  const w = p.tkksd_workflow || {};
  const final = Boolean(w.stage3Done);
  const internal = final || Boolean(w.stage2Done) || p.status === 'Dalam Pembahasan Bersama Mitra';
  const scheduled = internal || Boolean(w.internalScheduleDone || p.jadwal_internal_tanggal ||
    p.internal_meeting?.tanggal || p.internal_meeting?.date || p.tkksdWorkflow?.jadwal_internal_tanggal);
  const reviewed = scheduled || Boolean(w.bapperidaDone && w.inspektoratDone && w.hukumDone);
  const opened = reviewed || Boolean(w.documentsReviewed || w.bapperidaDone || w.inspektoratDone || w.hukumDone);
  const step: 1 | 2 | 3 | 4 = internal ? 4 : scheduled ? 3 : opened ? 2 : 1;
  return { step, completed: [opened, reviewed, internal, final] };
}

// ============================================================================
// SUB-COMPONENTS PER TAB VIEW (RULES OF HOOKS COMPLIANT)
// ============================================================================

interface TkksdDashboardViewProps {
  proposals: SimkerdaProposal[];
  expiryStatCards: Array<{
    key: string;
    label: string;
    count: number;
    iconColor: string;
    badgeStyle: string;
  }>;
  onOpenReviewModal: (proposal: SimkerdaProposal) => void;
  onFilterStatus: (statusKey: string) => void;
  onSelectExpiryCard: (expiryKey: string) => void;
  onReloadData: () => void;
}

function TkksdDashboardView({
  proposals,
  expiryStatCards,
  onOpenReviewModal,
  onFilterStatus,
  onSelectExpiryCard,
  onReloadData,
}: TkksdDashboardViewProps) {
  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header Banner Beranda */}
      <div className="bg-[#0A2540] p-6 rounded-3xl border border-[#D4AF37]/30 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[#D4AF37]/10 border border-[#D4AF37]/30 text-[#D4AF37] text-[11px] font-black uppercase tracking-wider mb-2">
            📊 Real-Time Executive Analytics Suite
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Dashboard Eksekutif Kerja Sama Daerah
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Visualisasi terpadu komposisi pemohon, distribusi status proses telaah TKKSD, tren tahunan, hingga interval masa berlaku dokumen (EWS).
          </p>
        </div>

        <button
          type="button"
          onClick={onReloadData}
          className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-amber-300 text-xs font-bold transition-all text-center cursor-pointer shrink-0"
        >
          🔄 Muat Ulang Data
        </button>
      </div>

      {/* Charts Suite */}
      <AdminAnalyticsCharts 
        proposals={proposals}
        onOpenReviewModal={onOpenReviewModal}
        onFilterInventoryByStatus={onFilterStatus}
      />

      {/* Early Warning System • Interval Masa Berlaku Dokumen */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#D4AF37]" />
            <h2 className="text-sm font-extrabold text-white uppercase tracking-wider">
              Early Warning System &bull; Interval Masa Berlaku Dokumen
            </h2>
          </div>
          <span className="text-[11px] text-slate-400">Klik kartu untuk memfilter tabel monitoring</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {expiryStatCards.map((card) => (
            <div
              key={card.key}
              onClick={() => onSelectExpiryCard(card.key)}
              className="glass-card p-4 rounded-2xl border border-white/10 bg-[#0A2540]/70 hover:border-[#D4AF37] transition-all cursor-pointer flex flex-col justify-between transform hover:scale-[1.02]"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Interval</span>
                <Clock className={`w-4 h-4 ${card.iconColor}`} />
              </div>

              <div className="my-2">
                <span className="text-2xl font-extrabold text-white">{card.count}</span>
                <span className="text-[10px] text-slate-400 block">Naskah</span>
              </div>

              <div>
                <span className={`px-2 py-0.5 text-[9px] font-extrabold rounded-md border block text-center truncate ${card.badgeStyle}`}>
                  {card.label}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

interface TkksdQueueViewProps {
  activeProposals: ProposalData[];
  isLoadingData: boolean;
  onOpenModal: (proposal: ProposalData) => void;
  onReloadData: () => void;
}

function TkksdQueueView({
  activeProposals,
  isLoadingData,
  onOpenModal,
  onReloadData,
}: TkksdQueueViewProps) {
  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header Title */}
      <div className="bg-[#0A2540] p-6 rounded-3xl border border-white/10 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Panel Pembahasan Kerja Sama Daerah (TKKSD)
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Verifikasi berjenjang oleh 3 Unsur (BAPPERIDA, INSPEKTORAT, HUKUM), penjadwalan &amp; pengunggahan berkas Rapat Internal, hingga Rapat Bersama Mitra.
          </p>
        </div>

        <button
          type="button"
          onClick={onReloadData}
          className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-amber-300 text-xs font-bold transition-all text-center cursor-pointer shrink-0"
        >
          🔄 Muat Ulang Data
        </button>
      </div>

      {/* Table Antrean Pembahasan */}
      <div className="bg-[#0A2540] rounded-3xl border border-white/10 shadow-xl overflow-hidden">
        <div className="p-5 border-b border-white/10 flex items-center justify-between">
          <h2 className="text-sm font-black uppercase tracking-wider text-slate-200 flex items-center gap-2">
            📋 Antrean Pembahasan Kerja Sama TKKSD ({activeProposals.length})
          </h2>
          <span className="text-xs text-slate-400">Tahap Telaah Aktif</span>
        </div>

        {isLoadingData ? (
          <div className="p-12 text-center text-xs text-slate-400 font-bold flex items-center justify-center gap-3">
            <div className="w-4 h-4 border-2 border-[#D4AF37] border-t-transparent rounded-full animate-spin" />
            Memuat antrean pembahasan kerja sama...
          </div>
        ) : activeProposals.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400 space-y-2">
            <div className="text-2xl">🎉</div>
            <p className="font-bold text-slate-300">Tidak ada antrean pembahasan kerja sama aktif.</p>
            <p className="text-[11px] text-slate-400">Seluruh permohonan yang telah difinalisasi otomatis diteruskan ke Super Admin untuk proses Penandatanganan &amp; Registrasi Nomor Naskah.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-[#071526] text-slate-400 uppercase font-black text-[10px] tracking-wider border-b border-white/5">
                <tr>
                  <th className="p-4">No. Registrasi / Judul</th>
                  <th className="p-4">Pemohon / Mitra</th>
                  <th className="p-4">OPD Pengampu</th>
                  <th className="p-4">Status Alur</th>
                  <th className="p-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {activeProposals.map((p) => {
                  const displayJudul = (p as any).judulKerjaSama || p.judul_kerja_sama || p.judul || 'Kerja Sama Daerah';
                  const displayPemohon = (p as any).applicantInstitution || p.applicant_institution || p.instansi_pengusul || p.nama_mitra || 'Mitra Kerja Sama';
                  return (
                    <tr key={p.id} className="hover:bg-white/[0.02] transition-all">
                      <td className="p-4">
                        <span className="font-mono font-bold text-[#D4AF37] block">{(p as any).nomor_registrasi || (p as any).nomorRegistrasi || p.id}</span>
                        <span className="text-slate-200 font-bold block mt-0.5 text-xs">{displayJudul}</span>
                      </td>
                      <td className="p-4">
                        <span className="font-bold text-white block">{displayPemohon}</span>
                      </td>
                      <td className="p-4 font-medium text-slate-300">
                        {p.opd_pengampu || (p as any).opdPengampu || (p as any).opd || 'Bagian Pemerintahan SETDA'}
                      </td>
                      <td className="p-4">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold bg-blue-500/10 border border-blue-500/30 text-blue-400">
                          {p.status || 'Dalam Pembahasan TKKSD'}
                        </span>
                      </td>
                      <td className="p-4 text-center">
                        <button
                          type="button"
                          onClick={() => onOpenModal(p)}
                          className="px-4 py-2 rounded-xl bg-[#D4AF37] text-[#0A2540] hover:bg-amber-400 font-black text-xs shadow-lg transition-all cursor-pointer hover:scale-105"
                        >
                          Buka Pembahasan ⚖️
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

interface TkksdMonitoringViewProps {
  filteredInventory: any[];
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  priorityProgramFilter: string;
  setPriorityProgramFilter: (val: string) => void;
  selectedCategory: 'all' | 'KSDD' | 'KSDPK';
  setSelectedCategory: (val: 'all' | 'KSDD' | 'KSDPK') => void;
  selectedSubCategory: 'all' | 'KSB' | 'PKS' | 'SINERGI';
  setSelectedSubCategory: (val: 'all' | 'KSB' | 'PKS' | 'SINERGI') => void;
  selectedYear: string;
  setSelectedYear: (val: string) => void;
  selectedExpiryStatus: string;
  setSelectedExpiryStatus: (val: string) => void;
  availableYears: string[];
  onViewOrDownloadNaskah: (doc: any) => void;
  onResetFilters: () => void;
}

function TkksdMonitoringView({
  filteredInventory,
  searchQuery,
  setSearchQuery,
  priorityProgramFilter,
  setPriorityProgramFilter,
  selectedCategory,
  setSelectedCategory,
  selectedSubCategory,
  setSelectedSubCategory,
  selectedYear,
  setSelectedYear,
  selectedExpiryStatus,
  setSelectedExpiryStatus,
  availableYears,
  onViewOrDownloadNaskah,
  onResetFilters,
}: TkksdMonitoringViewProps) {
  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header Title Monitoring */}
      <div className="glass-card bg-[#0A2540]/90 p-6 rounded-3xl border border-[#D4AF37]/30 shadow-2xl space-y-4 backdrop-blur-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <FolderKanban className="w-6 h-6 text-[#D4AF37]" />
              <h2 className="text-lg sm:text-xl font-extrabold text-white">
                Tabel Monitoring &amp; Inventaris Naskah Kerja Sama
              </h2>
              {selectedExpiryStatus !== 'all' && (
                <span className="px-2.5 py-0.5 bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/50 rounded-full text-[10px] font-extrabold flex items-center gap-1">
                  <span>Filter EWS: {selectedExpiryStatus}</span>
                  <button onClick={() => setSelectedExpiryStatus('all')} className="hover:text-white ml-1 font-mono cursor-pointer">✕</button>
                </span>
              )}
              {selectedYear !== 'all' && (
                <span className="px-2.5 py-0.5 bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/50 rounded-full text-[10px] font-extrabold flex items-center gap-1">
                  <span>Tahun: {selectedYear}</span>
                  <button onClick={() => setSelectedYear('all')} className="hover:text-white ml-1 font-mono cursor-pointer">✕</button>
                </span>
              )}
            </div>
            <p className="text-xs text-slate-300 mt-1">
              Pengawasan status dokumen naskah kerja sama resmi (Permendagri No. 22 Tahun 2020) khusus peran TKKSD Kota Bontang.
            </p>
          </div>

          <span className="px-3.5 py-1.5 bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/50 rounded-xl text-xs font-extrabold flex items-center gap-2 shrink-0 self-start sm:self-auto">
            <span>👁️ Mode Tinjau TKKSD</span>
          </span>
        </div>

        {/* CARD PANEL FILTER */}
        <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl space-y-3 shadow-lg">
          {/* BARIS 1: Search memanjang + Select Program Unggulan */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            <div className="relative md:col-span-8 w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Cari no. tiket, no. naskah, judul kerja sama, mitra..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-950/80 border border-slate-800 focus:border-amber-400 rounded-xl px-4 py-2.5 pl-10 text-xs text-white placeholder-slate-500 focus:outline-none transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs font-bold cursor-pointer"
                  title="Hapus Pencarian"
                >
                  ✕
                </button>
              )}
            </div>

            <div className="md:col-span-4 w-full">
              <select
                value={priorityProgramFilter}
                onChange={(e) => setPriorityProgramFilter(e.target.value)}
                className="w-full bg-slate-950/80 border border-slate-800 focus:border-amber-400 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 font-semibold focus:outline-none transition-all cursor-pointer"
              >
                <option value="all">Semua Program Unggulan (7 Pilar)</option>
                {BONTANG_PRIORITY_PROGRAMS.map((prog) => (
                  <option key={prog.id} value={prog.name}>{prog.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* BARIS 2: Filter Kategori, Bentuk, Tahun, dan Reset */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800/80">
            {/* Filter Kategori */}
            <div className="flex items-center gap-1 bg-slate-950/60 p-1 rounded-xl border border-slate-800/80">
              <span className="text-[10px] text-slate-400 font-bold px-2 uppercase tracking-wider">Kategori:</span>
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`px-3 py-1 text-xs rounded-lg transition-all cursor-pointer ${
                  selectedCategory === 'all'
                    ? 'bg-amber-400 text-slate-950 font-extrabold shadow-sm'
                    : 'text-slate-400 hover:text-white font-medium hover:bg-white/5'
                }`}
              >
                Semua Kategori
              </button>
              <button
                type="button"
                onClick={() => setSelectedCategory('KSDD')}
                className={`px-3 py-1 text-xs rounded-lg transition-all cursor-pointer ${
                  selectedCategory === 'KSDD'
                    ? 'bg-amber-400 text-slate-950 font-extrabold shadow-sm'
                    : 'text-slate-400 hover:text-white font-medium hover:bg-white/5'
                }`}
              >
                KSDD
              </button>
              <button
                type="button"
                onClick={() => setSelectedCategory('KSDPK')}
                className={`px-3 py-1 text-xs rounded-lg transition-all cursor-pointer ${
                  selectedCategory === 'KSDPK'
                    ? 'bg-amber-400 text-slate-950 font-extrabold shadow-sm'
                    : 'text-slate-400 hover:text-white font-medium hover:bg-white/5'
                }`}
              >
                KSDPK
              </button>
            </div>

            {/* Filter Bentuk */}
            <div className="flex items-center gap-1 bg-slate-950/60 p-1 rounded-xl border border-slate-800/80">
              <span className="text-[10px] text-slate-400 font-bold px-2 uppercase tracking-wider">Bentuk:</span>
              <button
                type="button"
                onClick={() => setSelectedSubCategory('all')}
                className={`px-3 py-1 text-xs rounded-lg transition-all cursor-pointer ${
                  selectedSubCategory === 'all'
                    ? 'bg-amber-400 text-slate-950 font-extrabold shadow-sm'
                    : 'text-slate-400 hover:text-white font-medium hover:bg-white/5'
                }`}
              >
                Semua
              </button>
              <button
                type="button"
                onClick={() => setSelectedSubCategory('KSB')}
                className={`px-3 py-1 text-xs rounded-lg transition-all cursor-pointer ${
                  selectedSubCategory === 'KSB'
                    ? 'bg-amber-400 text-slate-950 font-extrabold shadow-sm'
                    : 'text-slate-400 hover:text-white font-medium hover:bg-white/5'
                }`}
              >
                KSB
              </button>
              <button
                type="button"
                onClick={() => setSelectedSubCategory('PKS')}
                className={`px-3 py-1 text-xs rounded-lg transition-all cursor-pointer ${
                  selectedSubCategory === 'PKS'
                    ? 'bg-amber-400 text-slate-950 font-extrabold shadow-sm'
                    : 'text-slate-400 hover:text-white font-medium hover:bg-white/5'
                }`}
              >
                PKS
              </button>
              <button
                type="button"
                onClick={() => setSelectedSubCategory('SINERGI')}
                className={`px-3 py-1 text-xs rounded-lg transition-all cursor-pointer ${
                  selectedSubCategory === 'SINERGI'
                    ? 'bg-amber-400 text-slate-950 font-extrabold shadow-sm'
                    : 'text-slate-400 hover:text-white font-medium hover:bg-white/5'
                }`}
              >
                Sinergi
              </button>
            </div>

            {/* Filter Tahun & Reset */}
            <div className="flex items-center gap-2 ml-auto">
              {(selectedCategory !== 'all' || selectedSubCategory !== 'all' || selectedYear !== 'all' || priorityProgramFilter !== 'all' || selectedExpiryStatus !== 'all' || searchQuery.trim() !== '') && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="text-[11px] text-amber-400 hover:text-amber-300 font-semibold hover:underline flex items-center gap-1 cursor-pointer mr-1"
                  title="Reset Semua Filter"
                >
                  <span>✕ Reset Filter</span>
                </button>
              )}
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">TAHUN:</span>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="bg-slate-950/60 border border-slate-700/80 text-xs text-slate-200 rounded-xl px-3 py-1.5 focus:border-amber-400/80 cursor-pointer focus:outline-none"
              >
                <option value="all">Semua Tahun</option>
                {availableYears.map((year) => (
                  <option key={year} value={year}>
                    Tahun {year}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* ================================================================ */}
        {/* TABEL INVENTARIS DENGAN 8 KOLOM WAJIB & AKSI TUNGGAL              */}
        {/* ================================================================ */}
        {filteredInventory.length > 0 ? (
          <div className="overflow-x-auto min-h-[300px]">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-[#071526] text-slate-400 uppercase text-[10px] tracking-wider border-b border-white/10">
                <tr>
                  <th className="py-3.5 px-4">NO. TIKET &amp; KATEGORI</th>
                  <th className="py-3.5 px-4">NO. NASKAH KERJA SAMA RESMI</th>
                  <th className="py-3.5 px-4">JUDUL KERJA SAMA</th>
                  <th className="py-3.5 px-4">NAMA PEMOHON / MITRA</th>
                  <th className="py-3.5 px-4">OPD PENGAMPU</th>
                  <th className="py-3.5 px-4">MASA BERLAKU &amp; SISA HARI</th>
                  <th className="py-3.5 px-4 text-center">STATUS MONEV</th>
                  <th className="py-3.5 px-4 text-right">AKSI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredInventory.map((doc) => {
                  const raw: any = doc.rawProposal || doc;
                  const latest = getLatestProposalFile(raw as any);
                  const driveUrl = raw.driveUrl || raw.drive_url;
                  const docUrl = raw.documentUrl || raw.document_url || raw.finalSignedPdfUrl || raw.final_signed_pdf_url || latest.fileUrl;
                  const hasDocument = Boolean(
                    driveUrl ||
                    raw.finalSignedPdf ||
                    raw.final_signed_pdf ||
                    raw.finalSignedPdfUrl ||
                    raw.final_signed_pdf_url ||
                    latest.fileUrl ||
                    latest.fileName
                  );

                  return (
                    <tr key={doc.id} className="hover:bg-white/5 transition-colors">
                      {/* 1. NO. TIKET & KATEGORI */}
                      <td className="py-4 px-4 font-mono text-xs">
                        <span className="font-extrabold text-[#D4AF37] block">{doc.id}</span>
                        <span className={`px-2 py-0.5 text-[9px] font-extrabold rounded-md border block w-fit mt-1 ${
                          doc.category === 'SINERGI'
                            ? 'bg-purple-500/20 text-purple-300 border-purple-500/40'
                            : doc.category === 'KSDD'
                            ? 'bg-blue-500/20 text-blue-300 border-blue-500/40'
                            : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        }`}>
                          {doc.category} &bull; {doc.docType.includes('Sinergi') ? 'Sinergi' : doc.docType.includes('Perjanjian') ? 'PKS' : 'KSB'}
                        </span>
                      </td>

                      {/* 2. NO. NASKAH KERJA SAMA RESMI */}
                      <td className="py-4 px-4 font-mono text-xs">
                        {doc.nomorNaskah ? (
                          <span className="font-extrabold text-amber-300 bg-amber-500/10 px-2.5 py-1 rounded-md border border-amber-500/30 block w-fit">
                            {doc.nomorNaskah}
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-400 italic bg-slate-800/80 px-2 py-0.5 rounded-md border border-white/10 block w-fit">
                            Belum Diterbitkan
                          </span>
                        )}
                      </td>

                      {/* 3. JUDUL KERJA SAMA */}
                      <td className="py-4 px-4 font-semibold text-white max-w-xs leading-relaxed">
                        <div>{doc.title}</div>
                        {(raw.priorityProgramCategory || raw.priority_program_category || raw.priorityProgramSub) && (
                          <div className="mt-1.5 flex flex-col gap-1">
                            {(raw.priorityProgramCategory || raw.priority_program_category) && (
                              <span className="px-2 py-0.5 rounded text-[9.5px] font-extrabold truncate max-w-[240px] border bg-[#D4AF37]/15 text-[#D4AF37] border-[#D4AF37]/30">
                                🎯 {raw.priorityProgramCategory || raw.priority_program_category}
                              </span>
                            )}
                            {raw.priorityProgramSub && (
                              <span className="px-2 py-0.5 bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 rounded text-[9px] font-semibold truncate max-w-[240px]">
                                &bull; {raw.priorityProgramSub}
                              </span>
                            )}
                          </div>
                        )}
                      </td>

                      {/* 4. NAMA PEMOHON / MITRA */}
                      <td className="py-4 px-4 text-slate-200 font-medium">{doc.partner}</td>

                      {/* 5. OPD PENGAMPU */}
                      <td className="py-4 px-4 text-slate-300">{doc.opd}</td>

                      {/* 6. MASA BERLAKU */}
                      <td className="py-4 px-4 font-mono text-[11px] whitespace-nowrap">
                        {doc.signedDate !== '-' ? (
                          <>
                            <span className="font-bold text-white">{doc.signedDate}</span> <br />
                            <span className="text-slate-400">s.d {doc.validUntil}</span>
                          </>
                        ) : (
                          <span className="text-slate-400 italic text-[10px]">Belum Diatur</span>
                        )}
                      </td>

                      {/* 7. STATUS */}
                      <td className="py-4 px-4 text-center">
                        <span className={`px-2.5 py-1 text-[10px] font-extrabold rounded-lg border whitespace-nowrap ${doc.badgeStyle}`}>
                          {doc.expiryStatus}
                        </span>
                      </td>

                      {/* 8. AKSI: HANYA 1 AKSI TUNGGAL (Lihat / Unduh Naskah) */}
                      <td className="py-4 px-4 text-right whitespace-nowrap">
                        {hasDocument ? (
                          <button
                            type="button"
                            onClick={() => onViewOrDownloadNaskah(doc)}
                            className="px-3.5 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500 text-cyan-300 hover:text-[#0A2540] border border-cyan-500/40 text-xs font-black transition-all inline-flex items-center gap-1.5 cursor-pointer shadow-sm hover:scale-105"
                            title="Buka Dokumen Naskah Resmi di Tab Baru"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Lihat / Unduh Naskah</span>
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-500 italic block text-right pr-2">
                            Belum Ada Naskah
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center text-xs text-slate-400 space-y-2">
            <p className="font-bold text-slate-300">Tidak ada dokumen naskah kerja sama yang sesuai dengan filter pencarian.</p>
            <button
              type="button"
              onClick={onResetFilters}
              className="text-xs text-amber-400 hover:underline font-bold cursor-pointer"
            >
              Reset Semua Filter
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function PembahasanTkksdPage() {
  const [currentUser, setCurrentUser] = useState<SimkerdaUser | null>(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [isAccessDenied, setIsAccessDenied] = useState(false);
  const [proposals, setProposals] = useState<ProposalData[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);

  // Active Navigation View: 'beranda' | 'pembahasan' | 'monitoring' (default: 'pembahasan')
  const [activeView, setActiveView] = useState<'beranda' | 'pembahasan' | 'monitoring'>('pembahasan');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Filter States for Menu "Monitoring Kerja Sama"
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'KSDD' | 'KSDPK'>('all');
  const [selectedSubCategory, setSelectedSubCategory] = useState<'all' | 'KSB' | 'PKS' | 'SINERGI'>('all');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [selectedExpiryStatus, setSelectedExpiryStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityProgramFilter, setPriorityProgramFilter] = useState<string>('all');

  // Active Modal State
  const [selectedProposal, setSelectedProposal] = useState<ProposalData | null>(null);
  const [currentWizardStep, setCurrentWizardStep] = useState<1 | 2 | 3 | 4>(1);
  const [activeSubTab, setActiveSubTab] = useState<'BAPPERIDA' | 'INSPEKTORAT' | 'HUKUM' | 'SETDA'>('BAPPERIDA');

  // Document Viewer Preview State
  const [previewDoc, setPreviewDoc] = useState<{
    fileName: string;
    fileUrl?: string;
    proposalId?: string;
    applicant?: string;
    uploaderRole?: string;
    uploadDate?: string;
  } | null>(null);

  // Step 1 Notes State
  const [bapperidaNotes, setBapperidaNotes] = useState('');
  const [inspektoratNotes, setInspektoratNotes] = useState('');
  const [hukumNotes, setHukumNotes] = useState('');

  // Step 2 Upload & State
  const [draftCategory, setDraftCategory] = useState('Draf Kesepakatan Bersama (KSB)');
  const [internalBaFile, setInternalBaFile] = useState<{ name: string; url: string } | null>(null);
  const [internalDraftFile, setInternalDraftFile] = useState<{ name: string; url: string } | null>(null);
  const [isUploadingBa, setIsUploadingBa] = useState(false);
  const [isUploadingDraft, setIsUploadingDraft] = useState(false);

  // Jadwal Pembahasan Internal TKKSD State (Step 2 - SubTab SETDA)
  const [jadwalInternalTanggal, setJadwalInternalTanggal] = useState('');
  const [jadwalInternalJam, setJadwalInternalJam] = useState('09:00 WITA');
  const [jadwalInternalLokasi, setJadwalInternalLokasi] = useState('Ruang Rapat Bagian Pemerintahan Setda Kota Bontang');
  const [suratUndanganInternalFile, setSuratUndanganInternalFile] = useState<{ name: string; url: string } | null>(null);
  const [isUploadingSuratInternal, setIsUploadingSuratInternal] = useState(false);
  const [isJadwalInternalSaved, setIsJadwalInternalSaved] = useState(false);
  const suratInternalInputRef = useRef<HTMLInputElement | null>(null);
  const uploadInternalSectionRef = useRef<HTMLDivElement | null>(null);

  // Jadwal Pembahasan Bersama Mitra State (Step 3)
  const [jadwalMitraTanggal, setJadwalMitraTanggal] = useState('');
  const [jadwalMitraJam, setJadwalMitraJam] = useState('10:00 WITA');
  const [jadwalMitraLokasi, setJadwalMitraLokasi] = useState('Ruang Rapat Utama Pemkot Bontang / Hybrid Virtual');
  const [suratUndanganMitraFile, setSuratUndanganMitraFile] = useState<{ name: string; url: string } | null>(null);
  const [isUploadingSuratMitra, setIsUploadingSuratMitra] = useState(false);
  const suratMitraInputRef = useRef<HTMLInputElement | null>(null);

  // Step 4 State
  const [partnerBaFile, setPartnerBaFile] = useState<{ name: string; url: string } | null>(null);
  const [finalDraftFile, setFinalDraftFile] = useState<{ name: string; url: string } | null>(null);
  const [signerName, setSignerName] = useState('Pjs. Walikota Bontang');
  const [isUploadingPartnerBa, setIsUploadingPartnerBa] = useState(false);
  const [isUploadingFinalDraft, setIsUploadingFinalDraft] = useState(false);

  const [isSaving, setIsSaving] = useState(false);

  const baInputRef = useRef<HTMLInputElement | null>(null);
  const draftInputRef = useRef<HTMLInputElement | null>(null);
  const partnerBaInputRef = useRef<HTMLInputElement | null>(null);
  const finalDraftInputRef = useRef<HTMLInputElement | null>(null);

  // ============================================================================
  // TOP-LEVEL DECLARATIVE HOOKS (RULES OF HOOKS COMPLIANT - BEFORE ANY GUARDS)
  // ============================================================================

  // Filter antrean pembahasan kerja sama aktif TKKSD
  const activeProposals = useMemo(() => {
    return (proposals || []).filter((p) => {
      const s = p.status || '';
      const w = (p.tkksdWorkflow || (p as any).tkksd_workflow || {}) as any;
      // Sembunyikan jika sudah selesai/finalisasi ke penandatanganan
      if (
        w.stage3Done || 
        s === 'Dalam Proses Penandatanganan Pimpinan & Registrasi' || 
        s === 'Proses Penandatanganan & Registrasi' ||
        s === 'Disetujui / Siap Ttd' || 
        s === 'Disetujui / Selesai' || 
        s === 'Disetujui / Terbit Resmi'
      ) {
        return false;
      }
      return s.includes('Pembahasan') || s.includes('TKKSD') || s.includes('Substantif');
    });
  }, [proposals]);

  // Approved/active inventory for monitoring & analytics
  const approvedInventory = useMemo(() => {
    return (proposals || [])
      .filter((p) => {
        const statusStr = p.status as string;
        const w = (p.tkksdWorkflow || (p as any).tkksd_workflow || {}) as any;
        return (
          statusStr === 'Disetujui / Siap Ttd' || 
          statusStr === 'Disetujui / Terbit Resmi' ||
          statusStr === 'Disetujui / Selesai' ||
          statusStr === 'Dalam Proses Penandatanganan Pimpinan & Registrasi' ||
          statusStr === 'Proses Penandatanganan & Registrasi' ||
          (p as any).isSentToSuperAdmin === true ||
          w?.isSentToSuperAdmin === true ||
          w?.stage3Done === true ||
          Boolean(p.tanggalSelesai || (p as any).tanggal_selesai || p.validUntil || (p as any).valid_until || p.nomorNaskah || (p as any).nomor_naskah)
        );
      })
      .map((p) => {
        const computedExpiryStatus = calculateEwsCategory(p.tanggalSelesai || (p as any).tanggal_selesai || p.validUntil || (p as any).valid_until);
        let badgeStyle = 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';

        if (computedExpiryStatus === 'Kadaluarsa') {
          badgeStyle = 'bg-red-500/20 text-red-300 border-red-500/40';
        } else if (computedExpiryStatus === '< 3 Bulan') {
          badgeStyle = 'bg-orange-500/20 text-orange-300 border-orange-500/40';
        } else if (computedExpiryStatus === '3 - 6 Bulan') {
          badgeStyle = 'bg-amber-500/20 text-amber-300 border-amber-500/40';
        } else if (computedExpiryStatus === '> 6 Bulan s.d 1 Tahun') {
          badgeStyle = 'bg-blue-500/20 text-blue-300 border-blue-500/40';
        }

        return {
          id: p.id,
          nomor_registrasi: (p as any).nomor_registrasi || (p as any).nomorRegistrasi || p.id,
          title: (p as any).judulKerjaSama || (p as any).judul || (p as any).judul_kerja_sama || 'Kerja Sama Daerah',
          partner: (p as any).applicantInstitution || (p as any).applicant_institution || (p as any).instansi_pengusul || (p as any).nama_mitra || 'Mitra',
          opd: (p as any).opdPengampu || (p as any).opd || (p as any).opd_pengampu || 'Bagian Pemerintahan Kota Bontang',
          category: (p as any).category || 'KSDPK',
          docType: (p as any).docType || (p as any).doc_type || 'MoU',
          nomorNaskah: (p as any).nomorNaskah || (p as any).nomor_naskah,
          tanggalMulai: (p as any).tanggalMulai || (p as any).signedDate || (p as any).tanggal_mulai,
          tanggalSelesai: (p as any).tanggalSelesai || (p as any).validUntil || (p as any).tanggal_selesai,
          signedDate: (p as any).tanggalMulai || (p as any).signedDate || (p as any).tanggal_mulai || '-',
          validUntil: (p as any).tanggalSelesai || (p as any).validUntil || (p as any).tanggal_selesai || '-',
          expiryStatus: computedExpiryStatus,
          badgeStyle,
          rawProposal: p
        };
      });
  }, [proposals]);

  const expiryStatCards = useMemo(() => {
    const list = approvedInventory || [];
    return [
      { key: 'Kadaluarsa', label: 'Kadaluarsa / Mati', count: list.filter(d => d.expiryStatus === 'Kadaluarsa').length, iconColor: 'text-red-400', badgeStyle: 'bg-red-500/20 text-red-300 border-red-500/40' },
      { key: '< 3 Bulan', label: 'Kritis (< 3 Bulan)', count: list.filter(d => d.expiryStatus === '< 3 Bulan').length, iconColor: 'text-orange-400', badgeStyle: 'bg-orange-500/20 text-orange-300 border-orange-500/40' },
      { key: '3 - 6 Bulan', label: 'Waspada (3 - 6 Bulan)', count: list.filter(d => d.expiryStatus === '3 - 6 Bulan').length, iconColor: 'text-amber-400', badgeStyle: 'bg-amber-500/20 text-amber-300 border-amber-500/40' },
      { key: '> 6 Bulan s.d 1 Tahun', label: 'Perencanaan (> 6B - 1Th)', count: list.filter(d => d.expiryStatus === '> 6 Bulan s.d 1 Tahun').length, iconColor: 'text-blue-400', badgeStyle: 'bg-blue-500/20 text-blue-300 border-blue-500/40' },
      { key: '> 1 Tahun s.d 2 Tahun', label: 'Aktif Sedang (1Th - 2Th)', count: list.filter(d => d.expiryStatus === '> 1 Tahun s.d 2 Tahun').length, iconColor: 'text-emerald-400', badgeStyle: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' },
      { key: '> 2 Tahun', label: 'Aktif Panjang (> 2 Tahun)', count: list.filter(d => d.expiryStatus === '> 2 Tahun').length, iconColor: 'text-teal-400', badgeStyle: 'bg-teal-500/20 text-teal-300 border-teal-500/40' },
    ];
  }, [approvedInventory]);

  const availableYears = useMemo(() => {
    const list = approvedInventory || [];
    const yearSet = new Set<string>();
    const stdYears = getAvailableYearsUntilCurrent(2020);
    stdYears.forEach((y) => yearSet.add(String(y)));

    list.forEach((doc) => {
      const raw: any = doc.rawProposal || doc;
      const candidates = [
        doc.tanggalMulai,
        doc.signedDate,
        raw.tanggalMulai,
        raw.tanggal_mulai,
        raw.signedDate,
        raw.signed_date,
        raw.submittedDate,
        raw.submitted_date,
        raw.createdAt,
        raw.created_at,
        doc.nomorNaskah,
        raw.nomorNaskah,
        raw.nomor_naskah,
      ];
      candidates.forEach((str) => {
        if (!str) return;
        const matches = String(str).match(/\b(20\d{2})\b/g);
        if (matches) {
          matches.forEach((y) => yearSet.add(y));
        }
      });
    });

    return Array.from(yearSet).sort((a, b) => Number(b) - Number(a));
  }, [approvedInventory]);

  const filteredInventory = useMemo(() => {
    const list = approvedInventory || [];
    return list.filter((doc) => {
      const matchesCategory = selectedCategory === 'all' || doc.category === selectedCategory || (doc.category === 'SINERGI' && selectedCategory === 'KSDPK');

      let matchesSubCategory = true;
      const val = String((doc as any).subCategory || (doc as any).documentType || doc.docType || (doc.rawProposal as any)?.subCategory || (doc.rawProposal as any)?.documentType || '');

      if (selectedSubCategory === 'KSB') {
        matchesSubCategory = val.includes('KSB') || val.startsWith('1.');
      } else if (selectedSubCategory === 'PKS') {
        matchesSubCategory = val.includes('PKS') || val.startsWith('2.');
      } else if (selectedSubCategory === 'SINERGI') {
        matchesSubCategory = val.includes('SINERGI') || val.includes('Sinergi') || val.startsWith('3.');
      }

      const matchesPriorityProgram = priorityProgramFilter === 'all' || 
        (doc.rawProposal as any)?.priorityProgramCategory === priorityProgramFilter ||
        (doc.rawProposal as any)?.priority_program_category === priorityProgramFilter;

      const matchesYear = selectedYear === 'all' || (() => {
        const raw: any = doc.rawProposal || doc;
        const targetYear = String(selectedYear).trim();
        const startDate = String(doc.tanggalMulai || doc.signedDate || raw.tanggalMulai || raw.signedDate || raw.tanggal_mulai || raw.signed_date || '');
        if (startDate.includes(targetYear)) return true;
        const submittedDate = String(raw.submittedDate || raw.submitted_date || raw.createdAt || raw.created_at || '');
        if (submittedDate.includes(targetYear)) return true;
        const nomor = String(doc.nomorNaskah || raw.nomorNaskah || raw.nomor_naskah || '');
        if (nomor.includes(targetYear)) return true;
        const idStr = String(doc.id || raw.id || raw.nomorRegistrasi || raw.nomor_registrasi || '');
        if (idStr.includes(targetYear)) return true;
        return false;
      })();

      const matchesExpiry = selectedExpiryStatus === 'all' || doc.expiryStatus === selectedExpiryStatus;
      const matchesSearch = doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            doc.partner.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            doc.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            (doc.nomorNaskah || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                            doc.opd.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            ((doc.rawProposal as any)?.priorityProgramSub || '').toLowerCase().includes(searchQuery.toLowerCase());

      return matchesCategory && matchesSubCategory && matchesPriorityProgram && matchesYear && matchesExpiry && matchesSearch;
    });
  }, [approvedInventory, selectedCategory, selectedSubCategory, priorityProgramFilter, selectedYear, selectedExpiryStatus, searchQuery]);

  const handleOpenDocPreview = (docKey: string, defaultLabel: string) => {
    if (!selectedProposal) return;
    const files = (selectedProposal.files as any) || {};
    const urls = (selectedProposal.file_urls as any) || (selectedProposal.file_paths as any) || {};

    const fileName =
      files[docKey] ||
      files[docKey.replace(/([A-Z])/g, '_$1').toLowerCase()] ||
      `${defaultLabel}.pdf`;

    const rawUrl =
      urls[docKey] ||
      urls[docKey.replace(/([A-Z])/g, '_$1').toLowerCase()] ||
      (docKey === 'suratPermohonan' && (urls['suratPermohonan'] || urls['surat_permohonan'])) ||
      (docKey === 'kakProposal' && (urls['kakProposal'] || urls['proposal'] || urls['kak_proposal'])) ||
      (docKey === 'draftNaskah' && (urls['draftNaskah'] || urls['draft_naskah'])) ||
      (docKey === 'profilInstansi' && (urls['profilInstansi'] || urls['profil_instansi'])) ||
      '';

    setPreviewDoc({
      fileName,
      fileUrl: rawUrl,
      proposalId: selectedProposal.id,
      applicant: selectedProposal.applicant_institution || selectedProposal.instansi_pengusul || selectedProposal.nama_mitra || 'Pemohon',
      uploaderRole: 'Pemohon / Mitra (Telah Diverifikasi Super Admin)',
      uploadDate: selectedProposal.created_at ? new Date(selectedProposal.created_at).toLocaleDateString('id-ID') : new Date().toLocaleDateString('id-ID'),
    });
  };

  const handleDownloadDoc = async (docKey: string, defaultLabel: string) => {
    if (!selectedProposal) return;
    const files = (selectedProposal.files as any) || {};
    const urls = (selectedProposal.file_urls as any) || (selectedProposal.file_paths as any) || {};

    const fileName =
      files[docKey] ||
      files[docKey.replace(/([A-Z])/g, '_$1').toLowerCase()] ||
      `${defaultLabel}.pdf`;

    const rawUrl =
      urls[docKey] ||
      urls[docKey.replace(/([A-Z])/g, '_$1').toLowerCase()] ||
      (docKey === 'suratPermohonan' && (urls['suratPermohonan'] || urls['surat_permohonan'])) ||
      (docKey === 'kakProposal' && (urls['kakProposal'] || urls['proposal'] || urls['kak_proposal'])) ||
      (docKey === 'draftNaskah' && (urls['draftNaskah'] || urls['draft_naskah'])) ||
      (docKey === 'profilInstansi' && (urls['profilInstansi'] || urls['profil_instansi'])) ||
      '';

    const res = await resolveFileToBlobUrl(selectedProposal.id, fileName, rawUrl);
    triggerFileDownload(res.blobUrl, fileName);
  };

  // Load Data
  const loadProposals = async () => {
    setIsLoadingData(true);
    try {
      const fetched = await fetchProposalsFromSupabase();
      if (fetched && fetched.length > 0) {
        setProposals(fetched as any);
      } else {
        const { data, error } = await supabase
          .from('simkerda_proposals')
          .select('*')
          .order('created_at', { ascending: false });

        if (!error && data) {
          setProposals(data as any);
        } else {
          setProposals(getSimkerdaProposals() as any);
        }
      }
    } catch (e) {
      console.error('Error load proposals:', e);
      setProposals(getSimkerdaProposals() as any);
    } finally {
      setIsLoadingData(false);
    }
  };

  useEffect(() => {
    document.title = 'Panel Pembahasan TKKSD | SIMKERDA Kota Bontang';

    async function checkAuth() {
      setIsLoadingAuth(true);
      const user = await getCurrentUserFromSupabase();
      setCurrentUser(user);

      if (!user || (!isSuperAdminRole(user.role) && !isTkksdRole(user.role))) {
        setIsAccessDenied(true);
        setIsLoadingAuth(false);
        return;
      }

      setIsAccessDenied(false);
      await loadProposals();
      setIsLoadingAuth(false);
    }

    checkAuth();
  }, []);

  // Open Modal Handler
  const handleOpenModal = (item: ProposalData) => {
    const p = normalizeDiscussion(item);
    setSelectedProposal(p);
    const wf = p.tkksdWorkflow;

    setBapperidaNotes(wf.bapperidaNotes || 'Substansi program selaras dengan dokumen RPJMD & Prioritas Pembangunan Kota Bontang '+reportingYear()+'.');
    setInspektoratNotes(wf.inspektoratNotes || 'Risiko pembiayaan dan hak kewajiban berada dalam batas wajar dan aman.');
    setHukumNotes(wf.hukumNotes || 'Ditinjau dari aspek Permendagri 22/2020, klausa draft naskah telah memenuhi ketentuan legalitas.');

    setDraftCategory(wf.adminDraftCategory || 'Draf Kesepakatan Bersama (KSB)');
    setInternalBaFile(wf.internalBaFile ? { name: wf.internalBaFile, url: wf.internalBaFileUrl || '' } : null);
    setInternalDraftFile(wf.adminDraftFile ? { name: wf.adminDraftFile, url: wf.adminDraftFileUrl || '' } : null);

    if (wf.partnerBaFile) setPartnerBaFile({ name: wf.partnerBaFile, url: wf.partnerBaFileUrl || '' });
    else setPartnerBaFile(null);

    if (wf.finalCleanDraft) setFinalDraftFile({ name: wf.finalCleanDraft, url: wf.finalCleanDraftUrl || '' });
    else setFinalDraftFile(null);

    setSignerName(wf.signerName || 'Pjs. Walikota Bontang');

    // Inisialisasi Jadwal Rapat Pembahasan Internal TKKSD
    const im = p.internal_meeting || {};
    const pm = p.partner_meeting || {};

    const intTgl = p.jadwal_internal_tanggal || wf.jadwal_internal_tanggal || (p as any).jadwalInternalTanggal || im.tanggal || im.date || '';
    const intJam = p.jadwal_internal_jam || wf.jadwal_internal_jam || (p as any).jadwalInternalJam || im.jam || '09:00 WITA';
    const intLok = p.jadwal_internal_lokasi || wf.jadwal_internal_lokasi || (p as any).jadwalInternalLokasi || im.lokasi || 'Ruang Rapat Bagian Pemerintahan Setda Kota Bontang';
    const intSurat = p.surat_undangan_internal_url || wf.surat_undangan_internal_url || (p as any).suratUndanganInternalUrl || im.surat_undangan_url || '';

    setJadwalInternalTanggal(intTgl);
    setJadwalInternalJam(intJam);
    setJadwalInternalLokasi(intLok);
    setSuratUndanganInternalFile(intSurat ? { name: 'Surat_Undangan_Rapat_Internal.pdf', url: intSurat } : null);
    setIsJadwalInternalSaved(Boolean(intTgl || wf.internalScheduleDone));

    // Inisialisasi Jadwal Rapat Pembahasan Bersama Mitra
    const mitTgl = p.jadwal_mitra_tanggal || wf.jadwal_mitra_tanggal || (p as any).jadwalMitraTanggal || pm.tanggal || pm.date || '';
    const mitJam = p.jadwal_mitra_jam || wf.jadwal_mitra_jam || (p as any).jadwalMitraJam || pm.jam || '10:00 WITA';
    const mitLok = p.jadwal_mitra_lokasi || wf.jadwal_mitra_lokasi || (p as any).jadwalMitraLokasi || pm.lokasi || 'Ruang Rapat Utama Pemkot Bontang / Hybrid';
    const mitSurat = p.surat_undangan_mitra_url || wf.surat_undangan_mitra_url || (p as any).suratUndanganMitraUrl || pm.surat_undangan_url || '';

    setJadwalMitraTanggal(mitTgl);
    setJadwalMitraJam(mitJam);
    setJadwalMitraLokasi(mitLok);
    setSuratUndanganMitraFile(mitSurat ? { name: 'Surat_Undangan_Pembahasan_Mitra.pdf', url: mitSurat } : null);

    setCurrentWizardStep(discussionProgress(p).step);
    setActiveSubTab(!wf.bapperidaDone ? 'BAPPERIDA' : !wf.inspektoratDone ? 'INSPEKTORAT' :
      !wf.hukumDone ? 'HUKUM' : 'SETDA');
  };

  // Helper Upload
  const uploadToStorage = async (file: File, prefix: string): Promise<{ name: string; url: string }> => {
    const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `tkksd_docs/${selectedProposal?.id || 'doc'}_${prefix}_${Date.now()}_${cleanName}`;

    const { error } = await supabase.storage.from('simkerda-documents').upload(path, file, { upsert: true });
    if (error) {
      throw new Error('Berkas gagal diunggah. Periksa format dan ukuran berkas.');
    }

    const { data: signedData } = await supabase.storage
      .from('simkerda-documents')
      .createSignedUrl(path, 900); // 15 menit
    return { name: file.name, url: signedData?.signedUrl || path };
  };

  // Update Supabase Direct with Robust Fallback & Store Sync
  const updateProposalWorkflow = async (workflowUpdates: any, newStatus?: string, extraFields?: Record<string, any>) => {
    if (!selectedProposal || isSaving) return false;
    setIsSaving(true);

    const merged = { ...(selectedProposal.tkksd_workflow || {}), ...workflowUpdates };
    // Membuka kembali tahap sebelumnya tidak boleh menurunkan status yang sudah dicapai.
    const previous = discussionProgress(selectedProposal);
    const keepStatus = previous.completed[3] ||
      (previous.completed[2] && newStatus === 'Dalam Pembahasan Internal TKKSD');
    const updatedStatus = (!keepStatus && newStatus) || selectedProposal.status;

    try {
      const payload: any = {
        tkksd_workflow: merged,
        ...(newStatus && !keepStatus ? { status: updatedStatus } : {}),
        updated_at: new Date().toISOString(),
        ...(extraFields || {}),
      };

      let { error, data } = await supabase
        .from('simkerda_proposals')
        .update(payload)
        .eq('id', selectedProposal.id).select('id').single();

      // Fallback jika database belum migrasi kolom baru
      if (error && error.message?.includes('column')) {
        const safePayload = { ...payload };
        delete safePayload.jadwal_internal_tanggal;
        delete safePayload.jadwal_internal_jam;
        delete safePayload.jadwal_internal_lokasi;
        delete safePayload.surat_undangan_internal_url;
        delete safePayload.jadwal_mitra_tanggal;
        delete safePayload.jadwal_mitra_jam;
        delete safePayload.jadwal_mitra_lokasi;
        delete safePayload.surat_undangan_mitra_url;

        const fallbackRes = await supabase
          .from('simkerda_proposals')
          .update(safePayload)
          .eq('id', selectedProposal.id).select('id').single();
        error = fallbackRes.error;
        data = fallbackRes.data;
      }

      if (error) throw error;
      if (data?.id !== selectedProposal.id) throw new Error('Progres belum tersimpan. Periksa akses dan muat ulang data.');

      // Update local component state
      setSelectedProposal(prev => prev?.id === selectedProposal.id ? { ...prev, tkksd_workflow: merged, tkksdWorkflow: merged, status: updatedStatus, ...(extraFields || {}) } : prev);
      setProposals(prev => prev.map(item => (item.id === selectedProposal.id ? { ...item, tkksd_workflow: merged, tkksdWorkflow: merged, status: updatedStatus, ...(extraFields || {}) } : item)));

      // Sinkronkan juga ke localStorage 'simkerda_proposals_db' agar halaman lain langsung mendeteksi update
      if (typeof window !== 'undefined') {
        try {
          const rawStore = localStorage.getItem('simkerda_proposals_db');
          if (rawStore) {
            const list = JSON.parse(rawStore);
            const newList = list.map((it: any) => (it.id === selectedProposal.id ? { ...it, tkksd_workflow: merged, tkksdWorkflow: merged, status: updatedStatus, ...(extraFields || {}) } : it));
            localStorage.setItem('simkerda_proposals_db', JSON.stringify(newList));
            window.dispatchEvent(new Event('simkerda_db_updated'));
            window.dispatchEvent(new Event('storage'));
          }
        } catch {}
      }
      return true;
    } catch (err: any) {
      console.error('Update workflow error:', err);
      alert('Gagal menyimpan ke database: ' + err.message);
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const openReview = async () => {
    if (!selectedProposal) return;
    if (!discussionProgress(selectedProposal).completed[0] &&
        !await updateProposalWorkflow({ documentsReviewed: true })) return;
    setCurrentWizardStep(2);
  };

  // --- HANDLERS STEP 1 ---
  const handleSaveBapperida = async () => {
    if (!bapperidaNotes.trim()) return alert('Isi catatan BAPPERIDA!');
    if (!await updateProposalWorkflow({
      bapperidaDone: true,
      bapperidaNotes,
      bapperidaDate: new Date().toLocaleDateString('id-ID'),
    })) return;
    setActiveSubTab('INSPEKTORAT');
    alert('✅ Telaah BAPPERIDA tersimpan! Akses Inspektorat telah dibuka.');
  };

  const handleSaveInspektorat = async () => {
    if (!inspektoratNotes.trim()) return alert('Isi catatan Inspektorat!');
    if (!await updateProposalWorkflow({
      inspektoratDone: true,
      inspektoratNotes,
      inspektoratDate: new Date().toLocaleDateString('id-ID'),
    })) return;
    setActiveSubTab('HUKUM');
    alert('✅ Telaah Inspektorat tersimpan! Akses Bagian Hukum telah dibuka.');
  };

  const handleSaveHukum = async () => {
    if (!hukumNotes.trim()) return alert('Isi catatan Bagian Hukum!');
    if (!await updateProposalWorkflow({
      hukumDone: true,
      hukumNotes,
      hukumDate: new Date().toLocaleDateString('id-ID'),
    })) return;
    setActiveSubTab('SETDA');
    alert('✅ Telaah Bagian Hukum tersimpan! Bagian Pemerintahan SETDA siap mengatur jadwal rapat internal.');
  };

  // Upload Surat Undangan Internal
  const handleUploadSuratInternalChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingSuratInternal(true);
    try {
      const res = await uploadToStorage(file, 'UNDANGAN_INTERNAL');
      setSuratUndanganInternalFile(res);
      alert('✅ Surat Undangan Rapat Internal TKKSD berhasil diunggah!');
    } catch (err: any) {
      alert('Gagal upload surat undangan internal: ' + err.message);
    } finally {
      setIsUploadingSuratInternal(false);
    }
  };

  // Upload Surat Undangan Mitra
  const handleUploadSuratMitraChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingSuratMitra(true);
    try {
      const res = await uploadToStorage(file, 'UNDANGAN_MITRA');
      setSuratUndanganMitraFile(res);
      alert('✅ Surat Undangan Pembahasan Bersama Mitra berhasil diunggah!');
    } catch (err: any) {
      alert('Gagal upload surat undangan mitra: ' + err.message);
    } finally {
      setIsUploadingSuratMitra(false);
    }
  };

  // Handler Simpan Jadwal Pembahasan Internal TKKSD (Step 2 - SubTab SETDA)
  const handleSaveJadwalInternal = async () => {
    if (!jadwalInternalTanggal) {
      return alert('Mohon tentukan Tanggal Rapat Internal TKKSD!');
    }
    if (!jadwalInternalJam.trim()) {
      return alert('Mohon isi Jam Rapat Internal TKKSD (WITA)!');
    }
    if (!jadwalInternalLokasi.trim()) {
      return alert('Mohon isi Lokasi / Tempat Rapat Internal TKKSD!');
    }

    const internalMeetingObj = {
      ...(selectedProposal?.internal_meeting || {}),
      date: jadwalInternalTanggal,
      tanggal: jadwalInternalTanggal,
      jam: jadwalInternalJam,
      lokasi: jadwalInternalLokasi,
      surat_undangan_url: suratUndanganInternalFile?.url || selectedProposal?.surat_undangan_internal_url || '',
      suratUndanganUrl: suratUndanganInternalFile?.url || selectedProposal?.surat_undangan_internal_url || '',
      notes: `Jadwal Rapat Internal TKKSD: ${jadwalInternalTanggal} pukul ${jadwalInternalJam} di ${jadwalInternalLokasi}.`,
    };

    if (!await updateProposalWorkflow(
      {
        internalScheduleDone: true,
        jadwal_internal_tanggal: jadwalInternalTanggal,
        jadwal_internal_jam: jadwalInternalJam,
        jadwal_internal_lokasi: jadwalInternalLokasi,
        surat_undangan_internal_url: suratUndanganInternalFile?.url || selectedProposal?.surat_undangan_internal_url || '',
      },
      'Dalam Pembahasan Internal TKKSD',
      {
        jadwal_internal_tanggal: jadwalInternalTanggal,
        jadwal_internal_jam: jadwalInternalJam,
        jadwal_internal_lokasi: jadwalInternalLokasi,
        surat_undangan_internal_url: suratUndanganInternalFile?.url || selectedProposal?.surat_undangan_internal_url || '',
        internal_meeting: internalMeetingObj,
      }
    )) return;

    setIsJadwalInternalSaved(true);
    setCurrentWizardStep(3);
  };

  const handleProceedToStep2 = async () => {
    if (!isJadwalInternalSaved || suratUndanganInternalFile?.url !== (selectedProposal?.surat_undangan_internal_url || selectedProposal?.tkksdWorkflow?.surat_undangan_internal_url || selectedProposal?.internal_meeting?.surat_undangan_url || undefined) ||
        jadwalInternalTanggal !== (selectedProposal?.jadwal_internal_tanggal || selectedProposal?.internal_meeting?.tanggal || selectedProposal?.tkksdWorkflow?.jadwal_internal_tanggal) ||
        jadwalInternalJam !== (selectedProposal?.jadwal_internal_jam || selectedProposal?.internal_meeting?.jam || selectedProposal?.tkksdWorkflow?.jadwal_internal_jam) ||
        jadwalInternalLokasi !== (selectedProposal?.jadwal_internal_lokasi || selectedProposal?.internal_meeting?.lokasi || selectedProposal?.tkksdWorkflow?.jadwal_internal_lokasi)) {
      return handleSaveJadwalInternal();
    }
    setCurrentWizardStep(3);
  };

  // --- HANDLERS STEP 2 / TAHAP 3 BERKAS INTERNAL & JADWAL MITRA ---
  const handleUploadBaChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingBa(true);
    try {
      const res = await uploadToStorage(file, 'BA_INTERNAL');
      setInternalBaFile(res);
      alert('✅ Berkas Berita Acara berhasil diunggah!');
    } catch (err: any) {
      alert('Gagal upload: ' + err.message);
    } finally {
      setIsUploadingBa(false);
    }
  };

  const handleUploadDraftChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingDraft(true);
    try {
      const res = await uploadToStorage(file, 'DRAFT_INTERNAL');
      setInternalDraftFile(res);
      alert('✅ Berkas Draf Naskah berhasil diunggah!');
    } catch (err: any) {
      alert('Gagal upload: ' + err.message);
    } finally {
      setIsUploadingDraft(false);
    }
  };

  const handleSaveStep2 = async () => {
    if (!internalBaFile && !internalDraftFile) {
      return alert('Mohon unggah minimal salah satu berkas (Berita Acara atau Draf Naskah) sebelum melanjutkan!');
    }

    if (!jadwalMitraTanggal) {
      return alert('Mohon pilih Tanggal Rapat Pembahasan bersama Mitra!');
    }
    if (!jadwalMitraJam.trim()) {
      return alert('Mohon tentukan Jam Rapat bersama Mitra (WITA)!');
    }
    if (!jadwalMitraLokasi.trim()) {
      return alert('Mohon tentukan Lokasi Rapat atau Link Virtual Meeting bersama Mitra!');
    }

    const internalMeetingData = {
      ...(selectedProposal?.internal_meeting || {}),
      date: jadwalInternalTanggal || selectedProposal?.jadwal_internal_tanggal || new Date().toLocaleDateString('id-ID'),
      tanggal: jadwalInternalTanggal || selectedProposal?.jadwal_internal_tanggal || new Date().toLocaleDateString('id-ID'),
      jam: jadwalInternalJam || selectedProposal?.jadwal_internal_jam || '09:00 WITA',
      lokasi: jadwalInternalLokasi || selectedProposal?.jadwal_internal_lokasi || 'Ruang Rapat Bagian Pemerintahan',
      surat_undangan_url: suratUndanganInternalFile?.url || selectedProposal?.surat_undangan_internal_url || '',
      draftFile: internalDraftFile?.name || '',
      draftFileUrl: internalDraftFile?.url || '',
      baFile: internalBaFile?.name || '',
      baFileUrl: internalBaFile?.url || '',
      notes: `Pembahasan internal TKKSD selesai. Draf ${draftCategory} & BA telah diunggah.`,
    };

    const partnerMeetingData = {
      ...(selectedProposal?.partner_meeting || {}),
      date: jadwalMitraTanggal,
      tanggal: jadwalMitraTanggal,
      jam: jadwalMitraJam,
      lokasi: jadwalMitraLokasi,
      surat_undangan_url: suratUndanganMitraFile?.url || selectedProposal?.surat_undangan_mitra_url || '',
      suratUndanganUrl: suratUndanganMitraFile?.url || selectedProposal?.surat_undangan_mitra_url || '',
      notes: `Jadwal Pembahasan Bersama Mitra: ${jadwalMitraTanggal} pukul ${jadwalMitraJam} di ${jadwalMitraLokasi}.`,
    };

    if (!await updateProposalWorkflow(
      {
        adminDraftDone: true,
        adminDraftCategory: draftCategory,
        adminDraftFile: internalDraftFile?.name || '',
        adminDraftFileUrl: internalDraftFile?.url || '',
        internalBaFile: internalBaFile?.name || '',
        internalBaFileUrl: internalBaFile?.url || '',
        jadwal_mitra_tanggal: jadwalMitraTanggal,
        jadwal_mitra_jam: jadwalMitraJam,
        jadwal_mitra_lokasi: jadwalMitraLokasi,
        surat_undangan_mitra_url: suratUndanganMitraFile?.url || selectedProposal?.surat_undangan_mitra_url || '',
        stage2Done: true,
      },
      'Dalam Pembahasan Bersama Mitra',
      {
        jadwal_mitra_tanggal: jadwalMitraTanggal,
        jadwal_mitra_jam: jadwalMitraJam,
        jadwal_mitra_lokasi: jadwalMitraLokasi,
        surat_undangan_mitra_url: suratUndanganMitraFile?.url || selectedProposal?.surat_undangan_mitra_url || '',
        internal_meeting: internalMeetingData,
        partner_meeting: partnerMeetingData,
      }
    )) return;

    setCurrentWizardStep(4);
    alert('✅ Jadwal & Berkas Hasil Internal berhasil disimpan! Status permohonan beralih ke Pembahasan Bersama Mitra (Tahap 4).');
  };

  // --- HANDLERS STEP 3 ---
  const handleUploadPartnerBaChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingPartnerBa(true);
    try {
      const res = await uploadToStorage(file, 'BA_MITRA');
      setPartnerBaFile(res);
      alert('✅ Berita Acara Bersama Mitra berhasil diunggah!');
    } catch (err: any) {
      alert('Gagal upload: ' + err.message);
    } finally {
      setIsUploadingPartnerBa(false);
    }
  };

  const handleUploadFinalDraftChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingFinalDraft(true);
    try {
      const res = await uploadToStorage(file, 'FINAL_DRAFT');
      setFinalDraftFile(res);
      alert('✅ Draf Final Bersih siap tanda tangan berhasil diunggah!');
    } catch (err: any) {
      alert('Gagal upload: ' + err.message);
    } finally {
      setIsUploadingFinalDraft(false);
    }
  };

  const handleFinalizeWorkflow = async () => {
    if (!partnerBaFile && !finalDraftFile) {
      return alert('Mohon unggah berkas kesepakatan bersama mitra sebelum finalisasi!');
    }

    const partnerMeetingData = {
      date: new Date().toLocaleDateString('id-ID'),
      baFile: partnerBaFile?.name || '',
      baFileUrl: partnerBaFile?.url || '',
      finalCleanDraft: finalDraftFile?.name || '',
      finalCleanDraftUrl: finalDraftFile?.url || '',
      notes: `Pembahasan bersama mitra selesai. Draf Final siap ditandatangani.`,
    };

    if (!await updateProposalWorkflow({
      partnerBaFile: partnerBaFile?.name || '',
      partnerBaFileUrl: partnerBaFile?.url || '',
      finalCleanDraft: finalDraftFile?.name || '',
      finalCleanDraftUrl: finalDraftFile?.url || '',
      signerName,
      stage2Done: true,
      stage3Done: true,
    }, 'Dalam Proses Penandatanganan Pimpinan & Registrasi', {
      partner_meeting: partnerMeetingData,
    })) return;

    alert('🎉 Pembahasan TKKSD Selesai! Berkas diteruskan ke tahap Penandatanganan Kepala Daerah & Registrasi Nomor.');
    setSelectedProposal(null);
  };

  // Handler HANYA 1 AKSI: "Lihat / Unduh Naskah" (langsung membuka URL PDF / Google Drive di tab baru)
  const handleViewOrDownloadNaskah = (doc: any) => {
    const raw: any = doc.rawProposal || doc;
    const latest = getLatestProposalFile(raw as any);
    const driveUrl = raw.driveUrl || raw.drive_url;
    const docUrl = raw.documentUrl || raw.document_url || raw.finalSignedPdfUrl || raw.final_signed_pdf_url || latest.fileUrl;
    const targetUrl = driveUrl || docUrl;

    if (targetUrl) {
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    if (latest.fileName || raw.finalSignedPdf || raw.final_signed_pdf) {
      const fileName = latest.fileName || raw.finalSignedPdf || raw.final_signed_pdf || `${doc.id}_Naskah_Resmi.pdf`;
      resolveFileToBlobUrl(doc.id, fileName, docUrl).then((res) => {
        if (res.blobUrl) {
          window.open(res.blobUrl, '_blank', 'noopener,noreferrer');
        } else {
          alert('Dokumen naskah belum diunggah/diatur.');
        }
      }).catch(() => {
        alert('Dokumen naskah belum diunggah/diatur.');
      });
      return;
    }

    alert('Dokumen naskah belum diunggah/diatur.');
  };

  // Guard Rendering (HANYA setelah seluruh hook selesai dideklarasikan)
  if (isLoadingAuth) {
    return (
      <div className="min-h-screen bg-[#071526] text-white flex flex-col items-center justify-center font-sans">
        <div className="flex items-center gap-3 bg-[#0A2540] px-6 py-4 rounded-2xl border border-[#D4AF37]/30 shadow-2xl">
          <div className="w-5 h-5 border-2 border-[#D4AF37] border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-bold text-slate-200">Memverifikasi Otorisasi TKKSD...</span>
        </div>
      </div>
    );
  }

  if (isAccessDenied) {
    return (
      <div className="min-h-screen bg-[#071526] text-white flex flex-col items-center justify-center font-sans p-4">
        <div className="max-w-md w-full bg-[#0A2540] p-8 rounded-3xl border border-red-500/30 text-center shadow-2xl space-y-4">
          <div className="w-16 h-16 bg-red-500/10 text-red-400 rounded-2xl flex items-center justify-center mx-auto text-2xl font-bold border border-red-500/20">
            🛡️
          </div>
          <h2 className="text-xl font-black text-white">Akses Ditolak (Access Denied)</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Halaman ini khusus untuk <strong>Tim Koordinasi Kerja Sama Daerah (TKKSD)</strong> dan <strong>Super Admin</strong>.
          </p>
          <Link className="inline-block px-6 py-3 rounded-xl bg-[#D4AF37] text-[#0A2540] font-black text-xs hover:bg-amber-400 transition-all shadow-lg" href="/portal">
            Kembali ke Portal Hub
          </Link>
        </div>
      </div>
    );
  }

  const wf = selectedProposal?.tkksd_workflow || {};
  const isBapperidaDone = Boolean(wf.bapperidaDone);
  const isInspektoratDone = Boolean(wf.inspektoratDone);
  const isHukumDone = Boolean(wf.hukumDone);

  return (
    <div className="min-h-screen bg-[#071526] text-white flex flex-col font-sans selection:bg-[#D4AF37] selection:text-[#0A2540] relative overflow-x-clip bg-pattern-grid">
      {/* Background Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[650px] bg-[#D4AF37]/10 rounded-full blur-[160px] pointer-events-none" />

      {/* Top Navbar Header */}
      <Navbar title="SIMKERDA • Panel Pembahasan TKKSD" subtitle="Tim Koordinasi Kerja Sama Daerah Kota Bontang" />

      {/* Main Container Layout (Flex: Sidebar + Content) */}
      <div className="flex flex-1 relative z-10 overflow-hidden min-h-[calc(100vh-64px)]">
        
        {/* ====================================================================== */}
        {/* SIDEBAR NAVIGASI TERPADU TKKSD (SRIKANDI / GOVSPHERE STYLE)           */}
        {/* ====================================================================== */}
        <aside
          className={`bg-[#0A2540]/95 border-r border-[#D4AF37]/30 backdrop-blur-xl flex flex-col justify-between transition-all duration-300 relative z-20 shrink-0 ${
            isSidebarCollapsed ? 'w-20' : 'w-72'
          }`}
        >
          {/* Header Sidebar Collapse Toggle */}
          <div className={`flex items-center ${isSidebarCollapsed ? 'justify-center py-2' : 'justify-end px-3 py-2'} border-b border-slate-800/60`}>
            <button 
              type="button"
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition cursor-pointer"
              title={isSidebarCollapsed ? "Perluas Sidebar" : "Collapse Sidebar"}
            >
              <ChevronLeft className={`w-4 h-4 transition-transform ${isSidebarCollapsed ? 'rotate-180' : ''}`} />
            </button>
          </div>

          {/* Menu Navigasi Sidebar */}
          <div className="flex-1 overflow-y-auto custom-scrollbar px-3 pt-3 pb-4 space-y-4">
            <nav className="space-y-4 text-xs font-semibold">
              
              {/* CATEGORY 1: BERANDA */}
              <div className="space-y-1.5">
                {!isSidebarCollapsed && (
                  <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase px-3 mb-1 block">
                    BERANDA
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setActiveView('beranda')}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all cursor-pointer ${
                    activeView === 'beranda'
                      ? 'bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] text-[#0A2540] font-extrabold shadow-lg shadow-[#D4AF37]/20 border border-amber-300'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                  title="Beranda Utama (Statistik Eksekutif & EWS)"
                >
                  <LayoutDashboard className="w-4 h-4 shrink-0" />
                  {!isSidebarCollapsed && <span>Beranda Utama</span>}
                </button>
              </div>

              {/* CATEGORY 2: PENGELOLAAN KERJA SAMA */}
              <div className="space-y-1.5">
                {!isSidebarCollapsed && (
                  <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase px-3 mt-4 mb-2 block">
                    PENGELOLAAN KERJA SAMA
                  </span>
                )}

                {/* 1. Menu Pembahasan Kerja Sama */}
                <button
                  type="button"
                  onClick={() => setActiveView('pembahasan')}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all cursor-pointer ${
                    activeView === 'pembahasan'
                      ? 'bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] text-[#0A2540] font-extrabold shadow-lg shadow-[#D4AF37]/20 border border-amber-300'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                  title="Antrean Pembahasan Kerja Sama TKKSD"
                >
                  <div className="flex items-center gap-3 overflow-hidden">
                    <FileSearch className="w-4 h-4 shrink-0" />
                    {!isSidebarCollapsed && <span className="truncate">Pembahasan Kerja Sama</span>}
                  </div>
                  {activeProposals.length > 0 && (
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                      activeView === 'pembahasan' ? 'bg-[#0A2540] text-amber-300' : 'bg-amber-500 text-[#0A2540]'
                    }`}>
                      {activeProposals.length}
                    </span>
                  )}
                </button>

                {/* 2. Menu Monitoring Kerja Sama */}
                <button
                  type="button"
                  onClick={() => setActiveView('monitoring')}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all cursor-pointer ${
                    activeView === 'monitoring'
                      ? 'bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] text-[#0A2540] font-extrabold shadow-lg shadow-[#D4AF37]/20 border border-amber-300'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                  title="Monitoring Kerja Sama (Inventaris Naskah)"
                >
                  <div className="flex items-center gap-3 overflow-hidden">
                    <FolderKanban className="w-4 h-4 shrink-0" />
                    {!isSidebarCollapsed && <span className="truncate">Monitoring Kerja Sama</span>}
                  </div>
                  {approvedInventory.length > 0 && (
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                      activeView === 'monitoring' ? 'bg-[#0A2540] text-amber-300' : 'bg-slate-800 text-slate-300'
                    }`}>
                      {approvedInventory.length}
                    </span>
                  )}
                </button>
              </div>

            </nav>
          </div>
        </aside>

        {/* ====================================================================== */}
        {/* WORKSPACE CONTENT AREA                                                 */}
        {/* ====================================================================== */}
        <main className="flex-1 overflow-y-auto custom-scrollbar p-6 sm:p-8 relative z-10 space-y-8">
          
          {/* ==================================================================== */}
          {/* 1. SUB-VIEW: BERANDA UTAMA (ANALYTICS SUITE & EWS INTERVAL CARDS)   */}
          {/* ==================================================================== */}
          {activeView === 'beranda' && (
            <TkksdDashboardView
              proposals={proposals as any}
              expiryStatCards={expiryStatCards}
              onOpenReviewModal={(item) => handleOpenModal(item as any)}
              onFilterStatus={(_statusKey) => setActiveView('monitoring')}
              onSelectExpiryCard={(expiryKey) => {
                setSelectedExpiryStatus(expiryKey);
                setActiveView('monitoring');
              }}
              onReloadData={loadProposals}
            />
          )}

          {/* ==================================================================== */}
          {/* 2. SUB-VIEW: PEMBAHASAN KERJA SAMA (ANTEAN TIKET TKKSD EKSISTING)    */}
          {/* ==================================================================== */}
          {activeView === 'pembahasan' && (
            <TkksdQueueView
              activeProposals={activeProposals}
              isLoadingData={isLoadingData}
              onOpenModal={(item) => handleOpenModal(item)}
              onReloadData={loadProposals}
            />
          )}

          {/* ==================================================================== */}
          {/* 3. SUB-VIEW: MONITORING KERJA SAMA (INVENTARIS NASKAH TKKSD)         */}
          {/* ==================================================================== */}
          {activeView === 'monitoring' && (
            <TkksdMonitoringView
              filteredInventory={filteredInventory}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              priorityProgramFilter={priorityProgramFilter}
              setPriorityProgramFilter={setPriorityProgramFilter}
              selectedCategory={selectedCategory}
              setSelectedCategory={setSelectedCategory}
              selectedSubCategory={selectedSubCategory}
              setSelectedSubCategory={setSelectedSubCategory}
              selectedYear={selectedYear}
              setSelectedYear={setSelectedYear}
              selectedExpiryStatus={selectedExpiryStatus}
              setSelectedExpiryStatus={setSelectedExpiryStatus}
              availableYears={availableYears}
              onViewOrDownloadNaskah={handleViewOrDownloadNaskah}
              onResetFilters={() => {
                setSelectedCategory('all');
                setSelectedSubCategory('all');
                setSelectedYear('all');
                setSelectedExpiryStatus('all');
                setPriorityProgramFilter('all');
                setSearchQuery('');
              }}
            />
          )}

        </main>
      </div>

      {/* MODAL PEMBAHASAN TERPADU BERBASIS WIZARD STEPPER */}
      {selectedProposal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 md:p-6 overflow-hidden animate-fadeIn">
          <div className="bg-[#0A2540] max-w-4xl w-full rounded-3xl border border-[#D4AF37]/30 shadow-2xl overflow-hidden flex flex-col my-auto max-h-[92vh]">
            
            {/* 1. Modal Header */}
            <div className="p-4 sm:p-5 bg-[#071526] border-b border-white/10 flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm sm:text-base font-black text-white">Panel Pembahasan Kerja Sama TKKSD</span>
                  <span className="px-2.5 py-0.5 rounded-lg bg-[#D4AF37] text-[#0A2540] font-black text-xs font-mono shadow-sm">
                    {selectedProposal.nomor_registrasi || selectedProposal.id}
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5 truncate max-w-xl">
                  Pemohon: <strong className="text-slate-200">{selectedProposal.applicant_institution || selectedProposal.instansi_pengusul || selectedProposal.nama_mitra}</strong> • OPD: <span className="text-amber-300 font-bold">{selectedProposal.opd_pengampu || (selectedProposal as any).opdPengampu || (selectedProposal as any).opd || 'Bagian Pemerintahan SETDA'}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProposal(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 flex items-center justify-center text-sm font-bold transition-all cursor-pointer shrink-0"
                title="Tutup Modal"
              >
                ✕
              </button>
            </div>

            {/* 2. Visual Wizard Stepper Bar */}
            <div className="bg-[#071526] px-3 sm:px-6 py-2.5 border-b border-white/10">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(['Berkas Usulan', 'Telaah 3 Unsur', 'Rapat Internal', 'Finalisasi Mitra'] as const).map((title, index) => {
                  const step = (index + 1) as 1 | 2 | 3 | 4;
                  const progress = discussionProgress(selectedProposal);
                  const done = progress.completed[index];
                  const active = currentWizardStep === step;
                  return (
                    <button key={step} type="button" disabled={isSaving}
                      aria-current={active ? 'step' : undefined}
                      onClick={() => {
                        if (step === 2) return openReview();
                        if (step > progress.step) return alert(step === 3
                          ? 'Selesaikan telaah dan simpan jadwal internal terlebih dahulu.'
                          : 'Simpan hasil rapat internal dan jadwal mitra terlebih dahulu.');
                        setCurrentWizardStep(step);
                      }}
                      className={`flex items-center gap-2 p-2 sm:p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        active ? 'bg-[#D4AF37]/20 border-[#D4AF37] text-white shadow-md'
                        : done ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                        : 'bg-white/5 border-white/10 text-slate-400 hover:text-slate-200 hover:bg-white/10'
                      }`}>
                      <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${
                        done ? 'bg-emerald-500 text-white' : active ? 'bg-[#D4AF37] text-[#0A2540]' : 'bg-white/10 text-slate-300'
                      }`}>{done ? <><span aria-hidden="true">✓</span><span className="sr-only">Selesai</span></> : step}</span>
                      <span className="min-w-0">
                        <span className="text-[9px] uppercase tracking-wider block font-bold text-slate-400 leading-none">Tahap {step}</span>
                        <span className="text-xs font-extrabold truncate block mt-0.5">{title}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Modal Content Body (Wizard Step-by-Step) */}
            <div key={currentWizardStep} className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5">
              
              {/* === LANGKAH 1: REFERENSI DOKUMEN USULAN MITRA === */}
              {currentWizardStep === 1 && (
                <div className="space-y-5 animate-fadeIn">
                  {/* Summary Card Usulan */}
                  <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-4 shadow-lg">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-white/10 pb-3.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-[#D4AF37] font-black text-xs bg-[#0A2540] px-3 py-1 rounded-xl border border-[#D4AF37]/40">
                          {selectedProposal.nomor_registrasi || selectedProposal.id}
                        </span>
                        <span className="px-2.5 py-1 bg-[#D4AF37]/15 text-[#D4AF37] text-xs font-extrabold rounded-xl border border-[#D4AF37]/30">
                          {selectedProposal.category || 'KSDPK'} &bull; {selectedProposal.doc_type || 'MoU / KSB'}
                        </span>
                        <span className="px-2.5 py-1 bg-emerald-500/15 text-emerald-400 text-xs font-bold rounded-xl border border-emerald-500/30 flex items-center gap-1">
                          ✓ Lolos Verifikasi Administrasi
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400 font-mono">
                        {selectedProposal.created_at ? new Date(selectedProposal.created_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }) : '-'}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Judul Usulan Kerja Sama:</span>
                      <h3 className="text-sm sm:text-base font-black text-white leading-snug">
                        {selectedProposal.judul_kerja_sama || selectedProposal.judul || 'Kerja Sama Daerah'}
                      </h3>
                      {selectedProposal.description && (
                        <p className="text-xs text-slate-300 leading-relaxed bg-[#0A2540]/60 p-3 rounded-xl border border-white/5 mt-2">
                          {selectedProposal.description}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1 text-xs">
                      <div className="bg-[#0A2540] p-2.5 rounded-xl border border-white/5">
                        <span className="text-[10px] text-slate-400 uppercase font-bold block mb-0.5">Instansi Pengusul:</span>
                        <span className="text-white font-bold block truncate">{selectedProposal.applicant_institution || selectedProposal.instansi_pengusul || selectedProposal.nama_mitra || '-'}</span>
                      </div>
                      <div className="bg-[#0A2540] p-2.5 rounded-xl border border-white/5">
                        <span className="text-[10px] text-slate-400 uppercase font-bold block mb-0.5">Contact Person (PIC):</span>
                        <span className="text-white font-bold block truncate">{selectedProposal.contact_person || '-'}</span>
                      </div>
                      <div className="bg-[#0A2540] p-2.5 rounded-xl border border-white/5">
                        <span className="text-[10px] text-slate-400 uppercase font-bold block mb-0.5">Kontak / Email:</span>
                        <span className="text-slate-300 font-medium block truncate">{selectedProposal.phone || '-'} &bull; {selectedProposal.email || '-'}</span>
                      </div>
                      <div className="bg-[#0A2540] p-2.5 rounded-xl border border-white/5">
                        <span className="text-[10px] text-slate-400 uppercase font-bold block mb-0.5">OPD Pengampu:</span>
                        <span className="text-amber-300 font-bold block truncate">{selectedProposal.opd_pengampu || (selectedProposal as any).opdPengampu || (selectedProposal as any).opd || 'Bagian Pemerintahan SETDA'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Catatan Verifikasi Super Admin jika ada */}
                  {(selectedProposal.admin_notes || selectedProposal.adminNotes) && (
                    <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-xs space-y-1">
                      <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block">
                        💬 Catatan Verifikasi Super Admin (Bagian Pemerintahan SETDA):
                      </span>
                      <p className="text-slate-200 italic font-medium leading-relaxed">
                        &quot;{selectedProposal.admin_notes || selectedProposal.adminNotes}&quot;
                      </p>
                    </div>
                  )}

                  {/* Grid 3 Dokumen Terverifikasi Pengajuan Tamu */}
                  <div className="space-y-3">
                    <div>
                      <h4 className="text-xs sm:text-sm font-extrabold text-white">
                        Dokumen Usulan Kerja Sama Tamu / Mitra (Terverifikasi)
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Gunakan berkas di bawah sebagai referensi utama penelaahan 3 unsur TKKSD.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {/* 1. Surat Permohonan Resmi */}
                      <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 space-y-3 flex flex-col justify-between hover:border-[#D4AF37]/50 transition-all shadow-md">
                        <div>
                          <div className="flex items-center justify-between gap-1 mb-1">
                            <span className="text-[10px] font-mono font-bold text-[#D4AF37] uppercase">
                              1. Surat Permohonan Resmi
                            </span>
                            <span className="text-[9px] px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 font-bold">
                              Valid
                            </span>
                          </div>
                          <span className="text-xs font-bold text-white block truncate mt-0.5" title={(selectedProposal.files as any)?.suratPermohonan || 'Surat_Permohonan.pdf'}>
                            {(selectedProposal.files as any)?.suratPermohonan || 'Surat_Permohonan.pdf'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 pt-2 border-t border-white/5">
                          <button
                            type="button"
                            onClick={() => handleOpenDocPreview('suratPermohonan', 'Surat_Permohonan')}
                            className="flex-1 py-1.5 px-2 bg-[#D4AF37]/20 hover:bg-[#D4AF37] text-[#D4AF37] hover:text-[#0A2540] rounded-xl text-[11px] font-black transition-all flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <span>👁️ Pratinjau</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownloadDoc('suratPermohonan', 'Surat_Permohonan')}
                            className="py-1.5 px-2.5 bg-white/10 hover:bg-white/20 text-slate-300 rounded-xl text-[11px] font-bold transition-all cursor-pointer"
                            title="Unduh Surat Permohonan"
                          >
                            <span>📥</span>
                          </button>
                        </div>
                      </div>

                      {/* 2. KAK / Proposal Teknis */}
                      <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 space-y-3 flex flex-col justify-between hover:border-[#D4AF37]/50 transition-all shadow-md">
                        <div>
                          <div className="flex items-center justify-between gap-1 mb-1">
                            <span className="text-[10px] font-mono font-bold text-[#D4AF37] uppercase">
                              2. KAK / Proposal Teknis
                            </span>
                            <span className="text-[9px] px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 font-bold">
                              Valid
                            </span>
                          </div>
                          <span className="text-xs font-bold text-white block truncate mt-0.5" title={(selectedProposal.files as any)?.kakProposal || 'Proposal_KAK.pdf'}>
                            {(selectedProposal.files as any)?.kakProposal || 'Proposal_KAK.pdf'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 pt-2 border-t border-white/5">
                          <button
                            type="button"
                            onClick={() => handleOpenDocPreview('kakProposal', 'Proposal_KAK')}
                            className="flex-1 py-1.5 px-2 bg-[#D4AF37]/20 hover:bg-[#D4AF37] text-[#D4AF37] hover:text-[#0A2540] rounded-xl text-[11px] font-black transition-all flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <span>👁️ Pratinjau</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownloadDoc('kakProposal', 'Proposal_KAK')}
                            className="py-1.5 px-2.5 bg-white/10 hover:bg-white/20 text-slate-300 rounded-xl text-[11px] font-bold transition-all cursor-pointer"
                            title="Unduh KAK / Proposal"
                          >
                            <span>📥</span>
                          </button>
                        </div>
                      </div>

                      {/* 3. Draf Naskah Awal (KSB / PKS) */}
                      <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 space-y-3 flex flex-col justify-between hover:border-[#D4AF37]/50 transition-all shadow-md">
                        <div>
                          <div className="flex items-center justify-between gap-1 mb-1">
                            <span className="text-[10px] font-mono font-bold text-[#D4AF37] uppercase">
                              3. Draf Naskah Awal
                            </span>
                            <span className="text-[9px] px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 font-bold">
                              Valid
                            </span>
                          </div>
                          <span className="text-xs font-bold text-white block truncate mt-0.5" title={(selectedProposal.files as any)?.draftNaskah || 'Draf_Naskah_Awal.pdf'}>
                            {(selectedProposal.files as any)?.draftNaskah || 'Draf_Naskah_Awal.pdf'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 pt-2 border-t border-white/5">
                          <button
                            type="button"
                            onClick={() => handleOpenDocPreview('draftNaskah', 'Draf_Naskah_Awal')}
                            className="flex-1 py-1.5 px-2 bg-[#D4AF37]/20 hover:bg-[#D4AF37] text-[#D4AF37] hover:text-[#0A2540] rounded-xl text-[11px] font-black transition-all flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <span>👁️ Pratinjau</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownloadDoc('draftNaskah', 'Draf_Naskah_Awal')}
                            className="py-1.5 px-2.5 bg-white/10 hover:bg-white/20 text-slate-300 rounded-xl text-[11px] font-bold transition-all cursor-pointer"
                            title="Unduh Draf Naskah Awal"
                          >
                            <span>📥</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Banner Lanjut ke Tahap 2 */}
                  <div className="p-4 bg-gradient-to-r from-blue-900/40 via-[#0A2540] to-blue-900/40 border border-blue-500/30 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <span className="text-xs font-extrabold text-white">Selesai Memeriksa Berkas Usulan?</span>
                      <p className="text-[11px] text-slate-400">Lanjutkan ke Tahap 2 untuk mengisi form telaah dari BAPPERIDA, INSPEKTORAT, dan BAGIAN HUKUM.</p>
                    </div>
                    <button
                      type="button"
                      onClick={openReview} disabled={isSaving}
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-amber-300 to-amber-400 text-[#0A2540] font-black text-xs shadow-lg hover:scale-105 transition-all flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <span>Lanjut ke Telaah 3 Unsur →</span>
                    </button>
                  </div>
                </div>
              )}

              {/* === LANGKAH 2: TELAAH 3 UNSUR TKKSD === */}
              {currentWizardStep === 2 && (
                <div className="space-y-5 animate-fadeIn">
                  <div className="border-b border-white/10 pb-3">
                    <h3 className="text-sm font-black text-white flex items-center gap-2">
                      🛡️ Tahap 2: Telaah Substantif 3 Unsur TKKSD
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Silakan isi catatan telaah berjenjang dari BAPPERIDA, INSPEKTORAT, dan BAGIAN HUKUM.
                    </p>
                  </div>

                  {/* Sub-tabs Navigation */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-[#071526] p-2 rounded-2xl border border-white/10">
                    <button
                      type="button"
                      onClick={() => setActiveSubTab('BAPPERIDA')}
                      className={`p-2.5 rounded-xl text-center text-xs font-black transition-all cursor-pointer ${activeSubTab === 'BAPPERIDA' ? 'bg-[#D4AF37] text-[#0A2540] shadow-md' : 'text-slate-400 bg-white/5 hover:text-white'}`}
                    >
                      1. BAPPERIDA {isBapperidaDone ? '✅' : ''}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (isBapperidaDone) setActiveSubTab('INSPEKTORAT');
                        else alert('Selesaikan telaah BAPPERIDA terlebih dahulu!');
                      }}
                      className={`p-2.5 rounded-xl text-center text-xs font-black transition-all cursor-pointer ${activeSubTab === 'INSPEKTORAT' ? 'bg-[#D4AF37] text-[#0A2540] shadow-md' : 'text-slate-400 bg-white/5 hover:text-white'} ${!isBapperidaDone ? 'opacity-40 cursor-not-allowed' : ''}`}
                    >
                      2. INSPEKTORAT {isInspektoratDone ? '✅' : ''}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (isInspektoratDone) setActiveSubTab('HUKUM');
                        else alert('Selesaikan telaah Inspektorat terlebih dahulu!');
                      }}
                      className={`p-2.5 rounded-xl text-center text-xs font-black transition-all cursor-pointer ${activeSubTab === 'HUKUM' ? 'bg-[#D4AF37] text-[#0A2540] shadow-md' : 'text-slate-400 bg-white/5 hover:text-white'} ${!isInspektoratDone ? 'opacity-40 cursor-not-allowed' : ''}`}
                    >
                      3. BAGIAN HUKUM {isHukumDone ? '✅' : ''}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (isHukumDone) setActiveSubTab('SETDA');
                        else alert('Selesaikan telaah Bagian Hukum terlebih dahulu!');
                      }}
                      className={`p-2.5 rounded-xl text-center text-xs font-black transition-all cursor-pointer ${activeSubTab === 'SETDA' ? 'bg-[#D4AF37] text-[#0A2540] shadow-md' : 'text-slate-400 bg-white/5 hover:text-white'} ${!isHukumDone ? 'opacity-40 cursor-not-allowed' : ''}`}
                    >
                      4. ADMIN SETDA
                    </button>
                  </div>

                  {/* FORM BAPPERIDA */}
                  {activeSubTab === 'BAPPERIDA' && (
                    <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-black text-white">1. Telaah BAPPERIDA (Aspek Perencanaan & RPJMD)</h3>
                        {isBapperidaDone && <span className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">✅ Sudah Ditelaah</span>}
                      </div>
                      <textarea
                        rows={4}
                        value={bapperidaNotes}
                        onChange={(e) => setBapperidaNotes(e.target.value)}
                        placeholder="Tuliskan catatan telaah perencanaan..."
                        className="w-full bg-[#0A2540] border border-white/10 rounded-xl p-3.5 text-xs text-slate-200 focus:outline-none focus:border-[#D4AF37]"
                      />
                      <button
                        type="button"
                        onClick={handleSaveBapperida}
                        disabled={isSaving}
                        className="w-full py-3 rounded-xl bg-[#D4AF37] text-[#0A2540] font-black text-xs hover:bg-amber-400 transition-all shadow-lg disabled:opacity-50 cursor-pointer"
                      >
                        {isSaving ? 'Menyimpan...' : 'Simpan Telaah BAPPERIDA & Lanjut ke Inspektorat →'}
                      </button>
                    </div>
                  )}

                  {/* FORM INSPEKTORAT */}
                  {activeSubTab === 'INSPEKTORAT' && (
                    <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-black text-white">2. Telaah INSPEKTORAT (Aspek Risiko & Keuangan)</h3>
                        {isInspektoratDone && <span className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">✅ Sudah Ditelaah</span>}
                      </div>
                      <textarea
                        rows={4}
                        value={inspektoratNotes}
                        onChange={(e) => setInspektoratNotes(e.target.value)}
                        placeholder="Tuliskan catatan telaah risiko & kepatuhan..."
                        className="w-full bg-[#0A2540] border border-white/10 rounded-xl p-3.5 text-xs text-slate-200 focus:outline-none focus:border-[#D4AF37]"
                      />
                      <button
                        type="button"
                        onClick={handleSaveInspektorat}
                        disabled={isSaving}
                        className="w-full py-3 rounded-xl bg-[#D4AF37] text-[#0A2540] font-black text-xs hover:bg-amber-400 transition-all shadow-lg disabled:opacity-50 cursor-pointer"
                      >
                        {isSaving ? 'Menyimpan...' : 'Simpan Telaah INSPEKTORAT & Lanjut ke Bagian Hukum →'}
                      </button>
                    </div>
                  )}

                  {/* FORM HUKUM */}
                  {activeSubTab === 'HUKUM' && (
                    <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-black text-white">3. Telaah BAGIAN HUKUM (Aspek Legalitas & Regulasi)</h3>
                        {isHukumDone && <span className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">✅ Sudah Ditelaah</span>}
                      </div>
                      <textarea
                        rows={4}
                        value={hukumNotes}
                        onChange={(e) => setHukumNotes(e.target.value)}
                        placeholder="Tuliskan catatan telaah legalitas..."
                        className="w-full bg-[#0A2540] border border-white/10 rounded-xl p-3.5 text-xs text-slate-200 focus:outline-none focus:border-[#D4AF37]"
                      />
                      <button
                        type="button"
                        onClick={handleSaveHukum}
                        disabled={isSaving}
                        className="w-full py-3 rounded-xl bg-[#D4AF37] text-[#0A2540] font-black text-xs hover:bg-amber-400 transition-all shadow-lg disabled:opacity-50 cursor-pointer"
                      >
                        {isSaving ? 'Menyimpan...' : 'Simpan Telaah BAGIAN HUKUM & Buka Rekap SETDA →'}
                      </button>
                    </div>
                  )}

                  {/* SETDA CONCLUSION & FORM JADWAL INTERNAL */}
                  {activeSubTab === 'SETDA' && (
                    <div className="space-y-4">
                      {/* Rekap Rekomendasi 3 Unsur */}
                      <div className="bg-[#071526] p-5 rounded-2xl border border-emerald-500/30 space-y-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-emerald-500/10 text-emerald-400 rounded-xl flex items-center justify-center text-lg font-bold border border-emerald-500/20 shrink-0">
                            ✓
                          </div>
                          <div>
                            <h3 className="text-sm font-black text-white">3 Unsur TKKSD Telah Memberikan Rekomendasi Lengkap</h3>
                            <p className="text-xs text-slate-400 mt-0.5">
                              Hasil telaah substansi BAPPERIDA, INSPEKTORAT, dan BAGIAN HUKUM telah terhimpun secara utuh.
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* 1. Form Pengaturan Jadwal Pembahasan Internal TKKSD */}
                      <div className="bg-[#071526] p-5 sm:p-6 rounded-2xl border border-[#D4AF37]/30 space-y-4 shadow-lg">
                        <div className="border-b border-white/10 pb-3 flex items-center justify-between gap-2 flex-wrap">
                          <div>
                            <h4 className="text-sm font-black text-white flex items-center gap-2">
                              📅 Form Pengaturan Jadwal Pembahasan Internal TKKSD
                            </h4>
                            <p className="text-xs text-slate-400 mt-0.5">
                              Tetapkan agenda rapat internal TKKSD sebelum mengunggah Berita Acara & Draf Naskah hasil pembahasan.
                            </p>
                          </div>
                          {isJadwalInternalSaved && (
                            <span className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20 flex items-center gap-1">
                              <span>✓</span> Jadwal Tersimpan
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          {/* Tanggal Rapat */}
                          <div>
                            <label className="text-xs font-bold text-slate-300 mb-1.5 block">
                              Tanggal Rapat <span className="text-rose-400">*</span>
                            </label>
                            <input
                              type="date"
                              value={jadwalInternalTanggal}
                              onChange={(e) => setJadwalInternalTanggal(e.target.value)}
                              className="w-full bg-[#0A2540] border border-white/10 rounded-xl p-3 text-xs text-slate-200 focus:outline-none focus:border-[#D4AF37]"
                            />
                          </div>

                          {/* Jam Rapat */}
                          <div>
                            <label className="text-xs font-bold text-slate-300 mb-1.5 block">
                              Jam Rapat (WITA) <span className="text-rose-400">*</span>
                            </label>
                            <input
                              type="text"
                              value={jadwalInternalJam}
                              onChange={(e) => setJadwalInternalJam(e.target.value)}
                              placeholder="Contoh: 09:00 WITA"
                              className="w-full bg-[#0A2540] border border-white/10 rounded-xl p-3 text-xs text-slate-200 focus:outline-none focus:border-[#D4AF37]"
                            />
                          </div>

                          {/* Lokasi / Tempat Rapat */}
                          <div>
                            <label className="text-xs font-bold text-slate-300 mb-1.5 block">
                              Lokasi / Tempat Rapat <span className="text-rose-400">*</span>
                            </label>
                            <input
                              type="text"
                              value={jadwalInternalLokasi}
                              onChange={(e) => setJadwalInternalLokasi(e.target.value)}
                              placeholder="Contoh: Ruang Rapat Bagian Pemerintahan Setda"
                              className="w-full bg-[#0A2540] border border-white/10 rounded-xl p-3 text-xs text-slate-200 focus:outline-none focus:border-[#D4AF37]"
                            />
                          </div>
                        </div>

                        {/* Upload PDF Surat Undangan Rapat Internal (Opsional) */}
                        <div>
                          <label className="text-xs font-bold text-slate-300 mb-1.5 block">
                            Surat Undangan Rapat Internal TKKSD (Opsional PDF):
                          </label>
                          <div className="flex items-center gap-3 bg-[#0A2540] p-3 rounded-xl border border-white/10">
                            <input
                              ref={suratInternalInputRef}
                              type="file"
                              accept=".pdf,.doc,.docx"
                              onChange={handleUploadSuratInternalChange}
                              className="hidden"
                            />
                            <button
                              type="button"
                              onClick={() => suratInternalInputRef.current?.click()}
                              disabled={isUploadingSuratInternal}
                              className="px-4 py-2 rounded-lg text-xs font-extrabold bg-[#D4AF37] text-[#0A2540] hover:bg-amber-400 shadow-md cursor-pointer transition-all disabled:opacity-50 shrink-0"
                            >
                              {isUploadingSuratInternal ? 'Mengunggah...' : 'Pilih File PDF'}
                            </button>
                            <span className="text-xs text-slate-300 font-medium truncate max-w-md">
                              {suratUndanganInternalFile?.name ? (
                                <span className="text-emerald-400 font-bold">📄 {suratUndanganInternalFile.name}</span>
                              ) : (
                                <span className="text-slate-400 italic">Belum ada surat undangan diunggah</span>
                              )}
                            </span>
                          </div>
                        </div>

                        {/* Tombol Simpan Jadwal */}
                        <div className="pt-2">
                          <button
                            type="button"
                            onClick={handleSaveJadwalInternal}
                            disabled={isSaving}
                            className="w-full py-3 rounded-xl bg-gradient-to-r from-[#D4AF37] via-amber-300 to-[#D4AF37] text-[#0A2540] font-black text-xs hover:brightness-110 transition-all shadow-lg cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                          >
                            <span>💾 Simpan Jadwal Rapat Internal</span>
                          </button>
                        </div>
                      </div>

                      {/* 2. Bagian Lanjut ke Tahap 3 (Upload Berkas Pembahasan Internal) */}
                      <div ref={uploadInternalSectionRef} className="pt-2">
                        {isJadwalInternalSaved ? (
                          <div className="bg-gradient-to-r from-emerald-950/40 via-[#071526] to-emerald-950/40 p-5 rounded-2xl border border-emerald-500/40 space-y-3 animate-fadeIn">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div>
                                <h4 className="text-sm font-black text-white flex items-center gap-2">
                                  <span>🚀</span> Lanjut ke Tahap 3: Upload Berkas Pembahasan Internal
                                </h4>
                                <p className="text-xs text-slate-300 mt-1">
                                  Jadwal rapat internal telah ditetapkan. Lanjutkan ke lembar kerja Tahap 3 untuk mengunggah Berita Acara (BA) & Draf Naskah hasil pembahasan.
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={handleProceedToStep2}
                                disabled={isSaving}
                                className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-black text-xs transition-all shadow-xl cursor-pointer shrink-0"
                              >
                                Lanjut ke Tahap 3: Upload Berkas Pembahasan Internal →
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="bg-white/5 p-4 rounded-2xl border border-dashed border-white/15 text-center text-xs text-slate-400">
                            ℹ️ Silakan isi dan klik <strong className="text-amber-400">"Simpan Jadwal Rapat Internal"</strong> di atas untuk membuka bagian unggah berkas pembahasan Tahap 3.
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* === LANGKAH 3: PEMBAHASAN INTERNAL & BERKAS === */}
              {currentWizardStep === 3 && (
                <div className="space-y-6 bg-[#071526] p-5 sm:p-6 rounded-2xl border border-white/10 animate-fadeIn">
                  <div className="border-b border-white/10 pb-3.5">
                    <h3 className="text-sm font-black text-white flex items-center gap-2">
                      📄 Tahap 3: Unggah Berkas Hasil Pembahasan Internal TKKSD & Penjadwalan Mitra
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      Berkas Berita Acara (BA) & Draf Naskah yang diunggah akan otomatis tersinkron ke portal live tracking pemohon beserta agenda temu bersama mitra.
                    </p>
                  </div>

                  {/* Kategori Draft */}
                  <div>
                    <label className="text-xs font-bold text-slate-300 mb-1.5 block">Kategori Draf Dokumen Hasil Internal:</label>
                    <select
                      value={draftCategory}
                      onChange={(e) => setDraftCategory(e.target.value)}
                      className="w-full bg-[#0A2540] border border-white/10 rounded-xl p-3 text-xs text-slate-200 focus:outline-none focus:border-[#D4AF37]"
                    >
                      <option value="Draf Kesepakatan Bersama (KSB)">Draf Kesepakatan Bersama (KSB)</option>
                      <option value="Draf Perjanjian Kerja Sama (PKS)">Draf Perjanjian Kerja Sama (PKS)</option>
                      <option value="Draf Adendum / Perpanjangan Kerja Sama">Draf Adendum / Perpanjangan Kerja Sama</option>
                    </select>
                  </div>

                  {/* Upload BA Internal */}
                  <div>
                    <label className="text-xs font-bold text-slate-300 mb-1.5 block">
                      Upload PDF Berita Acara (BA) Pembahasan Internal: <span className="text-rose-400">*</span>
                    </label>
                    <div className="flex items-center gap-3 bg-[#0A2540] p-3 rounded-xl border border-white/10">
                      <input ref={baInputRef} type="file" accept=".pdf,.doc,.docx" onChange={handleUploadBaChange} className="hidden" />
                      <button
                        type="button"
                        onClick={() => baInputRef.current?.click()}
                        disabled={isUploadingBa}
                        className="px-4 py-2 rounded-lg text-xs font-extrabold bg-[#D4AF37] text-[#0A2540] hover:bg-amber-400 shadow-md cursor-pointer transition-all disabled:opacity-50 shrink-0"
                      >
                        {isUploadingBa ? 'Mengunggah...' : 'Choose File'}
                      </button>
                      <span className="text-xs text-slate-300 font-medium truncate max-w-md">
                        {internalBaFile?.name ? `✅ ${internalBaFile.name}` : 'No file chosen'}
                      </span>
                    </div>
                  </div>

                  {/* Upload Draft Internal */}
                  <div>
                    <label className="text-xs font-bold text-slate-300 mb-1.5 block">
                      Upload PDF Draf Naskah Hasil Pembahasan Internal: <span className="text-rose-400">*</span>
                    </label>
                    <div className="flex items-center gap-3 bg-[#0A2540] p-3 rounded-xl border border-white/10">
                      <input ref={draftInputRef} type="file" accept=".pdf,.doc,.docx" onChange={handleUploadDraftChange} className="hidden" />
                      <button
                        type="button"
                        onClick={() => draftInputRef.current?.click()}
                        disabled={isUploadingDraft}
                        className="px-4 py-2 rounded-lg text-xs font-extrabold bg-[#D4AF37] text-[#0A2540] hover:bg-amber-400 shadow-md cursor-pointer transition-all disabled:opacity-50 shrink-0"
                      >
                        {isUploadingDraft ? 'Mengunggah...' : 'Choose File'}
                      </button>
                      <span className="text-xs text-slate-300 font-medium truncate max-w-md">
                        {internalDraftFile?.name ? `✅ ${internalDraftFile.name}` : 'No file chosen'}
                      </span>
                    </div>
                  </div>

                  {/* 🤝 FORM PENGATURAN JADWAL PEMBAHASAN BERSAMA MITRA */}
                  <div className="bg-[#0A2540]/60 p-5 rounded-2xl border border-blue-500/30 space-y-4 mt-6">
                    <div className="border-b border-white/10 pb-3">
                      <h4 className="text-sm font-black text-white flex items-center gap-2">
                        🤝 Form Pengaturan Jadwal Pembahasan Bersama Mitra
                      </h4>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Tentukan jadwal pertemuan dengan pihak mitra pemohon sebelum melanjutkan ke proses Tahap 4.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {/* Tanggal Rapat Mitra */}
                      <div>
                        <label className="text-xs font-bold text-slate-300 mb-1.5 block">
                          Tanggal Rapat Bersama Mitra <span className="text-rose-400">*</span>
                        </label>
                        <input
                          type="date"
                          value={jadwalMitraTanggal}
                          onChange={(e) => setJadwalMitraTanggal(e.target.value)}
                          className="w-full bg-[#071526] border border-white/10 rounded-xl p-3 text-xs text-slate-200 focus:outline-none focus:border-[#D4AF37]"
                        />
                      </div>

                      {/* Jam Rapat Mitra */}
                      <div>
                        <label className="text-xs font-bold text-slate-300 mb-1.5 block">
                          Jam Rapat (WITA) <span className="text-rose-400">*</span>
                        </label>
                        <input
                          type="text"
                          value={jadwalMitraJam}
                          onChange={(e) => setJadwalMitraJam(e.target.value)}
                          placeholder="Contoh: 10:00 WITA"
                          className="w-full bg-[#071526] border border-white/10 rounded-xl p-3 text-xs text-slate-200 focus:outline-none focus:border-[#D4AF37]"
                        />
                      </div>

                      {/* Lokasi Rapat / Link Virtual */}
                      <div>
                        <label className="text-xs font-bold text-slate-300 mb-1.5 block">
                          Lokasi Rapat / Link Virtual <span className="text-rose-400">*</span>
                        </label>
                        <input
                          type="text"
                          value={jadwalMitraLokasi}
                          onChange={(e) => setJadwalMitraLokasi(e.target.value)}
                          placeholder="Contoh: Ruang Rapat Utama / Zoom ID..."
                          className="w-full bg-[#071526] border border-white/10 rounded-xl p-3 text-xs text-slate-200 focus:outline-none focus:border-[#D4AF37]"
                        />
                      </div>
                    </div>

                    {/* Upload PDF Surat Undangan Pembahasan Bersama Mitra (Opsional) */}
                    <div>
                      <label className="text-xs font-bold text-slate-300 mb-1.5 block">
                        Upload PDF Surat Undangan Pembahasan Bersama Mitra (Opsional):
                      </label>
                      <div className="flex items-center gap-3 bg-[#071526] p-3 rounded-xl border border-white/10">
                        <input
                          ref={suratMitraInputRef}
                          type="file"
                          accept=".pdf,.doc,.docx"
                          onChange={handleUploadSuratMitraChange}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => suratMitraInputRef.current?.click()}
                          disabled={isUploadingSuratMitra}
                          className="px-4 py-2 rounded-lg text-xs font-extrabold bg-[#D4AF37] text-[#0A2540] hover:bg-amber-400 shadow-md cursor-pointer transition-all disabled:opacity-50 shrink-0"
                        >
                          {isUploadingSuratMitra ? 'Mengunggah...' : 'Pilih File PDF'}
                        </button>
                        <span className="text-xs text-slate-300 font-medium truncate max-w-md">
                          {suratUndanganMitraFile?.name ? (
                            <span className="text-emerald-400 font-bold">📄 {suratUndanganMitraFile.name}</span>
                          ) : (
                            <span className="text-slate-400 italic">Belum ada surat undangan diunggah</span>
                          )}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleSaveStep2}
                    disabled={isSaving}
                    className="w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-black text-xs transition-all shadow-xl disabled:opacity-50 cursor-pointer uppercase tracking-wider"
                  >
                    {isSaving ? 'Menyimpan...' : 'Simpan Jadwal & Lanjut ke Pembahasan Bersama Mitra (Tahap 4)'}
                  </button>
                </div>
              )}

              {/* === LANGKAH 4: PEMBAHASAN BERSAMA MITRA & FINAL === */}
              {currentWizardStep === 4 && (
                <div className="space-y-5 bg-[#071526] p-5 sm:p-6 rounded-2xl border border-white/10 animate-fadeIn">
                  <div className="border-b border-white/10 pb-3.5">
                    <h3 className="text-sm font-black text-white flex items-center gap-2">
                      🤝 Tahap 4: Finalisasi Rapat Bersama Mitra & Draf Bersih
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      Unggah Berita Acara kesepakatan bersama mitra dan naskah draf final bersih yang siap diajukan untuk penandatanganan Pimpinan Daerah.
                    </p>
                  </div>

                  {/* Upload BA Mitra */}
                  <div>
                    <label className="text-xs font-bold text-slate-300 mb-1.5 block">
                      Upload PDF Berita Acara Kesepakatan Bersama Mitra:
                    </label>
                    <div className="flex items-center gap-3 bg-[#0A2540] p-3 rounded-xl border border-white/10">
                      <input ref={partnerBaInputRef} type="file" accept=".pdf,.doc,.docx" onChange={handleUploadPartnerBaChange} className="hidden" />
                      <button
                        type="button"
                        onClick={() => partnerBaInputRef.current?.click()}
                        disabled={isUploadingPartnerBa}
                        className="px-4 py-2 rounded-lg text-xs font-extrabold bg-[#D4AF37] text-[#0A2540] hover:bg-amber-400 shadow-md cursor-pointer transition-all disabled:opacity-50"
                      >
                        {isUploadingPartnerBa ? 'Mengunggah...' : 'Choose File'}
                      </button>
                      <span className="text-xs text-slate-300 font-medium truncate max-w-md">
                        {partnerBaFile?.name ? `✅ ${partnerBaFile.name}` : 'No file chosen'}
                      </span>
                    </div>
                  </div>

                  {/* Upload Final Clean Draft */}
                  <div>
                    <label className="text-xs font-bold text-slate-300 mb-1.5 block">
                      Upload PDF Draf Final Bersih (Siap Ditandatangani):
                    </label>
                    <div className="flex items-center gap-3 bg-[#0A2540] p-3 rounded-xl border border-white/10">
                      <input ref={finalDraftInputRef} type="file" accept=".pdf,.doc,.docx" onChange={handleUploadFinalDraftChange} className="hidden" />
                      <button
                        type="button"
                        onClick={() => finalDraftInputRef.current?.click()}
                        disabled={isUploadingFinalDraft}
                        className="px-4 py-2 rounded-lg text-xs font-extrabold bg-[#D4AF37] text-[#0A2540] hover:bg-amber-400 shadow-md cursor-pointer transition-all disabled:opacity-50"
                      >
                        {isUploadingFinalDraft ? 'Mengunggah...' : 'Choose File'}
                      </button>
                      <span className="text-xs text-slate-300 font-medium truncate max-w-md">
                        {finalDraftFile?.name ? `✅ ${finalDraftFile.name}` : 'No file chosen'}
                      </span>
                    </div>
                  </div>

                  {/* Penandatangan Pimpinan */}
                  <div>
                    <label className="text-xs font-bold text-slate-300 mb-1.5 block">Pejabat Penandatangan Pihak Kota Bontang:</label>
                    <input
                      type="text"
                      value={signerName}
                      onChange={(e) => setSignerName(e.target.value)}
                      placeholder="Nama / Jabatan Pimpinan..."
                      className="w-full bg-[#0A2540] border border-white/10 rounded-xl p-3 text-xs text-slate-200 focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleFinalizeWorkflow}
                    disabled={isSaving}
                    className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-[#0A2540] font-black text-xs transition-all shadow-2xl disabled:opacity-50 uppercase tracking-wider cursor-pointer"
                  >
                    {isSaving ? 'Menyimpan...' : '🏁 Finalisasi Pembahasan TKKSD & Teruskan ke Penandatanganan'}
                  </button>
                </div>
              )}
            </div>

            {/* 4. Modal Sticky Footer with Next & Back Navigation */}
            <div className="p-3 sm:p-4 bg-[#071526] border-t border-white/10 flex items-center justify-between gap-2 text-xs flex-wrap">
              {/* Left Buttons: Tutup Modal & Sebelumnya */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedProposal(null)}
                  className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 font-bold transition-all cursor-pointer border border-white/10"
                >
                  ✕ Tutup
                </button>

                {currentWizardStep > 1 && (
                  <button
                    type="button"
                    onClick={() => setCurrentWizardStep((prev) => (Math.max(1, prev - 1) as 1 | 2 | 3 | 4))}
                    className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold transition-all flex items-center gap-1 cursor-pointer border border-white/10 shadow-sm"
                  >
                    <span>← Langkah Sebelumnya</span>
                  </button>
                )}
              </div>

              {/* Status Badge */}
              <div className="hidden md:flex items-center gap-1.5 text-[11px] text-slate-400">
                <span>Status:</span>
                <strong className="text-amber-400 font-mono">{selectedProposal.status || 'Dalam Pembahasan TKKSD'}</strong>
              </div>

              {/* Right Action Buttons */}
              <div className="flex items-center gap-2">
                {currentWizardStep === 1 && (
                  <button
                    type="button"
                    onClick={openReview} disabled={isSaving}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-300 to-amber-400 text-[#0A2540] font-black text-xs shadow-md hover:scale-105 transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Lanjut ke Telaah 3 Unsur →</span>
                  </button>
                )}

                {currentWizardStep === 2 && (
                  <button
                    type="button"
                    onClick={handleProceedToStep2}
                    disabled={isSaving || !(isBapperidaDone && isInspektoratDone && isHukumDone)}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-black text-xs shadow-md transition-all flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    <span>Simpan & Lanjut ke Tahap 3 →</span>
                  </button>
                )}

                {currentWizardStep === 3 && (
                  <button
                    type="button"
                    onClick={handleSaveStep2}
                    disabled={isSaving}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-black text-xs shadow-md transition-all flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    <span>{isSaving ? 'Menyimpan...' : 'Simpan Jadwal & Lanjut ke Pembahasan Bersama Mitra (Tahap 4)'}</span>
                  </button>
                )}

                {currentWizardStep === 4 && (
                  <button
                    type="button"
                    onClick={handleFinalizeWorkflow}
                    disabled={isSaving}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-[#0A2540] font-black text-xs shadow-md transition-all flex items-center gap-1.5 disabled:opacity-50 cursor-pointer uppercase tracking-wider"
                  >
                    <span>{isSaving ? 'Menyimpan...' : '🏁 Finalisasi & Selesaikan'}</span>
                  </button>
                )}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Global Document Viewer Modal */}
      {previewDoc && (
        <DocumentViewerModal
          fileName={previewDoc.fileName}
          fileUrl={previewDoc.fileUrl}
          proposalId={previewDoc.proposalId}
          applicant={previewDoc.applicant}
          uploaderRole={previewDoc.uploaderRole}
          uploadDate={previewDoc.uploadDate}
          onClose={() => setPreviewDoc(null)}
        />
      )}

      {/* Universal App Footer */}
      <AppFooter />
    </div>
  );
}
