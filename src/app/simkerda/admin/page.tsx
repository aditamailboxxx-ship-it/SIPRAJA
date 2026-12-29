'use client';

import { reportingYear } from '@/lib/dateUtils';
import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  Shield, 
  UserCheck, 
  FileText, 
  Search, 
  ArrowLeft, 
  Upload, 
  Download, 
  Eye, 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  SlidersHorizontal,
  FileCheck,
  Building,
  Calendar,
  Layers,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Users,
  Building2,
  Mail,
  Phone,
  MapPin,
  CheckSquare,
  XCircle,
  FileSearch,
  Send,
  AlertCircle,
  ExternalLink,
  Inbox,
  Pencil,
  Trash2,
  PlusCircle,
  Printer,
  X,
  LayoutDashboard,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  FolderKanban,
  Activity,
  MoreVertical,
  MoreHorizontal,
  FileEdit,
  Info
} from 'lucide-react';
import { SimkerdaNavbar } from '@/components/simkerda/Navbar';
import { AppFooter } from '@/components/layout/AppFooter';
import { DocumentViewerModal } from '@/components/simkerda/DocumentViewerModal';
import { SimkerdaRekapPdfModal } from '@/components/simkerda/SimkerdaRekapPdfModal';
import { AdminAnalyticsCharts } from '@/components/simkerda/AdminAnalyticsCharts';
import { OpdMultiSelect } from '@/components/simkerda/OpdMultiSelect';
import { SearchableOpdSelect } from '@/components/simkerda/SearchableOpdSelect';
import { SearchableSubProgramSelect } from '@/components/simkerda/SearchableSubProgramSelect';
import { getAvailableYearsUntilCurrent } from '@/lib/dateUtils';
import { 
  getSimkerdaSession, 
  isSuperAdminRole,
  isTkksdRole as checkIsTkksdRole,
  SimkerdaUser, 
  AppRole
} from '@/lib/simkerdaAuth';
import { 
  getSimkerdaProposals, 
  fetchProposalsFromSupabase,
  saveSimkerdaProposal,
  updateSimkerdaProposalStatus, 
  updateSimkerdaFileVerifications, 
  saveSimkerdaNaskahDetails,
  calculateEwsCategory,
  calculateExpiryStatus,
  getLatestProposalFile,
  formatRemainingExpiryTime,
  SimkerdaProposal,
  SimkerdaMonevDoc,
  getFileExtension,
  isPdfFormat,
  triggerFileDownload,
  BONTANG_OPD_LIST,
  BONTANG_PRIORITY_PROGRAMS,
  URUSAN_PEMERINTAHAN_LIST
} from '@/lib/simkerdaProposalStore';

const MONTH_NAMES_INDONESIA = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];
import { resolveFileToBlobUrl, saveFileBlob } from '@/lib/simkerdaFileStore';
import { saveNaskahFileToIndexedDB } from '@/lib/indexedDb';
import { supabase } from '@/lib/dbClient';

