'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, 
  CheckCircle2, 
  Clock, 
  FileText, 
  FileCheck,
  Activity,
  AlertCircle,
  ShieldCheck,
  Users,
  Download,
  Upload,
  X,
  AlertTriangle,
  Building,
  Building2,
  Phone,
  UserCheck,
  Eye,
  Calendar,
  MapPin
} from 'lucide-react';
import { 
  getSimkerdaProposals, 
  SimkerdaProposal, 
  getValidPdfUrl,
  triggerFileDownload,
  getLatestProposalFile,
  formatRemainingExpiryTime
} from '@/lib/simkerdaProposalStore';
import { resolveFileToBlobUrl } from '@/lib/simkerdaFileStore';
import { getSimkerdaSession, SimkerdaUser } from '@/lib/simkerdaAuth';
import { supabase } from '@/lib/db';
import { DocumentViewerModal } from '@/components/simkerda/DocumentViewerModal';

interface StepperProps {
  initialTicket?: string;
  onStartRevision?: (proposal: SimkerdaProposal) => void;
}

export const TrackingStepper: React.FC<StepperProps> = ({ initialTicket = '', onStartRevision }) => {
  const [currentUser, setCurrentUser] = useState<SimkerdaUser | null>(null);
  const [searchTicket, setSearchTicket] = useState(initialTicket || '');
  const [searchedQuery, setSearchedQuery] = useState(initialTicket || '');
  const [hasSearched, setHasSearched] = useState<boolean>(Boolean(initialTicket && initialTicket.trim()));
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [proposalsList, setProposalsList] = useState<SimkerdaProposal[]>([]);
  const [selectedProposal, setSelectedProposal] = useState<SimkerdaProposal | null>(null);
  const [inputError, setInputError] = useState<string | null>(null);

  const [revisionSuccessMsg, setRevisionSuccessMsg] = useState('');

  const isMasterRole = useMemo(() => {
    if (!currentUser) return false;
    const roleLower = (currentUser.role || '').toLowerCase();
    return (
      roleLower.includes('super') ||
      roleLower.includes('pemerintahan') ||
      roleLower.includes('tkksd') ||
      roleLower === 'admin'
    );
  }, [currentUser]);

  const isOwnerOfProposal = (p: SimkerdaProposal): boolean => {
    if (!currentUser) return false;
    const uEmail = (currentUser.email || '').toLowerCase().trim();
    const uName = (currentUser.name || '').toLowerCase().trim();
    const uInst = (currentUser.institution || currentUser.subUnit || '').toLowerCase().trim();

    const pEmail = (p.email || '').toLowerCase().trim();
    const pApplicant = (p.applicantInstitution || '').toLowerCase().trim();
    const pContact = (p.contactPerson || '').toLowerCase().trim();

    if (uEmail && pEmail === uEmail) return true;
    if (uInst && pApplicant && (pApplicant.includes(uInst) || uInst.includes(pApplicant))) return true;
    if (uName && pContact && (pContact.includes(uName) || uName.includes(pContact))) return true;

    return false;
  };

  const performSearch = async (ticketCode: string) => {
    const searchTerm = ticketCode.trim();
    setSearchTicket(ticketCode);
    setSearchedQuery(searchTerm);
    setInputError(null);

    if (!searchTerm) {
      setInputError('Mohon masukkan Nomor Registrasi, Nomor Naskah, ID Tiket, atau Nama Mitra.');
      setHasSearched(false);
      setSelectedProposal(null);
      return;
    }

    setHasSearched(true);
    setIsSearching(true);

    try {
      // 1. Real-time Supabase query across multiple columns
      const { data: dbData, error } = await supabase
        .from('simkerda_proposals')
        .select('*')
        .or(`nomor_registrasi.eq.${searchTerm},id.eq.${searchTerm},nomor_naskah.eq.${searchTerm},applicant_institution.ilike.%${searchTerm}%,judul_kerja_sama.ilike.%${searchTerm}%`)
        .limit(10);

      let found: SimkerdaProposal | null = null;

      if (!error && dbData && dbData.length > 0) {
        const row = dbData[0];
        found = {
          id: row.id,
          applicantInstitution: row.applicant_institution || '',
          contactPerson: row.contact_person || '',
          phone: row.phone || '',
          email: row.email || '',
          category: row.category || 'KSDPK',
          docType: row.doc_type || 'MoU',
          docFormat: row.doc_format || null,
          subCategory: row.sub_category || null,
          documentType: row.document_type || null,
          judulKerjaSama: row.judul_kerja_sama || '',
          description: row.description || '',
          submittedDate: row.submitted_date || '',
          status: row.status || 'SUBMITTED',
          adminNotes: row.admin_notes || '',
          tkksdNotes: row.tkksd_notes || '',
          tkksdRecommendation: row.tkksd_recommendation || '',
          tkksdWorkflow: row.tkksd_workflow || {},
          internalMeeting: row.internal_meeting || {},
          partnerMeeting: row.partner_meeting || {},
          jadwal_internal_tanggal: row.jadwal_internal_tanggal || row.internal_meeting?.tanggal || row.internal_meeting?.date || null,
          jadwal_internal_jam: row.jadwal_internal_jam || row.internal_meeting?.jam || null,
          jadwal_internal_lokasi: row.jadwal_internal_lokasi || row.internal_meeting?.lokasi || null,
          surat_undangan_internal_url: row.surat_undangan_internal_url || row.internal_meeting?.surat_undangan_url || null,
          jadwalInternalTanggal: row.jadwal_internal_tanggal || row.internal_meeting?.tanggal || row.internal_meeting?.date || null,
          jadwalInternalJam: row.jadwal_internal_jam || row.internal_meeting?.jam || null,
          jadwalInternalLokasi: row.jadwal_internal_lokasi || row.internal_meeting?.lokasi || null,
          suratUndanganInternalUrl: row.surat_undangan_internal_url || row.internal_meeting?.surat_undangan_url || null,
          jadwal_mitra_tanggal: row.jadwal_mitra_tanggal || row.partner_meeting?.tanggal || row.partner_meeting?.date || null,
          jadwal_mitra_jam: row.jadwal_mitra_jam || row.partner_meeting?.jam || null,
          jadwal_mitra_lokasi: row.jadwal_mitra_lokasi || row.partner_meeting?.lokasi || null,
          surat_undangan_mitra_url: row.surat_undangan_mitra_url || row.partner_meeting?.surat_undangan_url || row.partner_meeting?.suratUndanganUrl || null,
          jadwalMitraTanggal: row.jadwal_mitra_tanggal || row.partner_meeting?.tanggal || row.partner_meeting?.date || null,
          jadwalMitraJam: row.jadwal_mitra_jam || row.partner_meeting?.jam || null,
          jadwalMitraLokasi: row.jadwal_mitra_lokasi || row.partner_meeting?.lokasi || null,
          suratUndanganMitraUrl: row.surat_undangan_mitra_url || row.partner_meeting?.surat_undangan_url || row.partner_meeting?.suratUndanganUrl || null,
          fileVerifications: row.file_verifications || {},
          files: row.files || {},
          fileUrls: row.file_urls || {},
          finalSignedPdf: row.final_signed_pdf || null,
          finalSignedPdfUrl: row.final_signed_pdf_url || null,
          ksbParentId: row.ksb_parent_id || null,
          ksbParentTitle: row.ksb_parent_title || null,
          manualKsbFile: row.manual_ksb_file || null,
          manualKsbExpiryDate: row.manual_ksb_expiry_date || null,
          isLegacyArsip: row.is_legacy_arsip ?? false,
          opd: row.opd || 'Bagian Pemerintahan SETDA Kota Bontang',
          opdPengampu: row.opd_pengampu || null,
          nomorNaskah: row.nomor_naskah || null,
          tanggalMulai: row.tanggal_mulai || null,
          tanggalSelesai: row.tanggal_selesai || null,
          signedDate: row.signed_date || null,
          validUntil: row.valid_until || null,
          expiryStatus: row.expiry_status || null,
          priorityProgramCategory: row.priority_program_category || null,
          priorityProgramSub: row.priority_program_sub || null,
          userId: row.user_id || null,
          user_id: row.user_id || null,
          created_by_user_id: row.created_by_user_id || null,
        };
      }

      // 2. Fallback to local proposals store
      if (!found) {
        const list = getSimkerdaProposals();
        setProposalsList(list);
        const upper = searchTerm.toUpperCase();
        found = list.find((p) => {
          const pId = (p.id || '').toUpperCase();
          const pNomor = ((p as any).nomor_registrasi || (p as any).nomorRegistrasi || (p as any).ticketCode || '').toUpperCase();
          const pNaskah = (p.nomorNaskah || '').toUpperCase();
          const pInst = (p.applicantInstitution || '').toUpperCase();
          const pJudul = (p.judulKerjaSama || '').toUpperCase();
          return pId === upper || pNomor === upper || pNaskah === upper || pInst.includes(upper) || pJudul.includes(upper);
        }) || null;
      }

      setSelectedProposal(found);
    } catch (err) {
      console.error('Error searching proposal in tracking:', err);
      const list = getSimkerdaProposals();
      const upper = searchTerm.toUpperCase();
      const localFound = list.find((p) => {
        const pId = (p.id || '').toUpperCase();
        const pInst = (p.applicantInstitution || '').toUpperCase();
        return pId === upper || pInst.includes(upper);
      });
      setSelectedProposal(localFound || null);
    } finally {
      setIsSearching(false);
    }
  };

  useEffect(() => {
    setCurrentUser(getSimkerdaSession());
    const list = getSimkerdaProposals();
    setProposalsList(list);

    if (initialTicket && initialTicket.trim()) {
      performSearch(initialTicket.trim());
    } else {
      setSelectedProposal(null);
      setHasSearched(false);
    }

    const handleSyncEvent = () => {
      const updatedList = getSimkerdaProposals();
      setProposalsList(updatedList);
    };

    window.addEventListener('simkerda_db_updated', handleSyncEvent);
    window.addEventListener('storage', handleSyncEvent);
    window.addEventListener('focus', handleSyncEvent);
    return () => {
      window.removeEventListener('simkerda_db_updated', handleSyncEvent);
      window.removeEventListener('storage', handleSyncEvent);
      window.removeEventListener('focus', handleSyncEvent);
    };
  }, [initialTicket]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setInputError(null);

    const clean = searchTicket.trim();
    if (!clean) {
      setInputError('Mohon masukkan Kode Tracing terlebih dahulu.');
      setHasSearched(false);
      setSelectedProposal(null);
      return;
    }

    performSearch(clean);
  };

  const [previewDoc, setPreviewDoc] = useState<{
    fileName: string;
    fileUrl?: string;
    proposalId?: string;
    applicant?: string;
    uploaderRole?: string;
  } | null>(null);

  const handleOpenPreviewDoc = (fileName?: string, fileUrl?: string, docTitle?: string) => {
    if (!fileName && !fileUrl) {
      alert('Berkas belum tersedia.');
      return;
    }
    const cleanName = fileName || 'dokumen.pdf';
    setPreviewDoc({
      fileName: cleanName,
      fileUrl,
      proposalId: selectedProposal?.id,
      applicant: selectedProposal?.applicantInstitution || 'Pemohon',
      uploaderRole: docTitle || 'SIMKERDA Bontang',
    });
  };

  const handleDownloadFile = async (fileName?: string, fileUrl?: string) => {
    if (!fileName && !fileUrl) {
      alert('Berkas belum tersedia.');
      return;
    }
    const cleanName = fileName || 'dokumen.pdf';
    const res = await resolveFileToBlobUrl(selectedProposal?.id, cleanName, fileUrl);
    triggerFileDownload(res.blobUrl || fileUrl || '', cleanName);
  };



  const getStageIndex = (status?: string) => {
    const s = (status || '').toUpperCase();
    if (s.includes('TERBIT') || s.includes('SELESAI') || s.includes('APPROVED') || s.includes('SIAP TTD') || s.includes('PENANDATANGANAN')) {
      return 4; // Step 5: Penandatanganan & Registrasi
    }
    if (s.includes('MITRA') || s.includes('HARMONISASI') || s.includes('REVISI SUBSTANSI')) {
      return 3; // Step 4: Pembahasan Bersama Mitra
    }
    if (s.includes('INTERNAL') || s.includes('TELAAH') || s.includes('TKKSD') || s.includes('SUBSTANTIF')) {
      return 2; // Step 3: Pembahasan Internal TKKSD
    }
    if (s.includes('VERIFIKASI') || s.includes('ADMIN') || s.includes('REVISI ADMINISTRASI')) {
      return 1; // Step 2: Verifikasi Admin
    }
    if (s.includes('SUBMIT') || s.includes('PENGAJUAN') || s.includes('MENUNGGU')) {
      return 0; // Step 1: Pengajuan
    }
    return 0;
  };

  const currentStageIndex = getStageIndex(selectedProposal?.status);

  const stages = [
    {
      id: 1,
      title: 'Step 1: Pengajuan',
      subtitle: 'Permohonan Terkirim',
      desc: 'Proposal & dokumen terdaftar di portal',
    },
    {
      id: 2,
      title: 'Step 2: Verifikasi Admin',
      subtitle: 'Verifikasi Administrasi',
      desc: 'Pemeriksaan berkas & kelengkapan awal oleh Admin Setda',
    },
    {
      id: 3,
      title: 'Step 3: Pembahasan Internal TKKSD',
      subtitle: 'Harmonisasi 3 Unsur TKKSD',
      desc: 'Penelaahan Hukum, Bapperida, & Inspektorat',
    },
    {
      id: 4,
      title: 'Step 4: Pembahasan Bersama Mitra',
      subtitle: 'Rapat Harmonisasi & BA',
      desc: 'Pembahasan draf final bersama Mitra & OPD Pengampu',
    },
    {
      id: 5,
      title: 'Step 5: Penandatanganan & Registrasi',
      subtitle: 'Terbit Naskah Resmi',
      desc: 'Penandatanganan Pimpinan & Registrasi Nomor Naskah',
    },
  ];

  return (
    <div className="glass-card bg-[#0A2540]/90 p-6 sm:p-8 rounded-3xl border border-[#D4AF37]/30 shadow-2xl space-y-8 backdrop-blur-xl font-sans text-white">
      
      {/* Title & Search Box */}
      <div className="border-b border-white/10 pb-6 space-y-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/30 text-[#D4AF37] text-xs font-bold mb-2">
            <Activity className="w-3.5 h-3.5" />
            <span>Sistem Pemantauan Status Real-Time (5-Stage Workflow)</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white">Live Tracking Status Pengajuan Kerja Sama</h2>
          <p className="text-xs text-slate-300 mt-1">Masukkan Kode Tracing untuk melihat progres rapat pembahasan &amp; verifikasi bertingkat.</p>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="Masukkan Kode Tracing (Contoh: KSDPK-2026-001)..."
              value={searchTicket}
              onChange={(e) => {
                setSearchTicket(e.target.value);
                if (inputError) setInputError(null);
              }}
              className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-4 py-3 pl-11 text-xs text-[#D4AF37] font-mono placeholder-slate-400 focus:outline-none uppercase font-bold"
            />
            <Search className="w-4 h-4 text-[#D4AF37] absolute left-4 top-3.5" />
          </div>
          <button
            type="submit"
            className="px-6 py-3 bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] hover:from-amber-300 hover:to-amber-400 text-[#0A2540] font-extrabold text-xs rounded-xl shadow-lg shrink-0 flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all"
          >
            <span>Cari Status</span>
          </button>
        </form>

        {/* Input Validation Warning Alert */}
        {inputError && (
          <div className="p-3.5 bg-amber-500/20 border border-amber-500/50 rounded-2xl flex items-center gap-3 text-amber-300 text-xs font-bold animate-fadeIn">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
            <span>{inputError}</span>
          </div>
        )}
      </div>

      {/* Success Revision Toast */}
      {revisionSuccessMsg && (
        <div className="p-4 bg-emerald-500/20 border border-emerald-500/50 rounded-2xl flex items-center gap-3 text-emerald-300 text-xs font-bold animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400" />
          <span>{revisionSuccessMsg}</span>
        </div>
      )}

      {selectedProposal ? (
        <div className="space-y-6 animate-fadeIn">
          
          {/* BANNER DOKUMEN RESMI DISERAHKAN / DITANDATANGANI */}
          {(selectedProposal.status === 'Disetujui / Siap Ttd' || selectedProposal.status === 'Disetujui / Terbit Resmi' || selectedProposal.finalSignedPdf || selectedProposal.nomorNaskah) && (
            <div className="p-6 bg-gradient-to-r from-emerald-500/20 via-amber-500/15 to-emerald-500/20 border-2 border-[#D4AF37] rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-2xl animate-fadeIn">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/20 border border-[#D4AF37]/50 flex items-center justify-center text-[#D4AF37] shrink-0">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 text-[10px] font-extrabold rounded-full border border-emerald-500/40 uppercase">
                      ✓ Selesai &bull; Kerja Sama Aktif
                    </span>
                    {selectedProposal.nomorNaskah && (
                      <span className="font-mono text-amber-300 text-xs font-bold bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30">
                        No: {selectedProposal.nomorNaskah}
                      </span>
                    )}
                    {(selectedProposal.tanggalSelesai || selectedProposal.validUntil) && (
                      <span className="px-2.5 py-0.5 bg-amber-500/20 text-amber-300 text-[10px] font-extrabold rounded-full border border-amber-500/40 flex items-center gap-1">
                        <span>⏳ Sisa Masa Berlaku: {formatRemainingExpiryTime(selectedProposal.tanggalSelesai || selectedProposal.validUntil)}</span>
                      </span>
                    )}
                  </div>

                  {selectedProposal.ksbParentTitle && (
                    <div className="pt-1">
                      <span className="text-[11px] font-bold text-amber-300 bg-[#071526] px-2.5 py-1 rounded-lg border border-amber-500/30 inline-block">
                        🔗 Acuan KSB Induk: {selectedProposal.ksbParentTitle}
                      </span>
                    </div>
                  )}

                  <h4 className="text-sm font-extrabold text-white pt-1">
                    Naskah Kerja Sama Resmi Telah Disetujui &amp; Diterbitkan Pemkot Bontang!
                  </h4>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Naskah kerja sama fisik &amp; TTE resmi telah selesai diautentikasi oleh Bagian Pemerintahan Sekretariat Daerah Kota Bontang. Silakan unduh berkas PDF resmi ter-TTE di bawah ini.
                  </p>
                </div>
              </div>

              <button
                onClick={async () => {
                  const latest = getLatestProposalFile(selectedProposal);
                  const res = await resolveFileToBlobUrl(selectedProposal.id, latest.fileName, latest.fileUrl);
                  triggerFileDownload(res.blobUrl, latest.fileName || `Naskah_Resmi_Signed_${selectedProposal.id}.pdf`);
                }}
                className="px-6 py-3.5 bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] hover:from-amber-300 hover:to-amber-400 text-[#0A2540] font-extrabold text-xs rounded-xl shadow-xl flex items-center gap-2 shrink-0 hover:scale-105 transition-all border border-amber-300 cursor-pointer"
              >
                <Download className="w-4.5 h-4.5" />
                <span>Unduh Naskah Kerja Sama Resmi (Signed PDF)</span>
              </button>
            </div>
          )}

          {selectedProposal.status === 'Perlu Revisi Administrasi' && (
            <div className="p-5 bg-gradient-to-r from-amber-500/20 via-amber-500/10 to-amber-500/20 border-2 border-amber-500/50 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xl">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="text-xs font-extrabold text-amber-300 uppercase tracking-wider">
                    Catatan Revisi Administrasi dari Admin Setda Kota Bontang:
                  </h4>
                  <p className="text-xs text-white leading-relaxed font-semibold">
                    &quot;{selectedProposal.adminNotes || 'Surat Pengantar Draf NK belum ditandatangani oleh pimpinan instansi. Silakan unggah dokumen perbaikan di bawah ini.'}&quot;
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (onStartRevision) {
                    onStartRevision(selectedProposal);
                  } else if (typeof window !== 'undefined') {
                    window.location.href = `/simkerda/tamu?revisi=${encodeURIComponent(selectedProposal.id)}#ajukan`;
                  }
                }}
                className="px-5 py-2.5 bg-gradient-to-r from-amber-400 via-amber-300 to-amber-400 hover:from-amber-300 hover:to-amber-200 text-[#0A2540] font-extrabold text-xs rounded-xl shadow-lg flex items-center gap-2 shrink-0 hover:scale-105 transition-all border border-amber-300 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>📤 Perbaiki Berkas / Unggah Ulang</span>
              </button>
            </div>
          )}

          {/* PROPOSAL DETAILS CARD HEADER */}
          <div className="bg-[#071526] p-6 rounded-3xl border border-[#D4AF37]/30 shadow-2xl space-y-4 font-sans">
            
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-[#D4AF37] font-black text-sm bg-[#0A2540] px-3 py-1 rounded-xl border border-[#D4AF37]/40 shadow-sm">
                  {selectedProposal.nomor_registrasi || selectedProposal.nomorRegistrasi || selectedProposal.id}
                </span>
                <span className="px-3 py-1 bg-[#D4AF37]/15 text-[#D4AF37] text-xs font-extrabold rounded-xl border border-[#D4AF37]/40">
                  {selectedProposal.category} &bull; {selectedProposal.docType}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className={`text-xs font-extrabold px-3.5 py-1.5 rounded-xl border inline-block ${
                  selectedProposal.status === 'Disetujui / Terbit Resmi' || selectedProposal.status === 'Disetujui / Siap Ttd'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : selectedProposal.status === 'Perlu Revisi Administrasi'
                    ? 'bg-red-500/20 text-red-300 border-red-500/40 animate-pulse'
                    : selectedProposal.status.includes('TKKSD') || selectedProposal.status.includes('Mitra')
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                    : 'bg-blue-500/20 text-blue-300 border-blue-500/40'
                }`}>
                  {selectedProposal.status}
                </span>
                {selectedProposal.status === 'Perlu Revisi Administrasi' && (
                  <button
                    type="button"
                    onClick={() => {
                      if (onStartRevision) {
                        onStartRevision(selectedProposal);
                      } else if (typeof window !== 'undefined') {
                        window.location.href = `/simkerda/tamu?revisi=${encodeURIComponent(selectedProposal.id)}#ajukan`;
                      }
                    }}
                    className="px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-[#0A2540] font-extrabold text-xs rounded-xl shadow flex items-center gap-1 cursor-pointer transition-all hover:scale-105"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Perbaiki Berkas</span>
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-1.5 pt-0.5">
              <h3 className="text-lg sm:text-xl font-black text-white leading-tight tracking-tight">
                {selectedProposal.judulKerjaSama || selectedProposal.description}
              </h3>

              {selectedProposal.description && (
                <p className="text-xs text-slate-300 italic leading-relaxed pt-0.5">
                  &quot;{selectedProposal.description}&quot;
                </p>
              )}
            </div>

            <div className="bg-[#0A2540]/80 p-4 rounded-2xl border border-white/10 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs pt-3">
              <div className="space-y-1">
                <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider flex items-center gap-1">
                  <Building className="w-3 h-3 text-blue-400" />
                  <span>Instansi Pemohon:</span>
                </span>
                <p className="font-extrabold text-white truncate">
                  {selectedProposal.applicantInstitution}
                </p>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider flex items-center gap-1">
                  <UserCheck className="w-3 h-3 text-amber-400" />
                  <span>Penanggung Jawab / PIC:</span>
                </span>
                <p className="font-extrabold text-amber-300 truncate">
                  {selectedProposal.contactPerson}
                </p>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider flex items-center gap-1">
                  <Phone className="w-3 h-3 text-slate-400" />
                  <span>Email &amp; Telp PIC:</span>
                </span>
                <p className="font-mono text-slate-200 truncate">
                  {selectedProposal.email} / {selectedProposal.phone}
                </p>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider flex items-center gap-1">
                  <Building2 className="w-3 h-3 text-emerald-400" />
                  <span>OPD Pengampu Teknis:</span>
                </span>
                <p className="font-extrabold text-emerald-300 truncate">
                  {selectedProposal.opdPengampu || selectedProposal.opd}
                </p>
              </div>
            </div>

            {(selectedProposal.priorityProgramCategory || selectedProposal.priorityProgramSub) && (
              <div className="bg-[#0A2540] p-3.5 rounded-2xl border border-[#D4AF37]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/40 rounded-lg text-[11px] font-extrabold shrink-0">
                    🎯 Program Unggulan Daerah
                  </span>
                  <span className="font-extrabold text-white">{selectedProposal.priorityProgramCategory}</span>
                </div>
                {selectedProposal.priorityProgramSub && (
                  <span className="text-emerald-300 font-semibold bg-emerald-500/10 px-3 py-1 rounded-lg border border-emerald-500/30 text-[11px]">
                    &bull; {selectedProposal.priorityProgramSub}
                  </span>
                )}
              </div>
            )}

          </div>

          {/* 5 Stage Stepper Progress Bar */}
          <div className="space-y-3">
            <h4 className="text-xs font-extrabold text-slate-300 uppercase tracking-wider">Progres Alur Kerja Sama (5 Tahapan Rapat &amp; Verifikasi):</h4>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
              {stages.map((stage, idx) => {
                const isCompleted = idx < currentStageIndex;
                const isCurrent = idx === currentStageIndex;

                return (
                  <div
                    key={stage.id}
                    className={`p-3.5 rounded-2xl border flex flex-col justify-between space-y-3 transition-all relative ${
                      isCurrent
                        ? 'bg-[#D4AF37]/20 border-[#D4AF37] ring-2 ring-[#D4AF37]/40 shadow-xl'
                        : isCompleted
                        ? 'bg-emerald-500/10 border-emerald-500/30'
                        : 'bg-slate-900/50 border-white/5 opacity-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-extrabold ${
                        isCurrent
                          ? 'bg-[#D4AF37] text-[#0A2540] shadow-md animate-pulse'
                          : isCompleted
                          ? 'bg-emerald-500 text-slate-950 font-bold'
                          : 'bg-slate-800 text-slate-400'
                      }`}>
                        {stage.id}
                      </span>

                      {isCompleted && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                      {isCurrent && <Clock className="w-4 h-4 text-[#D4AF37] animate-spin" />}
                    </div>

                    <div>
                      <h5 className={`text-xs font-extrabold leading-snug ${isCurrent ? 'text-white' : isCompleted ? 'text-slate-200' : 'text-slate-400'}`}>
                        {stage.title}
                      </h5>
                      <span className="text-[10px] font-bold text-[#D4AF37] block mt-0.5">{stage.subtitle}</span>
                      <p className="text-[10px] text-slate-400 mt-1 leading-tight">{stage.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* SINKRONISASI JADWAL RAPAT & PEMBAHASAN */}
          {(() => {
            const im = (selectedProposal.internalMeeting || (selectedProposal as any).internal_meeting || {}) as any;
            const pm = (selectedProposal.partnerMeeting || (selectedProposal as any).partner_meeting || {}) as any;

            const intTanggal = selectedProposal.jadwal_internal_tanggal || (selectedProposal as any).jadwalInternalTanggal || im.tanggal || im.date;
            const intJam = selectedProposal.jadwal_internal_jam || (selectedProposal as any).jadwalInternalJam || im.jam || '09:00 WITA';
            const intLokasi = selectedProposal.jadwal_internal_lokasi || (selectedProposal as any).jadwalInternalLokasi || im.lokasi || 'Ruang Rapat Bagian Pemerintahan Setda Kota Bontang';
            const intSuratUrl = selectedProposal.surat_undangan_internal_url || (selectedProposal as any).suratUndanganInternalUrl || im.surat_undangan_url;

            const mitTanggal = selectedProposal.jadwal_mitra_tanggal || (selectedProposal as any).jadwalMitraTanggal || pm.tanggal || pm.date;
            const mitJam = selectedProposal.jadwal_mitra_jam || (selectedProposal as any).jadwalMitraJam || pm.jam || '10:00 WITA';
            const mitLokasi = selectedProposal.jadwal_mitra_lokasi || (selectedProposal as any).jadwalMitraLokasi || pm.lokasi || 'Ruang Rapat Utama Pemkot Bontang / Virtual Meeting';
            const mitSuratUrl = selectedProposal.surat_undangan_mitra_url || (selectedProposal as any).suratUndanganMitraUrl || pm.surat_undangan_url || pm.suratUndanganUrl;

            const hasInternalSchedule = Boolean(intTanggal);
            const isMitraStage = currentStageIndex >= 3 || Boolean(mitTanggal);

            if (!hasInternalSchedule && !isMitraStage) return null;

            return (
              <div className="space-y-4 animate-fadeIn">
                {/* 1. Kartu Info Jadwal Rapat Internal TKKSD */}
                {hasInternalSchedule && (
                  <div className="bg-gradient-to-r from-[#0A2540] via-[#071526] to-[#0A2540] p-5 sm:p-6 rounded-3xl border border-amber-500/40 shadow-xl space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0 mt-0.5">
                          <Calendar className="w-5 h-5" />
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-black uppercase tracking-wider">
                              Agenda Rapat Internal TKKSD
                            </span>
                            <span className="text-[11px] text-slate-400">Pemerintah Kota Bontang</span>
                          </div>
                          <h4 className="text-sm sm:text-base font-extrabold text-white leading-snug">
                            Agenda Rapat Internal TKKSD: <span className="text-[#D4AF37]">{intTanggal}</span> pukul <span className="text-[#D4AF37]">{intJam} WITA</span> di <span className="text-emerald-300">{intLokasi}</span>
                          </h4>
                        </div>
                      </div>

                      {/* Tombol Unduh / Pratinjau Surat Undangan Internal jika ada */}
                      {intSuratUrl && (
                        <div className="flex items-center gap-2 shrink-0 pt-2 sm:pt-0">
                          <button
                            type="button"
                            onClick={() => handleOpenPreviewDoc('Surat_Undangan_Rapat_Internal.pdf', intSuratUrl, 'Surat Undangan Rapat Internal TKKSD')}
                            className="py-2.5 px-3.5 bg-white/10 hover:bg-white/20 text-slate-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Pratinjau</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownloadFile('Surat_Undangan_Rapat_Internal.pdf', intSuratUrl)}
                            className="py-2.5 px-4 bg-gradient-to-r from-[#D4AF37] to-amber-400 hover:brightness-110 text-[#0A2540] rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shadow-lg"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Unduh Surat Undangan (PDF)</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* 2. Kartu Pengumuman Jadwal Temu Bersama Mitra */}
                {isMitraStage && (
                  <div className="bg-gradient-to-r from-blue-950/60 via-[#071526] to-emerald-950/40 p-5 sm:p-6 rounded-3xl border border-blue-400/40 shadow-xl space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-blue-500/20 border border-blue-500/40 flex items-center justify-center text-blue-300 shrink-0 mt-0.5">
                          <Users className="w-5 h-5" />
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[10px] font-black uppercase tracking-wider">
                              Tahap Pembahasan Bersama Mitra
                            </span>
                            <span className="text-[11px] text-emerald-400 font-semibold">Tatap Muka / Virtual</span>
                          </div>
                          <h4 className="text-sm sm:text-base font-extrabold text-white leading-snug">
                            Agenda Pembahasan Bersama Pemkot Bontang &amp; Mitra: <span className="text-blue-300">{mitTanggal || 'Menunggu Jadwal Ditetapkan'}</span> pukul <span className="text-blue-300">{mitJam} WITA</span> bertempat di <span className="text-emerald-300">{mitLokasi}</span>
                          </h4>
                        </div>
                      </div>

                      {/* Tombol Unduh Surat Undangan Resmi jika diunggah admin */}
                      {mitSuratUrl && (
                        <div className="flex items-center gap-2 shrink-0 pt-2 sm:pt-0">
                          <button
                            type="button"
                            onClick={() => handleOpenPreviewDoc('Surat_Undangan_Pembahasan_Mitra.pdf', mitSuratUrl, 'Surat Undangan Pembahasan Bersama Pemkot Bontang & Mitra')}
                            className="py-2.5 px-3.5 bg-white/10 hover:bg-white/20 text-slate-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Pratinjau</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownloadFile('Surat_Undangan_Pembahasan_Mitra.pdf', mitSuratUrl)}
                            className="py-2.5 px-4 bg-gradient-to-r from-blue-500 to-teal-400 hover:brightness-110 text-white rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shadow-lg"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Unduh Surat Undangan Resmi (PDF)</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* 1. DOKUMEN PENGAJUAN AWAL PEMOHON / MITRA */}
          {(() => {
            const files = (selectedProposal.files || (selectedProposal as any).files || {}) as any;
            const urls = (selectedProposal.fileUrls || selectedProposal.file_urls || selectedProposal.file_paths || selectedProposal.filePaths || {}) as any;

            const suratFile = files.suratPermohonan || files.surat_permohonan || 'Surat_Permohonan.pdf';
            const suratUrl = urls.suratPermohonan || urls.surat_permohonan;

            const kakFile = files.kakProposal || files.kak_proposal || files.proposal || 'Proposal_KAK.pdf';
            const kakUrl = urls.kakProposal || urls.kak_proposal || urls.proposal;

            const draftFile = files.draftNaskah || files.draft_naskah || 'Draf_Naskah_Awal.pdf';
            const draftUrl = urls.draftNaskah || urls.draft_naskah;

            const profilFile = files.profilInstansi || files.profil_instansi || 'Profil_Instansi.pdf';
            const profilUrl = urls.profilInstansi || urls.profil_instansi;

            const hasAnyApplicantFile = Boolean(suratUrl || kakUrl || draftUrl || profilUrl || files.suratPermohonan || files.kakProposal);

            if (!hasAnyApplicantFile) return null;

            return (
              <div className="bg-[#071526] p-6 rounded-3xl border border-white/10 shadow-2xl space-y-4 animate-fadeIn">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-blue-500/20 border border-blue-500/40 flex items-center justify-center text-blue-400">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-extrabold text-white">
                        Dokumen Pengajuan Awal Pemohon / Mitra
                      </h4>
                      <p className="text-[11px] text-slate-400">
                        Berkas persyaratan administrasi yang telah diunggah dan terdaftar dalam sistem SIMKERDA.
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 bg-blue-500/20 text-blue-300 border border-blue-500/40 rounded-full text-[10px] font-black uppercase tracking-wider self-start sm:self-auto">
                    ✓ Berkas Pemohon
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {/* 1. Surat Permohonan */}
                  <div className="bg-[#0A2540] p-4 rounded-2xl border border-white/10 flex flex-col justify-between space-y-3 hover:border-blue-500/50 transition-all shadow">
                    <div>
                      <span className="text-[10px] font-black text-blue-300 uppercase tracking-wider block">
                        1. Surat Permohonan Resmi
                      </span>
                      <span className="text-xs font-bold text-white block truncate mt-1" title={suratFile}>
                        {suratFile}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => handleOpenPreviewDoc(suratFile, suratUrl, 'Surat Permohonan Resmi')}
                        className="flex-1 py-2 px-2.5 bg-blue-500/20 hover:bg-blue-600 text-blue-300 hover:text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Pratinjau</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadFile(suratFile, suratUrl)}
                        className="py-2 px-3 bg-white/10 hover:bg-white/20 text-slate-200 rounded-xl text-xs font-bold transition-all flex items-center justify-center cursor-pointer"
                        title="Unduh Surat Permohonan"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* 2. KAK / Proposal */}
                  <div className="bg-[#0A2540] p-4 rounded-2xl border border-white/10 flex flex-col justify-between space-y-3 hover:border-blue-500/50 transition-all shadow">
                    <div>
                      <span className="text-[10px] font-black text-blue-300 uppercase tracking-wider block">
                        2. KAK / Proposal Teknis
                      </span>
                      <span className="text-xs font-bold text-white block truncate mt-1" title={kakFile}>
                        {kakFile}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => handleOpenPreviewDoc(kakFile, kakUrl, 'Proposal / KAK Teknis')}
                        className="flex-1 py-2 px-2.5 bg-blue-500/20 hover:bg-blue-600 text-blue-300 hover:text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Pratinjau</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadFile(kakFile, kakUrl)}
                        className="py-2 px-3 bg-white/10 hover:bg-white/20 text-slate-200 rounded-xl text-xs font-bold transition-all flex items-center justify-center cursor-pointer"
                        title="Unduh KAK / Proposal"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* 3. Draf Naskah Awal */}
                  <div className="bg-[#0A2540] p-4 rounded-2xl border border-white/10 flex flex-col justify-between space-y-3 hover:border-blue-500/50 transition-all shadow">
                    <div>
                      <span className="text-[10px] font-black text-blue-300 uppercase tracking-wider block">
                        3. Draf Naskah Awal
                      </span>
                      <span className="text-xs font-bold text-white block truncate mt-1" title={draftFile}>
                        {draftFile}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => handleOpenPreviewDoc(draftFile, draftUrl, 'Draf Naskah Awal')}
                        className="flex-1 py-2 px-2.5 bg-blue-500/20 hover:bg-blue-600 text-blue-300 hover:text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Pratinjau</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadFile(draftFile, draftUrl)}
                        className="py-2 px-3 bg-white/10 hover:bg-white/20 text-slate-200 rounded-xl text-xs font-bold transition-all flex items-center justify-center cursor-pointer"
                        title="Unduh Draf Naskah Awal"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* 4. Profil Instansi */}
                  <div className="bg-[#0A2540] p-4 rounded-2xl border border-white/10 flex flex-col justify-between space-y-3 hover:border-blue-500/50 transition-all shadow">
                    <div>
                      <span className="text-[10px] font-black text-blue-300 uppercase tracking-wider block">
                        4. Profil Lembaga / Portofolio
                      </span>
                      <span className="text-xs font-bold text-white block truncate mt-1" title={profilFile}>
                        {profilFile}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => handleOpenPreviewDoc(profilFile, profilUrl, 'Profil Lembaga / Mitra')}
                        className="flex-1 py-2 px-2.5 bg-blue-500/20 hover:bg-blue-600 text-blue-300 hover:text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Pratinjau</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadFile(profilFile, profilUrl)}
                        className="py-2 px-3 bg-white/10 hover:bg-white/20 text-slate-200 rounded-xl text-xs font-bold transition-all flex items-center justify-center cursor-pointer"
                        title="Unduh Profil Instansi"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* 2. DOKUMEN HASIL PEMBAHASAN TKKSD & MITRA */}
          {(() => {
            const wf = (selectedProposal.tkksdWorkflow || (selectedProposal as any).tkksd_workflow || {}) as any;
            const im = (selectedProposal.internalMeeting || (selectedProposal as any).internal_meeting || {}) as any;
            const pm = (selectedProposal.partnerMeeting || (selectedProposal as any).partner_meeting || {}) as any;

            const internalDraft = wf.adminDraftFile || im.draftFile;
            const internalDraftUrl = wf.adminDraftFileUrl || im.draftFileUrl;
            const internalDraftCat = wf.adminDraftCategory || 'Draf Naskah Kerja Sama';

            const internalBa = wf.internalBaFile || im.baFile;
            const internalBaUrl = wf.internalBaFileUrl || im.baFileUrl;

            const partnerBa = wf.partnerBaFile || pm.baFile;
            const partnerBaUrl = wf.partnerBaFileUrl || pm.baFileUrl;

            const finalDraft = wf.finalCleanDraft || pm.finalCleanDraft;
            const finalDraftUrl = wf.finalCleanDraftUrl || pm.finalCleanDraftUrl;

            const hasAnyTkksdFile = Boolean(internalDraft || internalBa || partnerBa || finalDraft);

            if (!hasAnyTkksdFile) return null;

            return (
              <div className="bg-[#071526] p-6 rounded-3xl border border-[#D4AF37]/40 shadow-2xl space-y-4 animate-fadeIn">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-[#D4AF37]/20 border border-[#D4AF37]/40 flex items-center justify-center text-[#D4AF37]">
                      <FileCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-extrabold text-white">
                        Dokumen Hasil Pembahasan TKKSD &amp; Mitra
                      </h4>
                      <p className="text-[11px] text-slate-400">
                        Berkas resmi hasil rapat koordinasi berjenjang yang dapat diunduh langsung oleh Pemohon/Mitra.
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded-full text-[10px] font-black uppercase tracking-wider self-start sm:self-auto">
                    ✓ Tersedia untuk Diunduh
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {/* 1. Draf Naskah Hasil Pembahasan Internal */}
                  {internalDraft && (
                    <div className="bg-[#0A2540] p-4 rounded-2xl border border-white/10 flex flex-col justify-between space-y-3 hover:border-[#D4AF37]/50 transition-all shadow-md">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="text-[10px] font-black text-[#D4AF37] uppercase tracking-wider block">
                            {internalDraftCat} (Hasil Internal TKKSD)
                          </span>
                          <span className="text-xs font-bold text-white block truncate mt-0.5" title={internalDraft}>
                            {internalDraft}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenPreviewDoc(internalDraft, internalDraftUrl, 'Draf Naskah Hasil Pembahasan Internal TKKSD')}
                          className="flex-1 py-2.5 px-3 bg-[#D4AF37]/20 hover:bg-[#D4AF37] text-[#D4AF37] hover:text-[#0A2540] font-black text-xs rounded-xl shadow transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Pratinjau</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadFile(internalDraft, internalDraftUrl)}
                          className="flex-1 py-2.5 px-3 bg-[#D4AF37] hover:bg-amber-400 text-[#0A2540] font-black text-xs rounded-xl shadow transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Unduh (.pdf)</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* 2. Berita Acara Rapat Internal */}
                  {internalBa && (
                    <div className="bg-[#0A2540] p-4 rounded-2xl border border-white/10 flex flex-col justify-between space-y-3 hover:border-[#D4AF37]/50 transition-all shadow-md">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
                          <FileCheck className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="text-[10px] font-black text-blue-300 uppercase tracking-wider block">
                            Berita Acara (BA) Pembahasan Internal
                          </span>
                          <span className="text-xs font-bold text-white block truncate mt-0.5" title={internalBa}>
                            {internalBa}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenPreviewDoc(internalBa, internalBaUrl, 'Berita Acara Pembahasan Internal TKKSD')}
                          className="flex-1 py-2.5 px-3 bg-blue-500/20 hover:bg-blue-600 text-blue-300 hover:text-white font-black text-xs rounded-xl shadow transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Pratinjau</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadFile(internalBa, internalBaUrl)}
                          className="flex-1 py-2.5 px-3 bg-blue-600 hover:bg-blue-500 text-white font-black text-xs rounded-xl shadow transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Unduh (.pdf)</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* 3. Berita Acara Rapat Bersama Mitra */}
                  {partnerBa && (
                    <div className="bg-[#0A2540] p-4 rounded-2xl border border-white/10 flex flex-col justify-between space-y-3 hover:border-emerald-500/50 transition-all shadow-md">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                          <Users className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="text-[10px] font-black text-emerald-300 uppercase tracking-wider block">
                            Berita Acara Kesepakatan Bersama Mitra
                          </span>
                          <span className="text-xs font-bold text-white block truncate mt-0.5" title={partnerBa}>
                            {partnerBa}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenPreviewDoc(partnerBa, partnerBaUrl, 'Berita Acara Bersama Mitra')}
                          className="flex-1 py-2.5 px-3 bg-emerald-500/20 hover:bg-emerald-600 text-emerald-300 hover:text-white font-black text-xs rounded-xl shadow transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Pratinjau</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadFile(partnerBa, partnerBaUrl)}
                          className="flex-1 py-2.5 px-3 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-xl shadow transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Unduh (.pdf)</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* 4. Draf Final Bersih */}
                  {finalDraft && (
                    <div className="bg-[#0A2540] p-4 rounded-2xl border border-white/10 flex flex-col justify-between space-y-3 hover:border-amber-400/50 transition-all shadow-md">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-yellow-500 text-[#0A2540] flex items-center justify-center shrink-0 mt-0.5 font-bold">
                          ★
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="text-[10px] font-black text-amber-300 uppercase tracking-wider block">
                            Draf Naskah Final Bersih (Siap Tanda Tangan)
                          </span>
                          <span className="text-xs font-bold text-white block truncate mt-0.5" title={finalDraft}>
                            {finalDraft}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenPreviewDoc(finalDraft, finalDraftUrl, 'Draf Naskah Final Bersih')}
                          className="flex-1 py-2.5 px-3 bg-amber-500/20 hover:bg-[#D4AF37] text-amber-300 hover:text-[#0A2540] font-black text-xs rounded-xl shadow transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Pratinjau</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadFile(finalDraft, finalDraftUrl)}
                          className="flex-1 py-2.5 px-3 bg-gradient-to-r from-amber-400 to-[#D4AF37] hover:from-amber-300 hover:to-amber-400 text-[#0A2540] font-black text-xs rounded-xl shadow transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Unduh (.pdf)</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* 3. DOKUMEN NASKAH RESMI TER-TANDATANGAN & TERBIT */}
          {(() => {
            const hasSigned = Boolean(
              selectedProposal.finalSignedPdf || 
              selectedProposal.finalSignedPdfUrl || 
              selectedProposal.nomorNaskah || 
              selectedProposal.fileUrls?.signedPdf || 
              selectedProposal.fileUrls?.finalSignedPdf || 
              selectedProposal.status === 'Disetujui / Terbit Resmi' || 
              selectedProposal.status === 'Disetujui / Selesai'
            );

            if (!hasSigned) return null;

            const signedFileName = selectedProposal.finalSignedPdf || `Naskah_Resmi_Signed_${selectedProposal.id}.pdf`;
            const signedFileUrl = selectedProposal.finalSignedPdfUrl || selectedProposal.fileUrls?.finalSignedPdf || selectedProposal.fileUrls?.signedPdf;

            return (
              <div className="bg-gradient-to-br from-[#071526] via-[#0A2540] to-[#071526] p-6 rounded-3xl border-2 border-[#D4AF37] shadow-2xl space-y-4 animate-fadeIn">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-yellow-500 text-[#0A2540] flex items-center justify-center font-black shadow-md text-base">
                      👑
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-extrabold text-white">
                          Dokumen Naskah Kerja Sama Resmi (Telah Terbit &amp; Ditandatangani)
                        </h4>
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-extrabold border border-emerald-500/40">
                          Resmi &bull; Terbit
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 mt-0.5">
                        {selectedProposal.nomorNaskah ? (
                          <>Nomor Registrasi Naskah: <strong className="text-amber-300 font-mono">{selectedProposal.nomorNaskah}</strong> • Masa Berlaku: <span className="text-white">{selectedProposal.tanggalMulai || selectedProposal.signedDate} s.d {selectedProposal.tanggalSelesai || selectedProposal.validUntil}</span></>
                        ) : (
                          <>Naskah resmi telah diautentikasi oleh Bagian Pemerintahan Sekretariat Daerah Kota Bontang.</>
                        )}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-[#071526] p-5 rounded-2xl border border-amber-500/30 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-[#D4AF37] shrink-0 font-bold">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] font-black text-amber-300 uppercase tracking-wider block">
                        Berkas Naskah Perjanjian Sah (Signed PDF)
                      </span>
                      <span className="text-xs font-extrabold text-white block mt-0.5">
                        {signedFileName}
                      </span>
                      <span className="text-[10.5px] text-slate-400 block mt-0.5">
                        Diterbitkan oleh: Bagian Pemerintahan SETDA Kota Bontang
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenPreviewDoc(signedFileName, signedFileUrl, 'Naskah Kerja Sama Resmi (Signed PDF)')}
                      className="py-2.5 px-4 bg-amber-500/20 hover:bg-amber-400 hover:text-[#0A2540] text-amber-300 font-black text-xs rounded-xl shadow transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                      <span>Pratinjau Naskah</span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await resolveFileToBlobUrl(selectedProposal.id, signedFileName, signedFileUrl);
                        triggerFileDownload(res.blobUrl, signedFileName);
                      }}
                      className="py-2.5 px-5 bg-gradient-to-r from-amber-400 via-[#D4AF37] to-amber-500 hover:from-amber-300 hover:to-amber-400 text-[#0A2540] font-black text-xs rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>Unduh Naskah Sah (.pdf)</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

        </div>
      ) : hasSearched && searchedQuery ? (
        <div className="p-8 bg-red-500/10 border-2 border-red-500/40 rounded-3xl text-center space-y-4 shadow-xl backdrop-blur-md animate-fadeIn">
          <div className="w-14 h-14 rounded-2xl bg-red-500/20 border border-red-500/40 flex items-center justify-center text-red-400 mx-auto">
            <AlertCircle className="w-7 h-7" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h3 className="text-base font-extrabold text-red-300">Data Pengajuan Tidak Ditemukan</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Data pengajuan tidak ditemukan. Pastikan Kode Tracing yang Anda masukkan sudah benar.
            </p>
          </div>
        </div>
      ) : (
        <div className="glass-card bg-[#071526]/90 p-10 rounded-3xl border border-white/10 text-center space-y-4 shadow-xl backdrop-blur-md animate-fadeIn">
          <div className="w-16 h-16 rounded-2xl bg-[#D4AF37]/15 border border-[#D4AF37]/30 flex items-center justify-center text-[#D4AF37] mx-auto">
            <Search className="w-8 h-8" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h3 className="text-base font-extrabold text-white">Lacak Status Pengajuan Kerja Sama</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Silakan masukkan Kode Tracing pengajuan Anda pada kolom di atas untuk memantau status progres.
            </p>
          </div>
        </div>
      )}



      {/* Global Document Viewer Modal for Live Tracking */}
      {previewDoc && (
        <DocumentViewerModal
          fileName={previewDoc.fileName}
          fileUrl={previewDoc.fileUrl}
          proposalId={previewDoc.proposalId}
          applicant={previewDoc.applicant}
          uploaderRole={previewDoc.uploaderRole}
          onClose={() => setPreviewDoc(null)}
        />
      )}

    </div>
  );
};
