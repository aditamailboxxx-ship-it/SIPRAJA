'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  Shield, 
  FilePlus, 
  Activity, 
  HelpCircle, 
  Upload, 
  CheckCircle2, 
  FileText,
  Sparkles,
  Building2,
  Phone,
  Mail,
  UserCheck,
  AlertCircle,
  Search,
  ChevronDown,
  ChevronUp,
  X,
  ChevronLeft,
  ChevronRight,
  BarChart3,
  PieChart,
  TrendingUp,
  Layers,
  Award,
  Briefcase,
  Home,
  LogOut,
  Clock,
  CheckCircle,
  ShieldCheck,
  AlertTriangle,
  Inbox,
  Download,
  FileCheck,
  Lock
} from 'lucide-react';
import { SimkerdaNavbar } from '@/components/simkerda/Navbar';
import { AppFooter } from '@/components/layout/AppFooter';
import { FAQSection } from '@/components/simkerda/FAQSection';
import { TrackingStepper } from '@/components/simkerda/TrackingStepper';
import { 
  saveSimkerdaProposal, 
  getSimkerdaProposals, 
  fetchProposalsFromSupabase, 
  fetchPublicSimkerdaStats,
  PublicSimkerdaStats,
  generateRegistrationNumber, 
  SimkerdaProposal, 
  URUSAN_PEMERINTAHAN_LIST, 
  fileToBase64 
} from '@/lib/simkerdaProposalStore';
import { saveProposalRawFiles, saveFileBlob } from '@/lib/simkerdaFileStore';
import { getSimkerdaSession, clearSimkerdaSession, SimkerdaUser } from '@/lib/simkerdaAuth';
import { supabase, createClient } from '@/lib/dbClient';

function fileToDataUri(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
    reader.readAsDataURL(file);
  });
}

async function uploadProposalFile(file: File, proposalId: string, docKey: string): Promise<string> {
  const supabase = createClient();
  const cleanName = `${proposalId.replace(/\//g, '_')}_${docKey}_${Date.now()}.pdf`;
  const filePath = `proposals/${cleanName}`;
  
  const { error } = await supabase.storage
    .from('simkerda-documents')
    .upload(filePath, file, { 
      contentType: 'application/pdf',
      upsert: true 
    });

  if (error) {
    console.error('Gagal upload ke Supabase Storage:', error);
    throw new Error('Gagal mengunggah berkas ' + file.name + ': ' + error.message);
  }

  // Bucket 'simkerda-documents' sudah tidak public — gunakan signed URL.
  const { data } = await supabase.storage
    .from('simkerda-documents')
    .createSignedUrl(filePath, 900); // 15 menit

  return data?.signedUrl || '';
}

const DEFAULT_PUBLIC_STATS = {
  total: 0,
  pendingAdmin: 0,
  revisiAdmin: 0,
  inTkksd: 0,
  signed: 0,
  statusDistribution: [
    { name: 'Menunggu Verifikasi Administrasi', count: 0, color: 'bg-amber-400 text-slate-900', stroke: '#F59E0B', percentage: 0 },
    { name: 'Dalam Pembahasan TKKSD & Harmonisasi', count: 0, color: 'bg-blue-400 text-slate-900', stroke: '#3B82F6', percentage: 0 },
    { name: 'Terbit Resmi / Naskah TTD Aktif', count: 0, color: 'bg-emerald-400 text-slate-900', stroke: '#10B981', percentage: 0 },
  ],
  topUrusan: [
    { name: 'Kesehatan & Pelayanan Medis', count: 0, percentage: 35 },
    { name: 'Pekerjaan Umum & Tata Ruang', count: 0, percentage: 25 },
    { name: 'Pendidikan & Beasiswa Daerah', count: 0, percentage: 20 },
    { name: 'Lingkungan Hidup & Kebersihan', count: 0, percentage: 12 },
    { name: 'Koperasi, UKM & Perdagangan', count: 0, percentage: 8 }
  ],
  categoryBreakdown: [
    { name: 'KSDD (Kerja Sama Antar Pemda)', count: 0, percentage: 0, badge: 'KSDD', style: 'border-blue-500/40 bg-blue-500/10 text-blue-300' },
    { name: 'KSDPK (Kerja Sama Pihak Ketiga)', count: 0, percentage: 0, badge: 'KSDPK', style: 'border-amber-500/40 bg-amber-500/10 text-amber-300' },
    { name: 'Sinergi Perencanaan & CSR', count: 0, percentage: 0, badge: 'SINERGI', style: 'border-purple-500/40 bg-purple-500/10 text-purple-300' },
  ],
  opdBreakdown: [] as Array<{ name: string; count: number; percentage: number }>,
  publishedKsbOptions: [] as Array<{ id: string; nomorNaskah?: string; judulKerjaSama?: string; applicantInstitution?: string; docType?: string; status?: string }>
};

