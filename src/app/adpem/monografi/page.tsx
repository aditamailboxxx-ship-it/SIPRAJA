'use client';

import { reportingYear } from '@/lib/dateUtils';
import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Home,
  ChevronRight,
  BarChart3,
  Building2,
  Users,
  MapPin,
  FileSpreadsheet,
  ArrowLeft,
  Shield,
  ShieldCheck,
  Award,
  Sparkles,
  UserCheck,
  Scale,
  ShieldAlert,
  HeartPulse,
  GraduationCap,
  Landmark,
  Save,
  Download,
  FileText,
  Lock,
  Edit3,
  ChevronDown,
  Activity,
  Layers,
  DollarSign,
  Briefcase,
  BookOpen,
  PieChart,
  Flame,
  TreePine,
  HelpCircle,
  TrendingUp,
  Clock,
  Compass,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Info,
  Eye,
  RefreshCw,
  Printer,
  Search
} from 'lucide-react';
import { getSimkerdaSession, isSuperAdminRole, isAdminKecamatanRole, isAdminKelurahanRole, SimkerdaUser } from '@/lib/simkerdaAuth';
import { SimkerdaNavbar } from '@/components/simkerda/Navbar';
import { AppFooter } from '@/components/layout/AppFooter';
import { getAvailableYearsUntilCurrent } from '@/lib/dateUtils';
import {
  MonografiRecord,
  MonografiStatus,
  RiwayatJabatanItem,
  fetchAllMonografiFromSupabase,
  fetchKelurahanMonografi,
  saveMonografiToSupabase,
  updateMonografiStatus,
  exportMonografiToExcel,
  exportMonografiToPDF,
  createDefaultMonografiRecord,
  computeAggregatedMonografiRecord,
  KELURAHAN_BY_KECAMATAN,
  ALL_15_KELURAHAN
} from '@/lib/monografiStore';
import { MonografiPdfPreviewModal } from '@/components/monografi/MonografiPdfTemplate';
import { MonografiStatusBanner } from '@/components/monografi/MonografiStatusBanner';
import { MonografiDashboardTab } from '@/components/monografi/MonografiDashboardTab';
import { MonografiVerifikatorTab } from '@/components/monografi/MonografiVerifikatorTab';

const ALL_KELURAHAN_LIST = [
  { nama: 'Tanjung Laut', kecamatan: 'Bontang Selatan' },
  { nama: 'Tanjung Laut Indah', kecamatan: 'Bontang Selatan' },
  { nama: 'Berbas Tengah', kecamatan: 'Bontang Selatan' },
  { nama: 'Berbas Pantai', kecamatan: 'Bontang Selatan' },
  { nama: 'Satimpo', kecamatan: 'Bontang Selatan' },
  { nama: 'Bontang Lestari', kecamatan: 'Bontang Selatan' },
  { nama: 'Api-Api', kecamatan: 'Bontang Utara' },
  { nama: 'Bontang Kuala', kecamatan: 'Bontang Utara' },
  { nama: 'Bontang Baru', kecamatan: 'Bontang Utara' },
  { nama: 'Loktuan', kecamatan: 'Bontang Utara' },
  { nama: 'Guntung', kecamatan: 'Bontang Utara' },
  { nama: 'Gunung Elai', kecamatan: 'Bontang Utara' },
  { nama: 'Belimbing', kecamatan: 'Bontang Barat' },
  { nama: 'Telihan', kecamatan: 'Bontang Barat' },
  { nama: 'Kanaan', kecamatan: 'Bontang Barat' },
];

