'use client';

import { reportingYear } from '@/lib/dateUtils';
import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  FileText,
  Landmark,
  Award,
  Sparkles,
  ArrowLeft,
  ChevronRight,
  PlaneTakeoff,
  Globe2,
  Briefcase,
  Users2,
  UserMinus,
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  Search,
  Filter,
  Plus,
  UploadCloud,
  File,
  Download,
  Eye,
  Trash2,
  ArrowRight,
  Building2,
  UserCheck,
  ShieldCheck,
  Calendar,
  Layers,
  ChevronDown,
  RefreshCw,
  ExternalLink,
  HelpCircle,
  CheckSquare,
  Square,
  Send,
  Edit3,
  FileCheck2,
  FolderCheck,
  CreditCard,
  MapPin
} from 'lucide-react';
import { getSimkerdaSession, isSuperAdminRole, SimkerdaUser } from '@/lib/simkerdaAuth';
import { SimkerdaNavbar } from '@/components/simkerda/Navbar';
import { AppFooter } from '@/components/layout/AppFooter';
import {
  FasilitasiRequest,
  FasilitasiServiceId,
  FasilitasiStatus,
  FasilitasiUploadedDoc,
  FinalIssuedDocument,
  FASILITASI_SERVICES,
  getStatusBadge,
  fetchAllFasilitasiRequests,
  saveFasilitasiRequest,
  deleteFasilitasiRequest,
  uploadFasilitasiDocument,
  exportFasilitasiToExcel,
  exportFasilitasiToPDF,
  isPdlnService,
  isIzinPentingService,
  isForeignTravelService,
  calculateTieredStatusAndStep,
  updateFasilitasiDocuments,
  PublishedDocuments,
  TieredPublishedDoc,
  downloadFasilitasiDocument
} from '@/lib/otdaFasilitasiStore';

export default function OtdaFasilitasiAdminPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<SimkerdaUser | null>(null);
  const [requests, setRequests] = useState<FasilitasiRequest[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('ALL');
  const [selectedServiceFilter, setSelectedServiceFilter] = useState<string>('ALL');
  const [selectedInstitutionFilter, setSelectedInstitutionFilter] = useState<string>('ALL');

  // Verification & Processing Modal State
  const [activeModalRequest, setActiveModalRequest] = useState<FasilitasiRequest | null>(null);
  const [modalMode, setModalMode] = useState<'verify' | 'issue' | 'detail' | null>(null);

  // Form State for Verification & Status Update
  const [tempStatus, setTempStatus] = useState<FasilitasiStatus>('VERIFIKASI');
  const [tempNotes, setTempNotes] = useState<string>('');
  const [docVerificationsState, setDocVerificationsState] = useState<Record<string, { status: 'approved' | 'rejected' | 'pending'; notes: string }>>({});

  // Tiered Issuing Document State (Super Admin)
  // Step 1: Surat Wali Kota
  const [walikotaNumber, setWalikotaNumber] = useState<string>('');
  const [walikotaDate, setWalikotaDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [walikotaFile, setWalikotaFile] = useState<{ url: string; fileName: string; fileSize?: number } | null>(null);
  const [isUploadingWalikota, setIsUploadingWalikota] = useState<boolean>(false);

  // Step 2: Surat Gubernur
  const [gubernurNumber, setGubernurNumber] = useState<string>('');
  const [gubernurDate, setGubernurDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [gubernurFile, setGubernurFile] = useState<{ url: string; fileName: string; fileSize?: number } | null>(null);
  const [isUploadingGubernur, setIsUploadingGubernur] = useState<boolean>(false);

  // Step 3 (PDLN): Surat Kemendagri
  const [kemendagriNumber, setKemendagriNumber] = useState<string>('');
  const [kemendagriDate, setKemendagriDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [kemendagriFile, setKemendagriFile] = useState<{ url: string; fileName: string; fileSize?: number } | null>(null);
  const [isUploadingKemendagri, setIsUploadingKemendagri] = useState<boolean>(false);

  // Step 4 (PDLN): Surat Kemensetneg
  const [kemensetnegNumber, setKemensetnegNumber] = useState<string>('');
  const [kemensetnegDate, setKemensetnegDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [kemensetnegFile, setKemensetnegFile] = useState<{ url: string; fileName: string; fileSize?: number } | null>(null);
  const [isUploadingKemensetneg, setIsUploadingKemensetneg] = useState<boolean>(false);

  const [issuingNotes, setIssuingNotes] = useState<string>('');
  const [isSavingProcess, setIsSavingProcess] = useState<boolean>(false);

  // Check if current user is Super Admin
  const isSuperAdmin = useMemo(() => {
    if (!currentUser) return false;
    return isSuperAdminRole(currentUser.role);
  }, [currentUser]);

  useEffect(() => {
    document.title = 'Portal Verifikator Super Admin Fasilitasi OTDA | Setda Bontang';
    const session = getSimkerdaSession();
    setCurrentUser(session);

    loadRequests();

    const handleSync = () => {
      loadRequests();
    };

    window.addEventListener('simkerda_otda_fasilitasi_synced', handleSync);
    return () => {
      window.removeEventListener('simkerda_otda_fasilitasi_synced', handleSync);
    };
  }, []);

  const loadRequests = async () => {
    setIsLoading(true);
    const data = await fetchAllFasilitasiRequests({ isSuperAdmin: true });
    setRequests(data);
    setIsLoading(false);
  };

  // Distinct list of institutions for filter
  const institutionList = useMemo(() => {
    const setInst = new Set<string>();
    requests.forEach(r => {
      if (r.institution) setInst.add(r.institution);
      if (r.partai_politik) setInst.add(`Fraksi / Partai ${r.partai_politik}`);
    });
    return Array.from(setInst);
  }, [requests]);

  // Filtered requests
  const filteredRequests = useMemo(() => {
    return requests.filter(req => {
      if (selectedStatusFilter !== 'ALL' && req.status !== selectedStatusFilter) return false;
      if (selectedServiceFilter !== 'ALL' && String(req.service_id) !== selectedServiceFilter) return false;
      if (selectedInstitutionFilter !== 'ALL') {
        const matchInst = req.institution === selectedInstitutionFilter || `Fraksi / Partai ${req.partai_politik}` === selectedInstitutionFilter;
        if (!matchInst) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTicket = req.ticket_number.toLowerCase().includes(q);
        const matchName = req.applicant_name.toLowerCase().includes(q);
        const matchInst = (req.institution || '').toLowerCase().includes(q);
        const matchService = req.service_name.toLowerCase().includes(q);
        const matchDesc = (req.purpose_description || '').toLowerCase().includes(q);
        const matchActivity = (req.activity_type || '').toLowerCase().includes(q);
        const matchParty = (req.partai_politik || '').toLowerCase().includes(q);
        return matchTicket || matchName || matchInst || matchService || matchDesc || matchActivity || matchParty;
      }

      return true;
    });
  }, [requests, selectedStatusFilter, selectedServiceFilter, selectedInstitutionFilter, searchQuery]);

  // Statistics Summary
  const stats = useMemo(() => {
    return {
      total: requests.length,
      submitted: requests.filter(r => r.status === 'SUBMITTED').length,
      verifikasi: requests.filter(r => r.status === 'VERIFIKASI').length,
      diproses: requests.filter(r => r.status === 'DIPROSES').length,
      revisi: requests.filter(r => r.status === 'REVISI').length,
      selesai: requests.filter(r => r.status === 'SELESAI').length,
    };
  }, [requests]);

  // Set status per document and auto-sync global status
  const handleSetDocStatus = (docId: string, status: 'approved' | 'rejected') => {
    setDocVerificationsState(prev => {
      const updated = {
        ...prev,
        [docId]: {
          status,
          notes: prev[docId]?.notes || ''
        }
      };

      // Auto-sync global status:
      // If at least 1 document is marked 'rejected' (Perlu Revisi):
      const hasAnyRejected = Object.values(updated).some(item => item.status === 'rejected');
      if (hasAnyRejected) {
        setTempStatus('REVISI');
      } else {
        // If all documents are approved:
        const allApproved = Object.values(updated).length > 0 && Object.values(updated).every(item => item.status === 'approved');
        if (allApproved && (tempStatus === 'REVISI' || tempStatus === 'SUBMITTED' || tempStatus === 'VERIFIKASI')) {
          setTempStatus('DIPROSES');
        }
      }

      return updated;
    });
  };

  const handleDocNoteChange = (docId: string, notes: string) => {
    setDocVerificationsState(prev => ({
      ...prev,
      [docId]: {
        status: prev[docId]?.status || 'rejected',
        notes
      }
    }));
  };

  const handleMarkAllApproved = () => {
    if (!activeModalRequest) return;
    const updated: Record<string, { status: 'approved' | 'rejected' | 'pending'; notes: string }> = {};
    (activeModalRequest.documents || []).forEach(doc => {
      updated[doc.id] = {
        status: 'approved',
        notes: ''
      };
    });
    setDocVerificationsState(updated);
    setTempStatus('DIPROSES');
  };

  // Open Verification Modal
  const handleOpenVerifyModal = (req: FasilitasiRequest) => {
    setActiveModalRequest(req);
    setTempStatus(req.status);
    setTempNotes(req.verification_notes || '');

    const initialMap: Record<string, { status: 'approved' | 'rejected' | 'pending'; notes: string }> = {};
    const existingDocVerifs = req.document_verifications || 
      (req.revision_checklist && typeof req.revision_checklist === 'object' && !Array.isArray(req.revision_checklist) ? req.revision_checklist : {}) || 
      {};

    (req.documents || []).forEach(doc => {
      const key = doc.doc_id || doc.id;
      const existing = existingDocVerifs[key] || existingDocVerifs[doc.id];
      const currentStatus = doc.status || existing?.status || (doc.is_verified ? 'approved' : 'pending');
      const currentNotes = doc.rejection_reason || doc.notes || existing?.rejection_reason || existing?.notes || '';
      initialMap[doc.id] = {
        status: currentStatus,
        notes: currentNotes
      };
    });

    setDocVerificationsState(initialMap);
    setModalMode('verify');
  };

  // Save Verification Action
  const handleSaveVerification = async () => {
    if (!activeModalRequest) return;
    setIsSavingProcess(true);

    const docVerificationsMap: Record<string, { status: 'approved' | 'rejected' | 'pending'; notes: string; rejection_reason: string; verified_at: string }> = {};
    const updatedDocuments = (activeModalRequest.documents || []).map(doc => {
      const verif = docVerificationsState[doc.id] || { status: 'pending', notes: '' };
      const status = verif.status;
      const notes = (verif.notes || '').trim();
      const isApproved = status === 'approved';

      const key = doc.doc_id || doc.id;
      const itemRecord = {
        status,
        notes,
        rejection_reason: notes,
        verified_at: new Date().toISOString()
      };
      docVerificationsMap[key] = itemRecord;
      if (doc.id !== key) {
        docVerificationsMap[doc.id] = itemRecord;
      }

      return {
        ...doc,
        status,
        rejection_reason: notes,
        notes,
        is_verified: isApproved
      };
    });

    let stepLabel = 'Sedang Dalam Pemeriksaan Berkas oleh Verifikator Bagian Pemerintahan';
    if (tempStatus === 'DIPROSES') {
      stepLabel = 'Berkas Lengkap & Terverifikasi - Sedang Diproses Fasilitasi ke Gubernur / Kemendagri';
    } else if (tempStatus === 'REVISI') {
      stepLabel = 'Perlu Perbaikan / Kelengkapan Berkas oleh Pemohon';
    } else if (tempStatus === 'SELESAI') {
      stepLabel = 'Selesai & Dokumen Resmi Telah Diterbitkan';
    } else if (tempStatus === 'DITOLAK') {
      stepLabel = 'Permohonan Ditolak';
    }

    const updatedRequest: FasilitasiRequest = {
      ...activeModalRequest,
      status: tempStatus,
      verification_notes: tempNotes.trim(),
      current_step_label: stepLabel,
      documents: updatedDocuments,
      document_verifications: docVerificationsMap,
      revision_checklist: docVerificationsMap,
      updated_at: new Date().toISOString()
    };

    const res = await saveFasilitasiRequest(updatedRequest);
    setIsSavingProcess(false);

    if (res.success) {
      alert('Hasil verifikasi dan status permohonan berhasil disimpan!');
      setModalMode(null);
      setActiveModalRequest(null);
      loadRequests();
    } else {
      alert(`Gagal memperbarui status: ${res.error}`);
    }
  };

  // Open Issuing Final Document Modal
  const handleOpenIssueModal = (req: FasilitasiRequest) => {
    const isBelumVerifikasi = 
      (req.status as string) === 'Menunggu Verifikasi' || 
      (req.status as string) === 'Perlu Perbaikan' || 
      (req.status as string) === 'Sedang Diverifikasi' || 
      (req.status as string) === 'Perlu Revisi Berkas' || 
      (req.status as string) === 'Ditolak' || 
      req.status === 'SUBMITTED' || 
      req.status === 'VERIFIKASI' || 
      req.status === 'REVISI' || 
      req.status === 'DITOLAK' || 
      (req.status !== 'DIPROSES' && req.status !== 'SELESAI');

    if (isBelumVerifikasi) {
      alert('⚠️ Berkas permohonan wajib diverifikasi dan disetujui terlebih dahulu sebelum dokumen keputusan dapat diterbitkan.');
      return;
    }

    setActiveModalRequest(req);
    const pub = req.published_documents || req.final_document?.published_documents;
    
    // Step 1: Surat Wali Kota
    setWalikotaNumber(
      pub?.surat_walikota?.number || 
      (req.final_document?.issuing_agency === 'PEMKOT_BONTANG' ? req.final_document.document_number : '') || 
      `100.1.4/${Math.floor(100 + Math.random() * 900)}/PEM/${reportingYear()}`
    );
    setWalikotaDate(pub?.surat_walikota?.date || new Date().toISOString().split('T')[0]);
    if (pub?.surat_walikota?.file_url) {
      setWalikotaFile({
        url: pub.surat_walikota.file_url,
        fileName: pub.surat_walikota.file_name || 'Surat_Walikota_Bontang.pdf',
        fileSize: pub.surat_walikota.file_size
      });
    } else {
      setWalikotaFile(null);
    }

    // Step 2: Surat Gubernur Kaltim
    setGubernurNumber(
      pub?.surat_gubernur?.number || 
      (req.final_document?.issuing_agency === 'GUBERNUR_KALTIM' ? req.final_document.document_number : '') || 
      `000.1.5/${Math.floor(100 + Math.random() * 900)}/B.POD/${reportingYear()}`
    );
    setGubernurDate(pub?.surat_gubernur?.date || new Date().toISOString().split('T')[0]);
    if (pub?.surat_gubernur?.file_url) {
      setGubernurFile({
        url: pub.surat_gubernur.file_url,
        fileName: pub.surat_gubernur.file_name || 'Surat_Gubernur_Kaltim.pdf',
        fileSize: pub.surat_gubernur.file_size
      });
    } else {
      setGubernurFile(null);
    }

    // Step 3 (Khusus PDLN): Surat Kemendagri
    setKemendagriNumber(
      pub?.surat_kemendagri?.number || 
      (req.final_document?.issuing_agency === 'KEMENDAGRI' ? req.final_document.document_number : '') || 
      `099/${Math.floor(1000 + Math.random() * 9000)}/SJ`
    );
    setKemendagriDate(pub?.surat_kemendagri?.date || new Date().toISOString().split('T')[0]);
    if (pub?.surat_kemendagri?.file_url) {
      setKemendagriFile({
        url: pub.surat_kemendagri.file_url,
        fileName: pub.surat_kemendagri.file_name || 'Surat_Kemendagri_RI.pdf',
        fileSize: pub.surat_kemendagri.file_size
      });
    } else {
      setKemendagriFile(null);
    }

    // Step 4 (Khusus PDLN): Surat Kemensetneg
    setKemensetnegNumber(
      pub?.surat_kemensetneg?.number || 
      (req.final_document?.issuing_agency === 'KEMENSETNEG' ? req.final_document.document_number : '') || 
      `B-${Math.floor(1000 + Math.random() * 9000)}/Kemensetneg/Set.KTLN/LN.01/${reportingYear()}`
    );
    setKemensetnegDate(pub?.surat_kemensetneg?.date || new Date().toISOString().split('T')[0]);
    if (pub?.surat_kemensetneg?.file_url) {
      setKemensetnegFile({
        url: pub.surat_kemensetneg.file_url,
        fileName: pub.surat_kemensetneg.file_name || 'Surat_Persetujuan_Kemensetneg.pdf',
        fileSize: pub.surat_kemensetneg.file_size
      });
    } else {
      setKemensetnegFile(null);
    }

    setIssuingNotes(req.final_document?.notes || 'Dokumen Resmi Rekomendasi / Keputusan Fasilitasi telah diterbitkan lengkap secara berjenjang.');
    setModalMode('issue');
  };

  // Upload Tiered Document File
  const handleUploadTieredFile = async (
    e: React.ChangeEvent<HTMLInputElement>,
    tier: 'walikota' | 'gubernur' | 'kemendagri' | 'kemensetneg'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (tier === 'walikota') setIsUploadingWalikota(true);
    else if (tier === 'gubernur') setIsUploadingGubernur(true);
    else if (tier === 'kemendagri') setIsUploadingKemendagri(true);
    else if (tier === 'kemensetneg') setIsUploadingKemensetneg(true);

    try {
      const res = await uploadFasilitasiDocument(file, 'final_docs');
      if (res.success) {
        const fileData = { url: res.url, fileName: res.fileName, fileSize: res.fileSize };
        if (tier === 'walikota') setWalikotaFile(fileData);
        else if (tier === 'gubernur') setGubernurFile(fileData);
        else if (tier === 'kemendagri') setKemendagriFile(fileData);
        else if (tier === 'kemensetneg') setKemensetnegFile(fileData);
      } else {
        alert(`Gagal mengunggah dokumen ${tier}.`);
      }
    } catch (err: any) {
      alert(`Gagal upload berkas: ${err?.message || 'Format atau ukuran tidak didukung'}`);
    } finally {
      if (tier === 'walikota') setIsUploadingWalikota(false);
      else if (tier === 'gubernur') setIsUploadingGubernur(false);
      else if (tier === 'kemendagri') setIsUploadingKemendagri(false);
      else if (tier === 'kemensetneg') setIsUploadingKemensetneg(false);
    }
  };

  // Save Final Issued Document & Complete Request
  const handleSaveFinalIssuance = async (forceComplete: boolean = false) => {
    if (!activeModalRequest) return;

    const isBelumVerifikasi = 
      (activeModalRequest.status as string) === 'Menunggu Verifikasi' || 
      (activeModalRequest.status as string) === 'Perlu Perbaikan' || 
      (activeModalRequest.status as string) === 'Sedang Diverifikasi' || 
      (activeModalRequest.status as string) === 'Perlu Revisi Berkas' || 
      (activeModalRequest.status as string) === 'Ditolak' || 
      activeModalRequest.status === 'SUBMITTED' || 
      activeModalRequest.status === 'VERIFIKASI' || 
      activeModalRequest.status === 'REVISI' || 
      activeModalRequest.status === 'DITOLAK' || 
      (activeModalRequest.status !== 'DIPROSES' && activeModalRequest.status !== 'SELESAI');

    if (isBelumVerifikasi) {
      alert('⚠️ Berkas permohonan wajib diverifikasi dan disetujui terlebih dahulu sebelum dokumen keputusan dapat diterbitkan.');
      return;
    }

    const isPdln = isPdlnService(activeModalRequest.service_id) || isPdlnService(activeModalRequest.service_name);
    const isIzinPenting = isIzinPentingService(activeModalRequest.service_id) || isIzinPentingService(activeModalRequest.service_name);

    if (forceComplete) {
      if (!walikotaNumber.trim() || !walikotaFile) {
        alert('Untuk menandai selesai, Surat Rekomendasi Wali Kota (Step 1) wajib diisi.');
        return;
      }
      if (!gubernurNumber.trim() || !gubernurFile) {
        alert('Untuk menandai selesai, Surat Rekomendasi Gubernur Kaltim (Step 2) wajib diisi.');
        return;
      }
      if (isPdln) {
        if (!kemendagriNumber.trim() || !kemendagriFile) {
          alert('Untuk menandai selesai layanan PDLN, Surat Kemendagri (Step 3) wajib diisi.');
          return;
        }
        if (!kemensetnegNumber.trim() || !kemensetnegFile) {
          alert('Untuk menandai selesai layanan PDLN, Surat Kemensetneg (Step 4) wajib diisi.');
          return;
        }
      } else if (isIzinPenting) {
        if (!kemendagriNumber.trim() || !kemendagriFile) {
          alert('Untuk menandai selesai, Surat Persetujuan Kemendagri (Step 3) wajib diisi.');
          return;
        }
      }
    } else {
      const hasAnyDoc = Boolean(
        (walikotaFile && walikotaNumber.trim()) ||
        (gubernurFile && gubernurNumber.trim()) ||
        (kemendagriFile && kemendagriNumber.trim()) ||
        (kemensetnegFile && kemensetnegNumber.trim())
      );

      if (!hasAnyDoc) {
        alert('Silakan isi minimal 1 nomor surat beserta berkas PDF untuk menyimpan progres.');
        return;
      }
    }

    setIsSavingProcess(true);

    const existingPub = activeModalRequest.published_documents || activeModalRequest.final_document?.published_documents || {};

    const publishedDocs: PublishedDocuments = {
      ...existingPub,
      ...(walikotaFile && walikotaNumber.trim() ? {
        surat_walikota: {
          number: walikotaNumber.trim(),
          date: walikotaDate,
          file_url: walikotaFile.url,
          file_name: walikotaFile.fileName,
          file_size: walikotaFile.fileSize
        }
      } : existingPub.surat_walikota ? { surat_walikota: existingPub.surat_walikota } : {}),
      ...(gubernurFile && gubernurNumber.trim() ? {
        surat_gubernur: {
          number: gubernurNumber.trim(),
          date: gubernurDate,
          file_url: gubernurFile.url,
          file_name: gubernurFile.fileName,
          file_size: gubernurFile.fileSize
        }
      } : existingPub.surat_gubernur ? { surat_gubernur: existingPub.surat_gubernur } : {}),
      ...((isPdln || isIzinPenting) && kemendagriFile && kemendagriNumber.trim() ? {
        surat_kemendagri: {
          number: kemendagriNumber.trim(),
          date: kemendagriDate,
          file_url: kemendagriFile.url,
          file_name: kemendagriFile.fileName,
          file_size: kemendagriFile.fileSize
        }
      } : existingPub.surat_kemendagri ? { surat_kemendagri: existingPub.surat_kemendagri } : {}),
      ...(isPdln && kemensetnegFile && kemensetnegNumber.trim() ? {
        surat_kemensetneg: {
          number: kemensetnegNumber.trim(),
          date: kemensetnegDate,
          file_url: kemensetnegFile.url,
          file_name: kemensetnegFile.fileName,
          file_size: kemensetnegFile.fileSize
        }
      } : existingPub.surat_kemensetneg ? { surat_kemensetneg: existingPub.surat_kemensetneg } : {})
    };

    const res = await updateFasilitasiDocuments(activeModalRequest, publishedDocs, forceComplete, issuingNotes.trim());
    setIsSavingProcess(false);

    if (res.success) {
      if (forceComplete || res.data?.status === 'SELESAI') {
        alert('Seluruh dokumen resmi bertingkat berhasil diterbitkan dan permohonan selesai!');
      } else {
        alert('Progres dokumen berhasil disimpan! Pemohon dapat memantau dan mengunduh berkas yang telah tersedia.');
      }
      setModalMode(null);
      setActiveModalRequest(null);
      loadRequests();
    } else {
      alert(`Gagal menyimpan berkas: ${res.error}`);
    }
  };

  // Handle Delete Request
  const handleDeleteRequest = async (id: string, ticketNo: string) => {
    if (confirm(`Apakah Anda yakin ingin menghapus permohonan ${ticketNo}? Tindakan ini tidak dapat dibatalkan.`)) {
      const res = await deleteFasilitasiRequest(id);
      if (res.success) {
        loadRequests();
      } else {
        alert('Gagal menghapus permohonan.');
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#071526] text-white flex flex-col font-sans selection:bg-[#D4AF37] selection:text-[#0A2540] relative overflow-hidden bg-pattern-grid">
      
      {/* Background Radial Glow */}
      <div className="absolute top-0 right-1/4 w-[600px] h-[600px] bg-gradient-to-br from-[#D4AF37]/15 via-blue-500/10 to-indigo-600/10 rounded-full blur-[160px] pointer-events-none" />

      {/* Main Top Navigation */}
      <SimkerdaNavbar />

      {/* Breadcrumbs & Header Bar */}
      <div className="border-b border-white/10 bg-[#0A2540]/60 backdrop-blur-md relative z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <Link href="/" className="hover:text-white">
              Portal
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
            <Link href="/otda" className="hover:text-white">
              OTDA
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
            <Link href="/otda/fasilitasi" className="hover:text-white">
              Fasilitasi
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
            <span className="text-[#D4AF37] font-bold">Portal Super Admin Verifikator</span>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/otda/fasilitasi"
              className="px-3.5 py-1.5 bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-bold rounded-xl border border-white/15 flex items-center gap-1.5 transition-all"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Buka Tampilan Pemohon SKPD &rarr;</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 relative z-10">

        {/* Super Admin Dashboard Header Banner */}
        <div className="relative bg-gradient-to-r from-[#0A2540] via-[#071526] to-[#0A2540] border-2 border-[#D4AF37]/50 rounded-3xl p-6 md:p-8 shadow-2xl overflow-hidden">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative z-10">
            <div className="space-y-2 max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#D4AF37]/20 border border-[#D4AF37]/40 rounded-full text-xs font-black text-[#D4AF37] uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Bagian Pemerintahan Setda Kota Bontang • Verifikator Pusat</span>
              </div>
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-black text-white leading-tight">
                MONITORING &amp; VERIFIKASI FASILITASI OTDA
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Pemeriksaan berkas Izin &amp; PDLN KDH/DPRD/ASN, serta verifikasi persyaratan PAW dan Pengesahan Pimpinan DPRD Kota Bontang.
              </p>
            </div>

            {isSuperAdmin && (
              <div className="flex items-center gap-3">
                <button
                  onClick={() => exportFasilitasiToExcel(filteredRequests)}
                  className="px-4 py-2.5 bg-emerald-600/40 hover:bg-emerald-600/60 text-emerald-200 border border-emerald-500/40 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-lg"
                >
                  <FileText className="w-4 h-4" />
                  <span>Ekspor Excel</span>
                </button>

                <button
                  onClick={() => exportFasilitasiToPDF(filteredRequests)}
                  className="px-4 py-2.5 bg-rose-600/40 hover:bg-rose-600/60 text-rose-200 border border-rose-500/40 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-lg"
                >
                  <File className="w-4 h-4" />
                  <span>Cetak Laporan PDF</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 6 Stats Counter Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          <div className="bg-[#0A2540] p-4 rounded-2xl border border-white/10 flex items-center gap-3 shadow-lg">
            <div className="w-9 h-9 rounded-xl bg-blue-500/20 border border-blue-500/40 flex items-center justify-center text-blue-400 shrink-0">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-medium block">Total Masuk</span>
              <span className="text-lg font-black text-white">{stats.total}</span>
            </div>
          </div>

          <div className="bg-[#0A2540] p-4 rounded-2xl border border-white/10 flex items-center gap-3 shadow-lg">
            <div className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-500/40 flex items-center justify-center text-sky-400 shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-medium block">Baru Diajukan</span>
              <span className="text-lg font-black text-sky-300">{stats.submitted}</span>
            </div>
          </div>

          <div className="bg-[#0A2540] p-4 rounded-2xl border border-white/10 flex items-center gap-3 shadow-lg">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
              <FileCheck2 className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-medium block">Sedang Verifikasi</span>
              <span className="text-lg font-black text-amber-300">{stats.verifikasi}</span>
            </div>
          </div>

          <div className="bg-[#0A2540] p-4 rounded-2xl border border-white/10 flex items-center gap-3 shadow-lg">
            <div className="w-9 h-9 rounded-xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-400 shrink-0">
              <RefreshCw className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-medium block">Diproses Kemen</span>
              <span className="text-lg font-black text-purple-300">{stats.diproses}</span>
            </div>
          </div>

          <div className="bg-[#0A2540] p-4 rounded-2xl border border-white/10 flex items-center gap-3 shadow-lg">
            <div className="w-9 h-9 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 shrink-0">
              <AlertCircle className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-medium block">Perlu Revisi</span>
              <span className="text-lg font-black text-rose-400">{stats.revisi}</span>
            </div>
          </div>

          <div className="bg-[#0A2540] p-4 rounded-2xl border border-white/10 flex items-center gap-3 shadow-lg">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-medium block">Selesai / Terbit</span>
              <span className="text-lg font-black text-emerald-400">{stats.selesai}</span>
            </div>
          </div>
        </div>

        {/* Filter Controls Bar */}
        <div className="bg-[#0A2540] p-4 rounded-2xl border border-white/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 shadow-xl">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
            <input
              type="text"
              placeholder="Cari pemohon, NIK, partai, tiket..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none"
            />
          </div>

          <select
            value={selectedStatusFilter}
            onChange={(e) => setSelectedStatusFilter(e.target.value)}
            className="bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl px-3 py-2 text-xs text-slate-200 font-bold focus:outline-none cursor-pointer"
          >
            <option value="ALL">Semua Status</option>
            <option value="SUBMITTED">Baru Diajukan (Pending)</option>
            <option value="VERIFIKASI">Sedang Verifikasi</option>
            <option value="DIPROSES">Diproses Fasilitasi</option>
            <option value="REVISI">Perlu Revisi Berkas</option>
            <option value="SELESAI">Selesai / Terbit</option>
            <option value="DITOLAK">Ditolak</option>
          </select>

          <select
            value={selectedServiceFilter}
            onChange={(e) => setSelectedServiceFilter(e.target.value)}
            className="bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl px-3 py-2 text-xs text-slate-200 font-bold focus:outline-none cursor-pointer"
          >
            <option value="ALL">Semua 6 Layanan</option>
            {Object.values(FASILITASI_SERVICES).map(srv => (
              <option key={srv.id} value={String(srv.id)}>
                Layanan {srv.id}: {srv.shortTitle}
              </option>
            ))}
          </select>

          <select
            value={selectedInstitutionFilter}
            onChange={(e) => setSelectedInstitutionFilter(e.target.value)}
            className="bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl px-3 py-2 text-xs text-slate-200 font-bold focus:outline-none cursor-pointer"
          >
            <option value="ALL">Semua SKPD / Lembaga / Fraksi</option>
            {institutionList.map((inst, idx) => (
              <option key={idx} value={inst}>
                {inst}
              </option>
            ))}
          </select>
        </div>

        {/* Requests Management Table */}
        <div className="bg-[#0A2540] rounded-3xl border border-white/10 shadow-2xl overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between">
            <h3 className="text-xs font-black text-[#D4AF37] uppercase tracking-wider flex items-center gap-2">
              <FolderCheck className="w-4 h-4" />
              <span>Daftar Permohonan Fasilitasi ({filteredRequests.length})</span>
            </h3>
            <span className="text-[11px] text-slate-400">
              Sinkronisasi Supabase Real-time
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-white/10 bg-[#071526]/80 text-slate-400 font-bold">
                  <th className="p-3.5 text-center">No</th>
                  <th className="p-3.5">No. Tiket</th>
                  <th className="p-3.5">Layanan</th>
                  <th className="p-3.5">Pemohon &amp; Detail</th>
                  <th className="p-3.5">Kegiatan / Tujuan</th>
                  <th className="p-3.5 text-center">KTP</th>
                  <th className="p-3.5 text-center">Berkas</th>
                  <th className="p-3.5 text-center">Status</th>
                  <th className="p-3.5 text-center">Aksi Verifikasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {isLoading ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-slate-400">
                      <RefreshCw className="w-6 h-6 text-[#D4AF37] animate-spin mx-auto mb-2" />
                      Memuat antrean permohonan...
                    </td>
                  </tr>
                ) : filteredRequests.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-slate-400">
                      Tidak ada permohonan yang sesuai dengan filter pencarian.
                    </td>
                  </tr>
                ) : (
                  filteredRequests.map((req, idx) => {
                    const badge = getStatusBadge(req.status);
                    const isBelumVerifikasi = 
                      (req.status as string) === 'Menunggu Verifikasi' || 
                      (req.status as string) === 'Perlu Perbaikan' || 
                      (req.status as string) === 'Sedang Diverifikasi' || 
                      (req.status as string) === 'Perlu Revisi Berkas' || 
                      (req.status as string) === 'Ditolak' || 
                      req.status === 'SUBMITTED' || 
                      req.status === 'VERIFIKASI' || 
                      req.status === 'REVISI' || 
                      req.status === 'DITOLAK' || 
                      (req.status !== 'DIPROSES' && req.status !== 'SELESAI');

                    return (
                      <tr key={req.id} className="hover:bg-white/5 transition-colors">
                        <td className="p-3.5 text-center font-mono text-slate-400">{idx + 1}</td>
                        <td className="p-3.5">
                          <span className="font-mono font-bold text-[#D4AF37] block">{req.ticket_number}</span>
                          <span className="text-[10px] text-slate-400 block">{req.created_at ? req.created_at.split('T')[0] : '-'}</span>
                        </td>
                        <td className="p-3.5">
                          <span className="font-extrabold text-white block">{req.service_name}</span>
                          <span className="text-[10px] text-slate-400">Layanan {req.service_id}</span>
                        </td>
                        <td className="p-3.5">
                          <strong className="text-white block">{req.applicant_name}</strong>
                          {req.applicant_nik && (
                            <span className="text-[10px] font-mono text-slate-400 block">NIK: {req.applicant_nik}</span>
                          )}
                          {req.partai_politik && (
                            <span className="text-[10px] text-purple-300 font-bold block">Partai: {req.partai_politik}</span>
                          )}
                          <span className="text-[10px] text-[#D4AF37]">{req.applicant_role_title || req.institution}</span>
                        </td>
                        <td className="p-3.5 max-w-xs">
                          {isForeignTravelService(req.service_id || req.service_name) && req.destination_country ? (
                            <div className="space-y-0.5">
                              <span className="text-[#D4AF37] font-bold block text-[11px]">
                                {req.destination_country} ({req.city_destination || '-'})
                              </span>
                              <span className="text-[10px] text-slate-300 block">
                                {req.activity_type || req.purpose_description}
                              </span>
                            </div>
                          ) : (
                            <p className="line-clamp-2 text-slate-300 text-[11px]">
                              {req.purpose_description || '-'}
                            </p>
                          )}
                        </td>
                        <td className="p-3.5 text-center">
                          {req.applicant_ktp_file?.file_url ? (
                            <button
                              type="button"
                              onClick={() => downloadFasilitasiDocument(req.applicant_ktp_file!.file_url, req.applicant_ktp_file!.file_name || 'KTP_Pemohon.pdf')}
                              className="px-2 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer transition-all"
                            >
                              <CreditCard className="w-3 h-3" />
                              <span>KTP Ada</span>
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-500">-</span>
                          )}
                        </td>
                        <td className="p-3.5 text-center">
                          <span className="px-2 py-0.5 bg-white/5 border border-white/10 rounded-md font-mono text-[11px] text-slate-300">
                            {req.documents?.length || 0} File
                          </span>
                        </td>
                        <td className="p-3.5 text-center">
                          <span className={`px-2.5 py-1 rounded-lg text-[10.5px] font-extrabold border ${badge.badgeClass}`}>
                            {badge.label}
                          </span>
                        </td>
                        <td className="p-3.5 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            {/* Tombol Verifikasi */}
                            <button
                              onClick={() => handleOpenVerifyModal(req)}
                              className="px-2.5 py-1.5 bg-blue-600/30 hover:bg-blue-600/60 text-blue-300 border border-blue-500/40 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all"
                              title="Periksa & Verifikasi Dokumen"
                            >
                              <FileCheck2 className="w-3.5 h-3.5" />
                              <span>Verifikasi</span>
                            </button>

                            {/* Tombol Penerbitan SK */}
                            <button
                              disabled={isBelumVerifikasi}
                              onClick={() => handleOpenIssueModal(req)}
                              title={isBelumVerifikasi ? "Verifikasi kelengkapan berkas terlebih dahulu" : "Terbitkan surat keputusan"}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 border transition-all ${
                                isBelumVerifikasi
                                  ? 'opacity-40 cursor-not-allowed pointer-events-none bg-amber-500/10 text-amber-300/40 border-amber-500/20'
                                  : 'bg-amber-500/20 text-amber-300 border-amber-500/30 hover:bg-amber-500/30 cursor-pointer'
                              }`}
                            >
                              <Award className="w-3.5 h-3.5" />
                              <span>Terbitkan</span>
                            </button>

                            {/* Tombol Hapus */}
                            <button
                              onClick={() => handleDeleteRequest(req.id, req.ticket_number)}
                              className="p-1.5 bg-rose-500/20 hover:bg-rose-500/40 text-rose-300 border border-rose-500/40 rounded-lg text-xs cursor-pointer transition-all"
                              title="Hapus Permohonan"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

      </main>

      {/* ====================================================================== */}
      {/* MODAL 1: VERIFIKASI DOKUMEN & UPDATE STATUS                            */}
      {/* ====================================================================== */}
      {modalMode === 'verify' && activeModalRequest && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#0A2540] border-2 border-[#D4AF37] rounded-3xl p-6 sm:p-8 max-w-3xl w-full shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto animate-fadeIn">
            
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-500/40 flex items-center justify-center text-blue-400">
                  <FileCheck2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">Verifikasi Kelengkapan Dokumen Persyaratan</h3>
                  <span className="font-mono text-xs text-[#D4AF37] font-bold">
                    {activeModalRequest.ticket_number} • {activeModalRequest.applicant_name}
                  </span>
                </div>
              </div>

              <button
                onClick={() => setModalMode(null)}
                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Checklist Validasi Dokumen Persyaratan Per Butir */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-black text-[#D4AF37] uppercase tracking-wider">
                    1. Checklist Validasi Dokumen Persyaratan ({activeModalRequest.documents.length} File)
                  </h4>
                  <span className="text-[11px] text-slate-400">
                    Tentukan status keabsahan per berkas: Terima (Valid) atau Tolak (Perlu Revisi)
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleMarkAllApproved}
                  className="px-3 py-1.5 bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-300 border border-emerald-500/40 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer self-start sm:self-auto transition-all"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Tandai Semua Diterima (Valid)</span>
                </button>
              </div>

              <div className="space-y-3">
                {activeModalRequest.documents.map((doc) => {
                  const verif = docVerificationsState[doc.id] || { status: 'pending', notes: '' };
                  const isApproved = verif.status === 'approved';
                  const isRejected = verif.status === 'rejected';

                  return (
                    <div
                      key={doc.id}
                      className={`p-4 rounded-2xl border transition-all space-y-3 ${
                        isApproved
                          ? 'bg-emerald-950/20 border-emerald-500/50'
                          : isRejected
                          ? 'bg-rose-950/20 border-rose-500/50'
                          : 'bg-[#071526] border-white/10'
                      }`}
                    >
                      {/* Baris Atas (Header Baris): Sisi Kiri Info Dokumen + Sisi Kanan HANYA Tombol Pratinjau */}
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-start gap-3 flex-1 min-w-0">
                          <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 border ${
                            isApproved
                              ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                              : isRejected
                              ? 'bg-rose-500/20 text-rose-400 border-rose-500/40'
                              : 'bg-white/5 text-slate-400 border-white/10'
                          }`}>
                            <FileText className="w-4 h-4" />
                          </div>

                          <div className="min-w-0 flex-1">
                            <span className="text-xs font-bold text-white block leading-snug break-words">{doc.doc_name}</span>
                            <span className="text-[10px] text-slate-400 block mt-0.5 font-mono truncate">{doc.file_name}</span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => downloadFasilitasiDocument(doc.file_url, doc.file_name || `${doc.doc_name}.pdf`)}
                          className="px-3 py-1.5 bg-blue-600/20 hover:bg-blue-600/40 text-blue-300 border border-blue-500/30 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all shrink-0 hover:scale-105"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Pratinjau</span>
                        </button>
                      </div>

                      {/* Baris Bawah (Action Bar): Pemisah & Tombol Status Keputusan Sejajar */}
                      <div className="border-t border-slate-800/80 pt-2.5 flex items-center justify-end gap-2">
                        {/* Tombol Opsi: Perlu Revisi (Ditolak) */}
                        <button
                          type="button"
                          onClick={() => handleSetDocStatus(doc.id, 'rejected')}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer border ${
                            isRejected
                              ? 'bg-rose-600 text-white border-rose-400 shadow-md shadow-rose-900/30'
                              : 'bg-[#0A2540] text-slate-300 border-white/15 hover:border-rose-500/50 hover:text-rose-300'
                          }`}
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Perlu Revisi (Ditolak)</span>
                        </button>

                        {/* Tombol Opsi: Diterima (Valid) */}
                        <button
                          type="button"
                          onClick={() => handleSetDocStatus(doc.id, 'approved')}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer border ${
                            isApproved
                              ? 'bg-emerald-600 text-white border-emerald-400 shadow-md shadow-emerald-900/30'
                              : 'bg-[#0A2540] text-slate-300 border-white/15 hover:border-emerald-500/50 hover:text-emerald-300'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Diterima (Valid)</span>
                        </button>
                      </div>

                      {/* Jika Status "Perlu Revisi (Ditolak)" Aktif: Textarea Catatan Revisi Ringkas */}
                      {isRejected && (
                        <div className="pt-2 border-t border-rose-500/20 animate-fadeIn space-y-1.5">
                          <label className="text-[11px] font-bold text-rose-300 block">
                            Catatan revisi untuk dokumen ini (Wajib/Disarankan):
                          </label>
                          <textarea
                            rows={2}
                            placeholder="Catatan revisi untuk dokumen ini..."
                            value={verif.notes}
                            onChange={(e) => handleDocNoteChange(doc.id, e.target.value)}
                            className="w-full bg-[#071526] border border-rose-500/40 focus:border-rose-400 rounded-xl p-2.5 text-xs text-white placeholder-slate-500 font-medium focus:outline-none resize-none"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Form Catatan Revisi & Status Transition */}
            <div className="space-y-4 pt-4 border-t border-white/10">
              <h4 className="text-xs font-black text-[#D4AF37] uppercase tracking-wider">
                2. Pembaruan Status &amp; Catatan Verifikasi
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="text-slate-300 font-bold block mb-1">
                    Ubah Status Alur Permohonan:
                  </label>
                  <select
                    value={tempStatus}
                    onChange={(e) => setTempStatus(e.target.value as FasilitasiStatus)}
                    className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2.5 text-xs text-white font-bold focus:outline-none"
                  >
                    <option value="VERIFIKASI">Sedang Verifikasi Berkas</option>
                    <option value="DIPROSES">Diproses Fasilitasi (Lengkap &amp; Dikirim ke Kemendagri/Gubernur)</option>
                    <option value="REVISI">Perlu Revisi Berkas (Kirim Catatan ke Pemohon)</option>
                    <option value="SELESAI">Selesai (Siap Terbitkan SK)</option>
                    <option value="DITOLAK">Ditolak</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-300 font-bold block mb-1">
                    Catatan Verifikator untuk Pemohon:
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Tuliskan catatan perbaikan berkas atau informasi proses..."
                    value={tempNotes}
                    onChange={(e) => setTempNotes(e.target.value)}
                    className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl p-3 text-xs text-white font-medium focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-white/10">
              <button
                onClick={() => setModalMode(null)}
                className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl cursor-pointer"
              >
                Batal
              </button>

              <button
                disabled={isSavingProcess}
                onClick={handleSaveVerification}
                className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black text-xs rounded-xl shadow-lg flex items-center gap-2 cursor-pointer transition-all disabled:opacity-50"
              >
                {isSavingProcess ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Menyimpan ke Supabase...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Simpan Hasil Verifikasi</span>
                  </>
                )}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ====================================================================== */}
      {/* MODAL 2: PENERBITAN DOKUMEN RESMI BERTINGKAT SUPER ADMIN              */}
      {/* ====================================================================== */}
      {modalMode === 'issue' && activeModalRequest && (() => {
        const isPdln = isPdlnService(activeModalRequest.service_id) || isPdlnService(activeModalRequest.service_name);
        const isIzinPenting = isIzinPentingService(activeModalRequest.service_id) || isIzinPentingService(activeModalRequest.service_name);
        const hasKemendagriDoc = isPdln || isIzinPenting;

        const uploadedCount = (walikotaFile ? 1 : 0) + (gubernurFile ? 1 : 0) + (hasKemendagriDoc ? (kemendagriFile ? 1 : 0) : 0) + (isPdln ? (kemensetnegFile ? 1 : 0) : 0);
        const targetCount = isPdln ? 4 : isIzinPenting ? 3 : 2;
        const isReady = isPdln 
          ? Boolean(walikotaFile && gubernurFile && kemendagriFile && kemensetnegFile && walikotaNumber.trim() && gubernurNumber.trim() && kemendagriNumber.trim() && kemensetnegNumber.trim())
          : isIzinPenting
          ? Boolean(walikotaFile && gubernurFile && kemendagriFile && walikotaNumber.trim() && gubernurNumber.trim() && kemendagriNumber.trim())
          : Boolean(walikotaFile && gubernurFile && walikotaNumber.trim() && gubernurNumber.trim());

        return (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-[#0A2540] border-2 border-[#D4AF37] rounded-3xl p-6 sm:p-8 max-w-3xl w-full shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto animate-fadeIn">
              
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/20 border border-[#D4AF37]/40 flex items-center justify-center text-[#D4AF37]">
                    <Award className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-black text-white">Penerbitan Dokumen Resmi Bertingkat</h3>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-black ${
                        isPdln 
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' 
                          : isIzinPenting
                          ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                          : 'bg-slate-500/20 text-slate-300 border border-slate-500/40'
                      }`}>
                        {isPdln ? 'Kategori PDLN (4 Berkas Wajib)' : isIzinPenting ? 'Kategori Izin Keluar Negeri (3 Berkas Wajib)' : 'Kategori Standar (2 Berkas Wajib)'}
                      </span>
                    </div>
                    <span className="font-mono text-xs text-[#D4AF37] font-bold block mt-0.5">
                      {activeModalRequest.ticket_number} • {activeModalRequest.applicant_name} • {activeModalRequest.service_name}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => setModalMode(null)}
                  className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center text-sm cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* Progress Summary */}
              <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 flex items-center justify-between">
                <div className="space-y-0.5">
                  <span className="text-xs font-bold text-white">Kelengkapan Berkas Penerbitan:</span>
                  <p className="text-[11px] text-slate-400">
                    {isPdln 
                      ? 'Wajib mengunggah Surat Wali Kota, Gubernur, Kemendagri, dan Kemensetneg.' 
                      : isIzinPenting
                      ? 'Wajib mengunggah Surat Rekomendasi Wali Kota, Rekomendasi Gubernur Kaltim, dan Surat Persetujuan Kemendagri.'
                      : 'Wajib mengunggah Surat Wali Kota dan Surat Gubernur Kaltim.'}
                  </p>
                </div>
                <div className={`px-3 py-1.5 rounded-xl border text-xs font-black flex items-center gap-1.5 ${
                  uploadedCount === targetCount ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300' : 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                }`}>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{uploadedCount} dari {targetCount} Berkas Terunggah</span>
                </div>
              </div>

              {/* TIERED STEPS GRID */}
              <div className="space-y-4">
                {/* STEP 1: SURAT WALI KOTA */}
                <div className="bg-[#071526] p-4 sm:p-5 rounded-2xl border border-white/10 space-y-3">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                    <span className="text-xs font-black text-white flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-[#D4AF37] text-[#0A2540] flex items-center justify-center text-xs font-black">1</span>
                      <span>Surat Rekomendasi Wali Kota Bontang</span>
                      <span className="text-rose-400">*</span>
                    </span>
                    {walikotaFile ? (
                      <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Terunggah
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-amber-400">Wajib Diisi</span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="text-slate-300 font-bold block mb-1">Nomor Surat Wali Kota <span className="text-rose-400">*</span></label>
                      <input
                        type="text"
                        placeholder="Contoh: 100.1.4/028/PEM/2026"
                        value={walikotaNumber}
                        onChange={(e) => setWalikotaNumber(e.target.value)}
                        className="w-full bg-[#0A2540] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3 py-2 text-xs text-white font-mono font-bold focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-slate-300 font-bold block mb-1">Tanggal Terbit Surat Wali Kota <span className="text-rose-400">*</span></label>
                      <input
                        type="date"
                        value={walikotaDate}
                        onChange={(e) => setWalikotaDate(e.target.value)}
                        className="w-full bg-[#0A2540] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3 py-2 text-xs text-white font-bold focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Upload Box */}
                  <div>
                    {walikotaFile ? (
                      <div className="p-3 bg-emerald-950/20 border border-emerald-500/50 rounded-xl flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 text-emerald-400 font-bold">
                          <FileText className="w-4 h-4" />
                          <span>{walikotaFile.fileName}</span>
                        </div>
                        <label className="text-xs text-rose-400 hover:underline cursor-pointer font-bold">
                          Ganti File
                          <input type="file" accept=".pdf" onChange={(e) => handleUploadTieredFile(e, 'walikota')} className="hidden" />
                        </label>
                      </div>
                    ) : (
                      <label className={`w-full py-3 border-2 border-dashed border-white/20 hover:border-[#D4AF37] rounded-xl bg-[#0A2540] flex items-center justify-center gap-2 cursor-pointer transition-all ${
                        isUploadingWalikota ? 'opacity-50 pointer-events-none' : ''
                      }`}>
                        <UploadCloud className="w-4 h-4 text-[#D4AF37]" />
                        <span className="text-xs font-bold text-white">
                          {isUploadingWalikota ? 'Sedang Mengunggah...' : 'Unggah File PDF Surat Wali Kota'}
                        </span>
                        <input type="file" accept=".pdf" onChange={(e) => handleUploadTieredFile(e, 'walikota')} className="hidden" />
                      </label>
                    )}
                  </div>
                </div>

                {/* STEP 2: SURAT GUBERNUR KALTIM */}
                <div className="bg-[#071526] p-4 sm:p-5 rounded-2xl border border-white/10 space-y-3">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                    <span className="text-xs font-black text-white flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-[#D4AF37] text-[#0A2540] flex items-center justify-center text-xs font-black">2</span>
                      <span>Surat Rekomendasi Gubernur Kalimantan Timur</span>
                      <span className="text-rose-400">*</span>
                    </span>
                    {gubernurFile ? (
                      <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Terunggah
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-amber-400">Wajib Diisi</span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="text-slate-300 font-bold block mb-1">Nomor Surat / SK Gubernur <span className="text-rose-400">*</span></label>
                      <input
                        type="text"
                        placeholder="Contoh: 000.1.5/120/B.POD/2026"
                        value={gubernurNumber}
                        onChange={(e) => setGubernurNumber(e.target.value)}
                        className="w-full bg-[#0A2540] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3 py-2 text-xs text-white font-mono font-bold focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-slate-300 font-bold block mb-1">Tanggal Terbit Surat Gubernur <span className="text-rose-400">*</span></label>
                      <input
                        type="date"
                        value={gubernurDate}
                        onChange={(e) => setGubernurDate(e.target.value)}
                        className="w-full bg-[#0A2540] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3 py-2 text-xs text-white font-bold focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Upload Box */}
                  <div>
                    {gubernurFile ? (
                      <div className="p-3 bg-emerald-950/20 border border-emerald-500/50 rounded-xl flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 text-emerald-400 font-bold">
                          <FileText className="w-4 h-4" />
                          <span>{gubernurFile.fileName}</span>
                        </div>
                        <label className="text-xs text-rose-400 hover:underline cursor-pointer font-bold">
                          Ganti File
                          <input type="file" accept=".pdf" onChange={(e) => handleUploadTieredFile(e, 'gubernur')} className="hidden" />
                        </label>
                      </div>
                    ) : (
                      <label className={`w-full py-3 border-2 border-dashed border-white/20 hover:border-[#D4AF37] rounded-xl bg-[#0A2540] flex items-center justify-center gap-2 cursor-pointer transition-all ${
                        isUploadingGubernur ? 'opacity-50 pointer-events-none' : ''
                      }`}>
                        <UploadCloud className="w-4 h-4 text-[#D4AF37]" />
                        <span className="text-xs font-bold text-white">
                          {isUploadingGubernur ? 'Sedang Mengunggah...' : 'Unggah File PDF Surat Gubernur Kaltim'}
                        </span>
                        <input type="file" accept=".pdf" onChange={(e) => handleUploadTieredFile(e, 'gubernur')} className="hidden" />
                      </label>
                    )}
                  </div>
                </div>

                {/* STEP 3: SURAT KEMENDAGRI (PDLN & IZIN KELUAR NEGERI) */}
                {hasKemendagriDoc && (
                  <div className="bg-[#071526] p-4 sm:p-5 rounded-2xl border border-white/10 space-y-3 animate-fadeIn">
                    <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                      <span className="text-xs font-black text-white flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-[#D4AF37] text-[#0A2540] flex items-center justify-center text-xs font-black">3</span>
                        <span>Surat Persetujuan Kementerian Dalam Negeri</span>
                        <span className="text-rose-400">*</span>
                      </span>
                      {kemendagriFile ? (
                        <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Terunggah
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-amber-400">
                          {isPdln ? 'Wajib Diisi (PDLN)' : 'Wajib Diisi'}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="text-slate-300 font-bold block mb-1">Nomor Surat Kemendagri <span className="text-rose-400">*</span></label>
                        <input
                          type="text"
                          placeholder="Contoh: 099/1420/SJ"
                          value={kemendagriNumber}
                          onChange={(e) => setKemendagriNumber(e.target.value)}
                          className="w-full bg-[#0A2540] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3 py-2 text-xs text-white font-mono font-bold focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-slate-300 font-bold block mb-1">Tanggal Terbit Surat Kemendagri <span className="text-rose-400">*</span></label>
                        <input
                          type="date"
                          value={kemendagriDate}
                          onChange={(e) => setKemendagriDate(e.target.value)}
                          className="w-full bg-[#0A2540] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3 py-2 text-xs text-white font-bold focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Upload Box */}
                    <div>
                      {kemendagriFile ? (
                        <div className="p-3 bg-emerald-950/20 border border-emerald-500/50 rounded-xl flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2 text-emerald-400 font-bold">
                            <FileText className="w-4 h-4" />
                            <span>{kemendagriFile.fileName}</span>
                          </div>
                          <label className="text-xs text-rose-400 hover:underline cursor-pointer font-bold">
                            Ganti File
                            <input type="file" accept=".pdf" onChange={(e) => handleUploadTieredFile(e, 'kemendagri')} className="hidden" />
                          </label>
                        </div>
                      ) : (
                        <label className={`w-full py-3 border-2 border-dashed border-white/20 hover:border-[#D4AF37] rounded-xl bg-[#0A2540] flex items-center justify-center gap-2 cursor-pointer transition-all ${
                          isUploadingKemendagri ? 'opacity-50 pointer-events-none' : ''
                        }`}>
                          <UploadCloud className="w-4 h-4 text-[#D4AF37]" />
                          <span className="text-xs font-bold text-white">
                            {isUploadingKemendagri ? 'Sedang Mengunggah...' : 'Unggah File PDF Surat Kemendagri'}
                          </span>
                          <input type="file" accept=".pdf" onChange={(e) => handleUploadTieredFile(e, 'kemendagri')} className="hidden" />
                        </label>
                      )}
                    </div>
                  </div>
                )}

                {/* STEP 4: SURAT KEMENSETNEG (KHUSUS PDLN) */}
                {isPdln && (
                  <div className="bg-[#071526] p-4 sm:p-5 rounded-2xl border border-white/10 space-y-3 animate-fadeIn">
                    <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                      <span className="text-xs font-black text-white flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-[#D4AF37] text-[#0A2540] flex items-center justify-center text-xs font-black">4</span>
                        <span>Surat Persetujuan Kementerian Sekretariat Negara (Kemensetneg)</span>
                        <span className="text-rose-400">*</span>
                      </span>
                      {kemensetnegFile ? (
                        <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Terunggah
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-amber-400">Wajib Diisi (PDLN)</span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="text-slate-300 font-bold block mb-1">Nomor Surat Kemensetneg <span className="text-rose-400">*</span></label>
                        <input
                          type="text"
                          placeholder="Contoh: B-1420/Kemensetneg/Set.KTLN/LN.01/2026"
                          value={kemensetnegNumber}
                          onChange={(e) => setKemensetnegNumber(e.target.value)}
                          className="w-full bg-[#0A2540] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3 py-2 text-xs text-white font-mono font-bold focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-slate-300 font-bold block mb-1">Tanggal Terbit Surat Kemensetneg <span className="text-rose-400">*</span></label>
                        <input
                          type="date"
                          value={kemensetnegDate}
                          onChange={(e) => setKemensetnegDate(e.target.value)}
                          className="w-full bg-[#0A2540] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3 py-2 text-xs text-white font-bold focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Upload Box */}
                    <div>
                      {kemensetnegFile ? (
                        <div className="p-3 bg-emerald-950/20 border border-emerald-500/50 rounded-xl flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2 text-emerald-400 font-bold">
                            <FileText className="w-4 h-4" />
                            <span>{kemensetnegFile.fileName}</span>
                          </div>
                          <label className="text-xs text-rose-400 hover:underline cursor-pointer font-bold">
                            Ganti File
                            <input type="file" accept=".pdf" onChange={(e) => handleUploadTieredFile(e, 'kemensetneg')} className="hidden" />
                          </label>
                        </div>
                      ) : (
                        <label className={`w-full py-3 border-2 border-dashed border-white/20 hover:border-[#D4AF37] rounded-xl bg-[#0A2540] flex items-center justify-center gap-2 cursor-pointer transition-all ${
                          isUploadingKemensetneg ? 'opacity-50 pointer-events-none' : ''
                        }`}>
                          <UploadCloud className="w-4 h-4 text-[#D4AF37]" />
                          <span className="text-xs font-bold text-white">
                            {isUploadingKemensetneg ? 'Sedang Mengunggah...' : 'Unggah File PDF Surat Kemensetneg'}
                          </span>
                          <input type="file" accept=".pdf" onChange={(e) => handleUploadTieredFile(e, 'kemensetneg')} className="hidden" />
                        </label>
                      )}
                    </div>
                  </div>
                )}

                {/* Catatan Penerbitan */}
                <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 space-y-1.5 text-xs">
                  <label className="text-slate-300 font-bold block">Catatan Penerbitan (Opsional):</label>
                  <input
                    type="text"
                    placeholder="Catatan tambahan untuk pemohon terkait dokumen terbit..."
                    value={issuingNotes}
                    onChange={(e) => setIssuingNotes(e.target.value)}
                    className="w-full bg-[#0A2540] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2.5 text-xs text-white font-medium focus:outline-none"
                  />
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="w-full sm:w-auto px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl cursor-pointer"
                >
                  Batal
                </button>

                <div className="w-full sm:w-auto flex flex-col sm:flex-row items-center gap-2.5">
                  {/* Button 1: Incremental Progress Save */}
                  <button
                    type="button"
                    disabled={isSavingProcess || uploadedCount === 0}
                    onClick={() => handleSaveFinalIssuance(false)}
                    className="w-full sm:w-auto px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs rounded-xl shadow flex items-center justify-center gap-1.5 cursor-pointer transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                    title="Simpan dokumen yang sudah terunggah tanpa menutup/menyelesaikan permohonan"
                  >
                    {isSavingProcess ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Menyimpan...</span>
                      </>
                    ) : (
                      <>
                        <FileText className="w-3.5 h-3.5" />
                        <span>Simpan Progres / Update Berkas</span>
                      </>
                    )}
                  </button>

                  {/* Button 2: Mark Complete and Publish All */}
                  <button
                    type="button"
                    disabled={isSavingProcess || !isReady}
                    onClick={() => handleSaveFinalIssuance(true)}
                    className="w-full sm:w-auto px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-black text-xs rounded-xl shadow-lg flex items-center justify-center gap-1.5 cursor-pointer transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                    title={isReady ? 'Terbitkan seluruh berkas resmi dan selesaikan permohonan' : 'Lengkapi seluruh dokumen wajib untuk menyelesaikan'}
                  >
                    {isSavingProcess ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Menyelesaikan...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Tandai Selesai &amp; Terbitkan Semua</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Universal App Footer */}
      <AppFooter />
    </div>
  );
}
