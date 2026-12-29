'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  LayoutDashboard, 
  FileText, 
  BarChart3, 
  Download, 
  Eye, 
  Plus, 
  Edit3, 
  Trash2, 
  Search, 
  RotateCcw, 
  X, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  FileCheck, 
  ArrowLeft,
  ChevronRight,
  Sparkles,
  Upload,
  FileSpreadsheet,
  Building2,
  ShieldCheck,
  TrendingUp,
  Layers,
  Filter,
  Gauge,
  PieChart,
  Target,
  ChevronLeft,
  Check,
  XCircle,
  FileUp,
  Info,
  UploadCloud,
  ExternalLink,
  ChevronDown,
  Inbox,
  RefreshCw,
  Lock
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell,
  LabelList
} from 'recharts';
import * as XLSX from 'xlsx';
import { getSimkerdaSession, getCurrentUserFromSupabase, isInternalRole, isSuperAdminRole, isAdminOpdRole, SimkerdaUser } from '@/lib/simkerdaAuth';
import { SimkerdaNavbar } from '@/components/simkerda/Navbar';
import { AppFooter } from '@/components/layout/AppFooter';
import { DocPreviewModal } from '@/components/modal/DocPreviewModal';
import { getAvailableYearsUntilCurrent, reportingYear, macroWindow } from '@/lib/dateUtils';
import { supabase } from '@/lib/db';
import { 
  IkkRecord,
  MacroIndicatorItem,
  PerformanceDoc,
  INITIAL_MACRO_INDICATORS,
  INITIAL_PERFORMANCE_DOC_STRUCTURE,
  fetchLppdDataFromSupabase,
  saveIkkRecordToSupabase,
  batchUpsertIkkRecordsToSupabase,
  deleteIkkRecordFromSupabase,
  saveMacroIndicatorsToSupabase,
  savePerformanceDocsToSupabase,
  fetchPerformanceDocsFromSupabase,
  normalizeTriwulan,
  getValidFileUrl,
  isIkkMatchingOpd,
  normalizeIkkOpd
} from '@/lib/lppdStore';

// Clean String from Excel or manual input: trims and removes '-' or empty placeholders
const cleanExcelText = (val: any): string => {
  if (val === undefined || val === null) return '';
  const s = String(val).trim();
  if (s === '-' || s === '–' || s === '—' || s === 'N/A' || s === 'null' || s === 'undefined') return '';
  return s;
};

// Clean Number parser: converts '-', blank, or invalid characters to 0
const cleanExcelNumber = (val: any): number => {
  if (val === undefined || val === null) return 0;
  const s = String(val).trim();
  if (s === '' || s === '-' || s === '–' || s === '—' || s === 'N/A' || s === 'null') return 0;
  const num = Number(s.replace(/,/g, '.').replace(/[^0-9.-]/g, ''));
  return isNaN(num) ? 0 : num;
};

// Compute Capaian Percentage safely without defaulting 0/0 to 100%
const computeSafeCapaian = (p1: number, p2: number, rawCapaian?: any): number => {
  if (p1 === 0 && p2 === 0) return 0;
  if (p2 > 0) {
    return Number(((p1 / p2) * 100).toFixed(2));
  }
  if (p1 > 0 && p2 === 0) {
    return 100;
  }
  const parsedRaw = cleanExcelNumber(rawCapaian);
  return parsedRaw;
};

// Helper format angka aman
const formatNumberSafe = (val: any, fallback = '0'): string => {
  if (val === null || val === undefined || val === '' || val === '-' || Number.isNaN(val)) {
    return fallback;
  }
  
  const num = Number(val);
  if (Number.isNaN(num)) {
    return String(val);
  }
  
  return num.toLocaleString('id-ID');
};


function recentValues(item: MacroIndicatorItem) {
  const years = macroWindow();
  return item.data.filter(d=>years.includes(String(d.year))).sort((a,b)=>Number(a.year)-Number(b.year));
}

function macroValue(item: MacroIndicatorItem, digits: number, unit = '') {
  const latest = recentValues(item).at(-1);
  return latest ? latest.val.toFixed(digits) + unit : 'Belum ada data';
}

// 📌 1. STRUKTUR TERPUSAT KATEGORI DAN URUSAN LPPD KEMENDAGRI
export interface KategoriUrusanItem {
  kategori_id: string;
  kategori_name: string;
  urusan_list: string[];
}

const KATEGORI_DAN_URUSAN_LPPD: KategoriUrusanItem[] = [
  {
    kategori_id: "pelayanan_dasar",
    kategori_name: "Urusan Pemerintahan Wajib Berkaitan Pelayanan Dasar",
    urusan_list: [
      "Pendidikan",
      "Kesehatan",
      "Pekerjaan Umum dan Penataan Ruang",
      "Perumahan Rakyat dan Kawasan Permukiman",
      "Ketentraman dan Ketertiban Umum serta Perlindungan Masyarakat",
      "Sosial"
    ]
  },
  {
    kategori_id: "non_pelayanan_dasar",
    kategori_name: "Urusan Pemerintahan Wajib Tidak Berkaitan Pelayanan Dasar",
    urusan_list: [
      "Tenaga Kerja",
      "Pemberdayaan Perempuan dan Perlindungan Anak",
      "Pangan",
      "Pertanahan",
      "Lingkungan Hidup",
      "Administrasi Kependudukan dan Pencatatan Sipil",
      "Pemberdayaan Masyarakat dan Desa",
      "Pengendalian Penduduk dan Keluarga Berencana",
      "Perhubungan",
      "Komunikasi dan Informatika",
      "Koperasi, Usaha Kecil dan Menengah",
      "Penanaman Modal",
      "Kepemudaan dan Olahraga",
      "Statistik",
      "Persandian",
      "Kebudayaan",
      "Perpustakaan",
      "Kearsipan"
    ]
  },
  {
    kategori_id: "urusan_pilihan",
    kategori_name: "Urusan Pilihan",
    urusan_list: [
      "Kelautan dan Perikanan",
      "Pariwisata",
      "Pertanian",
      "Kehutanan",
      "Energi dan Sumber Daya Mineral",
      "Perdagangan",
      "Perindustrian",
      "Transmigrasi"
    ]
  },
  {
    kategori_id: "fungsi_penunjang",
    kategori_name: "Fungsi Penunjang Urusan Pemerintahan",
    urusan_list: [
      "Perencanaan",
      "Keuangan",
      "Kelembagaan, Kepegawaian, Pendidikan dan Pelatihan",
      "Fungsi Pengawasan",
      "Pengadaan",
      "Hubungan dengan Perwakilan Daerah",
      "Pelayanan Publik",
      "Penelitian dan Pengembangan"
    ]
  }
];

// Helper to get Urusan Options dynamically based on Category Selected
const getUrusanListForCategory = (kategoriInput: string): string[] => {
  if (!kategoriInput || kategoriInput === 'SEMUA') {
    return KATEGORI_DAN_URUSAN_LPPD.flatMap(k => k.urusan_list);
  }

  const kLower = kategoriInput.toLowerCase();
  
  const found = KATEGORI_DAN_URUSAN_LPPD.find(k => 
    k.kategori_id === kategoriInput ||
    k.kategori_name.toLowerCase() === kLower ||
    (kLower.includes('dasar') && !kLower.includes('tidak') && !kLower.includes('non') && k.kategori_id === 'pelayanan_dasar') ||
    ((kLower.includes('non') || kLower.includes('tidak')) && k.kategori_id === 'non_pelayanan_dasar') ||
    (kLower.includes('pilihan') && k.kategori_id === 'urusan_pilihan') ||
    (kLower.includes('penunjang') && k.kategori_id === 'fungsi_penunjang')
  );

  return found ? found.urusan_list : KATEGORI_DAN_URUSAN_LPPD[0].urusan_list;
};

// 📌 2. DAFTAR NOMENKLATUR RESMI PERANGKAT DAERAH (OPD) LPPD KOTA BONTANG
export interface OpdItem {
  id: string;
  code: string;
  name: string;
}

const LIST_OPD_LPPD: OpdItem[] = [
  // Urusan Wajib Pelayanan Dasar
  { id: "disdikbud", code: "DISDIKBUD", name: "Dinas Pendidikan dan Kebudayaan (DISDIKBUD)" },
  { id: "dinkes", code: "DINKES", name: "Dinas Kesehatan (DINKES)" },
  { id: "pupr", code: "PUPR", name: "Dinas Pekerjaan Umum dan Penataan Ruang (PUPR)" },
  { id: "dpkpp", code: "DPKPP", name: "Dinas Perumahan, Kawasan Permukiman dan Pertanahan (DPKPP)" },
  { id: "bpbd", code: "BPBD", name: "Badan Penanggulangan Bencana Daerah (BPBD)" },
  { id: "satpolpp", code: "SATPOL PP", name: "Satuan Polisi Pamong Praja (SATPOL PP)" },
  { id: "damkar", code: "DAMKAR", name: "Dinas Pemadam Kebakaran dan Penyelamatkan (DAMKAR)" },
  { id: "dspm", code: "DSPM", name: "Dinas Sosial dan Pemberdayaan Masyarakat (DSPM)" },

  // Urusan Wajib Non Pelayanan Dasar
  { id: "disnaker", code: "DISNAKER", name: "Dinas Ketenagakerjaan (DISNAKER)" },
  { id: "dp3akb", code: "DP3AKB", name: "Dinas Pemberdayaan Perempuan, Perlindungan Anak dan KB (DP3AKB)" },
  { id: "dkp3", code: "DKP3", name: "Dinas Ketahanan Pangan, Perikanan, dan Pertanian (DKP3)" },
  { id: "dlh", code: "DLH", name: "Dinas Lingkungan Hidup (DLH)" },
  { id: "dkps", code: "DKPS", name: "Dinas Kependudukan dan Pencatatan Sipil (DKPS)" },
  { id: "dishub", code: "DISHUB", name: "Dinas Perhubungan (DISHUB)" },
  { id: "kominfo", code: "KOMINFO", name: "Dinas Komunikasi dan Informatika (KOMINFO)" },
  { id: "dkumpp", code: "DKUMPP", name: "Dinas Koperasi, Usaha Mikro, Perindustrian dan Perdagangan (DKUMPP)" },
  { id: "dpmptsp", code: "DPMPTSP", name: "Dinas Penanaman Modal dan Pelayanan Terpadu Satu Pintu (DPMPTSP)" },
  { id: "dispopar", code: "DISPOPAR", name: "Dinas Pemuda, Olahraga, dan Pariwisata (DISPOPAR)" },
  { id: "dpkp", code: "DPKP", name: "Dinas Perpustakaan dan Kearsipan (DPKP)" },

  // Penunjang & Lainnya
  { id: "bapperida", code: "BAPPERIDA", name: "Badan Perencanaan Pembangunan, Riset dan Inovasi Daerah (BAPPERIDA)" },
  { id: "bpkad", code: "BPKAD", name: "Badan Pengelolaan Keuangan dan Aset Daerah (BPKAD)" },
  { id: "bkpsdm", code: "BKPSDM", name: "Badan Kepegawaian dan Pengembangan Sumber Daya Manusia (BKPSDM)" },
  { id: "itda", code: "ITDA", name: "Inspektorat Daerah (ITDA)" },
  { id: "pbj", code: "PBJ", name: "Bagian Pengadaan Barang Dan Jasa - SETDA (PBJ)" },
  { id: "setwan", code: "Setwan", name: "Sekretariat DPRD (Setwan)" },
  { id: "org", code: "ORG", name: "Bagian Organisasi - SETDA (ORG)" }
];

// Natural Sort Helper for No IKK column (e.g., 1.a.1, 1.a.2 ... 1.b.9, 1.b.10, 1.b.14)
const naturalCompareNoIkk = (a: IkkRecord, b: IkkRecord): number => {
  if (a.orderIndex !== undefined && b.orderIndex !== undefined && a.orderIndex !== b.orderIndex) {
    return a.orderIndex - b.orderIndex;
  }
  return a.noIkk.localeCompare(b.noIkk, undefined, { numeric: true, sensitivity: 'base' });
};

// Interface for OPD Monitoring Summary
interface OpdMonitoringSummary {
  id: string;
  namaOpd: string;
  totalIkk: number;
  nilaiTerisi: number;
  dataDukungUploaded: number;
  belumLengkap: number;
  progresPercent: number;
  statusApip: 'BELUM ISI DATA' | 'DRAFT' | 'DIAJUKAN REVIEW' | 'DALAM REVIEW' | 'DIKEMBALIKAN' | 'DISETUJUI';
  ikkItems: {
    noIkk: string;
    namaIkk: string;
    isNilaiTerisi: boolean;
    isDataDukungUploaded: boolean;
    statusApip: string;
  }[];
}