export default function DigitalMonografiPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<SimkerdaUser | null>(null);

  // Active Navigation Tab: 'dashboard' | 'input' | 'verifikator'
  const [activeTab, setActiveTab] = useState<'dashboard' | 'input' | 'verifikator'>('dashboard');
  const [sidebarSearch, setSidebarSearch] = useState<string>('');

  // View & Mode State
  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [selectedKelurahanName, setSelectedKelurahanName] = useState<string>('KOTA_BONTANG');
  const [selectedSemester, setSelectedSemester] = useState<'Semester I' | 'Semester II'>('Semester I');
  const [selectedYear, setSelectedYear] = useState<number>(reportingYear());

  // Tabs for View & Edit
  const [activeMainTab, setActiveMainTab] = useState<'tab1' | 'tab2' | 'tab3' | 'tab4'>('tab1');
  const [activeEditTab, setActiveEditTab] = useState<'tab1' | 'tab2' | 'tab3' | 'tab4'>('tab1');

  const [showExportMenu, setShowExportMenu] = useState<boolean>(false);
  const [isPdfPreviewOpen, setIsPdfPreviewOpen] = useState<boolean>(false);
  const [db, setDb] = useState<Record<string, MonografiRecord>>({});
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Form State when in Edit Mode
  const [formRecord, setFormRecord] = useState<MonografiRecord | null>(null);
  const [ageRangeError, setAgeRangeError] = useState<boolean>(false);
  const [ageValidationAlert, setAgeValidationAlert] = useState<{
    isOpen: boolean;
    message: string;
    totalPenduduk: number;
    totalUsia: number;
  } | null>(null);

  // Aggregation Scope checks
  const isCityScope = selectedKelurahanName === 'KOTA_BONTANG';
  const isKecamatanScope =
    selectedKelurahanName === 'KEC_BONTANG_SELATAN' ||
    selectedKelurahanName === 'KEC_BONTANG_UTARA' ||
    selectedKelurahanName === 'KEC_BONTANG_BARAT';
  const isAggregatedScope = isCityScope || isKecamatanScope;

  const isSuperAdmin = useMemo(() => {
    return isSuperAdminRole(currentUser?.role);
  }, [currentUser]);

  useEffect(() => {
    const pageTitle = isCityScope
      ? 'Kota Bontang'
      : isKecamatanScope
      ? (selectedKelurahanName === 'KEC_BONTANG_SELATAN' ? 'Kec. Bontang Selatan' : selectedKelurahanName === 'KEC_BONTANG_UTARA' ? 'Kec. Bontang Utara' : 'Kec. Bontang Barat')
      : `Kelurahan ${selectedKelurahanName}`;
    document.title = `Monografi ${pageTitle} | Setda Kota Bontang`;

    const user = getSimkerdaSession();
    setCurrentUser(user);

    // Initial default tab assignment based on user role
    if (user) {
      if (isSuperAdminRole(user.role)) {
        // Super admin default tab is dashboard
      } else {
        // Kelurahan or OPD admin starts on 'input' tab
        setActiveTab('input');
      }
    }

    // Load available years from localStorage
    const handleSync = (e: any) => {
      if (e.detail) {
        setDb(prev => ({ ...prev, [e.detail.nama_kelurahan]: e.detail }));
      }
    };

    window.addEventListener('simkerda_monografi_synced', handleSync);
    return () => {
      window.removeEventListener('simkerda_monografi_synced', handleSync);
    };
  }, [selectedKelurahanName, isCityScope, isKecamatanScope]);

  // If user is not super admin and activeTab is 'verifikator', fallback to 'input'
  useEffect(() => {
    if (currentUser && !isSuperAdminRole(currentUser.role) && activeTab === 'verifikator') {
      setActiveTab('input');
    }
  }, [currentUser, activeTab]);

  // Fetch Supabase data whenever selectedYear or selectedSemester changes
  useEffect(() => {
    setIsLoading(true);
    fetchAllMonografiFromSupabase(selectedYear, selectedSemester).then((data) => {
      setDb(data);
      setIsLoading(false);
    });
  }, [selectedYear, selectedSemester]);

  // Read Active Record (Compiled Aggregation or Individual Kelurahan)
  const data: MonografiRecord = useMemo(() => {
    if (isAggregatedScope) {
      return computeAggregatedMonografiRecord(
        db,
        selectedKelurahanName as any,
        selectedSemester,
        selectedYear
      );
    }
    if (db[selectedKelurahanName]) {
      return db[selectedKelurahanName];
    }
    let kec = 'Bontang Selatan';
    if (['Api-Api', 'Bontang Kuala', 'Bontang Baru', 'Loktuan', 'Guntung', 'Gunung Elai'].includes(selectedKelurahanName)) {
      kec = 'Bontang Utara';
    } else if (['Belimbing', 'Telihan', 'Kanaan'].includes(selectedKelurahanName)) {
      kec = 'Bontang Barat';
    }
    return createDefaultMonografiRecord(selectedKelurahanName, kec, {
      periode_semester: selectedSemester,
      tahun_anggaran: selectedYear
    });
  }, [selectedKelurahanName, db, selectedSemester, selectedYear, isAggregatedScope]);

  // Current record & status workflow
  const currentRecord: MonografiRecord = useMemo(() => {
    return db[selectedKelurahanName] || data;
  }, [db, selectedKelurahanName, data]);

  const currentStatus: MonografiStatus = useMemo(() => {
    return currentRecord?.status || 'draf';
  }, [currentRecord]);

  // When status is 'menunggu_verifikasi' or 'terverifikasi', form is locked (read-only)
  const isLockedByStatus = useMemo(() => {
    if (isAggregatedScope) return false;
    return currentStatus === 'menunggu_verifikasi' || currentStatus === 'terverifikasi';
  }, [isAggregatedScope, currentStatus]);

  // Number of items pending verification for badge
  const pendingCount = useMemo(() => {
    return ALL_15_KELURAHAN.filter(k => db[k]?.status === 'menunggu_verifikasi').length;
  }, [db]);
  const pendingVerificationCount = pendingCount;

  // Role extraction and permission assignment
  const userScope = useMemo(() => {
    if (!currentUser) return { type: 'NONE', target: '' };
    
    const role = (currentUser.role || '').toUpperCase();
    const rawUnit = `${currentUser.subUnit || ''} ${currentUser.institution || ''} ${currentUser.name || ''}`.toUpperCase();
    
    if (isSuperAdminRole(currentUser.role)) {
      return { type: 'SUPER', target: 'ALL' };
    }

    // Check Kecamatan Admin
    if (role.includes('KECAMATAN') || rawUnit.includes('KECAMATAN')) {
      if (rawUnit.includes('SELATAN')) return { type: 'KECAMATAN', target: 'KEC_BONTANG_SELATAN' };
      if (rawUnit.includes('UTARA')) return { type: 'KECAMATAN', target: 'KEC_BONTANG_UTARA' };
      if (rawUnit.includes('BARAT')) return { type: 'KECAMATAN', target: 'KEC_BONTANG_BARAT' };
      return { type: 'KECAMATAN', target: 'ALL_KEC' };
    }

    // Check Kelurahan Admin
    if (role.includes('KELURAHAN') || rawUnit.includes('KELURAHAN')) {
      for (const kel of ALL_15_KELURAHAN) {
        if (rawUnit.includes(kel.toUpperCase())) {
          return { type: 'KELURAHAN', target: kel };
        }
      }
      return { type: 'KELURAHAN', target: '' };
    }

    return { type: 'NONE', target: '' };
  }, [currentUser]);

  // Can the current user edit the currently selected item?
  // - Super Admin can edit ANY selection: Kota Bontang, all Kecamatan, and all 15 Kelurahan.
  // - Admin Kecamatan can edit their own Kecamatan profile & personil.
  // - Admin Kelurahan can edit their own Kelurahan.
  const canManageData = useMemo(() => {
    if (!currentUser) return false;

    if (userScope.type === 'SUPER') {
      return true; // Super admin has full edit access to Kota Bontang, Kecamatan, and Kelurahan
    }
    if (userScope.type === 'KECAMATAN') {
      if (userScope.target === 'ALL_KEC') return isKecamatanScope;
      return selectedKelurahanName === userScope.target;
    }
    if (userScope.type === 'KELURAHAN') {
      if (!userScope.target) return !isAggregatedScope;
      return selectedKelurahanName === userScope.target;
    }
    return false;
  }, [currentUser, userScope, selectedKelurahanName, isKecamatanScope, isAggregatedScope]);

  // Auto-reset edit mode if user does not have permission to edit current selection or status is locked
  useEffect(() => {
    if ((!canManageData || isLockedByStatus) && isEditMode) {
      setIsEditMode(false);
    }
  }, [canManageData, isLockedByStatus, isEditMode]);

  // Sync formRecord whenever data or edit mode changes
  useEffect(() => {
    if (isEditMode && canManageData && !isLockedByStatus) {
      setFormRecord(JSON.parse(JSON.stringify(data)));
    } else {
      setAgeRangeError(false);
      setAgeValidationAlert(null);
    }
  }, [isEditMode, selectedKelurahanName, data, canManageData, isLockedByStatus]);

  // Calculated Stats for View Mode
  const totalPenduduk = (data.jumlah_penduduk?.laki_laki || 0) + (data.jumlah_penduduk?.perempuan || 0);
  const kepadatan = data.luas_wilayah ? Number((totalPenduduk / data.luas_wilayah).toFixed(2)) : 0;
  const lakiPercent = totalPenduduk ? Math.round(((data.jumlah_penduduk?.laki_laki || 0) / totalPenduduk) * 100) : 51;
  const perempuanPercent = totalPenduduk ? Math.round(((data.jumlah_penduduk?.perempuan || 0) / totalPenduduk) * 100) : 49;

  // Save handler directly via Supabase upsert
  const handleSaveData = async (targetStatus?: MonografiStatus, e?: React.FormEvent | React.MouseEvent) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault();
    }
    if (!formRecord) return;

    // ============================================================
    // 1. LOGIKA VALIDASI RENTANG USIA SAAT SIMPAN (ONSUBMIT)
    // ============================================================
    const usia_0_15 = formRecord.jumlah_penduduk?.usia_0_15;
    const usia_15_65 = formRecord.jumlah_penduduk?.usia_15_65;
    const usia_diatas_66 = formRecord.jumlah_penduduk?.usia_diatas_66;
    const totalUsia = (Number(usia_0_15) || 0) + (Number(usia_15_65) || 0) + (Number(usia_diatas_66) || 0);

    const totalPenduduk = (Number(formRecord.jumlah_penduduk?.laki_laki) || 0) + (Number(formRecord.jumlah_penduduk?.perempuan) || 0);

    // 2. Pengecekan Konsistensi
    if (totalUsia !== totalPenduduk) {
      setAgeRangeError(true);
      setActiveEditTab('tab1'); // Beralih ke Tab 1 (Identitas & Umum) agar bagian input langsung terlihat

      const errorMsg = `Perbaiki jumlah penduduk pada rentang usia berbeda dengan total jumlah penduduk (Total Berdasarkan Gender: ${totalPenduduk.toLocaleString('id-ID')} jiwa vs Total Berdasarkan Usia:${totalUsia.toLocaleString('id-ID')} jiwa).`;

      setToastMessage(errorMsg);
      setTimeout(() => setToastMessage(null), 8000);

      setAgeValidationAlert({
        isOpen: true,
        message: errorMsg,
        totalPenduduk,
        totalUsia
      });

      // Scroll ke area input rentang usia agar pengguna dapat langsung mengoreksi
      setTimeout(() => {
        const el = document.getElementById('input-rentang-usia-group');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);

      return; // Batalkan proses penyimpanan
    }

    // 3. Jika totalUsia === totalPenduduk: Lanjutkan proses simpan data
    setAgeRangeError(false);
    setAgeValidationAlert(null);
    setIsSaving(true);

    const targetName = isCityScope
      ? 'KOTA_BONTANG'
      : isKecamatanScope
      ? selectedKelurahanName
      : (formRecord.nama_kelurahan || selectedKelurahanName);

    const effectiveStatus: MonografiStatus = targetStatus || (formRecord.status || 'draf');
    const isSubmittingForVerification = effectiveStatus === 'menunggu_verifikasi';

    const recordToSave: MonografiRecord = {
      ...formRecord,
      nama_kelurahan: targetName,
      periode_semester: selectedSemester,
      tahun_anggaran: selectedYear,
      status: effectiveStatus,
      catatan_verifikator: isSubmittingForVerification ? '' : (formRecord.catatan_verifikator || ''),
      tanggal_pengiriman: isSubmittingForVerification ? new Date().toISOString() : (formRecord.tanggal_pengiriman || ''),
      lurah_tmt: formRecord.lurah_tmt || formRecord.lurah?.tmt || '',
      seklur_tmt: formRecord.seklur_tmt || formRecord.sekretaris_lurah?.tmt || '',
      lurah: {
        ...(formRecord.lurah || {} as any),
        tmt: formRecord.lurah_tmt || formRecord.lurah?.tmt || ''
      },
      sekretaris_lurah: {
        ...(formRecord.sekretaris_lurah || {} as any),
        tmt: formRecord.seklur_tmt || formRecord.sekretaris_lurah?.tmt || ''
      },
      updated_at: new Date().toISOString(),
    };

    const res = await saveMonografiToSupabase(recordToSave, selectedYear, selectedSemester);
    setIsSaving(false);

    if (res.success) {
      setDb(prev => ({ ...prev, [targetName]: recordToSave }));
      const msg = isSubmittingForVerification
        ? `✅ Data Monografi ${targetName} (${selectedSemester} ${selectedYear}) berhasil dikirim untuk verifikasi!`
        : `💾 Draf Monografi ${targetName} berhasil disimpan ke Supabase!`;
      setToastMessage(msg);
      setTimeout(() => setToastMessage(null), 4000);
      setIsEditMode(false);
    } else {
      setToastMessage(`⚠️ Gagal menyimpan ke Supabase: ${res.error || 'Terjadi kesalahan'}`);
      setTimeout(() => setToastMessage(null), 5000);
    }
  };

  // Verifikator Approve Action
  const handleApproveKelurahan = async (kelurahanName: string) => {
    setIsSaving(true);
    const res = await updateMonografiStatus(
      kelurahanName,
      'terverifikasi',
      '',
      selectedYear,
      selectedSemester,
      db[kelurahanName]
    );
    setIsSaving(false);

    if (res.success && res.updatedRecord) {
      setDb(prev => ({ ...prev, [kelurahanName]: res.updatedRecord! }));
      setToastMessage(`✅ Monografi Kelurahan ${kelurahanName} telah disetujui & disahkan!`);
      setTimeout(() => setToastMessage(null), 4000);
    } else {
      setToastMessage(`⚠️ Gagal mengesahkan: ${res.error || 'Terjadi kesalahan'}`);
      setTimeout(() => setToastMessage(null), 5000);
    }
  };

  // Verifikator Reject with Notes Action
  const handleRejectKelurahan = async (kelurahanName: string, notes: string) => {
    setIsSaving(true);
    const res = await updateMonografiStatus(
      kelurahanName,
      'perlu_revisi',
      notes,
      selectedYear,
      selectedSemester,
      db[kelurahanName]
    );
    setIsSaving(false);

    if (res.success && res.updatedRecord) {
      setDb(prev => ({ ...prev, [kelurahanName]: res.updatedRecord! }));
      setToastMessage(`⚠️ Berkas Kelurahan ${kelurahanName} dikembalikan dengan catatan revisi.`);
      setTimeout(() => setToastMessage(null), 4000);
    } else {
      setToastMessage(`⚠️ Gagal mengembalikan berkas: ${res.error || 'Terjadi kesalahan'}`);
      setTimeout(() => setToastMessage(null), 5000);
    }
  };

  // Dynamic Row Helpers for Repeatable Fields in Edit Mode
  const handleAddRiwayatJabatan = () => {
    if (!formRecord) return;
    const current = (formRecord.lurah_career_history && formRecord.lurah_career_history.length > 0)
      ? formRecord.lurah_career_history
      : (formRecord.lurah?.riwayat_jabatan_list && formRecord.lurah.riwayat_jabatan_list.length > 0)
      ? formRecord.lurah.riwayat_jabatan_list
      : [];
    const updated = [...current, { jabatan: '', tahun: '' }];
    setFormRecord({
      ...formRecord,
      lurah_career_history: updated,
      lurah: {
        ...(formRecord.lurah || {} as any),
        riwayat_jabatan_list: updated,
        riwayat_jabatan: updated.map(i => `${i.jabatan}${i.tahun ? ` (${i.tahun})` : ''}`).filter(s => s.trim().length > 0).join(', ')
      }
    });
  };

  const handleRemoveRiwayatJabatan = (index: number) => {
    if (!formRecord) return;
    const current = (formRecord.lurah_career_history && formRecord.lurah_career_history.length > 0)
      ? formRecord.lurah_career_history
      : (formRecord.lurah?.riwayat_jabatan_list && formRecord.lurah.riwayat_jabatan_list.length > 0)
      ? formRecord.lurah.riwayat_jabatan_list
      : [];
    const updated = current.filter((_, i) => i !== index);
    setFormRecord({
      ...formRecord,
      lurah_career_history: updated,
      lurah: {
        ...(formRecord.lurah || {} as any),
        riwayat_jabatan_list: updated,
        riwayat_jabatan: updated.map(i => `${i.jabatan}${i.tahun ? ` (${i.tahun})` : ''}`).filter(s => s.trim().length > 0).join(', ')
      }
    });
  };

  const handleRiwayatChange = (index: number, field: 'jabatan' | 'tahun', value: string) => {
    if (!formRecord) return;
    const current = (formRecord.lurah_career_history && formRecord.lurah_career_history.length > 0)
      ? formRecord.lurah_career_history
      : (formRecord.lurah?.riwayat_jabatan_list && formRecord.lurah.riwayat_jabatan_list.length > 0)
      ? formRecord.lurah.riwayat_jabatan_list
      : [{ jabatan: '', tahun: '' }];
    const updated = [...current];
    if (!updated[index]) {
      updated[index] = { jabatan: '', tahun: '' };
    }
    updated[index] = { ...updated[index], [field]: value };
    setFormRecord({
      ...formRecord,
      lurah_career_history: updated,
      lurah: {
        ...(formRecord.lurah || {} as any),
        riwayat_jabatan_list: updated,
        riwayat_jabatan: updated.map(i => `${i.jabatan}${i.tahun ? ` (${i.tahun})` : ''}`).filter(s => s.trim().length > 0).join(', ')
      }
    });
  };

  const handleAddSeklurRiwayatJabatan = () => {
    if (!formRecord) return;
    const current = (formRecord.sekretaris_career_history && formRecord.sekretaris_career_history.length > 0)
      ? formRecord.sekretaris_career_history
      : (formRecord.sekretaris_lurah?.riwayat_jabatan_list && formRecord.sekretaris_lurah.riwayat_jabatan_list.length > 0)
      ? formRecord.sekretaris_lurah.riwayat_jabatan_list
      : [];
    const updated = [...current, { jabatan: '', tahun: '' }];
    setFormRecord({
      ...formRecord,
      sekretaris_career_history: updated,
      sekretaris_lurah: {
        ...(formRecord.sekretaris_lurah || {} as any),
        riwayat_jabatan_list: updated,
        riwayat_jabatan: updated.map(i => `${i.jabatan}${i.tahun ? ` (${i.tahun})` : ''}`).filter(s => s.trim().length > 0).join(', ')
      }
    });
  };

  const handleRemoveSeklurRiwayatJabatan = (index: number) => {
    if (!formRecord) return;
    const current = (formRecord.sekretaris_career_history && formRecord.sekretaris_career_history.length > 0)
      ? formRecord.sekretaris_career_history
      : (formRecord.sekretaris_lurah?.riwayat_jabatan_list && formRecord.sekretaris_lurah.riwayat_jabatan_list.length > 0)
      ? formRecord.sekretaris_lurah.riwayat_jabatan_list
      : [];
    const updated = current.filter((_, i) => i !== index);
    setFormRecord({
      ...formRecord,
      sekretaris_career_history: updated,
      sekretaris_lurah: {
        ...(formRecord.sekretaris_lurah || {} as any),
        riwayat_jabatan_list: updated,
        riwayat_jabatan: updated.map(i => `${i.jabatan}${i.tahun ? ` (${i.tahun})` : ''}`).filter(s => s.trim().length > 0).join(', ')
      }
    });
  };

  const handleSeklurRiwayatChange = (index: number, field: 'jabatan' | 'tahun', value: string) => {
    if (!formRecord) return;
    const current = (formRecord.sekretaris_career_history && formRecord.sekretaris_career_history.length > 0)
      ? formRecord.sekretaris_career_history
      : (formRecord.sekretaris_lurah?.riwayat_jabatan_list && formRecord.sekretaris_lurah.riwayat_jabatan_list.length > 0)
      ? formRecord.sekretaris_lurah.riwayat_jabatan_list
      : [{ jabatan: '', tahun: '' }];
    const updated = [...current];
    if (!updated[index]) {
      updated[index] = { jabatan: '', tahun: '' };
    }
    updated[index] = { ...updated[index], [field]: value };
    setFormRecord({
      ...formRecord,
      sekretaris_career_history: updated,
      sekretaris_lurah: {
        ...(formRecord.sekretaris_lurah || {} as any),
        riwayat_jabatan_list: updated,
        riwayat_jabatan: updated.map(i => `${i.jabatan}${i.tahun ? ` (${i.tahun})` : ''}`).filter(s => s.trim().length > 0).join(', ')
      }
    });
  };

  const addUrusanWajib = () => {
    if (!formRecord) return;
    setFormRecord({
      ...formRecord,
      urusan_wajib: [...(formRecord.urusan_wajib || []), { bidang: '', urusan: '' }]
    });
  };

  const removeUrusanWajib = (idx: number) => {
    if (!formRecord) return;
    const updated = [...(formRecord.urusan_wajib || [])];
    updated.splice(idx, 1);
    setFormRecord({ ...formRecord, urusan_wajib: updated });
  };

  const addUrusanPilihan = () => {
    if (!formRecord) return;
    setFormRecord({
      ...formRecord,
      urusan_pilihan: [...(formRecord.urusan_pilihan || []), { bidang: '', urusan: '' }]
    });
  };

  const removeUrusanPilihan = (idx: number) => {
    if (!formRecord) return;
    const updated = [...(formRecord.urusan_pilihan || [])];
    updated.splice(idx, 1);
    setFormRecord({ ...formRecord, urusan_pilihan: updated });
  };

  const addProgramPusat = () => {
    if (!formRecord) return;
    setFormRecord({
      ...formRecord,
      program_pusat: [...(formRecord.program_pusat || []), { nama_program: '', besar_anggaran: 0 }]
    });
  };

  const removeProgramPusat = (idx: number) => {
    if (!formRecord) return;
    const updated = [...(formRecord.program_pusat || [])];
    updated.splice(idx, 1);
    setFormRecord({ ...formRecord, program_pusat: updated });
  };

  const addProgramProvinsi = () => {
    if (!formRecord) return;
    setFormRecord({
      ...formRecord,
      program_provinsi: [...(formRecord.program_provinsi || []), { nama_program: '', besar_anggaran: 0 }]
    });
  };

  const removeProgramProvinsi = (idx: number) => {
    if (!formRecord) return;
    const updated = [...(formRecord.program_provinsi || [])];
    updated.splice(idx, 1);
    setFormRecord({ ...formRecord, program_provinsi: updated });
  };

  const addProgramKota = () => {
    if (!formRecord) return;
    setFormRecord({
      ...formRecord,
      program_kota: [...(formRecord.program_kota || []), { nama_program: '', besar_anggaran: 0 }]
    });
  };

  const removeProgramKota = (idx: number) => {
    if (!formRecord) return;
    const updated = [...(formRecord.program_kota || [])];
    updated.splice(idx, 1);
    setFormRecord({ ...formRecord, program_kota: updated });
  };

  const addLembagaLain = () => {
    if (!formRecord) return;
    setFormRecord({
      ...formRecord,
      lembaga_lainnya: [...(formRecord.lembaga_lainnya || []), { nama_lembaga: '', jumlah_pengurus: 0 }]
    });
  };

  const removeLembagaLain = (idx: number) => {
    if (!formRecord) return;
    const updated = [...(formRecord.lembaga_lainnya || [])];
    updated.splice(idx, 1);
    setFormRecord({ ...formRecord, lembaga_lainnya: updated });
  };

  return (
    <div className="min-h-screen bg-[#071526] text-white flex flex-col font-sans selection:bg-[#D4AF37] selection:text-[#0A2540] relative overflow-hidden bg-pattern-grid">

      {/* Background Ambient Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-[#D4AF37]/10 rounded-full blur-[170px] pointer-events-none" />

      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed top-6 right-6 z-50 px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-3 animate-slideIn max-w-xl ${
            toastMessage.includes('Perbaiki') || toastMessage.includes('Gagal') || toastMessage.includes('⚠️')
              ? 'bg-rose-950/95 border-2 border-rose-500 text-white shadow-rose-950/50'
              : 'bg-[#0A2540] border-2 border-[#D4AF37] text-white shadow-black/60'
          }`}
        >
          {toastMessage.includes('Perbaiki') || toastMessage.includes('Gagal') || toastMessage.includes('⚠️') ? (
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
          ) : (
            <Sparkles className="w-5 h-5 text-[#D4AF37] shrink-0 animate-spin" />
          )}
          <span className="text-xs font-bold text-slate-100 leading-relaxed">{toastMessage}</span>
        </div>
      )}

      {/* Main Navbar Top Header */}
      <SimkerdaNavbar />

      {/* Main Split Layout: Left Sidebar + Right Content Area */}
      <div className="flex-1 flex flex-col lg:flex-row w-full max-w-[1720px] mx-auto relative z-10">
        
        {/* ==================================================================== */}
        {/* 🏛️ LEFT SIDEBAR (STICKY NAVIGATION & JURISDICTION FILTERS)          */}
        {/* ==================================================================== */}
        <aside className="w-full lg:w-80 bg-[#071526] border-b lg:border-b-0 lg:border-r border-white/10 px-4 pt-3.5 pb-5 flex flex-col justify-between shrink-0 space-y-4 lg:min-h-[calc(100vh-70px)]">
          <div className="space-y-3.5">
            
            {/* 1. Tombol Back ke Portal */}
            <div className="pb-0.5">
              <Link
                href="/adpem"
                className="text-[11px] font-bold text-slate-400 hover:text-[#D4AF37] flex items-center gap-1.5 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Kembali ke Portal Adpem</span>
              </Link>
            </div>

            {/* 2. Menu Navigasi Modul */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block px-1">
                Navigasi e-Monografi
              </span>

              {/* Tab 1: Dashboard */}
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`w-full p-3 rounded-2xl text-xs font-black text-left flex items-center justify-between transition-all cursor-pointer ${
                  activeTab === 'dashboard'
                    ? 'bg-[#D4AF37] text-[#0A2540] shadow-xl shadow-[#D4AF37]/20 font-extrabold scale-[1.02]'
                    : 'bg-[#0A2540] text-slate-300 hover:bg-[#0A2540]/80 hover:text-white border border-white/5'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <BarChart3 className="w-4 h-4" />
                  <span>Dashboard</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 opacity-70" />
              </button>

              {/* Tab 2: Input Data Monografi */}
              <button
                onClick={() => setActiveTab('input')}
                className={`w-full p-3 rounded-2xl text-xs font-black text-left flex items-center justify-between transition-all cursor-pointer ${
                  activeTab === 'input'
                    ? 'bg-[#D4AF37] text-[#0A2540] shadow-xl shadow-[#D4AF37]/20 font-extrabold scale-[1.02]'
                    : 'bg-[#0A2540] text-slate-300 hover:bg-[#0A2540]/80 hover:text-white border border-white/5'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Input Data Monografi</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 opacity-70" />
              </button>
            </div>

            {/* Akses Verifikator (Khusus Super Admin) */}
            {isSuperAdmin && (
              <div className="mt-6 mb-2 space-y-2">
                <div className="flex items-center gap-2 px-3 text-xs font-bold uppercase tracking-wider text-amber-500">
                  <Shield className="w-3.5 h-3.5" />
                  <span>AKSES VERIFIKATOR</span>
                </div>
                <button
                  onClick={() => setActiveTab('verifikator')}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl border transition cursor-pointer ${
                    activeTab === 'verifikator'
                      ? 'border-amber-400 bg-amber-500/20 ring-1 ring-amber-400/50 shadow-lg shadow-amber-500/10'
                      : 'border-amber-500/40 bg-slate-900/60 hover:bg-amber-500/10'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <ShieldCheck className="w-5 h-5 text-amber-400" />
                    <span className="font-bold text-amber-400 text-sm">Panel Verifikator</span>
                  </div>
                  <span className="flex items-center justify-center w-7 h-7 rounded-full bg-blue-900/70 border border-blue-500/30 text-amber-400 font-bold text-xs">
                    {pendingCount}
                  </span>
                </button>
              </div>
            )}

            {/* 3. Wilayah & Filter Parameter */}
            <div className="mt-6 bg-[#0A2540]/70 p-4 rounded-2xl border border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black text-[#D4AF37] uppercase tracking-wider flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Filter Wilayah &amp; Waktu</span>
                </span>
                <span className="text-[10px] text-slate-400 font-mono">Bontang</span>
              </div>

              {/* Quick Search Wilayah */}
              <div className="space-y-1">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Cari kelurahan..."
                    value={sidebarSearch}
                    onChange={(e) => {
                      const q = e.target.value;
                      setSidebarSearch(q);
                      if (q) {
                        const found = ALL_15_KELURAHAN.find(k => k.toLowerCase().includes(q.toLowerCase()));
                        if (found) {
                          setSelectedKelurahanName(found);
                        }
                      }
                    }}
                    className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none"
                  />
                  {sidebarSearch && (
                    <button
                      onClick={() => setSidebarSearch('')}
                      className="absolute right-2.5 top-2 text-slate-400 hover:text-white text-xs font-bold"
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>

              {/* Dropdown Kelurahan */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-300 block">Pilih Cakupan Wilayah</label>
                <div className="relative">
                  <select
                    value={selectedKelurahanName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedKelurahanName(val);
                      if (val === 'KOTA_BONTANG') {
                        setIsEditMode(false);
                      }
                    }}
                    className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3 py-2 text-xs text-white font-bold focus:outline-none appearance-none cursor-pointer pr-8"
                  >
                    <option value="KOTA_BONTANG" className="bg-[#0A2540] text-[#D4AF37] font-black py-2">
                      🏛️ Kota Bontang (Agregat 15 Kelurahan)
                    </option>

                    {/* Kecamatan Bontang Selatan */}
                    <option value="KEC_BONTANG_SELATAN" className="bg-[#0A2540] text-amber-300 font-extrabold py-1 border-t border-white/10">
                      🏢 Kecamatan Bontang Selatan
                    </option>
                    {KELURAHAN_BY_KECAMATAN['Bontang Selatan'].map((kel) => (
                      <option key={kel} value={kel} className="bg-[#071526] text-slate-200">
                        &nbsp;&nbsp;&nbsp;&nbsp;↳ Kelurahan {kel}
                      </option>
                    ))}

                    {/* Kecamatan Bontang Utara */}
                    <option value="KEC_BONTANG_UTARA" className="bg-[#0A2540] text-amber-300 font-extrabold py-1 border-t border-white/10">
                      🏢 Kecamatan Bontang Utara
                    </option>
                    {KELURAHAN_BY_KECAMATAN['Bontang Utara'].map((kel) => (
                      <option key={kel} value={kel} className="bg-[#071526] text-slate-200">
                        &nbsp;&nbsp;&nbsp;&nbsp;↳ Kelurahan {kel}
                      </option>
                    ))}

                    {/* Kecamatan Bontang Barat */}
                    <option value="KEC_BONTANG_BARAT" className="bg-[#0A2540] text-amber-300 font-extrabold py-1 border-t border-white/10">
                      🏢 Kecamatan Bontang Barat
                    </option>
                    {KELURAHAN_BY_KECAMATAN['Bontang Barat'].map((kel) => (
                      <option key={kel} value={kel} className="bg-[#071526] text-slate-200">
                        &nbsp;&nbsp;&nbsp;&nbsp;↳ Kelurahan {kel}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-[#D4AF37] absolute right-2.5 top-2.5 pointer-events-none" />
                </div>
              </div>

              {/* Periode Semester & Tahun Anggaran */}
              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <div>
                  <label className="text-[9.5px] font-bold text-slate-400 block mb-0.5">Tahun Anggaran</label>
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                    className="w-full bg-[#071526] border border-white/20 rounded-xl px-2 py-1.5 text-xs text-white font-bold"
                  >
                    {getAvailableYearsUntilCurrent(2020).map((year) => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[9.5px] font-bold text-slate-400 block mb-0.5">Periode Evaluasi</label>
                  <select
                    value={selectedSemester}
                    onChange={(e) => setSelectedSemester(e.target.value as 'Semester I' | 'Semester II')}
                    className="w-full bg-[#071526] border border-white/20 rounded-xl px-2 py-1.5 text-xs text-white font-bold"
                  >
                    <option value="Semester I">Semester I</option>
                    <option value="Semester II">Semester II</option>
                  </select>
                </div>
              </div>
            </div>

          </div>

        </aside>

        {/* ==================================================================== */}
        {/* 📊 MAIN CONTENT VIEWPORT                                             */}
        {/* ==================================================================== */}
        <main className="flex-1 bg-[#050E18] p-4 sm:p-6 lg:p-8 space-y-6 overflow-y-auto min-w-0">

          {/* ================================================================== */}
          {/* TAB 1: DASHBOARD MATRIKS KETERISIAN                                */}
          {/* ================================================================== */}
          {activeTab === 'dashboard' && (
            <MonografiDashboardTab
              db={db}
              selectedYear={selectedYear}
              selectedSemester={selectedSemester}
              onSelectKelurahan={(kel, target) => {
                setSelectedKelurahanName(kel);
                setActiveTab(target || 'input');
              }}
              isSuperAdmin={isSuperAdmin}
            />
          )}

          {/* ================================================================== */}
          {/* TAB 2: PANEL VERIFIKATOR (Super Admin Only)                        */}
          {/* ================================================================== */}
          {activeTab === 'verifikator' && isSuperAdmin && (
            <MonografiVerifikatorTab
              db={db}
              selectedYear={selectedYear}
              selectedSemester={selectedSemester}
              onApprove={handleApproveKelurahan}
              onRejectWithNotes={handleRejectKelurahan}
              onOpenInputTab={(kel) => {
                setSelectedKelurahanName(kel);
                setActiveTab('input');
              }}
              onOpenPdfPreview={(kel) => {
                setSelectedKelurahanName(kel);
                setIsPdfPreviewOpen(true);
              }}
            />
          )}

          {/* ================================================================== */}
          {/* TAB 3: INPUT DATA MONOGRAFI                                        */}
          {/* ================================================================== */}
          {activeTab === 'input' && (
            <div className="space-y-6">

              {/* Banner Status Workflow Monografi */}
              <MonografiStatusBanner
                status={currentStatus}
                catatanVerifikator={currentRecord?.catatan_verifikator}
                namaKelurahan={selectedKelurahanName}
                isKelurahanScope={!isAggregatedScope}
                tanggalPengiriman={currentRecord?.tanggal_pengiriman}
              />

              {/* Row 1: Breadcrumb and Action Control Bar */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-white/10 pb-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-3 py-1 bg-[#D4AF37]/15 border border-[#D4AF37]/30 text-[#D4AF37] text-xs font-bold rounded-xl flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Lembar Kerja Monografi Kelurahan Digital</span>
                  </span>
                </div>

                <div className="flex items-center gap-2 flex-wrap relative">
                  {!isAggregatedScope && isLockedByStatus ? (
                    <div
                      className={`px-4 py-2 text-xs font-black rounded-xl border flex items-center select-none shadow-md ${
                        currentStatus === 'menunggu_verifikasi'
                          ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                          : 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                      }`}
                    >
                      {currentStatus === 'menunggu_verifikasi' ? (
                        <>
                          <Clock className="w-4 h-4 mr-2 animate-pulse text-amber-400" />
                          <span>Terkunci (Sedang Diverifikasi)</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4 mr-2 text-emerald-400" />
                          <span>Telah Terverifikasi &amp; Disahkan</span>
                        </>
                      )}
                    </div>
                  ) : canManageData ? (
                    <button
                      onClick={() => setIsEditMode(!isEditMode)}
                      className={`px-4 py-2 text-xs font-black rounded-xl shadow-lg flex items-center cursor-pointer transition-all hover:scale-105 active:scale-95 ${
                        isEditMode
                          ? 'bg-gradient-to-r from-slate-700 to-slate-800 border border-white/20 text-white hover:bg-slate-700'
                          : currentStatus === 'perlu_revisi'
                          ? 'bg-gradient-to-r from-rose-600 via-amber-500 to-rose-600 text-white animate-pulse'
                          : 'bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] hover:from-amber-300 hover:to-amber-400 text-[#0A2540]'
                      }`}
                    >
                      {isEditMode ? (
                        <>
                          <Eye className="w-4 h-4 mr-2 text-emerald-400" />
                          <span>Lihat Tampilan Publik</span>
                        </>
                      ) : currentStatus === 'perlu_revisi' ? (
                        <>
                          <AlertTriangle className="w-4 h-4 mr-2" />
                          <span>Perbaiki Data Monografi (Revisi)</span>
                        </>
                      ) : (
                        <>
                          <Edit3 className="w-4 h-4 mr-2" />
                          <span>Kelola &amp; Edit Data Monografi</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <div
                      className="px-4 py-2 bg-slate-800/80 border border-slate-700 text-slate-400 text-xs font-bold rounded-xl flex items-center select-none cursor-not-allowed"
                      title={isCityScope ? 'Akses edit tingkat Kota khusus untuk Super Admin Setda.' : 'Akses edit hanya untuk admin wilayah yang bersangkutan.'}
                    >
                      <Lock className="w-4 h-4 mr-2 text-slate-500" />
                      <span>{isCityScope ? 'Mode Lihat (Akses Edit Super Admin)' : 'Mode Lihat (Read-Only)'}</span>
                    </div>
                  )}

            <div className="relative">
              <button
                onClick={() => setShowExportMenu(!showExportMenu)}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs rounded-xl shadow-lg flex items-center cursor-pointer transition-all hover:scale-105 active:scale-95"
              >
                <Download className="w-4 h-4 mr-2" />
                <span>Ekspor Monografi</span>
                <ChevronDown className={`w-3.5 h-3.5 ml-2 transition-transform ${showExportMenu ? 'rotate-180' : ''}`} />
              </button>

              {/* Export Dropdown Menu */}
              {showExportMenu && (
                <div className="absolute right-0 mt-2 w-56 bg-[#0A2540] border-2 border-[#D4AF37] rounded-2xl shadow-2xl overflow-hidden z-50 animate-fadeIn">
                  <div className="p-2.5 bg-gradient-to-r from-[#D4AF37]/20 to-transparent border-b border-white/10">
                    <span className="text-[10px] font-black uppercase text-[#D4AF37] tracking-wider block">Format Unduhan &amp; Cetak</span>
                  </div>
                  <button
                    onClick={() => {
                      setIsPdfPreviewOpen(true);
                      setShowExportMenu(false);
                    }}
                    className="w-full px-4 py-3 text-left text-xs font-bold text-slate-200 hover:bg-[#D4AF37] hover:text-[#0A2540] transition-colors flex items-center border-b border-white/10 cursor-pointer"
                  >
                    <Eye className="w-4 h-4 text-amber-400 mr-2.5" />
                    <span>Pratinjau &amp; Cetak PDF (Resmi)</span>
                  </button>
                  <button
                    onClick={() => {
                      exportMonografiToPDF(data, db);
                      setShowExportMenu(false);
                    }}
                    className="w-full px-4 py-3 text-left text-xs font-bold text-slate-200 hover:bg-[#D4AF37] hover:text-[#0A2540] transition-colors flex items-center border-b border-white/10 cursor-pointer"
                  >
                    <Printer className="w-4 h-4 text-rose-400 mr-2.5" />
                    <span>Cetak Langsung PDF</span>
                  </button>
                  <button
                    onClick={() => {
                      exportMonografiToExcel(data, db);
                      setShowExportMenu(false);
                    }}
                    className="w-full px-4 py-3 text-left text-xs font-bold text-slate-200 hover:bg-[#D4AF37] hover:text-[#0A2540] transition-colors flex items-center cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-emerald-400 mr-2.5" />
                    <span>Unduh Excel Lengkap (.xlsx)</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ====================================================================== */}
        {/* HEADER RINGKASAN BUKU MONOGRAFI DIGITAL                                */}
        {/* ====================================================================== */}
        <div className="bg-[#0A2540] p-5 sm:p-6 rounded-3xl border border-[#D4AF37]/40 shadow-2xl flex items-center justify-between gap-4 backdrop-blur-xl">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#D4AF37] to-amber-600 text-[#0A2540] font-black text-xl flex items-center justify-center shadow-lg shrink-0">
              {isCityScope ? '🏛️' : isKecamatanScope ? '🏢' : '📊'}
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-white">
                Buku Monografi Digital: {isCityScope
                  ? 'Kota Bontang'
                  : isKecamatanScope
                  ? (selectedKelurahanName === 'KEC_BONTANG_SELATAN'
                    ? 'Kecamatan Bontang Selatan'
                    : selectedKelurahanName === 'KEC_BONTANG_UTARA'
                    ? 'Kecamatan Bontang Utara'
                    : 'Kecamatan Bontang Barat')
                  : `Kelurahan ${selectedKelurahanName}`}
              </h2>
              <p className="text-xs sm:text-sm font-semibold text-slate-300 mt-1 font-mono">
                Periode {selectedSemester} Tahun Anggaran {selectedYear}
              </p>
            </div>
          </div>
        </div>

        {/* ====================================================================== */}
        {/* CONDITIONAL RENDERING: VIEW MODE VS EDIT MODE                          */}
        {/* ====================================================================== */}

        {isEditMode && formRecord ? (
          /* ==================================================================== */
          /* 🛠️ EDIT MODE (ALL 8 CATEGORIES & SUPABASE REALTIME SAVE)               */
          /* ==================================================================== */
          <div className="space-y-6">

            {/* 4 Tabs for Edit Mode */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 bg-[#0A2540]/60 p-1.5 rounded-2xl border border-white/10">
              <button
                onClick={() => setActiveEditTab('tab1')}
                className={`py-3 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  activeEditTab === 'tab1'
                    ? 'bg-[#D4AF37] text-[#0A2540] shadow-lg font-extrabold'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <Building2 className="w-4 h-4" />
                <span>Identitas &amp; Umum</span>
              </button>

              <button
                onClick={() => setActiveEditTab('tab2')}
                className={`py-3 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  activeEditTab === 'tab2'
                    ? 'bg-[#D4AF37] text-[#0A2540] shadow-lg font-extrabold'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>Personil &amp; Kewenangan</span>
              </button>

              <button
                onClick={() => setActiveEditTab('tab3')}
                className={`py-3 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  activeEditTab === 'tab3'
                    ? 'bg-[#D4AF37] text-[#0A2540] shadow-lg font-extrabold'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <DollarSign className="w-4 h-4" />
                <span>Program &amp; Keuangan</span>
              </button>

              <button
                onClick={() => setActiveEditTab('tab4')}
                className={`py-3 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  activeEditTab === 'tab4'
                    ? 'bg-[#D4AF37] text-[#0A2540] shadow-lg font-extrabold'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <ShieldAlert className="w-4 h-4" />
                <span>Kelembagaan &amp; Trantib</span>
              </button>
            </div>

            {/* TAB 1 EDIT: IDENTITAS KELURAHAN & DATA UMUM */}
            {activeEditTab === 'tab1' && (
              <div className="space-y-6">
                {/* 1. IDENTITAS KELURAHAN */}
                <div className="bg-[#0A2540] p-6 rounded-3xl border border-[#D4AF37]/30 shadow-xl space-y-4">
                  <div className="flex items-center gap-3 border-b border-white/10 pb-3">
                    <Building2 className="w-5 h-5 text-[#D4AF37]" />
                    <h3 className="text-base font-extrabold text-white">
                      IDENTITAS {isCityScope ? 'KOTA BONTANG' : isKecamatanScope ? 'KECAMATAN' : 'KELURAHAN'}
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label className="text-xs font-bold text-slate-300 block mb-1">
                        Nama {isCityScope ? 'Kota' : isKecamatanScope ? 'Kecamatan' : 'Kelurahan'}
                      </label>
                      <input
                        type="text"
                        value={isCityScope ? 'Kota Bontang' : (formRecord.nama_kelurahan || '')}
                        disabled={isCityScope || isKecamatanScope}
                        onChange={(e) => setFormRecord({ ...formRecord, nama_kelurahan: e.target.value })}
                        className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2 text-xs text-white font-medium focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-300 block mb-1">Tahun Pembentukan</label>
                      <input
                        type="number"
                        value={formRecord.tahun_pembentukan || ''}
                        onChange={(e) => setFormRecord({ ...formRecord, tahun_pembentukan: Number(e.target.value) })}
                        className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2 text-xs text-white font-medium focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-300 block mb-1">Dasar Hukum Pembentukan</label>
                      <input
                        type="text"
                        value={formRecord.dasar_hukum || ''}
                        onChange={(e) => setFormRecord({ ...formRecord, dasar_hukum: e.target.value })}
                        className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2 text-xs text-white font-medium focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-300 block mb-1">Nomor Kode Wilayah</label>
                      <input
                        type="text"
                        value={formRecord.kode_wilayah || ''}
                        onChange={(e) => setFormRecord({ ...formRecord, kode_wilayah: e.target.value })}
                        className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2 text-xs text-white font-medium focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-300 block mb-1">Nomor Kode Pos</label>
                      <input
                        type="text"
                        value={formRecord.kode_pos || ''}
                        onChange={(e) => setFormRecord({ ...formRecord, kode_pos: e.target.value })}
                        className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2 text-xs text-white font-medium focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-300 block mb-1">Kecamatan</label>
                      <input
                        type="text"
                        value={formRecord.kecamatan || ''}
                        onChange={(e) => setFormRecord({ ...formRecord, kecamatan: e.target.value })}
                        className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2 text-xs text-white font-medium focus:outline-none"
                      />
                    </div>

                    {/* LOCKED READONLY KOTA */}
                    <div>
                      <label className="text-xs font-bold text-[#D4AF37] flex items-center gap-1 mb-1">
                        <Lock className="w-3 h-3" />
                        <span>Kota (Terkunci)</span>
                      </label>
                      <input
                        type="text"
                        value="Kota Bontang"
                        readOnly
                        className="w-full bg-slate-900/80 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-400 font-bold cursor-not-allowed"
                      />
                    </div>

                    {/* LOCKED READONLY PROVINSI */}
                    <div>
                      <label className="text-xs font-bold text-[#D4AF37] flex items-center gap-1 mb-1">
                        <Lock className="w-3 h-3" />
                        <span>Provinsi (Terkunci)</span>
                      </label>
                      <input
                        type="text"
                        value="Provinsi Kalimantan Timur"
                        readOnly
                        className="w-full bg-slate-900/80 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-400 font-bold cursor-not-allowed"
                      />
                    </div>
                  </div>
                </div>

                {/* 2. DATA UMUM */}
                <div className="bg-[#0A2540] p-6 rounded-3xl border border-[#D4AF37]/30 shadow-xl space-y-6">
                  <div className="flex items-center gap-3 border-b border-white/10 pb-3">
                    <MapPin className="w-5 h-5 text-[#D4AF37]" />
                    <h3 className="text-base font-extrabold text-white">DATA UMUM &amp; KEPENDUDUKAN</h3>
                  </div>

                  {/* Tipologi & Luas */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-slate-300 block mb-1">Tipologi Kelurahan</label>
                      <input
                        type="text"
                        value={formRecord.tipologi_kelurahan || ''}
                        onChange={(e) => setFormRecord({ ...formRecord, tipologi_kelurahan: e.target.value })}
                        placeholder="Contoh: Perkotaan, Jasa & Industri Maritim"
                        className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2 text-xs text-white font-medium focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-300 block mb-1">Luas Wilayah (Ha / Km²)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={formRecord.luas_wilayah || ''}
                        onChange={(e) => setFormRecord({ ...formRecord, luas_wilayah: Number(e.target.value) })}
                        className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2 text-xs text-white font-medium focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Batas Wilayah */}
                  <div>
                    <h4 className="text-xs font-extrabold text-[#D4AF37] uppercase tracking-wider mb-2">Batas Wilayah</h4>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Utara</label>
                        <input
                          type="text"
                          value={formRecord.batas_wilayah?.utara || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            batas_wilayah: { ...(formRecord.batas_wilayah || { utara: '', selatan: '', barat: '', timur: '' }), utara: e.target.value }
                          })}
                          className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Selatan</label>
                        <input
                          type="text"
                          value={formRecord.batas_wilayah?.selatan || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            batas_wilayah: { ...(formRecord.batas_wilayah || { utara: '', selatan: '', barat: '', timur: '' }), selatan: e.target.value }
                          })}
                          className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Barat</label>
                        <input
                          type="text"
                          value={formRecord.batas_wilayah?.barat || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            batas_wilayah: { ...(formRecord.batas_wilayah || { utara: '', selatan: '', barat: '', timur: '' }), barat: e.target.value }
                          })}
                          className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Timur</label>
                        <input
                          type="text"
                          value={formRecord.batas_wilayah?.timur || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            batas_wilayah: { ...(formRecord.batas_wilayah || { utara: '', selatan: '', barat: '', timur: '' }), timur: e.target.value }
                          })}
                          className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Orbitrasi */}
                  <div>
                    <h4 className="text-xs font-extrabold text-[#D4AF37] uppercase tracking-wider mb-2">Orbitrasi (Jarak ke Pusat Pemerintahan)</h4>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Jarak ke Kecamatan (km)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={formRecord.orbitrasi?.jarak_ke_kecamatan || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            orbitrasi: { ...(formRecord.orbitrasi || { jarak_ke_kecamatan: 0, jarak_ke_kota: 0, jarak_ke_kabupaten: 0, jarak_ke_provinsi: 0 }), jarak_ke_kecamatan: Number(e.target.value) }
                          })}
                          className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Jarak ke Kota Bontang (km)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={formRecord.orbitrasi?.jarak_ke_kota || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            orbitrasi: { ...(formRecord.orbitrasi || { jarak_ke_kecamatan: 0, jarak_ke_kota: 0, jarak_ke_kabupaten: 0, jarak_ke_provinsi: 0 }), jarak_ke_kota: Number(e.target.value) }
                          })}
                          className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Jarak ke Ibu Kota Kab/Sekitar (km)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={formRecord.orbitrasi?.jarak_ke_kabupaten || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            orbitrasi: { ...(formRecord.orbitrasi || { jarak_ke_kecamatan: 0, jarak_ke_kota: 0, jarak_ke_kabupaten: 0, jarak_ke_provinsi: 0 }), jarak_ke_kabupaten: Number(e.target.value) }
                          })}
                          className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Jarak ke Ibu Kota Prov (km)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={formRecord.orbitrasi?.jarak_ke_provinsi || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            orbitrasi: { ...(formRecord.orbitrasi || { jarak_ke_kecamatan: 0, jarak_ke_kota: 0, jarak_ke_kabupaten: 0, jarak_ke_provinsi: 0 }), jarak_ke_provinsi: Number(e.target.value) }
                          })}
                          className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Jumlah Penduduk */}
                  <div id="input-rentang-usia-group" className="scroll-mt-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <h4 className="text-xs font-extrabold text-[#D4AF37] uppercase tracking-wider">
                        Jumlah Penduduk (Gender, Jumlah KK &amp; Rentang Usia)
                      </h4>
                      {ageRangeError && (
                        <span className="px-2.5 py-0.5 rounded-full bg-red-500/20 border border-red-500/60 text-red-300 font-bold text-[11px] flex items-center gap-1.5 animate-pulse">
                          <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                          Rentang Usia Perlu Dikoreksi
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Laki-Laki (Jiwa)</label>
                        <input
                          type="number"
                          value={formRecord.jumlah_penduduk?.laki_laki || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            jumlah_penduduk: { ...(formRecord.jumlah_penduduk || { laki_laki: 0, perempuan: 0, jumlah_kk: 0, usia_0_15: 0, usia_15_65: 0, usia_diatas_66: 0 }), laki_laki: Number(e.target.value) }
                          })}
                          className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Perempuan (Jiwa)</label>
                        <input
                          type="number"
                          value={formRecord.jumlah_penduduk?.perempuan || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            jumlah_penduduk: { ...(formRecord.jumlah_penduduk || { laki_laki: 0, perempuan: 0, jumlah_kk: 0, usia_0_15: 0, usia_15_65: 0, usia_diatas_66: 0 }), perempuan: Number(e.target.value) }
                          })}
                          className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Jumlah KK (Kepala Keluarga)</label>
                        <input
                          type="number"
                          value={formRecord.jumlah_penduduk?.jumlah_kk || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            jumlah_penduduk: { ...(formRecord.jumlah_penduduk || { laki_laki: 0, perempuan: 0, jumlah_kk: 0, usia_0_15: 0, usia_15_65: 0, usia_diatas_66: 0 }), jumlah_kk: Number(e.target.value) }
                          })}
                          className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className={`text-[11px] font-bold block mb-1 ${ageRangeError ? 'text-rose-400 font-extrabold' : 'text-slate-400'}`}>
                          Usia 0 - 15 Thn {ageRangeError && <span className="text-rose-400">*</span>}
                        </label>
                        <input
                          type="number"
                          value={formRecord.jumlah_penduduk?.usia_0_15 || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            jumlah_penduduk: { ...(formRecord.jumlah_penduduk || { laki_laki: 0, perempuan: 0, jumlah_kk: 0, usia_0_15: 0, usia_15_65: 0, usia_diatas_66: 0 }), usia_0_15: Number(e.target.value) }
                          })}
                          className={`w-full bg-[#071526] rounded-xl px-3 py-1.5 text-xs text-white transition-all ${
                            ageRangeError
                              ? 'border-2 border-red-500 focus:border-red-400 focus:ring-2 focus:ring-red-500/30'
                              : 'border border-white/20 focus:border-[#D4AF37]'
                          }`}
                        />
                      </div>
                      <div>
                        <label className={`text-[11px] font-bold block mb-1 ${ageRangeError ? 'text-rose-400 font-extrabold' : 'text-slate-400'}`}>
                          Usia 15 - 65 Thn {ageRangeError && <span className="text-rose-400">*</span>}
                        </label>
                        <input
                          type="number"
                          value={formRecord.jumlah_penduduk?.usia_15_65 || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            jumlah_penduduk: { ...(formRecord.jumlah_penduduk || { laki_laki: 0, perempuan: 0, jumlah_kk: 0, usia_0_15: 0, usia_15_65: 0, usia_diatas_66: 0 }), usia_15_65: Number(e.target.value) }
                          })}
                          className={`w-full bg-[#071526] rounded-xl px-3 py-1.5 text-xs text-white transition-all ${
                            ageRangeError
                              ? 'border-2 border-red-500 focus:border-red-400 focus:ring-2 focus:ring-red-500/30'
                              : 'border border-white/20 focus:border-[#D4AF37]'
                          }`}
                        />
                      </div>
                      <div>
                        <label className={`text-[11px] font-bold block mb-1 ${ageRangeError ? 'text-rose-400 font-extrabold' : 'text-slate-400'}`}>
                          Usia &gt; 66 Thn {ageRangeError && <span className="text-rose-400">*</span>}
                        </label>
                        <input
                          type="number"
                          value={formRecord.jumlah_penduduk?.usia_diatas_66 || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            jumlah_penduduk: { ...(formRecord.jumlah_penduduk || { laki_laki: 0, perempuan: 0, jumlah_kk: 0, usia_0_15: 0, usia_15_65: 0, usia_diatas_66: 0 }), usia_diatas_66: Number(e.target.value) }
                          })}
                          className={`w-full bg-[#071526] rounded-xl px-3 py-1.5 text-xs text-white transition-all ${
                            ageRangeError
                              ? 'border-2 border-red-500 focus:border-red-400 focus:ring-2 focus:ring-red-500/30'
                              : 'border border-white/20 focus:border-[#D4AF37]'
                          }`}
                        />
                      </div>
                    </div>

                    {ageRangeError && (
                      <div className="mt-3 p-3 bg-red-950/60 border border-red-500/60 rounded-xl flex items-start gap-2.5 text-red-200">
                        <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                        <div className="text-xs">
                          <p className="font-bold text-red-300">Peringatan Validasi Konsistensi Data Penduduk:</p>
                          <p className="text-[11px] text-slate-300 mt-0.5">
                            Perbaiki jumlah penduduk pada rentang usia berbeda dengan total jumlah penduduk (Total Berdasarkan Gender: {((Number(formRecord.jumlah_penduduk?.laki_laki) || 0) + (Number(formRecord.jumlah_penduduk?.perempuan) || 0)).toLocaleString('id-ID')} jiwa vs Total Berdasarkan Usia:{((Number(formRecord.jumlah_penduduk?.usia_0_15) || 0) + (Number(formRecord.jumlah_penduduk?.usia_15_65) || 0) + (Number(formRecord.jumlah_penduduk?.usia_diatas_66) || 0)).toLocaleString('id-ID')} jiwa).
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Pekerjaan / Mata Pencaharian */}
                  <div>
                    <h4 className="text-xs font-extrabold text-[#D4AF37] uppercase tracking-wider mb-2">Pekerjaan / Mata Pencaharian</h4>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                      {[
                        { key: 'pns', label: 'PNS / ASN' },
                        { key: 'tni_polri', label: 'TNI / POLRI' },
                        { key: 'swasta', label: 'Pegawai / Karyawan Swasta' },
                        { key: 'wiraswasta', label: 'Wiraswasta / Pedagang' },
                        { key: 'tani', label: 'Petani' },
                        { key: 'pertukangan', label: 'Pertukangan' },
                        { key: 'buruh_tani', label: 'Buruh Tani' },
                        { key: 'pensiunan', label: 'Pensiunan' },
                        { key: 'nelayan', label: 'Nelayan' },
                        { key: 'pemulung', label: 'Pemulung' },
                        { key: 'jasa', label: 'Sektor Jasa' },
                      ].map((item) => (
                        <div key={item.key}>
                          <label className="text-[11px] font-bold block mb-1 text-slate-400">
                            {item.label}
                          </label>
                          <input
                            type="number"
                            value={(formRecord.pekerjaan as any)?.[item.key] || ''}
                            onChange={(e) => setFormRecord({
                              ...formRecord,
                              pekerjaan: { ...(formRecord.pekerjaan || {} as any), [item.key]: Number(e.target.value) }
                            })}
                            className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Tingkat Pendidikan */}
                  <div>
                    <h4 className="text-xs font-extrabold text-[#D4AF37] uppercase tracking-wider mb-2">Tingkat Pendidikan (Umum &amp; Khusus)</h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                      {[
                        { key: 'tk', label: 'Taman Kanak-Kanak' },
                        { key: 'sd', label: 'Sekolah Dasar (SD)' },
                        { key: 'smp', label: 'SMP / Sederajat' },
                        { key: 'sma', label: 'SMA / SMK' },
                        { key: 'd1_d3', label: 'Diploma (D1-D3)' },
                        { key: 'sarjana', label: 'Sarjana (S1)' },
                        { key: 'pascasarjana', label: 'Pascasarjana (S2/S3)' },
                        { key: 'pesantren', label: 'Pondok Pesantren' },
                        { key: 'keagamaan', label: 'Keagamaan Khusus' },
                        { key: 'slb', label: 'Sekolah Luar Biasa' },
                        { key: 'kursus_keterampilan', label: 'Kursus / Vokasi' },
                      ].map((item) => {
                        const isUmum = ['tk', 'sd', 'smp', 'sma', 'd1_d3', 'sarjana', 'pascasarjana'].includes(item.key);
                        const currentVal = isUmum
                          ? (formRecord.tingkat_pendidikan?.umum as any)?.[item.key]
                          : (formRecord.tingkat_pendidikan?.khusus as any)?.[item.key];

                        return (
                          <div key={item.key}>
                            <label className="text-[11px] font-bold text-slate-400 block mb-1">{item.label}</label>
                            <input
                              type="number"
                              value={currentVal || ''}
                              onChange={(e) => {
                                if (isUmum) {
                                  setFormRecord({
                                    ...formRecord,
                                    tingkat_pendidikan: {
                                      ...(formRecord.tingkat_pendidikan || { umum: {} as any, khusus: {} as any }),
                                      umum: { ...(formRecord.tingkat_pendidikan?.umum || {} as any), [item.key]: Number(e.target.value) }
                                    }
                                  });
                                } else {
                                  setFormRecord({
                                    ...formRecord,
                                    tingkat_pendidikan: {
                                      ...(formRecord.tingkat_pendidikan || { umum: {} as any, khusus: {} as any }),
                                      khusus: { ...(formRecord.tingkat_pendidikan?.khusus || {} as any), [item.key]: Number(e.target.value) }
                                    }
                                  });
                                }
                              }}
                              className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Penduduk Miskin & UMR */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-slate-300 block mb-1">Jumlah Penduduk Miskin (Jiwa / KK)</label>
                      <input
                        type="number"
                        value={formRecord.jumlah_penduduk_miskin || ''}
                        onChange={(e) => setFormRecord({ ...formRecord, jumlah_penduduk_miskin: Number(e.target.value) })}
                        className="w-full bg-[#071526] border border-white/20 rounded-xl px-3.5 py-2 text-xs text-white"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-300 block mb-1">Upah Minimum Regional Kota Bontang (Rp)</label>
                      <input
                        type="number"
                        value={formRecord.umr_kota || ''}
                        onChange={(e) => setFormRecord({ ...formRecord, umr_kota: Number(e.target.value) })}
                        className="w-full bg-[#071526] border border-white/20 rounded-xl px-3.5 py-2 text-xs text-white"
                      />
                    </div>
                  </div>

                  {/* Sarana & Prasarana */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-extrabold text-[#D4AF37] uppercase tracking-wider">Sarana &amp; Prasarana Kelurahan</h4>

                    {/* A. Kesehatan & Pemerintahan */}
                    <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 space-y-3">
                      <span className="text-xs font-bold text-white block">A. Sarana Pemerintahan &amp; Pelayanan Kesehatan</span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <div>
                          <label className="text-[11px] font-bold text-slate-400 block mb-1">Kantor Kelurahan</label>
                          <select
                            value={formRecord.sarana_prasarana?.kesehatan_pemerintahan?.kantor_kelurahan || 'Permanen'}
                            onChange={(e) => setFormRecord({
                              ...formRecord,
                              sarana_prasarana: {
                                ...(formRecord.sarana_prasarana || {} as any),
                                kesehatan_pemerintahan: {
                                   ...(formRecord.sarana_prasarana?.kesehatan_pemerintahan || {} as any),
                                  kantor_kelurahan: e.target.value
                                }
                              }
                            })}
                            className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white cursor-pointer focus:outline-none"
                          >
                            <option value="Permanen">Permanen</option>
                            <option value="Non Permanen">Non Permanen</option>
                            <option value="Semi Permanen">Semi Permanen</option>
                          </select>
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-slate-400 block mb-1">Puskesmas / Pustu</label>
                          <input
                            type="number"
                            value={formRecord.sarana_prasarana?.kesehatan_pemerintahan?.puskesmas || ''}
                            onChange={(e) => setFormRecord({
                              ...formRecord,
                              sarana_prasarana: {
                                ...(formRecord.sarana_prasarana || {} as any),
                                kesehatan_pemerintahan: {
                                  ...(formRecord.sarana_prasarana?.kesehatan_pemerintahan || {} as any),
                                  puskesmas: Number(e.target.value)
                                }
                              }
                            })}
                            className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                          />
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-slate-400 block mb-1">Posyandu</label>
                          <input
                            type="number"
                            value={formRecord.sarana_prasarana?.kesehatan_pemerintahan?.posyandu || ''}
                            onChange={(e) => setFormRecord({
                              ...formRecord,
                              sarana_prasarana: {
                                ...(formRecord.sarana_prasarana || {} as any),
                                kesehatan_pemerintahan: {
                                  ...(formRecord.sarana_prasarana?.kesehatan_pemerintahan || {} as any),
                                  posyandu: Number(e.target.value)
                                }
                              }
                            })}
                            className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                          />
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-slate-400 block mb-1">Poliklinik / Balai Pengobatan</label>
                          <input
                            type="number"
                            value={formRecord.sarana_prasarana?.kesehatan_pemerintahan?.poliklinik || ''}
                            onChange={(e) => setFormRecord({
                              ...formRecord,
                              sarana_prasarana: {
                                ...(formRecord.sarana_prasarana || {} as any),
                                kesehatan_pemerintahan: {
                                  ...(formRecord.sarana_prasarana?.kesehatan_pemerintahan || {} as any),
                                  poliklinik: Number(e.target.value)
                                }
                              }
                            })}
                            className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                          />
                        </div>
                      </div>
                    </div>

                    {/* B. Prasarana Pendidikan */}
                    <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 space-y-3">
                      <span className="text-xs font-bold text-white block">B. Prasarana Gedung Sekolah / Pendidikan</span>
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                        {[
                          { key: 'paud', label: 'PAUD' },
                          { key: 'tk', label: 'Taman Kanak-Kanak (TK)' },
                          { key: 'sd', label: 'Sekolah Dasar (SD)' },
                          { key: 'smp', label: 'SMP / Sederajat' },
                          { key: 'sma', label: 'SMA / SMK' },
                          { key: 'perguruan_tinggi', label: 'Perguruan Tinggi' },
                        ].map((item) => (
                          <div key={item.key}>
                            <label className="text-[11px] font-bold text-slate-400 block mb-1">{item.label}</label>
                            <input
                              type="number"
                              value={(formRecord.sarana_prasarana?.gedung_sekolah as any)?.[item.key] || ''}
                              onChange={(e) => setFormRecord({
                                ...formRecord,
                                sarana_prasarana: {
                                  ...(formRecord.sarana_prasarana || {} as any),
                                  gedung_sekolah: {
                                    ...(formRecord.sarana_prasarana?.gedung_sekolah || {} as any),
                                    [item.key]: Number(e.target.value)
                                  }
                                }
                              })}
                              className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* C. Prasarana Ibadah */}
                    <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 space-y-3">
                      <span className="text-xs font-bold text-white block">C. Prasarana Tempat Ibadah</span>
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                        {[
                          { key: 'masjid', label: 'Masjid' },
                          { key: 'mushola', label: 'Mushola / Langgar' },
                          { key: 'gereja', label: 'Gereja' },
                          { key: 'pura', label: 'Pura' },
                          { key: 'vihara', label: 'Vihara' },
                          { key: 'klenteng', label: 'Klenteng' },
                        ].map((item) => (
                          <div key={item.key}>
                            <label className="text-[11px] font-bold text-slate-400 block mb-1">{item.label}</label>
                            <input
                              type="number"
                              value={(formRecord.sarana_prasarana?.sarana_ibadah as any)?.[item.key] ?? (formRecord.sarana_ibadah as any)?.[item.key] ?? ''}
                              onChange={(e) => setFormRecord({
                                ...formRecord,
                                sarana_prasarana: {
                                  ...(formRecord.sarana_prasarana || {} as any),
                                  sarana_ibadah: {
                                    ...(formRecord.sarana_prasarana?.sarana_ibadah || {} as any),
                                    [item.key]: Number(e.target.value)
                                  }
                                },
                                sarana_ibadah: {
                                  ...(formRecord.sarana_ibadah || {} as any),
                                  [item.key]: Number(e.target.value)
                                }
                              })}
                              className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* D. Prasarana Umum */}
                    <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 space-y-3">
                      <span className="text-xs font-bold text-white block">D. Prasarana Umum &amp; Sosial</span>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {[
                          { key: 'olahraga', label: 'Lapangan Olahraga' },
                          { key: 'kesenian_budaya', label: 'Kesenian & Budaya' },
                          { key: 'balai_pertemuan', label: 'Balai Pertemuan Warga' },
                        ].map((item) => (
                          <div key={item.key}>
                            <label className="text-[11px] font-bold text-slate-400 block mb-1">{item.label}</label>
                            <input
                              type="number"
                              value={(formRecord.sarana_prasarana?.prasarana_umum as any)?.[item.key] ?? (formRecord.prasarana_umum as any)?.[item.key] ?? ''}
                              onChange={(e) => setFormRecord({
                                ...formRecord,
                                sarana_prasarana: {
                                  ...(formRecord.sarana_prasarana || {} as any),
                                  prasarana_umum: {
                                    ...(formRecord.sarana_prasarana?.prasarana_umum || {} as any),
                                    [item.key]: Number(e.target.value)
                                  }
                                },
                                prasarana_umum: {
                                  ...(formRecord.prasarana_umum || {} as any),
                                  [item.key]: Number(e.target.value)
                                }
                              })}
                              className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2 EDIT: PERSONIL & KEWENANGAN */}
            {activeEditTab === 'tab2' && (
              <div className="space-y-6">
                {/* 3. DATA PERSONIL KELURAHAN / KOTA */}
                <div className="bg-[#0A2540] p-6 rounded-3xl border border-[#D4AF37]/30 shadow-xl space-y-6">
                  <div className="flex items-center gap-3 border-b border-white/10 pb-3">
                    <UserCheck className="w-5 h-5 text-[#D4AF37]" />
                    <h3 className="text-base font-extrabold text-white">
                      DATA PERSONIL APARATUR {isCityScope ? 'TINGKAT KOTA BONTANG' : isKecamatanScope ? 'KECAMATAN' : 'KELURAHAN'}
                    </h3>
                  </div>

                  {/* Lurah / Camat / Wali Kota */}
                  <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 space-y-3">
                    <h4 className="text-xs font-black text-[#D4AF37] uppercase">
                      Profil {isCityScope ? 'Wali Kota Bontang' : isKecamatanScope ? 'Camat' : 'Lurah'}
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-7 gap-3">
                      <div className="md:col-span-2">
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Nama Lengkap &amp; Gelar</label>
                        <input
                          type="text"
                          value={formRecord.lurah?.nama || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            lurah: { ...(formRecord.lurah || {} as any), nama: e.target.value }
                          })}
                          className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">NIP</label>
                        <input
                          type="text"
                          value={formRecord.lurah?.nip || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            lurah: { ...(formRecord.lurah || {} as any), nip: e.target.value }
                          })}
                          className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Pangkat / Gol</label>
                        <input
                          type="text"
                          value={formRecord.lurah?.pangkat || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            lurah: { ...(formRecord.lurah || {} as any), pangkat: e.target.value }
                          })}
                          className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Pendidikan</label>
                        <input
                          type="text"
                          value={formRecord.lurah?.pendidikan || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            lurah: { ...(formRecord.lurah || {} as any), pendidikan: e.target.value }
                          })}
                          className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">TMT Jabatan Lurah</label>
                        <input
                          type="date"
                          value={formRecord.lurah_tmt || formRecord.lurah?.tmt || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            lurah_tmt: e.target.value,
                            lurah: { ...(formRecord.lurah || {} as any), tmt: e.target.value }
                          })}
                          className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white [color-scheme:dark]"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Jenis Kelamin</label>
                        <select
                          value={formRecord.lurah?.jenis_kelamin || 'Laki-Laki'}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            lurah: { ...(formRecord.lurah || {} as any), jenis_kelamin: e.target.value }
                          })}
                          className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        >
                          <option value="Laki-Laki">Laki-Laki</option>
                          <option value="Perempuan">Perempuan</option>
                        </select>
                      </div>
                    </div>

                    {/* Sub-section: Riwayat Jabatan Sebelumnya (Dynamic Rows) */}
                    <div className="mt-4 p-4 bg-[#071526] rounded-2xl border border-white/10 space-y-3">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div>
                          <label className="text-xs font-bold text-slate-200 block">
                            Riwayat Jabatan ({isCityScope ? 'Wali Kota' : isKecamatanScope ? 'Camat' : 'Lurah'} / Pimpinan Kelurahan):
                          </label>
                          <span className="text-[11px] text-slate-400">
                            Masukkan daftar riwayat jabatan atau instansi penugasan sebelumnya
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={handleAddRiwayatJabatan}
                          className="px-3 py-1.5 rounded-lg bg-[#D4AF37] text-[#0A2540] font-black text-xs hover:bg-amber-400 transition-all flex items-center gap-1.5 shadow cursor-pointer"
                        >
                          <span>+</span> Tambah Riwayat Jabatan
                        </button>
                      </div>

                      <div className="space-y-2">
                        {((formRecord.lurah_career_history && formRecord.lurah_career_history.length > 0)
                          ? formRecord.lurah_career_history
                          : (formRecord.lurah?.riwayat_jabatan_list && formRecord.lurah.riwayat_jabatan_list.length > 0)
                          ? formRecord.lurah.riwayat_jabatan_list
                          : [{ jabatan: '', tahun: '' }]
                        ).map((item, idx, arr) => (
                          <div key={idx} className="flex items-center gap-2">
                            <span className="w-6 text-center text-xs font-bold text-slate-400 shrink-0">
                              {idx + 1}.
                            </span>
                            <input
                              type="text"
                              value={item.jabatan}
                              onChange={(e) => handleRiwayatChange(idx, 'jabatan', e.target.value)}
                              placeholder="Nama Jabatan / Instansi Sebelumnya (Contoh: Kasi Pemerintahan Kel. Guntung)"
                              className="flex-1 bg-[#0A2540] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#D4AF37]"
                            />
                            <input
                              type="text"
                              value={item.tahun}
                              onChange={(e) => handleRiwayatChange(idx, 'tahun', e.target.value)}
                              placeholder="Tahun (Contoh: 2021 - 2024)"
                              className="w-44 bg-[#0A2540] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#D4AF37]"
                            />
                            {arr.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveRiwayatJabatan(idx)}
                                className="p-2 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white border border-red-500/20 text-xs transition-all cursor-pointer shrink-0"
                                title="Hapus Baris"
                              >
                                🗑️
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Sekretaris Lurah / Camat / Sekda */}
                  <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 space-y-3">
                    <h4 className="text-xs font-black text-[#D4AF37] uppercase">
                      Profil {isCityScope ? 'Sekretaris Daerah Kota Bontang (Sekda)' : isKecamatanScope ? 'Sekretaris Camat (Sekcam)' : 'Sekretaris Kelurahan'}
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-7 gap-3">
                      <div className="md:col-span-2">
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Nama Lengkap &amp; Gelar</label>
                        <input
                          type="text"
                          value={formRecord.sekretaris_lurah?.nama || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            sekretaris_lurah: { ...(formRecord.sekretaris_lurah || {} as any), nama: e.target.value }
                          })}
                          className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">NIP</label>
                        <input
                          type="text"
                          value={formRecord.sekretaris_lurah?.nip || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            sekretaris_lurah: { ...(formRecord.sekretaris_lurah || {} as any), nip: e.target.value }
                          })}
                          className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Pangkat / Gol</label>
                        <input
                          type="text"
                          value={formRecord.sekretaris_lurah?.pangkat || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            sekretaris_lurah: { ...(formRecord.sekretaris_lurah || {} as any), pangkat: e.target.value }
                          })}
                          className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Pendidikan</label>
                        <input
                          type="text"
                          value={formRecord.sekretaris_lurah?.pendidikan || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            sekretaris_lurah: { ...(formRecord.sekretaris_lurah || {} as any), pendidikan: e.target.value }
                          })}
                          className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">TMT Jabatan Seklur</label>
                        <input
                          type="date"
                          value={formRecord.seklur_tmt || formRecord.sekretaris_lurah?.tmt || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            seklur_tmt: e.target.value,
                            sekretaris_lurah: { ...(formRecord.sekretaris_lurah || {} as any), tmt: e.target.value }
                          })}
                          className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white [color-scheme:dark]"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Jenis Kelamin</label>
                        <select
                          value={formRecord.sekretaris_lurah?.jenis_kelamin || 'Perempuan'}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            sekretaris_lurah: { ...(formRecord.sekretaris_lurah || {} as any), jenis_kelamin: e.target.value }
                          })}
                          className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        >
                          <option value="Perempuan">Perempuan</option>
                          <option value="Laki-Laki">Laki-Laki</option>
                        </select>
                      </div>
                    </div>

                    {/* Sub-section: Riwayat Jabatan Seklur Sebelumnya (Dynamic Rows) */}
                    <div className="mt-4 p-4 bg-[#071526] rounded-2xl border border-white/10 space-y-3">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div>
                          <label className="text-xs font-bold text-slate-200 block">
                            Riwayat Jabatan ({isCityScope ? 'Sekretaris Daerah' : isKecamatanScope ? 'Sekcam' : 'Sekretaris Kelurahan'}):
                          </label>
                          <span className="text-[11px] text-slate-400">
                            Masukkan daftar riwayat jabatan atau instansi penugasan Seklur sebelumnya
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={handleAddSeklurRiwayatJabatan}
                          className="px-3 py-1.5 rounded-lg bg-[#D4AF37] text-[#0A2540] font-black text-xs hover:bg-amber-400 transition-all flex items-center gap-1.5 shadow cursor-pointer"
                        >
                          <span>+</span> Tambah Riwayat Jabatan
                        </button>
                      </div>

                      <div className="space-y-2">
                        {((formRecord.sekretaris_career_history && formRecord.sekretaris_career_history.length > 0)
                          ? formRecord.sekretaris_career_history
                          : (formRecord.sekretaris_lurah?.riwayat_jabatan_list && formRecord.sekretaris_lurah.riwayat_jabatan_list.length > 0)
                          ? formRecord.sekretaris_lurah.riwayat_jabatan_list
                          : [{ jabatan: '', tahun: '' }]
                        ).map((item, idx, arr) => (
                          <div key={idx} className="flex items-center gap-2">
                            <span className="w-6 text-center text-xs font-bold text-slate-400 shrink-0">
                              {idx + 1}.
                            </span>
                            <input
                              type="text"
                              value={item.jabatan}
                              onChange={(e) => handleSeklurRiwayatChange(idx, 'jabatan', e.target.value)}
                              placeholder="Nama Jabatan / Instansi Sebelumnya (Contoh: Pelaksana Administrasi Kel. Gunung Elai)"
                              className="flex-1 bg-[#0A2540] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#D4AF37]"
                            />
                            <input
                              type="text"
                              value={item.tahun}
                              onChange={(e) => handleSeklurRiwayatChange(idx, 'tahun', e.target.value)}
                              placeholder="Tahun (Contoh: 2021 - 2024)"
                              className="w-44 bg-[#0A2540] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#D4AF37]"
                            />
                            {arr.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveSeklurRiwayatJabatan(idx)}
                                className="p-2 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white border border-red-500/20 text-xs transition-all cursor-pointer shrink-0"
                                title="Hapus Baris"
                              >
                                🗑️
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Komposisi Pegawai Golongan I - IV */}
                  <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 space-y-3">
                    <h4 className="text-xs font-black text-[#D4AF37] uppercase">
                      Komposisi Pegawai {isCityScope ? 'PNS se-Kota Bontang' : isKecamatanScope ? 'Kecamatan' : 'Kelurahan'} Berdasarkan Golongan
                    </h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Golongan I</label>
                        <input
                          type="number"
                          value={formRecord.jumlah_pegawai?.gol_1 || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            jumlah_pegawai: { ...(formRecord.jumlah_pegawai || { gol_1: 0, gol_2: 0, gol_3: 0, gol_4: 0 }), gol_1: Number(e.target.value) }
                          })}
                          className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Golongan II</label>
                        <input
                          type="number"
                          value={formRecord.jumlah_pegawai?.gol_2 || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            jumlah_pegawai: { ...(formRecord.jumlah_pegawai || { gol_1: 0, gol_2: 0, gol_3: 0, gol_4: 0 }), gol_2: Number(e.target.value) }
                          })}
                          className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Golongan III</label>
                        <input
                          type="number"
                          value={formRecord.jumlah_pegawai?.gol_3 || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            jumlah_pegawai: { ...(formRecord.jumlah_pegawai || { gol_1: 0, gol_2: 0, gol_3: 0, gol_4: 0 }), gol_3: Number(e.target.value) }
                          })}
                          className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Golongan IV</label>
                        <input
                          type="number"
                          value={formRecord.jumlah_pegawai?.gol_4 || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            jumlah_pegawai: { ...(formRecord.jumlah_pegawai || { gol_1: 0, gol_2: 0, gol_3: 0, gol_4: 0 }), gol_4: Number(e.target.value) }
                          })}
                          className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 4. DATA KEWENANGAN */}
                <div className="bg-[#0A2540] p-6 rounded-3xl border border-[#D4AF37]/30 shadow-xl space-y-6">
                  <div className="flex items-center gap-3 border-b border-white/10 pb-3">
                    <Scale className="w-5 h-5 text-[#D4AF37]" />
                    <h3 className="text-base font-extrabold text-white">
                      DATA KEWENANGAN {isCityScope ? 'TINGKAT KOTA BONTANG' : isKecamatanScope ? 'KECAMATAN' : 'KELURAHAN'} (URUSAN WAJIB &amp; PILIHAN)
                    </h3>
                  </div>

                  {/* Urusan Wajib Dynamic List */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-black text-emerald-400 uppercase">Urusan Wajib Pelayanan Dasar</h4>
                      <button
                        onClick={addUrusanWajib}
                        className="px-3 py-1 bg-emerald-600/30 hover:bg-emerald-600 border border-emerald-500/50 text-emerald-300 hover:text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Tambah Urusan Wajib</span>
                      </button>
                    </div>

                    {(formRecord.urusan_wajib || []).map((row, idx) => (
                      <div key={idx} className="flex items-center gap-3 bg-[#071526] p-3 rounded-xl border border-white/10">
                        <div className="w-1/3">
                          <input
                            type="text"
                            placeholder="Bidang (Contoh: Pendidikan)"
                            value={row.bidang || ''}
                            onChange={(e) => {
                              const updated = [...(formRecord.urusan_wajib || [])];
                              updated[idx].bidang = e.target.value;
                              setFormRecord({ ...formRecord, urusan_wajib: updated });
                            }}
                            className="w-full bg-[#0A2540] border border-white/20 rounded-lg px-3 py-1.5 text-xs text-white"
                          />
                        </div>
                        <div className="flex-1">
                          <input
                            type="text"
                            placeholder="Rincian Urusan Wajib"
                            value={row.urusan || ''}
                            onChange={(e) => {
                              const updated = [...(formRecord.urusan_wajib || [])];
                              updated[idx].urusan = e.target.value;
                              setFormRecord({ ...formRecord, urusan_wajib: updated });
                            }}
                            className="w-full bg-[#0A2540] border border-white/20 rounded-lg px-3 py-1.5 text-xs text-white"
                          />
                        </div>
                        <button
                          onClick={() => removeUrusanWajib(idx)}
                          className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-500/20 rounded-lg cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Urusan Pilihan Dynamic List */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-black text-amber-400 uppercase">Urusan Pilihan</h4>
                      <button
                        onClick={addUrusanPilihan}
                        className="px-3 py-1 bg-amber-600/30 hover:bg-amber-600 border border-amber-500/50 text-amber-300 hover:text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Tambah Urusan Pilihan</span>
                      </button>
                    </div>

                    {(formRecord.urusan_pilihan || []).map((row, idx) => (
                      <div key={idx} className="flex items-center gap-3 bg-[#071526] p-3 rounded-xl border border-white/10">
                        <div className="w-1/3">
                          <input
                            type="text"
                            placeholder="Bidang (Contoh: Kelautan)"
                            value={row.bidang || ''}
                            onChange={(e) => {
                              const updated = [...(formRecord.urusan_pilihan || [])];
                              updated[idx].bidang = e.target.value;
                              setFormRecord({ ...formRecord, urusan_pilihan: updated });
                            }}
                            className="w-full bg-[#0A2540] border border-white/20 rounded-lg px-3 py-1.5 text-xs text-white"
                          />
                        </div>
                        <div className="flex-1">
                          <input
                            type="text"
                            placeholder="Rincian Urusan Pilihan"
                            value={row.urusan || ''}
                            onChange={(e) => {
                              const updated = [...(formRecord.urusan_pilihan || [])];
                              updated[idx].urusan = e.target.value;
                              setFormRecord({ ...formRecord, urusan_pilihan: updated });
                            }}
                            className="w-full bg-[#0A2540] border border-white/20 rounded-lg px-3 py-1.5 text-xs text-white"
                          />
                        </div>
                        <button
                          onClick={() => removeUrusanPilihan(idx)}
                          className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-500/20 rounded-lg cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3 EDIT: PROGRAM & KEUANGAN */}
            {activeEditTab === 'tab3' && (
              <div className="space-y-6">
                {/* 5. JUMLAH PROGRAM YANG DITERIMA */}
                <div className="bg-[#0A2540] p-6 rounded-3xl border border-[#D4AF37]/30 shadow-xl space-y-6">
                  <div className="flex items-center gap-3 border-b border-white/10 pb-3">
                    <Award className="w-5 h-5 text-[#D4AF37]" />
                    <h3 className="text-base font-extrabold text-white">
                      JUMLAH PROGRAM YANG DITERIMA {isCityScope ? 'KOTA BONTANG' : isKecamatanScope ? 'KECAMATAN' : 'KELURAHAN'}
                    </h3>
                  </div>

                  {/* Program Pusat */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-black text-blue-400 uppercase">Program Pemerintah Pusat (APBN)</h4>
                      <button
                        onClick={addProgramPusat}
                        className="px-3 py-1 bg-blue-600/30 hover:bg-blue-600 border border-blue-500/50 text-blue-300 hover:text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Tambah Program Pusat</span>
                      </button>
                    </div>

                    {(formRecord.program_pusat || []).map((row, idx) => (
                      <div key={idx} className="flex items-center gap-3 bg-[#071526] p-3 rounded-xl border border-white/10">
                        <div className="flex-1">
                          <input
                            type="text"
                            placeholder="Nama Program"
                            value={row.nama_program || ''}
                            onChange={(e) => {
                              const updated = [...(formRecord.program_pusat || [])];
                              updated[idx].nama_program = e.target.value;
                              setFormRecord({ ...formRecord, program_pusat: updated });
                            }}
                            className="w-full bg-[#0A2540] border border-white/20 rounded-lg px-3 py-1.5 text-xs text-white"
                          />
                        </div>
                        <div className="w-48">
                          <input
                            type="number"
                            placeholder="Besar Anggaran (Rp)"
                            value={row.besar_anggaran || ''}
                            onChange={(e) => {
                              const updated = [...(formRecord.program_pusat || [])];
                              updated[idx].besar_anggaran = Number(e.target.value);
                              setFormRecord({ ...formRecord, program_pusat: updated });
                            }}
                            className="w-full bg-[#0A2540] border border-white/20 rounded-lg px-3 py-1.5 text-xs text-white"
                          />
                        </div>
                        <button
                          onClick={() => removeProgramPusat(idx)}
                          className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-500/20 rounded-lg cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Program Provinsi */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-black text-purple-400 uppercase">Program Pemerintah Provinsi Kalimantan Timur</h4>
                      <button
                        onClick={addProgramProvinsi}
                        className="px-3 py-1 bg-purple-600/30 hover:bg-purple-600 border border-purple-500/50 text-purple-300 hover:text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Tambah Program Provinsi</span>
                      </button>
                    </div>

                    {(formRecord.program_provinsi || []).map((row, idx) => (
                      <div key={idx} className="flex items-center gap-3 bg-[#071526] p-3 rounded-xl border border-white/10">
                        <div className="flex-1">
                          <input
                            type="text"
                            placeholder="Nama Program"
                            value={row.nama_program || ''}
                            onChange={(e) => {
                              const updated = [...(formRecord.program_provinsi || [])];
                              updated[idx].nama_program = e.target.value;
                              setFormRecord({ ...formRecord, program_provinsi: updated });
                            }}
                            className="w-full bg-[#0A2540] border border-white/20 rounded-lg px-3 py-1.5 text-xs text-white"
                          />
                        </div>
                        <div className="w-48">
                          <input
                            type="number"
                            placeholder="Besar Anggaran (Rp)"
                            value={row.besar_anggaran || ''}
                            onChange={(e) => {
                              const updated = [...(formRecord.program_provinsi || [])];
                              updated[idx].besar_anggaran = Number(e.target.value);
                              setFormRecord({ ...formRecord, program_provinsi: updated });
                            }}
                            className="w-full bg-[#0A2540] border border-white/20 rounded-lg px-3 py-1.5 text-xs text-white"
                          />
                        </div>
                        <button
                          onClick={() => removeProgramProvinsi(idx)}
                          className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-500/20 rounded-lg cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Program Kota */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-black text-amber-400 uppercase">Program Pemerintah Kota Bontang</h4>
                      <button
                        onClick={addProgramKota}
                        className="px-3 py-1 bg-amber-600/30 hover:bg-amber-600 border border-amber-500/50 text-amber-300 hover:text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Tambah Program Kota</span>
                      </button>
                    </div>

                    {(formRecord.program_kota || []).map((row, idx) => (
                      <div key={idx} className="flex items-center gap-3 bg-[#071526] p-3 rounded-xl border border-white/10">
                        <div className="flex-1">
                          <input
                            type="text"
                            placeholder="Nama Program"
                            value={row.nama_program || ''}
                            onChange={(e) => {
                              const updated = [...(formRecord.program_kota || [])];
                              updated[idx].nama_program = e.target.value;
                              setFormRecord({ ...formRecord, program_kota: updated });
                            }}
                            className="w-full bg-[#0A2540] border border-white/20 rounded-lg px-3 py-1.5 text-xs text-white"
                          />
                        </div>
                        <div className="w-48">
                          <input
                            type="number"
                            placeholder="Besar Anggaran (Rp)"
                            value={row.besar_anggaran || ''}
                            onChange={(e) => {
                              const updated = [...(formRecord.program_kota || [])];
                              updated[idx].besar_anggaran = Number(e.target.value);
                              setFormRecord({ ...formRecord, program_kota: updated });
                            }}
                            className="w-full bg-[#0A2540] border border-white/20 rounded-lg px-3 py-1.5 text-xs text-white"
                          />
                        </div>
                        <button
                          onClick={() => removeProgramKota(idx)}
                          className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-500/20 rounded-lg cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 6. DATA KEUANGAN */}
                <div className="bg-[#0A2540] p-6 rounded-3xl border border-[#D4AF37]/30 shadow-xl space-y-6">
                  <div className="flex items-center gap-3 border-b border-white/10 pb-3">
                    <DollarSign className="w-5 h-5 text-[#D4AF37]" />
                    <h3 className="text-base font-extrabold text-white">
                      DATA KEUANGAN &amp; ANGGARAN {isCityScope ? 'KOTA BONTANG' : isKecamatanScope ? 'KECAMATAN' : 'KELURAHAN'}
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-slate-300 block mb-1">
                        Anggaran APBD {isCityScope ? 'Kota Bontang (Total APBD Kota)' : isKecamatanScope ? 'Kecamatan' : 'Kelurahan'} (Rp)
                      </label>
                      <input
                        type="number"
                        value={formRecord.anggaran_apbd_kota || ''}
                        onChange={(e) => setFormRecord({ ...formRecord, anggaran_apbd_kota: Number(e.target.value) })}
                        className="w-full bg-[#071526] border border-white/20 rounded-xl px-3.5 py-2 text-xs text-white font-medium"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-300 block mb-1">Alokasi SKPD Pengelola</label>
                      <input
                        type="text"
                        value={formRecord.skpd || ''}
                        onChange={(e) => setFormRecord({ ...formRecord, skpd: e.target.value })}
                        className="w-full bg-[#071526] border border-white/20 rounded-xl px-3.5 py-2 text-xs text-white font-medium"
                      />
                    </div>
                  </div>

                  {/* Bantuan Keuangan */}
                  <div>
                    <h4 className="text-xs font-extrabold text-[#D4AF37] uppercase tracking-wider mb-2">Bantuan Keuangan &amp; Sumber Lainnya (Rp)</h4>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Bantuan Pusat</label>
                        <input
                          type="number"
                          value={formRecord.bantuan_keuangan?.pusat || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            bantuan_keuangan: { ...(formRecord.bantuan_keuangan || { pusat: 0, provinsi: 0, kota: 0, hibah: 0, sumbangan: 0, swadaya: 0 }), pusat: Number(e.target.value) }
                          })}
                          className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Bantuan Provinsi</label>
                        <input
                          type="number"
                          value={formRecord.bantuan_keuangan?.provinsi || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            bantuan_keuangan: { ...(formRecord.bantuan_keuangan || { pusat: 0, provinsi: 0, kota: 0, hibah: 0, sumbangan: 0, swadaya: 0 }), provinsi: Number(e.target.value) }
                          })}
                          className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Bantuan Kota</label>
                        <input
                          type="number"
                          value={formRecord.bantuan_keuangan?.kota || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            bantuan_keuangan: { ...(formRecord.bantuan_keuangan || { pusat: 0, provinsi: 0, kota: 0, hibah: 0, sumbangan: 0, swadaya: 0 }), kota: Number(e.target.value) }
                          })}
                          className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Hibah</label>
                        <input
                          type="number"
                          value={formRecord.bantuan_keuangan?.hibah || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            bantuan_keuangan: { ...(formRecord.bantuan_keuangan || { pusat: 0, provinsi: 0, kota: 0, hibah: 0, sumbangan: 0, swadaya: 0 }), hibah: Number(e.target.value) }
                          })}
                          className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Sumbangan</label>
                        <input
                          type="number"
                          value={formRecord.bantuan_keuangan?.sumbangan || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            bantuan_keuangan: { ...(formRecord.bantuan_keuangan || { pusat: 0, provinsi: 0, kota: 0, hibah: 0, sumbangan: 0, swadaya: 0 }), sumbangan: Number(e.target.value) }
                          })}
                          className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Swadaya / Gotong Royong</label>
                        <input
                          type="number"
                          value={formRecord.bantuan_keuangan?.swadaya || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            bantuan_keuangan: { ...(formRecord.bantuan_keuangan || { pusat: 0, provinsi: 0, kota: 0, hibah: 0, sumbangan: 0, swadaya: 0 }), swadaya: Number(e.target.value) }
                          })}
                          className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4 EDIT: KELEMBAGAAN & TRANTIBUM */}
            {activeEditTab === 'tab4' && (
              <div className="space-y-6">
                {/* 7. KELEMBAGAAN */}
                <div className="bg-[#0A2540] p-6 rounded-3xl border border-[#D4AF37]/30 shadow-xl space-y-6">
                  <div className="flex items-center gap-3 border-b border-white/10 pb-3">
                    <Landmark className="w-5 h-5 text-[#D4AF37]" />
                    <h3 className="text-base font-extrabold text-white">
                      KELEMBAGAAN MASYARAKAT {isCityScope ? 'TINGKAT KOTA BONTANG' : isKecamatanScope ? 'KECAMATAN' : 'KELURAHAN'}
                    </h3>
                  </div>

                  {/* LPM */}
                  <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 space-y-3">
                    <h4 className="text-xs font-black text-[#D4AF37] uppercase">Lembaga Pemberdayaan Masyarakat (LPM)</h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Jumlah Pengurus</label>
                        <input
                          type="number"
                          value={formRecord.lpm?.jumlah_pengurus || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            lpm: { ...(formRecord.lpm || { jumlah_pengurus: 0, jumlah_anggota: 0, jumlah_kegiatan_per_bulan: 0, dana_dikelola: 0 }), jumlah_pengurus: Number(e.target.value) }
                          })}
                          className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Jumlah Anggota</label>
                        <input
                          type="number"
                          value={formRecord.lpm?.jumlah_anggota || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            lpm: { ...(formRecord.lpm || { jumlah_pengurus: 0, jumlah_anggota: 0, jumlah_kegiatan_per_bulan: 0, dana_dikelola: 0 }), jumlah_anggota: Number(e.target.value) }
                          })}
                          className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Kegiatan / Bulan</label>
                        <input
                          type="number"
                          value={formRecord.lpm?.jumlah_kegiatan_per_bulan || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            lpm: { ...(formRecord.lpm || { jumlah_pengurus: 0, jumlah_anggota: 0, jumlah_kegiatan_per_bulan: 0, dana_dikelola: 0 }), jumlah_kegiatan_per_bulan: Number(e.target.value) }
                          })}
                          className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Dana Dikelola (Rp)</label>
                        <input
                          type="number"
                          value={formRecord.lpm?.dana_dikelola || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            lpm: { ...(formRecord.lpm || { jumlah_pengurus: 0, jumlah_anggota: 0, jumlah_kegiatan_per_bulan: 0, dana_dikelola: 0 }), dana_dikelola: Number(e.target.value) }
                          })}
                          className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                    </div>
                  </div>

                  {/* PKK */}
                  <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 space-y-3">
                    <h4 className="text-xs font-black text-[#D4AF37] uppercase">Pemberdayaan Kesejahteraan Keluarga (PKK)</h4>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Pengurus</label>
                        <input
                          type="number"
                          value={formRecord.pkk?.jumlah_pengurus || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            pkk: { ...(formRecord.pkk || { jumlah_pengurus: 0, jumlah_anggota: 0, jumlah_kegiatan_per_bulan: 0, jumlah_buku_administrasi: 0, dana_dikelola: 0 }), jumlah_pengurus: Number(e.target.value) }
                          })}
                          className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Anggota</label>
                        <input
                          type="number"
                          value={formRecord.pkk?.jumlah_anggota || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            pkk: { ...(formRecord.pkk || { jumlah_pengurus: 0, jumlah_anggota: 0, jumlah_kegiatan_per_bulan: 0, jumlah_buku_administrasi: 0, dana_dikelola: 0 }), jumlah_anggota: Number(e.target.value) }
                          })}
                          className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Kegiatan/Bln</label>
                        <input
                          type="number"
                          value={formRecord.pkk?.jumlah_kegiatan_per_bulan || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            pkk: { ...(formRecord.pkk || { jumlah_pengurus: 0, jumlah_anggota: 0, jumlah_kegiatan_per_bulan: 0, jumlah_buku_administrasi: 0, dana_dikelola: 0 }), jumlah_kegiatan_per_bulan: Number(e.target.value) }
                          })}
                          className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Buku Adm</label>
                        <input
                          type="number"
                          value={formRecord.pkk?.jumlah_buku_administrasi || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            pkk: { ...(formRecord.pkk || { jumlah_pengurus: 0, jumlah_anggota: 0, jumlah_kegiatan_per_bulan: 0, jumlah_buku_administrasi: 0, dana_dikelola: 0 }), jumlah_buku_administrasi: Number(e.target.value) }
                          })}
                          className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Dana Dikelola (Rp)</label>
                        <input
                          type="number"
                          value={formRecord.pkk?.dana_dikelola || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            pkk: { ...(formRecord.pkk || { jumlah_pengurus: 0, jumlah_anggota: 0, jumlah_kegiatan_per_bulan: 0, jumlah_buku_administrasi: 0, dana_dikelola: 0 }), dana_dikelola: Number(e.target.value) }
                          })}
                          className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                    </div>
                  </div>

                  {/* RT & RW */}
                  <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 space-y-3">
                    <h4 className="text-xs font-black text-[#D4AF37] uppercase">Rukun Tetangga (RT) &amp; Rukun Warga (RW)</h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Jumlah RW</label>
                        <input
                          type="number"
                          value={formRecord.rt_rw?.jumlah_rw || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            rt_rw: { ...(formRecord.rt_rw || { jumlah_rw: 0, jumlah_rt: 0, penghasilan_ketua_rw_bulan: 0, penghasilan_ketua_rt_bulan: 0 }), jumlah_rw: Number(e.target.value) }
                          })}
                          className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Jumlah RT</label>
                        <input
                          type="number"
                          value={formRecord.rt_rw?.jumlah_rt || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            rt_rw: { ...(formRecord.rt_rw || { jumlah_rw: 0, jumlah_rt: 0, penghasilan_ketua_rw_bulan: 0, penghasilan_ketua_rt_bulan: 0 }), jumlah_rt: Number(e.target.value) }
                          })}
                          className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Honor Ketua RW (Rp/Bln)</label>
                        <input
                          type="number"
                          value={formRecord.rt_rw?.penghasilan_ketua_rw_bulan || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            rt_rw: { ...(formRecord.rt_rw || { jumlah_rw: 0, jumlah_rt: 0, penghasilan_ketua_rw_bulan: 0, penghasilan_ketua_rt_bulan: 0 }), penghasilan_ketua_rw_bulan: Number(e.target.value) }
                          })}
                          className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Honor Ketua RT (Rp/Bln)</label>
                        <input
                          type="number"
                          value={formRecord.rt_rw?.penghasilan_ketua_rt_bulan || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            rt_rw: { ...(formRecord.rt_rw || { jumlah_rw: 0, jumlah_rt: 0, penghasilan_ketua_rw_bulan: 0, penghasilan_ketua_rt_bulan: 0 }), penghasilan_ketua_rt_bulan: Number(e.target.value) }
                          })}
                          className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Karang Taruna */}
                  <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 space-y-3">
                    <h4 className="text-xs font-black text-[#D4AF37] uppercase">Karang Taruna</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Kategori / Status Karang Taruna</label>
                        <input
                          type="text"
                          placeholder="Contoh: Tingkat Mandiri / Aktif"
                          value={formRecord.karang_taruna?.jenis_karang_taruna || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            karang_taruna: { ...(formRecord.karang_taruna || { jenis_karang_taruna: '', jumlah_karang_taruna: 1, jumlah_anggota: 0 }), jenis_karang_taruna: e.target.value }
                          })}
                          className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Jumlah Unit Karang Taruna</label>
                        <input
                          type="number"
                          placeholder="Jumlah Unit"
                          value={formRecord.karang_taruna?.jumlah_karang_taruna || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            karang_taruna: { ...(formRecord.karang_taruna || { jenis_karang_taruna: '', jumlah_karang_taruna: 1, jumlah_anggota: 0 }), jumlah_karang_taruna: Number(e.target.value) }
                          })}
                          className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-amber-300 block mb-1">Jumlah Anggota Karang Taruna</label>
                        <input
                          type="number"
                          placeholder="Jumlah Anggota"
                          value={formRecord.karang_taruna?.jumlah_anggota || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            karang_taruna: { ...(formRecord.karang_taruna || { jenis_karang_taruna: '', jumlah_karang_taruna: 1, jumlah_anggota: 0 }), jumlah_anggota: Number(e.target.value) }
                          })}
                          className="w-full bg-[#0A2540] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white font-bold"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Lembaga Lainnya Dynamic List */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-black text-amber-400 uppercase">Lembaga Kemasyarakatan Lainnya</h4>
                      <button
                        onClick={addLembagaLain}
                        className="px-3 py-1 bg-amber-600/30 hover:bg-amber-600 border border-amber-500/50 text-amber-300 hover:text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Tambah Lembaga</span>
                      </button>
                    </div>

                    {(formRecord.lembaga_lainnya || []).map((row, idx) => (
                      <div key={idx} className="flex items-center gap-3 bg-[#071526] p-3 rounded-xl border border-white/10">
                        <div className="flex-1">
                          <input
                            type="text"
                            placeholder="Nama Lembaga"
                            value={row.nama_lembaga || ''}
                            onChange={(e) => {
                              const updated = [...(formRecord.lembaga_lainnya || [])];
                              updated[idx].nama_lembaga = e.target.value;
                              setFormRecord({ ...formRecord, lembaga_lainnya: updated });
                            }}
                            className="w-full bg-[#0A2540] border border-white/20 rounded-lg px-3 py-1.5 text-xs text-white"
                          />
                        </div>
                        <div className="w-48">
                          <input
                            type="number"
                            placeholder="Jumlah Pengurus"
                            value={row.jumlah_pengurus || ''}
                            onChange={(e) => {
                              const updated = [...(formRecord.lembaga_lainnya || [])];
                              updated[idx].jumlah_pengurus = Number(e.target.value);
                              setFormRecord({ ...formRecord, lembaga_lainnya: updated });
                            }}
                            className="w-full bg-[#0A2540] border border-white/20 rounded-lg px-3 py-1.5 text-xs text-white"
                          />
                        </div>
                        <button
                          onClick={() => removeLembagaLain(idx)}
                          className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-500/20 rounded-lg cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 8. TRANTIBUM (KETENTRAMAN & KETERTIBAN) */}
                <div className="bg-[#0A2540] p-6 rounded-3xl border border-[#D4AF37]/30 shadow-xl space-y-6">
                  <div className="flex items-center gap-3 border-b border-white/10 pb-3">
                    <ShieldAlert className="w-5 h-5 text-[#D4AF37]" />
                    <h3 className="text-base font-extrabold text-white">
                      KETENTRAMAN, KETERTIBAN &amp; PENANGGULANGAN BENCANA {isCityScope ? 'TINGKAT KOTA BONTANG' : isKecamatanScope ? 'KECAMATAN' : 'KELURAHAN'}
                    </h3>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-400 block mb-1">Anggota Satlinmas</label>
                      <input
                        type="number"
                        value={formRecord.linmas_count || ''}
                        onChange={(e) => setFormRecord({ ...formRecord, linmas_count: Number(e.target.value) })}
                        className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-400 block mb-1">Pos Kamling / Ronda</label>
                      <input
                        type="number"
                        value={formRecord.pos_kamling_count || ''}
                        onChange={(e) => setFormRecord({ ...formRecord, pos_kamling_count: Number(e.target.value) })}
                        className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-400 block mb-1">Operasi Penertiban</label>
                      <input
                        type="number"
                        value={formRecord.operasi_penertiban_count || ''}
                        onChange={(e) => setFormRecord({ ...formRecord, operasi_penertiban_count: Number(e.target.value) })}
                        className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                      />
                    </div>
                  </div>

                  {/* Kejadian Kriminalitas */}
                  <div>
                    <h4 className="text-xs font-extrabold text-[#D4AF37] uppercase tracking-wider mb-2">Statistik Kejadian Kriminalitas (Kasus)</h4>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Pencurian</label>
                        <input
                          type="number"
                          value={formRecord.kejadian_kriminal?.pencurian || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            kejadian_kriminal: { ...(formRecord.kejadian_kriminal || { pencurian: 0, pemerkosaan: 0, kenakalan_remaja: 0, pembunuhan: 0, perampokan: 0, penipuan: 0 }), pencurian: Number(e.target.value) }
                          })}
                          className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Pemerkosaan</label>
                        <input
                          type="number"
                          value={formRecord.kejadian_kriminal?.pemerkosaan || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            kejadian_kriminal: { ...(formRecord.kejadian_kriminal || { pencurian: 0, pemerkosaan: 0, kenakalan_remaja: 0, pembunuhan: 0, perampokan: 0, penipuan: 0 }), pemerkosaan: Number(e.target.value) }
                          })}
                          className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Kenakalan Remaja</label>
                        <input
                          type="number"
                          value={formRecord.kejadian_kriminal?.kenakalan_remaja || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            kejadian_kriminal: { ...(formRecord.kejadian_kriminal || { pencurian: 0, pemerkosaan: 0, kenakalan_remaja: 0, pembunuhan: 0, perampokan: 0, penipuan: 0 }), kenakalan_remaja: Number(e.target.value) }
                          })}
                          className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Pembunuhan</label>
                        <input
                          type="number"
                          value={formRecord.kejadian_kriminal?.pembunuhan || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            kejadian_kriminal: { ...(formRecord.kejadian_kriminal || { pencurian: 0, pemerkosaan: 0, kenakalan_remaja: 0, pembunuhan: 0, perampokan: 0, penipuan: 0 }), pembunuhan: Number(e.target.value) }
                          })}
                          className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Perampokan</label>
                        <input
                          type="number"
                          value={formRecord.kejadian_kriminal?.perampokan || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            kejadian_kriminal: { ...(formRecord.kejadian_kriminal || { pencurian: 0, pemerkosaan: 0, kenakalan_remaja: 0, pembunuhan: 0, perampokan: 0, penipuan: 0 }), perampokan: Number(e.target.value) }
                          })}
                          className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Penipuan</label>
                        <input
                          type="number"
                          value={formRecord.kejadian_kriminal?.penipuan || ''}
                          onChange={(e) => setFormRecord({
                            ...formRecord,
                            kejadian_kriminal: { ...(formRecord.kejadian_kriminal || { pencurian: 0, pemerkosaan: 0, kenakalan_remaja: 0, pembunuhan: 0, perampokan: 0, penipuan: 0 }), penipuan: Number(e.target.value) }
                          })}
                          className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Bencana & Hutan Lindung */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-400 block mb-1">Kejadian Bencana</label>
                      <input
                        type="number"
                        value={formRecord.kejadian_bencana_count || ''}
                        onChange={(e) => setFormRecord({ ...formRecord, kejadian_bencana_count: Number(e.target.value) })}
                        className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-400 block mb-1">Pos Bencana</label>
                      <input
                        type="number"
                        value={formRecord.pos_bencana_count || ''}
                        onChange={(e) => setFormRecord({ ...formRecord, pos_bencana_count: Number(e.target.value) })}
                        className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-400 block mb-1">Pembalakan Liar</label>
                      <input
                        type="number"
                        value={formRecord.pembalakan_liar_count || ''}
                        onChange={(e) => setFormRecord({ ...formRecord, pembalakan_liar_count: Number(e.target.value) })}
                        className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-400 block mb-1">Pos Hutan Lindung</label>
                      <input
                        type="number"
                        value={formRecord.pos_hutan_lindung_count || ''}
                        onChange={(e) => setFormRecord({ ...formRecord, pos_hutan_lindung_count: Number(e.target.value) })}
                        className="w-full bg-[#071526] border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Bottom Save Action Bar in Edit Mode */}
            <div className="bg-[#0A2540] p-4 sm:p-5 rounded-2xl border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
              <span className="text-xs text-slate-400 font-medium">
                Pastikan seluruh data yang dimasukkan telah diverifikasi dan divalidasi oleh pejabat kelurahan yang berwenang.
              </span>
              <div className="flex items-center gap-3 flex-wrap w-full sm:w-auto justify-end">
                <button
                  onClick={() => setIsEditMode(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl border border-white/10 cursor-pointer transition-all"
                >
                  Batal
                </button>
                <button
                  disabled={isSaving}
                  onClick={(e) => handleSaveData(currentStatus === 'perlu_revisi' ? 'perlu_revisi' : 'draf', e)}
                  className="px-5 py-2 bg-slate-700 hover:bg-slate-600 text-white font-extrabold text-xs rounded-xl shadow-md flex items-center gap-1.5 cursor-pointer transition-all disabled:opacity-50"
                  title="Simpan sementara tanpa mengirim ke antrean verifikasi"
                >
                  <Save className="w-4 h-4 text-slate-300" />
                  <span>Simpan Draf</span>
                </button>
                {!isAggregatedScope ? (
                  currentStatus === 'perlu_revisi' ? (
                    <button
                      disabled={isSaving}
                      onClick={(e) => handleSaveData('menunggu_verifikasi', e)}
                      className="px-6 py-2 bg-gradient-to-r from-rose-600 via-amber-600 to-rose-600 hover:from-rose-500 hover:to-amber-500 text-white font-black text-xs rounded-xl shadow-lg flex items-center gap-2 cursor-pointer transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
                    >
                      {isSaving ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Mengirim Perbaikan...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Kirim Ulang Hasil Perbaikan</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <button
                      disabled={isSaving}
                      onClick={(e) => handleSaveData('menunggu_verifikasi', e)}
                      className="px-6 py-2 bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] hover:from-amber-300 hover:to-amber-400 text-[#0A2540] font-black text-xs rounded-xl shadow-lg flex items-center gap-2 cursor-pointer transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
                    >
                      {isSaving ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin text-[#0A2540]" />
                          <span>Mengirim Verifikasi...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-[#0A2540]" />
                          <span>Kirim untuk Verifikasi</span>
                        </>
                      )}
                    </button>
                  )
                ) : (
                  <button
                    disabled={isSaving}
                    onClick={(e) => handleSaveData('draf', e)}
                    className="px-6 py-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-extrabold text-xs rounded-xl shadow-lg flex items-center gap-2 cursor-pointer transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    <span>Simpan Perubahan ke Supabase</span>
                  </button>
                )}
              </div>
            </div>

          </div>
        ) : (
          /* ==================================================================== */
          /* 👁️ VIEW MODE: COMPLETE DISPLAY ACROSS 8 CATEGORIES & 4 TABS            */
          /* ==================================================================== */
          <div className="space-y-6">

            {/* QUICK STATS 4 CARDS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Card 1: Total Penduduk */}
              <div className="bg-[#0A2540] p-5 rounded-3xl border border-[#D4AF37]/30 shadow-xl relative overflow-hidden group hover:border-[#D4AF37] transition-all">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Total Penduduk</p>
                    <h3 className="text-2xl font-black text-white mt-1">
                      {totalPenduduk ? totalPenduduk.toLocaleString('id-ID') : '0'}
                      <span className="text-xs font-normal text-slate-400 ml-1">Jiwa</span>
                    </h3>
                  </div>
                  <div className="w-10 h-10 rounded-2xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400">
                    <Users className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400 border-t border-white/5 pt-2">
                  <span>L: {(data.jumlah_penduduk?.laki_laki || 0).toLocaleString('id-ID')} | P: {(data.jumlah_penduduk?.perempuan || 0).toLocaleString('id-ID')}</span>
                  <span className="text-amber-300 font-bold">{(data.jumlah_penduduk?.jumlah_kk || 0).toLocaleString('id-ID')} KK</span>
                </div>
              </div>

              {/* Card 2: Luas Wilayah */}
              <div className="bg-[#0A2540] p-5 rounded-3xl border border-[#D4AF37]/30 shadow-xl relative overflow-hidden group hover:border-[#D4AF37] transition-all">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Luas Wilayah</p>
                    <h3 className="text-2xl font-black text-white mt-1">
                      {data.luas_wilayah || 0}
                      <span className="text-xs font-normal text-slate-400 ml-1">Ha</span>
                    </h3>
                  </div>
                  <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-[#D4AF37]">
                    <MapPin className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400 border-t border-white/5 pt-2">
                  <span>Kepadatan:</span>
                  <span className="text-amber-300 font-bold">{kepadatan} Jiwa/Ha</span>
                </div>
              </div>

              {/* Card 3: Kelembagaan RT & RW */}
              <div className="bg-[#0A2540] p-5 rounded-3xl border border-[#D4AF37]/30 shadow-xl relative overflow-hidden group hover:border-[#D4AF37] transition-all">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Rukun Tetangga (RT)</p>
                    <h3 className="text-2xl font-black text-white mt-1">
                      {data.rt_rw?.jumlah_rt || 0}
                      <span className="text-xs font-normal text-slate-400 ml-1">RT</span>
                    </h3>
                  </div>
                  <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <Landmark className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400 border-t border-white/5 pt-2">
                  <span>Jumlah RW:</span>
                  <span className="text-emerald-400 font-bold">{data.rt_rw?.jumlah_rw || 0} RW</span>
                </div>
              </div>

              {/* Card 4: Trantibum & Linmas */}
              <div className="bg-[#0A2540] p-5 rounded-3xl border border-[#D4AF37]/30 shadow-xl relative overflow-hidden group hover:border-[#D4AF37] transition-all">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Satlinmas &amp; Pos Ronda</p>
                    <h3 className="text-2xl font-black text-white mt-1">
                      {data.linmas_count || 0}
                      <span className="text-xs font-normal text-slate-400 ml-1">Personil</span>
                    </h3>
                  </div>
                  <div className="w-10 h-10 rounded-2xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400 border-t border-white/5 pt-2">
                  <span>Pos Kamling:</span>
                  <span className="text-purple-300 font-bold">{data.pos_kamling_count || 0} Unit</span>
                </div>
              </div>
            </div>

            {/* CATEGORY TABS (VIEW MODE) */}
            {isAggregatedScope ? (
              /* AGGREGATED SCOPE: 3 FOCUSED TABS (Identitas & Demografi, Pimpinan Wilayah, Agregasi Kelembagaan) */
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-[#0A2540]/60 p-1.5 rounded-2xl border border-white/10">
                <button
                  onClick={() => setActiveMainTab('tab1')}
                  className={`py-3 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    activeMainTab === 'tab1'
                      ? 'bg-[#D4AF37] text-[#0A2540] shadow-lg font-extrabold'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Building2 className="w-4 h-4" />
                  <span>Identitas &amp; Demografi Wilayah</span>
                </button>

                <button
                  onClick={() => setActiveMainTab('tab2')}
                  className={`py-3 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    activeMainTab === 'tab2'
                      ? 'bg-[#D4AF37] text-[#0A2540] shadow-lg font-extrabold'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>Pimpinan &amp; Direktori Wilayah</span>
                </button>

                <button
                  onClick={() => setActiveMainTab('tab3')}
                  className={`py-3 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    activeMainTab === 'tab3'
                      ? 'bg-[#D4AF37] text-[#0A2540] shadow-lg font-extrabold'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <ShieldAlert className="w-4 h-4" />
                  <span>Agregasi Kelembagaan &amp; Trantibum</span>
                </button>
              </div>
            ) : (
              /* KELURAHAN SCOPE: 4 COMPLETE TABS */
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 bg-[#0A2540]/60 p-1.5 rounded-2xl border border-white/10">
                <button
                  onClick={() => setActiveMainTab('tab1')}
                  className={`py-3 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    activeMainTab === 'tab1'
                      ? 'bg-[#D4AF37] text-[#0A2540] shadow-lg font-extrabold'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Building2 className="w-4 h-4" />
                  <span>Identitas &amp; Umum</span>
                </button>

                <button
                  onClick={() => setActiveMainTab('tab2')}
                  className={`py-3 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    activeMainTab === 'tab2'
                      ? 'bg-[#D4AF37] text-[#0A2540] shadow-lg font-extrabold'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>Personil &amp; Kewenangan</span>
                </button>

                <button
                  onClick={() => setActiveMainTab('tab3')}
                  className={`py-3 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    activeMainTab === 'tab3'
                      ? 'bg-[#D4AF37] text-[#0A2540] shadow-lg font-extrabold'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <DollarSign className="w-4 h-4" />
                  <span>Program &amp; Keuangan</span>
                </button>

                <button
                  onClick={() => setActiveMainTab('tab4')}
                  className={`py-3 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    activeMainTab === 'tab4'
                      ? 'bg-[#D4AF37] text-[#0A2540] shadow-lg font-extrabold'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <ShieldAlert className="w-4 h-4" />
                  <span>Kelembagaan &amp; Trantib</span>
                </button>
              </div>
            )}

            {/* VIEW TAB 1: IDENTITAS WILAYAH & DATA UMUM */}
            {activeMainTab === 'tab1' && (
              <div className="space-y-6">
                {/* IDENTITAS */}
                <div className="bg-[#0A2540] p-6 rounded-3xl border border-[#D4AF37]/30 shadow-xl space-y-4">
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <div className="flex items-center gap-3">
                      <Building2 className="w-5 h-5 text-[#D4AF37]" />
                      <h3 className="text-base font-extrabold text-white">
                        IDENTITAS {isCityScope ? 'KOTA BONTANG' : isKecamatanScope ? data.nama_kelurahan.toUpperCase() : `KELURAHAN ${data.nama_kelurahan.toUpperCase()}`}
                      </h3>
                    </div>
                    <span className="px-3 py-0.5 bg-[#D4AF37]/20 border border-[#D4AF37]/40 text-[#D4AF37] text-xs font-bold rounded-full">
                      Kode Pos: {data.kode_pos || '75321'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-[#071526] p-4 rounded-2xl border border-white/10">
                      <span className="text-[11px] text-slate-400 block font-medium">
                        Nama {isCityScope ? 'Kota' : isKecamatanScope ? 'Kecamatan' : 'Kelurahan'}
                      </span>
                      <p className="text-sm font-bold text-white mt-0.5">
                        {isCityScope ? 'Kota Bontang' : data.nama_kelurahan}
                      </p>
                    </div>

                    <div className="bg-[#071526] p-4 rounded-2xl border border-white/10">
                      <span className="text-[11px] text-slate-400 block font-medium">Tahun Pembentukan</span>
                      <p className="text-sm font-bold text-white mt-0.5">{data.tahun_pembentukan || '-'}</p>
                    </div>

                    <div className="bg-[#071526] p-4 rounded-2xl border border-white/10">
                      <span className="text-[11px] text-slate-400 block font-medium">Dasar Hukum Pembentukan</span>
                      <p className="text-sm font-bold text-white mt-0.5">{data.dasar_hukum || '-'}</p>
                    </div>

                    <div className="bg-[#071526] p-4 rounded-2xl border border-white/10">
                      <span className="text-[11px] text-slate-400 block font-medium">Nomor Kode Wilayah</span>
                      <p className="text-sm font-bold text-[#D4AF37] font-mono mt-0.5">{data.kode_wilayah || '-'}</p>
                    </div>

                    <div className="bg-[#071526] p-4 rounded-2xl border border-white/10">
                      <span className="text-[11px] text-slate-400 block font-medium">
                        {isCityScope ? 'Cakupan Wilayah' : 'Kecamatan'}
                      </span>
                      <p className="text-sm font-bold text-white mt-0.5">
                        {isCityScope ? '3 Kecamatan (15 Kelurahan)' : data.kecamatan}
                      </p>
                    </div>

                    <div className="bg-[#071526] p-4 rounded-2xl border border-white/10">
                      <span className="text-[11px] text-slate-400 block font-medium">Kota</span>
                      <p className="text-sm font-bold text-amber-300 mt-0.5">{data.kota || 'Kota Bontang'}</p>
                    </div>

                    <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 md:col-span-2">
                      <span className="text-[11px] text-slate-400 block font-medium">Provinsi</span>
                      <p className="text-sm font-bold text-amber-300 mt-0.5">{data.provinsi || 'Provinsi Kalimantan Timur'}</p>
                    </div>
                  </div>
                </div>

                {/* 2. DATA UMUM & KEPENDUDUKAN */}
                <div className="bg-[#0A2540] p-6 rounded-3xl border border-[#D4AF37]/30 shadow-xl space-y-6">
                  <div className="flex items-center gap-3 border-b border-white/10 pb-3">
                    <MapPin className="w-5 h-5 text-[#D4AF37]" />
                    <h3 className="text-base font-extrabold text-white">DATA UMUM, GEOGRAFIS &amp; KEPENDUDUKAN</h3>
                  </div>

                  {/* Tipologi & Batas Wilayah */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-4">
                      <h4 className="text-xs font-black text-[#D4AF37] uppercase tracking-wider">Karakteristik Wilayah</h4>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <span className="text-[11px] text-slate-400 block">Tipologi Kelurahan</span>
                          <p className="text-xs font-bold text-white mt-0.5">{data.tipologi_kelurahan || 'Perkotaan & Industri'}</p>
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-400 block">Luas Wilayah</span>
                          <p className="text-xs font-bold text-white mt-0.5">{data.luas_wilayah || 0} Ha</p>
                        </div>
                      </div>

                      <div className="border-t border-white/10 pt-3">
                        <span className="text-[11px] text-slate-400 block mb-2 font-bold">Batas-Batas Wilayah:</span>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div className="bg-[#0A2540] p-2.5 rounded-xl border border-white/5">
                            <span className="text-[#D4AF37] font-bold">Utara:</span> {data.batas_wilayah?.utara || '-'}
                          </div>
                          <div className="bg-[#0A2540] p-2.5 rounded-xl border border-white/5">
                            <span className="text-[#D4AF37] font-bold">Selatan:</span> {data.batas_wilayah?.selatan || '-'}
                          </div>
                          <div className="bg-[#0A2540] p-2.5 rounded-xl border border-white/5">
                            <span className="text-[#D4AF37] font-bold">Barat:</span> {data.batas_wilayah?.barat || '-'}
                          </div>
                          <div className="bg-[#0A2540] p-2.5 rounded-xl border border-white/5">
                            <span className="text-[#D4AF37] font-bold">Timur:</span> {data.batas_wilayah?.timur || '-'}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Orbitrasi & Jarak */}
                    <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-4">
                      <h4 className="text-xs font-black text-[#D4AF37] uppercase tracking-wider">Orbitrasi (Jarak ke Pusat Pemerintahan)</h4>
                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className="bg-[#0A2540] p-3 rounded-xl border border-white/5">
                          <span className="text-slate-400 block">Ke Pusat Kecamatan:</span>
                          <span className="text-base font-extrabold text-white">{data.orbitrasi?.jarak_ke_kecamatan || 0} km</span>
                        </div>
                        <div className="bg-[#0A2540] p-3 rounded-xl border border-white/5">
                          <span className="text-slate-400 block">Ke Pusat Kota Bontang:</span>
                          <span className="text-base font-extrabold text-[#D4AF37]">{data.orbitrasi?.jarak_ke_kota || 0} km</span>
                        </div>
                        <div className="bg-[#0A2540] p-3 rounded-xl border border-white/5">
                          <span className="text-slate-400 block">Ke Kab/Kota Terdekat:</span>
                          <span className="text-base font-extrabold text-white">{data.orbitrasi?.jarak_ke_kabupaten || 0} km</span>
                        </div>
                        <div className="bg-[#0A2540] p-3 rounded-xl border border-white/5">
                          <span className="text-slate-400 block">Ke Ibu Kota Provinsi (Samarinda):</span>
                          <span className="text-base font-extrabold text-white">{data.orbitrasi?.jarak_ke_provinsi || 0} km</span>
                        </div>
                      </div>

                      <div className="border-t border-white/10 pt-3 flex items-center justify-between text-xs">
                        <span className="text-slate-400">Upah Minimum Regional (UMR Kota):</span>
                        <span className="text-emerald-400 font-extrabold">
                          Rp {(data.umr_kota || 3549000).toLocaleString('id-ID')}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Kependudukan, Rasio Gender & Struktur Usia Chart */}
                  <div className="bg-[#071526] p-6 rounded-3xl border border-[#D4AF37]/30 shadow-xl space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
                      <div>
                        <h4 className="text-xs sm:text-sm font-black text-[#D4AF37] uppercase tracking-wider flex items-center gap-2">
                          <PieChart className="w-4 h-4 text-[#D4AF37]" />
                          <span>Demografi Penduduk, Jumlah KK &amp; Struktur Usia</span>
                        </h4>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Komposisi rasio gender, kepala keluarga, dan distribusi kelompok usia penduduk
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-3.5 py-1.5 bg-gradient-to-r from-amber-500/20 to-yellow-500/10 text-amber-300 font-black rounded-xl border border-amber-500/30 text-xs shadow-inner">
                          Total: {totalPenduduk.toLocaleString('id-ID')} Jiwa
                        </span>
                      </div>
                    </div>

                    {(() => {
                      const laki = data.jumlah_penduduk?.laki_laki || 0;
                      const perempuan = data.jumlah_penduduk?.perempuan || 0;
                      const totalP = laki + perempuan || totalPenduduk || 1;
                      const lakiPct = totalP > 0 ? ((laki / totalP) * 100).toFixed(1) : '50.0';
                      const perempuanPct = totalP > 0 ? ((perempuan / totalP) * 100).toFixed(1) : '50.0';
                      const kk = data.jumlah_penduduk?.jumlah_kk || 0;
                      const avgPerKK = kk > 0 ? (totalP / kk).toFixed(1) : '0';

                      const u0_15 = data.jumlah_penduduk?.usia_0_15 || 0;
                      const u15_65 = data.jumlah_penduduk?.usia_15_65 || 0;
                      const u66 = data.jumlah_penduduk?.usia_diatas_66 || 0;
                      const totalUsia = u0_15 + u15_65 + u66 || totalP || 1;

                      const u0_15Pct = ((u0_15 / totalUsia) * 100).toFixed(1);
                      const u15_65Pct = ((u15_65 / totalUsia) * 100).toFixed(1);
                      const u66Pct = ((u66 / totalUsia) * 100).toFixed(1);

                      return (
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                          {/* Left: Donut Chart Rasio Gender & KK Metrics (5 cols) */}
                          <div className="lg:col-span-5 bg-[#0A2540]/60 p-5 rounded-2xl border border-white/10 flex flex-col justify-between space-y-4">
                            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                              <span className="text-xs font-black text-white uppercase flex items-center gap-1.5">
                                <Users className="w-3.5 h-3.5 text-blue-400" />
                                <span>Rasio Gender &amp; KK</span>
                              </span>
                              <span className="text-[10px] font-bold text-slate-400">
                                Sex Ratio: {perempuan > 0 ? ((laki / perempuan) * 100).toFixed(1) : '100'}
                              </span>
                            </div>

                            <div className="flex flex-col sm:flex-row items-center justify-center gap-6 py-2">
                              {/* Donut Chart Canvas (Pure CSS conic-gradient) */}
                              <div className="relative w-36 h-36 rounded-full flex items-center justify-center shrink-0 shadow-2xl border-2 border-white/10"
                                style={{
                                  background: `conic-gradient(#3B82F6 0% ${lakiPct}%, #EC4899 ${lakiPct}% 100%)`
                                }}
                              >
                                <div className="w-24 h-24 rounded-full bg-[#071526] border border-white/10 flex flex-col items-center justify-center text-center shadow-inner">
                                  <span className="text-[9px] uppercase font-bold text-slate-400">Total KK</span>
                                  <span className="text-sm font-black text-amber-300">{kk.toLocaleString('id-ID')}</span>
                                  <span className="text-[8px] text-slate-400">{avgPerKK} Jiwa/KK</span>
                                </div>
                              </div>

                              {/* Gender Details Legend */}
                              <div className="flex-1 w-full space-y-2.5">
                                <div className="bg-[#071526] p-3 rounded-xl border border-blue-500/20 flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <div className="w-3 h-3 rounded-full bg-blue-500 shadow-md shadow-blue-500/50" />
                                    <span className="text-xs font-bold text-slate-200">Laki-Laki</span>
                                  </div>
                                  <div className="text-right">
                                    <span className="text-xs font-black text-blue-400 block">{laki.toLocaleString('id-ID')}</span>
                                    <span className="text-[10px] text-slate-400">{lakiPct}%</span>
                                  </div>
                                </div>

                                <div className="bg-[#071526] p-3 rounded-xl border border-pink-500/20 flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <div className="w-3 h-3 rounded-full bg-pink-500 shadow-md shadow-pink-500/50" />
                                    <span className="text-xs font-bold text-slate-200">Perempuan</span>
                                  </div>
                                  <div className="text-right">
                                    <span className="text-xs font-black text-pink-400 block">{perempuan.toLocaleString('id-ID')}</span>
                                    <span className="text-[10px] text-slate-400">{perempuanPct}%</span>
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2 text-center text-xs pt-1 border-t border-white/5">
                              <div className="bg-[#071526] p-2 rounded-xl">
                                <span className="text-[10px] text-slate-400 block">Total Jiwa</span>
                                <span className="font-extrabold text-white">{totalP.toLocaleString('id-ID')}</span>
                              </div>
                              <div className="bg-[#071526] p-2 rounded-xl">
                                <span className="text-[10px] text-slate-400 block">Rata-rata/KK</span>
                                <span className="font-extrabold text-emerald-400">{avgPerKK} Org</span>
                              </div>
                            </div>
                          </div>

                          {/* Right: Struktur Kelompok Usia Chart (7 cols) */}
                          <div className="lg:col-span-7 bg-[#0A2540]/60 p-5 rounded-2xl border border-white/10 flex flex-col justify-between space-y-4">
                            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                              <span className="text-xs font-black text-white uppercase flex items-center gap-1.5">
                                <Activity className="w-3.5 h-3.5 text-emerald-400" />
                                <span>Distribusi Struktur Kelompok Usia</span>
                              </span>
                              <span className="px-2.5 py-0.5 bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-[10px] font-extrabold rounded-md">
                                Usia Produktif: {u15_65Pct}%
                              </span>
                            </div>

                            {/* Consolidated Stacked Progress Bar */}
                            <div className="space-y-1.5">
                              <div className="h-4 w-full rounded-xl bg-[#071526] border border-white/10 overflow-hidden flex shadow-inner">
                                <div
                                  style={{ width: `${u0_15Pct}%` }}
                                  className="bg-cyan-500 h-full transition-all duration-500 relative group"
                                  title={`0-15 Thn: ${u0_15Pct}%`}
                                />
                                <div
                                  style={{ width: `${u15_65Pct}%` }}
                                  className="bg-emerald-500 h-full transition-all duration-500 relative group"
                                  title={`15-65 Thn: ${u15_65Pct}%`}
                                />
                                <div
                                  style={{ width: `${u66Pct}%` }}
                                  className="bg-purple-500 h-full transition-all duration-500 relative group"
                                  title={`>66 Thn: ${u66Pct}%`}
                                />
                              </div>
                              <div className="flex justify-between text-[10px] text-slate-400 px-1">
                                <span className="flex items-center gap-1">
                                  <span className="w-2 h-2 rounded-full bg-cyan-500 inline-block" /> 0-15 Thn ({u0_15Pct}%)
                                </span>
                                <span className="flex items-center gap-1">
                                  <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" /> 15-65 Thn ({u15_65Pct}%)
                                </span>
                                <span className="flex items-center gap-1">
                                  <span className="w-2 h-2 rounded-full bg-purple-500 inline-block" /> &gt;66 Thn ({u66Pct}%)
                                </span>
                              </div>
                            </div>

                            {/* 3 Detailed Age Group Cards */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                              {/* 0-15 Thn */}
                              <div className="bg-[#071526] p-3.5 rounded-xl border border-cyan-500/30 space-y-2">
                                <div className="flex justify-between items-start">
                                  <span className="text-[11px] font-bold text-slate-300">Anak &amp; Remaja</span>
                                  <span className="px-1.5 py-0.5 bg-cyan-500/20 text-cyan-300 text-[9px] font-black rounded">
                                    0 - 15 Th
                                  </span>
                                </div>
                                <p className="text-lg font-black text-cyan-400">{u0_15.toLocaleString('id-ID')}</p>
                                <div className="w-full bg-[#0A2540] h-1.5 rounded-full overflow-hidden">
                                  <div className="bg-cyan-400 h-full rounded-full" style={{ width: `${u0_15Pct}%` }} />
                                </div>
                                <span className="text-[10px] text-slate-400 block text-right font-medium">{u0_15Pct}% total</span>
                              </div>

                              {/* 15-65 Thn */}
                              <div className="bg-[#071526] p-3.5 rounded-xl border border-emerald-500/30 space-y-2">
                                <div className="flex justify-between items-start">
                                  <span className="text-[11px] font-bold text-slate-300">Usia Produktif</span>
                                  <span className="px-1.5 py-0.5 bg-emerald-500/20 text-emerald-300 text-[9px] font-black rounded">
                                    15 - 65 Th
                                  </span>
                                </div>
                                <p className="text-lg font-black text-emerald-400">{u15_65.toLocaleString('id-ID')}</p>
                                <div className="w-full bg-[#0A2540] h-1.5 rounded-full overflow-hidden">
                                  <div className="bg-emerald-400 h-full rounded-full" style={{ width: `${u15_65Pct}%` }} />
                                </div>
                                <span className="text-[10px] text-slate-400 block text-right font-medium">{u15_65Pct}% total</span>
                              </div>

                              {/* > 66 Thn */}
                              <div className="bg-[#071526] p-3.5 rounded-xl border border-purple-500/30 space-y-2">
                                <div className="flex justify-between items-start">
                                  <span className="text-[11px] font-bold text-slate-300">Lansia / Senior</span>
                                  <span className="px-1.5 py-0.5 bg-purple-500/20 text-purple-300 text-[9px] font-black rounded">
                                    &gt; 66 Th
                                  </span>
                                </div>
                                <p className="text-lg font-black text-purple-400">{u66.toLocaleString('id-ID')}</p>
                                <div className="w-full bg-[#0A2540] h-1.5 rounded-full overflow-hidden">
                                  <div className="bg-purple-400 h-full rounded-full" style={{ width: `${u66Pct}%` }} />
                                </div>
                                <span className="text-[10px] text-slate-400 block text-right font-medium">{u66Pct}% total</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {/* 📊 VERTICAL COLUMN CHART JUMLAH TOTAL PENDUDUK PER KELURAHAN (KOTA & KECAMATAN) */}
                  {isAggregatedScope && (
                    <div className="bg-[#071526] p-6 rounded-3xl border border-[#D4AF37]/30 shadow-xl space-y-6">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
                        <div>
                          <h4 className="text-xs sm:text-sm font-black text-[#D4AF37] uppercase tracking-wider flex items-center gap-2">
                            <span>📊 Rangking &amp; Distribusi Jumlah Penduduk per Kelurahan</span>
                          </h4>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Grafik batang vertikal perbandingan total jiwa diurutkan secara menurun ({isCityScope ? '15 Kelurahan se-Kota Bontang' : `Kelurahan binaan ${data.nama_kelurahan}`})
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="px-3.5 py-1.5 bg-gradient-to-r from-amber-500/20 to-yellow-500/10 text-amber-300 font-black rounded-xl border border-amber-500/30 text-xs shadow-inner">
                            Total Wilayah: {totalPenduduk.toLocaleString('id-ID')} Jiwa
                          </span>
                        </div>
                      </div>

                      {(() => {
                        const targetKels = isCityScope
                          ? ALL_15_KELURAHAN
                          : (KELURAHAN_BY_KECAMATAN[
                              selectedKelurahanName === 'KEC_BONTANG_SELATAN'
                                ? 'Bontang Selatan'
                                : selectedKelurahanName === 'KEC_BONTANG_UTARA'
                                ? 'Bontang Utara'
                                : 'Bontang Barat'
                            ] || []);

                        const kelDataList = targetKels.map((kName) => {
                          const rec = db[kName];
                          const laki = rec?.jumlah_penduduk?.laki_laki || 0;
                          const perempuan = rec?.jumlah_penduduk?.perempuan || 0;
                          const total = laki + perempuan;
                          const kk = rec?.jumlah_penduduk?.jumlah_kk || 0;
                          let kec = 'Bontang Selatan';
                          if (KELURAHAN_BY_KECAMATAN['Bontang Utara'].includes(kName)) kec = 'Bontang Utara';
                          else if (KELURAHAN_BY_KECAMATAN['Bontang Barat'].includes(kName)) kec = 'Bontang Barat';
                          return { nama: kName, kecamatan: kec, laki, perempuan, total, kk };
                        }).sort((a, b) => b.total - a.total);

                        const maxVal = Math.max(...kelDataList.map((d) => d.total), 1);
                        const gridLevels = [100, 75, 50, 25, 0];

                        return (
                          <div className="w-full overflow-x-auto pb-4 pt-2">
                            {/* Chart Canvas with Background Grid Lines */}
                            <div className="relative min-w-[900px] w-full h-80 flex flex-col justify-end pt-10 px-4 bg-[#0A2540]/40 rounded-2xl border border-white/5">
                              
                              {/* Background Horizontal Grid Lines */}
                              <div className="absolute inset-x-4 top-8 bottom-16 flex flex-col justify-between pointer-events-none">
                                {gridLevels.map((lvl) => (
                                  <div key={lvl} className="w-full flex items-center gap-2 border-b border-white/[0.07]">
                                    <span className="text-[9px] font-mono text-slate-500 w-12 text-right select-none">
                                      {Math.round((maxVal * lvl) / 100).toLocaleString('id-ID')}
                                    </span>
                                    <div className="flex-1" />
                                  </div>
                                ))}
                              </div>

                              {/* Vertical Columns Container */}
                              <div className="relative z-10 flex items-end justify-between gap-1.5 sm:gap-2 h-56 w-full pl-14 pr-2">
                                {kelDataList.map((item, idx) => {
                                  const heightPct = Math.max(Math.round((item.total / maxVal) * 100), 10);
                                  const shareOfCity = totalPenduduk > 0 ? ((item.total / totalPenduduk) * 100).toFixed(1) : '0';

                                  return (
                                    <div
                                      key={idx}
                                      className="flex flex-col items-center flex-1 min-w-0 h-full justify-end group cursor-pointer relative"
                                    >
                                      {/* Hover Tooltip Card */}
                                      <div className="absolute -top-16 opacity-0 group-hover:opacity-100 group-hover:-translate-y-2 pointer-events-none transition-all duration-300 z-30 bg-[#071526] border border-[#D4AF37] px-3 py-1.5 rounded-xl shadow-2xl text-center whitespace-nowrap">
                                        <p className="text-[11px] font-black text-amber-300">Kel. {item.nama}</p>
                                        <p className="text-[10px] text-slate-300">
                                          {item.total.toLocaleString('id-ID')} Jiwa ({shareOfCity}%) • {item.kk.toLocaleString('id-ID')} KK
                                        </p>
                                        <p className="text-[9px] text-slate-400">
                                          L: {item.laki.toLocaleString('id-ID')} | P: {item.perempuan.toLocaleString('id-ID')}
                                        </p>
                                      </div>

                                      {/* Total Population Value at Top of Bar */}
                                      <span className="text-[9px] sm:text-[10px] font-black text-[#D4AF37] mb-1.5 tracking-tight group-hover:scale-110 group-hover:text-yellow-300 transition-all text-center whitespace-nowrap">
                                        {item.total > 0 ? item.total.toLocaleString('id-ID') : '0'}
                                      </span>

                                      {/* Vertical Column Bar (Single Unified Luxury Gold Color) */}
                                      <div className="w-full max-w-[34px] sm:max-w-[44px] h-full flex items-end justify-center">
                                        <div
                                          className="w-full rounded-t-lg sm:rounded-t-xl bg-[#D4AF37] hover:bg-[#e6c45e] group-hover:brightness-110 relative transition-all duration-300 group-hover:-translate-y-1.5 shadow-lg shadow-[#D4AF37]/15 group-hover:shadow-[#D4AF37]/35 group-hover:shadow-2xl overflow-hidden"
                                          style={{ height: `${heightPct}%` }}
                                        >
                                          {/* Subtle Highlight Cap */}
                                          <div className="absolute top-0 inset-x-0 h-1 bg-yellow-100/60 rounded-t-xl" />
                                          <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                                        </div>
                                      </div>

                                      {/* Rank Badge & Kelurahan Name Below Bar */}
                                      <div className="w-full flex flex-col items-center mt-2 space-y-0.5">
                                        <span className={`w-4 h-4 rounded-full flex items-center justify-center font-black text-[9px] ${
                                          idx === 0
                                            ? 'bg-amber-400 text-[#0A2540] shadow-md shadow-amber-400/30'
                                            : idx === 1
                                            ? 'bg-slate-300 text-slate-900 shadow-md'
                                            : idx === 2
                                            ? 'bg-amber-700 text-white shadow-md'
                                            : 'bg-white/10 text-slate-400'
                                        }`}>
                                          {idx + 1}
                                        </span>
                                        <span
                                          className="text-[10px] sm:text-[11px] font-bold text-slate-300 group-hover:text-amber-300 transition-colors text-center truncate w-full block px-0.5"
                                          title={item.nama}
                                        >
                                          {item.nama}
                                        </span>
                                        {isCityScope && (
                                          <span className="text-[8px] text-slate-500 font-medium truncate w-full text-center block hidden sm:block">
                                            {item.kecamatan.replace('Bontang ', '')}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  )}

                  {/* Mata Pencaharian & Pendidikan (Interactive Visual Charts) */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Pekerjaan Chart */}
                    <div className="bg-[#071526] p-5 sm:p-6 rounded-3xl border border-white/10 space-y-4">
                      <div className="flex items-center justify-between border-b border-white/10 pb-3">
                        <div>
                          <h4 className="text-xs sm:text-sm font-black text-[#D4AF37] uppercase tracking-wider flex items-center gap-2">
                            <Briefcase className="w-4 h-4 text-[#D4AF37]" />
                            <span>Mata Pencaharian Utama Penduduk</span>
                          </h4>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Distribusi profesi dan mata pencaharian warga
                          </p>
                        </div>
                      </div>

                      {(() => {
                        const profesiList = [
                          { label: 'Pegawai Swasta', val: data.pekerjaan?.swasta || 0, icon: '🏢' },
                          { label: 'Wiraswasta / Pedagang', val: data.pekerjaan?.wiraswasta || 0, icon: '🏪' },
                          { label: 'PNS / ASN', val: data.pekerjaan?.pns || 0, icon: '🏛️' },
                          { label: 'Sektor Jasa', val: data.pekerjaan?.jasa || 0, icon: '🛠️' },
                          { label: 'Nelayan', val: data.pekerjaan?.nelayan || 0, icon: '🐟' },
                          { label: 'Pertukangan', val: data.pekerjaan?.pertukangan || 0, icon: '🔨' },
                          { label: 'Petani', val: data.pekerjaan?.tani || 0, icon: '🌾' },
                          { label: 'Buruh Tani', val: data.pekerjaan?.buruh_tani || 0, icon: '🚜' },
                          { label: 'TNI / POLRI', val: data.pekerjaan?.tni_polri || 0, icon: '🎖️' },
                          { label: 'Pensiunan', val: data.pekerjaan?.pensiunan || 0, icon: '👴' },
                          { label: 'Pemulung', val: data.pekerjaan?.pemulung || 0, icon: '♻️' },
                        ];
                        const totalKerja = profesiList.reduce((acc, curr) => acc + curr.val, 0) || 1;
                        const maxKerja = Math.max(...profesiList.map(p => p.val), 1);

                        return (
                          <div className="space-y-3 pt-1">
                            {profesiList.map((item, i) => {
                              const pct = totalKerja > 0 ? ((item.val / totalKerja) * 100).toFixed(1) : '0';
                              const barWidth = Math.max(Math.round((item.val / maxKerja) * 100), item.val > 0 ? 4 : 0);

                              return (
                                <div key={i} className="space-y-1 group">
                                  <div className="flex justify-between items-center text-xs">
                                    <span className="font-semibold text-slate-300 group-hover:text-white transition-colors flex items-center gap-1.5">
                                      <span>{item.icon}</span>
                                      <span>{item.label}</span>
                                    </span>
                                    <div className="flex items-center gap-2">
                                      <span className="font-mono text-[11px] text-slate-400">{pct}%</span>
                                      <span className="font-bold text-white min-w-[50px] text-right">
                                        {(item.val || 0).toLocaleString('id-ID')}
                                      </span>
                                    </div>
                                  </div>
                                  <div className="h-2 w-full bg-[#0A2540] rounded-full overflow-hidden">
                                    <div
                                      className="h-full bg-gradient-to-r from-amber-500 to-[#D4AF37] rounded-full transition-all duration-500 group-hover:from-amber-400 group-hover:to-yellow-300"
                                      style={{ width: `${barWidth}%` }}
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })()}
                    </div>

                    {/* Tingkat Pendidikan Chart */}
                    <div className="bg-[#071526] p-5 sm:p-6 rounded-3xl border border-white/10 space-y-4">
                      <div className="flex items-center justify-between border-b border-white/10 pb-3">
                        <div>
                          <h4 className="text-xs sm:text-sm font-black text-[#D4AF37] uppercase tracking-wider flex items-center gap-2">
                            <GraduationCap className="w-4 h-4 text-[#D4AF37]" />
                            <span>Tingkat Pendidikan Masyarakat</span>
                          </h4>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Jenjang pendidikan formal &amp; pendidikan khusus
                          </p>
                        </div>
                      </div>

                      {(() => {
                        const formalList = [
                          { label: 'SMA / SMK / Sederajat', val: data.tingkat_pendidikan?.umum?.sma || 0, badge: 'Menengah Atas' },
                          { label: 'Sarjana (S1)', val: data.tingkat_pendidikan?.umum?.sarjana || 0, badge: 'Pendidikan Tinggi' },
                          { label: 'SMP / Sederajat', val: data.tingkat_pendidikan?.umum?.smp || 0, badge: 'Menengah Pertama' },
                          { label: 'Sekolah Dasar (SD)', val: data.tingkat_pendidikan?.umum?.sd || 0, badge: 'Dasar' },
                          { label: 'Diploma (D1 - D3)', val: data.tingkat_pendidikan?.umum?.d1_d3 || 0, badge: 'Vokasi' },
                          { label: 'Pascasarjana (S2 / S3)', val: data.tingkat_pendidikan?.umum?.pascasarjana || 0, badge: 'Magister/Doktor' },
                          { label: 'Taman Kanak-Kanak (TK)', val: data.tingkat_pendidikan?.umum?.tk || 0, badge: 'Usia Dini' },
                        ];
                        const khususList = [
                          { label: 'Pondok Pesantren', val: data.tingkat_pendidikan?.khusus?.pesantren || 0 },
                          { label: 'Kursus / Balai Keterampilan', val: data.tingkat_pendidikan?.khusus?.kursus_keterampilan || 0 },
                          { label: 'Sekolah Keagamaan Khusus', val: data.tingkat_pendidikan?.khusus?.keagamaan || 0 },
                          { label: 'Sekolah Luar Biasa (SLB)', val: data.tingkat_pendidikan?.khusus?.slb || 0 },
                        ];
                        const totalFormal = formalList.reduce((acc, curr) => acc + curr.val, 0) || 1;
                        const maxFormal = Math.max(...formalList.map(f => f.val), 1);

                        return (
                          <div className="space-y-4 pt-1">
                            {/* Formal Education Bars */}
                            <div className="space-y-2.5">
                              <span className="text-[11px] font-black text-amber-300 uppercase tracking-wider block">
                                A. Pendidikan Formal
                              </span>
                              {formalList.map((item, i) => {
                                const pct = totalFormal > 0 ? ((item.val / totalFormal) * 100).toFixed(1) : '0';
                                const barWidth = Math.max(Math.round((item.val / maxFormal) * 100), item.val > 0 ? 4 : 0);

                                return (
                                  <div key={i} className="space-y-1 group">
                                    <div className="flex justify-between items-center text-xs">
                                      <div className="flex items-center gap-1.5 truncate">
                                        <span className="font-semibold text-slate-300 group-hover:text-white transition-colors truncate">
                                          {item.label}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-2 shrink-0">
                                        <span className="font-mono text-[11px] text-slate-400">{pct}%</span>
                                        <span className="font-bold text-white min-w-[50px] text-right">
                                          {(item.val || 0).toLocaleString('id-ID')}
                                        </span>
                                      </div>
                                    </div>
                                    <div className="h-2 w-full bg-[#0A2540] rounded-full overflow-hidden">
                                      <div
                                        className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full transition-all duration-500 group-hover:from-blue-400 group-hover:to-cyan-300"
                                        style={{ width: `${barWidth}%` }}
                                      />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            {/* Khusus Education Grid */}
                            <div className="pt-2 border-t border-white/10 space-y-2">
                              <span className="text-[11px] font-black text-purple-300 uppercase tracking-wider block">
                                B. Pendidikan Khusus &amp; Non-Formal
                              </span>
                              <div className="grid grid-cols-2 gap-2 text-xs">
                                {khususList.map((item, i) => (
                                  <div key={i} className="bg-[#0A2540] p-2.5 rounded-xl border border-white/5 flex items-center justify-between">
                                    <span className="text-slate-300 truncate text-[11px]">{item.label}</span>
                                    <span className="font-bold text-purple-300 ml-2">{(item.val || 0).toLocaleString('id-ID')}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Sarana & Prasarana Summary in Tab 1 */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-black text-[#D4AF37] uppercase tracking-wider">Sarana &amp; Prasarana Wilayah</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      {/* A. Kesehatan & Pemerintahan */}
                      <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 space-y-2">
                        <span className="text-xs font-bold text-white block border-b border-white/10 pb-1.5">A. Kesehatan &amp; Pemerintahan</span>
                        <div className="space-y-1 text-xs">
                          <div className="flex justify-between"><span className="text-slate-400">Kantor Kelurahan:</span> <span className="font-bold text-[#D4AF37]">{data.sarana_prasarana?.kesehatan_pemerintahan?.kantor_kelurahan || 'Permanen'}</span></div>
                          <div className="flex justify-between"><span className="text-slate-400">Puskesmas / Pustu:</span> <span className="font-bold text-white">{data.sarana_prasarana?.kesehatan_pemerintahan?.puskesmas ?? 0}</span></div>
                          <div className="flex justify-between"><span className="text-slate-400">Posyandu:</span> <span className="font-bold text-white">{data.sarana_prasarana?.kesehatan_pemerintahan?.posyandu ?? 0}</span></div>
                          <div className="flex justify-between"><span className="text-slate-400">Poliklinik:</span> <span className="font-bold text-white">{data.sarana_prasarana?.kesehatan_pemerintahan?.poliklinik ?? 0}</span></div>
                        </div>
                      </div>

                      {/* B. Gedung Sekolah */}
                      <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 space-y-2">
                        <span className="text-xs font-bold text-white block border-b border-white/10 pb-1.5">B. Gedung Sekolah</span>
                        <div className="space-y-1 text-xs">
                          <div className="flex justify-between"><span className="text-slate-400">PAUD &amp; TK:</span> <span className="font-bold text-white">{(data.sarana_prasarana?.gedung_sekolah?.paud ?? 0) + (data.sarana_prasarana?.gedung_sekolah?.tk ?? 0)}</span></div>
                          <div className="flex justify-between"><span className="text-slate-400">SD / MI:</span> <span className="font-bold text-white">{data.sarana_prasarana?.gedung_sekolah?.sd ?? 0}</span></div>
                          <div className="flex justify-between"><span className="text-slate-400">SMP / MTs:</span> <span className="font-bold text-white">{data.sarana_prasarana?.gedung_sekolah?.smp ?? 0}</span></div>
                          <div className="flex justify-between"><span className="text-slate-400">SMA / SMK:</span> <span className="font-bold text-white">{data.sarana_prasarana?.gedung_sekolah?.sma ?? 0}</span></div>
                          <div className="flex justify-between"><span className="text-slate-400">Perguruan Tinggi:</span> <span className="font-bold text-white">{data.sarana_prasarana?.gedung_sekolah?.perguruan_tinggi ?? 0}</span></div>
                        </div>
                      </div>

                      {/* C. Tempat Ibadah */}
                      <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 space-y-2">
                        <span className="text-xs font-bold text-white block border-b border-white/10 pb-1.5">C. Tempat Ibadah</span>
                        <div className="space-y-1 text-xs">
                          <div className="flex justify-between"><span className="text-slate-400">Masjid &amp; Mushola:</span> <span className="font-bold text-white">{((data.sarana_prasarana?.sarana_ibadah?.masjid ?? data.sarana_ibadah?.masjid) || 0) + ((data.sarana_prasarana?.sarana_ibadah?.mushola ?? data.sarana_ibadah?.mushola) || 0)}</span></div>
                          <div className="flex justify-between"><span className="text-slate-400">Gereja:</span> <span className="font-bold text-white">{(data.sarana_prasarana?.sarana_ibadah?.gereja ?? data.sarana_ibadah?.gereja) || 0}</span></div>
                          <div className="flex justify-between"><span className="text-slate-400">Pura:</span> <span className="font-bold text-white">{(data.sarana_prasarana?.sarana_ibadah?.pura ?? data.sarana_ibadah?.pura) || 0}</span></div>
                          <div className="flex justify-between"><span className="text-slate-400">Vihara:</span> <span className="font-bold text-white">{(data.sarana_prasarana?.sarana_ibadah?.vihara ?? data.sarana_ibadah?.vihara) || 0}</span></div>
                          <div className="flex justify-between"><span className="text-slate-400">Klenteng:</span> <span className="font-bold text-white">{(data.sarana_prasarana?.sarana_ibadah?.klenteng ?? data.sarana_ibadah?.klenteng) || 0}</span></div>
                        </div>
                      </div>

                      {/* D. Prasarana Umum */}
                      <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 space-y-2">
                        <span className="text-xs font-bold text-white block border-b border-white/10 pb-1.5">D. Prasarana Umum</span>
                        <div className="space-y-1 text-xs">
                          <div className="flex justify-between"><span className="text-slate-400">Lapangan Olahraga:</span> <span className="font-bold text-white">{(data.sarana_prasarana?.prasarana_umum?.olahraga ?? data.prasarana_umum?.olahraga) || 0}</span></div>
                          <div className="flex justify-between"><span className="text-slate-400">Kesenian &amp; Budaya:</span> <span className="font-bold text-white">{(data.sarana_prasarana?.prasarana_umum?.kesenian_budaya ?? data.prasarana_umum?.kesenian_budaya) || 0}</span></div>
                          <div className="flex justify-between"><span className="text-slate-400">Balai Pertemuan:</span> <span className="font-bold text-white">{(data.sarana_prasarana?.prasarana_umum?.balai_pertemuan ?? data.prasarana_umum?.balai_pertemuan) || 0}</span></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* VIEW TAB 2: PERSONIL & DIREKTORI WILAYAH */}
            {activeMainTab === 'tab2' && (
              <div className="space-y-6">
                {/* 3. DATA PERSONIL APARATUR */}
                <div className="bg-[#0A2540] p-6 rounded-3xl border border-[#D4AF37]/30 shadow-xl space-y-6">
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <div className="flex items-center gap-3">
                      <UserCheck className="w-5 h-5 text-[#D4AF37]" />
                      <h3 className="text-base font-extrabold text-white">
                        {isCityScope
                          ? 'DATA PERSONIL & DIREKTORI PIMPINAN SE-KOTA BONTANG'
                          : isKecamatanScope
                          ? `DATA PERSONIL & DIREKTORI PIMPINAN ${data.nama_kelurahan.toUpperCase()}`
                          : `DATA PERSONIL APARATUR KELURAHAN ${data.nama_kelurahan.toUpperCase()}`}
                      </h3>
                    </div>
                    {isAggregatedScope && (
                      <span className="text-[11px] font-bold text-[#D4AF37] bg-[#D4AF37]/10 px-3 py-1 rounded-xl border border-[#D4AF37]/30">
                        {isCityScope ? '🏛️ Wali Kota, Sekda, 3 Camat & 15 Lurah' : '🏢 Profil Camat, Sekcam & Lurah Binaan'}
                      </span>
                    )}
                  </div>

                  {/* SECTION A: CITY SCOPE (KOTA BONTANG) */}
                  {isCityScope && (
                    <div className="space-y-6">
                      {/* Pimpinan Kota Bontang */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Wali Kota */}
                        <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-3">
                          <div className="flex items-center gap-3 border-b border-white/10 pb-2">
                            <Landmark className="w-4 h-4 text-[#D4AF37]" />
                            <h4 className="text-xs font-black text-white uppercase">Wali Kota Bontang</h4>
                          </div>
                          <div className="space-y-2 text-xs">
                            <div className="flex justify-between">
                              <span className="text-slate-400">Nama:</span>
                              <span className="font-bold text-[#D4AF37]">{data.lurah?.nama || 'Basri Rase, S.I.P., M.Si.'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Jabatan:</span>
                              <span className="text-white font-medium">{data.lurah?.pangkat || 'Wali Kota Bontang'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Pendidikan Terakhir:</span>
                              <span className="text-white font-medium">{data.lurah?.pendidikan || 'Pascasarjana (S2)'}</span>
                            </div>
                          </div>
                        </div>

                        {/* Sekretaris Daerah */}
                        <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-3">
                          <div className="flex items-center gap-3 border-b border-white/10 pb-2">
                            <Award className="w-4 h-4 text-[#D4AF37]" />
                            <h4 className="text-xs font-black text-white uppercase">Sekretaris Daerah Kota Bontang</h4>
                          </div>
                          <div className="space-y-2 text-xs">
                            <div className="flex justify-between">
                              <span className="text-slate-400">Nama:</span>
                              <span className="font-bold text-white">{data.sekretaris_lurah?.nama || '-'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">NIP:</span>
                              <span className="font-mono text-slate-300">{data.sekretaris_lurah?.nip || '-'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Pangkat / Golongan:</span>
                              <span className="text-white font-medium">{data.sekretaris_lurah?.pangkat || '-'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Pendidikan Terakhir:</span>
                              <span className="text-white font-medium">{data.sekretaris_lurah?.pendidikan || '-'}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Tabel Daftar Camat se-Kota Bontang */}
                      <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-4">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-black text-[#D4AF37] uppercase tracking-wider flex items-center gap-2">
                            <span>🏢 Daftar Camat di 3 Wilayah Kecamatan Kota Bontang</span>
                          </h4>
                          <span className="text-[11px] text-slate-400">3 Kecamatan</span>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="border-b border-white/10 text-slate-400 font-bold bg-[#0A2540]/60">
                                <th className="p-3">No</th>
                                <th className="p-3">Kecamatan</th>
                                <th className="p-3">Nama Camat</th>
                                <th className="p-3">NIP</th>
                                <th className="p-3">Pangkat / Golongan</th>
                                <th className="p-3">Sekretaris Camat</th>
                                <th className="p-3 text-center">Kelurahan Binaan</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                              {[
                                {
                                  name: 'Kecamatan Bontang Selatan',
                                  scopeKey: 'KEC_BONTANG_SELATAN',
                                  camat: db['KEC_BONTANG_SELATAN']?.lurah || { nama: '', nip: '', pangkat: '' },
                                  sekcam: db['KEC_BONTANG_SELATAN']?.sekretaris_lurah || { nama: '', nip: '', pangkat: '' },
                                  total: 6,
                                },
                                {
                                  name: 'Kecamatan Bontang Utara',
                                  scopeKey: 'KEC_BONTANG_UTARA',
                                  camat: db['KEC_BONTANG_UTARA']?.lurah || { nama: '', nip: '', pangkat: '' },
                                  sekcam: db['KEC_BONTANG_UTARA']?.sekretaris_lurah || { nama: '', nip: '', pangkat: '' },
                                  total: 6,
                                },
                                {
                                  name: 'Kecamatan Bontang Barat',
                                  scopeKey: 'KEC_BONTANG_BARAT',
                                  camat: db['KEC_BONTANG_BARAT']?.lurah || { nama: '', nip: '', pangkat: '' },
                                  sekcam: db['KEC_BONTANG_BARAT']?.sekretaris_lurah || { nama: '', nip: '', pangkat: '' },
                                  total: 3,
                                },
                              ].map((item, idx) => (
                                <tr key={idx} className="hover:bg-white/5 transition-colors">
                                  <td className="p-3 font-mono text-slate-400">{idx + 1}</td>
                                  <td className="p-3 font-bold text-white">{item.name}</td>
                                  <td className="p-3 font-extrabold text-[#D4AF37]">{item.camat.nama || '-'}</td>
                                  <td className="p-3 font-mono text-slate-300">{item.camat.nip || '-'}</td>
                                  <td className="p-3 text-slate-200">{item.camat.pangkat || '-'}</td>
                                  <td className="p-3 text-slate-300">{item.sekcam.nama || '-'}</td>
                                  <td className="p-3 text-center">
                                    <span className="px-2.5 py-1 bg-blue-500/20 text-blue-300 font-extrabold rounded-lg text-[10px]">
                                      {item.total} Kelurahan
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Tabel Rekapitulasi 15 Lurah se-Kota Bontang */}
                      <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-4">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-black text-[#D4AF37] uppercase tracking-wider flex items-center gap-2">
                            <span>👥 Rekapitulasi Daftar 15 Lurah se-Kota Bontang</span>
                          </h4>
                          <span className="text-[11px] text-slate-400">15 Kelurahan</span>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="border-b border-white/10 text-slate-400 font-bold bg-[#0A2540]/60">
                                <th className="p-3">No</th>
                                <th className="p-3">Kelurahan</th>
                                <th className="p-3">Kecamatan</th>
                                <th className="p-3">Nama Lurah</th>
                                <th className="p-3">NIP</th>
                                <th className="p-3">Pangkat / Golongan</th>
                                <th className="p-3">Pendidikan</th>
                                <th className="p-3">TMT</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                              {ALL_15_KELURAHAN.map((kelName, idx) => {
                                const rec = db[kelName];
                                let kec = 'Bontang Selatan';
                                if (KELURAHAN_BY_KECAMATAN['Bontang Utara'].includes(kelName)) kec = 'Bontang Utara';
                                else if (KELURAHAN_BY_KECAMATAN['Bontang Barat'].includes(kelName)) kec = 'Bontang Barat';
                                return (
                                  <tr key={idx} className="hover:bg-white/5 transition-colors">
                                    <td className="p-3 font-mono text-slate-400">{idx + 1}</td>
                                    <td className="p-3 font-bold text-white">Kelurahan {kelName}</td>
                                    <td className="p-3 text-slate-300">Kec. {kec}</td>
                                    <td className="p-3 font-extrabold text-[#D4AF37]">
                                      {rec?.lurah?.nama || <span className="text-slate-500 italic">Belum diisi</span>}
                                    </td>
                                    <td className="p-3 font-mono text-slate-300">{rec?.lurah?.nip || '-'}</td>
                                    <td className="p-3 text-slate-200">{rec?.lurah?.pangkat || '-'}</td>
                                    <td className="p-3 text-slate-300">{rec?.lurah?.pendidikan || '-'}</td>
                                    <td className="p-3 text-slate-300">{rec?.lurah_tmt || rec?.lurah?.tmt || '-'}</td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SECTION B: KECAMATAN SCOPE */}
                  {isKecamatanScope && (
                    <div className="space-y-6">
                      {/* Profil Camat & Sekcam */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Profil Camat */}
                        <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-3">
                          <div className="flex items-center gap-3 border-b border-white/10 pb-2">
                            <Award className="w-4 h-4 text-[#D4AF37]" />
                            <h4 className="text-xs font-black text-white uppercase">Camat {data.nama_kelurahan}</h4>
                          </div>
                          <div className="space-y-2 text-xs">
                            <div className="flex justify-between">
                              <span className="text-slate-400">Nama:</span>
                              <span className="font-bold text-[#D4AF37]">{data.lurah?.nama || '-'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">NIP:</span>
                              <span className="font-mono text-slate-300">{data.lurah?.nip || '-'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Pangkat / Golongan:</span>
                              <span className="text-white font-medium">{data.lurah?.pangkat || '-'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Pendidikan Terakhir:</span>
                              <span className="text-white font-medium">{data.lurah?.pendidikan || '-'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Jenis Kelamin:</span>
                              <span className="text-white font-medium">{data.lurah?.jenis_kelamin || 'Laki-Laki'}</span>
                            </div>
                            <div className="flex justify-between text-xs py-1 border-b border-slate-800/60">
                              <span className="text-slate-400">TMT Jabatan:</span>
                              <span className="font-semibold text-white">
                                {(data.lurah_tmt || data.lurah?.tmt) ? (() => {
                                  const rawTmt = data.lurah_tmt || data.lurah?.tmt;
                                  const d = new Date(rawTmt || '');
                                  return !isNaN(d.getTime())
                                    ? d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
                                    : rawTmt;
                                })() : '-'}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Profil Sekretaris Camat */}
                        <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-3">
                          <div className="flex items-center gap-3 border-b border-white/10 pb-2">
                            <Award className="w-4 h-4 text-[#D4AF37]" />
                            <h4 className="text-xs font-black text-white uppercase">Sekretaris Camat (Sekcam)</h4>
                          </div>
                          <div className="space-y-2 text-xs">
                            <div className="flex justify-between">
                              <span className="text-slate-400">Nama:</span>
                              <span className="font-bold text-white">{data.sekretaris_lurah?.nama || '-'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">NIP:</span>
                              <span className="font-mono text-slate-300">{data.sekretaris_lurah?.nip || '-'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Pangkat / Golongan:</span>
                              <span className="text-white font-medium">{data.sekretaris_lurah?.pangkat || '-'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Pendidikan Terakhir:</span>
                              <span className="text-white font-medium">{data.sekretaris_lurah?.pendidikan || '-'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Jenis Kelamin:</span>
                              <span className="text-white font-medium">{data.sekretaris_lurah?.jenis_kelamin || '-'}</span>
                            </div>
                            <div className="flex justify-between text-xs py-1 border-b border-slate-800/60">
                              <span className="text-slate-400">TMT Jabatan:</span>
                              <span className="font-semibold text-white">
                                {(data.seklur_tmt || data.sekretaris_lurah?.tmt) ? (() => {
                                  const rawTmt = data.seklur_tmt || data.sekretaris_lurah?.tmt;
                                  const d = new Date(rawTmt || '');
                                  return !isNaN(d.getTime())
                                    ? d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
                                    : rawTmt;
                                })() : '-'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Tabel Daftar Lurah di Bawah Kecamatan Terkait */}
                      <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-4">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-black text-[#D4AF37] uppercase tracking-wider flex items-center gap-2">
                            <span>👥 Daftar Lurah di Bawah {data.nama_kelurahan}</span>
                          </h4>
                          <span className="text-[11px] text-slate-400">
                            {selectedKelurahanName === 'KEC_BONTANG_BARAT' ? '3' : '6'} Kelurahan Binaan
                          </span>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="border-b border-white/10 text-slate-400 font-bold bg-[#0A2540]/60">
                                <th className="p-3">No</th>
                                <th className="p-3">Nama Kelurahan</th>
                                <th className="p-3">Nama Lurah</th>
                                <th className="p-3">NIP</th>
                                <th className="p-3">Pangkat / Golongan</th>
                                <th className="p-3">Pendidikan</th>
                                <th className="p-3">TMT</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                              {(() => {
                                const currentKecKey = selectedKelurahanName === 'KEC_BONTANG_SELATAN'
                                  ? 'Bontang Selatan'
                                  : selectedKelurahanName === 'KEC_BONTANG_UTARA'
                                  ? 'Bontang Utara'
                                  : 'Bontang Barat';
                                const kels = KELURAHAN_BY_KECAMATAN[currentKecKey] || [];
                                return kels.map((kelName, idx) => {
                                  const rec = db[kelName];
                                  return (
                                    <tr key={idx} className="hover:bg-white/5 transition-colors">
                                      <td className="p-3 font-mono text-slate-400">{idx + 1}</td>
                                      <td className="p-3 font-bold text-white">Kelurahan {kelName}</td>
                                      <td className="p-3 font-extrabold text-[#D4AF37]">
                                        {rec?.lurah?.nama || <span className="text-slate-500 italic">Belum diisi</span>}
                                      </td>
                                      <td className="p-3 font-mono text-slate-300">{rec?.lurah?.nip || '-'}</td>
                                      <td className="p-3 text-slate-200">{rec?.lurah?.pangkat || '-'}</td>
                                      <td className="p-3 text-slate-300">{rec?.lurah?.pendidikan || '-'}</td>
                                      <td className="p-3 text-slate-300">{rec?.lurah_tmt || rec?.lurah?.tmt || '-'}</td>
                                    </tr>
                                  );
                                });
                              })()}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SECTION C: INDIVIDUAL KELURAHAN SCOPE */}
                  {!isAggregatedScope && (
                    <div className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Profil Lurah */}
                        <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-3">
                          <div className="flex items-center gap-3 border-b border-white/10 pb-2">
                            <Award className="w-4 h-4 text-[#D4AF37]" />
                            <h4 className="text-xs font-black text-white uppercase">Lurah {data.nama_kelurahan}</h4>
                          </div>
                          <div className="space-y-2 text-xs">
                            <div className="flex justify-between">
                              <span className="text-slate-400">Nama:</span>
                              <span className="font-bold text-white">{data.lurah?.nama || '-'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">NIP:</span>
                              <span className="font-mono text-slate-300">{data.lurah?.nip || '-'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Pangkat / Golongan:</span>
                              <span className="text-white font-medium">{data.lurah?.pangkat || '-'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Pendidikan:</span>
                              <span className="text-white font-medium">{data.lurah?.pendidikan || '-'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Jenis Kelamin:</span>
                              <span className="text-white font-medium">{data.lurah?.jenis_kelamin || 'Laki-Laki'}</span>
                            </div>
                            <div className="flex justify-between text-xs py-1 border-b border-slate-800/60">
                              <span className="text-slate-400">TMT Jabatan:</span>
                              <span className="font-semibold text-white">
                                {(data.lurah_tmt || data.lurah?.tmt) ? (() => {
                                  const rawTmt = data.lurah_tmt || data.lurah?.tmt;
                                  const d = new Date(rawTmt || '');
                                  return !isNaN(d.getTime())
                                    ? d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
                                    : rawTmt;
                                })() : '-'}
                              </span>
                            </div>

                            {/* Riwayat Jabatan Sub-Table */}
                            <div className="pt-3 border-t border-white/10 space-y-2">
                              <span className="text-xs font-bold text-[#D4AF37] block">
                                Riwayat Jabatan Sebelumnya:
                              </span>
                              {(() => {
                                const careerList = data.lurah_career_history || data.lurah?.riwayat_jabatan_list || [];
                                const validList = careerList.filter(item => item.jabatan || item.tahun);
                                if (validList.length > 0) {
                                  return (
                                    <div className="overflow-x-auto rounded-xl border border-white/10">
                                      <table className="w-full text-left text-xs border-collapse">
                                        <thead>
                                          <tr className="bg-[#0A2540] text-slate-300 border-b border-white/10">
                                            <th className="py-1.5 px-2.5 w-8 text-center">No</th>
                                            <th className="py-1.5 px-2.5">Jabatan / Instansi</th>
                                            <th className="py-1.5 px-2.5 w-28 text-center">Tahun</th>
                                          </tr>
                                        </thead>
                                        <tbody className="divide-y divide-white/5 bg-[#071526]">
                                          {validList.map((item, cIdx) => (
                                            <tr key={cIdx} className="hover:bg-white/5">
                                              <td className="py-1.5 px-2.5 text-center text-slate-400 font-mono">{cIdx + 1}</td>
                                              <td className="py-1.5 px-2.5 text-white font-medium">{item.jabatan}</td>
                                              <td className="py-1.5 px-2.5 text-center text-[#D4AF37] font-semibold">{item.tahun || '-'}</td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>
                                  );
                                } else if (data.lurah?.riwayat_jabatan) {
                                  return (
                                    <p className="text-xs text-slate-300 italic bg-[#0A2540] p-2.5 rounded-xl border border-white/5">
                                      {data.lurah.riwayat_jabatan}
                                    </p>
                                  );
                                } else {
                                  return (
                                    <p className="text-xs text-slate-500 italic">
                                      Belum ada riwayat jabatan sebelumnya yang diisi.
                                    </p>
                                  );
                                }
                              })()}
                            </div>
                          </div>
                        </div>

                        {/* Profil Sekretaris Lurah */}
                        <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-3">
                          <div className="flex items-center gap-3 border-b border-white/10 pb-2">
                            <Award className="w-4 h-4 text-[#D4AF37]" />
                            <h4 className="text-xs font-black text-white uppercase">Sekretaris Kelurahan</h4>
                          </div>
                          <div className="space-y-2 text-xs">
                            <div className="flex justify-between">
                              <span className="text-slate-400">Nama:</span>
                              <span className="font-bold text-white">{data.sekretaris_lurah?.nama || '-'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">NIP:</span>
                              <span className="font-mono text-slate-300">{data.sekretaris_lurah?.nip || '-'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Pangkat / Golongan:</span>
                              <span className="text-white font-medium">{data.sekretaris_lurah?.pangkat || '-'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Pendidikan:</span>
                              <span className="text-white font-medium">{data.sekretaris_lurah?.pendidikan || '-'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Jenis Kelamin:</span>
                              <span className="text-white font-medium">{data.sekretaris_lurah?.jenis_kelamin || '-'}</span>
                            </div>
                            <div className="flex justify-between text-xs py-1 border-b border-slate-800/60">
                              <span className="text-slate-400">TMT Jabatan:</span>
                              <span className="font-semibold text-white">
                                {(data.seklur_tmt || data.sekretaris_lurah?.tmt) ? (() => {
                                  const rawTmt = data.seklur_tmt || data.sekretaris_lurah?.tmt;
                                  const d = new Date(rawTmt || '');
                                  return !isNaN(d.getTime())
                                    ? d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
                                    : rawTmt;
                                })() : '-'}
                              </span>
                            </div>

                            {/* Riwayat Jabatan Seklur Sub-Table */}
                            <div className="pt-3 border-t border-white/10 space-y-2">
                              <span className="text-xs font-bold text-[#D4AF37] block">
                                Riwayat Jabatan Sebelumnya:
                              </span>
                              {(() => {
                                const careerList = data.sekretaris_career_history || data.sekretaris_lurah?.riwayat_jabatan_list || [];
                                const validList = careerList.filter(item => item.jabatan || item.tahun);
                                if (validList.length > 0) {
                                  return (
                                    <div className="overflow-x-auto rounded-xl border border-white/10">
                                      <table className="w-full text-left text-xs border-collapse">
                                        <thead>
                                          <tr className="bg-[#0A2540] text-slate-300 border-b border-white/10">
                                            <th className="py-1.5 px-2.5 w-8 text-center">No</th>
                                            <th className="py-1.5 px-2.5">Jabatan / Instansi</th>
                                            <th className="py-1.5 px-2.5 w-28 text-center">Tahun</th>
                                          </tr>
                                        </thead>
                                        <tbody className="divide-y divide-white/5 bg-[#071526]">
                                          {validList.map((item, cIdx) => (
                                            <tr key={cIdx} className="hover:bg-white/5">
                                              <td className="py-1.5 px-2.5 text-center text-slate-400 font-mono">{cIdx + 1}</td>
                                              <td className="py-1.5 px-2.5 text-white font-medium">{item.jabatan}</td>
                                              <td className="py-1.5 px-2.5 text-center text-[#D4AF37] font-semibold">{item.tahun || '-'}</td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>
                                  );
                                } else if (data.sekretaris_lurah?.riwayat_jabatan) {
                                  return (
                                    <p className="text-xs text-slate-300 italic bg-[#0A2540] p-2.5 rounded-xl border border-white/5">
                                      {data.sekretaris_lurah.riwayat_jabatan}
                                    </p>
                                  );
                                } else {
                                  return (
                                    <p className="text-xs text-slate-500 italic">
                                      Belum ada riwayat jabatan sebelumnya yang diisi.
                                    </p>
                                  );
                                }
                              })()}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Komposisi Pegawai Golongan I - IV (Kelurahan Scope Only) */}
                      <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-3">
                        <h4 className="text-xs font-black text-[#D4AF37] uppercase tracking-wider">
                          Komposisi Pegawai Kelurahan Berdasarkan Golongan
                        </h4>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          <div className="bg-[#0A2540] p-3 rounded-xl text-center">
                            <span className="text-[11px] text-slate-400 block">Golongan I</span>
                            <span className="text-base font-black text-white">{data.jumlah_pegawai?.gol_1 || 0} Org</span>
                          </div>
                          <div className="bg-[#0A2540] p-3 rounded-xl text-center">
                            <span className="text-[11px] text-slate-400 block">Golongan II</span>
                            <span className="text-base font-black text-white">{data.jumlah_pegawai?.gol_2 || 0} Org</span>
                          </div>
                          <div className="bg-[#0A2540] p-3 rounded-xl text-center">
                            <span className="text-[11px] text-slate-400 block">Golongan III</span>
                            <span className="text-base font-black text-white">{data.jumlah_pegawai?.gol_3 || 0} Org</span>
                          </div>
                          <div className="bg-[#0A2540] p-3 rounded-xl text-center">
                            <span className="text-[11px] text-slate-400 block">Golongan IV</span>
                            <span className="text-base font-black text-white">{data.jumlah_pegawai?.gol_4 || 0} Org</span>
                          </div>
                        </div>
                      </div>

                      {/* 4. DATA KEWENANGAN (Kelurahan Scope Only) */}
                      <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-4">
                        <div className="flex items-center gap-3 border-b border-white/10 pb-2">
                          <Scale className="w-4 h-4 text-[#D4AF37]" />
                          <h4 className="text-xs font-black text-[#D4AF37] uppercase tracking-wider">
                            Data Kewenangan Kelurahan (Urusan Wajib &amp; Pilihan)
                          </h4>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <h5 className="text-[11px] font-bold text-emerald-400 uppercase">Urusan Wajib</h5>
                            {(data.urusan_wajib && data.urusan_wajib.length > 0) ? (
                              data.urusan_wajib.map((item, idx) => (
                                <div key={idx} className="bg-[#0A2540] p-3 rounded-xl border border-white/5">
                                  <span className="text-[11px] font-bold text-[#D4AF37] block">{item.bidang}</span>
                                  <p className="text-xs text-slate-200 mt-0.5">{item.urusan}</p>
                                </div>
                              ))
                            ) : (
                              <p className="text-xs text-slate-400 italic">Belum ada data urusan wajib yang diisi.</p>
                            )}
                          </div>

                          <div className="space-y-2">
                            <h5 className="text-[11px] font-bold text-amber-400 uppercase">Urusan Pilihan</h5>
                            {(data.urusan_pilihan && data.urusan_pilihan.length > 0) ? (
                              data.urusan_pilihan.map((item, idx) => (
                                <div key={idx} className="bg-[#0A2540] p-3 rounded-xl border border-white/5">
                                  <span className="text-[11px] font-bold text-amber-300 block">{item.bidang}</span>
                                  <p className="text-xs text-slate-200 mt-0.5">{item.urusan}</p>
                                </div>
                              ))
                            ) : (
                              <p className="text-xs text-slate-400 italic">Belum ada data urusan pilihan yang diisi.</p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* VIEW TAB 3: PROGRAM & KEUANGAN (Kelurahan Scope Only) OR AGREGASI KELEMBAGAAN (Aggregated Scope) */}
            {activeMainTab === 'tab3' && (
              isAggregatedScope ? (
                /* AGGREGASI KELEMBAGAAN & TRANTIBUM (KOTA & KECAMATAN) */
                <div className="space-y-6">
                  {/* AGREGASI KELEMBAGAAN MASYARAKAT */}
                  <div className="bg-[#0A2540] p-6 rounded-3xl border border-[#D4AF37]/30 shadow-xl space-y-6">
                    <div className="flex items-center justify-between border-b border-white/10 pb-3">
                      <div className="flex items-center gap-3">
                        <Landmark className="w-5 h-5 text-[#D4AF37]" />
                        <h3 className="text-base font-extrabold text-white">
                          AGREGASI KELEMBAGAAN MASYARAKAT SE-{isCityScope ? 'KOTA BONTANG' : data.nama_kelurahan.toUpperCase()}
                        </h3>
                      </div>
                      <span className="text-xs font-bold text-[#D4AF37] bg-[#D4AF37]/10 px-3 py-1 rounded-xl border border-[#D4AF37]/30">
                        {isCityScope ? '15 Kelurahan' : 'Kelurahan Binaan'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Agregasi LPM */}
                      <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-3">
                        <div className="flex justify-between items-center border-b border-white/10 pb-2">
                          <h4 className="text-xs font-black text-[#D4AF37] uppercase">Agregasi LPM (Lembaga Pemberdayaan Masyarakat)</h4>
                          <span className="text-[10px] bg-blue-500/20 text-blue-300 font-bold px-2 py-0.5 rounded">
                            {isCityScope ? '15 LPM Kelurahan' : `${data.nama_kelurahan}`}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-3 text-xs">
                          <div className="bg-[#0A2540] p-3 rounded-xl">
                            <span className="text-slate-400 block">Total Pengurus:</span>
                            <span className="text-base font-bold text-white">{(data.lpm?.jumlah_pengurus || 0).toLocaleString('id-ID')} Orang</span>
                          </div>
                          <div className="bg-[#0A2540] p-3 rounded-xl">
                            <span className="text-slate-400 block">Total Anggota:</span>
                            <span className="text-base font-bold text-white">{(data.lpm?.jumlah_anggota || 0).toLocaleString('id-ID')} Orang</span>
                          </div>
                          <div className="bg-[#0A2540] p-3 rounded-xl">
                            <span className="text-slate-400 block">Total Kegiatan/Bulan:</span>
                            <span className="text-base font-bold text-white">{(data.lpm?.jumlah_kegiatan_per_bulan || 0).toLocaleString('id-ID')} Kegiatan</span>
                          </div>
                          <div className="bg-[#0A2540] p-3 rounded-xl">
                            <span className="text-slate-400 block">Total Dana Kelola LPM:</span>
                            <span className="text-sm font-bold text-emerald-400">Rp {(data.lpm?.dana_dikelola || 0).toLocaleString('id-ID')}</span>
                          </div>
                        </div>
                      </div>

                      {/* Agregasi TP-PKK */}
                      <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-3">
                        <div className="flex justify-between items-center border-b border-white/10 pb-2">
                          <h4 className="text-xs font-black text-[#D4AF37] uppercase">Agregasi TP-PKK (Pemberdayaan Kesejahteraan Keluarga)</h4>
                          <span className="text-[10px] bg-pink-500/20 text-pink-300 font-bold px-2 py-0.5 rounded">
                            PKK Wilayah
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-3 text-xs">
                          <div className="bg-[#0A2540] p-3 rounded-xl">
                            <span className="text-slate-400 block">Total Pengurus:</span>
                            <span className="text-base font-bold text-white">{(data.pkk?.jumlah_pengurus || 0).toLocaleString('id-ID')} Orang</span>
                          </div>
                          <div className="bg-[#0A2540] p-3 rounded-xl">
                            <span className="text-slate-400 block">Total Anggota:</span>
                            <span className="text-base font-bold text-white">{(data.pkk?.jumlah_anggota || 0).toLocaleString('id-ID')} Orang</span>
                          </div>
                          <div className="bg-[#0A2540] p-3 rounded-xl">
                            <span className="text-slate-400 block">Buku Administrasi:</span>
                            <span className="text-base font-bold text-white">{(data.pkk?.jumlah_buku_administrasi || 0).toLocaleString('id-ID')} Buku</span>
                          </div>
                          <div className="bg-[#0A2540] p-3 rounded-xl">
                            <span className="text-slate-400 block">Total Dana Kelola PKK:</span>
                            <span className="text-sm font-bold text-emerald-400">Rp {(data.pkk?.dana_dikelola || 0).toLocaleString('id-ID')}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Agregasi RT / RW & Karang Taruna */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* RT & RW */}
                      <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-3">
                        <h4 className="text-xs font-black text-[#D4AF37] uppercase border-b border-white/10 pb-2">
                          Agregasi Rukun Tetangga (RT) &amp; Rukun Warga (RW)
                        </h4>
                        <div className="grid grid-cols-2 gap-3 text-xs">
                          <div className="bg-[#0A2540] p-3 rounded-xl">
                            <span className="text-slate-400 block">Total Rukun Warga (RW):</span>
                            <span className="text-xl font-black text-white">{(data.rt_rw?.jumlah_rw || 0).toLocaleString('id-ID')} RW</span>
                            <span className="text-[10px] text-slate-400 block mt-1">
                              Rata-rata Honor: Rp {(data.rt_rw?.penghasilan_ketua_rw_bulan || 1000000).toLocaleString('id-ID')}/bln
                            </span>
                          </div>
                          <div className="bg-[#0A2540] p-3 rounded-xl">
                            <span className="text-slate-400 block">Total Rukun Tetangga (RT):</span>
                            <span className="text-xl font-black text-amber-300">{(data.rt_rw?.jumlah_rt || 0).toLocaleString('id-ID')} RT</span>
                            <span className="text-[10px] text-slate-400 block mt-1">
                              Rata-rata Honor: Rp {(data.rt_rw?.penghasilan_ketua_rt_bulan || 1000000).toLocaleString('id-ID')}/bln
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Karang Taruna */}
                      <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-3">
                        <h4 className="text-xs font-black text-[#D4AF37] uppercase border-b border-white/10 pb-2">
                          Agregasi Karang Taruna &amp; Lembaga Kemasyarakatan
                        </h4>
                        <div className="grid grid-cols-2 gap-3 text-xs">
                          <div className="bg-[#0A2540] p-3 rounded-xl">
                            <span className="text-slate-400 block">Total Unit Karang Taruna:</span>
                            <span className="text-xl font-black text-white">{(data.karang_taruna?.jumlah_karang_taruna || 0).toLocaleString('id-ID')} Unit</span>
                          </div>
                          <div className="bg-[#0A2540] p-3 rounded-xl">
                            <span className="text-slate-400 block">Total Anggota Karang Taruna:</span>
                            <span className="text-xl font-black text-amber-300">{(data.karang_taruna?.jumlah_anggota || 0).toLocaleString('id-ID')} Anggota</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* KETENTRAMAN & KETERTIBAN WILAYAH */}
                  <div className="bg-[#0A2540] p-6 rounded-3xl border border-[#D4AF37]/30 shadow-xl space-y-6">
                    <div className="flex items-center gap-3 border-b border-white/10 pb-3">
                      <ShieldAlert className="w-5 h-5 text-[#D4AF37]" />
                      <h3 className="text-base font-extrabold text-white">
                        KETENTRAMAN, KETERTIBAN &amp; PENANGGULANGAN BENCANA WILAYAH
                      </h3>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 text-center">
                        <span className="text-[11px] text-slate-400 block">Total Anggota Satlinmas</span>
                        <span className="text-xl font-black text-purple-400">{(data.linmas_count || 0).toLocaleString('id-ID')}</span>
                      </div>
                      <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 text-center">
                        <span className="text-[11px] text-slate-400 block">Total Pos Kamling</span>
                        <span className="text-xl font-black text-blue-400">{(data.pos_kamling_count || 0).toLocaleString('id-ID')}</span>
                      </div>
                      <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 text-center">
                        <span className="text-[11px] text-slate-400 block">Operasi Penertiban</span>
                        <span className="text-xl font-black text-amber-400">{(data.operasi_penertiban_count || 0).toLocaleString('id-ID')}</span>
                      </div>
                      <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 text-center">
                        <span className="text-[11px] text-slate-400 block">Posko Siaga Bencana</span>
                        <span className="text-xl font-black text-emerald-400">{(data.pos_bencana_count || 0).toLocaleString('id-ID')}</span>
                      </div>
                    </div>

                    {/* Kejadian Kriminalitas */}
                    <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-3">
                      <h4 className="text-xs font-black text-red-400 uppercase tracking-wider">Rekapitulasi Kasus Kriminalitas (Semester Berjalan)</h4>
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
                        {[
                          { label: 'Pencurian', val: data.kejadian_kriminal?.pencurian },
                          { label: 'Pemerkosaan/Asusila', val: data.kejadian_kriminal?.pemerkosaan },
                          { label: 'Kenakalan Remaja', val: data.kejadian_kriminal?.kenakalan_remaja },
                          { label: 'Pembunuhan', val: data.kejadian_kriminal?.pembunuhan },
                          { label: 'Perampokan', val: data.kejadian_kriminal?.perampokan },
                          { label: 'Penipuan', val: data.kejadian_kriminal?.penipuan },
                        ].map((k, idx) => (
                          <div key={idx} className="bg-[#0A2540] p-3 rounded-xl border border-white/5 flex justify-between items-center">
                            <span className="text-slate-300">{k.label}</span>
                            <span className={`font-bold ${Number(k.val || 0) > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                              {k.val || 0}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                /* PROGRAM & KEUANGAN (Kelurahan Scope Only) */
                <div className="space-y-6">
                  {/* 5. PROGRAM YANG DITERIMA */}
                  <div className="bg-[#0A2540] p-6 rounded-3xl border border-[#D4AF37]/30 shadow-xl space-y-6">
                    <div className="flex items-center gap-3 border-b border-white/10 pb-3">
                      <Award className="w-5 h-5 text-[#D4AF37]" />
                      <h3 className="text-base font-extrabold text-white">JUMLAH PROGRAM YANG DITERIMA KELURAHAN</h3>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {/* Program Pusat */}
                      <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-3">
                        <h4 className="text-xs font-black text-blue-400 uppercase">Program Pusat (APBN)</h4>
                        <div className="space-y-2">
                          {(data.program_pusat && data.program_pusat.length > 0) ? (
                            data.program_pusat.map((p, idx) => (
                              <div key={idx} className="bg-[#0A2540] p-3 rounded-xl border border-white/5">
                                <p className="text-xs font-bold text-white">{p.nama_program}</p>
                                <span className="text-[11px] text-blue-300 font-bold mt-1 block">
                                  Rp {(p.besar_anggaran || 0).toLocaleString('id-ID')}
                                </span>
                              </div>
                            ))
                          ) : (
                            <p className="text-xs text-slate-400 italic">Nihil / Belum ada program.</p>
                          )}
                        </div>
                      </div>

                      {/* Program Provinsi */}
                      <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-3">
                        <h4 className="text-xs font-black text-purple-400 uppercase">Program Provinsi (Kaltim)</h4>
                        <div className="space-y-2">
                          {(data.program_provinsi && data.program_provinsi.length > 0) ? (
                            data.program_provinsi.map((p, idx) => (
                              <div key={idx} className="bg-[#0A2540] p-3 rounded-xl border border-white/5">
                                <p className="text-xs font-bold text-white">{p.nama_program}</p>
                                <span className="text-[11px] text-purple-300 font-bold mt-1 block">
                                  Rp {(p.besar_anggaran || 0).toLocaleString('id-ID')}
                                </span>
                              </div>
                            ))
                          ) : (
                            <p className="text-xs text-slate-400 italic">Nihil / Belum ada program.</p>
                          )}
                        </div>
                      </div>

                      {/* Program Kota */}
                      <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-3">
                        <h4 className="text-xs font-black text-amber-400 uppercase">Program Kota Bontang</h4>
                        <div className="space-y-2">
                          {(data.program_kota && data.program_kota.length > 0) ? (
                            data.program_kota.map((p, idx) => (
                              <div key={idx} className="bg-[#0A2540] p-3 rounded-xl border border-white/5">
                                <p className="text-xs font-bold text-white">{p.nama_program}</p>
                                <span className="text-[11px] text-amber-300 font-bold mt-1 block">
                                  Rp {(p.besar_anggaran || 0).toLocaleString('id-ID')}
                                </span>
                              </div>
                            ))
                          ) : (
                            <p className="text-xs text-slate-400 italic">Nihil / Belum ada program.</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 6. DATA KEUANGAN KELURAHAN */}
                  <div className="bg-[#0A2540] p-6 rounded-3xl border border-[#D4AF37]/30 shadow-xl space-y-6">
                    <div className="flex items-center gap-3 border-b border-white/10 pb-3">
                      <DollarSign className="w-5 h-5 text-[#D4AF37]" />
                      <h3 className="text-base font-extrabold text-white">DATA KEUANGAN &amp; ANGGARAN KELURAHAN</h3>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="bg-[#071526] p-5 rounded-2xl border border-white/10">
                        <span className="text-[11px] text-slate-400 block font-medium">Anggaran APBD Kota Bontang</span>
                        <p className="text-2xl font-black text-emerald-400 mt-1">
                          Rp {(data.anggaran_apbd_kota || 0).toLocaleString('id-ID')}
                        </p>
                      </div>

                      <div className="bg-[#071526] p-5 rounded-2xl border border-white/10">
                        <span className="text-[11px] text-slate-400 block font-medium">Alokasi SKPD Pengelola</span>
                        <p className="text-lg font-bold text-white mt-1">{data.skpd || 'Kecamatan / Kelurahan'}</p>
                      </div>
                    </div>

                    {/* Bantuan Keuangan */}
                    <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-3">
                      <h4 className="text-xs font-black text-[#D4AF37] uppercase tracking-wider">Rincian Bantuan Keuangan &amp; Pendapatan Lainnya</h4>
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
                        <div className="bg-[#0A2540] p-3 rounded-xl border border-white/5">
                          <span className="text-slate-400 block text-[11px]">Bantuan Pusat:</span>
                          <span className="font-bold text-white mt-0.5 block">Rp {(data.bantuan_keuangan?.pusat || 0).toLocaleString('id-ID')}</span>
                        </div>
                        <div className="bg-[#0A2540] p-3 rounded-xl border border-white/5">
                          <span className="text-slate-400 block text-[11px]">Bantuan Provinsi:</span>
                          <span className="font-bold text-white mt-0.5 block">Rp {(data.bantuan_keuangan?.provinsi || 0).toLocaleString('id-ID')}</span>
                        </div>
                        <div className="bg-[#0A2540] p-3 rounded-xl border border-white/5">
                          <span className="text-slate-400 block text-[11px]">Bantuan Kota:</span>
                          <span className="font-bold text-white mt-0.5 block">Rp {(data.bantuan_keuangan?.kota || 0).toLocaleString('id-ID')}</span>
                        </div>
                        <div className="bg-[#0A2540] p-3 rounded-xl border border-white/5">
                          <span className="text-slate-400 block text-[11px]">Hibah:</span>
                          <span className="font-bold text-white mt-0.5 block">Rp {(data.bantuan_keuangan?.hibah || 0).toLocaleString('id-ID')}</span>
                        </div>
                        <div className="bg-[#0A2540] p-3 rounded-xl border border-white/5">
                          <span className="text-slate-400 block text-[11px]">Sumbangan:</span>
                          <span className="font-bold text-white mt-0.5 block">Rp {(data.bantuan_keuangan?.sumbangan || 0).toLocaleString('id-ID')}</span>
                        </div>
                        <div className="bg-[#0A2540] p-3 rounded-xl border border-white/5">
                          <span className="text-slate-400 block text-[11px]">Swadaya Masyarakat:</span>
                          <span className="font-bold text-emerald-400 mt-0.5 block">Rp {(data.bantuan_keuangan?.swadaya || 0).toLocaleString('id-ID')}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )
            )}

            {/* VIEW TAB 4: KELEMBAGAAN & TRANTIBUM (Kelurahan Scope Only) */}
            {activeMainTab === 'tab4' && !isAggregatedScope && (
              <div className="space-y-6">
                {/* 7. KELEMBAGAAN MASYARAKAT */}
                <div className="bg-[#0A2540] p-6 rounded-3xl border border-[#D4AF37]/30 shadow-xl space-y-6">
                  <div className="flex items-center gap-3 border-b border-white/10 pb-3">
                    <Landmark className="w-5 h-5 text-[#D4AF37]" />
                    <h3 className="text-base font-extrabold text-white">KELEMBAGAAN MASYARAKAT KELURAHAN</h3>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* LPM */}
                    <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-3">
                      <h4 className="text-xs font-black text-[#D4AF37] uppercase">Lembaga Pemberdayaan Masyarakat (LPM)</h4>
                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className="bg-[#0A2540] p-3 rounded-xl">
                          <span className="text-slate-400 block">Pengurus:</span>
                          <span className="text-sm font-bold text-white">{data.lpm?.jumlah_pengurus || 0} Orang</span>
                        </div>
                        <div className="bg-[#0A2540] p-3 rounded-xl">
                          <span className="text-slate-400 block">Anggota:</span>
                          <span className="text-sm font-bold text-white">{data.lpm?.jumlah_anggota || 0} Orang</span>
                        </div>
                        <div className="bg-[#0A2540] p-3 rounded-xl">
                          <span className="text-slate-400 block">Kegiatan/Bulan:</span>
                          <span className="text-sm font-bold text-white">{data.lpm?.jumlah_kegiatan_per_bulan || 0} Kegiatan</span>
                        </div>
                        <div className="bg-[#0A2540] p-3 rounded-xl">
                          <span className="text-slate-400 block">Dana Kelola:</span>
                          <span className="text-sm font-bold text-emerald-400">Rp {(data.lpm?.dana_dikelola || 0).toLocaleString('id-ID')}</span>
                        </div>
                      </div>
                    </div>

                    {/* PKK */}
                    <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-3">
                      <h4 className="text-xs font-black text-[#D4AF37] uppercase">Pemberdayaan Kesejahteraan Keluarga (PKK)</h4>
                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className="bg-[#0A2540] p-3 rounded-xl">
                          <span className="text-slate-400 block">Pengurus:</span>
                          <span className="text-sm font-bold text-white">{data.pkk?.jumlah_pengurus || 0} Orang</span>
                        </div>
                        <div className="bg-[#0A2540] p-3 rounded-xl">
                          <span className="text-slate-400 block">Anggota:</span>
                          <span className="text-sm font-bold text-white">{data.pkk?.jumlah_anggota || 0} Orang</span>
                        </div>
                        <div className="bg-[#0A2540] p-3 rounded-xl">
                          <span className="text-slate-400 block">Buku Administrasi:</span>
                          <span className="text-sm font-bold text-white">{data.pkk?.jumlah_buku_administrasi || 0} Buku</span>
                        </div>
                        <div className="bg-[#0A2540] p-3 rounded-xl">
                          <span className="text-slate-400 block">Dana Kelola:</span>
                          <span className="text-sm font-bold text-emerald-400">Rp {(data.pkk?.dana_dikelola || 0).toLocaleString('id-ID')}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* RT/RW & Karang Taruna */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-3">
                      <h4 className="text-xs font-black text-[#D4AF37] uppercase">Rukun Warga (RW) &amp; Rukun Tetangga (RT)</h4>
                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className="bg-[#0A2540] p-3 rounded-xl">
                          <span className="text-slate-400 block">Jumlah RW:</span>
                          <span className="text-sm font-bold text-white">{data.rt_rw?.jumlah_rw || 0} RW</span>
                        </div>
                        <div className="bg-[#0A2540] p-3 rounded-xl">
                          <span className="text-slate-400 block">Jumlah RT:</span>
                          <span className="text-sm font-bold text-white">{data.rt_rw?.jumlah_rt || 0} RT</span>
                        </div>
                        <div className="bg-[#0A2540] p-3 rounded-xl col-span-2">
                          <span className="text-slate-400 block">Honor Operasional Ketua RT:</span>
                          <span className="text-sm font-bold text-amber-300">Rp {(data.rt_rw?.penghasilan_ketua_rt_bulan || 1000000).toLocaleString('id-ID')} / Bulan</span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-3">
                      <h4 className="text-xs font-black text-[#D4AF37] uppercase">Karang Taruna &amp; Lembaga Lain</h4>
                      <div className="space-y-2 text-xs">
                        <div className="bg-[#0A2540] p-3 rounded-xl flex justify-between items-center">
                          <div>
                            <span className="text-slate-400 block">Karang Taruna:</span>
                            <span className="font-bold text-white">{data.karang_taruna?.jenis_karang_taruna || 'Karang Taruna Kelurahan Aktif'}</span>
                          </div>
                          <span className="text-amber-300 font-bold">
                            {data.karang_taruna?.jumlah_karang_taruna || 1} Unit ({data.karang_taruna?.jumlah_anggota || 0} Anggota)
                          </span>
                        </div>

                        {(data.lembaga_lainnya && data.lembaga_lainnya.length > 0) && (
                          <div className="space-y-1">
                            {data.lembaga_lainnya.map((l, i) => (
                              <div key={i} className="bg-[#0A2540] p-2.5 rounded-xl flex justify-between items-center">
                                <span className="text-slate-300">{l.nama_lembaga}</span>
                                <span className="font-bold text-white">{l.jumlah_pengurus} Pengurus</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 8. TRANTIBUM & PENANGGULANGAN BENCANA */}
                <div className="bg-[#0A2540] p-6 rounded-3xl border border-[#D4AF37]/30 shadow-xl space-y-6">
                  <div className="flex items-center gap-3 border-b border-white/10 pb-3">
                    <ShieldAlert className="w-5 h-5 text-[#D4AF37]" />
                    <h3 className="text-base font-extrabold text-white">KETENTRAMAN, KETERTIBAN &amp; PENANGGULANGAN BENCANA KELURAHAN</h3>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 text-center">
                      <span className="text-[11px] text-slate-400 block">Anggota Satlinmas</span>
                      <span className="text-xl font-black text-purple-400">{data.linmas_count || 0}</span>
                    </div>
                    <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 text-center">
                      <span className="text-[11px] text-slate-400 block">Pos Ronda / Kamling</span>
                      <span className="text-xl font-black text-blue-400">{data.pos_kamling_count || 0}</span>
                    </div>
                    <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 text-center">
                      <span className="text-[11px] text-slate-400 block">Operasi Penertiban</span>
                      <span className="text-xl font-black text-amber-400">{data.operasi_penertiban_count || 0}</span>
                    </div>
                    <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 text-center">
                      <span className="text-[11px] text-slate-400 block">Posko Siaga Bencana</span>
                      <span className="text-xl font-black text-emerald-400">{data.pos_bencana_count || 0}</span>
                    </div>
                  </div>

                  {/* Kejadian Kriminalitas & Bencana */}
                  <div className="bg-[#071526] p-5 rounded-2xl border border-white/10 space-y-3">
                    <h4 className="text-xs font-black text-red-400 uppercase tracking-wider">Statistik Kejadian Kriminalitas (Semester Berjalan)</h4>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
                      {[
                        { label: 'Pencurian', val: data.kejadian_kriminal?.pencurian },
                        { label: 'Pemerkosaan/Asusila', val: data.kejadian_kriminal?.pemerkosaan },
                        { label: 'Kenakalan Remaja', val: data.kejadian_kriminal?.kenakalan_remaja },
                        { label: 'Pembunuhan', val: data.kejadian_kriminal?.pembunuhan },
                        { label: 'Perampokan', val: data.kejadian_kriminal?.perampokan },
                        { label: 'Penipuan', val: data.kejadian_kriminal?.penipuan },
                      ].map((k, idx) => (
                        <div key={idx} className="bg-[#0A2540] p-3 rounded-xl border border-white/5 flex justify-between items-center">
                          <span className="text-slate-300">{k.label}</span>
                          <span className={`font-bold ${Number(k.val || 0) > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                            {k.val || 0}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            </div>
          )}

            </div>
          )}

        </main>
      </div>

      {/* Modal Peringatan Validasi Konsistensi Data Penduduk */}
      {ageValidationAlert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#0A2540] border-2 border-rose-500 rounded-3xl p-6 md:p-8 max-w-lg w-full shadow-2xl space-y-5 text-white">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6 text-rose-400" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-white">Peringatan Konsistensi Data Penduduk</h3>
                <p className="text-xs text-rose-300 font-medium">Rentang Usia Berbeda Dengan Total Penduduk</p>
              </div>
            </div>

            <div className="bg-rose-950/40 border border-rose-500/30 rounded-2xl p-4 text-xs leading-relaxed text-slate-200">
              {ageValidationAlert.message}
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-[#071526] p-3.5 rounded-xl border border-white/10">
                <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider mb-1">Total Berdasarkan Gender</span>
                <span className="text-white font-black text-base">{ageValidationAlert.totalPenduduk.toLocaleString('id-ID')} <span className="text-xs font-normal text-slate-400">jiwa</span></span>
              </div>
              <div className="bg-[#071526] p-3.5 rounded-xl border border-rose-500/40 bg-rose-950/20">
                <span className="text-rose-300 block text-[10px] uppercase font-bold tracking-wider mb-1">Total Berdasarkan Usia</span>
                <span className="text-rose-400 font-black text-base">{ageValidationAlert.totalUsia.toLocaleString('id-ID')} <span className="text-xs font-normal text-rose-300">jiwa</span></span>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => {
                  setAgeValidationAlert(null);
                  setActiveEditTab('tab1');
                  const el = document.getElementById('input-rentang-usia-group');
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }}
                className="w-full py-3 px-5 bg-gradient-to-r from-rose-600 via-rose-500 to-rose-600 hover:from-rose-500 hover:to-rose-400 text-white font-black text-xs rounded-xl shadow-lg transition-all cursor-pointer text-center"
              >
                Perbaiki Data Sekarang
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live PDF & Print Preview Modal */}
      <MonografiPdfPreviewModal
        isOpen={isPdfPreviewOpen}
        onClose={() => setIsPdfPreviewOpen(false)}
        data={data}
        fullDb={db}
        scope={selectedKelurahanName}
      />

      {/* Universal App Footer */}
      <AppFooter />
    </div>
  );
}
