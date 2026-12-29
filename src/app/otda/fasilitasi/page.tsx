'use client';

import { reportingYear } from '@/lib/dateUtils';
import React, { useState, useEffect, useMemo, useCallback } from 'react';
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
  MapPin,
  CreditCard,
  Phone,
  Mail,
  CheckSquare,
  Square,
  LayoutDashboard,
  FileSpreadsheet,
  FileCheck2,
  Menu,
  X,
  Lock,
  Compass,
  FolderCheck,
  Activity,
  History,
  Send,
  Edit3
} from 'lucide-react';
import { supabase } from '@/lib/db';
import { getSimkerdaSession, isSuperAdminRole, SimkerdaUser } from '@/lib/simkerdaAuth';
import { useAuth } from '@/context/AuthContext';
import { SimkerdaNavbar } from '@/components/simkerda/Navbar';
import { AppFooter } from '@/components/layout/AppFooter';
import {
  FasilitasiRequest,
  FasilitasiServiceId,
  FasilitasiStatus,
  FasilitasiUploadedDoc,
  FinalIssuedDocument,
  DocumentVerificationStatus,
  DocumentVerificationsMap,
  FASILITASI_SERVICES,
  JENIS_KEGIATAN_IZIN_PENTING,
  KEGIATAN_PDLN_OPTIONS,
  getStatusBadge,
  generateTicketNumber,
  fetchAllFasilitasiRequests,
  fetchFasilitasiByTicket,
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

type SidebarTab = 'dashboard' | 'apply' | 'tracking' | 'admin';

export default function OtdaFasilitasiPage() {
  const router = useRouter();
  const { user: authUser, isSuperAdmin: authIsSuperAdmin } = useAuth();
  const [currentUser, setCurrentUser] = useState<SimkerdaUser | null>(null);
  const [requests, setRequests] = useState<FasilitasiRequest[]>([]);
  const [allRequestsForAdmin, setAllRequestsForAdmin] = useState<FasilitasiRequest[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<SidebarTab>('dashboard');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);

  // Quick Tracking Execution State
  const [quickTrackCode, setQuickTrackCode] = useState<string>('');
  const [isQuickTracking, setIsQuickTracking] = useState<boolean>(false);
  const [quickTrackError, setQuickTrackError] = useState<string>('');
  const [quickTrackSuccess, setQuickTrackSuccess] = useState<string>('');

  // Ringkasan Statistik Fasilitasi via Supabase RPC (Bypass RLS)
  const [stats, setStats] = useState<{
    total: number;
    verifikasi: number;
    diproses: number;
    revisi: number;
    selesai: number;
  }>({
    total: 0,
    verifikasi: 0,
    diproses: 0,
    revisi: 0,
    selesai: 0,
  });

  // Fetch Ringkasan Statistik Fasilitasi via Supabase RPC (Bypass RLS)
  const fetchStats = useCallback(async () => {
    try {
      const { data: statsData, error: statsError } = await supabase.rpc('get_otda_fasilitasi_stats');
      if (statsError) {
        console.error('[OTDA Fasilitasi Stats RPC Error]:', statsError.message);
        return;
      }
      if (statsData) {
        setStats({
          total: statsData?.total ?? 0,
          verifikasi: statsData?.verifikasi ?? 0,
          diproses: statsData?.diproses ?? 0,
          revisi: statsData?.revisi ?? 0,
          selesai: statsData?.selesai ?? 0,
        });
      }
    } catch (err) {
      console.error('[OTDA Fasilitasi Stats Exception]:', err);
    }
  }, []);

  // Search & Filters for Tracking
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('ALL');
  const [selectedServiceFilter, setSelectedServiceFilter] = useState<string>('ALL');

  // Search & Filters for Admin Panel
  const [adminSearchQuery, setAdminSearchQuery] = useState<string>('');
  const [adminStatusFilter, setAdminStatusFilter] = useState<string>('ALL');
  const [adminServiceFilter, setAdminServiceFilter] = useState<string>('ALL');
  const [adminInstFilter, setAdminInstFilter] = useState<string>('ALL');

  // Detail Modal State (For Tracking)
  const [selectedDetailRequest, setSelectedDetailRequest] = useState<FasilitasiRequest | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState<boolean>(false);

  // Verification Modal State (Admin)
  const [adminModalRequest, setAdminModalRequest] = useState<FasilitasiRequest | null>(null);
  const [adminModalMode, setAdminModalMode] = useState<'verify' | 'issue' | null>(null);
  const [adminTempStatus, setAdminTempStatus] = useState<FasilitasiStatus>('VERIFIKASI');
  const [adminTempNotes, setAdminTempNotes] = useState<string>('');
  const [adminDocVerificationsState, setAdminDocVerificationsState] = useState<Record<string, { status: 'approved' | 'rejected' | 'pending'; notes: string }>>({});

  // Selective Revision State (Pemohon)
  const [replacementFiles, setReplacementFiles] = useState<Record<string, { file: File; url: string; fileName: string; fileSize?: number }>>({});
  const [isUploadingReplacement, setIsUploadingReplacement] = useState<Record<string, boolean>>({});
  const [isSubmittingRevision, setIsSubmittingRevision] = useState<boolean>(false);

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

  // Form Wizard State (Apply New)
  const [wizardStep, setWizardStep] = useState<number>(1);
  const [selectedServiceId, setSelectedServiceId] = useState<FasilitasiServiceId>(1);

  // Form Data State
  const [formData, setFormData] = useState<{
    applicant_name: string;
    applicant_nik: string;
    applicant_nip: string;
    applicant_address: string;
    applicant_phone: string;
    applicant_email: string;
    institution: string;
    applicant_role_title: string;
    partai_politik: string;
    applicant_ktp_file?: {
      file_name: string;
      file_url: string;
      file_size?: number;
    };
    destination_country: string;
    city_destination: string;
    start_date: string;
    end_date: string;
    activity_type: string;
    purpose_description: string;
    funding_source: 'APBD' | 'MANDIRI' | 'SPONSOR' | 'BEASISWA';
  }>({
    applicant_name: '',
    applicant_nik: '',
    applicant_nip: '',
    applicant_address: '',
    applicant_phone: '',
    applicant_email: '',
    institution: '',
    applicant_role_title: '',
    partai_politik: '',
    applicant_ktp_file: undefined,
    destination_country: '',
    city_destination: '',
    start_date: '',
    end_date: '',
    activity_type: '',
    purpose_description: '',
    funding_source: 'APBD'
  });

  const [uploadedDocsMap, setUploadedDocsMap] = useState<Record<string, FasilitasiUploadedDoc>>({});
  const [uploadingDocId, setUploadingDocId] = useState<string | null>(null);
  const [isUploadingKtp, setIsUploadingKtp] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [cooldownSeconds, setCooldownSeconds] = useState<number>(0);
  const [successTicketModal, setSuccessTicketModal] = useState<FasilitasiRequest | null>(null);
  const [agreementChecked, setAgreementChecked] = useState<boolean>(false);

  useEffect(() => {
    if (cooldownSeconds > 0) {
      const timer = setTimeout(() => setCooldownSeconds(prev => prev - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [cooldownSeconds]);

  // Super Admin Role Check
  const isSuperAdmin = useMemo(() => {
    if (authIsSuperAdmin) return true;
    const effective = currentUser || authUser;
    if (!effective) return false;
    return isSuperAdminRole(effective.role) || (effective.role as string)?.toLowerCase() === 'super_admin';
  }, [authIsSuperAdmin, currentUser, authUser]);

  // Load Session & Requests
  useEffect(() => {
    document.title = 'Fasilitasi OTDA | Setda Kota Bontang';
    const session = getSimkerdaSession();
    setCurrentUser(session);

    if (session) {
      setFormData(prev => ({
        ...prev,
        applicant_name: session.name || '',
        applicant_nip: session.nip || '',
        applicant_phone: session.phone || '',
        applicant_email: session.email || '',
        institution: session.institution || session.subUnit || 'Perangkat Daerah Kota Bontang',
        applicant_role_title: session.role || ''
      }));
    }

    loadRequests(session);
    fetchStats();

    const handleSync = () => {
      const sess = getSimkerdaSession();
      loadRequests(sess);
      fetchStats();
    };

    window.addEventListener('simkerda_otda_fasilitasi_synced', handleSync);
    return () => {
      window.removeEventListener('simkerda_otda_fasilitasi_synced', handleSync);
    };
  }, [fetchStats]);

  const loadRequests = async (session: SimkerdaUser | null) => {
    setIsLoading(true);
    fetchStats();
    const superAdminFlag = isSuperAdminRole(session?.role);

    // Fetch global all requests for admin panel & stats
    const allReqs = await fetchAllFasilitasiRequests({ isSuperAdmin: true });
    setAllRequestsForAdmin(allReqs);

    // Fetch user-isolated requests for applicant tracking
    if (superAdminFlag) {
      setRequests(allReqs);
    } else {
      const userReqs = await fetchAllFasilitasiRequests({
        userId: session?.username || session?.email,
        username: session?.username,
        isSuperAdmin: false
      });
      setRequests(userReqs);
    }

    setIsLoading(false);
  };

  // Set default activity type when service changes
  useEffect(() => {
    if (selectedServiceId === 1) {
      setFormData(prev => ({ ...prev, activity_type: JENIS_KEGIATAN_IZIN_PENTING[0] }));
    } else if (selectedServiceId === 2 || selectedServiceId === 3) {
      setFormData(prev => ({ ...prev, activity_type: KEGIATAN_PDLN_OPTIONS[0] }));
    }
  }, [selectedServiceId]);

  // Filtered requests for User Tracking Tab (Isolated to User)
  const filteredTrackingRequests = useMemo(() => {
    return requests.filter(req => {
      if (selectedStatusFilter !== 'ALL' && req.status !== selectedStatusFilter) return false;
      if (selectedServiceFilter !== 'ALL' && String(req.service_id) !== selectedServiceFilter) return false;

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
  }, [requests, selectedStatusFilter, selectedServiceFilter, searchQuery]);

  // Filtered requests for Super Admin Panel
  const filteredAdminRequests = useMemo(() => {
    return allRequestsForAdmin.filter(req => {
      if (adminStatusFilter !== 'ALL' && req.status !== adminStatusFilter) return false;
      if (adminServiceFilter !== 'ALL' && String(req.service_id) !== adminServiceFilter) return false;
      if (adminInstFilter !== 'ALL') {
        const matchInst = req.institution === adminInstFilter || `Fraksi / Partai ${req.partai_politik}` === adminInstFilter;
        if (!matchInst) return false;
      }

      if (adminSearchQuery.trim()) {
        const q = adminSearchQuery.toLowerCase();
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
  }, [allRequestsForAdmin, adminStatusFilter, adminServiceFilter, adminInstFilter, adminSearchQuery]);

  // Admin Institutions List
  const adminInstitutionList = useMemo(() => {
    const setInst = new Set<string>();
    allRequestsForAdmin.forEach(r => {
      if (r.institution) setInst.add(r.institution);
      if (r.partai_politik) setInst.add(`Fraksi / Partai ${r.partai_politik}`);
    });
    return Array.from(setInst);
  }, [allRequestsForAdmin]);

  // Handle KTP Upload
  const handleUploadKtp = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingKtp(true);
    try {
      const res = await uploadFasilitasiDocument(file, 'ktp_pemohon');
      if (res.success) {
        setFormData(prev => ({
          ...prev,
          applicant_ktp_file: {
            file_name: res.fileName,
            file_url: res.url,
            file_size: res.fileSize
          }
        }));
      } else {
        alert('Gagal mengunggah file KTP.');
      }
    } catch (err) {
      alert('Terjadi kendala saat upload KTP.');
    } finally {
      setIsUploadingKtp(false);
    }
  };

  // Handle File Upload for Step 4
  const handleFileUpload = async (docId: string, docName: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingDocId(docId);
    try {
      const res = await uploadFasilitasiDocument(file, `req_${selectedServiceId}`);
      if (res.success) {
        const uploadedDoc: FasilitasiUploadedDoc = {
          id: `doc_${Date.now()}`,
          doc_id: docId,
          doc_name: docName,
          file_name: res.fileName,
          file_url: res.url,
          file_size: res.fileSize,
          is_verified: false,
          uploaded_at: new Date().toISOString()
        };

        setUploadedDocsMap(prev => ({
          ...prev,
          [docId]: uploadedDoc
        }));
      } else {
        alert('Gagal mengunggah file. Silakan coba kembali.');
      }
    } catch (err) {
      alert('Terjadi kendala saat upload file.');
    } finally {
      setUploadingDocId(null);
    }
  };

  const handleRemoveDoc = (docId: string) => {
    setUploadedDocsMap(prev => {
      const updated = { ...prev };
      delete updated[docId];
      return updated;
    });
  };

  // Submit New Request
  const handleSubmitNewRequest = async () => {
    if (isSubmitting || cooldownSeconds > 0) return;
    if (!agreementChecked) {
      alert('Mohon centang pernyataan persetujuan keabsahan data dan berkas.');
      return;
    }

    setIsSubmitting(true);

    const serviceMeta = FASILITASI_SERVICES[selectedServiceId];
    const ticketNo = generateTicketNumber(selectedServiceId, (isSuperAdmin ? allRequestsForAdmin.length : requests.length));

    const userOpd = currentUser?.instansi_opd || currentUser?.institution || currentUser?.unit_kerja || 'Bagian Pemerintahan';
    const opdValue = formData.institution?.trim() || userOpd;
    const docsList = Object.values(uploadedDocsMap);

    const newRequest: FasilitasiRequest = {
      id: '',
      ticket_number: ticketNo,
      service_id: selectedServiceId,
      service_name: serviceMeta.title,
      user_id: currentUser?.id || currentUser?.auth_user_id || currentUser?.username || currentUser?.email || 'pemohon',
      applicant_user_id: currentUser?.id || currentUser?.auth_user_id || currentUser?.username || currentUser?.email || 'pemohon',
      created_by_user_id: currentUser?.id || currentUser?.auth_user_id || currentUser?.username || currentUser?.email || 'pemohon',
      created_by_username: currentUser?.name || currentUser?.username || currentUser?.email || 'pemohon',
      applicant_name: formData.applicant_name.trim(),
      applicant_nik: formData.applicant_nik.trim(),
      applicant_nip: formData.applicant_nip.trim(),
      applicant_address: formData.applicant_address.trim(),
      applicant_phone: formData.applicant_phone.trim(),
      applicant_email: formData.applicant_email.trim(),
      institution: opdValue,
      application_opd: opdValue,
      opd: opdValue,
      applicant_role_title: formData.applicant_role_title.trim(),
      partai_politik: formData.partai_politik.trim(),
      applicant_ktp_file: formData.applicant_ktp_file,
      destination_country: formData.destination_country.trim(),
      city_destination: formData.city_destination.trim(),
      start_date: formData.start_date,
      end_date: formData.end_date,
      activity_type: formData.activity_type || formData.purpose_description,
      purpose_description: formData.purpose_description.trim() || formData.activity_type,
      funding_source: formData.funding_source,
      documents: docsList,
      status: 'SUBMITTED',
      current_step_label: 'Permohonan Berhasil Masuk - Menunggu Verifikasi Dokumen oleh Bagian Pemerintahan',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    const res = await saveFasilitasiRequest(newRequest);
    setIsSubmitting(false);

    if (res.success) {
      setSuccessTicketModal(res.data || newRequest);
      setUploadedDocsMap({});
      setWizardStep(1);
      setAgreementChecked(false);
      loadRequests(currentUser);
      fetchStats();
      setCooldownSeconds(3);
    } else {
      alert(`Gagal mengirim permohonan: ${res.error}`);
      setCooldownSeconds(3);
    }
  };

  const currentServiceMeta = FASILITASI_SERVICES[selectedServiceId];

  const requiredDocsComplete = useMemo(() => {
    const requiredList = currentServiceMeta.requiredDocs.filter(d => d.required);
    return requiredList.every(d => uploadedDocsMap[d.id] && uploadedDocsMap[d.id].file_url);
  }, [currentServiceMeta, uploadedDocsMap]);

  // Admin Verification Handlers
  const handleAdminSetDocStatus = (docId: string, status: 'approved' | 'rejected') => {
    setAdminDocVerificationsState(prev => {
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
        setAdminTempStatus('REVISI');
      } else {
        const allApproved = Object.values(updated).length > 0 && Object.values(updated).every(item => item.status === 'approved');
        if (allApproved && (adminTempStatus === 'REVISI' || adminTempStatus === 'SUBMITTED' || adminTempStatus === 'VERIFIKASI')) {
          setAdminTempStatus('DIPROSES');
        }
      }

      return updated;
    });
  };

  const handleAdminDocNoteChange = (docId: string, notes: string) => {
    setAdminDocVerificationsState(prev => ({
      ...prev,
      [docId]: {
        status: prev[docId]?.status || 'rejected',
        notes
      }
    }));
  };

  const handleAdminMarkAllApproved = () => {
    if (!adminModalRequest) return;
    const updated: Record<string, { status: 'approved' | 'rejected' | 'pending'; notes: string }> = {};
    (adminModalRequest.documents || []).forEach(doc => {
      updated[doc.id] = {
        status: 'approved',
        notes: ''
      };
    });
    setAdminDocVerificationsState(updated);
    setAdminTempStatus('DIPROSES');
  };

  const handleOpenVerifyModal = (req: FasilitasiRequest) => {
    setAdminModalRequest(req);
    setAdminTempStatus(req.status);
    setAdminTempNotes(req.verification_notes || '');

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

    setAdminDocVerificationsState(initialMap);
    setAdminModalMode('verify');
  };

  const handleSaveVerification = async () => {
    if (!adminModalRequest) return;
    setIsSavingProcess(true);

    const docVerificationsMap: Record<string, { status: 'approved' | 'rejected' | 'pending'; notes: string; rejection_reason: string; verified_at: string }> = {};
    const updatedDocuments = (adminModalRequest.documents || []).map(doc => {
      const verif = adminDocVerificationsState[doc.id] || { status: 'pending', notes: '' };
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
    if (adminTempStatus === 'DIPROSES') {
      stepLabel = 'Berkas Lengkap & Terverifikasi - Sedang Diproses Fasilitasi ke Gubernur / Kemendagri';
    } else if (adminTempStatus === 'REVISI') {
      stepLabel = 'Perlu Perbaikan / Kelengkapan Berkas oleh Pemohon';
    } else if (adminTempStatus === 'SELESAI') {
      stepLabel = 'Selesai & Dokumen Resmi Telah Diterbitkan';
    } else if (adminTempStatus === 'DITOLAK') {
      stepLabel = 'Permohonan Ditolak';
    }

    const updatedRequest: FasilitasiRequest = {
      ...adminModalRequest,
      status: adminTempStatus,
      verification_notes: adminTempNotes.trim(),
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
      setAdminModalMode(null);
      setAdminModalRequest(null);
      loadRequests(currentUser);
      fetchStats();
    } else {
      alert(`Gagal memperbarui status: ${res.error}`);
    }
  };

  // Applicant Selective Revision Handlers
  const handleUploadReplacement = async (docId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingReplacement(prev => ({ ...prev, [docId]: true }));
    try {
      const res = await uploadFasilitasiDocument(file, 'persyaratan');
      if (res.success) {
        setReplacementFiles(prev => ({
          ...prev,
          [docId]: {
            file,
            url: res.url,
            fileName: res.fileName,
            fileSize: res.fileSize
          }
        }));
      } else {
        alert('Gagal mengunggah berkas pengganti. Silakan coba kembali.');
      }
    } catch (err: any) {
      alert(`Error upload: ${err?.message || 'Gagal upload berkas'}`);
    } finally {
      setIsUploadingReplacement(prev => ({ ...prev, [docId]: false }));
    }
  };

  const handleSubmitRevision = async () => {
    if (!selectedDetailRequest) return;

    // Identify all rejected documents
    const rejectedDocs = (selectedDetailRequest.documents || []).filter(doc => {
      const v = selectedDetailRequest.document_verifications?.[doc.doc_id] || selectedDetailRequest.document_verifications?.[doc.id];
      return doc.status === 'rejected' || v?.status === 'rejected';
    });

    const unreplacedCount = rejectedDocs.filter(d => !replacementFiles[d.id]).length;
    if (unreplacedCount > 0) {
      alert(`Masih ada ${unreplacedCount} berkas yang ditolak dan belum diunggah penggantinya. Silakan lengkapi semua berkas yang perlu revisi.`);
      return;
    }

    setIsSubmittingRevision(true);

    const updatedDocuments: FasilitasiUploadedDoc[] = selectedDetailRequest.documents.map(doc => {
      const rep = replacementFiles[doc.id];
      if (rep) {
        return {
          ...doc,
          file_name: rep.fileName,
          file_url: rep.url,
          file_size: rep.fileSize,
          status: 'pending' as DocumentVerificationStatus,
          rejection_reason: '',
          notes: '',
          is_verified: false,
          uploaded_at: new Date().toISOString()
        };
      }
      return doc;
    });

    const updatedDocVerifications: DocumentVerificationsMap = {
      ...(selectedDetailRequest.document_verifications || {})
    };

    rejectedDocs.forEach(doc => {
      const key = doc.doc_id || doc.id;
      updatedDocVerifications[key] = {
        status: 'pending',
        notes: '',
        rejection_reason: '',
        verified_at: new Date().toISOString()
      };
      if (doc.id !== key) {
        updatedDocVerifications[doc.id] = updatedDocVerifications[key];
      }
    });

    const updatedRequest: FasilitasiRequest = {
      ...selectedDetailRequest,
      status: 'SUBMITTED',
      current_step_label: 'Menunggu Verifikasi Berkas (Hasil Revisi Diajukan)',
      documents: updatedDocuments,
      document_verifications: updatedDocVerifications,
      revision_checklist: updatedDocVerifications,
      updated_at: new Date().toISOString()
    };

    const res = await saveFasilitasiRequest(updatedRequest);
    setIsSubmittingRevision(false);

    if (res.success && res.data) {
      alert('Berkas perbaikan revisi berhasil dikirimkan kembali ke Verifikator! Status permohonan kini: Menunggu Verifikasi.');
      setSelectedDetailRequest(res.data);
      setReplacementFiles({});
      loadRequests(currentUser);
      fetchStats();
    } else {
      alert(`Gagal mengirim kembali berkas: ${res.error || 'Terjadi kesalahan sistem'}`);
    }
  };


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

    setAdminModalRequest(req);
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
    setAdminModalMode('issue');
  };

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

  const handleSaveFinalIssuance = async (forceComplete: boolean = false) => {
    if (!adminModalRequest) return;

    const isBelumVerifikasi = 
      (adminModalRequest.status as string) === 'Menunggu Verifikasi' || 
      (adminModalRequest.status as string) === 'Perlu Perbaikan' || 
      (adminModalRequest.status as string) === 'Sedang Diverifikasi' || 
      (adminModalRequest.status as string) === 'Perlu Revisi Berkas' || 
      (adminModalRequest.status as string) === 'Ditolak' || 
      adminModalRequest.status === 'SUBMITTED' || 
      adminModalRequest.status === 'VERIFIKASI' || 
      adminModalRequest.status === 'REVISI' || 
      adminModalRequest.status === 'DITOLAK' || 
      (adminModalRequest.status !== 'DIPROSES' && adminModalRequest.status !== 'SELESAI');

    if (isBelumVerifikasi) {
      alert('⚠️ Berkas permohonan wajib diverifikasi dan disetujui terlebih dahulu sebelum dokumen keputusan dapat diterbitkan.');
      return;
    }

    const isPdln = isPdlnService(adminModalRequest.service_id) || isPdlnService(adminModalRequest.service_name);
    const isIzinPenting = isIzinPentingService(adminModalRequest.service_id) || isIzinPentingService(adminModalRequest.service_name);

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

    const existingPub = adminModalRequest.published_documents || adminModalRequest.final_document?.published_documents || {};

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

    const res = await updateFasilitasiDocuments(adminModalRequest, publishedDocs, forceComplete, issuingNotes.trim());
    setIsSavingProcess(false);

    if (res.success) {
      if (forceComplete || res.data?.status === 'SELESAI') {
        alert('Seluruh dokumen berhasil diterbitkan dan status permohonan telah selesai!');
      } else {
        alert('Progres dokumen berhasil disimpan! Pemohon dapat memantau dan mengunduh berkas yang tersedia.');
      }
      setAdminModalMode(null);
      setAdminModalRequest(null);
      loadRequests(currentUser);
      fetchStats();
    } else {
      alert(`Gagal menyimpan berkas: ${res.error}`);
    }
  };

  const handleDeleteRequest = async (id: string, ticketNo: string) => {
    if (confirm(`Apakah Anda yakin ingin menghapus permohonan ${ticketNo}? Tindakan ini tidak dapat dibatalkan.`)) {
      const res = await deleteFasilitasiRequest(id);
      if (res.success) {
        loadRequests(currentUser);
        fetchStats();
      } else {
        alert('Gagal menghapus permohonan.');
      }
    }
  };

  const handleExecuteSearch = async (rawCode?: string) => {
    const query = (rawCode !== undefined ? rawCode : (quickTrackCode || searchQuery)).trim();
    if (!query) {
      setQuickTrackError('Silakan masukkan nomor tiket atau kode permohonan.');
      setQuickTrackSuccess('');
      return;
    }

    setIsQuickTracking(true);
    setQuickTrackError('');
    setQuickTrackSuccess('');

    // 1. Cek di daftar permohonan yang sudah dimuat (local state)
    const allPool = isSuperAdmin ? allRequestsForAdmin : requests;
    const matchedLocal = allPool.find(
      r => r.ticket_number.toLowerCase().includes(query.toLowerCase()) || r.id.toLowerCase() === query.toLowerCase()
    );

    if (matchedLocal) {
      setSelectedDetailRequest(matchedLocal);
      setIsDetailModalOpen(true);
      setQuickTrackSuccess(`Tiket ${matchedLocal.ticket_number} berhasil ditemukan!`);
      setIsQuickTracking(false);
      return;
    }

    // 2. Jika tidak ada di local pool, cari langsung ke server Supabase
    try {
      const found = await fetchFasilitasiByTicket(query);
      if (found) {
        setRequests(prev => {
          if (prev.some(r => r.id === found.id)) return prev;
          return [found, ...prev];
        });
        setSelectedDetailRequest(found);
        setIsDetailModalOpen(true);
        setQuickTrackSuccess(`Tiket ${found.ticket_number} berhasil ditemukan dari database!`);
      } else {
        setQuickTrackError(`Nomor tiket "${query}" tidak ditemukan. Pastikan format nomor tiket sudah benar.`);
      }
    } catch (err: any) {
      setQuickTrackError('Gagal mencari tiket: ' + (err?.message || 'Terjadi kesalahan sistem'));
    } finally {
      setIsQuickTracking(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#071526] text-white flex flex-col font-sans selection:bg-[#D4AF37] selection:text-[#0A2540] relative overflow-x-clip bg-pattern-grid">
      
      {/* Background Radial Glow */}
      <div className="absolute top-0 right-1/4 w-[600px] h-[600px] bg-gradient-to-br from-[#D4AF37]/15 via-blue-500/10 to-indigo-600/10 rounded-full blur-[160px] pointer-events-none" />

      {/* Main Top Navigation */}
      <SimkerdaNavbar />

      {/* Mobile Top Bar with Sidebar Toggle */}
      <div className="lg:hidden border-b border-white/10 bg-[#0A2540] px-4 py-3 flex items-center justify-between z-30">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#D4AF37]/20 border border-[#D4AF37]/40 flex items-center justify-center text-[#D4AF37]">
            <Landmark className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-xs font-black text-white">Fasilitasi OTDA</h2>
            <p className="text-[10px] text-slate-400">Setda Kota Bontang</p>
          </div>
        </div>

        <button
          onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
          className="p-2 bg-white/10 rounded-xl text-slate-200 hover:text-white"
        >
          {isMobileSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Main Layout Body (Sidebar + Content Area) */}
      <div className="flex-1 flex max-w-7xl w-full mx-auto relative z-10">
        
        {/* ==================================================================== */}
        {/* SIDEBAR NAVIGATION (RINGKAS & AMAN)                                   */}
        {/* ==================================================================== */}
        <aside
          className={`fixed lg:static inset-y-0 left-0 z-40 w-64 sm:w-72 bg-[#0A2540]/95 lg:bg-[#0A2540]/70 backdrop-blur-xl border-r border-white/10 px-4 pt-3.5 pb-5 flex flex-col justify-between transition-transform duration-300 ${
            isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <div className="space-y-4">
            {/* Menu Navigasi */}
            <nav className="space-y-1.5">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-3 block mb-2">
                Menu Utama
              </span>

              {/* 1. Dashboard */}
              <button
                onClick={() => {
                  setActiveTab('dashboard');
                  setIsMobileSidebarOpen(false);
                }}
                className={`w-full px-3.5 py-3 rounded-2xl font-bold text-xs flex items-center justify-between transition-all cursor-pointer ${
                  activeTab === 'dashboard'
                    ? 'bg-gradient-to-r from-[#D4AF37] to-amber-500 text-[#0A2540] shadow-lg shadow-[#D4AF37]/20 font-black scale-[1.02]'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-3">
                  <LayoutDashboard className="w-4 h-4 shrink-0" />
                  <span>Dashboard</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 opacity-60" />
              </button>

              {/* 2. Ajukan Permohonan */}
              <button
                onClick={() => {
                  setActiveTab('apply');
                  setIsMobileSidebarOpen(false);
                }}
                className={`w-full px-3.5 py-3 rounded-2xl font-bold text-xs flex items-center justify-between transition-all cursor-pointer ${
                  activeTab === 'apply'
                    ? 'bg-gradient-to-r from-[#D4AF37] to-amber-500 text-[#0A2540] shadow-lg shadow-[#D4AF37]/20 font-black scale-[1.02]'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Plus className="w-4 h-4 shrink-0" />
                  <span>Ajukan Permohonan</span>
                </div>
                <span className="px-2 py-0.5 bg-white/10 text-[10px] rounded-md font-extrabold">
                  6 Layanan
                </span>
              </button>

              {/* 3. Tracking & Riwayat Permohonan */}
              <button
                onClick={() => {
                  setActiveTab('tracking');
                  setIsMobileSidebarOpen(false);
                }}
                className={`w-full px-3.5 py-3 rounded-2xl font-bold text-xs flex items-center justify-between transition-all cursor-pointer ${
                  activeTab === 'tracking'
                    ? 'bg-gradient-to-r from-[#D4AF37] to-amber-500 text-[#0A2540] shadow-lg shadow-[#D4AF37]/20 font-black scale-[1.02]'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Clock className="w-4 h-4 shrink-0" />
                  <span>Tracking &amp; Riwayat</span>
                </div>
                {requests.length > 0 && (
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                    activeTab === 'tracking' ? 'bg-[#0A2540] text-[#D4AF37]' : 'bg-blue-500/30 text-blue-300'
                  }`}>
                    {requests.length}
                  </span>
                )}
              </button>

              {/* 4. Panel Verifikator (Khusus Super Admin) */}
              {isSuperAdmin && (
                <div className="pt-3">
                  <span className="text-[10px] font-black text-amber-400 uppercase tracking-widest px-3 block mb-1.5 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Akses Verifikator</span>
                  </span>
                  <button
                    onClick={() => {
                      setActiveTab('admin');
                      setIsMobileSidebarOpen(false);
                    }}
                    className={`w-full px-3.5 py-3 rounded-2xl font-bold text-xs flex items-center justify-between transition-all cursor-pointer border ${
                      activeTab === 'admin'
                        ? 'bg-gradient-to-r from-amber-500 to-[#D4AF37] text-[#0A2540] border-[#D4AF37] shadow-lg font-black scale-[1.02]'
                        : 'text-amber-300 bg-amber-500/10 border-amber-500/30 hover:bg-amber-500/20'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                      <span>Panel Verifikator</span>
                    </div>
                    <span className="px-2 py-0.5 bg-[#0A2540] text-amber-300 border border-amber-500/30 text-[10px] rounded-full font-black">
                      {allRequestsForAdmin.length}
                    </span>
                  </button>
                </div>
              )}
            </nav>
          </div>

          {/* Sidebar Footer Link */}
          <div className="pt-4 border-t border-white/10">
            <Link
              href="/otda"
              className="w-full py-2.5 bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors border border-white/10"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali ke Portal Hub OTDA</span>
            </Link>
          </div>
        </aside>

        {/* ==================================================================== */}
        {/* MAIN CONTENT AREA                                                     */}
        {/* ==================================================================== */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 overflow-y-auto max-w-full">
          
          {/* Breadcrumb Top Indicator */}
          <div className="flex items-center justify-between pb-2 border-b border-white/10 text-xs">
            <div className="flex items-center gap-2 text-slate-400">
              <Link href="/" className="hover:text-white">SIPRAJA</Link>
              <ChevronRight className="w-3 h-3" />
              <Link href="/otda" className="hover:text-white">OTDA</Link>
              <ChevronRight className="w-3 h-3" />
              <span className="text-[#D4AF37] font-bold">
                {activeTab === 'dashboard' && 'Dashboard Fasilitasi'}
                {activeTab === 'apply' && 'Ajukan Permohonan Baru'}
                {activeTab === 'tracking' && 'Tracking & Riwayat Permohonan'}
                {activeTab === 'admin' && 'Panel Verifikator Pusat'}
              </span>
            </div>

            <span className="text-[11px] font-bold text-slate-400 hidden sm:inline-block">
              Isolasi Data: <strong className="text-white">{isSuperAdmin ? 'Semua OPD (Super Admin)' : 'Akun Terautentikasi'}</strong>
            </span>
          </div>

          {/* ------------------------------------------------------------------ */}
          {/* TAB 1: DASHBOARD RINGKASAN & STATISTIK                             */}
          {/* ------------------------------------------------------------------ */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6 animate-fadeIn">
              
              {/* Hero Dashboard Banner */}
              <div className="relative bg-gradient-to-r from-[#0A2540] via-[#071526] to-[#0A2540] border-2 border-[#D4AF37]/50 rounded-3xl p-6 sm:p-8 shadow-2xl overflow-hidden">
                <div className="space-y-2 max-w-2xl relative z-10">
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#D4AF37]/20 border border-[#D4AF37]/40 rounded-full text-xs font-black text-[#D4AF37] uppercase tracking-wider">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Layanan Administrasi Otonomi Daerah</span>
                  </div>
                  <h1 className="text-xl sm:text-2xl font-black text-white">
                    Selamat Datang di Portal Fasilitasi OTDA
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    Sistem terintegrasi untuk pengajuan permohonan Izin Luar Negeri, Rekomendasi PDLN, PAW Anggota DPRD, serta Pengesahan Pimpinan DPRD Kota Bontang.
                  </p>
                  
                  <div className="pt-3 flex flex-wrap gap-3">
                    <button
                      onClick={() => setActiveTab('apply')}
                      className="px-5 py-2.5 bg-gradient-to-r from-[#D4AF37] to-amber-500 hover:from-amber-400 hover:to-amber-600 text-[#0A2540] font-black text-xs rounded-xl shadow-lg flex items-center gap-2 cursor-pointer transition-all hover:scale-105"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Ajukan Permohonan Sekarang</span>
                    </button>

                    <button
                      onClick={() => setActiveTab('tracking')}
                      className="px-5 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold text-xs rounded-xl border border-white/15 flex items-center gap-2 cursor-pointer transition-all"
                    >
                      <Clock className="w-4 h-4 text-[#D4AF37]" />
                      <span>Lihat Riwayat &amp; Status Tiket</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Quick Tracking Search Box */}
              <div className="bg-[#0A2540] border border-[#D4AF37]/40 rounded-3xl p-5 sm:p-6 shadow-xl space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs sm:text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                      <Search className="w-4 h-4 text-[#D4AF37]" />
                      <span>Lacak Status Berkas / Nomor Tiket Cepat</span>
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Masukkan Nomor Tiket resmi (contoh: <code className="text-[#D4AF37] font-mono font-bold">FAS/2026/02/S1-001</code>) untuk mengecek progres real-time.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-2.5">
                  <div className="relative flex-1 w-full">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
                    <input
                      type="text"
                      placeholder="Masukkan Nomor Tiket (FAS/...) atau ID Permohonan..."
                      value={quickTrackCode}
                      onChange={(e) => {
                        setQuickTrackCode(e.target.value);
                        if (quickTrackError) setQuickTrackError('');
                        if (quickTrackSuccess) setQuickTrackSuccess('');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleExecuteSearch(quickTrackCode);
                        }
                      }}
                      className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-2xl pl-10 pr-4 py-3 text-xs sm:text-sm text-white font-mono placeholder:font-sans focus:outline-none shadow-inner"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => handleExecuteSearch(quickTrackCode)}
                    disabled={isQuickTracking || !quickTrackCode.trim()}
                    className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-[#D4AF37] to-amber-500 hover:from-amber-400 hover:to-amber-600 text-[#0A2540] font-black text-xs sm:text-sm rounded-2xl shadow-lg flex items-center justify-center gap-2 cursor-pointer transition-all hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                  >
                    {isQuickTracking ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Mencari...</span>
                      </>
                    ) : (
                      <>
                        <Search className="w-4 h-4" />
                        <span>Lacak Tiket</span>
                      </>
                    )}
                  </button>
                </div>

                {quickTrackError && (
                  <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                    <span>{quickTrackError}</span>
                  </div>
                )}

                {quickTrackSuccess && (
                  <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                    <span>{quickTrackSuccess}</span>
                  </div>
                )}
              </div>

              {/* 5 Stats Counter Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
                <div className="bg-[#0A2540] p-4 rounded-2xl border border-white/10 flex items-center gap-3.5 shadow-lg">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-500/40 flex items-center justify-center text-blue-400 shrink-0">
                    <Layers className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400 font-medium block">Total Pengajuan</span>
                    <span className="text-xl font-black text-white">{stats.total}</span>
                  </div>
                </div>

                <div className="bg-[#0A2540] p-4 rounded-2xl border border-white/10 flex items-center gap-3.5 shadow-lg">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400 font-medium block">Verifikasi Berkas</span>
                    <span className="text-xl font-black text-amber-300">{stats.verifikasi}</span>
                  </div>
                </div>

                <div className="bg-[#0A2540] p-4 rounded-2xl border border-white/10 flex items-center gap-3.5 shadow-lg">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-400 shrink-0">
                    <RefreshCw className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400 font-medium block">Diproses Kemen/Gub</span>
                    <span className="text-xl font-black text-purple-300">{stats.diproses}</span>
                  </div>
                </div>

                <div className="bg-[#0A2540] p-4 rounded-2xl border border-white/10 flex items-center gap-3.5 shadow-lg">
                  <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 shrink-0">
                    <AlertCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400 font-medium block">Perlu Revisi</span>
                    <span className="text-xl font-black text-rose-400">{stats.revisi}</span>
                  </div>
                </div>

                <div className="bg-[#0A2540] p-4 rounded-2xl border border-white/10 flex items-center gap-3.5 shadow-lg col-span-2 sm:col-span-1">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400 font-medium block">Selesai / Terbit</span>
                    <span className="text-xl font-black text-emerald-400">{stats.selesai}</span>
                  </div>
                </div>
              </div>

              {/* 6 Layanan Overview Cards Grid */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black text-[#D4AF37] uppercase tracking-wider flex items-center gap-2">
                    <Award className="w-4 h-4" />
                    <span>Katalog 6 Layanan Fasilitasi OTDA</span>
                  </h3>
                  <span className="text-[11px] text-slate-400">Klik layanan untuk membuat pengajuan baru</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {Object.values(FASILITASI_SERVICES).map((srv) => (
                    <div
                      key={srv.id}
                      onClick={() => {
                        setSelectedServiceId(srv.id);
                        setActiveTab('apply');
                      }}
                      className="bg-[#0A2540] hover:bg-[#0c2f52] p-5 rounded-2xl border border-white/10 hover:border-[#D4AF37]/60 transition-all cursor-pointer flex flex-col justify-between space-y-3 group shadow-xl"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="w-7 h-7 rounded-lg bg-[#D4AF37]/20 border border-[#D4AF37]/40 flex items-center justify-center text-xs font-black text-[#D4AF37]">
                            {srv.id}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white/5 text-slate-300">
                            {srv.requiredDocs.length} Dokumen Syarat
                          </span>
                        </div>

                        <h4 className="text-xs font-black text-white group-hover:text-amber-300 leading-snug">
                          {srv.title}
                        </h4>
                        <p className="text-[11px] text-slate-400 leading-relaxed line-clamp-3">
                          {srv.description}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[10px] text-slate-400">
                        <span className="text-[#D4AF37] font-bold truncate max-w-[170px]">{srv.targetAudience}</span>
                        <span className="text-[#D4AF37] font-black group-hover:translate-x-1 transition-transform flex items-center gap-1">
                          Ajukan &rarr;
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          )}

          {/* ------------------------------------------------------------------ */}
          {/* TAB 2: AJUKAN PERMOHONAN BARU (5-STEP WIZARD)                      */}
          {/* ------------------------------------------------------------------ */}
          {activeTab === 'apply' && (
            <div className="bg-[#0A2540] rounded-3xl border border-[#D4AF37]/40 shadow-2xl p-6 sm:p-8 space-y-8 animate-fadeIn">
              
              {/* Wizard Header Progress */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-[#D4AF37] font-black uppercase tracking-wider">
                      Langkah {wizardStep} dari 5
                    </span>
                    <h2 className="text-base sm:text-lg font-black text-white">
                      {wizardStep === 1 && 'Pilih Layanan Fasilitasi'}
                      {wizardStep === 2 && 'Data Identitas Pemohon'}
                      {wizardStep === 3 && (selectedServiceId <= 3 ? 'Tujuan, Waktu & Jenis Kegiatan' : 'Detail Pengusulan Kelembagaan DPRD')}
                      {wizardStep === 4 && `Upload Berkas Persyaratan (${currentServiceMeta.requiredDocs.length} Dokumen)`}
                      {wizardStep === 5 && 'Konfirmasi & Pengiriman Permohonan'}
                    </h2>
                  </div>

                  <button
                    onClick={() => setActiveTab('tracking')}
                    className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl border border-white/10 cursor-pointer"
                  >
                    Buka Riwayat
                  </button>
                </div>

                <div className="grid grid-cols-5 gap-2">
                  {[1, 2, 3, 4, 5].map((st) => (
                    <div
                      key={st}
                      className={`h-2 rounded-full transition-all duration-300 ${
                        wizardStep >= st ? 'bg-gradient-to-r from-[#D4AF37] to-amber-400' : 'bg-white/10'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* STEP 1 */}
              {wizardStep === 1 && (
                <div className="space-y-6 animate-fadeIn">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Object.values(FASILITASI_SERVICES).map((srv) => {
                      const isSelected = selectedServiceId === srv.id;

                      return (
                        <div
                          key={srv.id}
                          onClick={() => setSelectedServiceId(srv.id)}
                          className={`p-5 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between space-y-4 relative group ${
                            isSelected
                              ? 'bg-[#0c2f52] border-[#D4AF37] shadow-xl shadow-[#D4AF37]/20 scale-[1.02]'
                              : 'bg-[#071526] border-white/10 hover:border-white/30 hover:bg-white/5'
                          }`}
                        >
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="w-8 h-8 rounded-xl bg-[#D4AF37]/20 border border-[#D4AF37]/40 flex items-center justify-center text-xs font-black text-[#D4AF37]">
                                {srv.id}
                              </span>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white/5 text-slate-300">
                                {srv.requiredDocs.length} Dokumen Syarat
                              </span>
                            </div>

                            <div className="space-y-1">
                              <h4 className="text-xs font-black text-white group-hover:text-amber-300 leading-snug">
                                {srv.title}
                              </h4>
                              <p className="text-[11px] text-slate-400 leading-relaxed line-clamp-3">
                                {srv.description}
                              </p>
                            </div>
                          </div>

                          <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[10px]">
                            <span className="text-[#D4AF37] font-bold truncate max-w-[170px]">{srv.targetAudience}</span>
                            <span className={`font-black shrink-0 ${isSelected ? 'text-[#D4AF37]' : 'text-slate-500'}`}>
                              {isSelected ? '✓ Terpilih' : 'Pilih'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-end pt-4 border-t border-white/10">
                    <button
                      onClick={() => setWizardStep(2)}
                      className="px-6 py-3 bg-gradient-to-r from-[#D4AF37] to-amber-500 hover:from-amber-400 hover:to-amber-600 text-[#0A2540] font-black text-xs rounded-xl shadow-lg flex items-center gap-2 cursor-pointer transition-all hover:scale-105"
                    >
                      <span>Lanjut ke Data Pemohon</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 2 */}
              {wizardStep === 2 && (
                <div className="space-y-6 animate-fadeIn">
                  <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/20 border border-[#D4AF37]/40 flex items-center justify-center text-[#D4AF37] shrink-0">
                      <UserCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-xs font-black text-white uppercase tracking-wider">
                        Layanan Terpilih: {currentServiceMeta.title}
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        {selectedServiceId <= 3 
                          ? 'Isi identitas diri, NIK, alamat lengkap, dan unggah scan e-KTP.' 
                          : 'Isi nama pejabat/anggota, jabatan, dan partai politik pengusung.'}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {selectedServiceId <= 3 ? (
                      <>
                        <div>
                          <label className="text-xs font-bold text-slate-300 block mb-1">
                            Nama Lengkap Pemohon / Pejabat <span className="text-red-400">*</span>
                          </label>
                          <input
                            type="text"
                            placeholder="Nama lengkap beserta gelar"
                            value={formData.applicant_name}
                            onChange={(e) => setFormData({ ...formData, applicant_name: e.target.value })}
                            className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2.5 text-xs text-white font-medium focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="text-xs font-bold text-slate-300 block mb-1">
                            NIK (Nomor Induk Kependudukan) <span className="text-red-400">*</span>
                          </label>
                          <input
                            type="text"
                            maxLength={16}
                            placeholder="16 Digit NIK"
                            value={formData.applicant_nik}
                            onChange={(e) => setFormData({ ...formData, applicant_nik: e.target.value })}
                            className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2.5 text-xs text-white font-medium focus:outline-none font-mono"
                          />
                        </div>

                        {selectedServiceId === 3 && (
                          <div>
                            <label className="text-xs font-bold text-slate-300 block mb-1">
                              NIP Pegawai ASN <span className="text-red-400">*</span>
                            </label>
                            <input
                              type="text"
                              placeholder="18 Digit NIP"
                              value={formData.applicant_nip}
                              onChange={(e) => setFormData({ ...formData, applicant_nip: e.target.value })}
                              className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2.5 text-xs text-white font-medium focus:outline-none font-mono"
                            />
                          </div>
                        )}

                        <div className={selectedServiceId === 3 ? '' : 'md:col-span-2'}>
                          <label className="text-xs font-bold text-slate-300 block mb-1">
                            Jabatan &amp; Instansi / OPD <span className="text-red-400">*</span>
                          </label>
                          <input
                            type="text"
                            placeholder="Contoh: Anggota DPRD / Kepala Dinas Kesehatan / Staf Bapperida"
                            value={formData.applicant_role_title}
                            onChange={(e) => setFormData({ ...formData, applicant_role_title: e.target.value })}
                            className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2.5 text-xs text-white font-medium focus:outline-none"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label className="text-xs font-bold text-slate-300 block mb-1">
                            Alamat Lengkap <span className="text-red-400">*</span>
                          </label>
                          <textarea
                            rows={2}
                            placeholder="Alamat domisili lengkap sesuai KTP..."
                            value={formData.applicant_address}
                            onChange={(e) => setFormData({ ...formData, applicant_address: e.target.value })}
                            className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl p-3 text-xs text-white font-medium focus:outline-none"
                          />
                        </div>

                        {/* Upload KTP */}
                        <div className="md:col-span-2 bg-[#071526] p-4 rounded-2xl border border-white/10 space-y-2">
                          <label className="text-xs font-bold text-white block">
                            Upload Scan / Foto e-KTP Pemohon <span className="text-red-400">*</span>
                          </label>

                          {formData.applicant_ktp_file ? (
                            <div className="p-3 bg-emerald-950/20 border border-emerald-500/50 rounded-xl flex items-center justify-between">
                              <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold">
                                <CheckCircle2 className="w-4 h-4" />
                                <span>{formData.applicant_ktp_file.file_name}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => setFormData({ ...formData, applicant_ktp_file: undefined })}
                                className="text-xs text-rose-400 hover:underline cursor-pointer font-bold"
                              >
                                Ganti KTP
                              </button>
                            </div>
                          ) : (
                            <label className={`w-full py-3.5 border-2 border-dashed border-white/20 hover:border-[#D4AF37] rounded-2xl bg-[#0A2540] flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                              isUploadingKtp ? 'opacity-50 pointer-events-none' : ''
                            }`}>
                              <CreditCard className="w-5 h-5 text-[#D4AF37]" />
                              <span className="text-xs font-bold text-white">
                                {isUploadingKtp ? 'Mengunggah KTP...' : 'Klik untuk Upload Berkas KTP (PDF / JPG / PNG)'}
                              </span>
                              <input
                                type="file"
                                accept=".pdf,.jpg,.jpeg,.png"
                                onChange={handleUploadKtp}
                                className="hidden"
                              />
                            </label>
                          )}
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="md:col-span-2">
                          <label className="text-xs font-bold text-slate-300 block mb-1">
                            Nama Lengkap Pejabat / Calon Anggota DPRD <span className="text-red-400">*</span>
                          </label>
                          <input
                            type="text"
                            placeholder="Nama lengkap beserta gelar"
                            value={formData.applicant_name}
                            onChange={(e) => setFormData({ ...formData, applicant_name: e.target.value })}
                            className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2.5 text-xs text-white font-medium focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="text-xs font-bold text-slate-300 block mb-1">
                            Jabatan Terkait <span className="text-red-400">*</span>
                          </label>
                          <input
                            type="text"
                            placeholder={
                              selectedServiceId === 4 
                                ? 'Contoh: Calon Anggota DPRD PAW' 
                                : 'Contoh: Ketua DPRD / Wakil Ketua I DPRD'
                            }
                            value={formData.applicant_role_title}
                            onChange={(e) => setFormData({ ...formData, applicant_role_title: e.target.value })}
                            className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2.5 text-xs text-white font-medium focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="text-xs font-bold text-slate-300 block mb-1">
                            Partai Politik <span className="text-red-400">*</span>
                          </label>
                          <input
                            type="text"
                            placeholder="Nama Partai Politik Pengusung"
                            value={formData.partai_politik}
                            onChange={(e) => setFormData({ ...formData, partai_politik: e.target.value })}
                            className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2.5 text-xs text-white font-medium focus:outline-none"
                          />
                        </div>
                      </>
                    )}

                    <div>
                      <label className="text-xs font-bold text-slate-300 block mb-1">
                        Nomor Telepon / WhatsApp Narahubung <span className="text-red-400">*</span>
                      </label>
                      <input
                        type="tel"
                        placeholder="0812XXXXXXXX"
                        value={formData.applicant_phone}
                        onChange={(e) => setFormData({ ...formData, applicant_phone: e.target.value })}
                        className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2.5 text-xs text-white font-medium focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-300 block mb-1">
                        Email Narahubung <span className="text-red-400">*</span>
                      </label>
                      <input
                        type="email"
                        placeholder="email@bontang.go.id"
                        value={formData.applicant_email}
                        onChange={(e) => setFormData({ ...formData, applicant_email: e.target.value })}
                        className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2.5 text-xs text-white font-medium focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-white/10">
                    <button
                      onClick={() => setWizardStep(1)}
                      className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl cursor-pointer"
                    >
                      &larr; Kembali
                    </button>
                    <button
                      onClick={() => {
                        if (!formData.applicant_name.trim()) {
                          alert('Mohon isi Nama Lengkap.');
                          return;
                        }
                        if (selectedServiceId <= 3 && (!formData.applicant_nik.trim() || !formData.applicant_address.trim())) {
                          alert('Mohon lengkapi NIK dan Alamat.');
                          return;
                        }
                        if (selectedServiceId > 3 && !formData.partai_politik.trim()) {
                          alert('Mohon lengkapi Partai Politik.');
                          return;
                        }
                        setWizardStep(3);
                      }}
                      className="px-6 py-3 bg-gradient-to-r from-[#D4AF37] to-amber-500 hover:from-amber-400 hover:to-amber-600 text-[#0A2540] font-black text-xs rounded-xl shadow-lg flex items-center gap-2 cursor-pointer"
                    >
                      <span>Lanjut ke Detail Waktu / Kegiatan</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 3 */}
              {wizardStep === 3 && (
                <div className="space-y-6 animate-fadeIn">
                  {selectedServiceId === 1 && (
                    <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-4">
                      <div className="flex items-center gap-2 border-b border-white/10 pb-2">
                        <PlaneTakeoff className="w-4 h-4 text-[#D4AF37]" />
                        <h4 className="text-xs font-black text-white uppercase">
                          Tujuan, Waktu &amp; Jenis Kegiatan Izin Keluar Negeri Alasan Penting
                        </h4>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="text-xs font-bold text-slate-300 block mb-1">
                            Negara Tujuan <span className="text-red-400">*</span>
                          </label>
                          <input
                            type="text"
                            placeholder="Contoh: Arab Saudi / Malaysia / Singapura"
                            value={formData.destination_country}
                            onChange={(e) => setFormData({ ...formData, destination_country: e.target.value })}
                            className="w-full bg-[#0A2540] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2.5 text-xs text-white font-medium focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="text-xs font-bold text-slate-300 block mb-1">
                            Kota Tujuan <span className="text-red-400">*</span>
                          </label>
                          <input
                            type="text"
                            placeholder="Contoh: Mekkah & Madinah / Kuala Lumpur"
                            value={formData.city_destination}
                            onChange={(e) => setFormData({ ...formData, city_destination: e.target.value })}
                            className="w-full bg-[#0A2540] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2.5 text-xs text-white font-medium focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="text-xs font-bold text-slate-300 block mb-1">
                            Tanggal Keberangkatan <span className="text-red-400">*</span>
                          </label>
                          <input
                            type="date"
                            value={formData.start_date}
                            onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                            className="w-full bg-[#0A2540] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2 text-xs text-white font-bold focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="text-xs font-bold text-slate-300 block mb-1">
                            Tanggal Kepulangan <span className="text-red-400">*</span>
                          </label>
                          <input
                            type="date"
                            value={formData.end_date}
                            onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                            className="w-full bg-[#0A2540] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2 text-xs text-white font-bold focus:outline-none"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label className="text-xs font-bold text-slate-300 block mb-1">
                            Jenis Kegiatan (Pilih Salah Satu) <span className="text-red-400">*</span>
                          </label>
                          <select
                            value={formData.activity_type}
                            onChange={(e) => setFormData({ ...formData, activity_type: e.target.value })}
                            className="w-full bg-[#0A2540] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2.5 text-xs text-white font-bold focus:outline-none cursor-pointer"
                          >
                            {JENIS_KEGIATAN_IZIN_PENTING.map((opt, idx) => (
                              <option key={idx} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  )}

                  {(selectedServiceId === 2 || selectedServiceId === 3) && (
                    <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-4">
                      <div className="flex items-center gap-2 border-b border-white/10 pb-2">
                        <Globe2 className="w-4 h-4 text-[#D4AF37]" />
                        <h4 className="text-xs font-black text-white uppercase">
                          Tujuan, Waktu &amp; 12 Pilihan Kegiatan PDLN ({selectedServiceId === 2 ? 'KDH/WKDH & DPRD' : 'ASN Pemda'})
                        </h4>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="text-xs font-bold text-slate-300 block mb-1">
                            Negara Tujuan <span className="text-red-400">*</span>
                          </label>
                          <input
                            type="text"
                            placeholder="Contoh: Jepang / Australia / Jerman"
                            value={formData.destination_country}
                            onChange={(e) => setFormData({ ...formData, destination_country: e.target.value })}
                            className="w-full bg-[#0A2540] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2.5 text-xs text-white font-medium focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="text-xs font-bold text-slate-300 block mb-1">
                            Kota Tujuan <span className="text-red-400">*</span>
                          </label>
                          <input
                            type="text"
                            placeholder="Contoh: Tokyo / Sydney / Berlin"
                            value={formData.city_destination}
                            onChange={(e) => setFormData({ ...formData, city_destination: e.target.value })}
                            className="w-full bg-[#0A2540] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2.5 text-xs text-white font-medium focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="text-xs font-bold text-slate-300 block mb-1">
                            Tanggal Keberangkatan <span className="text-red-400">*</span>
                          </label>
                          <input
                            type="date"
                            value={formData.start_date}
                            onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                            className="w-full bg-[#0A2540] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2 text-xs text-white font-bold focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="text-xs font-bold text-slate-300 block mb-1">
                            Tanggal Kepulangan <span className="text-red-400">*</span>
                          </label>
                          <input
                            type="date"
                            value={formData.end_date}
                            onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                            className="w-full bg-[#0A2540] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2 text-xs text-white font-bold focus:outline-none"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label className="text-xs font-bold text-slate-300 block mb-1">
                            Kegiatan PDLN (Pilih 1 dari 12 Opsi Resmi) <span className="text-red-400">*</span>
                          </label>
                          <select
                            value={formData.activity_type}
                            onChange={(e) => setFormData({ ...formData, activity_type: e.target.value })}
                            className="w-full bg-[#0A2540] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2.5 text-xs text-white font-bold focus:outline-none cursor-pointer"
                          >
                            {KEGIATAN_PDLN_OPTIONS.map((opt, idx) => (
                              <option key={idx} value={opt}>
                                {idx + 1}. {opt}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  )}

                  {selectedServiceId >= 4 && (
                    <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-4">
                      <div className="flex items-center gap-2 border-b border-white/10 pb-2">
                        <Award className="w-4 h-4 text-[#D4AF37]" />
                        <h4 className="text-xs font-black text-white uppercase">
                          Dasar &amp; Uraian Pengusulan Fasilitasi DPRD
                        </h4>
                      </div>

                      <div>
                        <label className="text-xs font-bold text-slate-300 block mb-1">
                          Uraian Ringkas Pengusulan Permohonan <span className="text-red-400">*</span>
                        </label>
                        <textarea
                          rows={4}
                          placeholder="Uraikan nomor surat pengantar dari pimpinan DPRD, dasar rapat paripurna, atau surat usulan DPP Partai Politik..."
                          value={formData.purpose_description}
                          onChange={(e) => setFormData({ ...formData, purpose_description: e.target.value })}
                          className="w-full bg-[#0A2540] border border-white/20 focus:border-[#D4AF37] rounded-xl p-3 text-xs text-white font-medium focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-4 border-t border-white/10">
                    <button
                      onClick={() => setWizardStep(2)}
                      className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl cursor-pointer"
                    >
                      &larr; Kembali
                    </button>
                    <button
                      onClick={() => {
                        if (selectedServiceId <= 3) {
                          if (!formData.destination_country.trim() || !formData.city_destination.trim()) {
                            alert('Mohon isi Negara dan Kota Tujuan.');
                            return;
                          }
                          if (!formData.start_date || !formData.end_date) {
                            alert('Mohon isi Tanggal Keberangkatan dan Tanggal Kepulangan.');
                            return;
                          }
                        }
                        setWizardStep(4);
                      }}
                      className="px-6 py-3 bg-gradient-to-r from-[#D4AF37] to-amber-500 hover:from-amber-400 hover:to-amber-600 text-[#0A2540] font-black text-xs rounded-xl shadow-lg flex items-center gap-2 cursor-pointer"
                    >
                      <span>Lanjut ke Upload Berkas</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 4 */}
              {wizardStep === 4 && (
                <div className="space-y-6 animate-fadeIn">
                  <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/20 border border-[#D4AF37]/40 flex items-center justify-center text-[#D4AF37] shrink-0">
                        <UploadCloud className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-xs font-black text-white uppercase tracking-wider">
                          Checklist Berkas Persyaratan ({currentServiceMeta.requiredDocs.length} Dokumen)
                        </h3>
                        <p className="text-[11px] text-slate-400">
                          Format PDF (maksimal 10MB per berkas).
                        </p>
                      </div>
                    </div>

                    <span className={`text-xs font-black px-3 py-1 rounded-xl border ${
                      requiredDocsComplete ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                    }`}>
                      {Object.keys(uploadedDocsMap).length} / {currentServiceMeta.requiredDocs.length} Dokumen Diunggah
                    </span>
                  </div>

                  <div className="space-y-3">
                    {currentServiceMeta.requiredDocs.map((reqDoc, idx) => {
                      const uploaded = uploadedDocsMap[reqDoc.id];
                      const isUploadingThis = uploadingDocId === reqDoc.id;

                      return (
                        <div
                          key={reqDoc.id}
                          className={`p-3.5 rounded-2xl border transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-3 ${
                            uploaded
                              ? 'bg-emerald-950/20 border-emerald-500/40'
                              : 'bg-[#071526] border-white/10'
                          }`}
                        >
                          <div className="space-y-1 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="w-6 h-6 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-xs font-bold text-slate-300 shrink-0">
                                {idx + 1}
                              </span>
                              <h4 className="text-xs font-bold text-white">
                                {reqDoc.name}
                              </h4>
                              {reqDoc.required ? (
                                <span className="px-2 py-0.5 bg-red-500/20 text-red-300 border border-red-500/40 rounded-md text-[10px] font-extrabold shrink-0">
                                  Wajib
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 bg-slate-700/60 text-slate-400 border border-slate-600/40 rounded-md text-[10px] font-medium shrink-0">
                                  Opsional
                                </span>
                              )}
                            </div>
                            {reqDoc.description && (
                              <p className="text-[11px] text-slate-400 pl-8">
                                {reqDoc.description}
                              </p>
                            )}

                            {uploaded && (
                              <div className="pl-8 pt-1 flex items-center gap-2 text-xs text-emerald-400 font-medium">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span className="truncate max-w-sm">{uploaded.file_name}</span>
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-2 pl-8 md:pl-0 shrink-0">
                            {uploaded ? (
                              <button
                                type="button"
                                onClick={() => handleRemoveDoc(reqDoc.id)}
                                className="px-3 py-1.5 bg-rose-500/20 hover:bg-rose-500/40 text-rose-300 border border-rose-500/40 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition-all"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Ganti</span>
                              </button>
                            ) : (
                              <label className={`px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold rounded-xl shadow-md flex items-center gap-1.5 cursor-pointer transition-all hover:scale-105 ${
                                isUploadingThis ? 'opacity-50 pointer-events-none' : ''
                              }`}>
                                <UploadCloud className="w-3.5 h-3.5" />
                                <span>{isUploadingThis ? 'Mengunggah...' : 'Upload Berkas'}</span>
                                <input
                                  type="file"
                                  accept={reqDoc.fileTypes.join(',')}
                                  onChange={(e) => handleFileUpload(reqDoc.id, reqDoc.name, e)}
                                  className="hidden"
                                />
                              </label>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-white/10">
                    <button
                      onClick={() => setWizardStep(3)}
                      className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl cursor-pointer"
                    >
                      &larr; Kembali
                    </button>
                    <button
                      onClick={() => {
                        if (!requiredDocsComplete) {
                          alert('Mohon unggah seluruh dokumen yang berlabel Wajib sebelum melanjutkan.');
                          return;
                        }
                        setWizardStep(5);
                      }}
                      className="px-6 py-3 bg-gradient-to-r from-[#D4AF37] to-amber-500 hover:from-amber-400 hover:to-amber-600 text-[#0A2540] font-black text-xs rounded-xl shadow-lg flex items-center gap-2 cursor-pointer"
                    >
                      <span>Lanjut ke Konfirmasi</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 5 */}
              {wizardStep === 5 && (
                <div className="space-y-6 animate-fadeIn">
                  <div className="bg-[#071526] p-6 rounded-2xl border border-white/10 space-y-4">
                    <div className="flex items-center justify-between border-b border-white/10 pb-3">
                      <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
                        <span>Ringkasan Pengajuan Permohonan Fasilitasi</span>
                      </h3>
                      <span className="px-3 py-1 bg-[#D4AF37]/20 border border-[#D4AF37]/40 text-[#D4AF37] text-xs font-black rounded-lg">
                        Layanan {selectedServiceId}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div>
                        <span className="text-slate-400 block font-medium">Jenis Layanan:</span>
                        <p className="text-white font-bold mt-0.5">{currentServiceMeta.title}</p>
                      </div>

                      <div>
                        <span className="text-slate-400 block font-medium">Nama Pemohon:</span>
                        <p className="text-[#D4AF37] font-bold mt-0.5">{formData.applicant_name}</p>
                      </div>

                      {formData.applicant_nik && (
                        <div>
                          <span className="text-slate-400 block font-medium">NIK Pemohon:</span>
                          <p className="text-white font-mono font-bold mt-0.5">{formData.applicant_nik}</p>
                        </div>
                      )}

                      {formData.partai_politik && (
                        <div>
                          <span className="text-slate-400 block font-medium">Partai Politik:</span>
                          <p className="text-purple-300 font-bold mt-0.5">{formData.partai_politik}</p>
                        </div>
                      )}

                      {/* CONDITIONAL RENDERING: Hanya untuk layanan perjalanan/izin ke luar negeri (Layanan 1, 2, 3) */}
                      {isForeignTravelService(selectedServiceId) && (
                        <div className="md:col-span-2 bg-[#0A2540] p-3 rounded-xl border border-white/5 flex flex-wrap gap-4">
                          <div>
                            <span className="text-slate-400 block font-medium">Negara &amp; Kota Tujuan:</span>
                            <strong className="text-[#D4AF37]">{formData.destination_country || '-'} {formData.city_destination ? `(${formData.city_destination})` : ''}</strong>
                          </div>
                          <div>
                            <span className="text-slate-400 block font-medium">Waktu (Rentang Tanggal):</span>
                            <strong className="text-white">{formData.start_date || '-'} s/d {formData.end_date || '-'}</strong>
                          </div>
                        </div>
                      )}

                      {/* Untuk Layanan Non-LN (seperti Pengesahan Pengangkatan Pimpinan DPRD dsb) */}
                      {!isForeignTravelService(selectedServiceId) && formData.purpose_description && (
                        <div className="md:col-span-2 bg-[#0A2540] p-3 rounded-xl border border-white/5">
                          <span className="text-slate-400 block font-medium">Uraian Ringkas Pengusulan:</span>
                          <p className="text-white mt-1 leading-relaxed font-medium">{formData.purpose_description}</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Agreement Checkbox */}
                  <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 flex items-start gap-3">
                    <input
                      type="checkbox"
                      id="agreement"
                      checked={agreementChecked}
                      onChange={(e) => setAgreementChecked(e.target.checked)}
                      className="w-4 h-4 mt-0.5 accent-[#D4AF37] cursor-pointer"
                    />
                    <label htmlFor="agreement" className="text-xs text-slate-300 cursor-pointer leading-relaxed">
                      Saya menyatakan bahwa seluruh data dan berkas persyaratan yang diunggah adalah <strong>benar, sah, dan dapat dipertanggungjawabkan</strong> sesuai ketentuan perundang-undangan.
                    </label>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-white/10">
                    <button
                      onClick={() => setWizardStep(4)}
                      className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl cursor-pointer"
                    >
                      &larr; Kembali
                    </button>
                    <button
                      disabled={isSubmitting || cooldownSeconds > 0 || !agreementChecked}
                      onClick={handleSubmitNewRequest}
                      className="px-8 py-3.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-400 hover:to-teal-400 text-white font-black text-xs rounded-2xl shadow-xl flex items-center gap-2 cursor-pointer transition-all hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                    >
                      {isSubmitting ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Menyimpan ke Supabase...</span>
                        </>
                      ) : cooldownSeconds > 0 ? (
                        <>
                          <Clock className="w-4 h-4" />
                          <span>Tunggu ({cooldownSeconds}s)...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Kirim Permohonan Fasilitasi Sekarang</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

            </div>
          )}

          {/* ------------------------------------------------------------------ */}
          {/* TAB 3: TRACKING & RIWAYAT PERMOHONAN (DENGAN LOGIKA UNDUH SURAT)    */}
          {/* ------------------------------------------------------------------ */}
          {activeTab === 'tracking' && (
            <div className="space-y-6 animate-fadeIn">
              
              {/* Header Title & Filter Bar */}
              <div className="bg-[#0A2540] p-5 rounded-3xl border border-white/10 space-y-4 shadow-xl">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                      <History className="w-4 h-4 text-[#D4AF37]" />
                      <span>Tracking &amp; Riwayat Permohonan Anda</span>
                    </h3>
                    <p className="text-xs text-slate-400">
                      Pantau status verifikasi dan unduh dokumen resmi terbit saat berstatus Selesai.
                    </p>
                  </div>

                  {isSuperAdmin && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => exportFasilitasiToExcel(filteredTrackingRequests)}
                        className="px-3 py-1.5 bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-300 border border-emerald-500/40 rounded-xl text-xs font-bold flex items-center gap-1.5"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        <span>Excel</span>
                      </button>
                      <button
                        onClick={() => exportFasilitasiToPDF(filteredTrackingRequests)}
                        className="px-3 py-1.5 bg-rose-600/30 hover:bg-rose-600/50 text-rose-300 border border-rose-500/40 rounded-xl text-xs font-bold flex items-center gap-1.5"
                      >
                        <File className="w-3.5 h-3.5" />
                        <span>PDF</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-6 flex gap-2">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                      <input
                        type="text"
                        placeholder="Cari tiket, pemohon, tujuan..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleExecuteSearch(searchQuery);
                          }
                        }}
                        className="w-full bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl pl-9 pr-3 py-2 text-xs text-white focus:outline-none"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => handleExecuteSearch(searchQuery)}
                      disabled={isQuickTracking || !searchQuery.trim()}
                      className="px-4 py-2 bg-gradient-to-r from-[#D4AF37] to-amber-500 hover:from-amber-400 hover:to-amber-600 text-[#0A2540] font-black text-xs rounded-xl shadow-md flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-all shrink-0"
                    >
                      {isQuickTracking ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Search className="w-3.5 h-3.5" />
                      )}
                      <span>Cari</span>
                    </button>
                  </div>

                  <select
                    value={selectedStatusFilter}
                    onChange={(e) => setSelectedStatusFilter(e.target.value)}
                    className="sm:col-span-3 bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl px-3 py-2 text-xs text-slate-200 font-bold focus:outline-none cursor-pointer"
                  >
                    <option value="ALL">Semua Status</option>
                    <option value="SUBMITTED">Menunggu Verifikasi</option>
                    <option value="VERIFIKASI">Sedang Diverifikasi</option>
                    <option value="DIPROSES">Diproses Fasilitasi</option>
                    <option value="REVISI">Perlu Revisi</option>
                    <option value="SELESAI">Selesai / Terbit</option>
                    <option value="DITOLAK">Ditolak</option>
                  </select>

                  <select
                    value={selectedServiceFilter}
                    onChange={(e) => setSelectedServiceFilter(e.target.value)}
                    className="sm:col-span-3 bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl px-3 py-2 text-xs text-slate-200 font-bold focus:outline-none cursor-pointer"
                  >
                    <option value="ALL">Semua 6 Layanan</option>
                    {Object.values(FASILITASI_SERVICES).map(srv => (
                      <option key={srv.id} value={String(srv.id)}>
                        Layanan {srv.id}: {srv.shortTitle}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Requests List */}
              {isLoading ? (
                <div className="bg-[#0A2540] p-12 rounded-3xl border border-white/10 text-center space-y-3">
                  <RefreshCw className="w-8 h-8 text-[#D4AF37] animate-spin mx-auto" />
                  <p className="text-xs text-slate-300 font-bold">Memuat data tiket permohonan...</p>
                </div>
              ) : filteredTrackingRequests.length === 0 ? (
                <div className="bg-[#0A2540] p-12 rounded-3xl border border-white/10 text-center space-y-4 shadow-xl">
                  <div className="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mx-auto text-slate-400">
                    <FileText className="w-8 h-8" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-white">Belum Ada Riwayat Permohonan</h3>
                    <p className="text-xs text-slate-400 max-w-md mx-auto">
                      {searchQuery || selectedStatusFilter !== 'ALL' || selectedServiceFilter !== 'ALL'
                        ? 'Tidak ada tiket yang sesuai dengan filter pencarian.'
                        : 'Anda belum memiliki permohonan aktif. Ajukan melalui tab "Ajukan Permohonan".'}
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('apply')}
                    className="px-5 py-2.5 bg-[#D4AF37] hover:bg-amber-400 text-[#0A2540] text-xs font-black rounded-xl shadow-lg inline-flex items-center gap-2 cursor-pointer transition-all hover:scale-105"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Buat Permohonan Sekarang</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {filteredTrackingRequests.map((req) => {
                    const badge = getStatusBadge(req.status);
                    const item = req;
                    const isLayananLuarNegeri = 
                      (item as any).layanan?.toLowerCase().includes('luar negeri') || 
                      (item as any).layanan?.toLowerCase().includes('pdln') ||
                      item.service_name?.toLowerCase().includes('luar negeri') || 
                      item.service_name?.toLowerCase().includes('pdln') ||
                      isForeignTravelService(item.service_id || item.service_name);
                    const lokasiTujuan = (item as any).lokasi_tujuan || item.destination_country;
                    const kegiatan = (item as any).kegiatan || item.activity_type;

                    return (
                      <div
                        key={req.id}
                        className="bg-[#0A2540] hover:bg-[#0c2f52] p-5 rounded-3xl border border-white/10 hover:border-[#D4AF37]/50 shadow-xl transition-all flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 group"
                      >
                        <div className="space-y-2 flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-[#D4AF37] bg-[#D4AF37]/10 px-2.5 py-1 rounded-lg border border-[#D4AF37]/30">
                              {req.ticket_number}
                            </span>

                            <span className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border ${badge.badgeClass}`}>
                              {badge.label}
                            </span>

                            <span className="text-[11px] text-slate-400 flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {req.created_at ? req.created_at.split('T')[0] : '-'}
                            </span>
                          </div>

                          <div>
                            <h3 className="text-sm sm:text-base font-extrabold text-white group-hover:text-amber-300 transition-colors">
                              {req.service_name}
                            </h3>
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300 mt-1">
                              <span className="flex items-center gap-1.5 font-medium">
                                <UserCheck className="w-3.5 h-3.5 text-slate-400" />
                                <strong className="text-white">{req.applicant_name}</strong>
                                {req.applicant_role_title ? ` (${req.applicant_role_title})` : ''}
                              </span>
                              {req.partai_politik && (
                                <span className="px-2 py-0.5 bg-purple-500/20 text-purple-300 rounded font-bold text-[10px]">
                                  {req.partai_politik}
                                </span>
                              )}
                              {isLayananLuarNegeri && lokasiTujuan && (
                                <span className="flex items-center gap-1 text-[#D4AF37]">
                                  <Globe2 className="w-3.5 h-3.5" />
                                  {lokasiTujuan} {item.city_destination ? `(${item.city_destination})` : ''}
                                </span>
                              )}
                            </div>
                          </div>

                          {isLayananLuarNegeri && kegiatan && (
                            <div className="text-xs text-slate-300 bg-[#071526]/60 p-2.5 rounded-xl border border-white/5 flex items-center gap-2">
                              <span className="text-slate-400 font-bold">Kegiatan:</span>
                              <span className="text-amber-300 font-medium">{kegiatan}</span>
                            </div>
                          )}

                          {/* Alert revisi berkas jika status REVISI */}
                          {req.status === 'REVISI' && (
                            <div className="bg-rose-950/30 border border-rose-500/40 p-3 rounded-xl flex items-start gap-2.5 text-xs text-rose-200">
                              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                              <div className="space-y-1">
                                <span className="font-extrabold text-rose-300 block">Perlu Perbaikan / Revisi Berkas:</span>
                                <p className="text-slate-200 text-[11px]">
                                  {req.verification_notes || 'Verifikator telah memeriksa permohonan ini dan memerlukan perbaikan pada dokumen tertentu. Silakan buka tiket untuk mengunggah berkas pengganti yang ditolak.'}
                                </p>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Actions: Detail & Perbaiki Berkas (Vertikal Atas-Bawah) */}
                        <div className="flex flex-col gap-2 w-full sm:w-60 shrink-0 justify-center">
                          {req.status === 'REVISI' && (
                            <button
                              onClick={() => {
                                setSelectedDetailRequest(req);
                                setReplacementFiles({});
                                setIsDetailModalOpen(true);
                              }}
                              className="w-full h-10 py-2.5 px-4 bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-extrabold text-xs rounded-xl shadow-lg flex items-center justify-center gap-1.5 cursor-pointer transition-all hover:scale-[1.02] text-center"
                            >
                              <UploadCloud className="w-3.5 h-3.5 shrink-0" />
                              <span>Perbaiki Berkas Sekarang</span>
                            </button>
                          )}
                          <button
                            onClick={() => {
                              setSelectedDetailRequest(req);
                              setReplacementFiles({});
                              setIsDetailModalOpen(true);
                            }}
                            className="w-full h-10 py-2.5 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs rounded-xl shadow-md flex items-center justify-center gap-1.5 cursor-pointer transition-all hover:scale-[1.02] text-center"
                          >
                            <Eye className="w-3.5 h-3.5 shrink-0" />
                            <span>Buka Detail Tiket &amp; Status</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

            </div>
          )}

          {/* ------------------------------------------------------------------ */}
          {/* TAB 4: PANEL VERIFIKATOR (KHUSUS SUPER ADMIN)                      */}
          {/* ------------------------------------------------------------------ */}
          {activeTab === 'admin' && isSuperAdmin && (
            <div className="space-y-6 animate-fadeIn">
              
              {/* Admin Filter Controls */}
              <div className="bg-[#0A2540] p-4 rounded-2xl border border-white/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 shadow-xl">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Cari pemohon, NIK, partai, tiket..."
                    value={adminSearchQuery}
                    onChange={(e) => setAdminSearchQuery(e.target.value)}
                    className="w-full bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl pl-9 pr-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>

                <select
                  value={adminStatusFilter}
                  onChange={(e) => setAdminStatusFilter(e.target.value)}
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
                  value={adminServiceFilter}
                  onChange={(e) => setAdminServiceFilter(e.target.value)}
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
                  value={adminInstFilter}
                  onChange={(e) => setAdminInstFilter(e.target.value)}
                  className="bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl px-3 py-2 text-xs text-slate-200 font-bold focus:outline-none cursor-pointer"
                >
                  <option value="ALL">Semua SKPD / Fraksi</option>
                  {adminInstitutionList.map((inst, idx) => (
                    <option key={idx} value={inst}>
                      {inst}
                    </option>
                  ))}
                </select>
              </div>

              {/* Admin Requests Table */}
              <div className="bg-[#0A2540] rounded-3xl border border-white/10 shadow-2xl overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between">
                  <h3 className="text-xs font-black text-[#D4AF37] uppercase tracking-wider flex items-center gap-2">
                    <FolderCheck className="w-4 h-4" />
                    <span>Seluruh Permohonan Masuk Lintas OPD ({filteredAdminRequests.length})</span>
                  </h3>
                  <span className="text-[11px] text-slate-400">Verifikator Bagian Pemerintahan</span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-white/10 bg-[#071526]/80 text-slate-400 font-bold">
                        <th className="p-3.5 text-center">No</th>
                        <th className="p-3.5">No. Tiket</th>
                        <th className="p-3.5">Layanan</th>
                        <th className="p-3.5">Pemohon &amp; Lembaga</th>
                        <th className="p-3.5">Kegiatan / Tujuan</th>
                        <th className="p-3.5 text-center">Berkas</th>
                        <th className="p-3.5 text-center">Status</th>
                        <th className="p-3.5 text-center">Aksi Verifikasi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {filteredAdminRequests.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="p-8 text-center text-slate-400">
                            Tidak ada permohonan yang sesuai dengan filter.
                          </td>
                        </tr>
                      ) : (
                        filteredAdminRequests.map((req, idx) => {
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
                                <span className="text-[10px] text-[#D4AF37]">{req.applicant_role_title || req.institution}</span>
                              </td>
                              <td className="p-3.5 max-w-xs">
                                {isForeignTravelService(req.service_id || req.service_name) && req.destination_country ? (
                                  <span className="text-[#D4AF37] font-bold block text-[11px]">
                                    {req.destination_country} ({req.city_destination || '-'})
                                  </span>
                                ) : (
                                  <p className="line-clamp-2 text-slate-300 text-[11px]">
                                    {req.purpose_description || '-'}
                                  </p>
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
                                  <button
                                    onClick={() => handleOpenVerifyModal(req)}
                                    className="px-2.5 py-1.5 bg-blue-600/30 hover:bg-blue-600/60 text-blue-300 border border-blue-500/40 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all"
                                  >
                                    <FileCheck2 className="w-3.5 h-3.5" />
                                    <span>Verifikasi</span>
                                  </button>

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

                                  <button
                                    onClick={() => handleDeleteRequest(req.id, req.ticket_number)}
                                    className="p-1.5 bg-rose-500/20 hover:bg-rose-500/40 text-rose-300 border border-rose-500/40 rounded-lg text-xs cursor-pointer transition-all"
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

            </div>
          )}

        </main>
      </div>

      {/* ====================================================================== */}
      {/* MODAL 1: SUKSES SUBMIT DENGAN NOMOR TIKET                               */}
      {/* ====================================================================== */}
      {successTicketModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#0A2540] border-2 border-[#D4AF37] rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-5 text-center animate-fadeIn">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center mx-auto text-emerald-400 shadow-lg">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-lg font-black text-white">Permohonan Berhasil Dikirim!</h3>
              <p className="text-xs text-slate-300">
                Permohonan fasilitasi Anda telah tercatat dan masuk ke antrean verifikasi Bagian Pemerintahan.
              </p>
            </div>

            <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 space-y-1">
              <span className="text-[11px] text-slate-400 block font-medium">Nomor Tiket Registrasi:</span>
              <span className="text-lg font-black text-[#D4AF37] font-mono block">
                {successTicketModal.ticket_number}
              </span>
              <span className="text-[10px] text-slate-400 block mt-1">
                Gunakan nomor tiket ini untuk melacak proses verifikasi dokumen Anda di menu Tracking.
              </span>
            </div>

            <button
              onClick={() => {
                setSuccessTicketModal(null);
                setActiveTab('tracking');
              }}
              className="w-full py-3 bg-gradient-to-r from-[#D4AF37] to-amber-500 hover:from-amber-400 hover:to-amber-600 text-[#0A2540] font-black text-xs rounded-xl shadow-lg cursor-pointer transition-all hover:scale-105"
            >
              Buka Menu Tracking &amp; Riwayat &rarr;
            </button>
          </div>
        </div>
      )}

      {/* ====================================================================== */}
      {/* MODAL 2: DETAIL TIKET & LOGIKA DOWNLOAD SURAT / SK FINAL               */}
      {/* (HANYA MUNCUL DI MENU TRACKING JIKA STATUS = 'SELESAI')               */}
      {/* ====================================================================== */}
      {isDetailModalOpen && selectedDetailRequest && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#0A2540] border-2 border-[#D4AF37] rounded-3xl p-6 sm:p-8 max-w-3xl w-full shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto animate-fadeIn">
            
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/20 border border-[#D4AF37]/40 flex items-center justify-center text-[#D4AF37]">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">Detail Permohonan Fasilitasi</h3>
                  <span className="font-mono text-xs text-[#D4AF37] font-bold">
                    {selectedDetailRequest.ticket_number}
                  </span>
                </div>
              </div>

              <button
                onClick={() => {
                  setIsDetailModalOpen(false);
                  setSelectedDetailRequest(null);
                }}
                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Status & Progress Tracker Visual */}
            <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-300">Status Alur Fasilitasi:</span>
                <span className={`px-3 py-1 rounded-xl text-xs font-extrabold border ${getStatusBadge(selectedDetailRequest.status).badgeClass}`}>
                  {getStatusBadge(selectedDetailRequest.status).label}
                </span>
              </div>

              {/* 4 Step Progress Bar */}
              <div className="grid grid-cols-4 gap-2 pt-2 text-center text-[10px]">
                <div className={`p-2 rounded-xl border ${
                  ['SUBMITTED', 'VERIFIKASI', 'DIPROSES', 'SELESAI'].includes(selectedDetailRequest.status)
                    ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300 font-bold'
                    : 'bg-white/5 border-white/10 text-slate-500'
                }`}>
                  1. Pengajuan
                </div>
                <div className={`p-2 rounded-xl border ${
                  ['VERIFIKASI', 'DIPROSES', 'SELESAI'].includes(selectedDetailRequest.status)
                    ? 'bg-amber-500/20 border-amber-500/50 text-amber-300 font-bold'
                    : 'bg-white/5 border-white/10 text-slate-500'
                }`}>
                  2. Verifikasi
                </div>
                <div className={`p-2 rounded-xl border ${
                  ['DIPROSES', 'SELESAI'].includes(selectedDetailRequest.status)
                    ? 'bg-purple-500/20 border-purple-500/50 text-purple-300 font-bold'
                    : 'bg-white/5 border-white/10 text-slate-500'
                }`}>
                  3. Proses Fasilitasi
                </div>
                <div className={`p-2 rounded-xl border ${
                  selectedDetailRequest.status === 'SELESAI'
                    ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300 font-bold'
                    : 'bg-white/5 border-white/10 text-slate-500'
                }`}>
                  4. Selesai / Terbit
                </div>
              </div>

              {selectedDetailRequest.verification_notes && (
                <div className="bg-amber-500/10 border border-amber-500/30 p-3.5 rounded-xl space-y-1">
                  <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5" />
                    Catatan Verifikator Bagian Pemerintahan:
                  </span>
                  <p className="text-xs text-slate-200 pl-5">
                    {selectedDetailRequest.verification_notes}
                  </p>
                </div>
              )}
            </div>

            {/* TIERED PUBLISHED DOCUMENTS DOWNLOAD SECTION */}
            {(() => {
              const pub = selectedDetailRequest.published_documents || selectedDetailRequest.final_document?.published_documents;
              const hasPubDocs = Boolean(pub && (pub.surat_walikota?.file_url || pub.surat_gubernur?.file_url || pub.surat_kemendagri?.file_url || pub.surat_kemensetneg?.file_url));
              const hasLegacyFinal = Boolean(selectedDetailRequest.final_document?.file_url);
              const isCompleted = selectedDetailRequest.status === 'SELESAI';

              if (hasPubDocs || hasLegacyFinal || isCompleted) {
                return (
                  <div className={`p-5 rounded-2xl space-y-4 shadow-xl border-2 ${
                    isCompleted 
                      ? 'bg-gradient-to-r from-emerald-950/60 via-[#0A2540] to-teal-950/60 border-emerald-400' 
                      : 'bg-gradient-to-r from-blue-950/60 via-[#0A2540] to-indigo-950/60 border-blue-400'
                  }`}>
                    <div className="flex items-center justify-between border-b border-white/10 pb-3">
                      <div className="flex items-center gap-2 font-extrabold text-xs uppercase tracking-wider text-white">
                        <CheckCircle2 className={`w-4 h-4 ${isCompleted ? 'text-emerald-300' : 'text-blue-300'}`} />
                        <span>
                          {isCompleted 
                            ? 'Dokumen Resmi Telah Diterbitkan Lengkap & Siap Diunduh' 
                            : 'Dokumen Berkas Resmi Yang Telah Diterbitkan (Dapat Diunduh)'}
                        </span>
                      </div>
                      <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                        isCompleted 
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' 
                          : 'bg-blue-500/20 text-blue-300 border-blue-500/40'
                      }`}>
                        {isCompleted ? 'Selesai / Terbit Lengkap' : 'Progres Bertingkat'}
                      </span>
                    </div>

                    {/* Tiered Docs Grid */}
                    {hasPubDocs ? (() => {
                      const docsList = [
                        { title: '1. Surat Rekomendasi Wali Kota Bontang', data: pub!.surat_walikota, badge: 'Wali Kota' },
                        { title: '2. Surat Rekomendasi Gubernur Kalimantan Timur', data: pub!.surat_gubernur, badge: 'Gubernur Kaltim' },
                        { title: '3. Surat Persetujuan Kemendagri RI', data: pub!.surat_kemendagri, badge: 'Kemendagri' },
                        { title: '4. Surat Persetujuan Kemensetneg RI', data: pub!.surat_kemensetneg, badge: 'Kemensetneg' },
                      ].filter(item => Boolean(item.data?.file_url));

                      return (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                          {docsList.map((item, idx) => (
                            <div key={idx} className="bg-[#071526] border border-white/15 p-3.5 rounded-xl flex flex-col justify-between space-y-2.5">
                              <div>
                                <div className="flex items-center justify-between">
                                  <span className="text-[10px] font-black text-[#D4AF37] uppercase">{item.badge}</span>
                                  {item.data?.date && <span className="text-[10px] text-slate-400">{item.data.date}</span>}
                                </div>
                                <h5 className="text-xs font-bold text-white mt-1 leading-snug">{item.title}</h5>
                                <p className="text-[11px] font-mono text-slate-300 mt-0.5">No: {item.data?.number || '-'}</p>
                              </div>

                              <button
                                type="button"
                                onClick={() => downloadFasilitasiDocument(item.data?.file_url, item.data?.file_name || `${item.badge}_${item.data?.number || 'Dokumen'}.pdf`)}
                                className="w-full py-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-[#0A2540] font-black text-xs rounded-lg shadow flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>Unduh Berkas PDF</span>
                              </button>
                            </div>
                          ))}
                        </div>
                      );
                    })() : hasLegacyFinal ? (
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                        <div>
                          <span className="text-slate-300 block">Nomor Surat / Keputusan Terbit:</span>
                          <strong className="text-white font-mono text-sm">{selectedDetailRequest.final_document!.document_number}</strong>
                          <span className="text-[11px] text-slate-400 block mt-0.5">
                            Tanggal Terbit: {selectedDetailRequest.final_document!.issuing_date} • {selectedDetailRequest.final_document!.issuing_agency}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => downloadFasilitasiDocument(selectedDetailRequest.final_document!.file_url, selectedDetailRequest.final_document!.file_name || 'Dokumen_Terbit.pdf')}
                          className="px-5 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-[#0A2540] font-black text-xs rounded-xl shadow-lg flex items-center gap-2 cursor-pointer transition-all hover:scale-105 shrink-0"
                        >
                          <Download className="w-4 h-4" />
                          <span>Unduh Dokumen Terbit</span>
                        </button>
                      </div>
                    ) : null}
                  </div>
                );
              }

              return (
                <div className="bg-white/5 border border-white/10 p-3.5 rounded-xl text-xs text-slate-400 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>
                    Belum ada surat/dokumen rekomendasi resmi yang diterbitkan. Berkas akan otomatis muncul di sini secara bertahap saat verifikator mengunggahnya.
                  </span>
                </div>
              );
            })()}

            {/* Data Detail Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs bg-[#071526] p-5 rounded-2xl border border-white/10">
              <div>
                <span className="text-slate-400 block font-medium">Layanan Fasilitasi:</span>
                <p className="text-white font-bold mt-0.5">{selectedDetailRequest.service_name}</p>
              </div>

              <div>
                <span className="text-slate-400 block font-medium">Nama Pemohon:</span>
                <p className="text-[#D4AF37] font-bold mt-0.5">{selectedDetailRequest.applicant_name}</p>
              </div>

              {selectedDetailRequest.applicant_nik && (
                <div>
                  <span className="text-slate-400 block font-medium">NIK:</span>
                  <p className="text-white font-mono font-bold mt-0.5">{selectedDetailRequest.applicant_nik}</p>
                </div>
              )}

              {selectedDetailRequest.applicant_nip && (
                <div>
                  <span className="text-slate-400 block font-medium">NIP:</span>
                  <p className="text-white font-mono font-bold mt-0.5">{selectedDetailRequest.applicant_nip}</p>
                </div>
              )}

              <div>
                <span className="text-slate-400 block font-medium">Instansi / OPD:</span>
                <p className="text-white font-medium mt-0.5">{selectedDetailRequest.institution || '-'}</p>
              </div>

              <div>
                <span className="text-slate-400 block font-medium">Jabatan:</span>
                <p className="text-white font-medium mt-0.5">{selectedDetailRequest.applicant_role_title || '-'}</p>
              </div>

              {isForeignTravelService(selectedDetailRequest.service_id || selectedDetailRequest.service_name) && selectedDetailRequest.destination_country && (
                <div>
                  <span className="text-slate-400 block font-medium">Negara / Kota Tujuan:</span>
                  <p className="text-white font-medium mt-0.5">
                    {selectedDetailRequest.destination_country} {selectedDetailRequest.city_destination ? `(${selectedDetailRequest.city_destination})` : ''}
                  </p>
                </div>
              )}

              {isForeignTravelService(selectedDetailRequest.service_id || selectedDetailRequest.service_name) && selectedDetailRequest.start_date && (
                <div>
                  <span className="text-slate-400 block font-medium">Waktu Kegiatan:</span>
                  <p className="text-white font-medium mt-0.5">
                    {selectedDetailRequest.start_date} s.d. {selectedDetailRequest.end_date || '-'}
                  </p>
                </div>
              )}
            </div>

            {/* Berkas Persyaratan Terlampir / Form Revisi Berkas Pemohon */}
            <div className={`space-y-4 p-5 rounded-2xl border transition-all ${
              selectedDetailRequest.status === 'REVISI'
                ? 'bg-rose-950/20 border-rose-500/40 shadow-xl'
                : 'bg-[#071526] border-white/10'
            }`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div>
                  <h4 className="text-xs font-black text-[#D4AF37] uppercase tracking-wider flex items-center gap-2">
                    {selectedDetailRequest.status === 'REVISI' ? (
                      <>
                        <AlertCircle className="w-4 h-4 text-rose-400" />
                        <span className="text-rose-300">Form Perbaikan &amp; Revisi Berkas Dokumen</span>
                      </>
                    ) : (
                      <span>Berkas Persyaratan yang Diunggah Pemohon</span>
                    )}
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {selectedDetailRequest.status === 'REVISI'
                      ? 'Berkas Diterima terkunci hijau secara otomatis. Silakan unggah berkas pengganti khusus untuk butir dokumen yang Ditolak.'
                      : 'Daftar berkas dokumen yang terlampir pada tiket permohonan fasilitasi ini.'}
                  </p>
                </div>

                {selectedDetailRequest.status === 'REVISI' && (
                  <div className="px-3 py-1 bg-rose-500/20 border border-rose-500/40 rounded-xl text-xs font-black text-rose-300 flex items-center gap-1.5 self-start sm:self-auto">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>Mode Revisi Selektif</span>
                  </div>
                )}
              </div>

              <div className="space-y-3">
                {selectedDetailRequest.documents.map((doc) => {
                  const docVerif = selectedDetailRequest.document_verifications?.[doc.doc_id] || 
                                   selectedDetailRequest.document_verifications?.[doc.id];
                  const docStatus = doc.status || docVerif?.status || (doc.is_verified ? 'approved' : 'pending');
                  const docReason = doc.rejection_reason || doc.notes || docVerif?.rejection_reason || docVerif?.notes || '';
                  const isApproved = docStatus === 'approved';
                  const isRejected = docStatus === 'rejected';
                  const isUnderRevision = selectedDetailRequest.status === 'REVISI';
                  const replacement = replacementFiles[doc.id];
                  const isUploading = !!isUploadingReplacement[doc.id];

                  return (
                    <div
                      key={doc.id}
                      className={`p-4 rounded-2xl border transition-all space-y-3 ${
                        isApproved
                          ? 'bg-emerald-950/25 border-emerald-500/40 shadow-sm'
                          : isRejected
                          ? 'bg-rose-950/30 border-rose-500/50 shadow-md'
                          : 'bg-[#0A2540] border-white/10'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-3 flex-1">
                          <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 border ${
                            isApproved
                              ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                              : isRejected
                              ? 'bg-rose-500/20 text-rose-400 border-rose-500/40'
                              : 'bg-white/5 text-[#D4AF37] border-white/10'
                          }`}>
                            <FileText className="w-4 h-4" />
                          </div>

                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-white text-xs">{doc.doc_name}</span>
                              {isApproved && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                                  <CheckCircle2 className="w-3 h-3" />
                                  ✓ Berkas Diterima / Terverifikasi
                                </span>
                              )}
                              {isRejected && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse">
                                  <XCircle className="w-3 h-3" />
                                  ✕ Perlu Revisi
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-slate-400 block font-mono">
                              File Terdaftar: {doc.file_name}
                            </span>
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex items-center gap-2 flex-wrap">
                          {/* Always allow viewing the existing document */}
                          <button
                            type="button"
                            onClick={() => downloadFasilitasiDocument(doc.file_url, doc.file_name || `${doc.doc_name}.pdf`)}
                            className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition-all"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Lihat / Pratinjau</span>
                          </button>

                          {/* If document is APPROVED during revision: Locked button */}
                          {isUnderRevision && isApproved && (
                            <button
                              type="button"
                              disabled
                              title="Berkas yang sudah dinyatakan Valid oleh verifikator dikunci dan tidak dapat diubah."
                              className="px-3 py-1.5 bg-emerald-900/30 text-emerald-300/80 border border-emerald-500/30 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-not-allowed opacity-80"
                            >
                              <Lock className="w-3.5 h-3.5" />
                              <span>Berkas Terkunci</span>
                            </button>
                          )}

                          {/* If document is REJECTED during revision: Unggah Berkas Baru / Ganti File button */}
                          {isUnderRevision && isRejected && (
                            <label className={`px-3.5 py-1.5 bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-md transition-all ${
                              isUploading ? 'opacity-50 pointer-events-none' : ''
                            }`}>
                              {isUploading ? (
                                <>
                                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                  <span>Mengunggah...</span>
                                </>
                              ) : (
                                <>
                                  <UploadCloud className="w-3.5 h-3.5" />
                                  <span>{replacement ? 'Ganti Berkas Pengganti' : 'Unggah Berkas Baru'}</span>
                                </>
                              )}
                              <input
                                type="file"
                                accept=".pdf,.jpg,.jpeg,.png"
                                onChange={(e) => handleUploadReplacement(doc.id, e)}
                                className="hidden"
                              />
                            </label>
                          )}
                        </div>
                      </div>

                      {/* Verifier Notes Box for Rejected Docs */}
                      {isRejected && (
                        <div className="p-3 bg-rose-950/40 border border-rose-500/40 rounded-xl space-y-1">
                          <span className="text-[11px] font-black text-rose-300 flex items-center gap-1.5">
                            <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
                            <span>Alasan Penolakan / Catatan Verifikator:</span>
                          </span>
                          <p className="text-xs text-rose-100 pl-5 font-medium">
                            {docReason || 'Mohon sesuaikan kembali berkas sesuai format dan ketentuan yang berlaku.'}
                          </p>
                        </div>
                      )}

                      {/* Ready-to-send Replacement File Indicator */}
                      {isRejected && replacement && (
                        <div className="p-2.5 bg-emerald-950/30 border border-emerald-500/40 rounded-xl flex items-center justify-between text-xs animate-fadeIn">
                          <div className="flex items-center gap-2 text-emerald-300 font-bold">
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                            <span>Berkas Pengganti Siap Dikirim: <strong>{replacement.fileName}</strong></span>
                          </div>
                          <span className="text-[10px] text-emerald-400 font-mono">
                            {replacement.fileSize ? `${(replacement.fileSize / 1024).toFixed(1)} KB` : 'Uploaded'}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Progress & Submission Panel for Revision Mode */}
              {selectedDetailRequest.status === 'REVISI' && (() => {
                const rejectedDocs = selectedDetailRequest.documents.filter(doc => {
                  const docVerif = selectedDetailRequest.document_verifications?.[doc.doc_id] || selectedDetailRequest.document_verifications?.[doc.id];
                  return doc.status === 'rejected' || docVerif?.status === 'rejected';
                });
                const totalRejected = rejectedDocs.length;
                const replacedCount = rejectedDocs.filter(d => !!replacementFiles[d.id]).length;
                const isAllReplaced = totalRejected > 0 && replacedCount === totalRejected;

                return (
                  <div className="pt-4 border-t border-rose-500/30 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#0A2540] p-3.5 rounded-xl border border-white/10">
                      <div className="space-y-0.5">
                        <span className="text-xs font-bold text-white">Status Kelengkapan Perbaikan:</span>
                        <p className="text-[11px] text-slate-300">
                          {isAllReplaced
                            ? 'Seluruh dokumen yang ditolak telah diganti dengan file baru.'
                            : `Masih ada ${totalRejected - replacedCount} dokumen yang perlu diunggah ulang sebelum dapat mengirim.`}
                        </p>
                      </div>
                      <div className={`px-3 py-1 rounded-xl text-xs font-black border flex items-center gap-1.5 self-start sm:self-auto ${
                        isAllReplaced
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                      }`}>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{replacedCount} dari {totalRejected} Berkas Pengganti Terunggah</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-2">
                      <button
                        type="button"
                        disabled={!isAllReplaced || isSubmittingRevision}
                        onClick={handleSubmitRevision}
                        className="px-6 py-3 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 hover:from-emerald-500 hover:to-teal-400 text-white font-black text-xs rounded-xl shadow-xl flex items-center gap-2 cursor-pointer transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:scale-105"
                      >
                        {isSubmittingRevision ? (
                          <>
                            <RefreshCw className="w-4 h-4 animate-spin" />
                            <span>Mengirimkan Berkas...</span>
                          </>
                        ) : (
                          <>
                            <Send className="w-4 h-4" />
                            <span>Kirim Kembali Berkas Revisi</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end pt-2 border-t border-white/10">
              <button
                onClick={() => {
                  setIsDetailModalOpen(false);
                  setSelectedDetailRequest(null);
                  setReplacementFiles({});
                }}
                className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================== */}
      {/* MODAL 3: VERIFIKASI BERKAS ADMIN                                       */}
      {/* ====================================================================== */}
      {adminModalMode === 'verify' && adminModalRequest && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#0A2540] border-2 border-[#D4AF37] rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto animate-fadeIn">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-500/40 flex items-center justify-center text-blue-400">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">Verifikasi Kelengkapan Berkas</h3>
                  <span className="font-mono text-xs text-[#D4AF37] font-bold">
                    {adminModalRequest.ticket_number} • {adminModalRequest.applicant_name}
                  </span>
                </div>
              </div>

              <button
                onClick={() => setAdminModalMode(null)}
                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Checklist Verifikasi Dokumen Persyaratan Per Butir */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-black text-[#D4AF37] uppercase tracking-wider">
                    1. Checklist Verifikasi Dokumen Persyaratan ({adminModalRequest.documents.length} File)
                  </h4>
                  <span className="text-[11px] text-slate-400">
                    Tentukan status keabsahan per berkas: Terima (Valid) atau Tolak (Perlu Revisi)
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleAdminMarkAllApproved}
                  className="px-3 py-1.5 bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-300 border border-emerald-500/40 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer self-start sm:self-auto transition-all"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Tandai Semua Diterima (Valid)</span>
                </button>
              </div>

              <div className="space-y-3">
                {adminModalRequest.documents.map((doc) => {
                  const verif = adminDocVerificationsState[doc.id] || { status: 'pending', notes: '' };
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
                      {/* Baris Atas: Informasi Dokumen & HANYA Tombol Pratinjau */}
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

                        {/* Sisi Kanan Paling Ujung: HANYA tombol Pratinjau */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            downloadFasilitasiDocument(doc.file_url, doc.file_name || `${doc.doc_name}.pdf`);
                          }}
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
                          onClick={() => handleAdminSetDocStatus(doc.id, 'rejected')}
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
                          onClick={() => handleAdminSetDocStatus(doc.id, 'approved')}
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
                            onChange={(e) => handleAdminDocNoteChange(doc.id, e.target.value)}
                            className="w-full bg-[#071526] border border-rose-500/40 focus:border-rose-400 rounded-xl p-2.5 text-xs text-white placeholder-slate-500 font-medium focus:outline-none resize-none"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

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
                    value={adminTempStatus}
                    onChange={(e) => setAdminTempStatus(e.target.value as FasilitasiStatus)}
                    className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2.5 text-xs text-white font-bold focus:outline-none"
                  >
                    <option value="VERIFIKASI">Sedang Verifikasi Berkas</option>
                    <option value="DIPROSES">Diproses Fasilitasi (Lengkap)</option>
                    <option value="REVISI">Perlu Revisi Berkas (Catatan Dikirim)</option>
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
                    value={adminTempNotes}
                    onChange={(e) => setAdminTempNotes(e.target.value)}
                    className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl p-3 text-xs text-white font-medium focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-white/10">
              <button
                onClick={() => setAdminModalMode(null)}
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
      {/* MODAL 4: PENERBITAN DOKUMEN RESMI BERTINGKAT SUPER ADMIN              */}
      {/* ====================================================================== */}
      {adminModalMode === 'issue' && adminModalRequest && (() => {
        const isPdln = isPdlnService(adminModalRequest.service_id) || isPdlnService(adminModalRequest.service_name);
        const isIzinPenting = isIzinPentingService(adminModalRequest.service_id) || isIzinPentingService(adminModalRequest.service_name);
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
                      {adminModalRequest.ticket_number} • {adminModalRequest.applicant_name} • {adminModalRequest.service_name}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => setAdminModalMode(null)}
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
                  onClick={() => setAdminModalMode(null)}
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