export default function AdminSimkerdaPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<SimkerdaUser | null>(null);
  const [isAccessDenied, setIsAccessDenied] = useState(false);

  const [activeAdminTab, setActiveAdminTab] = useState<'beranda' | 'verifikasi' | 'inventaris' | 'monev'>('beranda');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMonitoringMenuOpen, setIsMonitoringMenuOpen] = useState(true);

  // Proposal verification state
  const [proposals, setProposals] = useState<SimkerdaProposal[]>([]);
  const [selectedProposalToVerify, setSelectedProposalToVerify] = useState<SimkerdaProposal | null>(null);
  const [selectedOpdPengampu, setSelectedOpdPengampu] = useState<string>('Bagian Pemerintahan - SETDA');
  const [selectedOpdTerkait, setSelectedOpdTerkait] = useState<string[]>([]);
  const [adminNotesInput, setAdminNotesInput] = useState('');
  const [isSubmittingVerification, setIsSubmittingVerification] = useState(false);

  // Naskah details input state
  const [nomorNaskahInput, setNomorNaskahInput] = useState('');
  const [tanggalMulaiInput, setTanggalMulaiInput] = useState('');
  const [tanggalSelesaiInput, setTanggalSelesaiInput] = useState('');

  // Document Viewer Modal State
  const [previewFileName, setPreviewFileName] = useState<string | null>(null);
  const [previewApplicant, setPreviewApplicant] = useState<string | undefined>(undefined);

  // Modal Left Panel Selected File Preview
  const [modalActiveFile, setModalActiveFile] = useState<string>('');

  // Inventory filtering state (Main Category & Sub-Category Format)
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'KSDD' | 'KSDPK'>('all');
  const [selectedSubCategory, setSelectedSubCategory] = useState<'all' | 'KSB' | 'PKS' | 'SINERGI'>('all');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [selectedDocType, setSelectedDocType] = useState<string>('all');
  const [selectedExpiryStatus, setSelectedExpiryStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isPrintRekapOpen, setIsPrintRekapOpen] = useState(false);
  const [selectedDocForUpload, setSelectedDocForUpload] = useState<any | null>(null);
  const [signedFileName, setSignedFileName] = useState('');
  const [signedFile, setSignedFile] = useState<File | null>(null);

  // Action Dropdown State
  const [activeDropdownId, setActiveDropdownId] = useState<string | null>(null);

  // Kelola Naskah Modal State (Upload PDF or Google Drive Link)
  const [naskahAttachmentType, setNaskahAttachmentType] = useState<'upload' | 'link'>('upload');
  const [naskahDriveUrl, setNaskahDriveUrl] = useState<string>('');
  const [isSubmittingNaskah, setIsSubmittingNaskah] = useState<boolean>(false);

  // Monev Modal State (Multi-Dokumen Periodik)
  const [selectedProposalForMonev, setSelectedProposalForMonev] = useState<SimkerdaProposal | null>(null);
  const [monevList, setMonevList] = useState<SimkerdaMonevDoc[]>([]);
  const [isAddingNewMonev, setIsAddingNewMonev] = useState<boolean>(false);
  const [monevMonth, setMonevMonth] = useState<string>('Agustus');
  const [monevYear, setMonevYear] = useState<string | number>(reportingYear());
  const [monevCatatan, setMonevCatatan] = useState<string>('');
  const [monevAttachmentType, setMonevAttachmentType] = useState<'pdf' | 'drive'>('pdf');
  const [monevFile, setMonevFile] = useState<File | null>(null);
  const [monevDriveUrl, setMonevDriveUrl] = useState<string>('');
  const [isSubmittingMonev, setIsSubmittingMonev] = useState<boolean>(false);

  // Detail & Edit Metadata Modal State
  const [selectedDocForMetadata, setSelectedDocForMetadata] = useState<SimkerdaProposal | null>(null);
  const [metadataJudul, setMetadataJudul] = useState('');
  const [metadataPartner, setMetadataPartner] = useState('');
  const [metadataContactPerson, setMetadataContactPerson] = useState('');
  const [metadataPhone, setMetadataPhone] = useState('');
  const [metadataEmail, setMetadataEmail] = useState('');
  const [metadataOpd, setMetadataOpd] = useState('');
  const [metadataOpdTerkait, setMetadataOpdTerkait] = useState<string[]>([]);
  const [metadataPriorityCategory, setMetadataPriorityCategory] = useState('');
  const [metadataPrioritySub, setMetadataPrioritySub] = useState('');
  const [metadataUrusanList, setMetadataUrusanList] = useState<string[]>([]);
  const [metadataDescription, setMetadataDescription] = useState('');
  const [isSavingMetadata, setIsSavingMetadata] = useState(false);

  // Input Manual / Legacy Proposal Modal State
  const [isLegacyModalOpen, setIsLegacyModalOpen] = useState(false);
  const [legacyAttachmentType, setLegacyAttachmentType] = useState<'upload' | 'link'>('upload');
  const [legacyDriveUrl, setLegacyDriveUrl] = useState('');
  const [legacyForm, setLegacyForm] = useState({
    nomorNaskah: '',
    category: 'KSDPK' as 'KSDD' | 'KSDPK',
    docType: 'Perjanjian Kerja Sama (PKS)',
    judulKerjaSama: '',
    partnerName: '',
    opdPengampu: BONTANG_OPD_LIST[0] || 'Dinas Pemuda, Olahraga dan Pariwisata (Dispopar)',
    opdTerkait: [] as string[],
    priorityProgramCategory: BONTANG_PRIORITY_PROGRAMS[0].name,
    priorityProgramSub: BONTANG_PRIORITY_PROGRAMS[0].subPrograms[0],
    tanggalMulai: '',
    tanggalSelesai: '',
  });
  const [legacySignedFile, setLegacySignedFile] = useState<File | null>(null);
  const [selectedUrusanList, setSelectedUrusanList] = useState<string[]>([]);
  const [isSubmittingLegacy, setIsSubmittingLegacy] = useState(false);

  const toggleLegacyUrusan = (urusan: string) => {
    setSelectedUrusanList((prev) =>
      prev.includes(urusan)
        ? prev.filter((u) => u !== urusan)
        : [...prev, urusan]
    );
  };

  const selectAllLegacyUrusan = () => {
    setSelectedUrusanList([...URUSAN_PEMERINTAHAN_LIST]);
  };

  const clearAllLegacyUrusan = () => {
    setSelectedUrusanList([]);
  };

  const handleSaveLegacyProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!legacyForm.nomorNaskah || !legacyForm.judulKerjaSama || !legacyForm.partnerName) {
      alert('Mohon lengkapi seluruh kolom wajib (*): No. Naskah, Judul Kerja Sama, dan Nama Mitra!');
      return;
    }

    if (selectedUrusanList.length === 0) {
      alert('Peringatan: Silakan centang minimal 1 (satu) Fokus Urusan Pemerintahan Daerah.');
      return;
    }

    if (legacyAttachmentType === 'upload') {
      if (!legacySignedFile) {
        alert('Mohon pilih berkas PDF Naskah Resmi Signed TTD untuk diunggah!');
        return;
      }
    } else {
      if (!legacyDriveUrl.trim()) {
        alert('Mohon masukkan tautan / URL dokumen Google Drive atau Cloud Storage!');
        return;
      }
      try {
        const parsed = new URL(legacyDriveUrl.trim());
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          throw new Error('Invalid protocol');
        }
      } catch {
        alert('Format URL tidak valid. Pastikan tautan diawali dengan http:// atau https:// (contoh: https://drive.google.com/...)');
        return;
      }
    }

    setIsSubmittingLegacy(true);

    try {
      const year = legacyForm.tanggalMulai ? new Date(legacyForm.tanggalMulai).getFullYear() : 2024;
      const randNum = Math.floor(100 + Math.random() * 900);
      const ticketId = `${legacyForm.category}-${year}-${randNum}`;

      let docName = 'Naskah_Resmi_Signed_Cloud_Link.pdf';
      let docUrl = legacyDriveUrl.trim();

      // Jika memilih Upload Berkas PDF, simpan berkas ke IndexedDB & Local Blob Store
      if (legacyAttachmentType === 'upload' && legacySignedFile) {
        docName = legacySignedFile.name;
        
        // Simpan ke GovSphereSimkerdaDB (IndexedDB terstruktur)
        await saveNaskahFileToIndexedDB(ticketId, legacySignedFile);
        
        // Simpan ke key-based file blob store
        const fileKey = `legacy_signed_${ticketId}_${legacySignedFile.name}`;
        await saveFileBlob(fileKey, legacySignedFile);
        await saveFileBlob(`${ticketId}_finalSignedPdf`, legacySignedFile);
        await saveFileBlob(`${ticketId}_signedPdf`, legacySignedFile);
        await saveFileBlob(legacySignedFile.name, legacySignedFile);

        docUrl = URL.createObjectURL(legacySignedFile);
      }

      const newLegacyDoc: SimkerdaProposal = {
        id: ticketId,
        applicantInstitution: legacyForm.partnerName,
        contactPerson: 'Subag Kerjasama / Arsiparis',
        phone: '08123456789',
        email: 'arsip.kerjasama@bontangkota.go.id',
        category: legacyForm.category,
        docType: legacyForm.docType,
        judulKerjaSama: legacyForm.judulKerjaSama,
        description: `Arsip Naskah Kerja Sama Terbit Resmi No. ${legacyForm.nomorNaskah}`,
        submittedDate: legacyForm.tanggalMulai || new Date().toLocaleDateString('id-ID'),
        status: 'Disetujui / Siap Ttd',
        opd: legacyForm.opdPengampu,
        opdPengampu: legacyForm.opdPengampu,
        opdTerkait: legacyForm.opdTerkait,
        opd_terkait: legacyForm.opdTerkait,
        nomorNaskah: legacyForm.nomorNaskah,
        tanggalMulai: legacyForm.tanggalMulai,
        tanggalSelesai: legacyForm.tanggalSelesai,
        signedDate: legacyForm.tanggalMulai,
        validUntil: legacyForm.tanggalSelesai,
        priorityProgramCategory: legacyForm.priorityProgramCategory,
        priorityProgramSub: legacyForm.priorityProgramSub,
        urusan_list: selectedUrusanList,
        urusanList: selectedUrusanList,
        finalSignedPdf: docName,
        finalSignedPdfUrl: docUrl,
        driveUrl: legacyAttachmentType === 'link' ? docUrl : undefined,
        documentUrl: docUrl,
        attachmentMethod: legacyAttachmentType,
        isLegacyArsip: true,
        files: {
          suratPermohonan: docName,
          kakProposal: docName,
          draftNaskah: docName,
        },
        fileUrls: {
          signedPdf: docUrl,
          finalSignedPdf: docUrl,
          suratPermohonan: docUrl,
          kakProposal: docUrl,
        },
      };

      await saveSimkerdaProposal(newLegacyDoc);
      await refreshProposals();

      setIsLegacyModalOpen(false);
      setLegacySignedFile(null);
      setLegacyDriveUrl('');
      setLegacyAttachmentType('upload');
      setSelectedUrusanList([]);
      setLegacyForm({
        nomorNaskah: '',
        category: 'KSDPK',
        docType: 'Perjanjian Kerja Sama (PKS)',
        judulKerjaSama: '',
        partnerName: '',
        opdPengampu: BONTANG_OPD_LIST[0] || 'Dinas Pemuda, Olahraga dan Pariwisata (Dispopar)',
        opdTerkait: [],
        priorityProgramCategory: BONTANG_PRIORITY_PROGRAMS[0].name,
        priorityProgramSub: BONTANG_PRIORITY_PROGRAMS[0].subPrograms[0],
        tanggalMulai: '',
        tanggalSelesai: '',
      });

      alert(`✅ Arsip Naskah Resmi "${legacyForm.nomorNaskah}" berhasil di-input dan langsung aktif di Tabel Inventaris & EWS!`);
    } catch (err: any) {
      console.error('Detail Error Simpan:', err);
      alert(`Gagal menyimpan file arsip naskah: ${err?.message || 'Terjadi kesalahan sistem'}. Silakan coba lagi.`);
    } finally {
      setIsSubmittingLegacy(false);
    }
  };

  // Check if current user is TKKSD vs Super Admin
  const isTkksdRole = checkIsTkksdRole(currentUser?.role);
  const isSuperAdmin = isSuperAdminRole(currentUser?.role);

  const fetchAdminVerificationQueue = async () => {
    try {
      const { data, error } = await supabase
        .from('simkerda_proposals')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Gagal mengambil data verifikasi admin:', error);
        return;
      }

      if (data && Array.isArray(data)) {
        const mapped: SimkerdaProposal[] = data.map((row: any) => {
          const resolvedOpd = row.opd_pengampu || row.opdPengampu || row.opd || 'Bagian Pemerintahan SETDA Kota Bontang';
          return {
            id: row.id,
            user_id: row.user_id || row.userId || row.created_by_user_id,
            userId: row.user_id || row.userId || row.created_by_user_id,
            created_by_user_id: row.created_by_user_id || row.user_id || row.userId,
            applicantInstitution: row.applicant_institution || row.applicantInstitution || row.nama_mitra || '',
            contactPerson: row.contact_person || row.contactPerson || row.penanggung_jawab || '',
            phone: row.phone || row.telepon || '',
            email: row.email || '',
            category: row.category || row.kategori || 'KSDPK',
            docType: row.doc_type || row.docType || row.tipe_kerjasama || 'MoU',
            docFormat: row.doc_format || row.docFormat,
            subCategory: row.sub_category || row.subCategory,
            documentType: row.document_type || row.documentType,
            judulKerjaSama: row.judul_kerja_sama || row.judulKerjaSama || row.judul || row.title || '',
            description: row.description,
            submittedDate: row.submitted_date || row.submittedDate || new Date().toLocaleDateString('id-ID'),
            status: row.status || 'Menunggu Verifikasi Administrasi (Admin)',
            adminNotes: row.admin_notes || row.adminNotes || row.revision_notes,
            admin_notes: row.admin_notes || row.adminNotes || row.revision_notes,
            tkksdNotes: row.tkksd_notes || row.tkksdNotes,
            tkksdRecommendation: row.tkksd_recommendation || row.tkksdRecommendation,
            tkksdWorkflow: row.tkksd_workflow || row.tkksdWorkflow || {},
            internalMeeting: row.internal_meeting || row.internalMeeting,
            partnerMeeting: row.partner_meeting || row.partnerMeeting,
            fileVerifications: row.file_verifications || row.fileVerifications || {},
            files: row.files || {},
            fileUrls: row.file_urls || row.fileUrls || {},
            file_urls: row.file_urls || row.fileUrls || {},
            filePaths: row.file_paths || row.filePaths || {},
            file_paths: row.file_paths || row.filePaths || {},
            finalSignedPdf: row.final_signed_pdf || row.finalSignedPdf,
            finalSignedPdfUrl: row.final_signed_pdf_url || row.finalSignedPdfUrl,
            final_signed_pdf_url: row.final_signed_pdf_url || row.finalSignedPdfUrl,
            final_signed_pdf: row.final_signed_pdf || row.finalSignedPdf,
            ksbParentId: row.ksb_parent_id || row.ksbParentId,
            ksbParentTitle: row.ksb_parent_title || row.ksbParentTitle,
            manualKsbFile: row.manual_ksb_file || row.manualKsbFile,
            manualKsbExpiryDate: row.manual_ksb_expiry_date || row.manualKsbExpiryDate,
            isLegacyArsip: row.is_legacy_arsip ?? row.isLegacyArsip ?? false,
            opd: resolvedOpd,
            opdPengampu: resolvedOpd,
            opd_pengampu: resolvedOpd,
            opdTerkait: Array.isArray(row.opd_terkait) ? row.opd_terkait : (row.opd_terkait ? [row.opd_terkait] : []),
            opd_terkait: Array.isArray(row.opd_terkait) ? row.opd_terkait : (row.opd_terkait ? [row.opd_terkait] : []),
            nomorNaskah: row.nomor_naskah || row.nomorNaskah,
            nomor_registrasi: row.nomor_registrasi || row.nomorRegistrasi || (row.id && !row.id.includes('-') ? row.id : undefined),
            nomorRegistrasi: row.nomor_registrasi || row.nomorRegistrasi || (row.id && !row.id.includes('-') ? row.id : undefined),
            tanggalMulai: row.tanggal_mulai || row.tanggalMulai,
            tanggalSelesai: row.tanggal_selesai || row.tanggalSelesai,
            signedDate: row.signed_date || row.signedDate,
            validUntil: row.valid_until || row.validUntil,
            expiryStatus: row.expiry_status || row.expiryStatus,
            priorityProgramCategory: row.priority_program_category || row.priorityProgramCategory,
            priorityProgramSub: row.priority_program_sub || row.priorityProgramSub,
            urusanList: row.urusan_list || row.urusanList || row.fokus_urusan || row.urusan || [],
            urusan_list: row.urusan_list || row.urusanList || row.fokus_urusan || row.urusan || [],
            dokumen_monev: Array.isArray(row.dokumen_monev) ? row.dokumen_monev : (typeof row.dokumen_monev === 'string' ? (() => { try { return JSON.parse(row.dokumen_monev); } catch { return []; } })() : (row.dokumenMonev || [])),
          };
        });
        setProposals(mapped);
      }
    } catch (err) {
      console.error('Exception fetchAdminVerificationQueue:', err);
    }
  };

  // RBAC Guard Check & Load Data (with Live Event Listeners)
  useEffect(() => {
    document.title = 'SIMKERDA Admin | SIPRAJA by Setda Bontang';
    const session = getSimkerdaSession();
    setCurrentUser(session);

    const loadData = () => {
      setProposals(getSimkerdaProposals());
      fetchAdminVerificationQueue();
    };

    if (session?.role === 'TAMU') {
      setIsAccessDenied(true);
    } else {
      loadData();

      // AUTO-TRIGGER & BUKA TKKSD REVIEW MODAL FOR ALL TKKSD ACCOUNTS
      const isTkksd = checkIsTkksdRole(session?.role);

      if (isTkksd) {
        setActiveAdminTab('verifikasi');
        const allProps = getSimkerdaProposals();
        if (allProps.length > 0) {
          const pendingForTkksd = allProps.find(p =>
            p.status.includes('TKKSD') || p.status.includes('Pembahasan') || p.status.includes('Verifikasi') || p.status.includes('Diteruskan')
          ) || allProps[0];

          setSelectedProposalToVerify(pendingForTkksd);
          setModalActiveFile(pendingForTkksd.files.suratPermohonan);
        }
      }
    }

    // Auto re-render table when proposals change or tab comes into focus
    window.addEventListener('simkerda_db_updated', loadData);
    window.addEventListener('storage', loadData);
    window.addEventListener('focus', loadData);

    return () => {
      window.removeEventListener('simkerda_db_updated', loadData);
      window.removeEventListener('storage', loadData);
      window.removeEventListener('focus', loadData);
    };
  }, []);

  const refreshProposals = async () => {
    try {
      await fetchAdminVerificationQueue();
    } catch (err) {
      console.error("Gagal me-refresh proposals dari Supabase:", err);
    }
  };


  // Trigger File Preview Modal
  const [previewFileUrl, setPreviewFileUrl] = useState<string | undefined>(undefined);
  const [previewProposalId, setPreviewProposalId] = useState<string | undefined>(undefined);
  const [previewUploaderRole, setPreviewUploaderRole] = useState<string | undefined>(undefined);
  const [previewUploadDate, setPreviewUploadDate] = useState<string | undefined>(undefined);

  const handleOpenFilePreview = (
    docKeyOrFileName?: string,
    docLabelOrApplicant?: string,
    customProposalOrFileUrl?: any,
    uploaderRole?: string,
    uploadDate?: string,
    proposalId?: string
  ) => {
    // If called with (fileName, applicant, fileUrl, uploaderRole, uploadDate, proposalId)
    if (typeof customProposalOrFileUrl === 'string' || proposalId) {
      const cleanName = docKeyOrFileName || 'dokumen.pdf';
      const rawUrl = customProposalOrFileUrl || '';
      setPreviewFileName(cleanName);
      setPreviewFileUrl(rawUrl || '');
      setPreviewProposalId(proposalId || undefined);
      setPreviewApplicant(docLabelOrApplicant || 'Mitra');
      setPreviewUploaderRole(uploaderRole || 'Mitra / Pemohon');
      setPreviewUploadDate(uploadDate || new Date().toISOString().split('T')[0]);
      return;
    }

    const docKey = docKeyOrFileName || 'suratPermohonan';
    const docLabel = docLabelOrApplicant || 'Dokumen';
    const prop: SimkerdaProposal | null = customProposalOrFileUrl || selectedProposalToVerify;
    if (!prop) return;

    // 1. Ambil URL/Data URI asli dari berbagai kemungkinan key
    const urls: Record<string, any> = { ...prop.filePaths, ...prop.file_paths, ...prop.fileUrls, ...prop.file_urls };
    const files: Record<string, any> = (prop.files as any) || {};
    
    const rawUrl = 
      urls[docKey] || 
      urls[docKey.replace(/([A-Z])/g, '_$1').toLowerCase()] ||
      (docKey === 'suratPermohonan' && (urls['suratPermohonan'] || urls['surat_permohonan'])) ||
      (docKey === 'kakProposal' && (urls['kakProposal'] || urls['proposal'] || urls['kak_proposal'])) ||
      (docKey === 'draftNaskah' && (urls['draftNaskah'] || urls['draft_naskah'])) ||
      (docKey === 'profilInstansi' && (urls['profilInstansi'] || urls['profil_instansi']));

    const fileName = 
      files[docKey] || 
      files[docKey.replace(/([A-Z])/g, '_$1').toLowerCase()] || 
      `${docLabel}.pdf`;

    setPreviewFileName(fileName);
    setPreviewFileUrl(rawUrl || '');
    setPreviewApplicant((prop as any).applicant_institution || prop.applicantInstitution || 'Mitra');
    setPreviewUploaderRole('Mitra / Pemohon');
    setPreviewUploadDate(new Date().toISOString().split('T')[0]);
    setPreviewProposalId(prop.id);
  };

  const handleViewDocument = handleOpenFilePreview;

  // Unified View / Download / Open Drive Link Handler for Table Actions
  const handleViewOrDownloadNaskah = (doc: any) => {
    const raw = doc.rawProposal || doc;
    const latest = getLatestProposalFile(raw);
    const driveUrl = raw.driveUrl || raw.drive_url;
    const docUrl = raw.documentUrl || raw.document_url || latest.fileUrl;
    const isExternal = Boolean(
      driveUrl ||
      latest.isExternalLink ||
      (docUrl && (docUrl.startsWith('http://') || docUrl.startsWith('https://')) && !docUrl.includes('/storage/v1/object/'))
    );
    const targetUrl = driveUrl || docUrl;

    if (isExternal && targetUrl) {
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    if (latest.fileName || raw.finalSignedPdf || raw.final_signed_pdf || docUrl || latest.fileUrl) {
      handleOpenFilePreview(
        latest.fileName || raw.finalSignedPdf || `${doc.id}_Naskah_Resmi.pdf`,
        doc.partner || raw.applicantInstitution || 'Mitra',
        docUrl || latest.fileUrl,
        latest.uploaderRole || 'Super Admin SETDA (Naskah Resmi)',
        latest.uploadDate || new Date().toISOString().split('T')[0],
        doc.id
      );
      return;
    }

    alert('Dokumen naskah belum diunggah/diatur.');
  };

  // Metadata Modal Open & Save Handlers
  const handleOpenMetadataModal = (doc: any) => {
    const raw: SimkerdaProposal = doc.rawProposal || doc;
    setSelectedDocForMetadata(raw);
    setMetadataJudul(raw.judulKerjaSama || doc.title || '');
    setMetadataPartner(raw.applicantInstitution || doc.partner || '');
    setMetadataContactPerson(raw.contactPerson || '');
    setMetadataPhone(raw.phone || '');
    setMetadataEmail(raw.email || '');
    setMetadataOpd(raw.opdPengampu || raw.opd || doc.opd || BONTANG_OPD_LIST[0]);
    setMetadataOpdTerkait(raw.opdTerkait || raw.opd_terkait || []);

    const progCat = raw.priorityProgramCategory || BONTANG_PRIORITY_PROGRAMS[0].name;
    setMetadataPriorityCategory(progCat);
    const catObj = BONTANG_PRIORITY_PROGRAMS.find(p => p.name === progCat) || BONTANG_PRIORITY_PROGRAMS[0];
    setMetadataPrioritySub(raw.priorityProgramSub || (catObj ? catObj.subPrograms[0] : ''));
    setMetadataDescription(raw.description || '');

    const rawUrusan = raw.urusan_list || raw.urusanList || [];
    let initialUrusanList: string[] = [];
    if (Array.isArray(rawUrusan)) {
      initialUrusanList = rawUrusan;
    } else if (typeof rawUrusan === 'string') {
      try {
        const parsed = JSON.parse(rawUrusan);
        initialUrusanList = Array.isArray(parsed) ? parsed : [rawUrusan];
      } catch {
        initialUrusanList = [rawUrusan];
      }
    }
    setMetadataUrusanList(initialUrusanList);
  };

  const toggleMetadataUrusan = (urusan: string) => {
    setMetadataUrusanList((prev) =>
      prev.includes(urusan)
        ? prev.filter((u) => u !== urusan)
        : [...prev, urusan]
    );
  };

  const selectAllMetadataUrusan = () => {
    setMetadataUrusanList([...URUSAN_PEMERINTAHAN_LIST]);
  };

  const clearAllMetadataUrusan = () => {
    setMetadataUrusanList([]);
  };

  const handleMetadataCategoryChange = (categoryName: string) => {
    setMetadataPriorityCategory(categoryName);
    const cat = BONTANG_PRIORITY_PROGRAMS.find(p => p.name === categoryName);
    if (cat && cat.subPrograms.length > 0) {
      setMetadataPrioritySub(cat.subPrograms[0]);
    } else {
      setMetadataPrioritySub('');
    }
  };

  const handleSaveMetadata = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDocForMetadata) return;

    if (metadataUrusanList.length === 0) {
      alert('Peringatan: Silakan centang minimal 1 (satu) Fokus Urusan Pemerintahan Daerah.');
      return;
    }

    setIsSavingMetadata(true);
    try {
      const updatedProp: SimkerdaProposal = {
        ...selectedDocForMetadata,
        judulKerjaSama: metadataJudul,
        applicantInstitution: metadataPartner,
        contactPerson: metadataContactPerson,
        phone: metadataPhone,
        email: metadataEmail,
        opd: metadataOpd,
        opdPengampu: metadataOpd,
        opdTerkait: metadataOpdTerkait,
        opd_terkait: metadataOpdTerkait,
        priorityProgramCategory: metadataPriorityCategory,
        priorityProgramSub: metadataPrioritySub,
        urusan_list: metadataUrusanList,
        urusanList: metadataUrusanList,
        description: metadataDescription,
      };

      await saveSimkerdaProposal(updatedProp);
      await refreshProposals();
      alert(`✅ Metadata kerja sama untuk tiket "${selectedDocForMetadata.id}" dan fokus urusan berhasil diperbarui!`);
      setSelectedDocForMetadata(null);
    } catch (err: any) {
      console.error('Error updating metadata:', err);
      alert(`Gagal memperbarui metadata: ${err?.message || 'Terjadi kesalahan sistem'}`);
    } finally {
      setIsSavingMetadata(false);
    }
  };

  // Monev Modal Open & Multi-Dokumen Save & Delete Handlers
  const handleOpenMonevModal = (prop: SimkerdaProposal | any) => {
    const raw: SimkerdaProposal = prop.rawProposal || prop;
    setSelectedProposalForMonev(raw);
    const existingList: SimkerdaMonevDoc[] = (raw.dokumen_monev && Array.isArray(raw.dokumen_monev))
      ? raw.dokumen_monev
      : (raw.dokumenMonev && Array.isArray(raw.dokumenMonev))
      ? raw.dokumenMonev
      : (typeof raw.dokumen_monev === 'string'
      ? (() => { try { return JSON.parse(raw.dokumen_monev); } catch { return []; } })()
      : []);

    setMonevList(existingList);
    setIsAddingNewMonev(false);
    const currMonth = new Date().getMonth();
    setMonevMonth(MONTH_NAMES_INDONESIA[currMonth] || 'Agustus');
    setMonevYear(String(reportingYear()));
    setMonevCatatan('');
    setMonevAttachmentType('pdf');
    setMonevFile(null);
    setMonevDriveUrl('');
  };

  const handleSaveNewMonev = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedProposalForMonev) return;

    if (monevAttachmentType === 'pdf') {
      if (!monevFile) {
        alert('Mohon pilih berkas PDF Laporan Monev untuk diunggah!');
        return;
      }
    } else {
      if (!monevDriveUrl.trim()) {
        alert('Mohon masukkan tautan URL Google Drive atau Cloud Storage!');
        return;
      }
      try {
        const parsed = new URL(monevDriveUrl.trim());
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          throw new Error('Invalid protocol');
        }
      } catch {
        alert('Format URL tidak valid. Pastikan tautan diawali dengan http:// atau https://');
        return;
      }
    }

    setIsSubmittingMonev(true);

    try {
      let fileUrl = monevAttachmentType === 'pdf' ? '' : monevDriveUrl.trim();
      let fileName = monevFile ? monevFile.name : 'Dokumen_Monev_Cloud.pdf';

      if (monevAttachmentType === 'pdf' && monevFile) {
        fileName = monevFile.name;
        const fileKey = `monev_${selectedProposalForMonev.id}_${Date.now()}_${monevFile.name}`;

        await saveNaskahFileToIndexedDB(fileKey, monevFile);
        await saveFileBlob(fileKey, monevFile);
        fileUrl = URL.createObjectURL(monevFile);

        try {
          const filePath = `monev/${selectedProposalForMonev.id}_${Date.now()}_${monevFile.name.replace(/\s+/g, '_')}`;
          const { error: upErr } = await supabase.storage.from('simkerda-documents').upload(filePath, monevFile, { upsert: true });
          if (!upErr) {
            // Bucket 'simkerda-documents' sudah tidak public lagi — gunakan
            // signed URL (berlaku lama) alih-alih getPublicUrl().
            const { data: signedData } = await supabase.storage
              .from('simkerda-documents')
              .createSignedUrl(filePath, 900); // 15 menit
            if (signedData?.signedUrl) fileUrl = signedData.signedUrl;
          }
        } catch (storageErr) {
          console.warn('Supabase storage upload note:', storageErr);
        }
      }

      const newItem: SimkerdaMonevDoc = {
        id: `monev-${Date.now()}`,
        bulan: monevMonth,
        tahun: String(monevYear),
        catatan: monevCatatan.trim() || undefined,
        attachment_method: monevAttachmentType,
        file_name: fileName,
        file_url: monevAttachmentType === 'pdf' ? fileUrl : undefined,
        drive_url: monevAttachmentType === 'drive' ? monevDriveUrl.trim() : undefined,
        uploaded_at: new Date().toISOString(),
      };

      const updatedList = [...monevList, newItem];

      const updatedProp: SimkerdaProposal = {
        ...selectedProposalForMonev,
        dokumen_monev: updatedList,
        dokumenMonev: updatedList,
      };

      await saveSimkerdaProposal(updatedProp);

      try {
        const { error } = await supabase
          .from('simkerda_proposals')
          .update({
            dokumen_monev: updatedList,
            updated_at: new Date().toISOString(),
          })
          .eq('id', selectedProposalForMonev.id);

        if (error) {
          console.warn('Supabase save note:', error.message);
        }
      } catch (err) {
        console.warn('Supabase direct update error:', err);
      }

      setMonevList(updatedList);
      setSelectedProposalForMonev(updatedProp);
      setIsAddingNewMonev(false);
      setMonevCatatan('');
      setMonevFile(null);
      setMonevDriveUrl('');
      await refreshProposals();
      alert('✅ Dokumen Monev periode berhasil ditambahkan!');
    } catch (err: any) {
      console.error('Error saving monev:', err);
      alert(`Gagal menyimpan dokumen monev: ${err?.message || 'Terjadi kesalahan sistem'}`);
    } finally {
      setIsSubmittingMonev(false);
    }
  };

  const handleDeleteMonevItem = async (indexToDelete: number) => {
    if (!selectedProposalForMonev) return;
    if (!confirm('Apakah Anda yakin ingin menghapus berkas monev periode ini?')) return;

    try {
      const updatedList = monevList.filter((_, idx) => idx !== indexToDelete);

      const updatedProp: SimkerdaProposal = {
        ...selectedProposalForMonev,
        dokumen_monev: updatedList,
        dokumenMonev: updatedList,
      };

      await saveSimkerdaProposal(updatedProp);

      try {
        const { error } = await supabase
          .from('simkerda_proposals')
          .update({
            dokumen_monev: updatedList,
            updated_at: new Date().toISOString(),
          })
          .eq('id', selectedProposalForMonev.id);

        if (error) {
          console.warn('Supabase delete note:', error.message);
        }
      } catch (err) {
        console.warn('Supabase direct update error:', err);
      }

      setMonevList(updatedList);
      setSelectedProposalForMonev(updatedProp);
      await refreshProposals();
    } catch (err: any) {
      console.error('Error deleting monev:', err);
      alert('Gagal menghapus dokumen monev.');
    }
  };

  // Close Action Dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = () => {
      setActiveDropdownId(null);
    };
    window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, []);

  // Admin Verification States & Cascading Dropdown States for 7 Bontang Priority Programs
  const [selectedProgramCategory, setSelectedProgramCategory] = useState<string>(BONTANG_PRIORITY_PROGRAMS[0].name);
  const [selectedProgramSub, setSelectedProgramSub] = useState<string>(BONTANG_PRIORITY_PROGRAMS[0].subPrograms[0]);
  const [priorityProgramFilter, setPriorityProgramFilter] = useState<string>('all');

  const handleProgramCategoryChange = (categoryName: string) => {
    setSelectedProgramCategory(categoryName);
    const cat = BONTANG_PRIORITY_PROGRAMS.find(p => p.name === categoryName);
    if (cat && cat.subPrograms.length > 0) {
      setSelectedProgramSub(cat.subPrograms[0]);
    } else {
      setSelectedProgramSub('');
    }
  };

  const [fileCheckStates, setFileCheckStates] = useState<{
    suratPermohonan: { status: 'Sesuai' | 'Perlu Revisi'; note: string };
    kakProposal: { status: 'Sesuai' | 'Perlu Revisi'; note: string };
    draftNaskah: { status: 'Sesuai' | 'Perlu Revisi'; note: string };
  }>({
    suratPermohonan: { status: 'Sesuai', note: '' },
    kakProposal: { status: 'Sesuai', note: '' },
    draftNaskah: { status: 'Sesuai', note: '' },
  });

  // TKKSD 3-Stage Review Modal Tabs & Inputs
  const [tkksdReviewTab, setTkksdReviewTab] = useState<'internal' | 'bersama' | 'rekomendasi'>('internal');
  const [draftInternalFile, setDraftInternalFile] = useState<File | null>(null);
  const [tkksdCatatanHukum, setTkksdCatatanHukum] = useState('Ditinjau dari aspek Permendagri 22/2020, klausa draft naskah telah memenuhi ketentuan legalitas.');
  const [tkksdCatatanBapperida, setTkksdCatatanBapperida] = useState('Substansi program selaras dengan dokumen RPJMD & Prioritas Pembangunan Kota Bontang '+reportingYear()+'.');
  const [tkksdCatatanInspektorat, setTkksdCatatanInspektorat] = useState('Risiko pembiayaan dan hak kewajiban berada dalam batas wajar dan aman.');
  const [baMeetingDate, setBaMeetingDate] = useState('');
  const [baMeetingLocation, setBaMeetingLocation] = useState('Ruang Rapat Bagian Pemerintahan SETDA Kota Bontang');
  const [baNotesInput, setBaNotesInput] = useState('Disepakati draf naskah KSB/PKS dengan penyesuaian hak kewajiban OPD pengampu.');
  const [baFileUploaded, setBaFileUploaded] = useState<File | null>(null);

  useEffect(() => {
    if (selectedProposalToVerify) {
      setAdminNotesInput(selectedProposalToVerify.adminNotes || '');
      setSelectedOpdPengampu(selectedProposalToVerify.opdPengampu || selectedProposalToVerify.opd || 'Bagian Pemerintahan - SETDA');
      setSelectedOpdTerkait(selectedProposalToVerify.opdTerkait || selectedProposalToVerify.opd_terkait || []);

      // Populate Cascading Dropdown from Proposal Data or Defaults
      const existingCat = selectedProposalToVerify.priorityProgramCategory || BONTANG_PRIORITY_PROGRAMS[0].name;
      setSelectedProgramCategory(existingCat);
      const catObj = BONTANG_PRIORITY_PROGRAMS.find(p => p.name === existingCat) || BONTANG_PRIORITY_PROGRAMS[0];
      const existingSub = selectedProposalToVerify.priorityProgramSub || (catObj ? catObj.subPrograms[0] : '');
      setSelectedProgramSub(existingSub);

      const existing = selectedProposalToVerify.fileVerifications || {};
      setFileCheckStates({
        suratPermohonan: {
          status: existing.suratPermohonan?.status === 'Perlu Revisi' ? 'Perlu Revisi' : 'Sesuai',
          note: existing.suratPermohonan?.note || '',
        },
        kakProposal: {
          status: existing.kakProposal?.status === 'Perlu Revisi' ? 'Perlu Revisi' : 'Sesuai',
          note: existing.kakProposal?.note || '',
        },
        draftNaskah: {
          status: existing.draftNaskah?.status === 'Perlu Revisi' ? 'Perlu Revisi' : 'Sesuai',
          note: existing.draftNaskah?.note || '',
        },
      });
    }
  }, [selectedProposalToVerify]);

  const hasRevisionsNeeded = Object.values(fileCheckStates).some(item => item.status === 'Perlu Revisi');

  // Admin Verification Actions
  const handlePassToTkksd = async (id: string) => {
    if (hasRevisionsNeeded) {
      alert('⚠️ Terdapat dokumen yang ditandai "❌ Perlu Revisi". Mohon klik "🔴 Kembalikan ke Mitra untuk Revisi" atau ubah seluruh status dokumen menjadi "✅ Sesuai".');
      return;
    }
    const notes = adminNotesInput || 'Berkas fisik & administrasi dinyatakan LENGKAP. Diteruskan ke TKKSD.';
    
    setIsSubmittingVerification(true);
    try {
      const updatePayload: Record<string, any> = {
        status: 'Dalam Pembahasan TKKSD',
        opd_pengampu: selectedOpdPengampu,
        opd: selectedOpdPengampu,
        opd_terkait: Array.isArray(selectedOpdTerkait) ? selectedOpdTerkait : [],
        priority_program_category: selectedProgramCategory,
        priority_program_sub: selectedProgramSub,
        admin_notes: notes,
        file_verifications: fileCheckStates,
        updated_at: new Date().toISOString()
      };

      // 1. Direct update to Supabase with error check
      const { error: updateError } = await supabase
        .from('simkerda_proposals')
        .update(updatePayload)
        .or(`id.eq.${id},nomor_registrasi.eq.${id}`);

      if (updateError) {
        console.error('Error saat update ke Supabase:', updateError);
        alert(`❌ Gagal meneruskan ke TKKSD: ${updateError.message}`);
        return;
      }

      // 2. Also sync local store cache
      updateSimkerdaFileVerifications(
        id,
        fileCheckStates,
        notes,
        selectedOpdPengampu,
        undefined,
        selectedProgramCategory,
        selectedProgramSub,
        selectedOpdTerkait
      );
      await updateSimkerdaProposalStatus(
        id,
        'Dalam Pembahasan TKKSD',
        notes,
        undefined,
        selectedOpdPengampu,
        selectedProgramCategory,
        selectedProgramSub,
        selectedOpdTerkait
      );

      // 3. Fetch fresh data from Supabase & close modal
      await refreshProposals();
      setSelectedProposalToVerify(null);
      setAdminNotesInput('');
      alert(`✅ Permohonan ${id} berhasil diteruskan ke Tim TKKSD dengan Perangkat Daerah (OPD) Pengampu: "${selectedOpdPengampu}" dan Keterkaitan Program: "${selectedProgramCategory} - ${selectedProgramSub}"!`);
    } catch (err: any) {
      console.error('Unexpected error during handlePassToTkksd:', err);
      alert(`❌ Terjadi kesalahan: ${err?.message || 'Gagal memproses permohonan'}`);
    } finally {
      setIsSubmittingVerification(false);
    }
  };

  const handleRequestAdminRevision = async (id: string) => {
    const notes = adminNotesInput || 'Mohon melengkapi berkas perbaikan sesuai rincian catatan revisi spesifik masing-masing dokumen.';
    
    setIsSubmittingVerification(true);
    try {
      const updatePayload: Record<string, any> = {
        status: 'Perlu Revisi Administrasi',
        opd_pengampu: selectedOpdPengampu,
        opd: selectedOpdPengampu,
        opd_terkait: Array.isArray(selectedOpdTerkait) ? selectedOpdTerkait : [],
        priority_program_category: selectedProgramCategory,
        priority_program_sub: selectedProgramSub,
        admin_notes: notes,
        file_verifications: fileCheckStates,
        updated_at: new Date().toISOString()
      };

      // 1. Direct update to Supabase with error check
      const { error: updateError } = await supabase
        .from('simkerda_proposals')
        .update(updatePayload)
        .or(`id.eq.${id},nomor_registrasi.eq.${id}`);

      if (updateError) {
        console.error('Error saat update revisi ke Supabase:', updateError);
        alert(`❌ Gagal mengembalikan ke Mitra: ${updateError.message}`);
        return;
      }

      // 2. Also sync local store cache
      updateSimkerdaFileVerifications(
        id, 
        fileCheckStates, 
        notes,
        selectedOpdPengampu,
        undefined,
        selectedProgramCategory,
        selectedProgramSub,
        selectedOpdTerkait
      );
      await updateSimkerdaProposalStatus(
        id,
        'Perlu Revisi Administrasi',
        notes,
        undefined,
        selectedOpdPengampu,
        selectedProgramCategory,
        selectedProgramSub,
        selectedOpdTerkait
      );

      // 3. Fetch fresh data from Supabase & close modal
      await refreshProposals();
      setSelectedProposalToVerify(null);
      setAdminNotesInput('');
      alert(`🔴 Permohonan ${id} telah dikembalikan ke Pemohon/Mitra dengan rincian catatan revisi spesifik per-dokumen yang wajib diunggah ulang.`);
    } catch (err: any) {
      console.error('Unexpected error during handleRequestAdminRevision:', err);
      alert(`❌ Terjadi kesalahan: ${err?.message || 'Gagal memproses permohonan'}`);
    } finally {
      setIsSubmittingVerification(false);
    }
  };

  // Filter proposals needing admin verification
  const pendingAdminProposals = proposals.filter((p) => {
    const s = (p.status || '').toUpperCase();
    return (
      s.includes('VERIFIKASI') ||
      s.includes('MENUNGGU') ||
      s.includes('SUBMITTED') ||
      s.includes('PENDING') ||
      s.includes('REVISI') ||
      s === 'MENUNGGU_VERIFIKASI_ADMIN' ||
      p.status === 'Menunggu Verifikasi Administrasi (Admin)' || 
      (p.status as string) === 'SUBMITTED' || 
      (p.status as string) === 'Pending Admin'
    );
  });

  // Filter approved/active documents & proposals submitted by TKKSD to Super Admin for inventory & registration
  const approvedInventory = proposals
    .filter((p) => {
      const statusStr = p.status as string;
      return (
        statusStr === 'Disetujui / Siap Ttd' || 
        statusStr === 'Disetujui / Terbit Resmi' ||
        statusStr === 'Dalam Proses Penandatanganan Pimpinan & Registrasi' ||
        statusStr === 'Proses Penandatanganan & Registrasi' ||
        (p as any).isSentToSuperAdmin === true ||
        (p.tkksdWorkflow as any)?.isSentToSuperAdmin === true ||
        (p.tkksdWorkflow as any)?.stage3Done === true ||
        Boolean(p.tanggalSelesai || p.validUntil || p.nomorNaskah)
      );
    })
    .map((p) => {
      const computedExpiryStatus = calculateEwsCategory(p.tanggalSelesai || p.validUntil);

      let badgeStyle = 'bg-slate-500/20 text-slate-300 border-slate-500/40';
      if (computedExpiryStatus === 'Kadaluarsa') {
        badgeStyle = 'bg-red-500/20 text-red-300 border-red-500/40';
      } else if (computedExpiryStatus === '< 3 Bulan') {
        badgeStyle = 'bg-orange-500/20 text-orange-300 border-orange-500/40';
      } else if (computedExpiryStatus === '3 - 6 Bulan') {
        badgeStyle = 'bg-amber-500/20 text-amber-300 border-amber-500/40';
      } else if (computedExpiryStatus === '> 6 Bulan s.d 1 Tahun') {
        badgeStyle = 'bg-blue-500/20 text-blue-300 border-blue-500/40';
      } else if (computedExpiryStatus === '> 1 Tahun s.d 2 Tahun') {
        badgeStyle = 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
      } else if (computedExpiryStatus === '> 2 Tahun') {
        badgeStyle = 'bg-teal-500/20 text-teal-300 border-teal-500/40';
      }

      return {
        id: p.id,
        title: p.judulKerjaSama || p.description || `Kerja Sama ${p.applicantInstitution}`,
        partner: p.applicantInstitution,
        opd: p.opdPengampu || p.opd || 'Bagian Pemerintahan Kota Bontang',
        category: p.category,
        docType: p.docType,
        nomorNaskah: p.nomorNaskah,
        tanggalMulai: p.tanggalMulai || p.signedDate,
        tanggalSelesai: p.tanggalSelesai || p.validUntil,
        signedDate: p.tanggalMulai || p.signedDate || '-',
        validUntil: p.tanggalSelesai || p.validUntil || '-',
        expiryStatus: computedExpiryStatus,
        badgeStyle,
        hasSignedPdf: true,
        rawProposal: p
      };
    });

  // Strict Monev Inventory: Hanya menampilkan naskah resmi yang telah selesai/terbit dan memiliki nomor naskah resmi
  const monevInventory = approvedInventory.filter((doc) => {
    const raw = doc.rawProposal;
    const hasNomor = Boolean(doc.nomorNaskah && doc.nomorNaskah.trim() !== '');
    const isCompleted = raw.status === 'Disetujui / Selesai' || raw.status === 'Disetujui / Terbit Resmi' || raw.status === 'Disetujui / Siap Ttd';
    return hasNomor || isCompleted;
  });

  // Admin Profile
  const adminUser = {
    name: currentUser?.name || 'Admin',
    role: 'Bagian Pemerintahan Kota Bontang',
    nip: currentUser?.nip || '-',
    office: 'Sekretariat Daerah Kota Bontang',
  };

  // DYNAMIC Stat Cards Masa Berlaku Interval (Early Warning System)
  const expiryStatCards = [
    { key: 'Kadaluarsa', label: 'Kadaluarsa / Mati', count: approvedInventory.filter(d => d.expiryStatus === 'Kadaluarsa').length, iconColor: 'text-red-400', badgeStyle: 'bg-red-500/20 text-red-300 border-red-500/40' },
    { key: '< 3 Bulan', label: 'Kritis (< 3 Bulan)', count: approvedInventory.filter(d => d.expiryStatus === '< 3 Bulan').length, iconColor: 'text-orange-400', badgeStyle: 'bg-orange-500/20 text-orange-300 border-orange-500/40' },
    { key: '3 - 6 Bulan', label: 'Waspada (3 - 6 Bulan)', count: approvedInventory.filter(d => d.expiryStatus === '3 - 6 Bulan').length, iconColor: 'text-amber-400', badgeStyle: 'bg-amber-500/20 text-amber-300 border-amber-500/40' },
    { key: '> 6 Bulan s.d 1 Tahun', label: 'Perencanaan (> 6B - 1Th)', count: approvedInventory.filter(d => d.expiryStatus === '> 6 Bulan s.d 1 Tahun').length, iconColor: 'text-blue-400', badgeStyle: 'bg-blue-500/20 text-blue-300 border-blue-500/40' },
    { key: '> 1 Tahun s.d 2 Tahun', label: 'Aktif Sedang (1Th - 2Th)', count: approvedInventory.filter(d => d.expiryStatus === '> 1 Tahun s.d 2 Tahun').length, iconColor: 'text-emerald-400', badgeStyle: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' },
    { key: '> 2 Tahun', label: 'Aktif Panjang (> 2 Tahun)', count: approvedInventory.filter(d => d.expiryStatus === '> 2 Tahun').length, iconColor: 'text-teal-400', badgeStyle: 'bg-teal-500/20 text-teal-300 border-teal-500/40' },
  ];

  // DYNAMIC Stat Cards Jenis Produk Hukum / Dokumen (Strict Tamu Dropdown Value Matching)
  const ksbCount = approvedInventory.filter((item) => {
    const val = String((item as any).subCategory || (item as any).documentType || item.docType || (item.rawProposal as any)?.subCategory || (item.rawProposal as any)?.documentType || '');
    return val.includes('KSB') || val.startsWith('1.');
  }).length;

  const pksCount = approvedInventory.filter((item) => {
    const val = String((item as any).subCategory || (item as any).documentType || item.docType || (item.rawProposal as any)?.subCategory || (item.rawProposal as any)?.documentType || '');
    return val.includes('PKS') || val.startsWith('2.');
  }).length;

  const sinergiCount = approvedInventory.filter((item) => {
    const val = String((item as any).subCategory || (item as any).documentType || item.docType || (item.rawProposal as any)?.subCategory || (item.rawProposal as any)?.documentType || '');
    return val.includes('SINERGI') || val.includes('Sinergi') || val.startsWith('3.');
  }).length;

  const docTypeStatCards = [
    { key: 'Kesepakatan Bersama (KSB)', badge: 'Kesepakatan Bersama (KSB)', count: ksbCount, desc: 'Nota kesepahaman pimpinan (MoU)' },
    { key: 'Perjanjian Kerja Sama (PKS)', badge: 'Perjanjian Kerja Sama (PKS)', count: pksCount, desc: 'Perjanjian operasional teknis OPD' },
    { key: 'Nota Kesepakatan dan Rencana Kerja', badge: 'Nota Kesepakatan & Sinergi', count: sinergiCount, desc: 'Kemitraan investasi & CSR pembangunan daerah' },
  ];

  // Dynamic Available Years for Inventory Year Filter
  const availableYears = useMemo(() => {
    const yearSet = new Set<string>();
    
    // Default descending standard years (e.g. 2026, 2025, 2024, 2023, 2022, 2021, 2020)
    const stdYears = getAvailableYearsUntilCurrent(2020);
    stdYears.forEach((y) => yearSet.add(String(y)));

    // Dynamic extraction from current approved inventory records
    approvedInventory.forEach((doc) => {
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

  // Filtering Logic for Inventory (Main Category & Sub-Category Format)
  const filteredInventory = approvedInventory.filter((doc) => {
    // 1. Main Category filter (KSDD / KSDPK)
    const matchesCategory = selectedCategory === 'all' || doc.category === selectedCategory || (doc.category === 'SINERGI' && selectedCategory === 'KSDPK');

    // 2. Sub-Category / Legal Format filter (KSB / PKS / Sinergi)
    let matchesSubCategory = true;
    const val = String((doc as any).subCategory || (doc as any).documentType || doc.docType || (doc.rawProposal as any)?.subCategory || (doc.rawProposal as any)?.documentType || '');

    if (selectedSubCategory === 'KSB') {
      matchesSubCategory = val.includes('KSB') || val.startsWith('1.');
    } else if (selectedSubCategory === 'PKS') {
      matchesSubCategory = val.includes('PKS') || val.startsWith('2.');
    } else if (selectedSubCategory === 'SINERGI') {
      matchesSubCategory = val.includes('SINERGI') || val.includes('Sinergi') || val.startsWith('3.');
    }

    // 2b. Doc Type filter from matrix cards
    let matchesDocType = true;
    if (selectedDocType === 'Kesepakatan Bersama (KSB)') {
      matchesDocType = val.includes('KSB') || val.startsWith('1.');
    } else if (selectedDocType === 'Perjanjian Kerja Sama (PKS)') {
      matchesDocType = val.includes('PKS') || val.startsWith('2.');
    } else if (selectedDocType === 'Nota Kesepakatan dan Rencana Kerja') {
      matchesDocType = val.includes('SINERGI') || val.includes('Sinergi') || val.startsWith('3.');
    }

    // 3. Program Unggulan Filter
    const matchesPriorityProgram = priorityProgramFilter === 'all' || 
      doc.rawProposal.priorityProgramCategory === priorityProgramFilter;

    // 4. Year Filter (Tahun Pengajuan / Naskah)
    const matchesYear = selectedYear === 'all' || (() => {
      const raw: any = doc.rawProposal || doc;
      const targetYear = String(selectedYear).trim();

      // Check tanggalMulai / signedDate
      const startDate = String(doc.tanggalMulai || doc.signedDate || raw.tanggalMulai || raw.signedDate || raw.tanggal_mulai || raw.signed_date || '');
      if (startDate.includes(targetYear)) return true;

      // Check submittedDate / createdAt
      const submittedDate = String(raw.submittedDate || raw.submitted_date || raw.createdAt || raw.created_at || '');
      if (submittedDate.includes(targetYear)) return true;

      // Check nomor naskah (e.g. .../2026)
      const nomor = String(doc.nomorNaskah || raw.nomorNaskah || raw.nomor_naskah || '');
      if (nomor.includes(targetYear)) return true;

      // Check ID / Registration number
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
                          (doc.rawProposal?.priorityProgramSub || '').toLowerCase().includes(searchQuery.toLowerCase());

    return matchesCategory && matchesSubCategory && matchesDocType && matchesPriorityProgram && matchesYear && matchesExpiry && matchesSearch;
  });

  // Guard Banner Render for Tamu Access Block
  if (isAccessDenied) {
    return (
      <div className="min-h-screen bg-[#071526] text-white flex flex-col font-sans relative overflow-hidden bg-pattern-grid">
        <SimkerdaNavbar title="SIMKERDA • Access Restricted" />
        <main className="flex-1 max-w-xl w-full mx-auto px-4 py-20 flex flex-col items-center justify-center text-center my-auto">
          <div className="glass-card bg-[#0A2540] border-2 border-red-500/50 p-8 rounded-3xl space-y-4 shadow-2xl">
            <div className="w-16 h-16 bg-red-500/20 border border-red-500/50 rounded-full flex items-center justify-center mx-auto text-red-400">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-extrabold text-white">Akses Terbatas (Access Denied)</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Akun Anda terdaftar sebagai <strong className="text-[#D4AF37]">Tamu / Mitra Kerja Sama</strong>. Halaman Admin Bagian Pemerintahan khusus untuk pengelola internal Sekretariat Daerah Kota Bontang.
            </p>
            <div className="pt-2">
              <button
                onClick={() => router.push('/simkerda/tamu')}
                className="px-6 py-3 bg-[#D4AF37] text-[#0A2540] font-extrabold text-xs rounded-xl shadow-lg"
              >
                Kembali ke Portal Tamu & Publik
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#071526] text-white flex flex-col font-sans selection:bg-[#D4AF37] selection:text-[#0A2540] relative overflow-x-clip bg-pattern-grid">
      
      {/* Background Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[650px] bg-[#D4AF37]/10 rounded-full blur-[160px] pointer-events-none" />

      {/* Top Navbar Header */}
      <SimkerdaNavbar title="SIMKERDA • Admin Bagian Pemerintahan" subtitle="Sekretariat Daerah Kota Bontang" />

      {/* Main Container Layout (Flex: Sidebar + Content) */}
      <div className="flex flex-1 relative z-10 overflow-hidden min-h-[calc(100vh-64px)]">
        
        {/* ====================================================================== */}
        {/* MODERN VERTICAL SIDEBAR NAVIGATION (SRIKANDI STYLE)                    */}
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
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition"
              title={isSidebarCollapsed ? "Perluas Sidebar" : "Collapse Sidebar"}
            >
              <ChevronLeft className={`w-4 h-4 transition-transform ${isSidebarCollapsed ? 'rotate-180' : ''}`} />
            </button>
          </div>

          {/* Top Sidebar Content */}
          <div className="flex-1 overflow-y-auto custom-scrollbar px-3 pt-3 pb-4 space-y-4">

            {/* Menu Navigasi Sidebar */}
            <nav className="space-y-4 text-xs font-semibold">
              
              {/* CATEGORY 1: BERANDA */}
              <div className="space-y-1.5">
                {!isSidebarCollapsed && (
                  <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase px-3 mb-1 block">
                    BERANDA
                  </span>
                )}
                
                <button
                  onClick={() => setActiveAdminTab('beranda')}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all cursor-pointer ${
                    activeAdminTab === 'beranda'
                      ? 'bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] text-[#0A2540] font-extrabold shadow-lg shadow-[#D4AF37]/20 border border-amber-300'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                  title="Beranda Utama (Ringkasan Statistik & EWS)"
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

                {/* Verifikasi / Pembahasan Telaah TKKSD */}
                <button
                  onClick={() => setActiveAdminTab('verifikasi')}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all cursor-pointer ${
                    activeAdminTab === 'verifikasi'
                      ? 'bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] text-[#0A2540] font-extrabold shadow-lg shadow-[#D4AF37]/20 border border-amber-300'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                  title={isTkksdRole ? 'Pembahasan & Telaah TKKSD' : 'Verifikasi Permohonan Masuk'}
                >
                  <div className="flex items-center gap-3 overflow-hidden">
                    <FileSearch className="w-4 h-4 shrink-0" />
                    {!isSidebarCollapsed && (
                      <span className="truncate">
                        {isTkksdRole ? 'Pembahasan & Telaah TKKSD' : 'Verifikasi Permohonan'}
                      </span>
                    )}
                  </div>
                  {pendingAdminProposals.length > 0 && (
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                      activeAdminTab === 'verifikasi' ? 'bg-[#0A2540] text-amber-300' : 'bg-amber-500 text-[#0A2540]'
                    }`}>
                      {pendingAdminProposals.length}
                    </span>
                  )}
                </button>

                {/* Accordion / Sub-Menu: Monitoring Kerja Sama Daerah */}
                <div className="space-y-1">
                  <button
                    onClick={() => {
                      setIsMonitoringMenuOpen(!isMonitoringMenuOpen);
                      if (activeAdminTab !== 'inventaris' && activeAdminTab !== 'monev') {
                        setActiveAdminTab('inventaris');
                      }
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all cursor-pointer ${
                      (activeAdminTab === 'inventaris' || activeAdminTab === 'monev')
                        ? 'bg-[#071526] text-amber-300 font-bold border border-[#D4AF37]/40'
                        : 'text-slate-300 hover:text-white hover:bg-white/5'
                    }`}
                    title="Monitoring Kerja Sama Daerah (EWS, Monev TKKSD & Inventaris)"
                  >
                    <div className="flex items-center gap-3 overflow-hidden">
                      <FolderKanban className="w-4 h-4 shrink-0" />
                      {!isSidebarCollapsed && <span className="truncate">Monitoring Kerja Sama</span>}
                    </div>
                    {!isSidebarCollapsed && (
                      <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isMonitoringMenuOpen ? 'rotate-180' : ''}`} />
                    )}
                  </button>

                  {/* Sub-menu items */}
                  {(!isSidebarCollapsed && isMonitoringMenuOpen) && (
                    <div className="pl-6 space-y-1 border-l-2 border-white/10 ml-4 animate-fadeIn">
                      <button
                        onClick={() => setActiveAdminTab('inventaris')}
                        className={`w-full text-left py-1.5 px-2.5 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
                          activeAdminTab === 'inventaris'
                            ? 'bg-[#D4AF37]/20 text-[#D4AF37] font-bold border border-[#D4AF37]/30'
                            : 'text-slate-400 hover:text-white hover:bg-white/5'
                        }`}
                      >
                        • Inventaris Naskah (KSDD, KSDPK)
                      </button>

                      <button
                        onClick={() => setActiveAdminTab('monev')}
                        className={`w-full text-left py-1.5 px-2.5 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
                          activeAdminTab === 'monev'
                            ? 'bg-[#D4AF37]/20 text-[#D4AF37] font-bold border border-[#D4AF37]/30'
                            : 'text-slate-400 hover:text-white hover:bg-white/5'
                        }`}
                      >
                        • Monev &amp; Evaluasi OPD
                      </button>

                      <Link
                        href="/simkerda/admin/potensi"
                        className="w-full text-left py-1.5 px-2.5 rounded-lg text-[11px] font-medium transition-all text-slate-400 hover:text-[#D4AF37] hover:bg-white/5 flex items-center gap-1.5"
                      >
                        <span>• Potensi Kerja Sama</span>
                      </Link>
                    </div>
                  )}
                </div>

              </div>

            </nav>
          </div>

        </aside>

        {/* Main Content Workspace Area */}
        <main className="flex-1 overflow-y-auto custom-scrollbar p-6 sm:p-8 relative z-10 space-y-8">
          
          {/* TAB: BERANDA UTAMA (FOKUS: RINGKASAN STATISTIK & EARLY WARNING SYSTEM) */}
          {activeAdminTab === 'beranda' && (
            <div className="space-y-8 animate-fadeIn">
              {/* PAKET CHART & ANALYTICS STATISTIK EKSEKUTIF */}
              <AdminAnalyticsCharts 
                proposals={proposals}
                onOpenReviewModal={(item) => {
                  setSelectedProposalToVerify(item);
                  setModalActiveFile(item.files.suratPermohonan);
                }}
              />

              {/* EARLY WARNING SYSTEM • INTERVAL MASA BERLAKU DOKUMEN */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-[#D4AF37]" />
                    <h2 className="text-sm font-extrabold text-white uppercase tracking-wider">Early Warning System &bull; Interval Masa Berlaku Dokumen</h2>
                  </div>
                  <span className="text-[11px] text-slate-400">Klik card untuk membuka tabel inventaris</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {expiryStatCards.map((card) => {
                    return (
                      <div
                        key={card.key}
                        onClick={() => {
                          setSelectedExpiryStatus(card.key);
                          setActiveAdminTab('inventaris');
                        }}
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
                    );
                  })}
                </div>
              </div>

            </div>
          )}

          {/* TAB 1: VERIFIKASI / PEMBAHASAN & TELAAH TKKSD */}
          {activeAdminTab === 'verifikasi' && (
            <div className="glass-card bg-[#0A2540]/90 p-6 sm:p-8 rounded-3xl border border-[#D4AF37]/30 shadow-2xl space-y-6 backdrop-blur-xl animate-fadeIn">
              
              <div className="border-b border-white/10 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-6 h-6 text-[#D4AF37]" />
                    <h2 className="text-lg font-extrabold text-white">
                      {isTkksdRole 
                        ? 'Panel Pembahasan & Telaah Substantif Tim TKKSD Kota Bontang' 
                        : 'Tahap 1: Verifikasi Administrasi & Kelengkapan Berkas Fisik'}
                    </h2>
                  </div>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    {isTkksdRole
                      ? 'Khusus Tim TKKSD (Bagian Hukum, BAPPERIDA, Inspektorat) untuk penelaahan internal 3 unsur, penginputan catatan legalitas & risiko, serta penerbitan Berita Acara Rapat.'
                      : 'Admin Bagian Pemerintahan memeriksa kelengkapan Surat Permohonan, KAK/Proposal, Profil Lembaga, & Draft Naskah sebelum diteruskan ke Tim TKKSD.'}
                  </p>
                </div>

                {isTkksdRole && (
                  <span className="px-3.5 py-1.5 bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/50 rounded-xl text-xs font-extrabold flex items-center gap-2 shrink-0">
                    <span>⚖️ Akses Khusus Tim TKKSD</span>
                  </span>
                )}
              </div>

              {pendingAdminProposals.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {pendingAdminProposals.map((item) => (
                    <div key={item.id} className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-4 flex flex-col justify-between">
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="font-mono text-xs font-extrabold text-[#D4AF37]">{item.nomor_registrasi || item.nomorRegistrasi || item.id}</span>
                          <span className="px-2.5 py-0.5 bg-blue-500/20 text-blue-300 text-[10px] font-bold rounded-full border border-blue-500/30">
                            {item.status}
                          </span>
                        </div>

                        <div>
                          <div className="flex items-center gap-1.5 mb-1">
                            <span className={`px-2 py-0.5 text-[9px] font-extrabold rounded-md border ${
                              item.category === 'SINERGI'
                                ? 'bg-purple-500/20 text-purple-300 border-purple-500/40'
                                : item.category === 'KSDD'
                                ? 'bg-blue-500/20 text-blue-300 border-blue-500/40'
                                : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                            }`}>
                              {item.category === 'SINERGI' ? 'SINERGI PEMBANGUNAN' : item.category}
                            </span>
                            <span className="text-[10px] text-slate-400 font-semibold">&bull; {item.docType}</span>
                          </div>
                          <h3 className="text-sm font-extrabold text-white mt-0.5 leading-snug">
                            {item.judulKerjaSama || item.description}
                          </h3>
                          {item.judulKerjaSama && (
                            <p className="text-[11px] text-slate-400 mt-1 italic leading-relaxed line-clamp-2">{item.description}</p>
                          )}
                          {(item.priorityProgramCategory || item.priorityProgramSub) && (
                            <div className="mt-2 bg-[#0A2540] p-2.5 rounded-xl border border-[#D4AF37]/30 space-y-1">
                              <span className="text-[9.5px] font-mono font-bold text-[#D4AF37] block uppercase">🎯 Keterkaitan Program Unggulan:</span>
                              <span className="text-xs font-extrabold text-white block">{item.priorityProgramCategory}</span>
                              {item.priorityProgramSub && (
                                <span className="text-[11px] text-emerald-300 font-medium block">&bull; {item.priorityProgramSub}</span>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="bg-[#0A2540] p-3 rounded-xl border border-white/10 text-xs space-y-1">
                          <p>Pemohon: <strong>{item.applicantInstitution}</strong></p>
                          <p>Penanggung Jawab: <strong>{item.contactPerson}</strong></p>
                          <p>Email/Telp: <span className="font-mono text-[11px] text-[#D4AF37]">{item.email} / {item.phone}</span></p>
                        </div>

                        <div className="space-y-2 pt-1">
                          <span className="text-[10px] font-extrabold text-[#D4AF37] uppercase tracking-wider block">CHECKLIST DOKUMEN SYARAT (Klik untuk Pratinjau):</span>
                          <div className="text-xs space-y-1.5 bg-[#0A2540] p-3 rounded-xl border border-white/10">
                            
                            <div 
                              onClick={() => handleViewDocument('suratPermohonan', '1. Surat Permohonan', item)}
                              className="flex items-center justify-between text-emerald-400 hover:text-amber-300 cursor-pointer group transition-colors py-1 border-b border-white/5"
                              title="Klik untuk Pratinjau Surat Permohonan PDF"
                            >
                              <div className="flex items-center gap-1.5 truncate">
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                <span className="font-semibold underline group-hover:no-underline truncate text-[11px]">
                                  1. Surat Permohonan: {item.files.suratPermohonan}
                                </span>
                              </div>
                              <ExternalLink className="w-3 h-3 shrink-0 opacity-70 group-hover:opacity-100 group-hover:scale-110 transition-all ml-1" />
                            </div>

                            <div 
                              onClick={() => handleViewDocument('kakProposal', '2. KAK / Proposal', item)}
                              className="flex items-center justify-between text-emerald-400 hover:text-amber-300 cursor-pointer group transition-colors py-1 border-b border-white/5"
                              title="Klik untuk Pratinjau KAK/Proposal PDF"
                            >
                              <div className="flex items-center gap-1.5 truncate">
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                <span className="font-semibold underline group-hover:no-underline truncate text-[11px]">
                                  2. KAK/Proposal: {item.files.kakProposal}
                                </span>
                              </div>
                              <ExternalLink className="w-3 h-3 shrink-0 opacity-70 group-hover:opacity-100 group-hover:scale-110 transition-all ml-1" />
                            </div>

                            {item.files.draftNaskah ? (
                              <div 
                                onClick={() => handleViewDocument('draftNaskah', '3. Draft Naskah', item)}
                                className="flex items-center justify-between text-blue-300 hover:text-amber-300 cursor-pointer group transition-colors py-1"
                                title="Klik me-pratinjau Draft Naskah PDF"
                              >
                                <div className="flex items-center gap-1.5 truncate">
                                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                  <span className="font-semibold underline group-hover:no-underline truncate text-[11px]">
                                    3. Draft Naskah: {item.files.draftNaskah}
                                  </span>
                                </div>
                                <ExternalLink className="w-3 h-3 shrink-0 opacity-70 group-hover:opacity-100 group-hover:scale-110 transition-all ml-1" />
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5 text-slate-500 py-1">
                                <AlertCircle className="w-3.5 h-3.5" />
                                <span className="text-[11px]">3. Draft Naskah: (Belum Diunggah)</span>
                              </div>
                            )}

                          </div>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-white/10">
                        <button
                          onClick={() => {
                            setSelectedProposalToVerify(item);
                            setModalActiveFile(item.files.suratPermohonan);
                          }}
                          className="w-full py-2.5 px-4 bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] hover:from-amber-300 hover:to-amber-400 text-[#0A2540] font-extrabold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <FileSearch className="w-4 h-4" />
                          <span>{isTkksdRole ? '⚖️ Buka Pembahasan Internal TKKSD' : 'Verifikasi & Ambil Tindakan'}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-16 px-6 bg-[#071526] rounded-2xl border border-white/10 space-y-4 max-w-2xl mx-auto">
                  <div className="w-16 h-16 bg-[#D4AF37]/15 border border-[#D4AF37]/30 rounded-full flex items-center justify-center mx-auto text-[#D4AF37]">
                    <Inbox className="w-8 h-8" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-base font-extrabold text-white">Belum ada permohonan baru yang perlu diverifikasi.</h3>
                    <p className="text-xs text-slate-300 leading-relaxed max-w-md mx-auto">
                      Permohonan kerja sama baru dari perangkat daerah atau mitra kerja akan otomatis muncul di sini.
                    </p>
                  </div>
                </div>
              )}

            </div>
          )}

          {/* TAB 2: INVENTARIS NASKAH (KSDD, KSDPK) - HANYA MATRIKS & TABEL INVENTARIS */}
          {activeAdminTab === 'inventaris' && (
            <div className="space-y-8 animate-fadeIn">
              
              {/* 1. MATRIKS JENIS PRODUK HUKUM / DOKUMEN LEGAL (PERMENDAGRI NO. 22/2020) */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#D4AF37]" />
                  <h2 className="text-sm font-extrabold text-white uppercase tracking-wider">Matriks Jenis Produk Hukum / Dokumen Legal (Permendagri No. 22/2020)</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {docTypeStatCards.map((docStat) => {
                    const isSelected = selectedDocType === docStat.key;
                    return (
                      <div
                        key={docStat.key}
                        onClick={() => setSelectedDocType(isSelected ? 'all' : docStat.key)}
                        className={`glass-card p-5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? 'border-[#D4AF37] bg-[#0A2540] ring-2 ring-[#D4AF37]/50 shadow-xl'
                            : 'border-white/10 bg-[#0A2540]/70 hover:border-[#D4AF37]/40'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <span className="text-[10px] font-extrabold text-[#D4AF37] bg-[#D4AF37]/15 px-2.5 py-0.5 rounded-full border border-[#D4AF37]/30 inline-block">
                            {docStat.badge}
                          </span>
                          <p className="text-[11px] text-slate-300">{docStat.desc}</p>
                        </div>

                        <div className="text-right pl-4 shrink-0">
                          <span className="text-3xl font-extrabold text-[#D4AF37]">{docStat.count}</span>
                          <span className="text-[10px] text-slate-400 block font-semibold">Dokumen</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 2. TABEL KELOLA & INVENTARIS NASKAH KERJA SAMA */}
              <div id="tabel-inventaris-section" className="glass-card bg-[#0A2540]/90 p-6 rounded-3xl border border-[#D4AF37]/30 shadow-2xl space-y-6 backdrop-blur-xl">
                
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-6">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-lg font-extrabold text-white">Tabel Kelola &amp; Inventaris Naskah Kerja Sama</h3>
                      {selectedExpiryStatus !== 'all' && (
                        <span className="px-2.5 py-0.5 bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/50 rounded-full text-[10px] font-extrabold flex items-center gap-1">
                          <span>Filter EWS: {selectedExpiryStatus}</span>
                          <button onClick={() => setSelectedExpiryStatus('all')} className="hover:text-white ml-1 font-mono">✕ Reset</button>
                        </span>
                      )}
                      {selectedDocType !== 'all' && (
                        <span className="px-2.5 py-0.5 bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/50 rounded-full text-[10px] font-extrabold flex items-center gap-1">
                          <span>Filter Format: {docTypeStatCards.find(d => d.key === selectedDocType)?.badge || selectedDocType}</span>
                          <button onClick={() => setSelectedDocType('all')} className="hover:text-white ml-1 font-mono">✕ Reset</button>
                        </span>
                      )}
                      {selectedYear !== 'all' && (
                        <span className="px-2.5 py-0.5 bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/50 rounded-full text-[10px] font-extrabold flex items-center gap-1">
                          <span>Tahun: {selectedYear}</span>
                          <button onClick={() => setSelectedYear('all')} className="hover:text-white ml-1 font-mono">✕ Reset</button>
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5">Total Naskah Terdaftar: <strong>{filteredInventory.length}</strong> Dokumen (Permendagri No. 22 Tahun 2020)</p>
                  </div>

                  {/* 1. POSISI TOMBOL AKSES ADMIN: CETAK / EKSPOR PDF & INPUT ARSIP NASKAH LAMA / MANUAL */}
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setIsPrintRekapOpen(true)}
                      className="px-4 py-2.5 bg-slate-800/90 hover:bg-slate-700 text-amber-300 hover:text-amber-200 font-extrabold text-xs rounded-xl shadow-md border border-amber-500/30 flex items-center transition-all shrink-0 cursor-pointer transform hover:scale-[1.02] w-fit"
                      title="Cetak / Ekspor Rekapitulasi Inventaris ke PDF"
                    >
                      <Printer className="w-4 h-4 mr-2 text-amber-400" />
                      <span>Cetak / Ekspor PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsLegacyModalOpen(true)}
                      className="px-4 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-extrabold text-xs rounded-xl shadow-lg hover:shadow-emerald-500/20 border border-emerald-400/40 flex items-center transition-all shrink-0 cursor-pointer transform hover:scale-[1.02] w-fit"
                    >
                      <PlusCircle className="w-4 h-4 mr-2" />
                      <span>Input Arsip Naskah Lama / Manual</span>
                    </button>
                  </div>
                </div>

                {/* CARD PANEL FILTER (2 BARIS) */}
                <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl space-y-3 shadow-lg">
                  {/* BARIS 1: Search memanjang (kiri md:col-span-8) + Select Program Unggulan tanpa emoji (kanan md:col-span-4) */}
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

                  {/* BARIS 2: 3 KOLOM SEJAJAR (KIRI: KATEGORI, TENGAH: BENTUK, KANAN: TAHUN PENGAJUAN) */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800/80">
                    {/* Sisi Kiri: Segmented Pill Filter Kategori */}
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

                    {/* Sisi Tengah: Segmented Pill Filter Bentuk */}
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

                    {/* Sisi Kanan: Dropdown Filter Tahun Pengajuan (Rata Kanan) */}
                    <div className="flex items-center gap-2 ml-auto">
                      {(selectedCategory !== 'all' || selectedSubCategory !== 'all' || selectedYear !== 'all' || priorityProgramFilter !== 'all' || searchQuery.trim() !== '') && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCategory('all');
                            setSelectedSubCategory('all');
                            setSelectedYear('all');
                            setPriorityProgramFilter('all');
                            setSearchQuery('');
                          }}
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

                {/* INVENTARIS TABLE */}
                {filteredInventory.length > 0 ? (
                  <div className="overflow-x-auto min-h-[340px] pb-24">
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
                        {filteredInventory.map((doc) => (
                          <tr key={doc.id} className="hover:bg-white/5 transition-colors">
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
                            <td className="py-4 px-4 font-semibold text-white max-w-xs leading-relaxed">
                              <div>{doc.title}</div>
                              {(doc.rawProposal.priorityProgramCategory || doc.rawProposal.priorityProgramSub) && (
                                <div className="mt-1.5 flex flex-col gap-1">
                                  {doc.rawProposal.priorityProgramCategory && (
                                    <span className={`px-2 py-0.5 rounded text-[9.5px] font-extrabold truncate max-w-[240px] border ${
                                      doc.rawProposal.priorityProgramCategory.includes('Tidak Termasuk')
                                        ? 'bg-slate-700/40 text-slate-300 border-slate-600/40'
                                        : 'bg-[#D4AF37]/15 text-[#D4AF37] border-[#D4AF37]/30'
                                    }`} title={doc.rawProposal.priorityProgramCategory}>
                                      {doc.rawProposal.priorityProgramCategory.includes('Tidak Termasuk') ? '📌 ' : '🎯 '}
                                      {doc.rawProposal.priorityProgramCategory}
                                    </span>
                                  )}
                                  {doc.rawProposal.priorityProgramSub && (
                                    <span className="px-2 py-0.5 bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 rounded text-[9px] font-semibold truncate max-w-[240px]" title={doc.rawProposal.priorityProgramSub}>
                                      &bull; {doc.rawProposal.priorityProgramSub}
                                    </span>
                                  )}
                                </div>
                              )}
                            </td>
                            <td className="py-4 px-4 text-slate-200">{doc.partner}</td>
                            <td className="py-4 px-4 text-slate-300">{doc.opd}</td>
                            <td className="py-4 px-4 font-mono text-[11px] whitespace-nowrap">
                              {doc.signedDate !== '-' ? (
                                <>
                                  <span>{doc.signedDate}</span> <br />
                                  <span className="text-slate-400">s.d {doc.validUntil}</span>
                                </>
                              ) : (
                                <span className="text-slate-400 italic text-[10px]">Belum Diatur Admin</span>
                              )}
                            </td>
                            <td className="py-4 px-4">
                              <span className={`px-2.5 py-1 text-[10px] font-extrabold rounded-lg border whitespace-nowrap ${doc.badgeStyle}`}>
                                {doc.expiryStatus}
                              </span>
                            </td>
                            <td className="py-4 px-4 text-right whitespace-nowrap relative">
                              {(() => {
                                const latest = getLatestProposalFile(doc.rawProposal);
                                const driveUrl = doc.rawProposal.driveUrl || doc.rawProposal.drive_url;
                                const docUrl = doc.rawProposal.documentUrl || doc.rawProposal.document_url || latest.fileUrl;
                                const isExternal = Boolean(
                                  driveUrl ||
                                  latest.isExternalLink ||
                                  (docUrl && (docUrl.startsWith('http://') || docUrl.startsWith('https://')) && !docUrl.includes('/storage/v1/object/'))
                                );
                                const hasDocument = Boolean(
                                  driveUrl ||
                                  doc.rawProposal.finalSignedPdf ||
                                  doc.rawProposal.final_signed_pdf ||
                                  doc.rawProposal.finalSignedPdfUrl ||
                                  doc.rawProposal.final_signed_pdf_url ||
                                  latest.fileUrl ||
                                  latest.fileName
                                );
                                const isDropdownOpen = activeDropdownId === doc.id;

                                return (
                                  <div className="relative inline-block text-left">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setActiveDropdownId(isDropdownOpen ? null : doc.id);
                                      }}
                                      className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer select-none ${
                                        isDropdownOpen
                                          ? 'bg-[#D4AF37] text-[#0A2540] border-[#D4AF37] shadow-lg shadow-[#D4AF37]/20 font-black'
                                          : 'bg-[#071526] hover:bg-[#D4AF37]/20 text-slate-200 hover:text-[#D4AF37] border-white/15 hover:border-[#D4AF37]/40'
                                      }`}
                                      title="Menu Pilihan Aksi"
                                      id={`dropdown-btn-${doc.id}`}
                                    >
                                      <MoreVertical className="w-3.5 h-3.5" />
                                      <span>Aksi</span>
                                    </button>

                                    {isDropdownOpen && (
                                      <div
                                        onClick={(e) => e.stopPropagation()}
                                        className="absolute right-0 top-full mt-1.5 w-60 rounded-2xl bg-[#0A2540] border border-[#D4AF37]/40 shadow-2xl z-50 p-1.5 backdrop-blur-2xl animate-fadeIn text-left divide-y divide-white/10 font-sans"
                                      >
                                        {/* 1. Kelola Naskah */}
                                        <div className="pb-1">
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setActiveDropdownId(null);
                                              setSelectedDocForUpload(doc);
                                              setNomorNaskahInput(doc.nomorNaskah || '');
                                              setTanggalMulaiInput(doc.tanggalMulai || '');
                                              setTanggalSelesaiInput(doc.tanggalSelesai || '');
                                              setNaskahAttachmentType(doc.rawProposal.driveUrl ? 'link' : 'upload');
                                              setNaskahDriveUrl(doc.rawProposal.driveUrl || doc.rawProposal.documentUrl || '');
                                            }}
                                            className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-amber-300 hover:bg-[#D4AF37]/20 hover:text-amber-200 transition-colors flex items-center gap-2.5 cursor-pointer"
                                          >
                                            <div className="w-6 h-6 rounded-lg bg-amber-500/20 border border-amber-500/30 flex items-center justify-center shrink-0">
                                              <Upload className="w-3.5 h-3.5 text-amber-300" />
                                            </div>
                                            <div className="min-w-0">
                                              <span className="block font-bold">Kelola Naskah</span>
                                              <span className="text-[10px] text-slate-400 font-normal truncate block">No. Naskah, Tgl &amp; PDF/Drive</span>
                                            </div>
                                          </button>
                                        </div>

                                        {/* 2. Lihat / Unduh Naskah */}
                                        <div className="py-1">
                                          <button
                                            type="button"
                                            disabled={!hasDocument}
                                            onClick={() => {
                                              setActiveDropdownId(null);
                                              handleViewOrDownloadNaskah(doc);
                                            }}
                                            className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-2.5 cursor-pointer ${
                                              hasDocument
                                                ? 'text-cyan-300 hover:bg-cyan-500/20 hover:text-cyan-200'
                                                : 'text-slate-500 cursor-not-allowed opacity-60'
                                            }`}
                                            title={hasDocument ? (isExternal ? 'Buka Link Google Drive' : 'Lihat / Unduh Dokumen Naskah') : 'Dokumen naskah belum diunggah/diatur.'}
                                          >
                                            <div className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 ${
                                              hasDocument ? 'bg-cyan-500/20 border-cyan-500/30 text-cyan-300' : 'bg-slate-800 border-slate-700 text-slate-500'
                                            }`}>
                                              {isExternal ? <ExternalLink className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                            </div>
                                            <div className="min-w-0">
                                              <span className="block font-bold">Lihat / Unduh Naskah</span>
                                              <span className="text-[10px] text-slate-400 font-normal truncate block">
                                                {!hasDocument ? 'Belum Diunggah' : isExternal ? 'Buka Google Drive' : 'Pratinjau / Unduh PDF'}
                                              </span>
                                            </div>
                                          </button>
                                        </div>

                                        {/* 3. Detail Kerja Sama / Edit Metadata */}
                                        <div className="pt-1">
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setActiveDropdownId(null);
                                              handleOpenMetadataModal(doc);
                                            }}
                                            className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-slate-200 hover:bg-white/10 hover:text-white transition-colors flex items-center gap-2.5 cursor-pointer"
                                          >
                                            <div className="w-6 h-6 rounded-lg bg-slate-700/60 border border-slate-600 flex items-center justify-center shrink-0">
                                              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-300" />
                                            </div>
                                            <div className="min-w-0">
                                              <span className="block font-bold">Detail &amp; Edit Metadata</span>
                                              <span className="text-[10px] text-slate-400 font-normal truncate block">Info Detail &amp; Atribut OPD</span>
                                            </div>
                                          </button>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                );
                              })()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-16 px-6 bg-[#071526] rounded-2xl border border-white/10 space-y-4 max-w-2xl mx-auto">
                    <div className="w-16 h-16 bg-[#D4AF37]/15 border border-[#D4AF37]/30 rounded-full flex items-center justify-center mx-auto text-[#D4AF37]">
                      <FileText className="w-8 h-8" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-base font-extrabold text-white">Inventaris Naskah Resmi Kosong</h3>
                      <p className="text-xs text-slate-300 leading-relaxed max-w-md mx-auto">
                        Belum ada naskah kerja sama resmi yang disetujui / terbit. Silakan ajukan permohonan baru melalui <Link href="/simkerda/tamu" className="text-[#D4AF37] font-bold hover:underline">Portal Tamu &amp; Publik</Link> dan selesaikan alur verifikasi 2-Stage.
                      </p>
                    </div>
                  </div>
                )}

              </div>

            </div>
          )}

          {/* TAB 3: MONEV & EVALUASI OPD - TERISOLASI FOCUS ON EWS 6 BULAN & REKAP EVALUASI OPD */}
          {activeAdminTab === 'monev' && (
            <div className="space-y-8 animate-fadeIn">
              
              {/* 1. EARLY WARNING SYSTEM (EWS 6 BULAN KRITIS) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-amber-400" />
                    <h2 className="text-base font-extrabold text-white">Early Warning System (EWS 6 Bulan Kritis Masa Berlaku Dokumen)</h2>
                  </div>
                  <span className="text-xs text-slate-400">Monitoring real-time naskah aktif ter-TTD</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {expiryStatCards.map((card) => {
                    return (
                      <div
                        key={card.key}
                        className="glass-card p-4 rounded-2xl border border-white/10 bg-[#0A2540]/70 flex flex-col justify-between"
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
                    );
                  })}
                </div>
              </div>

              {/* 2. REKAPITULASI STATUS EVALUASI DOKUMEN PER-OPD */}
              <div className="glass-card bg-[#0A2540]/90 p-6 sm:p-8 rounded-3xl border border-[#D4AF37]/30 shadow-2xl space-y-6 backdrop-blur-xl">
                <div className="border-b border-white/10 pb-4 flex justify-between items-center">
                  <div>
                    <h3 className="text-lg font-extrabold text-white flex items-center gap-2">
                      <Activity className="w-5 h-5 text-amber-400" />
                      <span>Rekapitulasi Status Evaluasi Dokumen Per-OPD Pemkot Bontang</span>
                    </h3>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Strict Data Filtering: Hanya menampilkan dokumen naskah kerja sama ber-status "Selesai / Kerja Sama Aktif" &amp; PDF Final ter-TTD.
                    </p>
                  </div>
                </div>

                {/* Monev Table */}
                {monevInventory.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs text-slate-300">
                      <thead className="bg-[#071526] text-slate-400 uppercase text-[10px] tracking-wider border-b border-white/10">
                        <tr>
                          <th className="py-3.5 px-4">NO. NASKAH &amp; TIKET</th>
                          <th className="py-3.5 px-4">JUDUL KERJA SAMA</th>
                          <th className="py-3.5 px-4">OPD PENGAMPU</th>
                          <th className="py-3.5 px-4">MITRA KERJA SAMA</th>
                          <th className="py-3.5 px-4">MASA BERLAKU</th>
                          <th className="py-3.5 px-4">SISA WAKTU (EWS)</th>
                          <th className="py-3.5 px-4 text-center">STATUS DOKUMEN</th>
                          <th className="py-3.5 px-4 text-center">MONEV</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {monevInventory.map((doc) => {
                          const raw = doc.rawProposal || doc;
                          const monevList: SimkerdaMonevDoc[] = (raw.dokumen_monev && Array.isArray(raw.dokumen_monev))
                            ? raw.dokumen_monev
                            : (raw.dokumenMonev && Array.isArray(raw.dokumenMonev))
                            ? raw.dokumenMonev
                            : (typeof raw.dokumen_monev === 'string'
                            ? (() => { try { return JSON.parse(raw.dokumen_monev); } catch { return []; } })()
                            : []);

                          const hasMonev = monevList.length > 0;
                          const lastMonev = hasMonev ? monevList[monevList.length - 1] : null;

                          return (
                            <tr key={doc.id} className="hover:bg-white/5 transition-colors">
                              <td className="py-4 px-4 font-mono text-xs">
                                <span className="text-[#D4AF37] font-extrabold block">{doc.nomorNaskah || '-'}</span>
                                <span className="text-[10px] text-slate-400 block">{doc.id}</span>
                              </td>

                              <td className="py-4 px-4 font-medium text-white max-w-xs">
                                <span className="line-clamp-2">{doc.title}</span>
                              </td>

                              <td className="py-4 px-4 text-slate-200">
                                <span className="font-semibold block">{doc.opd}</span>
                              </td>

                              <td className="py-4 px-4 text-slate-300">
                                <span>{doc.partner}</span>
                              </td>

                              <td className="py-4 px-4 font-mono text-[11px] text-slate-300 whitespace-nowrap">
                                <span>{doc.tanggalMulai || '-'} s.d {doc.tanggalSelesai || '-'}</span>
                              </td>

                              <td className="py-4 px-4">
                                <span className={`px-2.5 py-1 text-[10px] font-extrabold rounded-md border block w-fit ${doc.badgeStyle}`}>
                                  {formatRemainingExpiryTime(doc.tanggalSelesai)}
                                </span>
                              </td>

                              <td className="py-4 px-4 text-center">
                                <span className="px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded-full text-[10px] font-extrabold">
                                  ✓ Ter-TTD &amp; Aktif
                                </span>
                              </td>

                              <td className="py-4 px-4 text-center">
                                {!hasMonev ? (
                                  <button
                                    type="button"
                                    onClick={() => handleOpenMonevModal(raw)}
                                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30 flex items-center justify-center gap-1.5 cursor-pointer mx-auto transition-all shadow-sm"
                                    title="Tambah Dokumen Monitoring & Evaluasi"
                                  >
                                    <PlusCircle className="w-3.5 h-3.5" />
                                    <span>+ Tambah Dokumen Monev</span>
                                  </button>
                                ) : (
                                  <div className="flex flex-col items-center gap-1.5">
                                    <span className="px-2.5 py-1 bg-blue-500/20 text-blue-300 border border-blue-500/40 rounded-lg text-[10.5px] font-bold inline-flex items-center gap-1 whitespace-nowrap">
                                      <span>📄</span>
                                      <span>{monevList.length} Laporan ({lastMonev?.bulan} {lastMonev?.tahun})</span>
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleOpenMonevModal(raw)}
                                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/40 hover:bg-[#D4AF37]/30 flex items-center gap-1 cursor-pointer transition-all"
                                    >
                                      <SlidersHorizontal className="w-3 h-3" />
                                      <span>+ Kelola Monev</span>
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-12 px-6 bg-[#071526] rounded-2xl border border-white/10 space-y-2">
                    <p className="text-sm font-bold text-slate-300">Belum ada dokumen naskah kerja sama resmi yang terdaftar untuk evaluasi.</p>
                    <p className="text-xs text-slate-400">Naskah yang telah diinputkan nomor naskah dan masa berlakunya oleh Super Admin akan otomatis muncul di tabel rekapitulasi evaluasi ini secara real-time.</p>
                  </div>
                )}
              </div>

            </div>
          )}
        </main>
      </div>


      {/* REFACTORED MODAL: Verifikasi Berkas Administrasi Awal (Admin Bagian Pemerintahan) */}
      {selectedProposalToVerify && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
          <div className="glass-card bg-[#0A2540] border border-[#D4AF37]/40 w-full max-w-5xl rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 text-white max-h-[92vh] overflow-y-auto">
            
            {/* 1. HEADER INFORMASI MODAL */}
            <div className="border-b border-white/10 pb-4 flex justify-between items-center">
              <div>
                <span className="text-[10px] font-extrabold text-[#D4AF37] uppercase tracking-wider block">
                  Verifikasi Berkas Administrasi &bull; Admin Bagian Pemerintahan
                </span>
                <h3 className="text-lg font-extrabold text-white">
                  Formulir Pemeriksaan Kelengkapan Berkas Permohonan Awal
                </h3>
              </div>
              <button 
                onClick={() => setSelectedProposalToVerify(null)} 
                className="w-8 h-8 rounded-full bg-[#071526] text-slate-400 hover:text-white flex items-center justify-center border border-white/10 hover:border-amber-400 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* 1. INFORMASI METADATA PERMOHONAN */}
            <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 space-y-3">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[#D4AF37] font-extrabold text-sm bg-[#0A2540] px-3 py-1 rounded-xl border border-amber-500/30">
                    {selectedProposalToVerify.nomor_registrasi || selectedProposalToVerify.nomorRegistrasi || selectedProposalToVerify.id}
                  </span>
                  <span className={`px-2.5 py-0.5 text-[10px] font-black rounded-md border ${
                    selectedProposalToVerify.category === 'SINERGI'
                      ? 'bg-purple-500/20 text-purple-300 border-purple-500/40'
                      : selectedProposalToVerify.category === 'KSDD'
                      ? 'bg-blue-500/20 text-blue-300 border-blue-500/40'
                      : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  }`}>
                    {selectedProposalToVerify.category === 'SINERGI' ? 'SINERGI PEMBANGUNAN' : selectedProposalToVerify.category}
                  </span>
                  <span className="text-[10px] text-slate-400 font-semibold">&bull; {selectedProposalToVerify.docType}</span>
                </div>
                <div className="text-left sm:text-right shrink-0">
                  <span className="text-slate-400 text-[10px] block">Pemohon / Mitra:</span>
                  <strong className="text-white text-xs">{selectedProposalToVerify.applicantInstitution}</strong>
                  <span className="text-slate-400 text-[10px] block">PIC: {selectedProposalToVerify.contactPerson} ({selectedProposalToVerify.phone})</span>
                </div>
              </div>

              <div className="border-t border-white/10 pt-3 space-y-1">
                <span className="text-[10px] font-extrabold text-[#D4AF37] uppercase tracking-wider block">Judul Kerja Sama:</span>
                <p className="text-sm font-extrabold text-white leading-snug">
                  📄 {selectedProposalToVerify.judulKerjaSama || selectedProposalToVerify.description}
                </p>
                {selectedProposalToVerify.judulKerjaSama && (
                  <p className="text-xs text-slate-400 italic pt-0.5">{selectedProposalToVerify.description}</p>
                )}
              </div>
            </div>

            {/* 2-COLUMN MAIN CONTENT LAYOUT */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* PANEL PRATINJAU DOKUMEN UNGGAHAN (SISI KIRI: GRANULAR PER-DOKUMEN) */}
              <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-4">
                <div className="border-b border-white/10 pb-3 flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-extrabold text-[#D4AF37] uppercase tracking-wider">
                      📁 Verifikasi Kelengkapan Dokumen Unggahan Mitra
                    </h4>
                    <span className="text-[10px] text-slate-400">Lakukan verifikasi kelengkapan secara granular per-dokumen</span>
                  </div>
                  {hasRevisionsNeeded && (
                    <span className="px-2 py-0.5 bg-red-500/20 text-red-300 border border-red-500/40 text-[9px] font-black rounded-md">
                      ⚠️ Ada Revisi
                    </span>
                  )}
                </div>

                <div className="space-y-4">
                  {/* 1. SURAT PERMOHONAN RESMI */}
                  <div className={`p-4 rounded-xl border transition-all space-y-3 ${
                    fileCheckStates.suratPermohonan.status === 'Perlu Revisi'
                      ? 'bg-red-500/10 border-red-500/40'
                      : 'bg-[#0A2540] border-white/10'
                  }`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 truncate">
                        {fileCheckStates.suratPermohonan.status === 'Sesuai' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 text-red-400 shrink-0" />
                        )}
                        <div className="truncate">
                          <span className="text-xs font-bold text-white block truncate">1. Surat Permohonan Resmi</span>
                          <span className="text-[10px] text-slate-400 block truncate">{selectedProposalToVerify.files.suratPermohonan}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleViewDocument('suratPermohonan', '1. Surat Permohonan Resmi')}
                        className="px-3 py-1.5 bg-[#D4AF37]/20 hover:bg-[#D4AF37] text-[#D4AF37] hover:text-[#0A2540] rounded-xl text-xs font-extrabold transition-all flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Lihat PDF</span>
                      </button>
                    </div>

                    {/* Toggle Status Checklist & Catatan Per-Dokumen */}
                    <div className="pt-2 border-t border-white/10 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-300 font-bold text-[11px]">Verifikasi Dokumen ini:</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setFileCheckStates(prev => ({
                              ...prev,
                              suratPermohonan: { ...prev.suratPermohonan, status: 'Sesuai' }
                            }))}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold transition-all cursor-pointer flex items-center gap-1 border ${
                              fileCheckStates.suratPermohonan.status === 'Sesuai'
                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                                : 'bg-[#071526] text-slate-400 border-white/10 hover:text-white'
                            }`}
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>✅ Sesuai</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setFileCheckStates(prev => ({
                              ...prev,
                              suratPermohonan: { ...prev.suratPermohonan, status: 'Perlu Revisi' }
                            }))}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold transition-all cursor-pointer flex items-center gap-1 border ${
                              fileCheckStates.suratPermohonan.status === 'Perlu Revisi'
                                ? 'bg-red-500/20 text-red-300 border-red-500/50'
                                : 'bg-[#071526] text-slate-400 border-white/10 hover:text-white'
                            }`}
                          >
                            <XCircle className="w-3 h-3" />
                            <span>❌ Perlu Revisi</span>
                          </button>
                        </div>
                      </div>

                      {fileCheckStates.suratPermohonan.status === 'Perlu Revisi' && (
                        <textarea
                          rows={2}
                          value={fileCheckStates.suratPermohonan.note}
                          onChange={(e) => {
                            const val = e.target.value;
                            setFileCheckStates(prev => ({
                              ...prev,
                              suratPermohonan: { ...prev.suratPermohonan, note: val }
                            }));
                          }}
                          placeholder="Masukkan alasan revisi khusus dokumen ini (contoh: Surat belum bertanda tangan basah atau stempel instansi)..."
                          className="w-full bg-[#071526] border border-red-500/50 focus:border-red-400 rounded-xl p-2.5 text-xs text-white placeholder-slate-400 focus:outline-none"
                        />
                      )}
                    </div>
                  </div>

                  {/* 2. KAK / PROPOSAL TEKNIS */}
                  <div className={`p-4 rounded-xl border transition-all space-y-3 ${
                    fileCheckStates.kakProposal.status === 'Perlu Revisi'
                      ? 'bg-red-500/10 border-red-500/40'
                      : 'bg-[#0A2540] border-white/10'
                  }`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 truncate">
                        {fileCheckStates.kakProposal.status === 'Sesuai' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 text-red-400 shrink-0" />
                        )}
                        <div className="truncate">
                          <span className="text-xs font-bold text-white block truncate">2. KAK / Proposal Teknis</span>
                          <span className="text-[10px] text-slate-400 block truncate">{selectedProposalToVerify.files.kakProposal}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleViewDocument('kakProposal', '2. KAK / Proposal Teknis')}
                        className="px-3 py-1.5 bg-[#D4AF37]/20 hover:bg-[#D4AF37] text-[#D4AF37] hover:text-[#0A2540] rounded-xl text-xs font-extrabold transition-all flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Lihat PDF</span>
                      </button>
                    </div>

                    {/* Toggle Status Checklist & Catatan Per-Dokumen */}
                    <div className="pt-2 border-t border-white/10 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-300 font-bold text-[11px]">Verifikasi Dokumen ini:</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setFileCheckStates(prev => ({
                              ...prev,
                              kakProposal: { ...prev.kakProposal, status: 'Sesuai' }
                            }))}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold transition-all cursor-pointer flex items-center gap-1 border ${
                              fileCheckStates.kakProposal.status === 'Sesuai'
                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                                : 'bg-[#071526] text-slate-400 border-white/10 hover:text-white'
                            }`}
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>✅ Sesuai</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setFileCheckStates(prev => ({
                              ...prev,
                              kakProposal: { ...prev.kakProposal, status: 'Perlu Revisi' }
                            }))}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold transition-all cursor-pointer flex items-center gap-1 border ${
                              fileCheckStates.kakProposal.status === 'Perlu Revisi'
                                ? 'bg-red-500/20 text-red-300 border-red-500/50'
                                : 'bg-[#071526] text-slate-400 border-white/10 hover:text-white'
                            }`}
                          >
                            <XCircle className="w-3 h-3" />
                            <span>❌ Perlu Revisi</span>
                          </button>
                        </div>
                      </div>

                      {fileCheckStates.kakProposal.status === 'Perlu Revisi' && (
                        <textarea
                          rows={2}
                          value={fileCheckStates.kakProposal.note}
                          onChange={(e) => {
                            const val = e.target.value;
                            setFileCheckStates(prev => ({
                              ...prev,
                              kakProposal: { ...prev.kakProposal, note: val }
                            }));
                          }}
                          placeholder="Masukkan alasan revisi khusus dokumen KAK/Proposal ini (contoh: Belum memuat Rencana Anggaran Biaya)..."
                          className="w-full bg-[#071526] border border-red-500/50 focus:border-red-400 rounded-xl p-2.5 text-xs text-white placeholder-slate-400 focus:outline-none"
                        />
                      )}
                    </div>
                  </div>

                  {/* 3. DRAFT NASKAH KSB / PKS */}
                  <div className={`p-4 rounded-xl border transition-all space-y-3 ${
                    fileCheckStates.draftNaskah.status === 'Perlu Revisi'
                      ? 'bg-red-500/10 border-red-500/40'
                      : 'bg-[#0A2540] border-white/10'
                  }`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 truncate">
                        {fileCheckStates.draftNaskah.status === 'Sesuai' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 text-red-400 shrink-0" />
                        )}
                        <div className="truncate">
                          <span className="text-xs font-bold text-white block truncate">3. Draft Naskah KSB / PKS</span>
                          <span className="text-[10px] text-slate-400 block truncate">
                            {selectedProposalToVerify.files.draftNaskah || '(Belum diunggah Mitra)'}
                          </span>
                        </div>
                      </div>
                      {selectedProposalToVerify.files.draftNaskah && (
                        <button
                          type="button"
                          onClick={() => handleViewDocument('draftNaskah', '3. Draft Naskah KSB / PKS')}
                          className="px-3 py-1.5 bg-[#D4AF37]/20 hover:bg-[#D4AF37] text-[#D4AF37] hover:text-[#0A2540] rounded-xl text-xs font-extrabold transition-all flex items-center gap-1 shrink-0 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Lihat PDF</span>
                        </button>
                      )}
                    </div>

                    {/* Toggle Status Checklist & Catatan Per-Dokumen */}
                    <div className="pt-2 border-t border-white/10 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-300 font-bold text-[11px]">Verifikasi Dokumen ini:</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setFileCheckStates(prev => ({
                              ...prev,
                              draftNaskah: { ...prev.draftNaskah, status: 'Sesuai' }
                            }))}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold transition-all cursor-pointer flex items-center gap-1 border ${
                              fileCheckStates.draftNaskah.status === 'Sesuai'
                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                                : 'bg-[#071526] text-slate-400 border-white/10 hover:text-white'
                            }`}
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>✅ Sesuai</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setFileCheckStates(prev => ({
                              ...prev,
                              draftNaskah: { ...prev.draftNaskah, status: 'Perlu Revisi' }
                            }))}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold transition-all cursor-pointer flex items-center gap-1 border ${
                              fileCheckStates.draftNaskah.status === 'Perlu Revisi'
                                ? 'bg-red-500/20 text-red-300 border-red-500/50'
                                : 'bg-[#071526] text-slate-400 border-white/10 hover:text-white'
                            }`}
                          >
                            <XCircle className="w-3 h-3" />
                            <span>❌ Perlu Revisi</span>
                          </button>
                        </div>
                      </div>

                      {fileCheckStates.draftNaskah.status === 'Perlu Revisi' && (
                        <textarea
                          rows={2}
                          value={fileCheckStates.draftNaskah.note}
                          onChange={(e) => {
                            const val = e.target.value;
                            setFileCheckStates(prev => ({
                              ...prev,
                              draftNaskah: { ...prev.draftNaskah, note: val }
                            }));
                          }}
                          placeholder="Masukkan alasan revisi khusus draf naskah ini (contoh: Pasal hak & kewajiban belum seimbang)..."
                          className="w-full bg-[#071526] border border-red-500/50 focus:border-red-400 rounded-xl p-2.5 text-xs text-white placeholder-slate-400 focus:outline-none"
                        />
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* DEDICATED FORM DI SISI KANAN (FORM ATRIBUT PERMOHONAN) */}
              <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-4 flex flex-col justify-between">
                <div className="space-y-4">
                  <h4 className="text-xs font-extrabold text-[#D4AF37] uppercase tracking-wider border-b border-white/10 pb-3">
                    📋 Atribut Permohonan &amp; Pengarahan Admin
                  </h4>

                  {/* 1. Dropdown OPD Pengampu Teknis */}
                  <div>
                    <SearchableOpdSelect
                      label={
                        <span className="flex items-center gap-1">
                          <span>Penanggung Jawab OPD Pengampu Teknis:</span>
                          <span className="text-amber-400 font-extrabold">*</span>
                        </span>
                      }
                      options={BONTANG_OPD_LIST}
                      value={selectedOpdPengampu}
                      onChange={setSelectedOpdPengampu}
                      placeholder="Pilih OPD Pengampu Teknis..."
                    />
                  </div>

                  {/* Dropdown Multi-Select OPD Terkait (Opsional) */}
                  <div>
                    <label className="block text-xs font-bold text-slate-200 mb-1">
                      Perangkat Daerah / OPD Terkait (Opsional):
                    </label>
                    <OpdMultiSelect
                      selectedOpds={selectedOpdTerkait}
                      onChange={setSelectedOpdTerkait}
                      placeholder="Pilih OPD terkait jika ada (opsional)..."
                      excludeOpd={selectedOpdPengampu}
                    />
                  </div>

                  {/* 2. Cascading Dropdown: Keterkaitan Program Unggulan Kota Bontang & Rincian Program Aksi */}
                  <div className="space-y-3 bg-[#0A2540] p-3.5 rounded-xl border border-[#D4AF37]/30 shadow-inner">
                    <div>
                      <label className="block text-xs font-bold text-[#D4AF37] mb-1 flex items-center justify-between">
                        <span>1. Kategori Program Unggulan (7 Pilar Prioritas):</span>
                        <span className="text-[10px] text-amber-300 font-mono font-bold">*Wajib</span>
                      </label>
                      <select
                        value={selectedProgramCategory}
                        onChange={(e) => handleProgramCategoryChange(e.target.value)}
                        className="w-full bg-[#071526] border border-[#D4AF37]/50 focus:border-[#D4AF37] rounded-xl p-2.5 text-xs text-white focus:outline-none font-bold"
                      >
                        {BONTANG_PRIORITY_PROGRAMS.map((prog) => (
                          <option key={prog.id} value={prog.name}>{prog.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <SearchableSubProgramSelect
                        label={
                          <div className="flex items-center justify-between mb-1">
                            <span className="block text-xs font-bold text-slate-200">2. Rincian Program Aksi / Sub-Program:</span>
                            <span className="text-[10px] text-emerald-400 font-mono font-bold">
                              ({(BONTANG_PRIORITY_PROGRAMS.find(p => p.name === selectedProgramCategory)?.subPrograms || []).length} Pilihan Program)
                            </span>
                          </div>
                        }
                        options={BONTANG_PRIORITY_PROGRAMS.find(p => p.name === selectedProgramCategory)?.subPrograms || []}
                        value={selectedProgramSub}
                        onChange={setSelectedProgramSub}
                        placeholder="Pilih / Cari Rincian Sub-Program..."
                        required
                      />
                    </div>
                  </div>

                  {/* 3. Textarea Catatan Ringkasan / Instruksi Umum Verifikator Admin */}
                  <div>
                    <label className="block text-xs font-bold text-slate-200 mb-1">
                      Catatan Ringkasan / Instruksi Umum Verifikator Admin:
                    </label>
                    <textarea
                      rows={3}
                      value={adminNotesInput}
                      onChange={(e) => setAdminNotesInput(e.target.value)}
                      placeholder="Masukkan catatan ringkasan atau instruksi umum bagi Pemohon maupun Tim TKKSD..."
                      className="w-full bg-[#0A2540] border border-white/15 focus:border-[#D4AF37] rounded-xl p-2.5 text-xs text-white placeholder-slate-500 focus:outline-none"
                    />
                  </div>
                </div>

                {hasRevisionsNeeded && (
                  <div className="bg-red-500/10 border border-red-500/30 p-3 rounded-xl space-y-1">
                    <span className="text-[11px] font-extrabold text-red-300 block">⚠️ Perhatian Verifikator:</span>
                    <p className="text-[10px] text-red-200/90 leading-relaxed">
                      Terdapat dokumen yang ditandai <strong>&ldquo;Perlu Revisi&rdquo;</strong>. Permohonan tidak dapat dikirim ke TKKSD sebelum seluruh berkas Sesuai atau dikembalikan ke Mitra.
                    </p>
                  </div>
                )}
              </div>

            </div>

            {/* 3. TOMBOL AKSI KEPUTUSAN ADMIN (FOOTER MODAL) */}
            <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-end gap-3">
              <button
                type="button"
                disabled={isSubmittingVerification}
                onClick={() => setSelectedProposalToVerify(null)}
                className="w-full sm:w-auto px-5 py-3 bg-[#071526] hover:bg-white/5 text-slate-300 border border-white/15 rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>

              <button
                type="button"
                disabled={isSubmittingVerification}
                onClick={() => handleRequestAdminRevision(selectedProposalToVerify.id)}
                className={`w-full sm:w-auto px-5 py-3 text-xs font-extrabold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 ${
                  hasRevisionsNeeded
                    ? 'bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/30 ring-2 ring-red-400/50 scale-[1.02]'
                    : 'bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/40'
                }`}
              >
                <XCircle className="w-4 h-4" />
                <span>{isSubmittingVerification ? 'Memproses...' : '🔴 Kembalikan ke Mitra untuk Revisi'}</span>
              </button>

              <button
                type="button"
                disabled={hasRevisionsNeeded || isSubmittingVerification}
                onClick={() => handlePassToTkksd(selectedProposalToVerify.id)}
                className={`w-full sm:w-auto px-6 py-3 text-xs font-extrabold rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50 ${
                  hasRevisionsNeeded || isSubmittingVerification
                    ? 'bg-slate-700/50 text-slate-500 border border-slate-600/30 cursor-not-allowed'
                    : 'bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-400 hover:to-teal-400 text-white shadow-xl hover:shadow-emerald-500/20 cursor-pointer'
                }`}
              >
                <Send className="w-4 h-4" />
                <span>{isSubmittingVerification ? 'Meneruskan ke TKKSD...' : '🟢 Kirim ke TKKSD untuk Pembahasan \u2192'}</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* 1. REFACTORED MODAL: KELOLA NASKAH KERJA SAMA RESMI (UPLOAD PDF / LINK GOOGLE DRIVE) */}
      {selectedDocForUpload && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn font-sans">
          <div className="glass-card bg-[#0A2540] border border-[#D4AF37]/50 w-full max-w-xl rounded-3xl p-6 sm:p-7 shadow-2xl space-y-5 text-white max-h-[90vh] overflow-y-auto custom-scrollbar">
            
            {/* Modal Header */}
            <div className="border-b border-white/10 pb-3 flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#D4AF37]/20 border border-[#D4AF37]/40 flex items-center justify-center text-[#D4AF37]">
                  <Upload className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-white">Kelola Naskah Kerja Sama Resmi</h3>
                  <p className="text-[11px] text-slate-300">Input No. Naskah, Tanggal Berlaku, serta Upload Berkas PDF atau Link Google Drive</p>
                </div>
              </div>
              <button 
                onClick={() => {
                  setSelectedDocForUpload(null);
                  setSignedFile(null);
                  setSignedFileName('');
                  setNaskahDriveUrl('');
                }} 
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Proposal Info Card */}
            <div className="bg-[#071526] p-3.5 rounded-2xl border border-white/10 space-y-1 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[#D4AF37] font-extrabold">{selectedDocForUpload.id}</span>
                <span className="text-[10px] bg-amber-500/15 text-amber-300 px-2 py-0.5 rounded-md border border-amber-500/30 font-bold">
                  {selectedDocForUpload.category} &bull; {selectedDocForUpload.docType}
                </span>
              </div>
              <p className="font-bold text-white leading-snug">{selectedDocForUpload.title}</p>
              <p className="text-[11px] text-slate-300">Mitra: <strong>{selectedDocForUpload.partner}</strong> | OPD: <strong>{selectedDocForUpload.opd}</strong></p>
            </div>

            {/* Input Form Controls */}
            <div className="space-y-4 text-xs">
              {/* Nomor Naskah */}
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1">
                  Nomor Naskah Kerja Sama Resmi (di-input Admin): <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  placeholder="misal: 180/123/PEM/2026 atau 100.3.7/05/Bag.Pem/2026"
                  value={nomorNaskahInput}
                  onChange={(e) => setNomorNaskahInput(e.target.value)}
                  className="w-full bg-[#071526] border border-[#D4AF37]/50 focus:border-[#D4AF37] rounded-xl p-2.5 text-xs text-white placeholder-slate-500 focus:outline-none font-mono font-bold"
                />
              </div>

              {/* Tanggal Mulai & Selesai */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-200 mb-1">
                    Tanggal Mulai / Penetapan:
                  </label>
                  <input
                    type="date"
                    value={tanggalMulaiInput}
                    onChange={(e) => setTanggalMulaiInput(e.target.value)}
                    className="w-full bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl p-2.5 text-xs text-white focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-200 mb-1">
                    Tanggal Berakhir Naskah:
                  </label>
                  <input
                    type="date"
                    value={tanggalSelesaiInput}
                    onChange={(e) => setTanggalSelesaiInput(e.target.value)}
                    className="w-full bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl p-2.5 text-xs text-white focus:outline-none font-mono"
                  />
                </div>
              </div>

              {/* Pilihan Metode Dokumen Lampiran: Upload PDF vs Google Drive Link */}
              <div className="space-y-2 pt-1">
                <label className="block text-xs font-bold text-slate-200">
                  Pilihan Lampiran Berkas Naskah Resmi:
                </label>
                <div className="grid grid-cols-2 gap-2 bg-[#071526] p-1.5 rounded-xl border border-white/15">
                  <button
                    type="button"
                    onClick={() => setNaskahAttachmentType('upload')}
                    className={`py-2 px-3 text-xs font-bold rounded-lg transition-all text-center flex items-center justify-center gap-1.5 cursor-pointer ${
                      naskahAttachmentType === 'upload'
                        ? 'bg-gradient-to-r from-[#D4AF37] to-amber-500 text-[#0A2540] shadow-md font-extrabold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Unggah Berkas PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setNaskahAttachmentType('link')}
                    className={`py-2 px-3 text-xs font-bold rounded-lg transition-all text-center flex items-center justify-center gap-1.5 cursor-pointer ${
                      naskahAttachmentType === 'link'
                        ? 'bg-blue-600 text-white shadow-md font-extrabold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Link Google Drive</span>
                  </button>
                </div>
              </div>

              {/* Tab 1: Upload Berkas PDF */}
              {naskahAttachmentType === 'upload' ? (
                <div className="border border-dashed border-[#D4AF37]/50 bg-[#071526] rounded-2xl p-5 text-center relative cursor-pointer hover:border-[#D4AF37] transition-all">
                  <input
                    type="file"
                    accept=".pdf"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        const file = e.target.files[0];
                        setSignedFileName(file.name);
                        setSignedFile(file);
                      }
                    }}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <Upload className="w-7 h-7 text-[#D4AF37] mx-auto mb-2" />
                  <p className="text-xs text-slate-200 font-semibold">
                    {signedFileName ? (
                      <span className="text-[#D4AF37] font-bold">📄 Berkas Dipilih: {signedFileName}</span>
                    ) : (
                      'Klik atau seret file PDF Naskah Resmi yang telah ditandatangani (TTD Basah / TTE)'
                    )}
                  </p>
                  <span className="text-[10px] text-slate-400 mt-1 block">Format: .PDF (Maks. 25MB)</span>
                </div>
              ) : (
                /* Tab 2: Input Google Drive / Cloud Link */
                <div className="bg-[#071526] p-4 rounded-2xl border border-blue-500/40 space-y-2">
                  <label className="block text-xs font-bold text-blue-300">
                    URL / Tautan Dokumen Google Drive / Cloud Storage:
                  </label>
                  <input
                    type="url"
                    placeholder="https://drive.google.com/file/d/.../view?usp=sharing"
                    value={naskahDriveUrl}
                    onChange={(e) => setNaskahDriveUrl(e.target.value)}
                    className="w-full bg-[#0A2540] border border-blue-400/40 focus:border-blue-400 rounded-xl p-2.5 text-xs text-white placeholder-slate-500 focus:outline-none font-mono"
                  />
                  <p className="text-[10px] text-slate-400 leading-relaxed">
                    💡 <em>Pastikan akses sharing pada link Google Drive telah diset ke <strong>&ldquo;Anyone with the link / Siapa saja yang memiliki tautan&rdquo;</strong>.</em>
                  </p>
                </div>
              )}

            </div>

            {/* Modal Actions Footer */}
            <div className="flex justify-end gap-3 pt-3 border-t border-white/10">
              <button 
                type="button"
                onClick={() => {
                  setSelectedDocForUpload(null);
                  setSignedFile(null);
                  setSignedFileName('');
                  setNaskahDriveUrl('');
                }} 
                className="px-4 py-2.5 bg-[#071526] border border-white/15 text-slate-300 text-xs font-bold rounded-xl cursor-pointer hover:bg-white/5 transition-all"
              >
                Batal
              </button>
              
              <button 
                type="button"
                disabled={isSubmittingNaskah}
                onClick={async () => {
                  if (naskahAttachmentType === 'link') {
                    if (!naskahDriveUrl.trim()) {
                      alert('Mohon masukkan tautan URL Google Drive atau Cloud Storage!');
                      return;
                    }
                    try {
                      const parsed = new URL(naskahDriveUrl.trim());
                      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
                        throw new Error('Invalid protocol');
                      }
                    } catch {
                      alert('Format URL tidak valid. Pastikan tautan diawali http:// atau https://');
                      return;
                    }
                  }

                  setIsSubmittingNaskah(true);
                  try {
                    let publicSignedUrl: string | undefined = undefined;
                    let finalDocName = signedFileName || selectedDocForUpload.rawProposal.finalSignedPdf || `${selectedDocForUpload.id}_Naskah_Resmi_Signed.pdf`;
                    const chosenNomorNaskah = nomorNaskahInput || selectedDocForUpload.nomorNaskah || '';
                    const tglMulai = tanggalMulaiInput || selectedDocForUpload.tanggalMulai || new Date().toISOString().split('T')[0];
                    const tglSelesai = tanggalSelesaiInput || selectedDocForUpload.tanggalSelesai || new Date(new Date().setFullYear(new Date().getFullYear() + 3)).toISOString().split('T')[0];

                    if (naskahAttachmentType === 'upload' && signedFile) {
                      finalDocName = signedFile.name;
                      try {
                        const cleanName = signedFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
                        const filePath = `signed_naskah/${selectedDocForUpload.id}_Signed_${Date.now()}_${cleanName}`;
                        const { error: upErr } = await supabase.storage.from('simkerda-documents').upload(filePath, signedFile, { upsert: true });
                        if (!upErr) {
                          // Bucket 'simkerda-documents' sudah tidak public lagi — gunakan
                          // signed URL (berlaku lama) alih-alih getPublicUrl().
                          const { data: signedData } = await supabase.storage
                            .from('simkerda-documents')
                            .createSignedUrl(filePath, 900); // 15 menit
                          publicSignedUrl = signedData?.signedUrl || filePath;
                        } else {
                          publicSignedUrl = await new Promise<string>((res) => {
                            const r = new FileReader();
                            r.onload = () => res(r.result as string);
                            r.readAsDataURL(signedFile);
                          });
                        }
                        await saveFileBlob(`${selectedDocForUpload.id}_signedPdf`, signedFile);
                        await saveFileBlob(`${selectedDocForUpload.id}_finalSignedPdf`, signedFile);
                        await saveNaskahFileToIndexedDB(selectedDocForUpload.id, signedFile);
                      } catch (err) {
                        console.warn('Storage upload notice:', err);
                      }
                    } else if (naskahAttachmentType === 'link') {
                      publicSignedUrl = naskahDriveUrl.trim();
                      finalDocName = 'Naskah_Resmi_Google_Drive.pdf';
                    }

                    // 1. Update Supabase table directly
                    try {
                      const payloadUpdate: any = {
                        nomor_naskah: chosenNomorNaskah,
                        tanggal_mulai: tglMulai,
                        tanggal_selesai: tglSelesai,
                        signed_date: tglMulai,
                        valid_until: tglSelesai,
                        expiry_status: calculateExpiryStatus(tglSelesai),
                        final_signed_pdf: finalDocName,
                        status: 'Disetujui / Terbit Resmi',
                        attachment_method: naskahAttachmentType,
                        updated_at: new Date().toISOString()
                      };
                      if (naskahAttachmentType === 'link') {
                        payloadUpdate.drive_url = naskahDriveUrl.trim();
                        payloadUpdate.document_url = naskahDriveUrl.trim();
                        payloadUpdate.final_signed_pdf_url = naskahDriveUrl.trim();
                      } else if (publicSignedUrl) {
                        payloadUpdate.final_signed_pdf_url = publicSignedUrl;
                      }

                      await supabase
                        .from('simkerda_proposals')
                        .update(payloadUpdate)
                        .eq('id', selectedDocForUpload.id);
                    } catch (err) {
                      console.error('Direct Supabase update error:', err);
                    }

                    // 2. Save local store
                    saveSimkerdaNaskahDetails(selectedDocForUpload.id, {
                      nomorNaskah: chosenNomorNaskah,
                      tanggalMulai: tglMulai,
                      tanggalSelesai: tglSelesai,
                      finalSignedPdf: finalDocName,
                      finalSignedPdfUrl: publicSignedUrl,
                      driveUrl: naskahAttachmentType === 'link' ? naskahDriveUrl.trim() : undefined,
                      documentUrl: publicSignedUrl,
                      attachmentMethod: naskahAttachmentType,
                    });

                    await refreshProposals();
                    alert(`✅ Naskah Kerja Sama Resmi (${chosenNomorNaskah || 'Terdaftar'}) untuk ${selectedDocForUpload.id} berhasil disimpan ke inventaris digital dan otomatis aktif di EWS & Monev!`);
                    setSelectedDocForUpload(null);
                    setSignedFile(null);
                    setSignedFileName('');
                    setNomorNaskahInput('');
                    setTanggalMulaiInput('');
                    setTanggalSelesaiInput('');
                    setNaskahDriveUrl('');
                  } catch (err: any) {
                    console.error('Error saving naskah details:', err);
                    alert(`Gagal menyimpan naskah: ${err?.message || 'Terjadi kesalahan sistem'}`);
                  } finally {
                    setIsSubmittingNaskah(false);
                  }
                }}
                className="px-5 py-2.5 bg-gradient-to-r from-[#D4AF37] to-amber-500 hover:from-amber-300 hover:to-amber-400 text-[#0A2540] text-xs font-black rounded-xl shadow-lg cursor-pointer transition-all disabled:opacity-50"
              >
                {isSubmittingNaskah ? 'Menyimpan...' : 'Simpan Ke Inventaris Digital'}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* 2. MODAL FORM: DETAIL KERJA SAMA / EDIT METADATA */}
      {selectedDocForMetadata && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn font-sans text-white">
          <div className="glass-card bg-[#0A2540] border border-[#D4AF37]/50 w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl space-y-0 max-h-[92vh] flex flex-col">
            
            {/* Modal Header */}
            <div className="bg-[#071526] px-6 py-4 border-b border-white/10 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-2xl bg-[#D4AF37]/20 border border-[#D4AF37]/40 flex items-center justify-center text-[#D4AF37] font-extrabold">
                  <SlidersHorizontal className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-white">Detail Kerja Sama &amp; Edit Metadata</h3>
                  <p className="text-[11px] text-slate-300">
                    Tiket: <strong className="text-[#D4AF37] font-mono">{selectedDocForMetadata.id}</strong> &bull; Kategori: <strong>{selectedDocForMetadata.category}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDocForMetadata(null)}
                className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form Body */}
            <form onSubmit={handleSaveMetadata} className="p-6 space-y-4 overflow-y-auto custom-scrollbar flex-1 text-xs">
              
              {/* Status Dokumen & Nomor Naskah Banner */}
              <div className="bg-[#071526] p-3.5 rounded-2xl border border-white/10 flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <span className="text-[10px] text-slate-400 font-semibold block">Nomor Naskah Resmi:</span>
                  <span className="font-mono font-extrabold text-amber-300 text-xs">
                    {selectedDocForMetadata.nomorNaskah || selectedDocForMetadata.nomor_naskah || '(Belum Diterbitkan - Gunakan Menu Kelola Naskah)'}
                  </span>
                </div>
                <div className="space-y-0.5 text-right">
                  <span className="text-[10px] text-slate-400 font-semibold block">Status Monev:</span>
                  <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded-full text-[10px] font-bold">
                    {selectedDocForMetadata.status}
                  </span>
                </div>
              </div>

              {/* Judul Kerja Sama */}
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1">
                  Judul Kerja Sama <span className="text-red-400">*</span>
                </label>
                <textarea
                  rows={2}
                  required
                  value={metadataJudul}
                  onChange={(e) => setMetadataJudul(e.target.value)}
                  className="w-full bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none resize-none font-medium leading-relaxed"
                />
              </div>

              {/* Mitra & PIC */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1">
                    Nama Instansi / Mitra Kerja Sama <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={metadataPartner}
                    onChange={(e) => setMetadataPartner(e.target.value)}
                    placeholder="Nama Instansi / Perusahaan Mitra..."
                    className="w-full bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1">
                    Nama Kontak Person / PIC
                  </label>
                  <input
                    type="text"
                    value={metadataContactPerson}
                    onChange={(e) => setMetadataContactPerson(e.target.value)}
                    placeholder="Nama PIC Mitra..."
                    className="w-full bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Kontak HP & Email */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1">
                    No. HP / WhatsApp PIC
                  </label>
                  <input
                    type="text"
                    value={metadataPhone}
                    onChange={(e) => setMetadataPhone(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className="w-full bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1">
                    Email Resmi
                  </label>
                  <input
                    type="email"
                    value={metadataEmail}
                    onChange={(e) => setMetadataEmail(e.target.value)}
                    placeholder="email@instansi.com"
                    className="w-full bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none font-mono"
                  />
                </div>
              </div>

              {/* OPD Pengampu */}
              <div>
                <SearchableOpdSelect
                  label={
                    <span className="flex items-center gap-1">
                      <span>OPD Pengampu Pemkot Bontang</span>
                      <span className="text-red-400">*</span>
                    </span>
                  }
                  options={BONTANG_OPD_LIST}
                  value={metadataOpd}
                  onChange={setMetadataOpd}
                  placeholder="Pilih OPD Pengampu..."
                />
              </div>

              {/* OPD Terkait (Opsional) */}
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1">
                  Perangkat Daerah / OPD Terkait (Opsional)
                </label>
                <OpdMultiSelect
                  selectedOpds={metadataOpdTerkait}
                  onChange={setMetadataOpdTerkait}
                  placeholder="Pilih OPD terkait jika ada (opsional)..."
                  excludeOpd={metadataOpd}
                />
              </div>

              {/* Cascading Dropdown: 7 Program Unggulan Kota Bontang */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#071526] p-4 rounded-2xl border border-white/10">
                <div>
                  <label className="block text-xs font-bold text-[#D4AF37] mb-1">
                    🎯 Kategori Program Unggulan (7 Pilar)
                  </label>
                  <select
                    value={metadataPriorityCategory}
                    onChange={(e) => handleMetadataCategoryChange(e.target.value)}
                    className="w-full bg-[#0A2540] border border-[#D4AF37]/50 focus:border-[#D4AF37] rounded-xl p-2.5 text-xs text-white focus:outline-none font-bold"
                  >
                    {BONTANG_PRIORITY_PROGRAMS.map((prog) => (
                      <option key={prog.id} value={prog.name}>{prog.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <SearchableSubProgramSelect
                    label={
                      <div className="flex items-center justify-between mb-1">
                        <span className="block text-xs font-bold text-slate-200">📌 Rincian Program Aksi / Sub-Program</span>
                        <span className="text-[10px] text-emerald-400 font-mono font-bold">
                          ({(BONTANG_PRIORITY_PROGRAMS.find(p => p.name === metadataPriorityCategory)?.subPrograms || []).length} Pilihan)
                        </span>
                      </div>
                    }
                    options={BONTANG_PRIORITY_PROGRAMS.find(p => p.name === metadataPriorityCategory)?.subPrograms || []}
                    value={metadataPrioritySub}
                    onChange={setMetadataPrioritySub}
                    placeholder="Pilih / Cari Rincian Sub-Program..."
                    required
                  />
                </div>
              </div>

              {/* Fokus Urusan Pemerintahan Daerah Checklist (*Wajib Minimal 1) */}
              <div className="space-y-2 bg-[#071526] p-4 rounded-2xl border border-white/10">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-200">
                    Fokus Urusan Pemerintahan Daerah <span className="text-red-400">(*Wajib Minimal 1)</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={selectAllMetadataUrusan}
                      className="text-[10.5px] font-bold text-[#D4AF37] hover:underline bg-[#D4AF37]/10 px-2.5 py-1 rounded border border-[#D4AF37]/30 cursor-pointer transition-all hover:bg-[#D4AF37]/20"
                    >
                      Pilih Semua
                    </button>
                    <button
                      type="button"
                      onClick={clearAllMetadataUrusan}
                      className="text-[10.5px] font-bold text-slate-400 hover:text-white bg-slate-800 px-2.5 py-1 rounded border border-white/10 cursor-pointer transition-all hover:bg-slate-700"
                    >
                      Bersihkan
                    </button>
                  </div>
                </div>

                <div className="max-h-48 overflow-y-auto p-3 bg-slate-900/60 rounded-xl border border-slate-700/60 grid grid-cols-1 md:grid-cols-3 gap-2 custom-scrollbar">
                  {URUSAN_PEMERINTAHAN_LIST.map((urusan, idx) => {
                    const isChecked = metadataUrusanList.includes(urusan);
                    return (
                      <label
                        key={idx}
                        onClick={() => toggleMetadataUrusan(urusan)}
                        className={`flex items-center gap-2 p-2 rounded-xl border text-xs cursor-pointer transition-all ${
                          isChecked
                            ? 'bg-amber-500/20 border-amber-400 text-amber-300 font-extrabold shadow-sm'
                            : 'bg-[#0A2540]/60 border-white/5 text-slate-300 hover:bg-white/5'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}}
                          className="w-3.5 h-3.5 accent-amber-400 rounded cursor-pointer"
                        />
                        <span className="truncate" title={urusan}>{urusan}</span>
                      </label>
                    );
                  })}
                </div>

                {metadataUrusanList.length === 0 && (
                  <p className="text-[11px] text-amber-400 font-medium animate-fadeIn">
                    * Peringatan: Silakan centang minimal 1 (satu) Fokus Urusan Pemerintahan Daerah.
                  </p>
                )}
              </div>

              {/* Deskripsi / Catatan Tambahan */}
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1">
                  Deskripsi &amp; Ringkasan Kerja Sama
                </label>
                <textarea
                  rows={3}
                  value={metadataDescription}
                  onChange={(e) => setMetadataDescription(e.target.value)}
                  placeholder="Keterangan singkat ruang lingkup kerja sama..."
                  className="w-full bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none resize-none leading-relaxed"
                />
              </div>

              {/* Footer Actions */}
              <div className="pt-3 border-t border-white/10 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedDocForMetadata(null)}
                  className="px-4 py-2.5 bg-[#071526] border border-white/15 text-slate-300 rounded-xl hover:bg-white/5 font-bold cursor-pointer transition-all"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={isSavingMetadata}
                  className="px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-extrabold rounded-xl shadow-lg hover:shadow-emerald-500/20 border border-emerald-400/40 cursor-pointer transition-all disabled:opacity-50"
                >
                  {isSavingMetadata ? 'Menyimpan...' : '💾 Simpan Perubahan Metadata'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* 2. MODAL FORM "INPUT MANUAL NASKAH KERJA SAMA (LEGACY DATA)" */}
      {isLegacyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn font-sans text-white">
          <div className="glass-card bg-[#0A2540] border border-emerald-500/50 w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl space-y-0 max-h-[90vh] flex flex-col">
            
            {/* Modal Header */}
            <div className="bg-[#071526] px-6 py-4 border-b border-white/10 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 font-extrabold">
                  ➕
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-white">Input Manual Naskah Kerja Sama (Legacy Data)</h3>
                  <p className="text-[11px] text-slate-300">Input arsip dokumen lama yang telah terbit resmi tanpa melalui draf pengajuan baru</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsLegacyModalOpen(false)}
                className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body / Form */}
            <form onSubmit={handleSaveLegacyProposal} className="p-6 space-y-4 overflow-y-auto custom-scrollbar flex-1 text-xs">
              
              {/* No. Naskah Resmi */}
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1">
                  Nomor Naskah Kerja Sama Resmi <span className="text-red-400">*Wajib</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: 180/123/PEM/2024..."
                  value={legacyForm.nomorNaskah}
                  onChange={(e) => setLegacyForm({ ...legacyForm, nomorNaskah: e.target.value })}
                  className="w-full bg-[#071526] border border-emerald-500/40 focus:border-emerald-400 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none font-mono"
                />
              </div>

              {/* Kategori Utama (Radio Options) & Sub-Kategori Dropdown */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1.5">Kategori Utama Kerja Sama</label>
                  <div className="grid grid-cols-2 gap-2 bg-[#071526] p-1.5 rounded-xl border border-white/15">
                    <button
                      type="button"
                      onClick={() => setLegacyForm({ ...legacyForm, category: 'KSDD' })}
                      className={`py-2 px-3 text-xs font-extrabold rounded-lg transition-all text-center ${
                        legacyForm.category === 'KSDD' ? 'bg-emerald-500 text-white shadow-md' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      KSDD (Pemda)
                    </button>
                    <button
                      type="button"
                      onClick={() => setLegacyForm({ ...legacyForm, category: 'KSDPK' })}
                      className={`py-2 px-3 text-xs font-extrabold rounded-lg transition-all text-center ${
                        legacyForm.category === 'KSDPK' ? 'bg-emerald-500 text-white shadow-md' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      KSDPK (Pihak Ke-3)
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1.5">Sub-Kategori / Bentuk Dokumen</label>
                  <select
                    value={legacyForm.docType}
                    onChange={(e) => setLegacyForm({ ...legacyForm, docType: e.target.value })}
                    className="w-full bg-[#071526] border border-white/15 focus:border-emerald-400 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none font-medium"
                  >
                    <option value="Kesepakatan Bersama (KSB)">Kesepakatan Bersama (KSB)</option>
                    <option value="Perjanjian Kerja Sama (PKS)">Perjanjian Kerja Sama (PKS)</option>
                    <option value="Sinergi Perencanaan & Pembangunan (Nota Kesepakatan & Rencana Kerja)">Sinergi Perencanaan &amp; Pembangunan</option>
                  </select>
                </div>
              </div>

              {/* Judul Kerja Sama */}
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1">
                  Judul Kerja Sama <span className="text-red-400">*Wajib</span>
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="Contoh: Kesepakatan Bersama antara Pemkot Bontang dengan PT. X tentang..."
                  value={legacyForm.judulKerjaSama}
                  onChange={(e) => setLegacyForm({ ...legacyForm, judulKerjaSama: e.target.value })}
                  className="w-full bg-[#071526] border border-white/15 focus:border-emerald-400 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none resize-none font-medium leading-relaxed"
                />
              </div>

              {/* Nama Mitra & OPD Pengampu */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1">
                    Nama Mitra / Instansi Pihak Ketiga <span className="text-red-400">*Wajib</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Nama Instansi / Perusahaan Mitra..."
                    value={legacyForm.partnerName}
                    onChange={(e) => setLegacyForm({ ...legacyForm, partnerName: e.target.value })}
                    className="w-full bg-[#071526] border border-white/15 focus:border-emerald-400 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none"
                  />
                </div>

                <div>
                  <SearchableOpdSelect
                    label="OPD Pengampu Pemkot Bontang"
                    options={BONTANG_OPD_LIST}
                    value={legacyForm.opdPengampu}
                    onChange={(val) => setLegacyForm({ ...legacyForm, opdPengampu: val })}
                    placeholder="Pilih OPD Pengampu..."
                  />
                </div>
              </div>

              {/* Multi-Select OPD Terkait (Opsional) */}
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1">
                  Perangkat Daerah / OPD Terkait (Opsional)
                </label>
                <OpdMultiSelect
                  selectedOpds={legacyForm.opdTerkait}
                  onChange={(opds) => setLegacyForm({ ...legacyForm, opdTerkait: opds })}
                  placeholder="Pilih OPD terkait jika ada (opsional)..."
                  excludeOpd={legacyForm.opdPengampu}
                />
              </div>

              {/* Cascading Dropdown: Keterkaitan 7 Program Unggulan Kota Bontang in Legacy Modal */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#071526] p-4 rounded-2xl border border-white/10">
                <div>
                  <label className="block text-xs font-bold text-[#D4AF37] mb-1">
                    Kategori Program Unggulan (7 Pilar) <span className="text-red-400">*Wajib</span>
                  </label>
                  <select
                    value={legacyForm.priorityProgramCategory}
                    onChange={(e) => {
                      const newCat = e.target.value;
                      const catObj = BONTANG_PRIORITY_PROGRAMS.find(p => p.name === newCat);
                      setLegacyForm({
                        ...legacyForm,
                        priorityProgramCategory: newCat,
                        priorityProgramSub: catObj && catObj.subPrograms.length > 0 ? catObj.subPrograms[0] : ''
                      });
                    }}
                    className="w-full bg-[#0A2540] border border-[#D4AF37]/50 focus:border-[#D4AF37] rounded-xl px-3 py-2 text-xs text-white focus:outline-none font-bold"
                  >
                    {BONTANG_PRIORITY_PROGRAMS.map((prog) => (
                      <option key={prog.id} value={prog.name}>{prog.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <SearchableSubProgramSelect
                    label={
                      <div className="flex items-center justify-between mb-1">
                        <span className="block text-xs font-bold text-slate-200">Rincian Program Aksi / Sub-Program</span>
                        <span className="text-red-400 text-xs font-bold">*Wajib</span>
                      </div>
                    }
                    options={BONTANG_PRIORITY_PROGRAMS.find(p => p.name === legacyForm.priorityProgramCategory)?.subPrograms || []}
                    value={legacyForm.priorityProgramSub}
                    onChange={(val) => setLegacyForm({ ...legacyForm, priorityProgramSub: val })}
                    placeholder="Pilih / Cari Rincian Sub-Program..."
                    required
                  />
                </div>
              </div>

              {/* Fokus Urusan Pemerintahan Daerah Checklist (*Wajib Minimal 1) */}
              <div className="space-y-2 bg-[#071526] p-4 rounded-2xl border border-white/10">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-200">
                    Fokus Urusan Pemerintahan Daerah <span className="text-red-400">(*Wajib Minimal 1)</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={selectAllLegacyUrusan}
                      className="text-[10.5px] font-bold text-[#D4AF37] hover:underline bg-[#D4AF37]/10 px-2.5 py-1 rounded border border-[#D4AF37]/30 cursor-pointer transition-all hover:bg-[#D4AF37]/20"
                    >
                      Pilih Semua
                    </button>
                    <button
                      type="button"
                      onClick={clearAllLegacyUrusan}
                      className="text-[10.5px] font-bold text-slate-400 hover:text-white bg-slate-800 px-2.5 py-1 rounded border border-white/10 cursor-pointer transition-all hover:bg-slate-700"
                    >
                      Bersihkan
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 max-h-56 overflow-y-auto p-3 bg-slate-900/60 rounded-xl border border-slate-700/60 custom-scrollbar">
                  {URUSAN_PEMERINTAHAN_LIST.map((urusan, idx) => {
                    const isChecked = selectedUrusanList.includes(urusan);
                    return (
                      <label
                        key={idx}
                        onClick={() => toggleLegacyUrusan(urusan)}
                        className={`flex items-center gap-2.5 p-2 rounded-xl border text-xs cursor-pointer transition-all ${
                          isChecked
                            ? 'bg-emerald-500/20 border-emerald-500 text-white font-extrabold shadow-sm'
                            : 'bg-[#0A2540]/60 border-white/5 text-slate-300 hover:bg-white/5'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}}
                          className="w-3.5 h-3.5 accent-emerald-500 rounded cursor-pointer"
                        />
                        <span className="truncate" title={urusan}>{urusan}</span>
                      </label>
                    );
                  })}
                </div>

                {selectedUrusanList.length === 0 && (
                  <p className="text-[11px] text-amber-400 font-medium animate-fadeIn">
                    * Peringatan: Silakan centang minimal 1 (satu) Fokus Urusan Pemerintahan Daerah.
                  </p>
                )}
              </div>

              {/* Masa Berlaku Dokumen (Tanggal Mulai & Selesai) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#071526] p-4 rounded-2xl border border-white/10">
                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1">
                    Tanggal Mulai / Penetapan <span className="text-red-400">*Wajib</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={legacyForm.tanggalMulai}
                    onChange={(e) => setLegacyForm({ ...legacyForm, tanggalMulai: e.target.value })}
                    className="w-full bg-[#0A2540] border border-white/15 focus:border-emerald-400 rounded-xl p-2.5 text-xs text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1">
                    Tanggal Berakhir Naskah <span className="text-red-400">*Wajib</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={legacyForm.tanggalSelesai}
                    onChange={(e) => setLegacyForm({ ...legacyForm, tanggalSelesai: e.target.value })}
                    className="w-full bg-[#0A2540] border border-white/15 focus:border-emerald-400 rounded-xl p-2.5 text-xs text-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Lampiran Berkas Naskah Resmi Signed TTD */}
              <div className="space-y-3 bg-[#071526] p-4 rounded-2xl border border-emerald-500/30">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="block text-xs font-bold text-slate-200">
                    Lampiran Berkas Naskah Resmi Signed TTD <span className="text-red-400">*Wajib</span>
                  </label>
                  <span className="text-[10px] text-emerald-400 font-semibold bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20 w-fit">
                    Pilih salah satu metode
                  </span>
                </div>

                {/* Tab Switcher / Toggle */}
                <div className="grid grid-cols-2 gap-2 bg-[#0A2540] p-1.5 rounded-xl border border-white/15">
                  <button
                    type="button"
                    onClick={() => setLegacyAttachmentType('upload')}
                    className={`py-2 px-3 text-xs font-extrabold rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      legacyAttachmentType === 'upload'
                        ? 'bg-emerald-500 text-white shadow-md'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <span>📄</span>
                    <span>Upload Berkas PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLegacyAttachmentType('link')}
                    className={`py-2 px-3 text-xs font-extrabold rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      legacyAttachmentType === 'link'
                        ? 'bg-emerald-500 text-white shadow-md'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <span>🔗</span>
                    <span>Tautkan Link Google Drive / Cloud</span>
                  </button>
                </div>

                {/* Conditional Input Form */}
                {legacyAttachmentType === 'upload' ? (
                  <div className="space-y-2 pt-1 animate-fadeIn">
                    <input
                      type="file"
                      accept=".pdf"
                      required={legacyAttachmentType === 'upload' && !legacySignedFile}
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          setLegacySignedFile(e.target.files[0]);
                        }
                      }}
                      className="w-full bg-[#0A2540] border border-emerald-500/40 rounded-xl p-2.5 text-xs text-white file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-emerald-500 file:text-white hover:file:bg-emerald-400 cursor-pointer"
                    />
                    {legacySignedFile && (
                      <div className="flex items-center gap-2 text-[11px] text-emerald-300 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Berkas terpilih: <strong>{legacySignedFile.name}</strong> ({(legacySignedFile.size / 1024).toFixed(1)} KB)</span>
                      </div>
                    )}
                    <p className="text-[10px] text-slate-400">
                      Berkas PDF akan disimpan langsung ke IndexedDB / storage aman sebagai naskah terbit resmi yang siap diunduh.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2 pt-1 animate-fadeIn">
                    <div className="relative">
                      <input
                        type="url"
                        required={legacyAttachmentType === 'link'}
                        placeholder="https://drive.google.com/... atau link cloud dokumen"
                        value={legacyDriveUrl}
                        onChange={(e) => setLegacyDriveUrl(e.target.value)}
                        className="w-full bg-[#0A2540] border border-emerald-500/40 focus:border-emerald-400 rounded-xl px-4 py-2.5 pl-9 text-xs text-white placeholder-slate-500 focus:outline-none font-mono"
                      />
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                    </div>
                    <p className="text-[10px] text-slate-400">
                      Tautkan link Google Drive / Cloud Storage dokumen naskah. Pastikan hak akses publik atau organisasi telah dibuka.
                    </p>
                  </div>
                )}
              </div>

              {/* Modal Footer Buttons */}
              <div className="pt-4 border-t border-white/10 flex justify-end gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsLegacyModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingLegacy}
                  className="px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white text-xs font-extrabold rounded-xl shadow-lg border border-emerald-400/40 flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingLegacy ? (
                    <span>Menyimpan ke IndexedDB...</span>
                  ) : (
                    <span>💾 Simpan Arsip Naskah & Aktifkan EWS</span>
                  )}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* 3. MODAL: KELOLA & TAMBAH DOKUMEN MONEV (MULTI-DOKUMEN PERIODIK) */}
      {selectedProposalForMonev && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn font-sans text-white">
          <div className="glass-card bg-[#0A2540] border border-amber-500/50 w-full max-w-3xl rounded-3xl overflow-hidden shadow-2xl space-y-0 max-h-[92vh] flex flex-col">
            
            {/* Modal Header */}
            <div className="bg-[#071526] px-6 py-4 border-b border-white/10 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 font-extrabold">
                  <Activity className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-white">Kelola &amp; Tambah Dokumen Monitoring &amp; Evaluasi (Monev)</h3>
                  <p className="text-[11px] text-slate-300">
                    Sistem Multi-Dokumen Evaluasi Berkala per-OPD
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProposalForMonev(null)}
                className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto custom-scrollbar flex-1 text-xs">
              
              {/* Informasi Naskah Banner */}
              <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 pb-2">
                  <div>
                    <span className="text-[10px] text-slate-400 font-semibold block uppercase">Nomor Naskah Resmi:</span>
                    <span className="font-mono font-extrabold text-amber-300 text-xs">
                      {selectedProposalForMonev.nomorNaskah || selectedProposalForMonev.nomor_naskah || selectedProposalForMonev.id}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 font-semibold block uppercase">OPD Pengampu:</span>
                    <span className="font-bold text-white text-xs">
                      {selectedProposalForMonev.opdPengampu || selectedProposalForMonev.opd || 'Bagian Pemerintahan'}
                    </span>
                  </div>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-semibold block uppercase">Judul Kerja Sama:</span>
                  <p className="text-xs font-semibold text-slate-200 line-clamp-2 mt-0.5">
                    {selectedProposalForMonev.judulKerjaSama || selectedProposalForMonev.description}
                  </p>
                </div>
                <div className="flex items-center gap-3 pt-1 text-[11px] text-slate-400">
                  <span>Mitra: <strong className="text-white">{selectedProposalForMonev.applicantInstitution}</strong></span>
                  <span>&bull;</span>
                  <span>Masa Berlaku: <strong className="text-white font-mono">{selectedProposalForMonev.tanggalMulai || '-'} s.d {selectedProposalForMonev.tanggalSelesai || '-'}</strong></span>
                </div>
              </div>

              {/* 1. Bar Kontrol Atas & Daftar Berkas Monev Berkala */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    📊 Daftar Berkas Monev Berkala ({monevList.length})
                  </h4>
                  {!isAddingNewMonev && (
                    <button
                      type="button"
                      onClick={() => setIsAddingNewMonev(true)}
                      className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5 shadow-md cursor-pointer"
                    >
                      + Tambah Dokumen Periode Baru
                    </button>
                  )}
                </div>

                {/* List Item Dokumen Monev */}
                {monevList.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-700/70 rounded-xl bg-slate-900/30">
                    Belum ada dokumen Monev yang ditambahkan untuk naskah ini.
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1 custom-scrollbar">
                    {monevList.map((item, idx) => {
                      const isPdf = item.attachment_method === 'pdf' || (!item.attachment_method && Boolean(item.file_url));
                      const fileTarget = isPdf ? item.file_url : item.drive_url;

                      return (
                        <div 
                          key={item.id || idx} 
                          className="p-3 bg-slate-900/80 border border-slate-700/80 rounded-xl flex items-center justify-between gap-3 hover:border-slate-600 transition-colors"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="px-2 py-0.5 rounded bg-amber-400/20 text-amber-300 font-bold text-xs border border-amber-400/30">
                                Periode: {item.bulan} {item.tahun}
                              </span>
                              <span className="text-[10px] text-slate-400">
                                {isPdf ? '📄 File PDF' : '🔗 Google Drive'}
                              </span>
                              <span className="text-[10px] text-slate-500">
                                &bull; {item.uploaded_at ? new Date(item.uploaded_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}
                              </span>
                            </div>
                            {item.catatan && (
                              <p className="text-xs text-slate-300 mt-1 truncate max-w-md">{item.catatan}</p>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {/* Link Buka Berkas */}
                            {isPdf && item.file_url ? (
                              <button
                                type="button"
                                onClick={() => handleOpenFilePreview(
                                  item.file_name || `Monev_${item.bulan}_${item.tahun}.pdf`,
                                  `Laporan Monev ${item.bulan} ${item.tahun} - ${selectedProposalForMonev.opdPengampu || selectedProposalForMonev.opd || 'OPD'}`,
                                  item.file_url,
                                  'Admin Monev SETDA',
                                  item.uploaded_at?.split('T')[0] || new Date().toISOString().split('T')[0],
                                  selectedProposalForMonev.id
                                )}
                                className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 hover:text-white rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 border border-slate-700 cursor-pointer"
                              >
                                👁️ Buka Berkas
                              </button>
                            ) : fileTarget ? (
                              <a
                                href={fileTarget}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 hover:text-white rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 border border-slate-700"
                              >
                                👁️ Buka Berkas
                              </a>
                            ) : null}

                            {/* Hapus Item */}
                            <button
                              type="button"
                              onClick={() => handleDeleteMonevItem(idx)}
                              className="p-1.5 text-rose-400 hover:bg-rose-500/20 hover:text-rose-300 rounded-lg transition-colors cursor-pointer"
                              title="Hapus periode ini"
                            >
                              🗑️
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 2. Form Input Periode Baru (Tampil saat isAddingNewMonev === true) */}
              {isAddingNewMonev && (
                <form onSubmit={handleSaveNewMonev} className="p-4 bg-slate-900/90 border border-amber-500/40 rounded-2xl space-y-4 animate-fadeIn">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <div className="flex items-center gap-2">
                      <PlusCircle className="w-4 h-4 text-amber-400" />
                      <h4 className="text-xs font-extrabold text-white uppercase tracking-wider">Input Dokumen Monev Periode Baru</h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsAddingNewMonev(false)}
                      className="text-slate-400 hover:text-white text-xs font-bold cursor-pointer"
                    >
                      Tutup Form ✕
                    </button>
                  </div>

                  {/* Periode Bulan & Tahun */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-200 mb-1">
                        Bulan Evaluasi <span className="text-red-400">*Wajib</span>
                      </label>
                      <select
                        value={monevMonth}
                        onChange={(e) => setMonevMonth(e.target.value)}
                        className="w-full bg-[#0A2540] border border-white/15 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-white focus:outline-none font-semibold"
                      >
                        {MONTH_NAMES_INDONESIA.map((bln) => (
                          <option key={bln} value={bln}>{bln}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-200 mb-1">
                        Tahun Evaluasi <span className="text-red-400">*Wajib</span>
                      </label>
                      <select
                        value={monevYear}
                        onChange={(e) => setMonevYear(e.target.value)}
                        className="w-full bg-[#0A2540] border border-white/15 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-white focus:outline-none font-semibold font-mono"
                      >
                        {getAvailableYearsUntilCurrent(2020).map((yr) => (
                          <option key={yr} value={yr}>{yr}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Judul/Catatan Evaluasi Singkat */}
                  <div>
                    <label className="block text-xs font-bold text-slate-200 mb-1">
                      Catatan / Keterangan Evaluasi Singkat (Opsional)
                    </label>
                    <input
                      type="text"
                      value={monevCatatan}
                      onChange={(e) => setMonevCatatan(e.target.value)}
                      placeholder="Contoh: Laporan Monev Semester I / Triwulan II, realisasi target 85%..."
                      className="w-full bg-[#0A2540] border border-white/15 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none"
                    />
                  </div>

                  {/* Metode Unggah Berkas Monev */}
                  <div className="space-y-3 pt-1">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-bold text-slate-200">
                        Lampiran Berkas Laporan Monev <span className="text-red-400">*Wajib</span>
                      </label>
                      <span className="text-[10px] text-amber-400 font-semibold bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                        Pilih salah satu metode
                      </span>
                    </div>

                    {/* Toggle Upload vs Link */}
                    <div className="grid grid-cols-2 gap-2 bg-[#0A2540] p-1.5 rounded-xl border border-white/15">
                      <button
                        type="button"
                        onClick={() => setMonevAttachmentType('pdf')}
                        className={`py-1.5 px-3 text-xs font-extrabold rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
                          monevAttachmentType === 'pdf'
                            ? 'bg-amber-500 text-[#0A2540] shadow-md font-black'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        <span>📄</span>
                        <span>Upload Berkas PDF</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setMonevAttachmentType('drive')}
                        className={`py-1.5 px-3 text-xs font-extrabold rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
                          monevAttachmentType === 'drive'
                            ? 'bg-amber-500 text-[#0A2540] shadow-md font-black'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        <span>🔗</span>
                        <span>Tautkan Link Google Drive</span>
                      </button>
                    </div>

                    {monevAttachmentType === 'pdf' ? (
                      <div className="space-y-2 animate-fadeIn">
                        <input
                          type="file"
                          accept=".pdf"
                          required={monevAttachmentType === 'pdf' && !monevFile}
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              setMonevFile(e.target.files[0]);
                            }
                          }}
                          className="w-full bg-[#0A2540] border border-amber-500/40 rounded-xl p-2.5 text-xs text-white file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-amber-500 file:text-[#0A2540] hover:file:bg-amber-400 cursor-pointer"
                        />
                        {monevFile && (
                          <div className="flex items-center gap-2 text-[11px] text-amber-300 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Berkas terpilih: <strong>{monevFile.name}</strong> ({(monevFile.size / 1024).toFixed(1)} KB)</span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2 animate-fadeIn">
                        <div className="relative">
                          <input
                            type="url"
                            required={monevAttachmentType === 'drive'}
                            placeholder="https://drive.google.com/... atau link cloud storage laporan monev"
                            value={monevDriveUrl}
                            onChange={(e) => setMonevDriveUrl(e.target.value)}
                            className="w-full bg-[#0A2540] border border-amber-500/40 focus:border-amber-400 rounded-xl px-4 py-2.5 pl-9 text-xs text-white placeholder-slate-500 focus:outline-none font-mono"
                          />
                          <ExternalLink className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-2 flex items-center justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={() => setIsAddingNewMonev(false)}
                      className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmittingMonev}
                      className="px-5 py-2 bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-[#0A2540] font-extrabold text-xs rounded-xl shadow-lg border border-amber-400/50 flex items-center gap-2 cursor-pointer transition-all disabled:opacity-50"
                    >
                      {isSubmittingMonev ? 'Menyimpan...' : '💾 Simpan Periode Ini'}
                    </button>
                  </div>
                </form>
              )}

            </div>

            {/* Modal Footer */}
            <div className="bg-[#071526] px-6 py-3.5 border-t border-white/10 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setSelectedProposalForMonev(null)}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl cursor-pointer transition-colors"
              >
                Tutup
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Global Document Viewer Modal */}
      {previewFileName && (
        <DocumentViewerModal
          fileName={previewFileName}
          fileUrl={previewFileUrl}
          proposalId={previewProposalId}
          applicant={previewApplicant}
          uploaderRole={previewUploaderRole}
          uploadDate={previewUploadDate}
          onClose={() => {
            setPreviewFileName(null);
            setPreviewFileUrl(undefined);
            setPreviewProposalId(undefined);
            setPreviewUploaderRole(undefined);
            setPreviewUploadDate(undefined);
          }}
        />
      )}

      {/* Rekapitulasi Inventaris Naskah Kerja Sama PDF Modal */}
      <SimkerdaRekapPdfModal
        isOpen={isPrintRekapOpen}
        onClose={() => setIsPrintRekapOpen(false)}
        dataList={filteredInventory}
        activeFilters={{
          category: selectedCategory,
          subCategory: selectedSubCategory,
          priorityProgram: priorityProgramFilter,
          searchQuery: searchQuery,
          year: selectedYear,
        }}
        adminUser={adminUser}
      />

      {/* Universal App Footer */}
      <AppFooter />
    </div>
  );
}