export default function TamuSimkerdaPage() {
  const router = useRouter();

  React.useEffect(() => {
    document.title = 'SIMKERDA Portal Tamu | SIPRAJA by Setda Bontang';
  }, []);

  const [currentUser, setCurrentUser] = useState<SimkerdaUser | null>(null);
  const [activeTab, setActiveTab] = useState<'beranda' | 'ajukan' | 'tracking' | 'faq'>('beranda');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [generatedTicket, setGeneratedTicket] = useState<string | null>(null);
  const [activeTrackingTicket, setActiveTrackingTicket] = useState<string>('');
  const [allProposals, setAllProposals] = useState<SimkerdaProposal[]>([]);
  const [myProposals, setMyProposals] = useState<any[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    pendingAdmin: 0,
    revisiAdmin: 0,
    inTkksd: 0,
    signed: 0,
    categories: { ksdd: 0, ksdpk: 0, sinergi: 0 },
    topUrusan: [] as Array<{ name: string; count: number; percentage: number }>,
    opdBreakdown: [] as Array<{ name: string; count: number; percentage?: number }>,
    statusDistribution: [] as any[],
    publishedKsbOptions: [] as any[],
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const loadPublicAnalytics = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.rpc('get_public_simkerda_stats');
      if (!error && data) {
        const rawCats = Array.isArray(data.categoryBreakdown) ? data.categoryBreakdown : [];
        const getCount = (lbl: string) => {
          const m = rawCats.find((c: any) => (c.badge || c.label || c.name || '').toUpperCase().includes(lbl.toUpperCase()));
          return m ? Number(m.count) || 0 : 0;
        };

        setStats({
          total: Number(data.total) || 0,
          pendingAdmin: Number(data.pendingAdmin) || 0,
          revisiAdmin: Number(data.revisiAdmin) || 0,
          inTkksd: Number(data.inTkksd) || 0,
          signed: Number(data.signed) || 0,
          categories: data.categories || {
            ksdd: getCount('KSDD'),
            ksdpk: getCount('KSDPK'),
            sinergi: getCount('SINERGI'),
          },
          topUrusan: Array.isArray(data.topUrusan) ? data.topUrusan : [],
          opdBreakdown: Array.isArray(data.opdBreakdown) ? data.opdBreakdown : [],
          statusDistribution: Array.isArray(data.statusDistribution) ? data.statusDistribution : [],
          publishedKsbOptions: Array.isArray(data.publishedKsbOptions) ? data.publishedKsbOptions : [],
        });
        setIsLoading(false);
        return;
      }
      if (error) {
        console.warn('RPC get_public_simkerda_stats Error, fallback to API:', error);
      }
    } catch (err) {
      console.warn('Failed to load stats via RPC, fallback to API:', err);
    }

    try {
      const res = await fetch('/api/simkerda/public-stats', { cache: 'no-store' });
      const json = await res.json();
      if (json.success && json.stats) {
        setStats(json.stats);
      }
    } catch (e) {
      console.warn('Fallback API /api/simkerda/public-stats note:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    setCurrentUser(getSimkerdaSession());
    setAllProposals(getSimkerdaProposals());
    loadPublicAnalytics();

    fetchProposalsFromSupabase().then((data) => {
      if (data && isMounted) setAllProposals(data);
    });

    async function fetchMyProposals() {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        const localSession = getSimkerdaSession();
        const userId = user?.id || localSession?.id || (localSession as any)?.auth_user_id;
        const userEmail = user?.email || localSession?.email;

        if (userId || userEmail) {
          let query = supabase.from('simkerda_proposals').select('*');
          if (userId && userEmail) {
            query = query.or(`email.eq.${userEmail},email_pic.eq.${userEmail},user_id.eq.${userId},created_by.eq.${userId}`);
          } else if (userId) {
            query = query.or(`user_id.eq.${userId},created_by.eq.${userId}`);
          } else if (userEmail) {
            query = query.or(`email.eq.${userEmail},email_pic.eq.${userEmail}`);
          }
          const { data } = await query.order('created_at', { ascending: false });
          if (data && data.length > 0 && isMounted) {
            const mapped = (data || []).map((row: any) => ({
              ...row,
              fileVerifications: row.file_verifications || row.fileVerifications || {},
              file_verifications: row.file_verifications || row.fileVerifications || {},
              fileUrls: row.file_urls || row.fileUrls || {},
              file_urls: row.file_urls || row.fileUrls || {},
              files: row.files || {},
              nomorRegistrasi: row.nomor_registrasi || row.nomorRegistrasi || row.id,
              nomor_registrasi: row.nomor_registrasi || row.nomorRegistrasi || row.id,
              applicantInstitution: row.applicant_institution || row.applicantInstitution || '',
              contactPerson: row.contact_person || row.contactPerson || '',
              judulKerjaSama: row.judul_kerja_sama || row.judulKerjaSama || row.description || '',
              docFormat: row.doc_format || row.docFormat || row.doc_type || 'Kesepakatan Bersama (KSB)',
              adminNotes: row.admin_notes || row.adminNotes || '',
            }));
            setMyProposals(mapped);
          }
        }
      } catch (err) {
        console.warn('Error fetching myProposals from Supabase:', err);
      }
    }
    fetchMyProposals();

    const handleSync = () => {
      loadPublicAnalytics();
      setAllProposals(getSimkerdaProposals());
      fetchProposalsFromSupabase().then((data) => {
        if (data && isMounted) setAllProposals(data);
      });
      fetchMyProposals();
    };
    window.addEventListener('simkerda_db_updated', handleSync);
    window.addEventListener('storage', handleSync);
    window.addEventListener('focus', handleSync);

    return () => {
      isMounted = false;
      window.removeEventListener('simkerda_db_updated', handleSync);
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('focus', handleSync);
    };
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const ticketParam = params.get('ticket') || params.get('noTiket') || params.get('id');
      const revisiParam = params.get('revisi');

      if (revisiParam) {
        const current = getSimkerdaProposals();
        const found = current.find(p => p.id === revisiParam || p.nomor_registrasi === revisiParam || p.nomorRegistrasi === revisiParam);
        if (found) {
          handleStartRevisionForm(found);
        } else {
          setActiveTab('ajukan');
        }
      } else if (ticketParam) {
        const clean = ticketParam.trim().toUpperCase();
        setActiveTrackingTicket(clean);
        setActiveTab('tracking');
      } else {
        setActiveTrackingTicket('');
      }
    }
  }, []);

  const handleLogout = () => {
    clearSimkerdaSession();
    router.push('/');
  };

  const handleGoToPortalHub = () => {
    router.push('/portal');
  };

  // Form State
  const [form, setForm] = useState({
    institution: '',
    contactPerson: '',
    phone: '',
    email: '',
    judulKerjaSama: '',
    category: 'KSDPK' as 'KSDD' | 'SINERGI' | 'KSDPK',
    docFormat: 'Kesepakatan Bersama (KSB)',
    description: '',
  });

  // Parent KSB Selection State for PKS (Searchable Combobox)
  const [selectedKsbParentId, setSelectedKsbParentId] = useState<string>('');
  const [manualKsbFileName, setManualKsbFileName] = useState<string>('');
  const [manualKsbExpiryDate, setManualKsbExpiryDate] = useState<string>('');
  const [isKsbDropdownOpen, setIsKsbDropdownOpen] = useState(false);
  const [ksbSearchQuery, setKsbSearchQuery] = useState('');

  // Strict Filter: ONLY Active & Officially Signed / Published KSB documents (NOT in discussion/draft/pending)
  const ksbParentOptions = useMemo<SimkerdaProposal[]>(() => {
    if (stats?.publishedKsbOptions && Array.isArray(stats.publishedKsbOptions) && stats.publishedKsbOptions.length > 0) {
      return (stats.publishedKsbOptions || []).map((k: any) => ({
        id: k?.id || '',
        nomorNaskah: k?.nomorNaskah || (k as any)?.nomor_naskah || (k as any)?.nomor || k?.id || '',
        nomor_naskah: k?.nomorNaskah || (k as any)?.nomor_naskah || (k as any)?.nomor || k?.id || '',
        judulKerjaSama: k?.judulKerjaSama || (k as any)?.judul_kerja_sama || (k as any)?.judul || '',
        applicantInstitution: k?.applicantInstitution || (k as any)?.applicant_institution || (k as any)?.mitraName || '',
        docType: k?.docType || (k as any)?.doc_type || 'Kesepakatan Bersama (KSB)',
        status: k?.status || 'Disetujui / Terbit Resmi',
      } as SimkerdaProposal));
    }

    return (allProposals || []).filter((p) => {
      if (!p) return false;
      // 1. Must be KSB (Kesepakatan Bersama / MoU)
      const docTypeStr = [
        p.docType,
        (p as any).docFormat,
        (p as any).subCategory,
        (p as any).documentType
      ].filter(Boolean).join(' ').toLowerCase();

      const isKsb = docTypeStr.includes('kesepakatan bersama') || docTypeStr.includes('ksb') || docTypeStr.includes('mou');
      if (!isKsb) return false;

      // 2. Must NOT be under review / in discussion / waiting verification / draft / revision
      const statusUpper = (p.status || '').toUpperCase();
      const isUnderReview = 
        statusUpper.includes('PEMBAHASAN') ||
        statusUpper.includes('TKKSD') ||
        statusUpper.includes('MENUNGGU') ||
        statusUpper.includes('PENDING') ||
        statusUpper.includes('REVISI') ||
        statusUpper.includes('TOLAK') ||
        statusUpper.includes('DRAFT') ||
        statusUpper === 'SUBMITTED';

      if (isUnderReview) return false;

      // 3. Must be Officially Published / Terbit Resmi
      const isOfficiallyPublished = 
        statusUpper === 'DISETUJUI / TERBIT RESMI' || 
        statusUpper === 'DISETUJUI / SELESAI' ||
        Boolean(p.nomorNaskah || p.nomor_naskah || p.finalSignedPdf || p.finalSignedPdfUrl || p.final_signed_pdf || p.final_signed_pdf_url || (p as any).signedPdf);

      return isOfficiallyPublished;
    });
  }, [allProposals, stats]);

  const filteredKsbOptions = useMemo(() => {
    const list = Array.isArray(ksbParentOptions) ? ksbParentOptions : [];
    if (!ksbSearchQuery) return list;
    const query = ksbSearchQuery.toLowerCase();
    return list.filter((p) => {
      if (!p) return false;
      const title = (p.judulKerjaSama || (p as any).judul_kerja_sama || p.description || '').toLowerCase();
      const partner = (p.applicantInstitution || (p as any).applicant_institution || '').toLowerCase();
      const noNaskah = (p.nomorNaskah || (p as any).nomor_naskah || '').toLowerCase();
      return title.includes(query) || partner.includes(query) || noNaskah.includes(query);
    });
  }, [ksbParentOptions, ksbSearchQuery]);

  // Checklist Urusan State
  const [selectedUrusan, setSelectedUrusan] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Compute revision proposals for the logged-in guest user
  const userRevisionProposals = useMemo(() => {
    const combined = [...myProposals, ...allProposals];
    const seen = new Set<string>();
    const uniqueCombined: any[] = [];
    for (const item of combined) {
      if (item && item.id && !seen.has(item.id)) {
        seen.add(item.id);
        uniqueCombined.push(item);
      }
    }

    const uEmail = (currentUser?.email || '').toLowerCase().trim();
    const uId = currentUser?.id || (currentUser as any)?.auth_user_id;

    return uniqueCombined.filter((p) => {
      const pUserId = p.userId || p.user_id || p.created_by_user_id;
      const pEmail = (p.email || '').toLowerCase().trim();
      const isOwner = !uId && !uEmail ? true : (myProposals.some(mp => mp.id === p.id) || (uId && pUserId === uId) || (uEmail && pEmail === uEmail));
      if (!isOwner) return false;

      const st = (p.status || '').toUpperCase();
      return st.includes('REVISI') || st === 'PERLU REVISI ADMINISTRASI' || st === 'REVISI SUBSTANSI TKKSD' || st === 'DRAFT_REVISI';
    });
  }, [allProposals, myProposals, currentUser]);

  const userCompletedProposals = useMemo(() => {
    const combined = [...myProposals, ...allProposals];
    const seen = new Set<string>();
    const uniqueCombined: any[] = [];
    for (const item of combined) {
      if (item && item.id && !seen.has(item.id)) {
        seen.add(item.id);
        uniqueCombined.push(item);
      }
    }

    const uEmail = (currentUser?.email || '').toLowerCase().trim();
    const uId = currentUser?.id || (currentUser as any)?.auth_user_id;

    return uniqueCombined.filter((p) => {
      const pUserId = p.userId || p.user_id || p.created_by_user_id;
      const pEmail = (p.email || '').toLowerCase().trim();
      const isOwner = !uId && !uEmail ? true : (myProposals.some(mp => mp.id === p.id) || (uId && pUserId === uId) || (uEmail && pEmail === uEmail));
      if (!isOwner) return false;

      const st = (p.status || '').toUpperCase();
      const isCompleted = 
        st.includes('DISETUJUI') || 
        st.includes('SELESAI') || 
        st.includes('TERBIT RESMI') || 
        Boolean(p.finalSignedPdfUrl || p.final_signed_pdf_url || p.finalSignedPdf || p.final_signed_pdf || p.signedPdf);
      return isCompleted;
    });
  }, [allProposals, myProposals, currentUser]);

  const [urusanError, setUrusanError] = useState(false);

  const toggleUrusan = (urusan: string) => {
    setUrusanError(false);
    setSelectedUrusan((prev) =>
      prev.includes(urusan)
        ? prev.filter((u) => u !== urusan)
        : [...prev, urusan]
    );
  };

  const selectAllUrusan = () => {
    setUrusanError(false);
    setSelectedUrusan([...URUSAN_PEMERINTAHAN_LIST]);
  };

  const clearAllUrusan = () => {
    setSelectedUrusan([]);
  };

  // Uploaded File Names State
  const [files, setFiles] = useState<{
    suratPermohonan?: string;
    kakProposal?: string;
    draftNaskah?: string;
    profilInstansi?: string;
  }>({});

  // Raw File objects state
  const [rawFiles, setRawFiles] = useState<{
    suratPermohonan?: File;
    kakProposal?: File;
    draftNaskah?: File;
    profilInstansi?: File;
  }>({});

  // Real Base64 / Blob URLs state
  const [fileUrls, setFileUrls] = useState<{
    suratPermohonan?: string;
    kakProposal?: string;
    draftNaskah?: string;
    profilInstansi?: string;
  }>({});

  // Editing Proposal State for Guest Revisions
  const [editingProposalId, setEditingProposalId] = useState<string | null>(null);
  const [activeEditingProposal, setActiveEditingProposal] = useState<SimkerdaProposal | null>(null);
  const uploadSection = React.useRef<HTMLDivElement>(null);
  const [revisionRequest, setRevisionRequest] = useState(0);

  useEffect(() => {
    if (!revisionRequest || !uploadSection.current) return;
    const section = uploadSection.current;
    const target = section.querySelector<HTMLElement>('[data-revision-required]') ?? section;
    target.focus({ preventScroll: true });
    target.scrollIntoView({
      block: 'start',
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }, [revisionRequest]);

  const handleStartRevisionForm = (prop: SimkerdaProposal) => {
    setGeneratedTicket(null);
    setActiveTab('ajukan');
    setRevisionRequest(n => n + 1);
    if (editingProposalId === prop.id) return;

    setEditingProposalId(prop.id);
    setActiveEditingProposal(prop);
    setForm({
      institution: prop.applicantInstitution || (prop as any).mitraName || (prop as any).applicant_institution || '',
      contactPerson: prop.contactPerson || (prop as any).contact_person || '',
      phone: prop.phone || '',
      email: prop.email || '',
      judulKerjaSama: prop.judulKerjaSama || (prop as any).judul_kerja_sama || prop.description || '',
      category: (prop.category === 'KSDD' || prop.category === 'SINERGI' || prop.category === 'KSDPK') ? prop.category : 'KSDPK',
      docFormat: (prop.docFormat as any) || (prop.docType as any) || (prop as any).doc_format || 'Kesepakatan Bersama (KSB)',
      description: prop.description || '',
    });
    setSelectedKsbParentId(prop.ksbParentId || '');
    setManualKsbFileName(prop.manualKsbFile || '');
    setManualKsbExpiryDate(prop.manualKsbExpiryDate || '');
    setFiles({ ...prop.files });
    const urls: any = prop.fileUrls || prop.file_urls || {};
    setFileUrls({
      suratPermohonan: urls.suratPermohonan || urls.surat_permohonan,
      kakProposal: urls.kakProposal || urls.kak_proposal,
      draftNaskah: urls.draftNaskah || urls.draft_naskah,
      profilInstansi: urls.profilInstansi || urls.profil_instansi,
    });
    setSelectedUrusan(prop.urusanList?.length ? prop.urusanList : (prop as any).urusan_list || []);
    setRawFiles({});
  };

  const handleFileUpload = async (field: 'suratPermohonan' | 'kakProposal' | 'draftNaskah' | 'profilInstansi', file: File) => {
    setFiles((prev) => ({ ...prev, [field]: file.name }));
    setRawFiles((prev) => ({ ...prev, [field]: file }));

const objectUrl = URL.createObjectURL(file);
    setFileUrls((prev) => ({ ...prev, [field]: objectUrl }));

    await saveFileBlob(file.name, file);
  };
  const handleSubmitProposal = async (e: React.FormEvent) => {
    e.preventDefault();

    if (selectedUrusan.length === 0) {
      setUrusanError(true);
      alert('Peringatan: Silakan centang minimal 1 (satu) Fokus Urusan Pemerintahan Daerah.');
      return;
    }

    const isRevising = Boolean(editingProposalId);
    const verifs = ((activeEditingProposal?.fileVerifications || (activeEditingProposal as any)?.file_verifications || {}) as Record<string, { status?: string; note?: string }>);

    if (isRevising) {
      // Pada mode revisi: Cek dokumen mana yang ditandai 'Perlu Revisi' oleh Admin
      const docLabels: Record<string, string> = {
        suratPermohonan: '1. Surat Permohonan Resmi (.pdf)',
        kakProposal: '2. KAK / Proposal Teknis (.pdf)',
        draftNaskah: '3. Draft Naskah KSB/PKS (.pdf/.docx)',
        profilInstansi: '4. Legalitas / Profil Instansi (.pdf)',
      };

      const requiredRevisionKeys = ['suratPermohonan', 'kakProposal', 'draftNaskah', 'profilInstansi'].filter(
        (key) => verifs[key]?.status === 'Perlu Revisi'
      );

      // Jika ada dokumen berstatus 'Perlu Revisi', pemohon WAJIB mengunggah berkas pengganti
      const unfulfilledRevisions = requiredRevisionKeys.filter((key) => !(rawFiles as Record<string, any>)[key]);
      if (unfulfilledRevisions.length > 0) {
        const missingList = unfulfilledRevisions.map((k) => `• ${docLabels[k] || k}`).join('\n');
        alert(`Peringatan: Terdapat dokumen yang berstatus "Perlu Revisi" dan belum diunggah berkas perbaikannya:\n\n${missingList}\n\nSilakan unggah dokumen perbaikan pada kartu yang bertanda merah.`);
        return;
      }
    } else {
      // Pada pengajuan baru: Surat Permohonan & KAK wajib ada
      if (!files.suratPermohonan || !files.kakProposal) {
        alert('Mohon lengkapi 2 dokumen WAJIB: Surat Permohonan Resmi (PDF) & KAK/Proposal (PDF).');
        return;
      }
    }

    if (form.docFormat.includes('PKS') || form.docFormat.includes('Perjanjian')) {
      if (!selectedKsbParentId) {
        alert('Mohon pilih Acuan Kesepakatan Bersama (KSB) Parent / Induk untuk pengajuan PKS.');
        return;
      }
      if (selectedKsbParentId === 'manual' && (!manualKsbFileName || !manualKsbExpiryDate)) {
        alert('Mohon unggah berkas KSB Fisik dan isi tanggal berakhir masa berlakunya.');
        return;
      }
    }

    setIsSubmitting(true);

    try {
      const currentList = getSimkerdaProposals();
      const existingProposal = isRevising ? (currentList.find(p => p.id === editingProposalId || p.nomor_registrasi === editingProposalId || p.nomorRegistrasi === editingProposalId) || activeEditingProposal) : null;
      
      const newTicketCode = existingProposal?.ticketCode || existingProposal?.nomor_registrasi || existingProposal?.nomorRegistrasi || generateRegistrationNumber(form.category, currentList.length);
      const targetId = editingProposalId || existingProposal?.id || newTicketCode;
      const targetRegNumber = newTicketCode;

      const filePathsMap: Record<string, string> = {};
      const fileUrlsMap: Record<string, string> = {};
      const filesMap: Record<string, string> = {};
      const supabase = createClient();
      // Ambil sesi user yang sedang aktif
      const { data: { user } } = await supabase.auth.getUser();
      const session = getSimkerdaSession();

      if (!user && !session) {
        setIsSubmitting(false);
        alert('Silakan login terlebih dahulu sebelum mengajukan permohonan.');
        return;
      }

      const activeUserId = user?.id || (session?.auth_user_id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(session.auth_user_id) ? session.auth_user_id : undefined) || (session?.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(session.id) ? session.id : undefined);
      const activeUserEmail = user?.email || session?.email || form.email || '';
      const currentUserId = activeUserId || 'guest';

      // 1. Upload PDF files directly to Supabase Storage bucket
      for (const [key, val] of Object.entries(rawFiles)) {
        if (val instanceof File) {
          const cleanProposalId = newTicketCode.replace(/\//g, '_');
          const cleanPath = `proposals/${currentUserId}/${cleanProposalId}_${key}_${Date.now()}.pdf`;

          filePathsMap[key] = cleanPath;
          filePathsMap[key.replace(/([A-Z])/g, '_$1').toLowerCase()] = cleanPath;
          filesMap[key] = val.name;
          filesMap[key.replace(/([A-Z])/g, '_$1').toLowerCase()] = val.name;

          try {
            const { error: upErr } = await supabase.storage
              .from('simkerda-documents')
              .upload(cleanPath, val, { contentType: 'application/pdf', upsert: true });

            if (!upErr) {
              const { data: urlData } = await supabase.storage
                .from('simkerda-documents')
                .createSignedUrl(cleanPath, 900); // 15 menit
              const targetUrl = urlData?.signedUrl || cleanPath;
              fileUrlsMap[key] = targetUrl;
              fileUrlsMap[key.replace(/([A-Z])/g, '_$1').toLowerCase()] = targetUrl;
            } else {
              throw new Error(upErr.message);
            }
          } catch {
            throw new Error('Unggah gagal. Periksa format PDF, ukuran berkas dan koneksi sebelum mengirim kembali.');
          }
        }
      }

      await saveProposalRawFiles(newTicketCode, rawFiles);

      let parentTitle: string | undefined = undefined;
      if (selectedKsbParentId === 'manual') {
        parentTitle = `KSB Fisik (Manual): ${manualKsbFileName}`;
      } else if (selectedKsbParentId) {
        const parent = (ksbParentOptions || []).find((p: any) => p.id === selectedKsbParentId);
        if (parent) parentTitle = parent.judulKerjaSama || parent.description;
      }

      // Gabungkan berkas lama (termasuk yang sudah 'Sesuai') dengan berkas baru yang diunggah
      const mergedFiles = {
        ...(existingProposal?.files || activeEditingProposal?.files || {}),
        ...files,
        ...filesMap,
      };

      const mergedFilePaths = {
        ...(existingProposal?.filePaths || existingProposal?.file_paths || activeEditingProposal?.filePaths || {}),
        ...filePathsMap,
      };

      const mergedFileUrls = {
        ...(existingProposal?.fileUrls || existingProposal?.file_urls || activeEditingProposal?.fileUrls || activeEditingProposal?.file_urls || {}),
        ...fileUrls,
        ...fileUrlsMap,
      };

      // Perbarui file_verifications: berkas yang direvisi statusnya diperbarui
      const updatedVerifications: Record<string, any> = {
        ...(existingProposal?.fileVerifications || (existingProposal as any)?.file_verifications || activeEditingProposal?.fileVerifications || (activeEditingProposal as any)?.file_verifications || {}),
      };

      if (isRevising) {
        for (const [k, f] of Object.entries(rawFiles)) {
          if (f instanceof File) {
            updatedVerifications[k] = {
              status: 'Sesuai',
              note: `Berkas perbaikan telah diunggah ulang oleh pemohon pada ${new Date().toLocaleDateString('id-ID')}.`,
            };
          }
        }
      }

      const targetProposal: SimkerdaProposal = {
        ...(existingProposal || activeEditingProposal || {}),
        id: targetId,
        nomor_registrasi: targetRegNumber,
        nomorRegistrasi: targetRegNumber,
        ticketCode: targetRegNumber,
        created_by: activeUserId || existingProposal?.created_by || activeEditingProposal?.created_by,
        userId: activeUserId || existingProposal?.userId || activeEditingProposal?.userId,
        user_id: activeUserId || existingProposal?.user_id || activeEditingProposal?.user_id,
        created_by_user_id: activeUserId || existingProposal?.created_by_user_id || activeEditingProposal?.created_by_user_id,
        applicantInstitution: form.institution,
        contactPerson: form.contactPerson,
        phone: form.phone,
        email: form.email || activeUserEmail,
        email_pic: user?.email || form.email || activeUserEmail,
        judulKerjaSama: form.judulKerjaSama,
        category: form.category,
        docType: form.docFormat,
        docFormat: form.docFormat,
        subCategory: form.docFormat,
        documentType: form.docFormat,
        description: form.description,
        ksbParentId: selectedKsbParentId || undefined,
        ksbParentTitle: parentTitle,
        manualKsbFile: manualKsbFileName || undefined,
        manualKsbExpiryDate: manualKsbExpiryDate || undefined,
        submittedDate: existingProposal?.submittedDate || activeEditingProposal?.submittedDate || new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }),
        status: 'Menunggu Verifikasi Administrasi (Admin)',
        adminNotes: isRevising 
          ? `[Revisi Terkirim]: Berkas perbaikan telah diunggah ulang oleh pemohon pada ${new Date().toLocaleDateString('id-ID')}` 
          : undefined,
        opd: 'Bagian Pemerintahan Sekretariat Daerah Kota Bontang',
        opdPengampu: 'Bagian Pemerintahan Sekretariat Daerah Kota Bontang',
        files: {
          suratPermohonan: mergedFiles.suratPermohonan || '',
          kakProposal: mergedFiles.kakProposal || '',
          draftNaskah: mergedFiles.draftNaskah || undefined,
          profilInstansi: mergedFiles.profilInstansi || undefined,
          ...mergedFiles,
        },
        filePaths: mergedFilePaths,
        file_paths: mergedFilePaths,
        fileUrls: mergedFileUrls,
        file_urls: mergedFileUrls,
        fileVerifications: updatedVerifications,
        file_verifications: updatedVerifications,
        urusanList: selectedUrusan,
        urusan_list: selectedUrusan,
      };

      const saveRes = await saveSimkerdaProposal(targetProposal, isRevising);
      if (!saveRes.success && saveRes.error) {
        console.error('Gagal mengirim proposal:', saveRes.error);
        alert(`❌ Gagal mengirim usulan kerja sama: ${saveRes.error}`);
        setIsSubmitting(false);
        return;
      }

      const cleanTicket = targetRegNumber.trim();
      setGeneratedTicket(cleanTicket);
      setActiveTrackingTicket(cleanTicket);
      if (typeof window !== 'undefined') {
        localStorage.setItem('activeTrackingTicket', cleanTicket);
        window.dispatchEvent(new Event('storage'));
        window.dispatchEvent(new Event('simkerda_db_updated'));
      }

      // Reset form
      setForm({
        institution: '',
        contactPerson: '',
        phone: '',
        email: '',
        judulKerjaSama: '',
        category: 'KSDPK',
        docFormat: 'Kesepakatan Bersama (KSB)',
        description: '',
      });
      setFiles({});
      setRawFiles({});
      setFileUrls({});
      setSelectedUrusan([]);
      setSelectedKsbParentId('');
      setManualKsbFileName('');
      setManualKsbExpiryDate('');

      if (isRevising) {
        setEditingProposalId(null);
        setActiveEditingProposal(null);
        alert('✅ Berkas perbaikan berhasil dikirim kembali ke Admin Setda! Status permohonan telah diperbarui menjadi "Menunggu Verifikasi Administrasi (Admin)".');
      } else {
        alert(`✅ Usulan kerja sama berhasil diajukan dan diteruskan ke Admin untuk verifikasi administrasi! Nomor Registrasi: ${targetRegNumber}`);
      }
      setActiveTab('tracking');
    } catch (err: any) {
      console.error('Error submitting proposal:', err);
      alert(`Terjadi kesalahan: ${err.message || 'Gagal mengirim formulir'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Hitung metrik yang aman
  const total = Number(stats.total) || 0;
  const pendingAdmin = Number(stats.pendingAdmin) || 0;
  const inTkksd = Number(stats.inTkksd) || 0;
  const signed = Number(stats.signed) || 0;

  // Ekstrak Kategori
  const ksddCount = Number(stats.categories?.ksdd) || 0;
  const ksdpkCount = Number(stats.categories?.ksdpk) || 0;
  const sinergiCount = Number(stats.categories?.sinergi) || 0;

  // Ekstrak Urusan & OPD
  const topUrusanList = Array.isArray(stats.topUrusan) && stats.topUrusan.length > 0
    ? stats.topUrusan
    : [
        { name: 'Kesehatan & Pelayanan Medis', count: 0, percentage: 35 },
        { name: 'Pekerjaan Umum & Tata Ruang', count: 0, percentage: 25 },
        { name: 'Pendidikan & Beasiswa Daerah', count: 0, percentage: 20 },
        { name: 'Lingkungan Hidup & Kebersihan', count: 0, percentage: 12 },
        { name: 'Koperasi, UKM & Perdagangan', count: 0, percentage: 8 }
      ];
  const opdList = Array.isArray(stats.opdBreakdown) ? stats.opdBreakdown : [];

  const statusDistribution = Array.isArray(stats.statusDistribution) && stats.statusDistribution.length >= 3
    ? stats.statusDistribution
    : [
        { name: 'Menunggu Verifikasi Administrasi', count: pendingAdmin, color: 'bg-amber-400 text-slate-900', stroke: '#F59E0B', percentage: total > 0 ? Math.round((pendingAdmin / total) * 100) : 0 },
        { name: 'Dalam Pembahasan TKKSD & Harmonisasi', count: inTkksd, color: 'bg-blue-400 text-slate-900', stroke: '#3B82F6', percentage: total > 0 ? Math.round((inTkksd / total) * 100) : 0 },
        { name: 'Terbit Resmi / Naskah TTD Aktif', count: signed, color: 'bg-emerald-400 text-slate-900', stroke: '#10B981', percentage: total > 0 ? Math.round((signed / total) * 100) : 0 },
      ];

  const guestName = currentUser?.name || 'Tamu / Pemohon';
  const guestInitials = guestName.split(' ').filter(Boolean).slice(0, 2).map(n => n[0]).join('').toUpperCase() || 'TD';
  const guestInst = currentUser?.institution || 'Mitra Pemkot Bontang';

  return (
    <div className="min-h-screen bg-[#071526] text-white flex flex-col font-sans selection:bg-[#D4AF37] selection:text-[#0A2540] relative overflow-x-clip bg-pattern-grid">
      
      {/* Background Ambient Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[650px] bg-[#D4AF37]/10 rounded-full blur-[160px] pointer-events-none" />

      {/* Top Main Navbar */}
      <SimkerdaNavbar title="SIMKERDA • Portal Tamu & Publik" subtitle="Pemerintah Kota Bontang" />

      {/* Main Flex Layout: Sidebar Panel + Dynamic Content */}
      <div className="flex flex-1 relative z-10 overflow-hidden min-h-[calc(100vh-64px)]">
        
        {/* ====================================================================== */}
        {/* 1. LAYOUT SIDEBAR NAVIGASI KIRI (~250PX / COLLAPSIBLE)                  */}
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

          <div className="flex-1 overflow-y-auto custom-scrollbar px-3 pt-3 pb-4 space-y-4">

            {/* Sidebar Navigation Group Items */}
            <nav className="space-y-4">
              
              {/* Group 1: BERANDA & ANALYTICS */}
              <div className="space-y-1.5">
                {!isSidebarCollapsed && (
                  <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase px-3 mb-1 block">
                    BERANDA &amp; ANALYTICS
                  </span>
                )}
                <button
                  onClick={() => setActiveTab('beranda')}
                  className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                    activeTab === 'beranda'
                      ? 'bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] text-[#0A2540] shadow-lg shadow-[#D4AF37]/20 scale-[1.02]'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                  title="Beranda & Keterbukaan Informasi"
                >
                  <BarChart3 className="w-4 h-4 shrink-0" />
                  {!isSidebarCollapsed && <span>Beranda &amp; Keterbukaan Informasi</span>}
                </button>
              </div>

              {/* Group 2: LAYANAN KERJA SAMA */}
              <div className="space-y-2">
                {!isSidebarCollapsed && (
                  <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase px-3 mt-4 mb-2 block">
                    LAYANAN KERJA SAMA
                  </span>
                )}
                <button
                  onClick={() => setActiveTab('ajukan')}
                  className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                    activeTab === 'ajukan'
                      ? 'bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] text-[#0A2540] shadow-lg shadow-[#D4AF37]/20 scale-[1.02]'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                  title="Ajukan Kerja Sama Baru"
                >
                  <FilePlus className="w-4 h-4 shrink-0" />
                  {!isSidebarCollapsed && <span>Ajukan Kerja Sama Baru</span>}
                </button>

                <button
                  onClick={() => setActiveTab('tracking')}
                  className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                    activeTab === 'tracking'
                      ? 'bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] text-[#0A2540] shadow-lg shadow-[#D4AF37]/20 scale-[1.02]'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                  title="Live Tracking Pengajuan"
                >
                  <Activity className="w-4 h-4 shrink-0" />
                  {!isSidebarCollapsed && <span>Live Tracking Pengajuan</span>}
                </button>
              </div>

              {/* Group 3: BANTUAN & PANDUAN */}
              <div className="space-y-2">
                {!isSidebarCollapsed && (
                  <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase px-3 mt-4 mb-2 block">
                    BANTUAN &amp; PANDUAN
                  </span>
                )}
                <button
                  onClick={() => setActiveTab('faq')}
                  className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                    activeTab === 'faq'
                      ? 'bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] text-[#0A2540] shadow-lg shadow-[#D4AF37]/20 scale-[1.02]'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                  title="FAQ & Pusat Bantuan"
                >
                  <HelpCircle className="w-4 h-4 shrink-0" />
                  {!isSidebarCollapsed && <span>FAQ &amp; Pusat Bantuan</span>}
                </button>
              </div>

            </nav>
          </div>

          {/* Footer Sidebar Action Buttons */}
          <div className="p-4 border-t border-white/10 bg-[#071526]/80 space-y-2">
            {!isSidebarCollapsed ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleGoToPortalHub}
                  className="flex-1 py-2 px-3 bg-[#071526] hover:bg-[#D4AF37] text-slate-300 hover:text-[#0A2540] border border-[#D4AF37]/40 rounded-xl text-[11px] font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow"
                >
                  <Home className="w-3.5 h-3.5" />
                  <span>Portal Hub</span>
                </button>
                <button
                  onClick={handleLogout}
                  className="py-2 px-3 bg-red-500/20 hover:bg-red-500 text-red-300 hover:text-white border border-red-500/40 rounded-xl text-[11px] font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2 items-center">
                <button
                  onClick={handleGoToPortalHub}
                  className="p-2 rounded-xl bg-[#071526] border border-[#D4AF37]/40 text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#0A2540] transition-all cursor-pointer"
                  title="Portal Hub"
                >
                  <Home className="w-4 h-4" />
                </button>
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-xl bg-red-500/20 border border-red-500/40 text-red-300 hover:bg-red-500 hover:text-white transition-all cursor-pointer"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </aside>

        {/* ====================================================================== */}
        {/* 2. AREA KONTEN UTAMA KANAN (MAIN CONTENT DYNAMIC AREA)                 */}
        {/* ====================================================================== */}
        <main className="flex-1 overflow-y-auto custom-scrollbar p-6 sm:p-8 space-y-8 max-w-7xl mx-auto w-full">
          
          {/* ── BANNER PERINGATAN REVISI PROPOSAL TAMU ── */}
          {Array.isArray(userRevisionProposals) && userRevisionProposals.length > 0 && (
            <div className="space-y-4">
              {(userRevisionProposals || []).map((prop) => (
                <div 
                  key={prop.id}
                  className="p-5 bg-gradient-to-r from-red-500/20 via-amber-500/20 to-red-500/20 border-2 border-amber-500/60 rounded-3xl flex flex-col md:flex-row items-start md:items-center justify-between gap-5 shadow-2xl backdrop-blur-md animate-fadeIn"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/50 flex items-center justify-center text-amber-300 shrink-0 mt-0.5">
                      <AlertTriangle className="w-6 h-6 animate-pulse" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2.5 py-0.5 bg-red-500/30 text-red-200 border border-red-500/50 text-[10px] font-black uppercase rounded-lg">
                          ⚠️ Memerlukan Perbaikan Berkas
                        </span>
                        <span className="font-mono text-xs font-black text-[#D4AF37] bg-[#071526] px-2 py-0.5 rounded-lg border border-amber-500/40">
                          {prop.nomor_registrasi || prop.nomorRegistrasi || prop.id}
                        </span>
                      </div>
                      <h4 className="text-sm sm:text-base font-extrabold text-white">
                        Permohonan Anda [{prop.nomor_registrasi || prop.nomorRegistrasi || prop.id}] Memerlukan Revisi!
                      </h4>
                      <div className="bg-[#071526]/80 p-3 rounded-xl border border-amber-500/30 text-xs text-amber-200 mt-1 max-w-2xl">
                        <span className="font-bold text-amber-400 block mb-0.5">Catatan Tim Verifikator / Admin Setda:</span>
                        <p className="italic leading-relaxed">
                          &quot;{prop.adminNotes || (prop as any).admin_notes || prop.tkksdNotes || (prop as any).tkksd_notes || (prop as any).revision_notes || 'Terdapat dokumen yang perlu disesuaikan atau dilengkapi ulang sebelum dapat diproses ke tahapan berikutnya.'}&quot;
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 self-end md:self-center">
                    <button
                      onClick={() => handleStartRevisionForm(prop)}
                      className="px-5 py-3 bg-gradient-to-r from-amber-400 via-amber-300 to-amber-400 hover:from-amber-300 hover:to-amber-200 text-[#0A2540] font-black text-xs rounded-2xl shadow-xl flex items-center gap-2 hover:scale-105 active:scale-95 transition-all cursor-pointer border border-amber-300"
                    >
                      <Upload className="w-4 h-4" />
                      <span>📤 Perbaiki Berkas / Unggah Ulang</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ── BANNER HIJAU NASKAH FINAL TERBIT PROPOSAL TAMU ── */}
          {Array.isArray(userCompletedProposals) && userCompletedProposals.length > 0 && (
            <div className="space-y-4">
              {(userCompletedProposals || []).map((prop) => {
                const finalUrl = 
                  prop.finalSignedPdfUrl || 
                  prop.final_signed_pdf_url || 
                  prop.finalSignedPdf || 
                  prop.final_signed_pdf ||
                  prop.file_urls?.signedPdf ||
                  prop.file_urls?.finalSignedPdf ||
                  prop.fileUrls?.signedPdf ||
                  prop.fileUrls?.finalSignedPdf ||
                  '/sample-document.pdf';

                return (
                  <div 
                    key={prop.id}
                    className="p-5 bg-gradient-to-r from-emerald-500/20 via-teal-500/20 to-emerald-500/20 border-2 border-emerald-500/60 rounded-3xl flex flex-col md:flex-row items-start md:items-center justify-between gap-5 shadow-2xl backdrop-blur-md animate-fadeIn"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center text-emerald-300 shrink-0 mt-0.5">
                        <CheckCircle2 className="w-6 h-6 animate-bounce" />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2.5 py-0.5 bg-emerald-500/30 text-emerald-200 border border-emerald-500/50 text-[10px] font-black uppercase rounded-lg">
                            🎉 Naskah Final Telah Terbit
                          </span>
                          <span className="font-mono text-xs font-black text-[#D4AF37] bg-[#071526] px-2 py-0.5 rounded-lg border border-emerald-500/40">
                            {prop.nomor_registrasi || prop.nomorRegistrasi || prop.id}
                          </span>
                        </div>
                        <h4 className="text-sm sm:text-base font-extrabold text-white">
                          Kerja Sama Disetujui &amp; Naskah Final Telah Terbit: {prop.judulKerjaSama || prop.description}
                        </h4>
                        <p className="text-xs text-emerald-200">
                          Selamat! Seluruh tahapan verifikasi, perumusan TKKSD, dan penandatanganan pimpinan telah rampung. Naskah resmi kerja sama siap diunduh.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 self-end md:self-center">
                      <button
                        onClick={() => {
                          if (finalUrl.startsWith('data:') || finalUrl.startsWith('http') || finalUrl.startsWith('blob:')) {
                            const link = document.createElement('a');
                            link.href = finalUrl;
                            link.download = `Naskah_Final_${(prop.nomor_registrasi || prop.id).replace(/\//g, '_')}.pdf`;
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                          } else {
                            window.open(finalUrl, '_blank');
                          }
                        }}
                        className="px-5 py-3 bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-400 hover:from-emerald-300 hover:to-teal-200 text-[#0A2540] font-black text-xs rounded-2xl shadow-xl flex items-center gap-2 hover:scale-105 active:scale-95 transition-all cursor-pointer border border-emerald-300"
                      >
                        <Download className="w-4 h-4" />
                        <span>📥 Unduh Naskah Final Kerja Sama</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────────── */}
          {/* TAB 1: 📊 BERANDA & KETERBUKAAN INFORMASI (EXECUTIVE ANALYTICS SUITE)*/}
          {/* ─────────────────────────────────────────────────────────────────── */}
          {activeTab === 'beranda' && (
            <div className="space-y-8 animate-fadeIn">
              
              {/* Header Title Banner */}
              <div className="glass-card bg-[#0A2540]/90 p-6 rounded-3xl border border-[#D4AF37]/30 shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-6 backdrop-blur-xl">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/30 text-[#D4AF37] text-xs font-extrabold mb-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Executive Analytics Suite &bull; Real-Time Insights</span>
                  </div>
                  <p className="text-xs text-slate-300">
                    Keterbukaan Informasi Publik &amp; Real-Time Monitoring Transparansi Prosedur Kerja Sama Daerah Kota Bontang.
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <button
                    onClick={() => setActiveTab('ajukan')}
                    className="px-5 py-3 bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] text-[#0A2540] font-extrabold text-xs rounded-xl shadow-lg flex items-center gap-2 hover:scale-105 transition-all cursor-pointer"
                  >
                    <FilePlus className="w-4 h-4" />
                    <span>Ajukan Kerja Sama Baru</span>
                  </button>
                </div>
              </div>

              {/* 4 Top Executive KPI Stat Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-[#0A2540] p-5 rounded-2xl border border-white/10 shadow-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-400 uppercase">Total Permohonan Masuk</span>
                    <div className="w-8 h-8 rounded-xl bg-blue-500/20 border border-blue-500/40 flex items-center justify-center text-blue-300">
                      <Layers className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-black text-white">{total}</span>
                    <span className="text-[10px] text-slate-400">Berkas Terdaftar</span>
                  </div>
                </div>

                <div className="bg-[#0A2540] p-5 rounded-2xl border border-amber-500/30 shadow-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-amber-300 uppercase">Menunggu Verifikasi Admin</span>
                    <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-300">
                      <Clock className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-black text-amber-300">{pendingAdmin}</span>
                    <span className="text-[10px] text-slate-400">Tahap 1 Admin</span>
                  </div>
                </div>

                <div className="bg-[#0A2540] p-5 rounded-2xl border border-blue-500/30 shadow-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-blue-300 uppercase">Pembahasan TKKSD &amp; Harmonisasi</span>
                    <div className="w-8 h-8 rounded-xl bg-blue-500/20 border border-blue-500/40 flex items-center justify-center text-blue-300">
                      <Activity className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-black text-blue-300">{inTkksd}</span>
                    <span className="text-[10px] text-slate-400">Proses Harmonisasi</span>
                  </div>
                </div>

                <div className="bg-[#0A2540] p-5 rounded-2xl border border-emerald-500/30 shadow-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-emerald-300 uppercase">Naskah Resmi Terbit &amp; Aktif</span>
                    <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-300">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-black text-emerald-400">{signed}</span>
                    <span className="text-[10px] text-slate-400">Naskah TTD Resmi</span>
                  </div>
                </div>
              </div>

              {/* 2-Column Analytics Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* WIDGET 1: Donut Distribution Chart (Status Permohonan) */}
                <div className="bg-[#0A2540] p-6 rounded-3xl border border-white/10 shadow-2xl space-y-6">
                  <div className="flex items-center justify-between border-b border-white/10 pb-4">
                    <div className="flex items-center gap-2">
                      <PieChart className="w-5 h-5 text-[#D4AF37]" />
                      <h3 className="text-sm font-extrabold text-white">PERSENTASE DISTRIBUSI STATUS PERMOHONAN</h3>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">Real-Time Sync</span>
                  </div>

                  {(() => {
                    const safeDist = Array.isArray(statusDistribution) && statusDistribution.length >= 3
                      ? statusDistribution
                      : [
                          { name: 'Menunggu Verifikasi Administrasi', count: pendingAdmin, color: 'bg-amber-400 text-slate-900', stroke: '#F59E0B', percentage: total > 0 ? Math.round((pendingAdmin / total) * 100) : 0 },
                          { name: 'Dalam Pembahasan TKKSD & Harmonisasi', count: inTkksd, color: 'bg-blue-400 text-slate-900', stroke: '#3B82F6', percentage: total > 0 ? Math.round((inTkksd / total) * 100) : 0 },
                          { name: 'Terbit Resmi / Naskah TTD Aktif', count: signed, color: 'bg-emerald-400 text-slate-900', stroke: '#10B981', percentage: total > 0 ? Math.round((signed / total) * 100) : 0 },
                        ];
                    const pct0 = Math.max(0, Math.min(100, total > 0 ? Math.round((pendingAdmin / total) * 100) : 0));
                    const pct1 = Math.max(0, Math.min(100, total > 0 ? Math.round((inTkksd / total) * 100) : 0));
                    const pct2 = Math.max(0, Math.min(100, total > 0 ? Math.round((signed / total) * 100) : 0));

                    return (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
                        {/* Visual Circular Donut SVG */}
                        <div className="relative w-44 h-44 mx-auto flex items-center justify-center">
                          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                            <path
                              className="text-slate-800"
                              strokeWidth="3.8"
                              stroke="currentColor"
                              fill="none"
                              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                            />
                            {/* Segment 1: Pending */}
                            <path
                              strokeDasharray={`${pct0}, 100`}
                              className="text-amber-400 transition-all duration-1000"
                              strokeWidth="3.8"
                              strokeLinecap="round"
                              stroke="currentColor"
                              fill="none"
                              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                            />
                            {/* Segment 2: In TKKSD */}
                            <path
                              strokeDasharray={`${pct1}, 100`}
                              strokeDashoffset={`-${pct0}`}
                              className="text-blue-400 transition-all duration-1000"
                              strokeWidth="3.8"
                              strokeLinecap="round"
                              stroke="currentColor"
                              fill="none"
                              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                            />
                            {/* Segment 3: Signed */}
                            <path
                              strokeDasharray={`${pct2}, 100`}
                              strokeDashoffset={`-${pct0 + pct1}`}
                              className="text-emerald-400 transition-all duration-1000"
                              strokeWidth="3.8"
                              strokeLinecap="round"
                              stroke="currentColor"
                              fill="none"
                              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                            />
                          </svg>
                          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                            <span className="text-2xl font-black text-white">{total}</span>
                            <span className="text-[9px] font-bold text-[#D4AF37] uppercase">Permohonan</span>
                          </div>
                        </div>

                        {/* Donut Legend Items */}
                        <div className="space-y-3">
                          {safeDist.map((item, idx) => {
                            const colorClass = (typeof item?.color === 'string' ? item.color.split(' ')[0] : '') || 'bg-amber-400';
                            const name = item?.name || 'Status';
                            const count = Number(item?.count) || 0;
                            const percentage = total > 0 ? Math.round((count / total) * 100) : (Number(item?.percentage) || 0);

                            return (
                              <div key={idx} className="bg-[#071526] p-3 rounded-xl border border-white/10 space-y-1">
                                <div className="flex items-center justify-between text-xs">
                                  <span className="font-bold text-slate-200 truncate max-w-[140px]">{name}</span>
                                  <span className="font-mono font-extrabold text-white">{count} ({percentage}%)</span>
                                </div>
                                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                                  <div className={`h-full ${colorClass}`} style={{ width: `${percentage}%` }} />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* WIDGET 2: Bar List (Statistik Fokus Urusan Pemerintahan) */}
                <div className="bg-[#0A2540] p-6 rounded-3xl border border-white/10 shadow-2xl space-y-6">
                  <div className="flex items-center justify-between border-b border-white/10 pb-4">
                    <div className="flex items-center gap-2">
                      <BarChart3 className="w-5 h-5 text-[#D4AF37]" />
                      <h3 className="text-sm font-extrabold text-white">STATISTIK FOKUS URUSAN PEMERINTAHAN (TOP URUSAN)</h3>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">Permendagri 22/2020</span>
                  </div>

                  {Array.isArray(topUrusanList) && topUrusanList.length > 0 ? (
                    <div className="space-y-4">
                      {(() => {
                        const maxCount = Math.max(...topUrusanList.map((item: any) => Number(item.count) || 0), 1);
                        const totalSubmissions = total || 1;

                        return topUrusanList.map((item: any, idx: number) => {
                          const name = item?.name || 'Urusan Pemerintahan';
                          const count = Number(item?.count) || 0;
                          const barWidth = Math.max(Math.round((count / maxCount) * 100), 12);
                          const realPercentage = Math.round((count / totalSubmissions) * 100);

                          return (
                            <div key={idx} className="space-y-1.5">
                              <div className="flex items-center justify-between text-xs font-semibold">
                                <span className="text-slate-200 truncate flex items-center gap-2">
                                  <span className="w-5 h-5 rounded-md bg-[#D4AF37]/20 text-[#D4AF37] font-mono text-[10px] font-black flex items-center justify-center">
                                    #{idx + 1}
                                  </span>
                                  <span className="truncate max-w-[220px]">{name}</span>
                                </span>
                                <span className="text-amber-400 font-mono text-[11px] shrink-0">
                                  {count} Pengajuan <span className="text-slate-400">({realPercentage}%)</span>
                                </span>
                              </div>
                              {/* Container Bar */}
                              <div className="w-full h-2 rounded-full bg-slate-800/80 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-amber-400 transition-all duration-500 shadow-[0_0_8px_rgba(251,191,36,0.5)]"
                                  style={{ width: `${barWidth}%` }}
                                />
                              </div>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  ) : (
                    <div className="py-8 px-4 text-center bg-[#071526] rounded-2xl border border-white/5 space-y-2">
                      <Inbox className="w-7 h-7 text-slate-500 mx-auto opacity-60" />
                      <p className="text-xs text-slate-400 font-medium">Belum ada data fokus urusan pemerintahan dari permohonan aktif.</p>
                    </div>
                  )}
                </div>

              </div>

              {/* 2-Column Secondary Analytics Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* WIDGET 3: Card Breakdown (Komposisi Kategori Pemohon / Mitra) */}
                <div className="bg-[#0A2540] p-6 rounded-3xl border border-white/10 shadow-2xl space-y-6">
                  <div className="flex items-center justify-between border-b border-white/10 pb-4">
                    <div className="flex items-center gap-2">
                      <Briefcase className="w-5 h-5 text-[#D4AF37]" />
                      <h3 className="text-sm font-extrabold text-white">KOMPOSISI KATEGORI PEMOHON / MITRA</h3>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {/* KSDD */}
                    <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <span className="px-2.5 py-1 text-xs font-black rounded-lg border border-blue-500/40 bg-blue-500/10 text-blue-300">
                          KSDD
                        </span>
                        <div>
                          <h4 className="text-xs font-extrabold text-white">KSDD (Kerja Sama Antar Daerah)</h4>
                          <p className="text-[10px] text-slate-400 mt-0.5">Proporsi: {total > 0 ? Math.round((ksddCount / total) * 100) : 0}% dari total kerja sama</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-xl font-black text-white font-mono">{ksddCount}</span>
                        <span className="text-[10px] text-slate-400 block">Dokumen</span>
                      </div>
                    </div>

                    {/* KSDPK */}
                    <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <span className="px-2.5 py-1 text-xs font-black rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-300">
                          KSDPK
                        </span>
                        <div>
                          <h4 className="text-xs font-extrabold text-white">KSDPK (Kerja Sama Pihak Ketiga)</h4>
                          <p className="text-[10px] text-slate-400 mt-0.5">Proporsi: {total > 0 ? Math.round((ksdpkCount / total) * 100) : 0}% dari total kerja sama</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-xl font-black text-white font-mono">{ksdpkCount}</span>
                        <span className="text-[10px] text-slate-400 block">Dokumen</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* WIDGET 4: Progress List (Jumlah Dokumen Per OPD Pengampu) */}
                <div className="bg-[#0A2540] p-6 rounded-3xl border border-white/10 shadow-2xl space-y-6">
                  <div className="flex items-center justify-between border-b border-white/10 pb-4">
                    <div className="flex items-center gap-2">
                      <Building2 className="w-5 h-5 text-[#D4AF37]" />
                      <h3 className="text-sm font-extrabold text-white">JUMLAH DOKUMEN PER PERANGKAT DAERAH (OPD)</h3>
                    </div>
                  </div>

                  {Array.isArray(opdList) && opdList.length > 0 ? (
                    <div className="space-y-3">
                      {opdList.map((opd: any, i: number) => {
                        const name = opd?.name || 'Perangkat Daerah';
                        const count = Number(opd?.count) || 0;
                        const percentage = opd?.percentage !== undefined ? Number(opd.percentage) : (total > 0 ? Math.round((count / total) * 100) : 15);

                        return (
                          <div key={i} className="bg-[#071526] p-3.5 rounded-2xl border border-white/10 space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-extrabold text-slate-200 truncate max-w-[240px]">{name}</span>
                              <span className="font-mono text-xs font-extrabold text-amber-300">{count} Kerja Sama</span>
                            </div>
                            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                              <div className="h-full bg-gradient-to-r from-blue-500 to-emerald-400 rounded-full" style={{ width: `${Math.min(100, Math.max(percentage, 20))}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="py-8 px-4 text-center bg-[#071526] rounded-2xl border border-white/5 space-y-2">
                      <Inbox className="w-7 h-7 text-slate-500 mx-auto opacity-60" />
                      <p className="text-xs text-slate-400 font-medium">Belum ada distribusi naskah per Perangkat Daerah (OPD).</p>
                    </div>
                  )}
                </div>

              </div>

            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────────── */}
          {/* TAB 2: 📝 AJUKAN KERJA SAMA BARU                                   */}
          {/* ─────────────────────────────────────────────────────────────────── */}
          {activeTab === 'ajukan' && (
            <div className="glass-card bg-[#0A2540]/90 p-6 sm:p-8 rounded-3xl border border-[#D4AF37]/30 shadow-2xl space-y-6 backdrop-blur-xl max-w-4xl mx-auto animate-fadeIn">
              
              <div className="border-b border-white/10 pb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                    {editingProposalId ? 'Formulir Perbaikan Berkas Permohonan' : 'Formulir Permohonan Kerja Sama Baru'}
                  </h2>
                  <p className="text-xs text-slate-300 mt-1">
                    {editingProposalId 
                      ? 'Unggah perbaikan berkas sesuai catatan Tim Verifikator Admin Setda Kota Bontang.' 
                      : 'Lengkapi data pemohon dan unggah berkas syarat sesuai standar Permendagri No. 22 Tahun 2020.'}
                  </p>
                </div>
                <span className="hidden sm:inline-block px-3 py-1 bg-[#D4AF37]/10 text-[#D4AF37] font-bold text-xs rounded-full border border-[#D4AF37]/30">
                  Pemerintah Kota Bontang
                </span>
              </div>

              {/* BANNER MODE REVISI AKTIF */}
              {editingProposalId && activeEditingProposal && (
                <div className="p-4 bg-gradient-to-r from-amber-500/20 via-[#0A2540] to-[#071526] border-2 border-amber-500/50 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xl">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/50 flex items-center justify-center text-amber-400 shrink-0">
                      <AlertTriangle className="w-5 h-5 animate-pulse" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-black text-amber-300 uppercase tracking-wider">
                          Mode Perbaikan Dokumen Aktif
                        </span>
                        <span className="px-2.5 py-0.5 bg-amber-500/30 text-amber-200 font-mono font-bold text-xs rounded-lg border border-amber-500/40">
                          {activeEditingProposal.nomor_registrasi || activeEditingProposal.nomorRegistrasi || activeEditingProposal.id}
                        </span>
                      </div>
                      <p className="text-xs text-slate-200 mt-1 leading-relaxed">
                        <span className="text-amber-400 font-bold">Catatan Tim Verifikator:</span> &quot;{activeEditingProposal.adminNotes || (activeEditingProposal as any).admin_notes || 'Silakan unggah dokumen pengganti untuk berkas yang berstatus Perlu Revisi.'}&quot;
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingProposalId(null);
                      setActiveEditingProposal(null);
                      setForm({
                        institution: '',
                        contactPerson: '',
                        phone: '',
                        email: '',
                        judulKerjaSama: '',
                        category: 'KSDPK',
                        docFormat: 'Kesepakatan Bersama (KSB)',
                        description: '',
                      });
                      setFiles({});
                      setRawFiles({});
                      setFileUrls({});
                      setSelectedUrusan([]);
                      setSelectedKsbParentId('');
                      setManualKsbFileName('');
                      setManualKsbExpiryDate('');
                    }}
                    className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl text-xs font-semibold shrink-0 transition-colors border border-white/10 cursor-pointer"
                  >
                    Batal Revisi
                  </button>
                </div>
              )}

              {generatedTicket ? (
                <div className="py-12 px-6 text-center space-y-5 bg-[#071526] rounded-2xl border border-[#D4AF37]/50 shadow-2xl">
                  <div className="w-16 h-16 bg-[#D4AF37]/20 border border-[#D4AF37]/50 rounded-full flex items-center justify-center mx-auto text-[#D4AF37] animate-pulse">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-2xl font-extrabold text-white">Permohonan Berhasil Terkirim ke Admin Pemda!</h3>
                    <p className="text-xs text-slate-300 max-w-md mx-auto leading-relaxed">
                      Kode Tracing Otomatis Anda:
                    </p>
                    <div className="inline-block bg-[#0A2540] border-2 border-[#D4AF37] px-6 py-3 rounded-2xl shadow-xl">
                      <span className="font-mono text-2xl font-extrabold text-[#D4AF37] tracking-wider">{generatedTicket}</span>
                    </div>
                  </div>

                  <p className="text-xs font-semibold text-blue-300 max-w-md mx-auto leading-relaxed bg-blue-500/10 p-3 rounded-xl border border-blue-500/30">
                    Status Saat Ini: <strong>"Menunggu Verifikasi Administrasi (Admin)"</strong>. Admin Bagian Pemerintahan akan segera memverifikasi fisik kelengkapan dokumen Anda.
                  </p>

                  <div className="pt-3 flex justify-center gap-3">
                    <button
                      onClick={() => {
                        if (generatedTicket) {
                          const clean = generatedTicket.trim().toUpperCase();
                          setActiveTrackingTicket(clean);
                          localStorage.setItem('activeTrackingTicket', clean);
                        }
                        setActiveTab('tracking');
                      }}
                      className="px-6 py-3 bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] text-[#0A2540] font-extrabold text-xs rounded-xl shadow-lg flex items-center gap-2 cursor-pointer hover:scale-105 transition-all"
                    >
                      <Activity className="w-4 h-4" />
                      <span>Lacak Status Permohonan</span>
                    </button>

                    <button
                      onClick={() => setGeneratedTicket(null)}
                      className="px-5 py-3 bg-[#0A2540] hover:bg-slate-800 border border-white/20 text-white font-bold text-xs rounded-xl cursor-pointer"
                    >
                      Ajukan Permohonan Lain
                    </button>
                  </div>
                </div>
              ) : (
                <form key={editingProposalId ?? 'new'} onSubmit={handleSubmitProposal} className="space-y-6">
                  
                  {/* 1. Input Informasi Pemohon */}
                  <div className="space-y-4">
                    <h3 className="text-xs font-extrabold text-[#D4AF37] uppercase tracking-wider">1. Informasi Pemohon / Mitra</h3>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-200 mb-1">Nama Instansi / Perusahaan</label>
                        <div className="relative">
                          <input
                            type="text"
                            required
                            placeholder="Nama Pemda / Perusahaan Swasta / Kampus..."
                            value={form.institution}
                            onChange={(e) => setForm({ ...form, institution: e.target.value })}
                            className="w-full bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl px-4 py-2.5 pl-10 text-xs text-white placeholder-slate-500 focus:outline-none"
                          />
                          <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-200 mb-1">Nama Penanggung Jawab (PJ)</label>
                        <div className="relative">
                          <input
                            type="text"
                            required
                            placeholder="Nama & Gelar Lengkap PJ..."
                            value={form.contactPerson}
                            onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
                            className="w-full bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl px-4 py-2.5 pl-10 text-xs text-white placeholder-slate-500 focus:outline-none"
                          />
                          <UserCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-200 mb-1">No. WhatsApp / Telepon PJ</label>
                        <div className="relative">
                          <input
                            type="tel"
                            required
                            placeholder="08123456789..."
                            value={form.phone}
                            onChange={(e) => setForm({ ...form, phone: e.target.value })}
                            className="w-full bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl px-4 py-2.5 pl-10 text-xs text-white placeholder-slate-500 focus:outline-none"
                          />
                          <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-200 mb-1">Alamat Email Resmi</label>
                        <div className="relative">
                          <input
                            type="email"
                            required
                            placeholder="email@instansi.go.id / co.id..."
                            value={form.email}
                            onChange={(e) => setForm({ ...form, email: e.target.value })}
                            className="w-full bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl px-4 py-2.5 pl-10 text-xs text-white placeholder-slate-500 focus:outline-none"
                          />
                          <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 2. Judul / Topik Rencana Kerja Sama */}
                  <div className="space-y-2 pt-2">
                    <h3 className="text-xs font-extrabold text-[#D4AF37] uppercase tracking-wider">2. Judul / Topik Rencana Kerja Sama</h3>
                    <div>
                      <label className="block text-xs font-bold text-slate-200 mb-1">
                        Judul Dokumen Kerja Sama <span className="text-red-400">*Wajib</span>
                      </label>
                      <textarea
                        rows={2}
                        required
                        placeholder="Contoh: Kesepakatan Bersama antara Pemerintah Kota Bontang dengan PT. X tentang Penyelenggaraan Layanan..."
                        value={form.judulKerjaSama}
                        onChange={(e) => setForm({ ...form, judulKerjaSama: e.target.value })}
                        className="w-full bg-[#071526] border border-[#D4AF37]/50 focus:border-[#D4AF37] rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none resize-none leading-relaxed font-medium"
                      />
                      <p className="text-[10px] text-slate-400 mt-1">Judul akan ditampilkan pada tabel inventaris kerja sama dan dokumen resmi SIMKERDA.</p>
                    </div>
                  </div>

                  {/* 3. Kategori & Rencana Bentuk Dokumen */}
                  <div className="space-y-4 pt-2">
                    <h3 className="text-xs font-extrabold text-[#D4AF37] uppercase tracking-wider">3. Kategori &amp; Rencana Bentuk Dokumen</h3>

                    <div className="space-y-4">
                      {/* Kategori Kerja Sama (KSDD | KSDPK) */}
                      <div>
                        <label className="block text-xs font-bold text-slate-200 mb-1.5">Kategori Kerja Sama Utama</label>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-[#071526] p-1.5 rounded-xl border border-white/15">
                          <button
                            type="button"
                            onClick={() => setForm({ ...form, category: 'KSDD' })}
                            className={`py-3 px-4 text-xs font-extrabold rounded-lg transition-all text-center cursor-pointer ${
                              form.category === 'KSDD' ? 'bg-[#D4AF37] text-[#0A2540] shadow-md' : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            1. KSDD (Kerja Sama Antar Pemda)
                          </button>

                          <button
                            type="button"
                            onClick={() => setForm({ ...form, category: 'KSDPK' })}
                            className={`py-3 px-4 text-xs font-extrabold rounded-lg transition-all text-center cursor-pointer ${
                              form.category === 'KSDPK' ? 'bg-[#D4AF37] text-[#0A2540] shadow-md' : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            2. KSDPK (Kerja Sama Pihak Ketiga)
                          </button>
                        </div>
                      </div>

                      {/* Rencana Bentuk Dokumen Legal (Sub-Kategori) */}
                      <div>
                        <label className="block text-xs font-bold text-slate-200 mb-1.5">Rencana Bentuk Dokumen Legal (Sub-Kategori)</label>
                        <select
                          value={form.docFormat}
                          onChange={(e) => setForm({ ...form, docFormat: e.target.value })}
                          className="w-full bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none font-medium"
                        >
                          <option value="Kesepakatan Bersama (KSB)">1. Kesepakatan Bersama (KSB)</option>
                          <option value="Perjanjian Kerja Sama (PKS)">2. Perjanjian Kerja Sama (PKS)</option>
                          <option value="Sinergi Perencanaan & Pembangunan (Nota Kesepakatan & Rencana Kerja)">3. Sinergi Perencanaan &amp; Pembangunan (Nota Kesepakatan &amp; Rencana Kerja)</option>
                        </select>
                      </div>

                      {/* CONDITIONAL KSB PARENT FOR PKS */}
                      {(form.docFormat.includes('PKS') || form.docFormat.includes('Perjanjian')) && (
                        <div className="space-y-3 bg-[#071526] p-4 rounded-2xl border border-[#D4AF37]/40 animate-fadeIn">
                          <div className="flex items-center gap-2">
                            <FileText className="w-4 h-4 text-[#D4AF37]" />
                            <label className="block text-xs font-extrabold text-white">
                              Acuan Kesepakatan Bersama (KSB) Parent / Induk <span className="text-[#D4AF37]">*Wajib untuk PKS</span>
                            </label>
                          </div>
                          <p className="text-[11px] text-slate-300 leading-relaxed">
                            Sesuai regulasi, Perjanjian Kerja Sama (PKS) wajib merujuk pada Kesepakatan Bersama (KSB/MoU) yang masih berlaku.
                          </p>

                          {/* SEARCHABLE SELECT COMBOBOX COMPONENT */}
                          <div className="relative">
                            <div 
                              onClick={() => setIsKsbDropdownOpen(!isKsbDropdownOpen)}
                              className="w-full bg-[#0A2540] border border-[#D4AF37]/50 hover:border-[#D4AF37] focus:border-[#D4AF37] rounded-xl px-4 py-3 text-xs text-white cursor-pointer flex items-center justify-between shadow-md transition-all group"
                            >
                              <div className="flex items-center gap-2 truncate pr-2">
                                <Search className="w-4 h-4 text-[#D4AF37] shrink-0" />
                                {selectedKsbParentId === 'manual' ? (
                                  <span className="font-extrabold text-[#D4AF37]">➕ Unggah Manual KSB / MoU Fisik</span>
                                ) : selectedKsbParentId ? (
                                  (() => {
                                    const sel = (ksbParentOptions || []).find((p: any) => p.id === selectedKsbParentId);
                                    if (!sel) return <span className="text-slate-400">Pilih / Cari KSB Induk...</span>;
                                    return (
                                      <div className="truncate text-left">
                                        <span className="font-mono text-[#D4AF37] font-bold mr-1.5">{sel.nomorNaskah || sel.id}</span>
                                        <span className="font-bold text-white truncate">&bull; {sel.judulKerjaSama || sel.description}</span>
                                      </div>
                                    );
                                  })()
                                ) : (
                                  <span className="text-slate-400 font-medium">-- Ketik atau Pilih Kesepakatan Bersama (KSB) Induk Resmi --</span>
                                )}
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                {selectedKsbParentId && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedKsbParentId('');
                                      setKsbSearchQuery('');
                                    }}
                                    className="p-1 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-colors"
                                    title="Hapus Pilihan"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                <div className="text-slate-400 group-hover:text-white">
                                  {isKsbDropdownOpen ? <ChevronUp className="w-4 h-4 text-[#D4AF37]" /> : <ChevronDown className="w-4 h-4" />}
                                </div>
                              </div>
                            </div>

                            {/* FLOATING DROPDOWN POPOVER MENU */}
                            {isKsbDropdownOpen && (
                              <div className="absolute left-0 right-0 top-full mt-2 bg-[#071526] border-2 border-[#D4AF37]/60 rounded-2xl shadow-2xl z-50 overflow-hidden text-xs animate-fadeIn space-y-0 backdrop-blur-xl max-h-72 flex flex-col">
                                <div className="p-3 bg-[#0A2540] border-b border-white/10 relative">
                                  <Search className="w-4 h-4 text-[#D4AF37] absolute left-6 top-4.5" />
                                  <input
                                    type="text"
                                    placeholder="Ketik kata kunci pencarian (misal: 'Bontang', No. Naskah)..."
                                    value={ksbSearchQuery}
                                    onChange={(e) => setKsbSearchQuery(e.target.value)}
                                    className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-4 py-2.5 pl-10 text-xs text-white placeholder-slate-400 focus:outline-none"
                                    autoFocus
                                  />
                                </div>

                                <div className="overflow-y-auto custom-scrollbar flex-1 divide-y divide-white/5">
                                  <div 
                                    onClick={() => {
                                      setSelectedKsbParentId('manual');
                                      setIsKsbDropdownOpen(false);
                                    }}
                                    className="p-3 hover:bg-[#D4AF37]/20 text-[#D4AF37] font-extrabold cursor-pointer flex items-center justify-between transition-colors"
                                  >
                                    <span>➕ Unggah Manual KSB / MoU Fisik (Belum Terdaftar di SIMKERDA)</span>
                                  </div>

                                  {(filteredKsbOptions || []).map((option) => (
                                    <div
                                      key={option?.id || Math.random()}
                                      onClick={() => {
                                        if (option?.id) setSelectedKsbParentId(option.id);
                                        setIsKsbDropdownOpen(false);
                                      }}
                                      className={`p-3.5 hover:bg-white/10 cursor-pointer transition-colors space-y-1 ${
                                        selectedKsbParentId === option?.id ? 'bg-[#D4AF37]/20 border-l-4 border-[#D4AF37]' : ''
                                      }`}
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-2">
                                          <span className="font-mono font-extrabold text-[#D4AF37]">
                                            {option?.nomorNaskah || (option as any)?.nomor_naskah || (option as any)?.nomor || option?.id}
                                          </span>
                                          <span className="px-2 py-0.5 bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[9px] font-black rounded-md uppercase">
                                            [{option?.subCategory || (option as any)?.docFormat || (option as any)?.docType || 'KSB • MoU'}]
                                          </span>
                                        </div>
                                        <span className="text-[10px] text-slate-400 font-medium">
                                          Mitra: {option?.applicantInstitution || (option as any)?.applicant_institution || (option as any)?.mitraName || '-'}
                                        </span>
                                      </div>
                                      <p className="text-xs font-semibold text-white truncate">
                                        {option.judulKerjaSama || option.description}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Manual KSB Input */}
                          {selectedKsbParentId === 'manual' && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                              <div>
                                <label className="block text-[11px] font-bold text-slate-200 mb-1">Nama File KSB Fisik</label>
                                <input
                                  type="text"
                                  placeholder="Contoh: KSB_Bontang_PerusahaanX.pdf"
                                  value={manualKsbFileName}
                                  onChange={(e) => setManualKsbFileName(e.target.value)}
                                  className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3.5 py-2 text-xs text-white"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-bold text-slate-200 mb-1">Tanggal Berakhir Masa Berlaku</label>
                                <input
                                  type="date"
                                  value={manualKsbExpiryDate}
                                  onChange={(e) => setManualKsbExpiryDate(e.target.value)}
                                  className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3.5 py-2 text-xs text-white"
                                />
                              </div>
                            </div>
                          )}

                        </div>
                      )}

                    </div>
                  </div>

                  {/* Checklist Urusan Pemerintahan */}
                  <div className="space-y-3 pt-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <h3 className="text-xs font-extrabold text-[#D4AF37] uppercase tracking-wider">
                        4. Checklist Fokus Urusan Pemerintahan Daerah (*Wajib minimal 1)
                      </h3>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={selectAllUrusan}
                          className="text-[10.5px] font-bold text-[#D4AF37] hover:underline bg-[#D4AF37]/10 px-2 py-0.5 rounded"
                        >
                          Pilih Semua
                        </button>
                        <button
                          type="button"
                          onClick={clearAllUrusan}
                          className="text-[10.5px] font-bold text-slate-400 hover:text-white bg-slate-800 px-2 py-0.5 rounded"
                        >
                          Bersihkan
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 bg-[#071526] p-4 rounded-2xl border border-white/10 max-h-52 overflow-y-auto custom-scrollbar">
                      {URUSAN_PEMERINTAHAN_LIST.map((urusan, idx) => {
                        const isChecked = selectedUrusan.includes(urusan);
                        return (
                          <label
                            key={idx}
                            onClick={() => toggleUrusan(urusan)}
                            className={`flex items-center gap-2.5 p-2 rounded-xl border text-xs cursor-pointer transition-all ${
                              isChecked
                                ? 'bg-[#D4AF37]/20 border-[#D4AF37] text-white font-extrabold'
                                : 'bg-[#0A2540]/60 border-white/5 text-slate-300 hover:bg-white/5'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {}}
                              className="w-3.5 h-3.5 accent-[#D4AF37] rounded"
                            />
                            <span className="truncate">{urusan}</span>
                          </label>
                        );
                      })}
                    </div>

                    {urusanError && (
                      <div className="p-3 bg-red-500/20 border border-red-500/50 rounded-xl text-red-300 text-xs font-bold flex items-center gap-2 animate-fadeIn">
                        <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                        <span>Peringatan: Silakan centang minimal 1 (satu) Fokus Urusan Pemerintahan Daerah sebelum mengirim permohonan.</span>
                      </div>
                    )}
                  </div>

                  {/* Area Upload Berkas Syarat */}
                  <div ref={uploadSection} tabIndex={-1} className="space-y-4 pt-2 scroll-mt-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <h3 className="text-xs font-extrabold text-[#D4AF37] uppercase tracking-wider">
                        5. Unggah Berkas Syarat Permohonan
                      </h3>
                      {Boolean(editingProposalId) && (
                        <span className="text-[11px] text-amber-300 font-bold bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/30">
                          Mode Verifikasi Administrasi: Dokumen Sesuai Terkunci
                        </span>
                      )}
                    </div>

                    {Boolean(editingProposalId) && (
                      <div className="p-3.5 bg-[#071526] border border-amber-500/30 rounded-2xl flex items-start gap-3 text-xs">
                        <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                        <div>
                          <h4 className="font-extrabold text-amber-300">Panduan Perbaikan Berkas Permohonan:</h4>
                          <p className="text-slate-300 text-[11px] leading-relaxed mt-0.5">
                            Dokumen dengan badge <span className="text-emerald-400 font-bold">&ldquo;Dokumen Valid / Tidak Perlu Diubah&rdquo;</span> telah diterima oleh Admin dan tidak perlu diunggah ulang. Anda hanya diwajibkan mengunggah berkas perbaikan untuk dokumen dengan badge <span className="text-rose-400 font-bold">&ldquo;Wajib Revisi&rdquo;</span>.
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {(() => {
                        const isRevising = Boolean(editingProposalId);
                        const verifs = ((activeEditingProposal?.fileVerifications || (activeEditingProposal as any)?.file_verifications || {}) as Record<string, { status?: string; note?: string }>);

                        const docConfigs = [
                          {
                            key: 'suratPermohonan' as const,
                            title: '1. Surat Permohonan Resmi',
                            subtitle: '(PDF, Max 5MB) *WAJIB',
                            accept: '.pdf',
                            defaultHelp: 'Klik atau seret file PDF di sini',
                          },
                          {
                            key: 'kakProposal' as const,
                            title: '2. KAK / Proposal Teknis',
                            subtitle: '(PDF, Max 10MB) *WAJIB',
                            accept: '.pdf',
                            defaultHelp: 'Klik atau seret file PDF di sini',
                          },
                          {
                            key: 'draftNaskah' as const,
                            title: '3. Draft Naskah KSB/PKS/Sinergi',
                            subtitle: '(Docx/PDF) [OPSIONAL]',
                            accept: '.docx,.pdf',
                            defaultHelp: 'Unggah jika sudah memiliki draft awal',
                          },
                          {
                            key: 'profilInstansi' as const,
                            title: '4. Legalitas / Profil Instansi',
                            subtitle: '(PDF) [OPSIONAL]',
                            accept: '.pdf',
                            defaultHelp: 'Unggah akta / profil lembaga',
                          },
                        ];

                        return docConfigs.map((doc) => {
                          const docVerif = isRevising ? verifs[doc.key] : undefined;
                          const isApproved = isRevising && docVerif?.status === 'Sesuai';
                          const isRejected = isRevising && docVerif?.status === 'Perlu Revisi';
                          const adminNote = docVerif?.note;
                          const existingFileName = (activeEditingProposal?.files as any)?.[doc.key] || files[doc.key];
                          const existingFileUrl = (activeEditingProposal?.fileUrls as any)?.[doc.key] || (activeEditingProposal?.file_urls as any)?.[doc.key] || fileUrls[doc.key];
                          const newUploadedFile = rawFiles[doc.key];

                          // KASUS 1: DOKUMEN VALID / SUDAH SESUAI (TERKUNCI & TIDAK BISA DIUBAH)
                          if (isRevising && isApproved) {
                            return (
                              <div
                                key={doc.key}
                                className="border-2 border-emerald-500/50 bg-gradient-to-br from-emerald-950/30 via-[#071526] to-[#0A2540] rounded-2xl p-4 flex flex-col justify-between gap-3 shadow-lg relative overflow-hidden"
                              >
                                <div className="space-y-2">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-[11px] font-extrabold text-white uppercase tracking-wider block">
                                      {doc.title}
                                    </span>
                                    <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 font-extrabold text-[10px] rounded-full border border-emerald-500/40 flex items-center gap-1 shrink-0">
                                      <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                                      <span>Dokumen Valid / Tidak Perlu Diubah</span>
                                    </span>
                                  </div>

                                  <div className="bg-[#071526]/90 border border-emerald-500/30 rounded-xl p-3 flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 truncate">
                                      <FileCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                                      <div className="truncate">
                                        <p className="text-xs font-bold text-emerald-300 truncate">
                                          {existingFileName || 'Berkas Telah Diverifikasi'}
                                        </p>
                                        <span className="text-[10px] text-slate-400 block font-normal">
                                          Terverifikasi Sesuai oleh Tim Admin Setda
                                        </span>
                                      </div>
                                    </div>
                                    {existingFileUrl && (
                                      <a
                                        href={existingFileUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="px-2.5 py-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 font-bold text-[10px] rounded-lg border border-emerald-500/30 transition-colors shrink-0 cursor-pointer"
                                      >
                                        Lihat File
                                      </a>
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5 text-[10px] text-emerald-400/80 italic pt-1 border-t border-emerald-500/20">
                                  <Lock className="w-3 h-3 text-emerald-400 shrink-0" />
                                  <span>Dokumen telah sesuai syarat administrasi. Anda tidak perlu mengunggah ulang berkas ini.</span>
                                </div>
                              </div>
                            );
                          }

                          // KASUS 2: DOKUMEN PERLU REVISI (WAJIB UNGGAH ULANG PENGGANTI)
                          if (isRevising && isRejected) {
                            return (
                              <div
                                key={doc.key}
                                data-revision-required
                                tabIndex={-1}
                                style={{ scrollMarginTop: '1.5rem' }}
                                className="border-2 border-rose-500/80 bg-gradient-to-br from-rose-950/40 via-[#071526] to-[#0A2540] rounded-2xl p-4 flex flex-col justify-between gap-3 shadow-xl shadow-rose-950/30 relative"
                              >
                                <div className="space-y-2">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-[11px] font-extrabold text-rose-300 uppercase tracking-wider block">
                                      {doc.title} <span className="text-rose-400 font-black">*WAJIB REVISI</span>
                                    </span>
                                    <span className="px-2 py-0.5 bg-rose-500/25 text-rose-300 font-extrabold text-[10px] rounded-full border border-rose-500/50 flex items-center gap-1 animate-pulse shrink-0">
                                      <AlertCircle className="w-3 h-3 text-rose-400" />
                                      <span>Perlu Revisi</span>
                                    </span>
                                  </div>

                                  {/* Catatan Alasan Revisi Spesifik dari Admin */}
                                  <div className="bg-rose-950/50 border border-rose-500/40 rounded-xl p-2.5 text-xs text-rose-200">
                                    <span className="font-bold text-rose-300 text-[10px] uppercase block tracking-wider mb-0.5 flex items-center gap-1">
                                      <AlertTriangle className="w-3 h-3 text-rose-400" />
                                      Catatan Verifikator Admin:
                                    </span>
                                    <p className="italic text-[11px] leading-relaxed">
                                      &quot;{adminNote || 'Dokumen belum memenuhi standar administrasi. Silakan perbaiki dan unggah dokumen pengganti.'}&quot;
                                    </p>
                                  </div>

                                  {existingFileName && (
                                    <div className="flex items-center justify-between text-[10px] text-slate-400 px-1">
                                      <span className="truncate">Berkas sebelumnya: <span className="line-through text-slate-300">{existingFileName}</span></span>
                                      {existingFileUrl && (
                                        <a href={existingFileUrl} target="_blank" rel="noreferrer" className="text-blue-400 hover:underline shrink-0 ml-2">
                                          (Cek Berkas)
                                        </a>
                                      )}
                                    </div>
                                  )}
                                </div>

                                {/* Form Upload Bergaris Merah */}
                                <div className="border-2 border-dashed border-rose-500/60 hover:border-rose-400 bg-rose-950/20 rounded-xl p-3.5 text-center relative cursor-pointer group transition-all">
                                  <input
                                    type="file"
                                    accept={doc.accept}
                                    required={!newUploadedFile}
                                    aria-label={`Unggah perbaikan ${doc.title}`}
                                    onChange={(e) => e.target.files && e.target.files[0] && handleFileUpload(doc.key, e.target.files[0])}
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                  />
                                  <Upload className="w-5 h-5 text-rose-400 mx-auto mb-1 group-hover:scale-110 transition-transform" />
                                  <span className="text-[10px] font-bold text-rose-300 uppercase block">
                                    {newUploadedFile ? '✓ Berkas Perbaikan Terpilih' : 'Unggah File Perbaikan Pengganti (.pdf)'}
                                  </span>
                                  <p className="text-[11px] text-slate-300 font-semibold mt-1 truncate">
                                    {newUploadedFile ? (
                                      <span className="text-emerald-400 font-extrabold bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-500/40 inline-block truncate">
                                        📎 {newUploadedFile.name} ({(newUploadedFile.size / 1024 / 1024).toFixed(2)} MB)
                                      </span>
                                    ) : (
                                      <span className="text-rose-200/90 text-[10px]">Klik atau seret file PDF perbaikan di sini</span>
                                    )}
                                  </p>
                                </div>
                              </div>
                            );
                          }

                          // KASUS 3: PENGAJUAN BARU ATAU BERKAS OPSIONAL LAINNYA
                          const isRequired = doc.key === 'suratPermohonan' || doc.key === 'kakProposal';
                          return (
                            <div
                              key={doc.key}
                              className={`border border-dashed ${isRequired ? 'border-[#D4AF37]/50 hover:border-[#D4AF37]' : 'border-white/20 hover:border-[#D4AF37]'} bg-[#071526] rounded-2xl p-4 text-center relative cursor-pointer group transition-colors`}
                            >
                              <input
                                type="file"
                                accept={doc.accept}
                                onChange={(e) => e.target.files && e.target.files[0] && handleFileUpload(doc.key, e.target.files[0])}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                              />
                              <Upload className={`w-5 h-5 ${isRequired ? 'text-[#D4AF37]' : 'text-slate-400'} mx-auto mb-1.5 group-hover:scale-110 transition-transform`} />
                              <span className={`text-[10px] font-bold ${isRequired ? 'text-[#D4AF37]' : 'text-slate-300'} uppercase block`}>
                                {doc.title} {doc.subtitle}
                              </span>
                              <p className="text-[11px] text-slate-300 font-semibold mt-1 truncate">
                                {files[doc.key] ? (
                                  <span className="text-emerald-400 font-bold truncate block">📎 {files[doc.key]}</span>
                                ) : (
                                  doc.defaultHelp
                                )}
                              </p>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  </div>

                  {/* Submit Button */}
                  <div className="pt-4">
                    <button
                      type="submit"
                      className="w-full py-4 px-6 bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] hover:from-amber-300 hover:to-amber-400 text-[#0A2540] font-extrabold text-sm rounded-xl shadow-xl shadow-[#D4AF37]/25 hover:shadow-[#D4AF37]/45 transition-all hover:scale-[1.01] active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <FilePlus className="w-5 h-5" />
                      <span>
                        {Boolean(editingProposalId)
                          ? 'Kirim Berkas Perbaikan ke Admin Setda'
                          : 'Kirim Permohonan & Generate Kode Tracing'}
                      </span>
                    </button>
                  </div>

                </form>
              )}

            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────────── */}
          {/* TAB 3: 🔍 LIVE TRACKING PENGAJUAN                                 */}
          {/* ─────────────────────────────────────────────────────────────────── */}
          {activeTab === 'tracking' && (
            <div className="animate-fadeIn space-y-6">
              <TrackingStepper 
                initialTicket={activeTrackingTicket} 
                onStartRevision={(prop) => handleStartRevisionForm(prop)} 
              />
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────────── */}
          {/* TAB 4: ❓ FAQ & PUSAT BANTUAN                                       */}
          {/* ─────────────────────────────────────────────────────────────────── */}
          {activeTab === 'faq' && (
            <div className="animate-fadeIn space-y-6">
              <FAQSection />
            </div>
          )}

        </main>
      </div>

      {/* Universal App Footer */}
      <AppFooter />
    </div>
  );
}