export default function LppdModulePage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'dashboard' | 'monitoring' | 'dokumen' | 'ikk'>('dashboard');
  const [currentUser, setCurrentUser] = useState<SimkerdaUser | null>(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);

  // Filter States for Tab 2 (Monitoring Keterisian)
  const [monYear, setMonYear] = useState<string>(String(reportingYear()));
  const [monTriwulan, setMonTriwulan] = useState<string>('Triwulan IV');
  const [monKategori, setMonKategori] = useState<string>('SEMUA');
  const [selectedOpdDetail, setSelectedOpdDetail] = useState<OpdMonitoringSummary | null>(null);

  // Filter States for Tab 3 (Dokumen Muatan Kinerja)
  const [docYearFilter, setDocYearFilter] = useState<number>(reportingYear());
  const [docsLoadedYear,setDocsLoadedYear]=useState<number | null>(null);
  const [docRetry,setDocRetry]=useState(0);
  const [recordsReady,setRecordsReady]=useState(false);
  const [performanceDocs, setPerformanceDocs] = useState<PerformanceDoc[]>(INITIAL_PERFORMANCE_DOC_STRUCTURE);
  const [selectedViewDoc, setSelectedViewDoc] = useState<PerformanceDoc | null>(null);
  const [activePdfBlobUrl, setActivePdfBlobUrl] = useState<string | null>(null);

  // Edit / Upload Performance Doc Modal State (SUPER ADMIN ONLY)
  const [isDocModalOpen, setIsDocModalOpen] = useState<boolean>(false);
  const [editingDoc, setEditingDoc] = useState<PerformanceDoc | null>(null);
  const [formDocNama, setFormDocNama] = useState<string>('');
  const [formDocDeskripsi, setFormDocDeskripsi] = useState<string>('');
  const [formDocFileName, setFormDocFileName] = useState<string>('');
  const [formDocFileSize, setFormDocFileSize] = useState<string>('');
  const [formDocFileUrl, setFormDocFileUrl] = useState<string>('');

  // PENDING FORM FILTER STATES FOR TAB 4 (IKK) - EXECUTED STRICTLY ON CLICK "CARI"
  const [formFilterTahun, setFormFilterTahun] = useState<string>(String(reportingYear()));
  const [formFilterKategori, setFormFilterKategori] = useState<string>('SEMUA');
  const [formFilterUrusan, setFormFilterUrusan] = useState<string>('SEMUA');
  const [formFilterTriwulan, setFormFilterTriwulan] = useState<string>('SEMUA');

  // APPLIED FILTER STATES (USED FOR FILTERING DATA TABLE)
  const [appliedFilterTahun, setAppliedFilterTahun] = useState<string>(String(reportingYear()));
  const [appliedFilterKategori, setAppliedFilterKategori] = useState<string>('SEMUA');
  const [appliedFilterUrusan, setAppliedFilterUrusan] = useState<string>('SEMUA');
  const [appliedFilterTriwulan, setAppliedFilterTriwulan] = useState<string>('SEMUA');

  // IKK Database State (Single Source of Truth, Synced to LocalStorage)
  const [ikkList, setIkkList] = useState<IkkRecord[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Refresh Analytics trigger token
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);

  // Modal State for CRUD
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingIkk, setEditingIkk] = useState<IkkRecord | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Modal State for Excel Import
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);
  const [isImporting, setIsImporting] = useState<boolean>(false);
  const [importParsedRows, setImportParsedRows] = useState<IkkRecord[]>([]);
  const [importHeaderStatus, setImportHeaderStatus] = useState<'IDLE' | 'VALID' | 'INVALID'>('IDLE');
  const [importFileName, setImportFileName] = useState<string>('');

  // Dropdown Target Selections for Excel Import
  const [importTargetTahun, setImportTargetTahun] = useState<number>(reportingYear());
  const [importTargetKategori, setImportTargetKategori] = useState<string>(KATEGORI_DAN_URUSAN_LPPD[0].kategori_name);
  const [importTargetUrusan, setImportTargetUrusan] = useState<string>(KATEGORI_DAN_URUSAN_LPPD[0].urusan_list[0]);

  // SEARCHABLE DROPDOWN OPD PENGAMPU STATE FOR EXCEL IMPORT MODAL
  const [importTargetOpd, setImportTargetOpd] = useState<string>(LIST_OPD_LPPD[0].name);
  const [opdSearchQuery, setOpdSearchQuery] = useState<string>('');
  const [isOpdDropdownOpen, setIsOpdDropdownOpen] = useState<boolean>(false);

  // SEARCHABLE DROPDOWN OPD PENGAMPU STATE FOR MANUAL FORM CRUD MODAL
  const [formOpdPengampu, setFormOpdPengampu] = useState<string>(LIST_OPD_LPPD[0].name);
  const [formOpdSearchQuery, setFormOpdSearchQuery] = useState<string>('');
  const [isFormOpdDropdownOpen, setIsFormOpdDropdownOpen] = useState<boolean>(false);

  // Form Fields for Manual CRUD
  const [formTahun, setFormTahun] = useState<number>(reportingYear());
  const [formKategori, setFormKategori] = useState<string>(KATEGORI_DAN_URUSAN_LPPD[0].kategori_name);
  const [formUrusan, setFormUrusan] = useState<string>(KATEGORI_DAN_URUSAN_LPPD[0].urusan_list[0]);
  const [formTriwulan, setFormTriwulan] = useState<IkkRecord['triwulan']>('Triwulan IV');
  const [formNoIkk, setFormNoIkk] = useState<string>('');
  const [formNamaIkk, setFormNamaIkk] = useState<string>('');
  const [formParam1Nama, setFormParam1Nama] = useState<string>('');
  const [formParam1Nilai, setFormParam1Nilai] = useState<number>(0);
  const [formParam2Nama, setFormParam2Nama] = useState<string>('');
  const [formParam2Nilai, setFormParam2Nilai] = useState<number>(1);
  const [formSatuan, setFormSatuan] = useState<string>('%');
  const [formDataDukung, setFormDataDukung] = useState<string>('Ada');
  const [formDataDukungUrl, setFormDataDukungUrl] = useState<string>('');
  const [formDataDukungSize, setFormDataDukungSize] = useState<string>('');
  const [formSelectedFile, setFormSelectedFile] = useState<File | null>(null);
  const [formPermasalahan, setFormPermasalahan] = useState<string>('');
  const [formStatusApip, setFormStatusApip] = useState<IkkRecord['statusApip']>('DRAFT');

  // Macro Indicators State & Edit Form States
  const [macroIndicators, setMacroIndicators] = useState<Record<string, MacroIndicatorItem>>(INITIAL_MACRO_INDICATORS);
  const [editingMacro, setEditingMacro] = useState<MacroIndicatorItem | null>(null);
  const [formMacroValues, setFormMacroValues] = useState<Record<string, number | ''>>({});
  const [formMacroTrend, setFormMacroTrend] = useState<string>('');

  // ROLE-BASED ACCESS CONTROL (RBAC) COMPUTATIONS
  const isSuperAdmin = useMemo(() => {
    if (!currentUser) return false;
    return isSuperAdminRole(currentUser.role);
  }, [currentUser]);

  const isAdminOpd = useMemo(() => {
    if (!currentUser) return false;
    return isAdminOpdRole(currentUser.role);
  }, [currentUser]);

  const canAddIkk = useMemo(() => {
    return isSuperAdmin;
  }, [isSuperAdmin]);

  const userAssignedOpd = useMemo(() => {
    return currentUser?.subUnit || currentUser?.institution || '';
  }, [currentUser]);

  const userInitials = useMemo(() => {
    const nameToUse = currentUser?.name || (isSuperAdmin ? 'Super Admin' : 'Admin Perangkat Daerah');
    const parts = nameToUse.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return nameToUse.slice(0, 2).toUpperCase();
  }, [currentUser, isSuperAdmin]);

  const userName = currentUser?.name || (isSuperAdmin ? 'Administrator Super (SETDA)' : 'Operator Perangkat Daerah');
  const userNipDisplay = currentUser?.nip ? `NIP. ${currentUser.nip}` : (currentUser?.email || '');
  const userRoleBadge = currentUser?.role || (isSuperAdmin ? 'SUPER_ADMIN' : 'ADMIN_OPD');
  const userSubUnitDisplay = currentUser?.instansi_opd || currentUser?.subUnit || currentUser?.institution || currentUser?.unit_kerja || (isSuperAdmin ? 'Bagian Tata Pemerintahan - SETDA Kota Bontang' : 'Nama Perangkat Daerah');

  const macroYears = macroWindow();
  const [lockedYears,setLockedYears]=useState<number[]>([]);
  const [periodBusy,setPeriodBusy]=useState(false);
  const [periodReady,setPeriodReady]=useState(false);
  const [saving,setSaving]=useState(false);
  const selectedPeriod = Number(formFilterTahun) || 0;
  const locked = (year:number) => lockedYears.includes(year);

  async function refreshPeriods() {
    try {
      const response=await fetch('/api/lppd/periods',{cache:'no-store'});
      const data=await response.json();
      if(!response.ok || !Array.isArray(data.locked)) throw new Error();
      setLockedYears(data.locked);
      setPeriodReady(true);
    } catch {
      setPeriodReady(false);
    }
  }

  async function changePeriod(action:'copy'|'lock'|'unlock') {
    const year=selectedPeriod;
    const message=action==='copy'
      ? 'Salin struktur IKK '+(year-1)+' ke '+year+'? Nilai, berkas, catatan dan hasil reviu tidak disalin. Baris yang sudah ada tetap utuh.'
      : (action==='lock'?'Kunci':'Buka kunci')+' laporan '+year+' untuk semua OPD?';
    if(periodBusy || !window.confirm(message)) return;
    setPeriodBusy(true);
    try {
      const response=await fetch('/api/lppd/periods',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,year})});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error);
      setLockedYears(data.locked);
      if(action==='copy'){
        await loadLppdRecords();
        setAppliedFilterTahun(String(year));
        setIsIkkFilterApplied(true);
        showToast(data.copied ? data.copied+' baris IKK disalin ke '+year+'.' : 'Tidak ada struktur baru. Periksa tahun sumber dan data tujuan.');
      } else showToast('Tahun '+year+(action==='lock'?' dikunci.':' dibuka.'));
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Perubahan gagal. Silakan coba lagi.');
      await refreshPeriods();
    } finally {setPeriodBusy(false);}
  }

  const canUserEditIkk = (item: IkkRecord) => {
    if (!recordsReady || !periodReady || locked(item.tahun)) return false;
    if (isSuperAdmin) return true; // Super Admin has full edit rights across all OPDs
    if (!currentUser) return false;

    const userSubUnit = (currentUser.subUnit || '').toLowerCase();
    const userInstitution = (currentUser.institution || '').toLowerCase();
    const userRole = (currentUser.role || '').toLowerCase();
    const username = (currentUser.username || '').toLowerCase();
    const userEmail = (currentUser.email || '').toLowerCase();

    const recordOpd = (item.opdPengampu || '').toLowerCase();
    const recordUrusan = (item.urusan || '').toLowerCase();
    const recordKategori = (item.kategoriUrusan || '').toLowerCase();

    const userMatchesExact = (code: string) => {
      const c = code.toLowerCase();
      const regex = new RegExp(`\\b${c}\\b`, 'i');
      return regex.test(userSubUnit) || 
             regex.test(userInstitution) || 
             regex.test(userRole) || 
             regex.test(username) || 
             regex.test(userEmail);
    };

    const recordMatchesExact = (code: string) => {
      const c = code.toLowerCase();
      const regex = new RegExp(`\\b${c}\\b`, 'i');
      return (item.opdId && item.opdId.toLowerCase() === c) || regex.test(recordOpd);
    };

    const userMatches = (...keywords: string[]) => {
      return keywords.some(kw => {
        const k = kw.toLowerCase();
        return userSubUnit.includes(k) || 
               userInstitution.includes(k) || 
               userRole.includes(k) || 
               username.includes(k) || 
               userEmail.includes(k);
      });
    };

    const recordMatches = (...keywords: string[]) => {
      return keywords.some(kw => {
        const k = kw.toLowerCase();
        return recordOpd.includes(k) || 
               recordUrusan.includes(k) || 
               recordKategori.includes(k);
      });
    };

    // 1. DISDIKBUD / Pendidikan & Kebudayaan
    if (userMatches('disdikbud', 'pendidikan', 'kebudayaan')) {
      if (recordMatches('disdikbud', 'pendidikan', 'kebudayaan')) return true;
    }

    // 2. DINKES / Kesehatan
    if (userMatches('dinkes', 'kesehatan')) {
      if (recordMatches('dinkes', 'kesehatan')) return true;
    }

    // 3. PUPR / Pekerjaan Umum & Tata Ruang
    if (userMatches('pupr', 'pekerjaan umum', 'penataan ruang')) {
      if (recordMatches('pupr', 'pekerjaan umum', 'penataan ruang')) return true;
    }

    // 4. DPKPP / Perumahan & Pertanahan (Strict exact equality, never matches DPKP)
    if (userMatchesExact('dpkpp') || userMatches('dpkpp', 'perumahan', 'permukiman', 'pertanahan')) {
      if (recordMatchesExact('dpkpp') || recordMatches('dpkpp', 'perumahan', 'permukiman', 'pertanahan')) return true;
    }

    // 5. BPBD / Kebencanaan
    if (userMatches('bpbd', 'bencana', 'penanggulangan bencana')) {
      if (recordMatches('bpbd', 'bencana', 'penanggulangan bencana')) return true;
    }

    // 6. SATPOL PP / Ketentraman & Ketertiban
    if (userMatches('satpol', 'satpol pp', 'polisi pamong praja', 'ketentraman', 'ketertiban')) {
      if (recordMatches('satpol', 'satpol pp', 'polisi pamong praja', 'ketentraman', 'ketertiban')) return true;
    }

    // 7. DAMKAR / Pemadam Kebakaran
    if (userMatches('damkar', 'pemadam kebakaran', 'penyelamatan')) {
      if (recordMatches('damkar', 'pemadam kebakaran', 'penyelamatan')) return true;
    }

    // 8. DSPM / Dinas Sosial & Pemberdayaan Masyarakat
    if (userMatches('dspm', 'sosial', 'pemberdayaan masyarakat')) {
      if (recordMatches('dspm', 'sosial', 'pemberdayaan masyarakat')) return true;
    }

    // 9. DISNAKER / Tenaga Kerja
    if (userMatches('disnaker', 'tenaga kerja', 'ketenagakerjaan')) {
      if (recordMatches('disnaker', 'tenaga kerja', 'ketenagakerjaan')) return true;
    }

    // 10. DP3AKB / Pemberdayaan Perempuan, Perlindungan Anak & KB
    if (userMatches('dp3akb', 'perempuan', 'anak', 'keluarga berencana')) {
      if (recordMatches('dp3akb', 'perempuan', 'anak', 'keluarga berencana')) return true;
    }

    // 11. DKP3 / Pangan, Perikanan, Pertanian
    if (userMatches('dkp3', 'pangan', 'perikanan', 'pertanian', 'kelautan')) {
      if (recordMatches('dkp3', 'pangan', 'perikanan', 'pertanian', 'kelautan')) return true;
    }

    // 12. DLH / Lingkungan Hidup
    if (userMatches('dlh', 'lingkungan hidup', 'lingkungan')) {
      if (recordMatches('dlh', 'lingkungan hidup', 'lingkungan')) return true;
    }

    // 13. DKPS / Kependudukan & Catatan Sipil
    if (userMatches('dkps', 'kependudukan', 'capil', 'catatan sipil', 'adminduk')) {
      if (recordMatches('dkps', 'kependudukan', 'capil', 'catatan sipil', 'adminduk')) return true;
    }

    // 14. DISHUB / Perhubungan
    if (userMatches('dishub', 'perhubungan')) {
      if (recordMatches('dishub', 'perhubungan')) return true;
    }

    // 15. KOMINFO / Komunikasi & Informatika
    if (userMatches('kominfo', 'komunikasi', 'informatika', 'persandian', 'statistik')) {
      if (recordMatches('kominfo', 'komunikasi', 'informatika', 'persandian', 'statistik')) return true;
    }

    // 16. DKUMPP / Koperasi, UKM, Perindag
    if (userMatches('dkumpp', 'koperasi', 'usaha mikro', 'perindustrian', 'perdagangan')) {
      if (recordMatches('dkumpp', 'koperasi', 'usaha mikro', 'perindustrian', 'perdagangan')) return true;
    }

    // 17. DPMPTSP / Penanaman Modal & Pelayanan Publik
    if (userMatches('dpmptsp', 'penanaman modal', 'pelayanan terpadu', 'ptsp')) {
      if (recordMatches('dpmptsp', 'penanaman modal', 'pelayanan terpadu', 'ptsp')) return true;
    }

    // 18. DISPOPAR / Pemuda, Olahraga, Pariwisata
    if (userMatches('dispopar', 'pemuda', 'olahraga', 'pariwisata')) {
      if (recordMatches('dispopar', 'pemuda', 'olahraga', 'pariwisata')) return true;
    }

    // 19. DPKP / Perpustakaan & Kearsipan
    // Strict guard: Singkatan 'DPKPP' !== 'DPKP'. Pastikan tidak tumpang tindih dengan DPKPP/Perumahan
    const isUserDpkpp = userMatchesExact('dpkpp') || userMatches('dpkpp', 'perumahan', 'permukiman', 'pertanahan');
    const isRecordDpkpp = recordMatchesExact('dpkpp') || recordMatches('dpkpp', 'perumahan', 'permukiman', 'pertanahan');

    if (!isUserDpkpp && (userMatchesExact('dpkp') || userMatches('perpustakaan', 'kearsipan'))) {
      if (!isRecordDpkpp && (recordMatchesExact('dpkp') || recordMatches('perpustakaan', 'kearsipan'))) return true;
    }

    // 20. BAPPERIDA / Perencanaan & Riset
    if (userMatches('bapperida', 'perencanaan', 'penelitian', 'pengembangan', 'riset')) {
      if (recordMatches('bapperida', 'perencanaan', 'penelitian', 'pengembangan', 'riset')) return true;
    }

    // 21. BPKAD / Keuangan & Aset
    if (userMatches('bpkad', 'keuangan', 'aset')) {
      if (recordMatches('bpkad', 'keuangan', 'aset')) return true;
    }

    // 22. BKPSDM / Kepegawaian & Diklat
    if (userMatches('bkpsdm', 'kepegawaian', 'pelatihan', 'pendidikan dan pelatihan')) {
      if (recordMatches('bkpsdm', 'kepegawaian', 'pelatihan', 'pendidikan dan pelatihan')) return true;
    }

    // 23. ITDA / Inspektorat
    if (userMatches('itda', 'inspektorat', 'pengawasan')) {
      if (recordMatches('itda', 'inspektorat', 'pengawasan')) return true;
    }

    // 24. PBJ / Pengadaan Barang Jasa
    if (userMatches('pbj', 'pengadaan')) {
      if (recordMatches('pbj', 'pengadaan')) return true;
    }

    // 25. SETWAN / DPRD
    if (userMatches('setwan', 'dprd', 'perwakilan daerah')) {
      if (recordMatches('setwan', 'dprd', 'perwakilan daerah')) return true;
    }

    // 26. ORG / Bagian Organisasi
    if (userMatches('org', 'organisasi', 'kelembagaan', 'pelayanan publik')) {
      if (recordMatches('org', 'organisasi', 'kelembagaan', 'pelayanan publik')) return true;
    }

    // 27. KECAMATAN
    if (userMatches('bontang utara', 'kecamatan bontang utara')) {
      if (recordMatches('bontang utara', 'kecamatan')) return true;
    }
    if (userMatches('bontang selatan', 'kecamatan bontang selatan')) {
      if (recordMatches('bontang selatan', 'kecamatan')) return true;
    }
    if (userMatches('bontang barat', 'kecamatan bontang barat')) {
      if (recordMatches('bontang barat', 'kecamatan')) return true;
    }
    if (userMatches('kecamatan')) {
      if (recordMatches('kecamatan')) return true;
    }

    // 28. KELURAHAN
    const kelurahanList = [
      'api-api', 'api_api', 'guntung', 'loktuan', 'belimbing', 'gunung elai', 
      'kanaan', 'telihan', 'bontang lestari', 'satimpo', 'tanjung laut', 
      'tanjung laut indah', 'berbas pantai', 'berbas tengah', 'gunung telihan', 'bontang kuala'
    ];
    for (const kel of kelurahanList) {
      if (userMatches(kel)) {
        if (recordMatches(kel, 'kelurahan')) return true;
      }
    }
    if (userMatches('kelurahan')) {
      if (recordMatches('kelurahan')) return true;
    }

    // 29. TKKSD
    if (userMatches('tkksd', 'kerjasama')) {
      if (recordMatches('tkksd', 'kerjasama')) return true;
    }

    // 30. Direct containment fallback
    if (recordOpd && (userSubUnit.includes(recordOpd) || recordOpd.includes(userSubUnit))) return true;
    if (recordOpd && (userInstitution.includes(recordOpd) || recordOpd.includes(userInstitution))) return true;

    return false;
  };

  // Macro Indicator Edit Handlers (Super Admin Only)
  const handleOpenMacroEdit = (item: MacroIndicatorItem) => {
    if (!isSuperAdmin) {
      showToast('⚠️ Hanya Super Admin yang berwenang mengedit Indikator Makro.');
      return;
    }
    setEditingMacro(item);
    const vals: { [year: string]: number } = {};
    item.data.forEach(d => {
      vals[d.year] = d.val;
    });
    setFormMacroValues(vals);
    setFormMacroTrend(item.trend);
  };

  const handleSaveMacroEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin) {
      showToast('⚠️ Akses Ditolak: Hanya Super Admin yang berwenang memperbarui Indikator Makro.');
      return;
    }
    if (!editingMacro) return;
    if (!periodReady || !recordsReady) return showToast('Muat ulang data sebelum menyimpan.');

    // Nilai tahun lama dan tahun terkunci tetap disimpan, kolom kosong tidak menjadi nol.
    const updatedData = [
      ...editingMacro.data.filter(d=>!macroYears.includes(String(d.year)) || locked(Number(d.year))),
      ...macroYears.flatMap(year=>{
        const val=formMacroValues[year];
        return !locked(Number(year)) && typeof val==='number' && Number.isFinite(val) ? [{year,val}] : [];
      })
    ].sort((a,b)=>Number(a.year)-Number(b.year));

    const updatedMacro = {
      ...macroIndicators,
      [editingMacro.key]: {
        ...editingMacro,
        trend: formMacroTrend,
        data: updatedData
      }
    };

    if (saving) return;
    setSaving(true);
    const result=await saveMacroIndicatorsToSupabase(updatedMacro);
    setSaving(false);
    if(!result.success) return showToast('Gagal menyimpan. '+result.error+' Coba lagi.');
    setMacroIndicators(updatedMacro);
    cacheData('otda_lppd_macro_db',updatedMacro);
    showToast('Indikator makro berhasil disimpan.');
    setEditingMacro(null);
  };

  function cacheData(key:string,value:unknown) {
    try { localStorage.setItem(key,JSON.stringify(value)); } catch { /* Data tetap tersedia di server. */ }
  }

  // Dedicated loader for LPPD records with instant state & localStorage synchronization
  const loadLppdRecords = async () => {
    try {
      const { ikk, macro } = await fetchLppdDataFromSupabase();
      const normalized = ikk.map(normalizeIkkOpd);
      setIkkList(normalized);
      setRecordsReady(true);
      cacheData('otda_lppd_ikk_db', normalized);
      if (macro) {
        setMacroIndicators(macro);
        cacheData('otda_lppd_macro_db', macro);
      }
    } catch (err) {
      setRecordsReady(false);
      showToast('Data LPPD gagal dimuat. Muat ulang halaman sebelum melanjutkan.');
    }
  };

  useEffect(() => {
    document.title = 'Modul e-LPPD & Data Kinerja Kunci (IKK) | Setda Bontang';

    async function initAuth() {
      let session = getSimkerdaSession();
      if (!session) {
        session = await getCurrentUserFromSupabase();
      }

      if (!session || !isInternalRole(session.role)) {
        router.push('/login');
        return;
      }
      setCurrentUser(session);

      // URL parameter tab protection & redirect for non-super admins
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const reqTab = params.get('tab');
        if (reqTab) {
          const isSuper = isSuperAdminRole(session.role);
          if (reqTab === 'settings' && !isSuper) {
            router.replace('/otda/lppd');
            setActiveTab('dashboard');
          } else if (['dashboard', 'monitoring', 'dokumen', 'ikk', 'settings'].includes(reqTab)) {
            if (reqTab === 'settings' && !isSuper) {
              setActiveTab('dashboard');
            } else {
              setActiveTab(reqTab as any);
            }
          }
        }
      }

      await refreshPeriods();
      await loadLppdRecords();
    }

    initAuth();

    const handleSync = () => {
      void refreshPeriods();
      loadLppdRecords();
    };
    window.addEventListener('otda_lppd_synced', handleSync);
    window.addEventListener('storage', handleSync);
    window.addEventListener('focus', handleSync);

    return () => {
      window.removeEventListener('otda_lppd_synced', handleSync);
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('focus', handleSync);
    };
  }, [router]);



  // PDF Preview Blob URL cleanup & lifecycle with Authentication & Real File URL fetch support
  useEffect(() => {
    let isMounted = true;
    let createdBlobUrl: string | null = null;

    if (selectedViewDoc) {
      const loadPdfDoc = async () => {
        const targetUrl = await getValidFileUrl(selectedViewDoc.fileUrl || '');
        if (!isMounted) return;

        // Priority 1: Use actual uploaded fileUrl / blobUrl / dataUrl / https URL if provided directly
        if (
          targetUrl && 
          (targetUrl.startsWith('blob:') || targetUrl.startsWith('data:') || targetUrl.startsWith('http://') || targetUrl.startsWith('https://'))
        ) {
          setActivePdfBlobUrl(targetUrl);
          return;
        }

        // Priority 2: Fetch actual PDF file from server endpoint with Bearer authentication token
        const pdfFileUrl = targetUrl || `/uploads/documents/${selectedViewDoc.dokumen}`;
        try {
          const authToken = localStorage.getItem('simkerda_token');
          const res = await fetch(pdfFileUrl, {
            headers: authToken ? { Authorization: 'Bearer ' + authToken } : {}
          });

          if (res.ok) {
            const pdfBlob = await res.blob();
            if (isMounted) {
              createdBlobUrl = URL.createObjectURL(pdfBlob);
              setActivePdfBlobUrl(createdBlobUrl);
              return;
            }
          }
        } catch (err) {
          console.warn('Gagal memuat berkas LPPD', err);
        }
      };

      loadPdfDoc().catch(err => console.warn('Gagal membuka dokumen LPPD', err));
    } else {
      setActivePdfBlobUrl(null);
    }

    return () => {
      isMounted = false;
      if (createdBlobUrl && createdBlobUrl.startsWith('blob:')) {
        URL.revokeObjectURL(createdBlobUrl);
      }
    };
  }, [selectedViewDoc]);

  // Performance Documents Loading & Sync Effect per Year
  useEffect(() => {
    let isMounted = true;
    const loadDocs = async () => {
      const storageKey = `otda_lppd_docs_${docYearFilter}`;
      const localData = localStorage.getItem(storageKey);
      if (localData) {
        try {
          const parsed = JSON.parse(localData);
          if (Array.isArray(parsed) && parsed.length > 0) {
            if (isMounted) setPerformanceDocs(parsed);
            return;
          }
        } catch (e) {
          console.error(e);
        }
      }

      // Supabase Fetch
      const remoteData = await fetchPerformanceDocsFromSupabase(docYearFilter);
      if (remoteData && remoteData.length > 0 && isMounted) {
        setPerformanceDocs(remoteData);
        cacheData(storageKey, remoteData);
        return;
      }

      // Initial clean state if none exists
      if (isMounted) {
        setPerformanceDocs(INITIAL_PERFORMANCE_DOC_STRUCTURE);
      }
    };

    setDocsLoadedYear(null);
    setPerformanceDocs([]);
    loadDocs().then(()=>{if(isMounted) setDocsLoadedYear(docYearFilter);})
      .catch(()=>{if(isMounted) showToast('Dokumen gagal dimuat. Silakan coba lagi.');});
    return () => {
      isMounted = false;
    };
  }, [docYearFilter,docRetry]);

  const handleOpenDocModal = (doc: PerformanceDoc) => {
    if (!isSuperAdmin) {
      showToast('⚠️ Akses Ditolak: Hanya Super Admin yang berwenang mengedit dan mengunggah Dokumen Muatan Kinerja.');
      return;
    }
    setEditingDoc(doc);
    setFormDocNama(doc.nama);
    setFormDocDeskripsi(doc.deskripsi);
    setFormDocFileName(doc.dokumen || '');
    setFormDocFileSize(doc.fileSize || '');
    setFormDocFileUrl(doc.fileUrl || '');
    setIsDocModalOpen(true);
  };

  const handleSaveDocModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin) {
      showToast('⚠️ Akses Ditolak: Hanya Super Admin yang berwenang mengedit dan mengunggah Dokumen Muatan Kinerja.');
      setIsDocModalOpen(false);
      return;
    }
    if (!editingDoc || docsLoadedYear!==docYearFilter) return;

    const hasFile = Boolean(formDocFileName && formDocFileName.trim() !== '');
    const updatedDocs = performanceDocs.map(item => {
      if (item.id === editingDoc.id) {
        return {
          ...item,
          nama: formDocNama,
          deskripsi: formDocDeskripsi,
          dokumen: formDocFileName,
          status: hasFile ? '1 Dokumen' : 'Belum Diunggah',
          fileUrl: formDocFileUrl,
          fileSize: formDocFileSize,
          updatedAt: new Date().toLocaleDateString('id-ID'),
          updatedBy: currentUser?.name || 'Super Admin'
        };
      }
      return item;
    });

    if(saving) return;
    if(!periodReady || locked(docYearFilter)) return showToast('Tahun dikunci atau status belum tersedia.');
    setSaving(true);
    const result=await savePerformanceDocsToSupabase(docYearFilter,updatedDocs);
    setSaving(false);
    if(!result.success) return showToast('Dokumen gagal disimpan. '+result.error+' Coba lagi.');
    setPerformanceDocs(updatedDocs);
    cacheData('otda_lppd_docs_'+docYearFilter,updatedDocs);
    showToast(`✅ Berkas ${formDocNama} berhasil diperbarui!`);
    setIsDocModalOpen(false);
  };

  const handleRemoveDocFile = () => {
    setFormDocFileName('');
    setFormDocFileSize('');
    setFormDocFileUrl('');
    showToast('🗑️ Berkas lampiran berhasil dilepas. Klik Simpan untuk menerapkan.');
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // SEARCHABLE FILTER BY CODE & NAME FOR OPD (EXCEL IMPORT MODAL)
  const filteredOpdListImport = useMemo(() => {
    if (!opdSearchQuery.trim()) return LIST_OPD_LPPD;
    const q = opdSearchQuery.toLowerCase().trim();
    return LIST_OPD_LPPD.filter(opd => 
      opd.code.toLowerCase().includes(q) ||
      opd.name.toLowerCase().includes(q) ||
      opd.id.toLowerCase().includes(q)
    );
  }, [opdSearchQuery]);

  // SEARCHABLE FILTER BY CODE & NAME FOR OPD (MANUAL FORM CRUD MODAL)
  const filteredOpdListForm = useMemo(() => {
    if (!formOpdSearchQuery.trim()) return LIST_OPD_LPPD;
    const q = formOpdSearchQuery.toLowerCase().trim();
    return LIST_OPD_LPPD.filter(opd => 
      opd.code.toLowerCase().includes(q) ||
      opd.name.toLowerCase().includes(q) ||
      opd.id.toLowerCase().includes(q)
    );
  }, [formOpdSearchQuery]);

  // EXPLICIT FILTERED IKK LIST FOR TAB 4 (SORTED ASCENDING WITH NATURAL SORT HELPER)
  const [isIkkFilterApplied, setIsIkkFilterApplied] = useState<boolean>(false);

  const filteredIkkList = useMemo(() => {
    if (!isIkkFilterApplied) return [];
    const list = ikkList.filter((item) => {
      if (appliedFilterTahun !== 'SEMUA' && item.tahun.toString() !== appliedFilterTahun) return false;
      if (appliedFilterKategori !== 'SEMUA' && item.kategoriUrusan !== appliedFilterKategori) return false;
      if (appliedFilterUrusan !== 'SEMUA' && item.urusan !== appliedFilterUrusan) return false;
      if (appliedFilterTriwulan !== 'SEMUA' && normalizeTriwulan(item.triwulan) !== normalizeTriwulan(appliedFilterTriwulan)) return false;
      return true;
    });

    return [...list].sort(naturalCompareNoIkk);
  }, [ikkList, appliedFilterTahun, appliedFilterKategori, appliedFilterUrusan, appliedFilterTriwulan, isIkkFilterApplied]);

  // 📌 DYNAMIC & REAL-TIME AGGREGATION COMPUTATION FOR MONITORING TAB 2
  function exportIkk() {
    const rows=filteredIkkList.map(r=>{
      const empty=r.statusApip==='BELUM ISI DATA';
      return {Tahun:r.tahun,Triwulan:r.triwulan,OPD:r.opdPengampu,'Kategori Urusan':r.kategoriUrusan,
        Urusan:r.urusan,'No IKK':r.noIkk,IKK:r.namaIkk,'Definisi Parameter Pembilang':r.param1Nama,
        'Nilai Pembilang':empty?'':r.param1Nilai,'Definisi Parameter Penyebut':r.param2Nama,
        'Nilai Penyebut':empty?'':r.param2Nilai,Capaian:empty?'':r.capaianPercent,Satuan:r.satuan,
        Permasalahan:r.permasalahan,'Status Reviu APIP':r.statusApip};
    });
    const wb=XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rows),'IKK');
    XLSX.writeFile(wb,'IKK-'+appliedFilterTahun+'.xlsx');
  }

  const filteredIkkForMonitoring = useMemo(() => {
    return ikkList.filter((item) => {
      if (monYear !== 'SEMUA' && item.tahun.toString() !== monYear) return false;
      if (monTriwulan !== 'SEMUA' && normalizeTriwulan(item.triwulan) !== normalizeTriwulan(monTriwulan)) return false;
      if (monKategori !== 'SEMUA' && item.kategoriUrusan !== monKategori) return false;
      return true;
    });
  }, [ikkList, monYear, monTriwulan, monKategori, refreshTrigger]);

  // 1. DYNAMIC SUMMARY STAT CARDS METRICS
  const monitoringSummaryMetrics = useMemo(() => {
    const totalTarget = filteredIkkForMonitoring.length;
    let terisiNilai = 0;
    let uploadedPdf = 0;
    let apipApproved = 0;

    filteredIkkForMonitoring.forEach(item => {
      // Nilai Terisi check: P1 & P2 parameter valid and not zero
      if (item.param1Nilai !== undefined && item.param1Nilai !== null && (item.param1Nilai > 0 || item.param2Nilai > 0)) {
        terisiNilai++;
      }
      // Upload PDF check
      if (item.dataDukung && item.dataDukung.includes('Ada')) {
        uploadedPdf++;
      }
      // APIP Approved check
      if (item.statusApip === 'DISETUJUI') {
        apipApproved++;
      }
    });

    const percentTerisi = totalTarget > 0 ? Number(((terisiNilai / totalTarget) * 100).toFixed(1)) : 0;
    const percentUploaded = totalTarget > 0 ? Number(((uploadedPdf / totalTarget) * 100).toFixed(1)) : 0;
    const percentApproved = totalTarget > 0 ? Number(((apipApproved / totalTarget) * 100).toFixed(1)) : 0;

    return {
      totalTarget,
      terisiNilai,
      percentTerisi,
      uploadedPdf,
      percentUploaded,
      apipApproved,
      percentApproved
    };
  }, [filteredIkkForMonitoring]);

  // 2. DYNAMIC PROGRESS BAR PER KATEGORI URUSAN
  const categoryProgressMetrics = useMemo(() => {
    return KATEGORI_DAN_URUSAN_LPPD.map(cat => {
      const categoryItems = filteredIkkForMonitoring.filter(item => 
        item.kategoriUrusan.toLowerCase() === cat.kategori_name.toLowerCase() ||
        item.kategoriUrusan.toLowerCase().includes(cat.kategori_id.replace('_', ' '))
      );

      const total = categoryItems.length;
      let terisi = 0;
      let uploaded = 0;

      categoryItems.forEach(item => {
        if (item.param1Nilai !== undefined && item.param1Nilai !== null && (item.param1Nilai > 0 || item.param2Nilai > 0)) {
          terisi++;
        }
        if (item.dataDukung && item.dataDukung.includes('Ada')) {
          uploaded++;
        }
      });

      const percentNilai = total > 0 ? Number(((terisi / total) * 100).toFixed(0)) : 0;
      const percentDoc = total > 0 ? Number(((uploaded / total) * 100).toFixed(0)) : 0;

      return {
        ...cat,
        total,
        terisi,
        uploaded,
        percentNilai,
        percentDoc
      };
    });
  }, [filteredIkkForMonitoring]);

  // 3. DYNAMIC OPD REKAPITULASI MONITORING AGGREGATION TABLE
  const dynamicOpdMonitoringList = useMemo(() => {
    return LIST_OPD_LPPD.map(opd => {
      const opdIkkList = filteredIkkForMonitoring.filter(item => 
        isIkkMatchingOpd(item, opd)
      );

      const totalIkk = opdIkkList.length;
      let nilaiTerisi = 0;
      let dataDukungUploaded = 0;
      let approvedCount = 0;

      const ikkItems = opdIkkList.map(item => {
        const isNilaiTerisi = item.param1Nilai !== undefined && item.param1Nilai !== null && (item.param1Nilai > 0 || item.param2Nilai > 0);
        const isDataDukungUploaded = Boolean(item.dataDukung && item.dataDukung.includes('Ada'));
        
        if (isNilaiTerisi) nilaiTerisi++;
        if (isDataDukungUploaded) dataDukungUploaded++;
        if (item.statusApip === 'DISETUJUI') approvedCount++;

        return {
          noIkk: item.noIkk,
          namaIkk: item.namaIkk,
          isNilaiTerisi,
          isDataDukungUploaded,
          statusApip: item.statusApip
        };
      });

      const belumLengkap = totalIkk - nilaiTerisi;
      const progresPercent = totalIkk > 0 ? Number(((nilaiTerisi / totalIkk) * 100).toFixed(1)) : 0;

      let statusApip: OpdMonitoringSummary['statusApip'] = 'BELUM ISI DATA';
      if (totalIkk === 0) statusApip = 'BELUM ISI DATA';
      else if (approvedCount === totalIkk && totalIkk > 0) statusApip = 'DISETUJUI';
      else if (nilaiTerisi > 0 && dataDukungUploaded > 0) statusApip = 'DALAM REVIEW';
      else if (nilaiTerisi > 0) statusApip = 'DRAFT';

      return {
        id: opd.id,
        namaOpd: opd.name,
        totalIkk,
        nilaiTerisi,
        dataDukungUploaded,
        belumLengkap,
        progresPercent,
        statusApip,
        ikkItems
      };
    });
  }, [filteredIkkForMonitoring]);

  // 4. DYNAMIC OPD RANKING SORTED DESCENDING BY PROGRES PERCENTAGE
  const sortedOpdRankingList = useMemo(() => {
    return [...dynamicOpdMonitoringList].sort((a, b) => {
      if (b.progresPercent !== a.progresPercent) {
        return b.progresPercent - a.progresPercent;
      }
      return b.totalIkk - a.totalIkk;
    });
  }, [dynamicOpdMonitoringList]);

  // Execute Filter search strictly upon clicking "Cari" button
  const handleApplyFilter = () => {
    setAppliedFilterTahun(formFilterTahun);
    setAppliedFilterKategori(formFilterKategori);
    setAppliedFilterUrusan(formFilterUrusan);
    setAppliedFilterTriwulan(formFilterTriwulan);
    setIsIkkFilterApplied(true);
    showToast('🔍 Filter Data IKK Berhasil Diterapkan!');
  };

  // Reset Filter & Clear Table Matrix
  const handleResetFilter = () => {
    setFormFilterTahun(String(reportingYear()));
    setFormFilterKategori('SEMUA');
    setFormFilterUrusan('SEMUA');
    setFormFilterTriwulan('SEMUA');

    setAppliedFilterTahun(String(reportingYear()));
    setAppliedFilterKategori('SEMUA');
    setAppliedFilterUrusan('SEMUA');
    setAppliedFilterTriwulan('SEMUA');
    setIsIkkFilterApplied(false);
    showToast('🔄 Filter Direset & Tabel Matrix Dikosongkan');
  };

  // Download Excel Template
  const handleDownloadTemplateExcel = () => {
    const headers = [[
      'No IKK', 
      'IKK', 
      'Definisi Parameter Pembilang', 
      'Definisi Parameter Penyebut', 
      'Nilai Pembilang', 
      'Nilai Penyebut', 
      'Capaian', 
      'Satuan', 
      'Data Dukung', 
      'Permasalahan', 
      'Diperbarui', 
      'Status Reviu APIP'
    ]];

    const ws = XLSX.utils.aoa_to_sheet(headers);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Data IKK Outcome Kinerja');

    XLSX.writeFile(wb, 'Template_Impor_IKK_LPPD_Kota_Bontang.xlsx');
    showToast('📄 Berkas Template Excel IKK Berhasil Diunduh!');
  };

  // Process Excel File Upload & Parse
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportFileName(file.name);
    const reader = new FileReader();

    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsName = wb.SheetNames[0];
        const ws = wb.Sheets[wsName];
        const rawJson: any[] = XLSX.utils.sheet_to_json(ws, { defval: '' });

        if (rawJson.length === 0) {
          setImportHeaderStatus('INVALID');
          showToast('⚠️ File Excel kosong atau format tidak sesuai!');
          return;
        }

        // Validate Header Keys
        if(rawJson.some(row=>Object.entries(row).some(([k,v])=>k.trim().toLowerCase()==='tahun' && v!=='' && Number(v)!==importTargetTahun))){
          setImportParsedRows([]);
          setImportHeaderStatus('INVALID');
          return showToast('Tahun di Excel berbeda dari tahun tujuan. Periksa berkas.');
        }
        const firstRow = rawJson[0];
        const keys = Object.keys(firstRow).map(k => k.trim().toLowerCase());
        const isValidHeader = keys.some(k => k.includes('no ikk') || k.includes('ikk'));

        if (!isValidHeader) {
          setImportHeaderStatus('INVALID');
          showToast('🔴 Header Kolom Excel Tidak Sesuai Format Template!');
          return;
        }

        // Parse rows
        const todayStr = new Date().toISOString().split('T')[0];
        const targetOpdObj = LIST_OPD_LPPD.find(o => o.name === importTargetOpd || o.id === importTargetOpd || o.code === importTargetOpd);
        const parsedRecords: (IkkRecord & { hasExplicitTw?: boolean })[] = rawJson.map((row: any, idx: number) => {
          const noIkk = cleanExcelText(row['No IKK'] || row['noIkk'] || row['NO IKK'] || row['No_IKK'] || row['Kode IKK'] || row['Kode_IKK']) || `1.0${idx + 1}`;
          const namaIkk = cleanExcelText(row['IKK'] || row['namaIkk'] || row['Indikator'] || row['Nama IKK'] || row['Nama_IKK'] || row['Indikator LPPD']) || `Indikator LPPD ${idx + 1}`;
          const p1Nama = cleanExcelText(row['Definisi Parameter Pembilang'] || row['param1Nama'] || row['Parameter 1'] || row['Pembilang']);
          const p1Nilai = cleanExcelNumber(row['Nilai Pembilang'] || row['param1Nilai'] || row['P1'] || row['Nilai P1']);
          const p2Nama = cleanExcelText(row['Definisi Parameter Penyebut'] || row['param2Nama'] || row['Parameter 2'] || row['Penyebut']);
          const p2Nilai = cleanExcelNumber(row['Nilai Penyebut'] || row['param2Nilai'] || row['P2'] || row['Nilai P2']);
          
          const rawCapaianVal = (row['Capaian'] !== undefined && row['Capaian'] !== '') ? row['Capaian'] : (row['capaianPercent'] !== undefined ? row['capaianPercent'] : null);
          const calculatedCapaian = computeSafeCapaian(p1Nilai, p2Nilai, rawCapaianVal);

          const satuan = cleanExcelText(row['Satuan']) || '%';
          const dataDukung = cleanExcelText(row['Data Dukung'] || row['dataDukung'] || row['Bukti Dukung']);
          const permasalahan = cleanExcelText(row['Permasalahan'] || row['permasalahan'] || row['Kendala']);
          const statusApipRaw = cleanExcelText(row['Status Reviu APIP'] || row['Status Review APIP'] || row['statusApip'] || 'DRAFT').toUpperCase();

          let statusApip: IkkRecord['statusApip'] = 'DRAFT';
          if (statusApipRaw==='BELUM ISI DATA') statusApip='BELUM ISI DATA';
          else if (statusApipRaw.includes('SETUJU') || statusApipRaw.includes('APPROVED')) statusApip = 'DISETUJUI';
          else if (statusApipRaw.includes('DALAM')) statusApip = 'DALAM REVIEW';
          else if (statusApipRaw.includes('AJUKAN')) statusApip = 'DIAJUKAN REVIEW';
          else if (statusApipRaw.includes('KEMBALI')) statusApip = 'DIKEMBALIKAN';

          const rawTwVal = row['Triwulan'] || row['triwulan'] || row['Periode'] || row['TW'] || row['Triwulan_Target'] || row['Triwulan Target'] || row['Periode Triwulan'];
          const hasTwColumn = rawTwVal !== undefined && String(rawTwVal).trim() !== '' && String(rawTwVal).trim() !== '-';
          const detectedTw = hasTwColumn ? normalizeTriwulan(rawTwVal) : null;

          return normalizeIkkOpd({
            id: `ikk-import-${Date.now()}-${idx}`,
            tahun: importTargetTahun,
            kategoriUrusan: importTargetKategori,
            urusan: importTargetUrusan,
            triwulan: detectedTw || 'Triwulan I',
            hasExplicitTw: hasTwColumn,
            noIkk,
            namaIkk,
            param1Nama: p1Nama,
            param1Nilai: p1Nilai,
            param2Nama: p2Nama,
            param2Nilai: p2Nilai,
            capaianPercent: calculatedCapaian,
            satuan,
            dataDukung,
            permasalahan,
            diperbarui: todayStr,
            statusApip,
            opdPengampu: targetOpdObj ? targetOpdObj.name : importTargetOpd,
            opdId: targetOpdObj ? targetOpdObj.id : undefined,
            orderIndex: idx
          });
        });

        setImportParsedRows(parsedRecords);
        setImportHeaderStatus('VALID');
        showToast(`🟢 Berhasil Membaca ${parsedRecords.length} Baris Data IKK dari Excel!`);
      } catch (err) {
        console.error('Error reading excel file', err);
        setImportHeaderStatus('INVALID');
        showToast('🔴 Gagal Membaca File Excel!');
      }
    };

    reader.readAsBinaryString(file);
  };

  // Impor hanya triwulan yang disebutkan, atau empat triwulan untuk templat tanpa periode.
  const handleProcessImport = async () => {
    if (importParsedRows.length === 0 || importHeaderStatus !== 'VALID') {
      alert('Tidak ada data IKK valid untuk diimpor!');
      return;
    }

    if(!periodReady || locked(importTargetTahun)) return showToast('Tahun tujuan dikunci atau belum tersedia.');
    setIsImporting(true);

    try {
      const triwulanList: IkkRecord['triwulan'][] = [
        'Triwulan I',
        'Triwulan II',
        'Triwulan III',
        'Triwulan IV'
      ];

      // 1. Group / Extract distinct Master IKK definitions by noIkk
      const distinctIkkMap = new Map<string, IkkRecord & { hasExplicitTw?: boolean }>();
      importParsedRows.forEach((row, idx) => {
        const cleanNo = row.noIkk.trim().toLowerCase();
        if (!distinctIkkMap.has(cleanNo)) {
          distinctIkkMap.set(cleanNo, { ...row, orderIndex: row.orderIndex !== undefined ? row.orderIndex : idx });
        }
      });

      // 2. Map of explicit rows in Excel that specifically target a single triwulan
      const explicitRowMap = new Map<string, IkkRecord>();
      importParsedRows.forEach((row) => {
        if (row.hasExplicitTw && row.triwulan) {
          const cleanNo = row.noIkk.trim().toLowerCase();
          const normTw = normalizeTriwulan(row.triwulan);
          const key = `${cleanNo}__${normTw}`;
          explicitRowMap.set(key, row);
        }
      });

      const hasExplicitPerTw = importParsedRows.some((r: any) => Boolean((r as any).hasExplicitTw));

      const targetOpdObj = LIST_OPD_LPPD.find(o => o.name === importTargetOpd || o.id === importTargetOpd || o.code === importTargetOpd);
      const chosenOpdName = targetOpdObj ? targetOpdObj.name : importTargetOpd;
      const chosenOpdId = targetOpdObj ? targetOpdObj.id : undefined;

      if (hasExplicitPerTw && explicitRowMap.size!==importParsedRows.length)
        return showToast('Periksa triwulan kosong atau kode IKK ganda pada triwulan yang sama.');
      if (!hasExplicitPerTw && distinctIkkMap.size!==importParsedRows.length)
        return showToast('Kode IKK ganda. Lengkapi kolom Triwulan.');
      if (importParsedRows.some(row=>row.tahun!==importTargetTahun))
        return showToast('Pilih ulang Excel untuk tahun tujuan.');
      const replicatedRecords: IkkRecord[] = [];
      distinctIkkMap.forEach((masterRec, cleanNo) => {
        triwulanList.forEach((tw) => {
          const explicitKey = `${cleanNo}__${tw}`;
          const hasExplicit = explicitRowMap.has(explicitKey);
          if (hasExplicitPerTw && !hasExplicit) return;
          const sourceRow = hasExplicit ? explicitRowMap.get(explicitKey)! : masterRec;

          const cleanOpdTag = (chosenOpdId || (importTargetOpd || '')).replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
          const cleanNoTag = cleanNo.replace(/[^a-zA-Z0-9._-]/g, '_');
          const deterministicId = `ikk-${importTargetTahun}-${tw.replace(/\s+/g, '')}-${cleanNoTag}-${cleanOpdTag}`;

          const p1Val = sourceRow.param1Nilai;
          const p2Val = sourceRow.param2Nilai;
          const capVal = computeSafeCapaian(p1Val,p2Val,sourceRow.capaianPercent);
          const stApip = sourceRow.statusApip;
          const previous = ikkList.find(r=>r.tahun===importTargetTahun && r.triwulan===tw &&
            r.noIkk.trim().toLowerCase()===cleanNo && r.opdPengampu===chosenOpdName);

          replicatedRecords.push(normalizeIkkOpd({
            ...sourceRow,
            id: deterministicId,
            tahun: importTargetTahun,
            kategoriUrusan: importTargetKategori,
            urusan: importTargetUrusan,
            triwulan: tw,
            noIkk: masterRec.noIkk,
            namaIkk: masterRec.namaIkk,
            param1Nama: masterRec.param1Nama,
            param1Nilai: p1Val,
            param2Nama: masterRec.param2Nama,
            param2Nilai: p2Val,
            capaianPercent: capVal,
            satuan: masterRec.satuan || '%',
            dataDukung: previous?.dataDukung || sourceRow.dataDukung,
            dataDukungUrl: previous?.dataDukungUrl || sourceRow.dataDukungUrl,
            permasalahan: sourceRow.permasalahan,
            statusApip: stApip,
            opdPengampu: chosenOpdName,
            opdId: chosenOpdId,
            orderIndex: masterRec.orderIndex
          }));
        });
      });

      const result = await batchUpsertIkkRecordsToSupabase(replicatedRecords);

      if (!result.success) {
        showToast(`❌ Gagal mengimpor ke database: ${result.error || 'Terjadi kesalahan saat batch insert'}`);
        return;
      }

      // Update local state and localStorage ONLY after successful Supabase batch upsert
      setIsIkkFilterApplied(true);
      setFormFilterTahun(String(importTargetTahun));
      setAppliedFilterTahun(String(importTargetTahun));
      await loadLppdRecords();

      showToast(
        `✨ Berhasil mengimpor ${distinctIkkMap.size} Indikator IKK untuk OPD ${importTargetOpd} (Total ${replicatedRecords.length} Data Lengkap)!`
      );
      setIsImportModalOpen(false);
      setImportParsedRows([]);
      setImportHeaderStatus('IDLE');
    } catch (err: any) {
      console.error('Error during import processing:', err);
      showToast(`❌ Terjadi kesalahan saat mengimpor data: ${err?.message || 'Error tidak diketahui'}`);
    } finally {
      setIsImporting(false);
    }
  };

  // Open Create Modal (SUPER ADMIN ONLY)
  const handleOpenCreateModal = () => {
    if (!isSuperAdmin) {
      showToast('⚠️ Akses Ditolak: Hanya Super Admin yang berwenang menambah Data IKK baru.');
      return;
    }
    setEditingIkk(null);
    setFormTahun(selectedPeriod);
    const defaultCat = KATEGORI_DAN_URUSAN_LPPD[0].kategori_name;
    const defaultUrusan = KATEGORI_DAN_URUSAN_LPPD[0].urusan_list[0];
    setFormKategori(defaultCat);
    setFormUrusan(defaultUrusan);
    setFormOpdPengampu(LIST_OPD_LPPD[0].name);
    setFormTriwulan('Triwulan IV');
    setFormNoIkk('');
    setFormNamaIkk('');
    setFormParam1Nama('');
    setFormParam1Nilai(0);
    setFormParam2Nama('');
    setFormParam2Nilai(1);
    setFormSatuan('%');
    setFormDataDukung('Belum Upload');
    setFormDataDukungUrl('');
    setFormDataDukungSize('');
    setFormSelectedFile(null);
    setFormPermasalahan('');
    setFormStatusApip('DRAFT');
    setIsModalOpen(true);
  };

  // Open Edit Modal (Super Admin or Authorized OPD)
  const handleOpenEditModal = (item: IkkRecord) => {
    if (!canUserEditIkk(item)) {
      showToast('⚠️ Akses Ditolak: Anda hanya berwenang mengisi data IKK untuk OPD/unit kerja Anda.');
      return;
    }
    setEditingIkk(item);
    setFormTahun(item.tahun);
    setFormKategori(item.kategoriUrusan);
    setFormUrusan(item.urusan);
    setFormOpdPengampu(item.opdPengampu || LIST_OPD_LPPD[0].name);
    setFormTriwulan(item.triwulan);
    setFormNoIkk(item.noIkk);
    setFormNamaIkk(item.namaIkk);
    setFormParam1Nama(item.param1Nama);
    setFormParam1Nilai(item.param1Nilai);
    setFormParam2Nama(item.param2Nama);
    setFormParam2Nilai(item.param2Nilai);
    setFormSatuan(item.satuan);
    setFormDataDukung(item.dataDukung || 'Belum Upload');
    setFormDataDukungUrl(item.dataDukungUrl || '');
    setFormDataDukungSize('');
    setFormSelectedFile(null);
    setFormPermasalahan(item.permasalahan);
    setFormStatusApip(item.statusApip);
    setIsModalOpen(true);
  };

  // Submit Form CRUD
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if(saving) return;
    if(!periodReady || locked(formTahun)) return showToast('Tahun dikunci atau status belum tersedia.');
    if (!editingIkk && !isSuperAdmin) {
      showToast('⚠️ Akses Ditolak: Hanya Super Admin yang berwenang menambah Data IKK baru.');
      setIsModalOpen(false);
      return;
    }

    if (editingIkk && !canUserEditIkk(editingIkk)) {
      showToast('⚠️ Akses Ditolak: Anda tidak memiliki hak akses mengubah IKK OPD ini.');
      setIsModalOpen(false);
      return;
    }

    if (!formNamaIkk.trim()) {
      alert('Mohon isi Judul/Deskripsi IKK!');
      return;
    }

    setSaving(true);
    try {
    const calculatedPercent = computeSafeCapaian(formParam1Nilai, formParam2Nilai);
    const todayStr = new Date().toISOString().split('T')[0];

    // Upload selected file to Supabase Storage if user selected a new file
    let finalDataDukungUrl = formDataDukungUrl;
    if (formSelectedFile) {
      try {
        const sanitizedName = formSelectedFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const filePath = `data-dukung/${formTahun}/${Date.now()}_${sanitizedName}`;
        
        const bucket = supabase.storage.from('otda_lppd_files');
        const { error } = await bucket.upload(filePath, formSelectedFile, { upsert: true });
        if (error) throw error;
        const { data } = await bucket.createSignedUrl(filePath, 900);
        if (!data?.signedUrl) throw new Error('URL berkas tidak tersedia.');
        finalDataDukungUrl = data.signedUrl;
      } catch {
        showToast('Unggah gagal. Periksa format, ukuran, dan koneksi sebelum menyimpan lagi.');
        return;
      }
    }

    const targetOpdObj = LIST_OPD_LPPD.find(o => o.name === formOpdPengampu || o.id === formOpdPengampu || o.code === formOpdPengampu);
    const chosenOpdName = targetOpdObj ? targetOpdObj.name : formOpdPengampu;
    const chosenOpdId = targetOpdObj ? targetOpdObj.id : undefined;

    if (editingIkk) {
      // Pastikan statusApip untuk non-superadmin (ADMIN_OPD) mempertahankan status yang ada dan tidak ter-reset
      const preservedStatusApip = isSuperAdmin 
        ? formStatusApip 
        : (editingIkk.statusApip==='BELUM ISI DATA' ? 'DRAFT' : editingIkk.statusApip || 'DRAFT');

      const updatedRec: IkkRecord = normalizeIkkOpd({
        ...editingIkk,
        tahun: isSuperAdmin ? formTahun : editingIkk.tahun,
        kategoriUrusan: isSuperAdmin ? formKategori : editingIkk.kategoriUrusan,
        urusan: isSuperAdmin ? formUrusan : editingIkk.urusan,
        opdPengampu: isSuperAdmin ? chosenOpdName : editingIkk.opdPengampu,
        opdId: isSuperAdmin ? chosenOpdId : editingIkk.opdId,
        triwulan: isSuperAdmin ? formTriwulan : editingIkk.triwulan,
        noIkk: isSuperAdmin ? formNoIkk : editingIkk.noIkk,
        namaIkk: isSuperAdmin ? formNamaIkk : editingIkk.namaIkk,
        param1Nama: formParam1Nama,
        param1Nilai: formParam1Nilai,
        param2Nama: formParam2Nama,
        param2Nilai: formParam2Nilai,
        capaianPercent: calculatedPercent,
        satuan: formSatuan,
        dataDukung: formDataDukung,
        dataDukungUrl: finalDataDukungUrl,
        permasalahan: formPermasalahan,
        statusApip: preservedStatusApip,
        diperbarui: todayStr
      });

      const res = await saveIkkRecordToSupabase(updatedRec,true);
      if(!res.success) return showToast('Gagal menyimpan. '+res.error+' Coba lagi.');
    } else {
      const newRec: IkkRecord = normalizeIkkOpd({
        id: `ikk-${Date.now()}`,
        tahun: formTahun,
        kategoriUrusan: formKategori,
        urusan: formUrusan,
        opdPengampu: chosenOpdName,
        opdId: chosenOpdId,
        triwulan: formTriwulan,
        noIkk: formNoIkk,
        namaIkk: formNamaIkk,
        param1Nama: formParam1Nama,
        param1Nilai: formParam1Nilai,
        param2Nama: formParam2Nama,
        param2Nilai: formParam2Nilai,
        capaianPercent: calculatedPercent,
        satuan: formSatuan,
        dataDukung: formDataDukung,
        dataDukungUrl: finalDataDukungUrl,
        permasalahan: formPermasalahan,
        statusApip: isSuperAdmin ? formStatusApip : 'DRAFT',
        diperbarui: todayStr
      });

      const res = await saveIkkRecordToSupabase(newRec,false);
      if(!res.success) return showToast('Gagal menyimpan. '+res.error+' Coba lagi.');
    }
    showToast('Data IKK berhasil disimpan.');
    setFormSelectedFile(null);
    setIsModalOpen(false);
    await loadLppdRecords();
    } catch {showToast('Penyimpanan gagal. Periksa koneksi dan coba lagi.');}
    finally {setSaving(false);}
  };

  const handleDeleteIkk = async (id: string) => {
    if (!isSuperAdmin) {
      showToast('⚠️ Akses Ditolak: Hanya Super Admin yang berwenang menghapus Data IKK.');
      setDeleteConfirmId(null);
      return;
    }
    const res = await deleteIkkRecordFromSupabase(id);
    if(res.success) setDeleteConfirmId(null);
    await loadLppdRecords();

    if (!res.success) {
      showToast(`⚠️ Gagal menghapus dari database: ${res.error || 'Kesalahan server'}`);
    } else {
      showToast('🗑️ Data IKK Berhasil Dihapus dari Supabase!');
    }
  };

  // Helper for Status APIP Badge rendering
  const renderApipBadge = (status: string) => {
    switch (status) {
      case 'DISETUJUI':
        return <span className="px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-extrabold text-[10px] rounded-full flex items-center gap-1 w-fit justify-center"><CheckCircle2 className="w-3 h-3 text-emerald-400" /> DISETUJUI</span>;
      case 'DALAM REVIEW':
        return <span className="px-2.5 py-0.5 bg-amber-500/20 text-amber-300 border border-amber-500/40 font-extrabold text-[10px] rounded-full flex items-center gap-1 w-fit justify-center"><Clock className="w-3 h-3 text-amber-400" /> DALAM REVIEW</span>;
      case 'DIAJUKAN REVIEW':
        return <span className="px-2.5 py-0.5 bg-sky-500/20 text-sky-300 border border-sky-500/40 font-extrabold text-[10px] rounded-full flex items-center gap-1 w-fit justify-center"><FileCheck className="w-3 h-3 text-sky-400" /> DIAJUKAN REVIEW</span>;
      case 'DIKEMBALIKAN':
        return <span className="px-2.5 py-0.5 bg-red-500/20 text-red-300 border border-red-500/40 font-extrabold text-[10px] rounded-full flex items-center gap-1 w-fit justify-center"><AlertTriangle className="w-3 h-3 text-red-400" /> DIKEMBALIKAN</span>;
      case 'DRAFT':
        return <span className="px-2.5 py-0.5 bg-slate-500/20 text-slate-300 border border-slate-500/40 font-bold text-[10px] rounded-full flex items-center gap-1 w-fit justify-center">DRAFT</span>;
      default:
        return <span className="px-2.5 py-0.5 bg-[#071526] text-slate-400 border border-white/10 font-bold text-[10px] rounded-full flex items-center gap-1 w-fit justify-center">BELUM ISI DATA</span>;
    }
  };

  return (
    <div 
      className="min-h-screen bg-[#0B132B] text-white flex flex-col selection:bg-[#D4AF37] selection:text-[#0A2540] relative overflow-x-clip bg-pattern-grid"
      style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}
    >
      
      {/* Toast Notification */}
      {toastMsg && (
        <div role="status" className="fixed top-20 right-6 z-[9999] bg-[#D4AF37] text-[#0A2540] font-extrabold text-xs px-5 py-3.5 rounded-2xl shadow-2xl border-2 border-amber-300 animate-fadeIn flex items-center gap-2">
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Main Navbar Header */}
      <SimkerdaNavbar />

      {/* Full-Width Layout: Sidebar Attached to Left Edge */}
      <div className="flex flex-1 min-h-screen w-full relative z-10">
        
        {/* ====================================================================== */}
        {/* 1. SIDEBAR KIRI SIMKERDA THEME PANEL (~270px) MENEMPEL PRESI S KIRI   */}
        {/* ====================================================================== */}
        <aside 
          className={`shrink-0 transition-all duration-300 bg-[#070D1E] border-r border-slate-800/80 sticky top-0 h-screen flex flex-col ${
            isSidebarCollapsed ? 'w-20' : 'w-[270px]'
          }`}
        >
          {/* Header Sidebar Collapse Toggle */}
          <div className={`flex items-center ${isSidebarCollapsed ? 'justify-center py-2' : 'justify-end px-3 py-2'} border-b border-slate-800/60`}>
            <button 
              type="button"
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition"
              title={isSidebarCollapsed ? "Buka Sidebar" : "Tutup Sidebar"}
            >
              <ChevronLeft className={`w-4 h-4 transition-transform ${isSidebarCollapsed ? 'rotate-180' : ''}`} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar px-3 pt-3 pb-4 space-y-4">

            {/* GROUP NAVIGATION MENUS */}
            <div className="space-y-4">
              
              {/* Group 1: BERANDA */}
              <div className="space-y-1.5">
                {!isSidebarCollapsed && (
                  <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase px-3 mb-1 block">
                    BERANDA
                  </span>
                )}
                <button
                  onClick={() => setActiveTab('dashboard')}
                  className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-bold text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                    activeTab === 'dashboard'
                      ? 'bg-gradient-to-r from-[#F59E0B] via-amber-400 to-[#F59E0B] text-[#0A2540] font-extrabold shadow-lg scale-[1.02]'
                      : 'bg-[#071526] text-slate-300 hover:text-white border border-white/10 hover:border-[#D4AF37]/40'
                  }`}
                  title="Beranda Utama (6 Bar Chart Indikator Makro)"
                >
                  <LayoutDashboard className="w-4 h-4 shrink-0 text-current" />
                  {!isSidebarCollapsed && <span>Beranda Utama</span>}
                </button>
              </div>

              {/* Group 2: PENGELOLAAN LPPD */}
              <div className="space-y-1.5">
                {!isSidebarCollapsed && (
                  <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase px-3 mt-4 mb-2 block">
                    PENGELOLAAN LPPD
                  </span>
                )}

                {/* Item 2: Monitoring Keterisian IKK & Data Dukung */}
                <button
                  onClick={() => setActiveTab('monitoring')}
                  className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-bold text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                    activeTab === 'monitoring'
                      ? 'bg-gradient-to-r from-[#F59E0B] via-amber-400 to-[#F59E0B] text-[#0A2540] font-extrabold shadow-lg scale-[1.02]'
                      : 'bg-[#071526] text-slate-300 hover:text-white border border-white/10 hover:border-[#D4AF37]/40'
                  }`}
                  title="Monitoring Keterisian IKK & Data Dukung"
                >
                  <Gauge className="w-4 h-4 shrink-0 text-current" />
                  {!isSidebarCollapsed && <span className="truncate">Monitoring Keterisian IKK</span>}
                </button>

                {/* Item 3: Dokumen Muatan Kinerja */}
                <button
                  onClick={() => setActiveTab('dokumen')}
                  className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-bold text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                    activeTab === 'dokumen'
                      ? 'bg-gradient-to-r from-[#F59E0B] via-amber-400 to-[#F59E0B] text-[#0A2540] font-extrabold shadow-lg scale-[1.02]'
                      : 'bg-[#071526] text-slate-300 hover:text-white border border-white/10 hover:border-[#D4AF37]/40'
                  }`}
                  title="Dokumen Muatan Kinerja"
                >
                  <FileText className="w-4 h-4 shrink-0 text-current" />
                  {!isSidebarCollapsed && <span>Dokumen Muatan Kinerja</span>}
                </button>

                {/* Item 4: Data Kinerja Kunci (IKK) */}
                <button
                  onClick={() => setActiveTab('ikk')}
                  className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-bold text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                    activeTab === 'ikk'
                      ? 'bg-gradient-to-r from-[#F59E0B] via-amber-400 to-[#F59E0B] text-[#0A2540] font-extrabold shadow-lg scale-[1.02]'
                      : 'bg-[#071526] text-slate-300 hover:text-white border border-white/10 hover:border-[#D4AF37]/40'
                  }`}
                  title="Data Kinerja Kunci (IKK)"
                >
                  <BarChart3 className="w-4 h-4 shrink-0 text-current" />
                  {!isSidebarCollapsed && <span>Data Kinerja Kunci (IKK)</span>}
                </button>
              </div>


            </div>

          </div>
        </aside>

        {/* AREA KONTEN UTAMA KANAN */}
        <main className="flex-1 p-6 overflow-y-auto space-y-6">
          
          {/* TAB 1: DASHBOARD LPPD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6 animate-fadeIn">
              
              {/* Header */}
              <div className="bg-[#0A2540] p-6 rounded-3xl border border-[#D4AF37]/30 shadow-2xl space-y-2 backdrop-blur-xl">
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#D4AF37] font-bold">Laporan Penyelenggaraan Pemerintahan Daerah</span>
                <h1 className="text-2xl font-extrabold text-white">Dashboard LPPD Kota Bontang</h1>
                <p className="text-xs text-slate-300">
                  Monitoring Capaian Indikator Makro dan Kinerja Penyelenggaraan Pemerintahan Daerah Kota Bontang ({macroYears[0]}–{macroYears[4]})
                </p>
              </div>

              {/* 6 RECHARTS BAR CHARTS GRID 2x3 */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                
                {/* Chart 1: IPM */}
                <div className="bg-[#0A2540] p-5 rounded-3xl border border-white/10 shadow-xl space-y-3 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="text-xs font-black text-amber-300 uppercase">1. IPM (Indeks Pembangunan Manusia)</h4>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-mono text-slate-400 bg-[#071526] px-2 py-0.5 rounded-full border border-white/10">Indeks</span>
                        {isSuperAdmin && (
                          <button
                            onClick={() => handleOpenMacroEdit(macroIndicators.ipm)}
                            className="p-1.5 bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-[#0A2540] rounded-xl transition-all cursor-pointer"
                            title="Edit Data Capaian IPM"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <span className="text-xl font-black text-white font-mono">
                      {macroValue(macroIndicators.ipm, 2)}{' '}
                      <span className="text-xs font-normal text-emerald-400 font-sans">{macroIndicators.ipm.trend}</span>
                    </span>
                  </div>

                  <div className="h-44 w-full pt-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={recentValues(macroIndicators.ipm)} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                        <XAxis dataKey="year" stroke="#94a3b8" tick={{ fontSize: 10 }} />
                        <YAxis domain={[75, 90]} stroke="#94a3b8" tick={{ fontSize: 10 }} />
                        <Tooltip contentStyle={{ backgroundColor: '#071526', borderColor: '#D4AF37', borderRadius: '12px', fontSize: '11px' }} />
                        <Bar dataKey="val" fill="#D4AF37" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Chart 2: Penduduk Miskin */}
                <div className="bg-[#0A2540] p-5 rounded-3xl border border-white/10 shadow-xl space-y-3 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="text-xs font-black text-emerald-300 uppercase">2. Persentase Penduduk Miskin</h4>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-mono text-slate-400 bg-[#071526] px-2 py-0.5 rounded-full border border-white/10">%</span>
                        {isSuperAdmin && (
                          <button
                            onClick={() => handleOpenMacroEdit(macroIndicators.miskin)}
                            className="p-1.5 bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-[#0A2540] rounded-xl transition-all cursor-pointer"
                            title="Edit Data Penduduk Miskin"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <span className="text-xl font-black text-white font-mono">
                      {macroValue(macroIndicators.miskin, 2, '%')}{' '}
                      <span className="text-xs font-normal text-emerald-400 font-sans">{macroIndicators.miskin.trend}</span>
                    </span>
                  </div>

                  <div className="h-44 w-full pt-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={recentValues(macroIndicators.miskin)} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                        <XAxis dataKey="year" stroke="#94a3b8" tick={{ fontSize: 10 }} />
                        <YAxis domain={[0, 6]} stroke="#94a3b8" tick={{ fontSize: 10 }} />
                        <Tooltip contentStyle={{ backgroundColor: '#071526', borderColor: '#10b981', borderRadius: '12px', fontSize: '11px' }} />
                        <Bar dataKey="val" fill="#10b981" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Chart 3: TPT */}
                <div className="bg-[#0A2540] p-5 rounded-3xl border border-white/10 shadow-xl space-y-3 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="text-xs font-black text-sky-300 uppercase">3. Pengangguran Terbuka (TPT)</h4>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-mono text-slate-400 bg-[#071526] px-2 py-0.5 rounded-full border border-white/10">%</span>
                        {isSuperAdmin && (
                          <button
                            onClick={() => handleOpenMacroEdit(macroIndicators.tpt)}
                            className="p-1.5 bg-sky-500/20 hover:bg-sky-500 text-sky-300 hover:text-[#0A2540] rounded-xl transition-all cursor-pointer"
                            title="Edit Data TPT"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <span className="text-xl font-black text-[#ffffff] font-mono">
                      {macroValue(macroIndicators.tpt, 2, '%')}{' '}
                      <span className="text-xs font-normal text-sky-400 font-sans">{macroIndicators.tpt.trend}</span>
                    </span>
                  </div>

                  <div className="h-44 w-full pt-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={recentValues(macroIndicators.tpt)} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                        <XAxis dataKey="year" stroke="#94a3b8" tick={{ fontSize: 10 }} />
                        <YAxis domain={[0, 10]} stroke="#94a3b8" tick={{ fontSize: 10 }} />
                        <Tooltip contentStyle={{ backgroundColor: '#071526', borderColor: '#38bdf8', borderRadius: '12px', fontSize: '11px' }} />
                        <Bar dataKey="val" fill="#0284c7" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Chart 4: Pertumbuhan Ekonomi */}
                <div className="bg-[#0A2540] p-5 rounded-3xl border border-white/10 shadow-xl space-y-3 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="text-xs font-black text-[#D4AF37] uppercase">4. Pertumbuhan Ekonomi</h4>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-mono text-slate-400 bg-[#071526] px-2 py-0.5 rounded-full border border-white/10">%</span>
                        {isSuperAdmin && (
                          <button
                            onClick={() => handleOpenMacroEdit(macroIndicators.ekonomi)}
                            className="p-1.5 bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-[#0A2540] rounded-xl transition-all cursor-pointer"
                            title="Edit Data Pertumbuhan Ekonomi"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <span className="text-xl font-black text-white font-mono">
                      {macroValue(macroIndicators.ekonomi, 2, '%')}{' '}
                      <span className="text-xs font-normal text-[#D4AF37] font-sans">{macroIndicators.ekonomi.trend}</span>
                    </span>
                  </div>

                  <div className="h-44 w-full pt-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={recentValues(macroIndicators.ekonomi)} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                        <XAxis dataKey="year" stroke="#94a3b8" tick={{ fontSize: 10 }} />
                        <YAxis domain={[0, 6]} stroke="#94a3b8" tick={{ fontSize: 10 }} />
                        <Tooltip contentStyle={{ backgroundColor: '#071526', borderColor: '#f59e0b', borderRadius: '12px', fontSize: '11px' }} />
                        <Bar dataKey="val" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Chart 5: PDRB per Kapita ADHB */}
                <div className="bg-[#0A2540] p-5 rounded-3xl border border-white/10 shadow-xl space-y-3 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="text-xs font-black text-purple-300 uppercase">5. PDRB per Kapita ADHB</h4>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-mono text-slate-400 bg-[#071526] px-2 py-0.5 rounded-full border border-white/10">Rp Juta</span>
                        {isSuperAdmin && (
                          <button
                            onClick={() => handleOpenMacroEdit(macroIndicators.pdrb)}
                            className="p-1.5 bg-purple-500/20 hover:bg-purple-500 text-purple-300 hover:text-[#0A2540] rounded-xl transition-all cursor-pointer"
                            title="Edit Data PDRB per Kapita"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <span className="text-xl font-black text-white font-mono">
                      {macroValue(macroIndicators.pdrb, 1, ' Juta')}{' '}
                      <span className="text-xs font-normal text-purple-400 font-sans">{macroIndicators.pdrb.trend}</span>
                    </span>
                  </div>

                  <div className="h-44 w-full pt-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={recentValues(macroIndicators.pdrb)} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                        <XAxis dataKey="year" stroke="#94a3b8" tick={{ fontSize: 10 }} />
                        <YAxis domain={[50, 80]} stroke="#94a3b8" tick={{ fontSize: 10 }} />
                        <Tooltip contentStyle={{ backgroundColor: '#071526', borderColor: '#c084fc', borderRadius: '12px', fontSize: '11px' }} />
                        <Bar dataKey="val" fill="#9333ea" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Chart 6: Gini Ratio */}
                <div className="bg-[#0A2540] p-5 rounded-3xl border border-white/10 shadow-xl space-y-3 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="text-xs font-black text-teal-300 uppercase">6. Gini Ratio (Rasio Ketimpangan)</h4>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-mono text-slate-400 bg-[#071526] px-2 py-0.5 rounded-full border border-white/10">Indeks</span>
                        {isSuperAdmin && (
                          <button
                            onClick={() => handleOpenMacroEdit(macroIndicators.gini)}
                            className="p-1.5 bg-teal-500/20 hover:bg-teal-500 text-teal-300 hover:text-[#0A2540] rounded-xl transition-all cursor-pointer"
                            title="Edit Data Gini Ratio"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <span className="text-xl font-black text-white font-mono">
                      {macroValue(macroIndicators.gini, 2)}{' '}
                      <span className="text-xs font-normal text-teal-400 font-sans">{macroIndicators.gini.trend}</span>
                    </span>
                  </div>

                  <div className="h-44 w-full pt-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={recentValues(macroIndicators.gini)} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                        <XAxis dataKey="year" stroke="#94a3b8" tick={{ fontSize: 10 }} />
                        <YAxis domain={[0, 0.5]} stroke="#94a3b8" tick={{ fontSize: 10 }} />
                        <Tooltip contentStyle={{ backgroundColor: '#071526', borderColor: '#14b8a6', borderRadius: '12px', fontSize: '11px' }} />
                        <Bar dataKey="val" fill="#14b8a6" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* TAB 2: MONITORING KETERISIAN IKK & DATA DUKUNG */}
          {activeTab === 'monitoring' && (
            <div className="space-y-6 animate-fadeIn">
              
              {/* Header & Top Filter Bar */}
              <div className="bg-[#0A2540] p-6 rounded-3xl border border-[#D4AF37]/30 shadow-2xl space-y-4 backdrop-blur-xl">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-4">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#D4AF37] font-bold">Analytics &amp; Compliance Dashboard</span>
                    <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
                      <span>Monitoring Keterisian IKK &amp; Data Dukung</span>
                      <span className="px-2.5 py-0.5 bg-amber-400/20 text-[#D4AF37] text-xs font-extrabold rounded-full border border-[#D4AF37]/40">
                        Real-time
                      </span>
                    </h1>
                    <p className="text-xs text-slate-300">
                      Evaluasi Keterisian Nilai Parameter &amp; Berkas Upload Data Dukung Per Perangkat Daerah (OPD) Pengampu
                    </p>
                  </div>

                  {/* 📌 PENGHAPUSAN TOMBOL IMPOR EXCEL DI TAB MONITORING - HANYA MEMILIKI TOMBOL REFRESH ANALYTICS */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => {
                        setRefreshTrigger(prev => prev + 1);
                        showToast('🔄 Analytics Monitoring Berhasil Diperbarui!');
                      }}
                      className="px-4 py-2.5 bg-gradient-to-r from-blue-600 to-sky-600 hover:from-blue-500 hover:to-sky-500 text-white font-extrabold text-xs rounded-xl flex items-center gap-2 cursor-pointer shadow-lg transition-all hover:scale-105"
                    >
                      <RotateCcw className="w-4 h-4 text-white" />
                      <span>Refresh Analytics</span>
                    </button>
                  </div>
                </div>

                {/* Filter Options */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">Tahun Laporan</label>
                    <select
                      value={monYear ?? ""}
                      onChange={(e) => setMonYear(e.target.value)}
                      className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-2 text-xs text-white font-bold"
                    >
                      <option value="SEMUA">Semua Tahun</option>
                      {getAvailableYearsUntilCurrent(2020).map((year) => (
                        <option key={year} value={year.toString()}>Tahun {year}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">Periode Triwulan</label>
                    <select
                      value={monTriwulan ?? ""}
                      onChange={(e) => setMonTriwulan(e.target.value)}
                      className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-2 text-xs text-white font-bold"
                    >
                      <option value="SEMUA">Semua Triwulan</option>
                      <option value="Triwulan IV">Triwulan IV (Final)</option>
                      <option value="Triwulan III">Triwulan III</option>
                      <option value="Triwulan II">Triwulan II</option>
                      <option value="Triwulan I">Triwulan I</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">Kategori Urusan</label>
                    <select
                      value={monKategori ?? ""}
                      onChange={(e) => setMonKategori(e.target.value)}
                      className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-2 text-xs text-white font-bold"
                    >
                      <option value="SEMUA">Semua Kategori Urusan</option>
                      {KATEGORI_DAN_URUSAN_LPPD.map((cat) => (
                        <option key={cat.kategori_id} value={cat.kategori_name}>
                          {cat.kategori_name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* 📌 DYNAMIC & REAL-TIME EXECUTIVE SUMMARY STAT CARDS (4 OVERVIEW CARDS) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                
                {/* Card 1: Total IKK Target */}
                <div className="bg-[#0A2540] p-4 rounded-3xl border border-white/10 shadow-xl space-y-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">1. Target Indikator</span>
                  <div className="flex items-baseline justify-between">
                    <span className="text-2xl font-mono font-black text-white">
                      {monitoringSummaryMetrics.totalTarget} <span className="text-xs font-normal text-slate-400 font-sans">IKK</span>
                    </span>
                    <span className="px-2 py-0.5 bg-slate-800 text-slate-300 text-[10px] font-bold rounded-full border border-white/10">Target LPPD</span>
                  </div>
                  <p className="text-[10.5px] text-slate-300 leading-snug">Total Indikator IKK Terdaftar</p>
                </div>

                {/* Card 2: Progres Keterisian Nilai IKK */}
                <div className="bg-[#0A2540] p-4 rounded-3xl border border-blue-500/40 shadow-xl space-y-2">
                  <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider block">2. Keterisian Nilai Parameter</span>
                  <div className="flex items-baseline justify-between">
                    <span className="text-2xl font-mono font-black text-white">
                      {monitoringSummaryMetrics.terisiNilai} <span className="text-xs font-normal text-slate-400 font-sans">/ {monitoringSummaryMetrics.totalTarget}</span>
                    </span>
                    <span className="px-2.5 py-0.5 bg-blue-500/20 text-blue-300 text-[10px] font-extrabold rounded-full border border-blue-500/40">
                      {monitoringSummaryMetrics.percentTerisi}%
                    </span>
                  </div>
                  <p className="text-[10.5px] text-slate-300 leading-snug">IKK Terisi Parameter Nilai</p>
                </div>

                {/* Card 3: Upload Data Dukung */}
                <div className="bg-[#0A2540] p-4 rounded-3xl border border-emerald-500/40 shadow-xl space-y-2">
                  <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block">3. Upload Data Dukung</span>
                  <div className="flex items-baseline justify-between">
                    <span className="text-2xl font-mono font-black text-white">
                      {monitoringSummaryMetrics.uploadedPdf} <span className="text-xs font-normal text-slate-400 font-sans">/ {monitoringSummaryMetrics.totalTarget}</span>
                    </span>
                    <span className="px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 text-[10px] font-extrabold rounded-full border border-emerald-500/40">
                      {monitoringSummaryMetrics.percentUploaded}%
                    </span>
                  </div>
                  <p className="text-[10.5px] text-slate-300 leading-snug">IKK Memiliki Berkas PDF Valid</p>
                </div>

                {/* Card 4: Status Verifikasi APIP Approved */}
                <div className="bg-[#0A2540] p-4 rounded-3xl border border-amber-500/40 shadow-xl space-y-2">
                  <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block">4. Verifikasi APIP Approved</span>
                  <div className="flex items-baseline justify-between">
                    <span className="text-2xl font-mono font-black text-white">
                      {monitoringSummaryMetrics.apipApproved} <span className="text-xs font-normal text-slate-400 font-sans">/ {monitoringSummaryMetrics.totalTarget}</span>
                    </span>
                    <span className="px-2.5 py-0.5 bg-amber-500/20 text-amber-300 text-[10px] font-extrabold rounded-full border border-amber-500/40">
                      {monitoringSummaryMetrics.percentApproved}%
                    </span>
                  </div>
                  <p className="text-[10.5px] text-slate-300 leading-snug">IKK Approved Inspektorat APIP</p>
                </div>

              </div>

              {/* 📌 DYNAMIC PROGRESS BAR PER KATEGORI URUSAN PEMERINTAHAN */}
              <div className="bg-[#0A2540] p-5 rounded-3xl border border-white/10 shadow-2xl space-y-4">
                <h3 className="text-xs font-extrabold text-white uppercase tracking-wider flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-[#D4AF37]" />
                  <span>Capaian Keterisian per Kategori Urusan Pemerintahan</span>
                </h3>

                <div className="space-y-4">
                  {categoryProgressMetrics.map((cat, idx) => {
                    const colors = [
                      { text: 'text-emerald-400', bg: 'bg-emerald-500' },
                      { text: 'text-blue-400', bg: 'bg-blue-500' },
                      { text: 'text-amber-400', bg: 'bg-amber-500' },
                      { text: 'text-rose-400', bg: 'bg-rose-500' }
                    ][idx % 4];

                    return (
                      <div key={cat.kategori_id} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className={`${colors.text} flex items-center gap-1.5`}>
                            <span className={`w-2.5 h-2.5 rounded-full ${colors.bg} inline-block`} />
                            <span>{cat.kategori_name}</span>
                          </span>
                          <span className="text-slate-300 font-mono text-[11px]">
                            Total: {cat.total} IKK | Nilai: {cat.percentNilai}% Terisi | Data Dukung: {cat.percentDoc}% Uploaded
                          </span>
                        </div>
                        <div className="w-full bg-[#071526] h-3.5 rounded-full overflow-hidden p-0.5 border border-white/10 flex">
                          <div 
                            className={`${colors.bg} h-full rounded-full transition-all duration-500`} 
                            style={{ width: `${cat.percentNilai}%` }} 
                            title={`Nilai ${cat.percentNilai}%`} 
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 📌 BAR CHART VISUALIZATION: PERINGKAT KETERISIAN IKK PER PERANGKAT DAERAH (OPD) */}
              <div className="bg-[#0A2540] p-5 rounded-3xl border border-[#D4AF37]/30 shadow-2xl space-y-4 backdrop-blur-xl">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-[#D4AF37] to-amber-600 text-[#0A2540] flex items-center justify-center shadow">
                      <TrendingUp className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-xs font-black text-white uppercase tracking-wider">
                        Peringkat Keterisian IKK per Perangkat Daerah (OPD)
                      </h3>
                      <p className="text-[10.5px] text-slate-400">
                        Urutan OPD Berdasarkan Persentase Parameter Terisi (Tertinggi ke Terendah)
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono font-extrabold text-[#D4AF37] bg-[#071526] px-3 py-1 rounded-full border border-white/10 w-fit">
                    Sorted Descending (%)
                  </span>
                </div>

                <div className="h-80 w-full pt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart 
                      data={sortedOpdRankingList} 
                      margin={{ top: 25, right: 20, left: -10, bottom: 65 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                      <XAxis 
                        dataKey="id" 
                        stroke="#94a3b8" 
                        tick={{ fontSize: 9, fontWeight: 'bold' }} 
                        interval={0}
                        angle={-35}
                        textAnchor="end"
                        tickFormatter={(val) => {
                          const opd = LIST_OPD_LPPD.find(o => o.id === val);
                          return opd ? opd.code : String(val).toUpperCase();
                        }}
                      />
                      <YAxis 
                        domain={[0, 100]} 
                        stroke="#94a3b8" 
                        tick={{ fontSize: 10 }} 
                        unit="%"
                      />
                      <Tooltip 
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const data: OpdMonitoringSummary = payload[0].payload;
                            return (
                              <div className="bg-[#071526] border-2 border-[#D4AF37] p-3 rounded-2xl shadow-2xl text-xs space-y-1.5 min-w-[230px]">
                                <span className="font-extrabold text-white block border-b border-white/10 pb-1">
                                  {data.namaOpd}
                                </span>
                                <div className="space-y-1 font-mono text-[11px]">
                                  <div className="flex justify-between text-emerald-400">
                                    <span>Parameter Terisi:</span>
                                    <span className="font-extrabold">{data.nilaiTerisi} / {data.totalIkk} IKK</span>
                                  </div>
                                  <div className="flex justify-between text-sky-400">
                                    <span>Data Dukung PDF:</span>
                                    <span className="font-extrabold">{data.dataDukungUploaded} Uploaded</span>
                                  </div>
                                  <div className="flex justify-between text-amber-300 font-bold border-t border-white/10 pt-1">
                                    <span>Progres Keterisian:</span>
                                    <span className="text-sm font-black">{data.progresPercent}%</span>
                                  </div>
                                </div>
                              </div>
                            );
                          }
                          return null;
                        }} 
                      />
                      <Bar dataKey="progresPercent" fill="#D4AF37" radius={[8, 8, 0, 0]}>
                        <LabelList 
                          dataKey="progresPercent" 
                          position="top" 
                          formatter={(val: any) => `${val}%`}
                          style={{ fill: '#F59E0B', fontSize: '10px', fontWeight: 'bold' }} 
                        />
                        {sortedOpdRankingList.map((entry, index) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={
                              entry.progresPercent >= 90 ? '#10b981' :
                              entry.progresPercent >= 50 ? '#38bdf8' :
                              entry.progresPercent > 0 ? '#f59e0b' : '#334155'
                            } 
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* 📌 DYNAMIC TABEL REKAPITULASI KETERISIAN IKK PER PERANGKAT DAERAH / SKPD */}
              <div className="bg-[#0A2540] rounded-3xl border border-white/10 shadow-2xl overflow-hidden">
                <div className="p-4 bg-[#071526] border-b border-white/10 flex items-center justify-between">
                  <span className="text-xs font-extrabold text-white">
                    Rekapitulasi Keterisian IKK Per Perangkat Daerah ({LIST_OPD_LPPD.length} OPD Resmi)
                  </span>
                  <span className="text-[10px] text-[#D4AF37] font-mono font-bold">Kota Bontang {monYear}</span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-300">
                    <thead className="bg-[#0A2540] text-[#D4AF37] uppercase text-[10px] tracking-wider border-b border-white/10 font-extrabold">
                      <tr>
                        <th className="py-3.5 px-4 text-center">NO</th>
                        <th className="py-3.5 px-4">PERANGKAT DAERAH / SKPD</th>
                        <th className="py-3.5 px-4 text-center">TOTAL IKK</th>
                        <th className="py-3.5 px-4 text-center">NILAI TERISI</th>
                        <th className="py-3.5 px-4 text-center">DATA DUKUNG UPLOADED</th>
                        <th className="py-3.5 px-4 text-center">BELUM LENGKAP</th>
                        <th className="py-3.5 px-4 text-center">% PROGRES</th>
                        <th className="py-3.5 px-4">STATUS REVIEW APIP</th>
                        <th className="py-3.5 px-4 text-center">AKSI</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-medium">
                      {dynamicOpdMonitoringList.map((opd, idx) => (
                        <tr key={opd.id} className="hover:bg-white/5 transition-colors">
                          <td className="py-3.5 px-4 text-center font-mono font-bold text-slate-400">{idx + 1}</td>
                          
                          <td className="py-3.5 px-4">
                            <span className="font-extrabold text-white text-xs block">{opd.namaOpd}</span>
                          </td>

                          <td className="py-3.5 px-4 text-center font-mono font-bold">{opd.totalIkk}</td>

                          <td className="py-3.5 px-4 text-center">
                            <span className="px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 font-extrabold font-mono rounded-full text-[11px]">
                              {opd.nilaiTerisi}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-center">
                            <span className="px-2.5 py-0.5 bg-blue-500/20 text-blue-300 font-extrabold font-mono rounded-full text-[11px]">
                              {opd.dataDukungUploaded}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-center">
                            <span className={`px-2.5 py-0.5 font-extrabold font-mono rounded-full text-[11px] ${
                              opd.belumLengkap > 0 ? 'bg-red-500/20 text-red-300' : 'bg-slate-800 text-slate-400'
                            }`}>
                              {opd.belumLengkap}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-center font-mono font-black text-amber-300">
                            {opd.progresPercent}%
                          </td>

                          <td className="py-3.5 px-4">
                            {renderApipBadge(opd.statusApip)}
                          </td>

                          <td className="py-3.5 px-4 text-center">
                            <button
                              onClick={() => setSelectedOpdDetail(opd)}
                              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-[11px] rounded-xl shadow-md inline-flex items-center gap-1 cursor-pointer transition-all hover:scale-105"
                            >
                              <Search className="w-3 h-3" />
                              <span>Detail IKK</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* TAB 3: DOKUMEN MUATAN KINERJA */}
          {activeTab === 'dokumen' && (
            <div className="space-y-6 animate-fadeIn">
              
              {/* Filter Top Bar */}
              <div className="bg-[#0A2540] p-5 rounded-3xl border border-white/10 shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#D4AF37] to-amber-600 text-[#0A2540] font-black flex items-center justify-center shadow-lg">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-white">Dokumen Muatan Kinerja LPPD</h3>
                    <p className="text-xs text-slate-300">Arsip Berkas Muatan LPPD Resmi Kota Bontang</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto flex-wrap">
                  <label className="text-xs font-bold text-slate-300">Pilih Tahun Laporan:</label>
                  <select
                    value={docYearFilter ?? ""}
                    onChange={(e) => setDocYearFilter(Number(e.target.value))}
                    className="bg-[#071526] border border-[#D4AF37]/50 focus:border-[#D4AF37] rounded-xl px-4 py-2 text-xs text-white font-extrabold shadow-md focus:outline-none"
                  >
                    {getAvailableYearsUntilCurrent(2020).map((year) => (
                      <option key={year} value={year}>Tahun {year}</option>
                    ))}
                  </select>

                  {isSuperAdmin && (
                    <span className="text-[11px] font-bold text-amber-300 bg-amber-500/10 px-3 py-1.5 rounded-xl border border-amber-500/30 flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                      {docsLoadedYear!==docYearFilter ? <button onClick={()=>setDocRetry(n=>n+1)}>Muat ulang dokumen</button> : locked(docYearFilter) ? 'Tahun dikunci · hanya baca' : 'Mode Super Admin: Berwenang Edit & Unggah Dokumen'}
                    </span>
                  )}
                </div>
              </div>

              {/* Table Dokumen Clean & Spacious */}
              <div className="bg-[#0A2540] rounded-3xl border border-white/10 shadow-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-300">
                    <thead className="bg-[#071526] text-[#D4AF37] uppercase text-[11px] tracking-wider border-b border-white/10 font-extrabold">
                      <tr>
                        <th className="py-4 px-6">NAMA DOKUMEN</th>
                        <th className="py-4 px-6 text-center">STATUS MUATAN</th>
                        <th className="py-4 px-6">DOKUMEN MUATAN</th>
                        <th className="py-4 px-6 text-center">AKSI</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-medium">
                      {performanceDocs.map((doc) => {
                        const hasUploadedDoc = Boolean(doc.dokumen && doc.dokumen.trim() !== '');
                        return (
                          <tr key={doc.id} className="hover:bg-white/5 transition-colors">
                            <td className="py-4 px-6">
                              <span className="font-extrabold text-white text-xs block">{doc.nama}</span>
                              <span className="text-[11px] text-slate-400 block mt-0.5">{doc.deskripsi}</span>
                              {doc.updatedAt && (
                                <span className="text-[10px] text-amber-400/90 font-mono mt-1 inline-block">
                                  Terakhir diperbarui: {doc.updatedAt} {doc.updatedBy ? `• ${doc.updatedBy}` : ''}
                                </span>
                              )}
                            </td>

                            <td className="py-4 px-6 text-center">
                              {hasUploadedDoc ? (
                                <span className="px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded-full text-[10px] font-extrabold inline-flex items-center gap-1.5">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                                  {doc.status || '1 Dokumen'} {doc.fileSize ? `(${doc.fileSize})` : ''}
                                </span>
                              ) : (
                                <span className="px-3 py-1 bg-slate-500/20 text-slate-400 border border-slate-500/30 rounded-full text-[10px] font-bold inline-block">
                                  Belum Diunggah
                                </span>
                              )}
                            </td>

                            <td className="py-4 px-6">
                              {hasUploadedDoc ? (
                                <div className="space-y-1">
                                  <span className="text-white font-mono text-xs block font-bold truncate max-w-[220px]" title={doc.dokumen}>
                                    {doc.dokumen}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setSelectedViewDoc(doc)}
                                    className="text-xs text-sky-400 font-bold hover:underline flex items-center gap-1.5 cursor-pointer"
                                  >
                                    <Eye className="w-3.5 h-3.5 text-sky-400" />
                                    <span>Lihat Dokumen</span>
                                  </button>
                                </div>
                              ) : (
                                <span className="text-slate-500 italic text-xs flex items-center gap-1.5">
                                  <Info className="w-3.5 h-3.5 text-slate-500" />
                                  Belum ada berkas
                                </span>
                              )}
                            </td>

                            <td className="py-4 px-6 text-center">
                              <div className="flex items-center justify-center gap-2 flex-wrap">
                                {/* PENCIL EDIT & UPLOAD MENU BUTTON - SUPER ADMIN ONLY */}
                                {isSuperAdmin && (
                                  <button
                                    type="button"
                                    disabled={!periodReady || locked(docYearFilter) || docsLoadedYear!==docYearFilter} onClick={() => handleOpenDocModal(doc)}
                                    className="px-3 py-1.5 bg-[#D4AF37] hover:bg-amber-400 text-[#0A2540] font-black text-[11px] rounded-xl shadow-md inline-flex items-center gap-1.5 cursor-pointer transition-all hover:scale-105"
                                    title="Edit & Unggah Berkas Dokumen (Khusus Super Admin)"
                                  >
                                    <Edit3 className="w-3.5 h-3.5 text-[#0A2540]" />
                                    <span>Edit & Unggah</span>
                                  </button>
                                )}

                                {/* DOWNLOAD BUTTON */}
                                {hasUploadedDoc ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (doc.fileUrl) {
                                        const a = document.createElement('a');
                                        a.href = doc.fileUrl;
                                        a.download = doc.dokumen;
                                        a.click();
                                        showToast(`📥 Mengunduh ${doc.dokumen}...`);
                                      } else {
                                        showToast(`⚠️ Berkas ${doc.dokumen} belum diunggah secara lokal.`);
                                      }
                                    }}
                                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-[11px] rounded-xl shadow-md inline-flex items-center gap-1.5 cursor-pointer transition-all hover:scale-105"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                    <span>Download</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    disabled
                                    className="px-3 py-1.5 bg-slate-800 text-slate-500 font-bold text-[11px] rounded-xl inline-flex items-center gap-1.5 cursor-not-allowed opacity-50"
                                    title="Dokumen belum diunggah oleh Super Admin"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                    <span>Download</span>
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* TAB 4: DATA KINERJA KUNCI PER KATEGORI URUSAN */}
          {activeTab === 'ikk' && (
            <div className="space-y-6 animate-fadeIn">
              
              {/* Header */}
              <div className="bg-[#0A2540] p-6 rounded-3xl border border-[#D4AF37]/30 shadow-2xl space-y-2 backdrop-blur-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[#D4AF37] font-bold">Evaluasi Penyelenggaraan Pemerintahan</span>
                  <h1 className="text-2xl font-extrabold text-white">Data Kinerja Kunci per Kategori Urusan</h1>
                  <p className="text-xs text-slate-300">
                    Progres Penyampaian dan Verifikasi Indikator Kinerja Kunci (IKK) Per Kategori Urusan
                  </p>
                </div>

                {/* ROLE-BASED ACTION BUTTONS (RBAC) */}
                <div className="flex items-center gap-2 flex-wrap shrink-0">
                  {/* Tombol "Impor Data IKK via Excel" HANYA untuk Super Admin */}
                  {isSuperAdmin && (
                    <button
                      disabled={!recordsReady || !selectedPeriod || !periodReady || locked(selectedPeriod)} onClick={() => {setImportTargetTahun(selectedPeriod);setIsImportModalOpen(true)}}
                      className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-2xl shadow-xl flex items-center gap-2 cursor-pointer transition-all hover:scale-105"
                    >
                      <FileSpreadsheet className="w-4 h-4 text-white" />
                      <span>Impor Data IKK via Excel</span>
                    </button>
                  )}

                  {/* Tombol "+ Tambah Data IKK" HANYA untuk Super Admin */}
                  {isSuperAdmin && (
                    <button
                      disabled={!recordsReady || !selectedPeriod || !periodReady || locked(selectedPeriod)} onClick={handleOpenCreateModal}
                      className="px-4 py-2.5 bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] text-[#0A2540] font-black text-xs rounded-2xl shadow-xl flex items-center gap-2 cursor-pointer transition-all hover:scale-105"
                    >
                      <Plus className="w-4 h-4 text-[#0A2540]" />
                      <span>Tambah Data IKK</span>
                    </button>
                  )}

                  {/* Keterangan bagi Non-Super Admin (Admin OPD, Kecamatan, Kelurahan, TKKSD) */}
                  {!isSuperAdmin && (
                    <div className="px-3.5 py-2 bg-[#071526] border border-amber-400/30 rounded-2xl flex items-center gap-2 text-xs">
                      <Info className="w-4 h-4 text-amber-400 shrink-0" />
                      <span className="text-slate-300 font-medium">
                        Pengisian data dilakukan via tombol aksi <strong className="text-amber-300 font-bold">"Isi Data"</strong> pada baris tabel OPD Anda.
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <section className="flex flex-wrap gap-3 items-center rounded-2xl bg-[#0A2540] border border-white/10 p-4 text-sm text-white">
                <div className="mr-auto">
                  <strong>Tahun laporan {selectedPeriod || 'semua'}</strong>
                  <span className="ml-3 text-amber-300">{!selectedPeriod?'Pilih satu tahun':!periodReady?'Status belum tersedia':locked(selectedPeriod)?'Dikunci · hanya baca':'Terbuka'}</span>
                  <p className="mt-1 text-xs text-slate-300">Pilih tahun laporan pada filter untuk mengatur periode IKK, dokumen, dan nilai makro.</p>
                </div>
                {!periodReady && <button onClick={refreshPeriods}>Coba lagi</button>}
                {isSuperAdmin && !!selectedPeriod && periodReady && <>
                  {!locked(selectedPeriod) && selectedPeriod>2020 &&
                    <button className="rounded-xl border border-white/30 px-4 py-2" disabled={periodBusy} onClick={()=>changePeriod('copy')}>Salin Struktur IKK {selectedPeriod-1} → {selectedPeriod}</button>}
                  <button className="rounded-xl bg-[#FFB800] text-slate-950 font-bold px-4 py-2" disabled={periodBusy} onClick={()=>changePeriod(locked(selectedPeriod)?'unlock':'lock')}>
                    {locked(selectedPeriod)?'Buka Kunci':'Kunci Tahun'} {selectedPeriod}
                  </button>
                </>}
              </section>

              {/* PANEL FILTER CASCADING & TABEL MATRIX GRID IKK */}
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
                
                {/* Panel Filter Cascading (Kiri) - EXPLICIT SEARCH ON-CLICK ONLY */}
                <div className="bg-[#0A2540] p-5 rounded-3xl border border-white/10 shadow-2xl space-y-4">
                  <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                    <Filter className="w-4 h-4 text-[#D4AF37]" />
                    <h3 className="text-xs font-extrabold text-white uppercase">Filter Cascading Data</h3>
                  </div>

                  {/* 1. Tahun */}
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Tahun Laporan</label>
                    <select
                      value={formFilterTahun ?? ""}
                      onChange={(e) => setFormFilterTahun(e.target.value)}
                      className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2 text-xs text-white font-bold focus:outline-none"
                    >
                      <option value="SEMUA">Semua Tahun</option>
                      {getAvailableYearsUntilCurrent(2020).map((year) => (
                        <option key={year} value={year.toString()}>Tahun {year}</option>
                      ))}
                    </select>
                  </div>

                  {/* 2. Kategori Urusan Cascading Dropdown */}
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Kategori Urusan</label>
                    <select
                      value={formFilterKategori ?? ""}
                      onChange={(e) => {
                        const newCat = e.target.value;
                        setFormFilterKategori(newCat);
                        setFormFilterUrusan('SEMUA');
                      }}
                      className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2 text-xs text-white font-bold focus:outline-none"
                    >
                      <option value="SEMUA">Semua Kategori</option>
                      {KATEGORI_DAN_URUSAN_LPPD.map((cat) => (
                        <option key={cat.kategori_id} value={cat.kategori_name}>
                          {cat.kategori_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* 3. Bidang Urusan Cascading Dropdown */}
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Bidang Urusan</label>
                    <select
                      value={formFilterUrusan ?? ""}
                      onChange={(e) => setFormFilterUrusan(e.target.value)}
                      className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2 text-xs text-white font-bold focus:outline-none"
                    >
                      <option value="SEMUA">Semua Bidang Urusan</option>
                      {getUrusanListForCategory(formFilterKategori).map(u => (
                        <option key={u} value={u}>{u}</option>
                      ))}
                    </select>
                  </div>

                  {/* 4. Triwulan */}
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Periode Triwulan</label>
                    <select
                      value={formFilterTriwulan ?? ""}
                      onChange={(e) => setFormFilterTriwulan(e.target.value)}
                      className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2 text-xs text-white font-bold focus:outline-none"
                    >
                      <option value="SEMUA">Semua Triwulan</option>
                      <option value="Triwulan I">Triwulan I</option>
                      <option value="Triwulan II">Triwulan II</option>
                      <option value="Triwulan III">Triwulan III</option>
                      <option value="Triwulan IV">Triwulan IV</option>
                    </select>
                  </div>

                  {/* Action Buttons - EXPLICIT ON-CLICK FILTER TRIGGER */}
                  <div className="pt-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleApplyFilter}
                      className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs rounded-xl shadow-md flex items-center justify-center gap-1.5 cursor-pointer transition-all hover:scale-105"
                    >
                      <Search className="w-3.5 h-3.5" />
                      <span>Cari</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleResetFilter}
                      className="px-3 py-2.5 bg-[#071526] hover:bg-white/10 text-slate-300 border border-white/20 font-bold text-xs rounded-xl flex items-center justify-center cursor-pointer transition-all"
                      title="Reset Filter"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* TABEL MATRIX GRID RESMI KEMENDAGRI (A4 FORMAT) */}
                <div className="lg:col-span-3 bg-[#0A2540] rounded-3xl border border-white/10 shadow-2xl overflow-hidden">
                  
                  <div className="p-4 bg-[#071526] border-b border-white/10 flex items-center justify-between">
                    <span className="text-xs font-extrabold text-white">
                      Daftar Matrix Grid IKK Outcome Kinerja Kemendagri ({filteredIkkList.length} Item)
                    </span>
                    <button disabled={!filteredIkkList.length} className="text-sm text-amber-300 disabled:opacity-40" onClick={exportIkk}>Ekspor Excel</button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs text-slate-300 border-collapse">
                      <thead className="bg-[#071526] text-[#D4AF37] uppercase text-[10px] tracking-wider border-b border-white/20 font-extrabold">
                        <tr>
                          <th rowSpan={2} className="py-3 px-3 border-r border-white/10 text-center">AKSI</th>
                          <th rowSpan={2} className="py-3 px-3 border-r border-white/10 text-center">NO IKK</th>
                          <th rowSpan={2} className="py-3 px-3 border-r border-white/10 text-left min-w-[200px]">IKK (INDIKATOR)</th>
                          <th colSpan={2} className="py-2 px-3 border-b border-r border-white/10 text-center bg-[#0A2540]">ELEMEN DATA</th>
                          <th rowSpan={2} className="py-3 px-3 border-r border-white/10 text-right">CAPAIAN</th>
                          <th rowSpan={2} className="py-3 px-3 border-r border-white/10 text-center">SATUAN</th>
                          <th rowSpan={2} className="py-3 px-3 border-r border-white/10 text-center">DATA DUKUNG</th>
                          <th rowSpan={2} className="py-3 px-3 border-r border-white/10 text-left">PERMASALAHAN</th>
                          <th rowSpan={2} className="py-3 px-3 border-r border-white/10 text-center">DIPERBARUI</th>
                          <th rowSpan={2} className="py-3 px-3 text-center">STATUS REVIU APIP</th>
                        </tr>
                        <tr>
                          <th className="py-2 px-3 border-r border-white/10 text-left bg-[#0A2540]/60 min-w-[180px]">DEFINISI PARAMETER</th>
                          <th className="py-2 px-3 border-r border-white/10 text-right bg-[#0A2540]/60 min-w-[90px]">NILAI</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/10 font-medium">
                        {filteredIkkList.length === 0 ? (
                          <tr key="empty-state">
                            {/* 📌 INITIAL BLANK STATE / EMPTY FILTER MESSAGE */}
                            <td colSpan={11} className="py-16 text-center">
                              <div className="flex flex-col items-center justify-center space-y-3">
                                <div className="w-14 h-14 rounded-3xl bg-[#071526] border border-[#D4AF37]/40 flex items-center justify-center text-[#D4AF37] shadow-xl">
                                  <Filter className="w-7 h-7" />
                                </div>
                                {!isIkkFilterApplied ? (
                                  <div className="space-y-1.5 max-w-md mx-auto">
                                    <span className="text-sm font-black text-[#D4AF37] block tracking-wide">
                                      Tabel IKK Belum Ditampilkan
                                    </span>
                                    <p className="text-xs text-slate-300 leading-relaxed font-medium">
                                      Silakan pilih parameter pada <strong className="text-white font-bold">Filter Cascading Data</strong> dan klik tombol <strong className="text-blue-400 font-extrabold">"Cari"</strong> untuk menampilkan data IKK Kemendagri.
                                    </p>
                                  </div>
                                ) : (
                                  <div className="space-y-1.5 max-w-sm mx-auto">
                                    <span className="text-sm font-extrabold text-white block">
                                      Tidak Ada Data IKK Sesuai Kriteria
                                    </span>
                                    <p className="text-xs text-slate-400 leading-snug">
                                      Tidak ditemukan record IKK yang cocok dengan parameter yang dipilih. Silakan ubah filter atau gunakan tombol <strong className="text-emerald-400">"Impor Data IKK via Excel"</strong>.
                                    </p>
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        ) : (
                          filteredIkkList.map((item) => (
                            <tr key={item.id} className="hover:bg-white/5 transition-colors">
                              
                              {/* 1. Aksi */}
                              <td className="py-3 px-3 border-r border-white/10 text-center">
                                <div className="flex items-center justify-center gap-1.5">
                                  {canUserEditIkk(item) ? (
                                    <>
                                      <button
                                        onClick={() => handleOpenEditModal(item)}
                                        className="px-2.5 py-1.5 bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-[#0A2540] rounded-lg transition-all cursor-pointer flex items-center gap-1 text-xs font-bold shadow hover:scale-105"
                                        title={isSuperAdmin ? "Edit Konfigurasi & Data IKK" : "Isi / Perbarui Data Capaian IKK"}
                                      >
                                        <Edit3 className="w-3.5 h-3.5" />
                                        <span>{isSuperAdmin ? 'Edit IKK' : 'Isi Data'}</span>
                                      </button>
                                      {isSuperAdmin && (
                                        <button
                                          onClick={() => setDeleteConfirmId(item.id)}
                                          className="p-1.5 bg-red-500/20 hover:bg-red-500 text-red-300 hover:text-white rounded-lg transition-all cursor-pointer"
                                          title="Hapus Data IKK"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                    </>
                                  ) : (
                                    <span className="text-[10px] text-slate-500 font-mono italic px-2 py-1 bg-white/5 rounded-md" title="Hanya dapat diisi oleh OPD Pengampu yang berwenang">
                                      Bukan Pengampu
                                    </span>
                                  )}
                                </div>
                              </td>

                              {/* 2. No IKK */}
                              <td className="py-3 px-3 border-r border-white/10 text-center font-mono font-bold text-amber-300 whitespace-nowrap">
                                {item.noIkk}
                              </td>

                              {/* 3. IKK */}
                              <td className="py-3 px-3 border-r border-white/10 min-w-[200px]">
                                <span className="font-extrabold text-white block">{item.namaIkk}</span>
                                <span className="text-[10px] text-slate-400 block">
                                  {item.kategoriUrusan} &bull; {item.urusan}
                                  {item.opdPengampu ? ` &bull; ${item.opdPengampu}` : ''}
                                </span>
                              </td>

                              {/* 4. Sub-Kolom 1: Definisi Parameter */}
                              <td className="py-3 px-3 border-r border-white/10 min-w-[180px]">
                                <div className="space-y-1.5 text-[11px]">
                                  <div className="text-slate-300 border-b border-white/5 pb-1">
                                    <span className="text-amber-400 font-bold font-mono">P1: </span>
                                    <span>{item.param1Nama}</span>
                                  </div>
                                  <div className="text-slate-300">
                                    <span className="text-[#38bdf8] font-bold font-mono">P2: </span>
                                    <span>{item.param2Nama}</span>
                                  </div>
                                </div>
                              </td>

                              {/* 4. Sub-Kolom 2: Nilai Parameter */}
                              <td className="py-3 px-3 border-r border-white/10 text-right min-w-[90px]">
                                <div className="space-y-1.5 text-[11px] font-mono">
                                  <div className="text-emerald-400 font-bold border-b border-white/5 pb-1">
                                    {formatNumberSafe(item.param1Nilai)}
                                  </div>
                                  <div className="text-sky-400 font-bold">
                                    {formatNumberSafe(item.param2Nilai)}
                                  </div>
                                </div>
                              </td>

                              {/* 5. Capaian */}
                              <td className="py-3 px-3 border-r border-white/10 text-right font-mono font-black text-emerald-400 text-sm">
                                {item.capaianPercent}
                              </td>

                              {/* 6. Satuan */}
                              <td className="py-3 px-3 border-r border-white/10 text-center">
                                <span className="px-2.5 py-1 bg-[#071526] text-amber-300 border border-[#D4AF37]/30 font-bold text-[11px] rounded-lg font-mono inline-block">
                                  {item.satuan}
                                </span>
                              </td>

                              {/* 7. Data Dukung */}
                              <td className="py-3 px-3 border-r border-white/10 text-center">
                                {item.dataDukung && item.dataDukung.includes('Ada') ? (
                                  <button
                                    onClick={async () => {
                                      const fileName = item.dataDukung.includes('(') 
                                        ? item.dataDukung.split('(')[1].replace(')', '') 
                                        : `Data_Dukung_${item.noIkk}.pdf`;
                                      const validUrl = await getValidFileUrl(item.dataDukungUrl || '');
                                      setSelectedViewDoc({
                                        id: item.id,
                                        nama: item.namaIkk,
                                        status: '1 Dokumen PDF',
                                        dokumen: fileName,
                                        deskripsi: `Berkas Data Dukung Validasi IKK ${item.noIkk}`,
                                        fileUrl: validUrl
                                      });
                                    }}
                                    className="px-2.5 py-1 bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-white border border-emerald-500/40 rounded-lg text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer transition-all hover:scale-105"
                                    title="Lihat Berkas PDF Data Dukung"
                                  >
                                    <FileText className="w-3 h-3 text-emerald-400 shrink-0" />
                                    <span className="truncate max-w-[120px]">{item.dataDukung}</span>
                                  </button>
                                ) : (
                                  <span className="px-2 py-0.5 bg-amber-500/10 text-amber-400/80 border border-amber-500/20 rounded-md text-[10px] font-bold inline-block">
                                    ⚠️ Belum Upload PDF
                                  </span>
                                )}
                              </td>

                              {/* 8. Permasalahan */}
                              <td className="py-3 px-3 border-r border-white/10">
                                <span className="text-[11px] text-slate-300 block">{item.permasalahan || '-'}</span>
                              </td>

                              {/* 9. Diperbarui */}
                              <td className="py-3 px-3 border-r border-white/10 text-center font-mono text-[11px] text-slate-400 whitespace-nowrap">
                                {item.diperbarui}
                              </td>

                              {/* 10. Status Reviu APIP */}
                              <td className="py-3 px-3 text-center whitespace-nowrap">
                                {renderApipBadge(item.statusApip)}
                              </td>

                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>

            </div>
          )}


        </main>
      </div>

      {/* ====================================================================== */}
      {/* 📌 MODAL IMPOR EXCEL DENGAN DROPDOWN SEARCHABLE PERANGKAT DAERAH (OPD) */}
      {/* ====================================================================== */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
          <div className="bg-[#0A2540] border-2 border-[#D4AF37]/50 rounded-3xl max-w-3xl w-full p-6 shadow-2xl space-y-4 my-8 relative">
            
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-white">Impor Data IKK via Excel (.xlsx)</h3>
                  <span className="text-xs text-slate-400">Unggah Berkas Spreadsheet Sesuai Format Matriks Kemendagri</span>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsImportModalOpen(false);
                  setImportParsedRows([]);
                  setImportHeaderStatus('IDLE');
                }}
                className="p-2 text-slate-400 hover:text-white rounded-xl bg-white/5 hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* SPREADSHEET TARGET SELECTION */}
            <div className="bg-[#071526] p-4 rounded-2xl border border-[#D4AF37]/40 shadow-lg space-y-3">
              <div className="flex items-center gap-2 border-b border-white/10 pb-2">
                <Target className="w-4 h-4 text-[#D4AF37]" />
                <h4 className="text-xs font-black text-[#D4AF37] uppercase tracking-wider">
                  Target Kategori, Urusan &amp; Perangkat Daerah (OPD)
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* 1. Tahun Target */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Tahun Target</label>
                  <select
                    value={importTargetTahun ?? ""}
                    onChange={(e) => {setImportTargetTahun(Number(e.target.value));setImportParsedRows([]);}}
                    className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-2 text-xs text-white font-bold"
                  >
                    {getAvailableYearsUntilCurrent(2020).map((year) => (
                      <option key={year} value={year}>Tahun {year}</option>
                    ))}
                  </select>
                </div>

                {/* 2. Kategori Urusan Target Dropdown */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Kategori Urusan Target</label>
                  <select
                    value={importTargetKategori ?? ""}
                    onChange={(e) => {
                      const newCatName = e.target.value;
                      setImportTargetKategori(newCatName);
                      const newUrusanList = getUrusanListForCategory(newCatName);
                      setImportTargetUrusan(newUrusanList[0]);
                    }}
                    className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-2 text-xs text-white font-bold"
                  >
                    {KATEGORI_DAN_URUSAN_LPPD.map((cat) => (
                      <option key={cat.kategori_id} value={cat.kategori_name}>
                        {cat.kategori_name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 3. Bidang Urusan Target Dropdown */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Bidang Urusan Target</label>
                  <select
                    value={importTargetUrusan ?? ""}
                    onChange={(e) => setImportTargetUrusan(e.target.value)}
                    className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-2 text-xs text-white font-bold"
                  >
                    {getUrusanListForCategory(importTargetKategori).map(u => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* SEARCHABLE DROPDOWN FIELD: PERANGKAT DAERAH / OPD PENGAMPU WITH CODE DISPLAY */}
              <div className="relative pt-1">
                <label className="block text-[11px] font-bold text-[#D4AF37] mb-1 flex items-center justify-between">
                  <span>Perangkat Daerah / OPD Pengampu:</span>
                  <span className="text-[10px] text-slate-400 font-normal">Cari berdasarkan Kode Singkatan (misal: DPKPP, ITDA, PBJ)...</span>
                </label>

                {/* Trigger Button */}
                <div
                  onClick={() => setIsOpdDropdownOpen(!isOpdDropdownOpen)}
                  className="w-full bg-[#0A2540] border border-[#D4AF37]/50 hover:border-[#D4AF37] rounded-xl px-3 py-2 text-xs text-white font-extrabold flex items-center justify-between cursor-pointer transition-all shadow"
                >
                  <div className="flex items-center gap-2 overflow-hidden">
                    <Building2 className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                    <span className="truncate">{importTargetOpd}</span>
                  </div>
                  <ChevronDown className={`w-4 h-4 text-slate-300 transition-transform ${isOpdDropdownOpen ? 'rotate-180' : ''}`} />
                </div>

                {/* Dropdown Menu Overlay */}
                {isOpdDropdownOpen && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 z-40 bg-[#071526] border-2 border-[#D4AF37] rounded-2xl p-2.5 shadow-2xl space-y-2 animate-fadeIn max-h-[280px] overflow-hidden flex flex-col">
                    {/* Search Input */}
                    <div className="relative shrink-0">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={opdSearchQuery ?? ""}
                        onChange={(e) => setOpdSearchQuery(e.target.value)}
                        placeholder="Cari Kode (DPKPP, ITDA, PBJ, DKPS, DP3AKB, DLH)..."
                        className="w-full bg-[#0A2540] border border-white/20 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#D4AF37]"
                        autoFocus
                      />
                    </div>

                    {/* Options List */}
                    <div className="overflow-y-auto max-h-[200px] space-y-1 pr-1">
                      {filteredOpdListImport.length === 0 ? (
                        <div className="p-2 text-center text-xs text-slate-400">Kode / OPD tidak ditemukan</div>
                      ) : (
                        filteredOpdListImport.map((opd) => (
                          <div
                            key={opd.id}
                            onClick={() => {
                              setImportTargetOpd(opd.name);
                              setIsOpdDropdownOpen(false);
                              setOpdSearchQuery('');
                            }}
                            className={`p-2 rounded-xl text-xs font-bold cursor-pointer transition-all flex items-center justify-between ${
                              importTargetOpd === opd.name
                                ? 'bg-[#D4AF37] text-[#0A2540] font-black'
                                : 'hover:bg-white/10 text-slate-200'
                            }`}
                          >
                            <div className="flex items-center gap-2 overflow-hidden">
                              <span className={`px-2 py-0.5 rounded-lg text-[10px] font-mono font-black shrink-0 ${
                                importTargetOpd === opd.name
                                  ? 'bg-[#0A2540] text-[#D4AF37]'
                                  : 'bg-white/10 text-amber-400 border border-amber-400/30'
                              }`}>
                                {opd.code}
                              </span>
                              <span className="truncate">{opd.name}</span>
                            </div>
                            {importTargetOpd === opd.name && <Check className="w-3.5 h-3.5 shrink-0 ml-1" />}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Download Template Section */}
            <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="space-y-0.5">
                <span className="text-xs font-extrabold text-white block">Belum Punya Berkas Format Template?</span>
                <p className="text-[11px] text-slate-400">Unduh format template Excel resmi dengan 12 pemetaan kolom standar.</p>
              </div>
              <button
                onClick={handleDownloadTemplateExcel}
                className="px-4 py-2 bg-[#0A2540] hover:bg-[#D4AF37] text-slate-200 hover:text-[#0A2540] border border-white/20 hover:border-[#D4AF37] font-extrabold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Format Template IKK (.xlsx)</span>
              </button>
            </div>

            {/* Drag & Drop File Upload */}
            <div className="bg-[#071526] p-6 rounded-2xl border-2 border-dashed border-[#D4AF37]/40 hover:border-[#D4AF37] transition-all flex flex-col items-center justify-center text-center space-y-3 relative group cursor-pointer">
              <input
                type="file"
                accept=".xlsx, .xls"
                onChange={handleFileUpload}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-10"
              />
              <UploadCloud className="w-12 h-12 text-[#D4AF37] group-hover:scale-110 transition-transform" />
              <div className="space-y-1">
                <h4 className="text-sm font-extrabold text-white">Klik atau Tarik File Excel ke Sini</h4>
                <p className="text-xs text-slate-400">Mendukung format berkas .XLSX atau .XLS (Maksimal 10MB)</p>
                {importFileName && (
                  <span className="text-xs font-mono font-bold text-amber-300 block pt-1">
                    File Terpilih: {importFileName}
                  </span>
                )}
              </div>
            </div>

            {/* Header Status & Preview Table */}
            {importHeaderStatus !== 'IDLE' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-white">Preview Data Hasil Parsing:</span>
                  {importHeaderStatus === 'VALID' ? (
                    <span className="px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-extrabold rounded-full flex items-center gap-1">
                      <Check className="w-3 h-3" /> Status: Sesuai Format ({importParsedRows.length} Row)
                    </span>
                  ) : (
                    <span className="px-3 py-1 bg-red-500/20 text-red-300 border border-red-500/40 text-[10px] font-extrabold rounded-full flex items-center gap-1">
                      <XCircle className="w-3 h-3" /> Status: Header Tidak Cocok
                    </span>
                  )}
                </div>

                {importParsedRows.length > 0 && (
                  <div className="bg-[#071526] rounded-2xl border border-white/10 overflow-hidden max-h-[220px] overflow-y-auto">
                    <table className="w-full text-left text-[11px] text-slate-300">
                      <thead className="bg-[#0A2540] text-[#D4AF37] uppercase font-bold sticky top-0">
                        <tr>
                          <th className="py-2.5 px-3">NO IKK</th>
                          <th className="py-2.5 px-3">NAMA INDIKATOR (IKK)</th>
                          <th className="py-2.5 px-3 text-right">P1 (PEMBILANG)</th>
                          <th className="py-2.5 px-3 text-right">P2 (PENYEBUT)</th>
                          <th className="py-2.5 px-3 text-right">CAPAIAN</th>
                          <th className="py-2.5 px-3">STATUS APIP</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {importParsedRows.slice(0, 5).map((row, idx) => (
                          <tr key={idx} className="hover:bg-white/5">
                            <td className="py-2.5 px-3 font-mono font-bold text-amber-300">{row.noIkk}</td>
                            <td className="py-2.5 px-3 font-medium text-white max-w-[200px] truncate">{row.namaIkk}</td>
                            <td className="py-2.5 px-3 text-right font-mono">{formatNumberSafe(row.param1Nilai)}</td>
                            <td className="py-2.5 px-3 text-right font-mono">{formatNumberSafe(row.param2Nilai)}</td>
                            <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-400">{formatNumberSafe(row.capaianPercent)}%</td>
                            <td className="py-2.5 px-3">{renderApipBadge(row.statusApip)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
              <button
                type="button"
                disabled={isImporting}
                onClick={() => {
                  if (isImporting) return;
                  setIsImportModalOpen(false);
                  setImportParsedRows([]);
                  setImportHeaderStatus('IDLE');
                }}
                className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>

              <button
                type="button"
                disabled={importHeaderStatus !== 'VALID' || importParsedRows.length === 0 || isImporting}
                onClick={handleProcessImport}
                className={`px-5 py-2.5 font-black text-xs rounded-xl shadow-lg flex items-center gap-2 cursor-pointer transition-all ${
                  importHeaderStatus === 'VALID' && importParsedRows.length > 0 && !isImporting
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white hover:scale-105'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                {isImporting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Menyimpan ke Database...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Proses Impor Data</span>
                  </>
                )}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ====================================================================== */}
      {/* MODAL DRILL-DOWN DETAIL PERANGKAT DAERAH (OPD)                         */}
      {/* ====================================================================== */}
      {selectedOpdDetail && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
          <div className="bg-[#0A2540] border-2 border-[#D4AF37]/50 rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-4 my-8">
            
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#D4AF37]/20 border border-[#D4AF37]/40 text-[#D4AF37] flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-white">{selectedOpdDetail.namaOpd}</h3>
                  <span className="text-xs text-slate-400 font-mono">
                    Target: {selectedOpdDetail.totalIkk} IKK &bull; Capaian: {selectedOpdDetail.progresPercent}%
                  </span>
                </div>
              </div>
              <button
                onClick={() => setSelectedOpdDetail(null)}
                className="p-2 text-slate-400 hover:text-white rounded-xl bg-white/5 hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content List IKK OPD */}
            <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
              {selectedOpdDetail.ikkItems.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs">
                  Belum ada data IKK terdaftar untuk OPD ini.
                </div>
              ) : (
                selectedOpdDetail.ikkItems.map((item, idx) => (
                  <div key={idx} className="bg-[#071526] p-4 rounded-2xl border border-white/10 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[10px] font-mono text-amber-300 font-extrabold block">No. {item.noIkk}</span>
                        <h4 className="text-xs font-extrabold text-white mt-0.5">{item.namaIkk}</h4>
                      </div>
                      <div>
                        {renderApipBadge(item.statusApip)}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-white/5 flex items-center gap-4 text-xs">
                      {/* Status Nilai */}
                      <div className="flex items-center gap-1.5">
                        {item.isNilaiTerisi ? (
                          <span className="text-emerald-400 font-bold flex items-center gap-1 text-[11px]">
                            <Check className="w-3.5 h-3.5 text-emerald-400" /> Nilai Terisi
                          </span>
                        ) : (
                          <span className="text-red-400 font-bold flex items-center gap-1 text-[11px]">
                            <XCircle className="w-3.5 h-3.5 text-red-400" /> Nilai Belum Terisi
                          </span>
                        )}
                      </div>

                      {/* Status Data Dukung */}
                      <div className="flex items-center gap-1.5">
                        {item.isDataDukungUploaded ? (
                          <span className="text-sky-400 font-bold flex items-center gap-1 text-[11px]">
                            <Check className="w-3.5 h-3.5 text-sky-400" /> Data Dukung Uploaded
                          </span>
                        ) : (
                          <span className="text-amber-400 font-bold flex items-center gap-1 text-[11px]">
                            <XCircle className="w-3.5 h-3.5 text-amber-400" /> Belum Upload PDF
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="flex items-center justify-end pt-3 border-t border-white/10">
              <button
                onClick={() => setSelectedOpdDetail(null)}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                Tutup Detail
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ====================================================================== */}
      {/* MODAL VIEW DOCUMENT WITH RESPONSIVE LAYOUT, SAFE URL & NATIVE DOWNLOAD */}
      {/* ====================================================================== */}
      {selectedViewDoc && (
        <DocPreviewModal
          isOpen={!!selectedViewDoc}
          onClose={() => setSelectedViewDoc(null)}
          docTitle={selectedViewDoc.nama}
          docFileName={selectedViewDoc.dokumen}
          fileUrl={activePdfBlobUrl || selectedViewDoc.fileUrl}
        />
      )}

      {/* ====================================================================== */}
      {/* MODAL FORM CREATE / EDIT IKK WITH SEARCHABLE OPD & PDF FILE UPLOADER   */}
      {/* ====================================================================== */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
          <div className="bg-[#0A2540] border-2 border-[#D4AF37]/50 rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-4 my-8">
            
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#D4AF37]/20 border border-[#D4AF37]/40 text-[#D4AF37] flex items-center justify-center">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-white">
                    {isSuperAdmin
                      ? (editingIkk ? 'Edit Konfigurasi & Data IKK' : 'Tambah Data Indikator (IKK) Baru')
                      : 'Isi & Perbarui Data Capaian IKK'}
                  </h3>
                  <span className="text-xs text-slate-400">
                    {isSuperAdmin
                      ? 'Pengisian Form Parameter Kinerja LPPD (Mode Super Admin)'
                      : `Pengisian Capaian Data IKK Pengampu: ${formOpdPengampu}`}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 text-slate-400 hover:text-white rounded-xl bg-white/5 hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="space-y-4">
              
              {/* TAMPILAN KHUSUS NON-SUPER ADMIN: RINGKASAN METADATA IKK TERKUNCI (READ-ONLY) */}
              {!isSuperAdmin ? (
                <div className="bg-[#071526] p-4 rounded-2xl border border-blue-500/30 space-y-2">
                  <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
                    <span className="text-[11px] font-mono text-amber-300 font-bold uppercase">
                      Tahun {formTahun} &bull; {formTriwulan}
                    </span>
                    <span className="text-[10px] font-mono font-extrabold text-[#D4AF37] bg-amber-500/20 px-2.5 py-0.5 rounded-full border border-amber-500/30">
                      No. IKK: {formNoIkk}
                    </span>
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-white">{formNamaIkk}</h4>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {formKategori} &bull; {formUrusan}
                    </p>
                  </div>
                  <div className="pt-1.5 border-t border-white/5 flex items-center justify-between text-[11px] text-blue-300">
                    <div className="flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                      <span>OPD Pengampu: <strong className="text-white font-bold">{formOpdPengampu}</strong></span>
                    </div>
                    <span className="text-[10px] text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                      Terverifikasi Akses OPD
                    </span>
                  </div>
                </div>
              ) : (
                /* TAMPILAN LENGKAP SUPER ADMIN: KONTROL PENUH STRUKTUR IKK */
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Tahun Laporan</label>
                      <select
                        disabled={Boolean(editingIkk)} value={formTahun ?? ""}
                        onChange={(e) => setFormTahun(Number(e.target.value))}
                        className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-2 text-xs text-white font-bold"
                      >
                        {getAvailableYearsUntilCurrent(2020).map((year) => (
                          <option key={year} value={year}>{year}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Nomor IKK</label>
                      <input
                        type="text"
                        value={formNoIkk ?? ""}
                        onChange={(e) => setFormNoIkk(e.target.value)}
                        className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-2 text-xs text-white font-mono font-bold"
                        placeholder="Contoh: 1.01.01"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Periode Triwulan</label>
                      <select
                        value={formTriwulan ?? ""}
                        onChange={(e) => setFormTriwulan(e.target.value as any)}
                        className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-2 text-xs text-white font-bold"
                      >
                        <option value="Triwulan I">Triwulan I</option>
                        <option value="Triwulan II">Triwulan II</option>
                        <option value="Triwulan III">Triwulan III</option>
                        <option value="Triwulan IV">Triwulan IV</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Kategori Urusan Dropdown */}
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Kategori Urusan</label>
                      <select
                        value={formKategori ?? ""}
                        onChange={(e) => {
                          const newCatName = e.target.value;
                          setFormKategori(newCatName);
                          const newUrusanList = getUrusanListForCategory(newCatName);
                          setFormUrusan(newUrusanList[0]);
                        }}
                        className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-2 text-xs text-white font-bold"
                      >
                        {KATEGORI_DAN_URUSAN_LPPD.map((cat) => (
                          <option key={cat.kategori_id} value={cat.kategori_name}>
                            {cat.kategori_name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Bidang Urusan Dropdown */}
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Bidang Urusan</label>
                      <select
                        value={formUrusan ?? ""}
                        onChange={(e) => setFormUrusan(e.target.value)}
                        className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-2 text-xs text-white font-bold"
                      >
                        {getUrusanListForCategory(formKategori).map(u => (
                          <option key={u} value={u}>{u}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* SEARCHABLE DROPDOWN FIELD IN MANUAL CRUD FORM: PERANGKAT DAERAH PENGAMPU WITH CODE DISPLAY */}
                  <div className="relative">
                    <label className="block text-xs font-bold text-[#D4AF37] mb-1 flex items-center justify-between">
                      <span>Perangkat Daerah / OPD Pengampu:</span>
                      <span className="text-[10px] text-slate-400 font-normal">Cari berdasarkan Kode Singkatan (misal: DPKPP, ITDA, PBJ)...</span>
                    </label>

                    {/* Trigger Button */}
                    <div
                      onClick={() => setIsFormOpdDropdownOpen(!isFormOpdDropdownOpen)}
                      className="w-full bg-[#071526] border border-[#D4AF37]/50 hover:border-[#D4AF37] rounded-xl px-3 py-2 text-xs text-white font-extrabold flex items-center justify-between cursor-pointer transition-all shadow"
                    >
                      <div className="flex items-center gap-2 overflow-hidden">
                        <Building2 className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                        <span className="truncate">{formOpdPengampu}</span>
                      </div>
                      <ChevronDown className={`w-4 h-4 text-slate-300 transition-transform ${isFormOpdDropdownOpen ? 'rotate-180' : ''}`} />
                    </div>

                    {/* Dropdown Menu Overlay */}
                    {isFormOpdDropdownOpen && (
                      <div className="absolute left-0 right-0 top-full mt-1.5 z-40 bg-[#071526] border-2 border-[#D4AF37] rounded-2xl p-2.5 shadow-2xl space-y-2 animate-fadeIn max-h-[280px] overflow-hidden flex flex-col">
                        {/* Search Input */}
                        <div className="relative shrink-0">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                          <input
                            type="text"
                            value={formOpdSearchQuery ?? ""}
                            onChange={(e) => setFormOpdSearchQuery(e.target.value)}
                            placeholder="Cari Kode (DPKPP, ITDA, PBJ, DKPS, DP3AKB)..."
                            className="w-full bg-[#0A2540] border border-white/20 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#D4AF37]"
                            autoFocus
                          />
                        </div>

                        {/* Options List */}
                        <div className="overflow-y-auto max-h-[200px] space-y-1 pr-1">
                          {filteredOpdListForm.length === 0 ? (
                            <div className="p-2 text-center text-xs text-slate-400">Kode / OPD tidak ditemukan</div>
                          ) : (
                            filteredOpdListForm.map((opd) => (
                              <div
                                key={opd.id}
                                onClick={() => {
                                  setFormOpdPengampu(opd.name);
                                  setIsFormOpdDropdownOpen(false);
                                  setFormOpdSearchQuery('');
                                }}
                                className={`p-2 rounded-xl text-xs font-bold cursor-pointer transition-all flex items-center justify-between ${
                                  formOpdPengampu === opd.name
                                    ? 'bg-[#D4AF37] text-[#0A2540] font-black'
                                    : 'hover:bg-white/10 text-slate-200'
                                }`}
                              >
                                <div className="flex items-center gap-2 overflow-hidden">
                                  <span className={`px-2 py-0.5 rounded-lg text-[10px] font-mono font-black shrink-0 ${
                                    formOpdPengampu === opd.name
                                      ? 'bg-[#0A2540] text-[#D4AF37]'
                                      : 'bg-white/10 text-amber-400 border border-amber-400/30'
                                  }`}>
                                    {opd.code}
                                  </span>
                                  <span className="truncate">{opd.name}</span>
                                </div>
                                {formOpdPengampu === opd.name && <Check className="w-3.5 h-3.5 shrink-0 ml-1" />}
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Judul / Nama Indikator Kinerja Kunci (IKK)</label>
                    <input
                      type="text"
                      value={formNamaIkk ?? ""}
                      onChange={(e) => setFormNamaIkk(e.target.value)}
                      className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-2 text-xs text-white font-bold"
                      placeholder="Masukkan nama indikator kinerja kunci..."
                      required
                    />
                  </div>
                </>
              )}

              {/* Parameter 1 */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-[#071526] rounded-xl border border-white/10">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Elemen Parameter 1 (Pembilang)</label>
                  <input
                    type="text"
                    value={formParam1Nama ?? ""}
                    onChange={(e) => setFormParam1Nama(e.target.value)}
                    className="w-full bg-[#0A2540] border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    placeholder="Nama Parameter 1..."
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-emerald-400 mb-1">Nilai P1</label>
                  <input
                    type="number"
                    step="any"
                    value={formParam1Nilai ?? ""}
                    onChange={(e) => setFormParam1Nilai(Number(e.target.value))}
                    className="w-full bg-[#0A2540] border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono font-bold"
                  />
                </div>
              </div>

              {/* Parameter 2 */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-[#071526] rounded-xl border border-white/10">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Elemen Parameter 2 (Penyebut)</label>
                  <input
                    type="text"
                    value={formParam2Nama ?? ""}
                    onChange={(e) => setFormParam2Nama(e.target.value)}
                    className="w-full bg-[#0A2540] border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    placeholder="Nama Parameter 2..."
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-blue-400 mb-1">Nilai P2</label>
                  <input
                    type="number"
                    step="any"
                    value={formParam2Nilai ?? ""}
                    onChange={(e) => setFormParam2Nilai(Number(e.target.value))}
                    className="w-full bg-[#0A2540] border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Satuan Data</label>
                  <input
                    type="text"
                    value={formSatuan ?? ""}
                    onChange={(e) => setFormSatuan(e.target.value)}
                    className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-2 text-xs text-white font-bold"
                  />
                </div>

                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="block text-xs font-bold text-slate-300">
                      Status Review APIP
                    </label>
                    {!isSuperAdmin && (
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-md">
                        <Lock className="w-3 h-3 text-amber-400 shrink-0" /> Dikunci oleh Inspektorat / Super Admin
                      </span>
                    )}
                  </div>
                  <select
                    id="status-review-apip-select"
                    disabled={!isSuperAdmin}
                    value={formStatusApip ?? "DRAFT"}
                    onChange={(e) => setFormStatusApip(e.target.value as any)}
                    className={`w-full border rounded-xl px-3 py-2 text-xs font-bold transition-all ${
                      !isSuperAdmin
                        ? 'bg-slate-900/80 border-slate-700/60 text-slate-400 cursor-not-allowed opacity-75 shadow-inner'
                        : 'bg-[#071526] border-white/20 text-white cursor-pointer hover:border-blue-400 focus:outline-none focus:border-blue-500'
                    }`}
                  >
                    <option value="DRAFT">DRAFT</option>
                    <option value="DIAJUKAN REVIEW">DIAJUKAN REVIEW</option>
                    <option value="DALAM REVIEW">DALAM REVIEW</option>
                    <option value="DIKEMBALIKAN">DIKEMBALIKAN</option>
                    <option value="DISETUJUI">DISETUJUI</option>
                    <option value="BELUM ISI DATA">BELUM ISI DATA</option>
                  </select>
                  {!isSuperAdmin && (
                    <p className="text-[10px] text-slate-400 mt-1.5 flex items-center gap-1.5">
                      <span className="text-amber-400 font-bold">ℹ️ Catatan:</span>
                      Status reviu APIP hanya dapat diubah dan diverifikasi langsung oleh Inspektorat Daerah / Super Admin.
                    </p>
                  )}
                </div>
              </div>

              {/* UPLOADER BERKAS DATA DUKUNG (.PDF) INTERAKTIF */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-300">
                  Unggah Berkas Data Dukung (.pdf - Max 1 MB)
                </label>
                
                {!formDataDukung || formDataDukung === 'Belum Upload' || formDataDukung === 'Tidak Ada' ? (
                  <div className="bg-[#071526] p-4 rounded-2xl border-2 border-dashed border-[#D4AF37]/40 hover:border-[#D4AF37] transition-all flex flex-col items-center justify-center text-center relative group cursor-pointer">
                    <input
                      type="file"
                      accept=".pdf"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        if (file.size > 10 * 1024 * 1024) {
                          alert('⚠️ Ukuran berkas PDF melebihi 10 MB!');
                          return;
                        }
                        const sizeKb = `${(file.size / 1024).toFixed(1)} KB`;
                        const blobUrl = URL.createObjectURL(file);
                        setFormDataDukung(`Ada (${file.name})`);
                        setFormDataDukungUrl(blobUrl);
                        setFormDataDukungSize(sizeKb);
                        setFormSelectedFile(file);
                        showToast(`📄 Berkas PDF ${file.name} berhasil dipilih!`);
                      }}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-10"
                    />
                    <FileUp className="w-8 h-8 text-[#D4AF37] group-hover:scale-110 transition-transform mb-1" />
                    <span className="text-xs font-extrabold text-white">Unggah Berkas Data Dukung (.pdf)</span>
                    <span className="text-[10px] text-slate-400">Klik atau tarik file PDF di sini (Maksimal 10 MB)</span>
                  </div>
                ) : (
                  <div className="bg-[#071526] p-3 rounded-2xl border border-emerald-500/40 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 overflow-hidden">
                      <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="flex flex-col overflow-hidden">
                        <span className="text-xs font-bold text-white truncate">{formDataDukung}</span>
                        <span className="text-[10px] text-emerald-400 font-mono font-semibold">{formDataDukungSize || 'Ukuran tidak tersedia'}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          const fileName = formDataDukung.includes('(') ? formDataDukung.split('(')[1].replace(')', '') : 'Data_Dukung.pdf';
                          const validUrl = await getValidFileUrl(formDataDukungUrl || '');
                          setSelectedViewDoc({
                            id: 'preview-pdf',
                            nama: formNamaIkk || 'Dokumen Data Dukung IKK',
                            status: '1 Dokumen PDF',
                            dokumen: fileName,
                            deskripsi: `Berkas PDF data dukung resmi untuk IKK ${formNoIkk}`,
                            fileUrl: validUrl
                          });
                        }}
                        className="px-2.5 py-1.5 bg-sky-500/20 hover:bg-sky-500 text-sky-300 hover:text-white rounded-lg text-xs font-extrabold flex items-center gap-1 transition-all cursor-pointer"
                        title="Preview PDF"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Preview</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setFormDataDukung('Belum Upload');
                          setFormDataDukungUrl('');
                          setFormDataDukungSize('');
                          setFormSelectedFile(null);
                        }}
                        className="p-1.5 bg-red-500/20 hover:bg-red-500 text-red-300 hover:text-[#0A2540] rounded-lg transition-all cursor-pointer"
                        title="Hapus / Ganti Berkas"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Catatan Permasalahan / Keterangan</label>
                <textarea
                  rows={2}
                  value={formPermasalahan ?? ""}
                  onChange={(e) => setFormPermasalahan(e.target.value)}
                  className="w-full bg-[#071526] border border-white/20 rounded-xl p-3 text-xs text-white resize-none"
                  placeholder="Catatan hambatan atau kendala lapangan..."
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit" disabled={saving}
                  className="px-5 py-2.5 bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] text-[#0A2540] font-black text-xs rounded-xl shadow-lg cursor-pointer transition-all hover:scale-105"
                >
                  {isSuperAdmin ? (editingIkk ? 'Simpan Perubahan' : 'Tambah Data IKK') : 'Simpan Data Capaian IKK'}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* ====================================================================== */}
      {/* MODAL CONFIRM DELETE                                                   */}
      {/* ====================================================================== */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-[#0A2540] border-2 border-red-500/50 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 text-center">
            <div className="w-16 h-16 rounded-full bg-red-500/20 text-red-400 border border-red-500/50 flex items-center justify-center mx-auto shadow-lg">
              <AlertTriangle className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <h3 className="text-lg font-extrabold text-white">Konfirmasi Hapus Data IKK</h3>
              <p className="text-xs text-slate-300">
                Apakah Anda yakin ingin menghapus data Indikator Kinerja Kunci ini secara permanen?
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={() => handleDeleteIkk(deleteConfirmId)}
                className="px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white font-extrabold text-xs rounded-xl shadow-lg cursor-pointer"
              >
                Ya, Hapus Data
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 📌 MODAL EDIT CAPAIAN INDIKATOR MAKRO (SUPER ADMIN ONLY) */}
      {editingMacro && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
          <div className="bg-[#0A2540] border-2 border-[#D4AF37]/50 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#D4AF37]/20 border border-[#D4AF37]/40 text-[#D4AF37] flex items-center justify-center">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-white">Edit Capaian Indikator Makro</h3>
                  <span className="text-xs text-[#D4AF37] font-mono font-bold">{editingMacro.title}</span>
                </div>
              </div>
              <button
                onClick={() => setEditingMacro(null)}
                className="p-2 text-slate-400 hover:text-white rounded-xl bg-white/5 hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMacroEdit} className="space-y-4">
              <div className="space-y-3 bg-[#071526] p-4 rounded-2xl border border-white/10">
                <span className="text-xs font-extrabold text-white block border-b border-white/10 pb-2">
                  Nilai Capaian Per Tahun (Satuan: {editingMacro.unit})
                </span>
                <div className="grid grid-cols-5 gap-2">
                  {macroYears.map((yr) => (
                    <div key={yr}>
                      <label className="block text-[11px] font-mono font-bold text-amber-300 mb-1 text-center">{yr}</label>
                      <input
                        type="number"
                        step="any"
                        disabled={locked(Number(yr)) || !periodReady} value={formMacroValues[yr] ?? ''}
                        onChange={(e) => setFormMacroValues({ ...formMacroValues, [yr]: e.target.value === '' ? '' : Number(e.target.value) })}
                        className="w-full bg-[#0A2540] border border-white/20 focus:border-[#D4AF37] rounded-xl p-2 text-xs text-white font-mono font-bold text-center"

                      />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Status Keterangan Tren / Tahun</label>
                <input
                  type="text"
                  value={formMacroTrend ?? ""}
                  onChange={(e) => setFormMacroTrend(e.target.value)}
                  className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3 py-2 text-xs text-white font-bold"
                  placeholder="Misal: (Menurun), (Membaik), (Meningkat), (Pemerataan Baik), (Tahunan)"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setEditingMacro(null)}
                  className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit" disabled={saving}
                  className="px-5 py-2.5 bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] text-[#0A2540] font-black text-xs rounded-xl shadow-lg cursor-pointer transition-all hover:scale-105"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 📌 MODAL EDIT & UNGGAH DOKUMEN MUATAN KINERJA LPPD (SUPER ADMIN ONLY) */}
      {isDocModalOpen && editingDoc && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
          <div className="bg-[#0A2540] border-2 border-[#D4AF37]/50 rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-4 my-8">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#D4AF37]/20 border border-[#D4AF37]/40 text-[#D4AF37] flex items-center justify-center shadow">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-white">Edit & Unggah Dokumen LPPD</h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[11px] font-mono font-bold text-[#D4AF37]">Tahun {docYearFilter}</span>
                    <span className="text-[10px] text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                      Khusus Super Admin
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsDocModalOpen(false)}
                className="p-2 text-slate-400 hover:text-white rounded-xl bg-white/5 hover:bg-white/10 cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDocModal} className="space-y-4">
              {/* Judul Dokumen */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Nama / Judul Dokumen Muatan LPPD <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={formDocNama ?? ""}
                  onChange={(e) => setFormDocNama(e.target.value)}
                  className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2.5 text-xs text-white font-bold focus:outline-none"
                  placeholder="Contoh: SURAT PERNYATAAN APIP, COVER, BAB I PENDAHULUAN..."
                  required
                />
              </div>

              {/* Deskripsi Dokumen */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Deskripsi / Keterangan Dokumen
                </label>
                <textarea
                  rows={3}
                  value={formDocDeskripsi ?? ""}
                  onChange={(e) => setFormDocDeskripsi(e.target.value)}
                  className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl p-3 text-xs text-white resize-none focus:outline-none"
                  placeholder="Penjelasan ringkas mengenai substansi berkas dokumen..."
                />
              </div>

              {/* Unggah Berkas Dokumen Section */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#D4AF37] flex items-center justify-between">
                  <span>Unggah Berkas Resmi (PDF / DOCX / XLSX - Maks. 25 MB)</span>
                  {formDocFileName && (
                    <span className="text-[10px] text-emerald-400 font-bold">✓ Berkas Terlampir</span>
                  )}
                </label>

                {!formDocFileName ? (
                  <div className="bg-[#071526] p-5 rounded-2xl border-2 border-dashed border-[#D4AF37]/40 hover:border-[#D4AF37] transition-all flex flex-col items-center justify-center text-center relative group cursor-pointer">
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,.xlsx,.xls,.zip"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        if (file.size > 25 * 1024 * 1024) {
                          alert('⚠️ Ukuran berkas melebihi batas 25 MB!');
                          return;
                        }

                        const sizeStr = file.size > 1024 * 1024 
                          ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
                          : `${(file.size / 1024).toFixed(1)} KB`;

                        const reader = new FileReader();
                        reader.onload = (event) => {
                          const base64Url = event.target?.result as string;
                          setFormDocFileUrl(base64Url);
                          setFormDocFileName(file.name);
                          setFormDocFileSize(sizeStr);
                          showToast(`📄 Berkas ${file.name} siap disimpan!`);
                        };
                        reader.readAsDataURL(file);
                      }}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-10"
                    />
                    <UploadCloud className="w-9 h-9 text-[#D4AF37] group-hover:scale-110 transition-transform mb-1.5" />
                    <span className="text-xs font-extrabold text-white">
                      Klik atau Tarik Berkas Dokumen ke Sini
                    </span>
                    <span className="text-[10px] text-slate-400 mt-0.5">
                      Mendukung format PDF, Word (.docx), Excel (.xlsx), atau Zip
                    </span>
                  </div>
                ) : (
                  <div className="bg-[#071526] p-3.5 rounded-2xl border border-emerald-500/40 flex items-center justify-between gap-3 shadow-inner">
                    <div className="flex items-center gap-3 overflow-hidden">
                      <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="flex flex-col overflow-hidden">
                        <span className="text-xs font-bold text-white truncate" title={formDocFileName}>
                          {formDocFileName}
                        </span>
                        <span className="text-[10px] text-emerald-400 font-mono font-semibold">
                          {formDocFileSize || 'Dokumen Siap'} &bull; Status: 1 Dokumen Terunggah
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {formDocFileUrl && formDocFileUrl.startsWith('data:application/pdf') && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedViewDoc({
                              id: 'temp-preview',
                              nama: formDocNama || 'Preview Dokumen',
                              status: '1 Dokumen',
                              dokumen: formDocFileName,
                              deskripsi: formDocDeskripsi || '',
                              fileUrl: formDocFileUrl
                            });
                          }}
                          className="px-2.5 py-1.5 bg-sky-500/20 hover:bg-sky-500 text-sky-300 hover:text-white rounded-xl text-xs font-bold flex items-center gap-1 transition-all cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Preview</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={handleRemoveDocFile}
                        className="px-2.5 py-1.5 bg-red-500/20 hover:bg-red-500 text-red-300 hover:text-white rounded-xl text-xs font-bold flex items-center gap-1 transition-all cursor-pointer"
                        title="Hapus / Ganti Berkas"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus Berkas</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer Modal Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setIsDocModalOpen(false)}
                  className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl cursor-pointer transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit" disabled={saving}
                  className="px-5 py-2.5 bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] text-[#0A2540] font-black text-xs rounded-xl shadow-lg cursor-pointer transition-all hover:scale-105 flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#0A2540]" />
                  <span>Simpan Dokumen</span>
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* Universal App Footer */}
      <AppFooter />
    </div>
  );
}
