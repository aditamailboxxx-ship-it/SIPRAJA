'use client';

import { reportingYear } from '@/lib/dateUtils';
import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BarChart3,
  TrendingUp,
  Award,
  Sparkles,
  UserCheck,
  ShieldCheck,
  ShieldAlert,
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
  HelpCircle,
  Clock,
  Compass,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Info,
  Eye,
  RefreshCw,
  Calendar,
  Building2,
  Users,
  MapPin,
  FileSpreadsheet,
  ArrowLeft,
  Paperclip,
  ExternalLink,
  Check,
  X,
  Search,
  Filter,
  FileCheck2,
  Upload,
  HeartPulse,
  Trash,
  SlidersHorizontal,
  ChevronRight
} from 'lucide-react';
import { SimkerdaNavbar } from '@/components/simkerda/Navbar';
import { AppFooter } from '@/components/layout/AppFooter';
import { getAvailableYearsUntilCurrent } from '@/lib/dateUtils';
import {
  getSimkerdaSession,
  getCurrentUserFromSupabase,
  isSuperAdminRole,
  isAdminKecamatanRole,
  isAdminKelurahanRole,
  SimkerdaUser
} from '@/lib/simkerdaAuth';
import {
  KinerjaTematikItem,
  KinerjaTematikRecord,
  DokumenPerjanjianKinerja,
  KECAMATAN_KELURAHAN_MAP,
  ALL_15_KELURAHAN_TEMATIK,
  getKecamatanOfKelurahan,
  getKinerjaRecordKey,
  createDefaultKinerjaItems,
  fetchKinerjaTematikDb,
  saveKinerjaTematikRecord,
  fetchDokumenPKList,
  saveDokumenPK,
  deleteDokumenPK
} from '@/lib/kinerjaTematikStore';
import { supabase } from '@/lib/db';

export default function KinerjaTematikPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<SimkerdaUser | null>(null);

  // Active Menu Tab: 'dashboard' | 'matriks' | 'dokumen'
  const [activeMenu, setActiveMenu] = useState<'dashboard' | 'matriks' | 'dokumen'>('dashboard');

  // Wilayah Selection State
  const [selectedKecamatan, setSelectedKecamatan] = useState<string>('Kecamatan Bontang Utara');
  const [selectedKelurahan, setSelectedKelurahan] = useState<string>('Guntung');
  const [selectedYear, setSelectedYear] = useState<number>(reportingYear());
  const [selectedPeriode, setSelectedPeriode] = useState<'Semester I' | 'Semester II'>('Semester I');
  const [sidebarWilayahSearch, setSidebarWilayahSearch] = useState<string>('');

  // PK Document Filter State
  const [docYearFilter, setDocYearFilter] = useState<number>(reportingYear());

  // Database State
  const [db, setDb] = useState<Record<string, KinerjaTematikRecord>>({});
  const [docList, setDocList] = useState<DokumenPerjanjianKinerja[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Edit Modal State (Kinerja Item)
  const [isEditModalOpen, setIsEditModalOpen] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<KinerjaTematikItem | null>(null);
  const [editForm, setEditForm] = useState<{
    pembilang: number;
    penyebut: number;
    realisasi: number;
    catatan_kinerja: string;
    data_dukung_nama: string;
    data_dukung_url: string;
    status_verifikasi: 'Terverifikasi' | 'Menunggu';
    catatan_verifikasi: string;
  }>({
    pembilang: 0,
    penyebut: 0,
    realisasi: 0,
    catatan_kinerja: '',
    data_dukung_nama: '',
    data_dukung_url: '',
    status_verifikasi: 'Menunggu',
    catatan_verifikasi: ''
  });

  // Verify Modal State (for quick review by Super Admin / OPD)
  const [isVerifyModalOpen, setIsVerifyModalOpen] = useState<boolean>(false);
  const [verifyingItem, setVerifyingItem] = useState<KinerjaTematikItem | null>(null);
  const [verifyStatusInput, setVerifyStatusInput] = useState<'Terverifikasi' | 'Menunggu'>('Terverifikasi');
  const [verifyCatatanInput, setVerifyCatatanInput] = useState<string>('');

  // PK Document Modal States
  const [selectedDocPreview, setSelectedDocPreview] = useState<DokumenPerjanjianKinerja | null>(null);
  const [isUploadDocModalOpen, setIsUploadDocModalOpen] = useState<boolean>(false);
  const [isEditDocModalOpen, setIsEditDocModalOpen] = useState<boolean>(false);
  const [editingDoc, setEditingDoc] = useState<DokumenPerjanjianKinerja | null>(null);
  const [isSavingDoc, setIsSavingDoc] = useState<boolean>(false);
  const [uploadKecamatan, setUploadKecamatan] = useState<string>('Kecamatan Bontang Utara');
  const [uploadKelurahan, setUploadKelurahan] = useState<string>('Guntung');

  const [editDocForm, setEditDocForm] = useState<{
    id: string;
    has_nomor: 'Ada' | 'Tidak Ada';
    nomor_dokumen: string;
    tahun: number;
    kecamatan: string;
    kelurahan: string;
    file_url: string;
    pihak_kesatu_type: 'Lurah' | 'Camat';
    pihak_kesatu_nama: string;
    pihak_kesatu_nip: string;
    pihak_kedua_type: 'Wali Kota' | 'Camat';
    pihak_kedua_nama: string;
    pihak_kedua_nip: string;
    status_ttd: string;
    catatan: string;
  }>({
    id: '',
    has_nomor: 'Ada',
    nomor_dokumen: '',
    tahun: reportingYear(),
    kecamatan: '',
    kelurahan: '',
    file_url: '',
    pihak_kesatu_type: 'Lurah',
    pihak_kesatu_nama: '',
    pihak_kesatu_nip: '',
    pihak_kedua_type: 'Camat',
    pihak_kedua_nama: '',
    pihak_kedua_nip: '',
    status_ttd: 'Sudah Ditandatangani',
    catatan: ''
  });

  const [uploadDocForm, setUploadDocForm] = useState<{
    has_nomor: 'Ada' | 'Tidak Ada';
    nomor_dokumen: string;
    tahun: number;
    file_url: string;
    pihak_kesatu_type: 'Lurah' | 'Camat';
    pihak_kesatu_nama: string;
    pihak_kesatu_nip: string;
    pihak_kedua_type: 'Wali Kota' | 'Camat';
    pihak_kedua_nama: string;
    pihak_kedua_nip: string;
  }>({
    has_nomor: 'Ada',
    nomor_dokumen: '',
    tahun: reportingYear(),
    file_url: '',
    pihak_kesatu_type: 'Lurah',
    pihak_kesatu_nama: '',
    pihak_kesatu_nip: '',
    pihak_kedua_type: 'Camat',
    pihak_kedua_nama: '',
    pihak_kedua_nip: ''
  });

  // Search in mini-table
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [filterOpdTab, setFilterOpdTab] = useState<'ALL' | 'DINKES' | 'DLH'>('ALL');

  // Load Session & Database
  useEffect(() => {
    document.title = 'Kinerja Tematik Kecamatan & Kelurahan | Setda Kota Bontang';
    const user = getSimkerdaSession();
    setCurrentUser(user);

    getCurrentUserFromSupabase().then((u) => {
      if (u) setCurrentUser(u);
    });

    const handleAuthChange = () => {
      setCurrentUser(getSimkerdaSession());
    };
    window.addEventListener('govsphere_auth_changed', handleAuthChange);

    const handleSync = (e: any) => {
      if (e.detail) {
        const updated = e.detail;
        const key = `${updated.kecamatan}__${updated.kelurahan}`;
        setDb(prev => ({ ...prev, [key]: updated }));
      }
    };

    window.addEventListener('simkerda_kinerja_tematik_synced', handleSync);
    return () => {
      window.removeEventListener('govsphere_auth_changed', handleAuthChange);
      window.removeEventListener('simkerda_kinerja_tematik_synced', handleSync);
    };
  }, []);

  // Reusable Data Fetcher from Supabase
  const loadData = async () => {
    setIsLoading(true);
    try {
      const [dataDb, dataDocs] = await Promise.all([
        fetchKinerjaTematikDb(),
        fetchDokumenPKList()
      ]);
      setDb(dataDb);
      setDocList(dataDocs);
    } catch (e) {
      console.warn('Load data error:', e);
    } finally {
      setIsLoading(false);
    }
  };

  // Initial and reactive load from Supabase
  useEffect(() => {
    loadData();
  }, [selectedYear, selectedPeriode]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Effective User Data (Synchronized with Topbar & Auth Hook)
  const effectiveName = currentUser?.name || 'Pengguna';
  const effectiveNip = currentUser?.nip || '-';
  const userInitials = useMemo(() => {
    return effectiveName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((n) => n[0])
      .join('')
      .toUpperCase() || 'P';
  }, [effectiveName]);

  // Role extraction & RBAC identification
  const userRoleInfo = useMemo(() => {
    const role = (currentUser?.role || '').toUpperCase();
    const rawUnit = `${currentUser?.subUnit || ''} ${currentUser?.institution || ''} ${currentUser?.instansi_opd || ''} ${currentUser?.unit_kerja || ''}`.toUpperCase();

    const isSuper = isSuperAdminRole(role) || role === 'SUPER_ADMIN' || role.includes('PEMERINTAHAN');
    const isOpdDinkes = role.includes('OPD') && (rawUnit.includes('KESEHATAN') || rawUnit.includes('DINKES'));
    const isOpdDlh = role.includes('OPD') && (rawUnit.includes('LINGKUNGAN HIDUP') || rawUnit.includes('DLH'));
    const isKec = isAdminKecamatanRole(role) || role.includes('KECAMATAN');
    const isKel = isAdminKelurahanRole(role) || role.includes('KELURAHAN');

    let label = 'Tamu';
    let type = 'GUEST';
    let badgeStyle = 'bg-blue-500/20 text-blue-300 border border-blue-500/30 font-bold';

    if (isSuper) {
      type = 'SUPER_ADMIN';
      label = 'Super Admin';
      badgeStyle = 'bg-[#D4AF37] text-[#0A2540] border border-[#D4AF37] font-black shadow-md';
    } else if (isOpdDinkes) {
      type = 'ADMIN_OPD_DINKES';
      label = 'Admin Dinkes';
      badgeStyle = 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-extrabold';
    } else if (isOpdDlh) {
      type = 'ADMIN_OPD_DLH';
      label = 'Admin DLH';
      badgeStyle = 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-extrabold';
    } else if (isKec) {
      type = 'ADMIN_KECAMATAN';
      label = 'Admin Kecamatan';
      badgeStyle = 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-extrabold';
    } else if (isKel) {
      type = 'ADMIN_KELURAHAN';
      label = 'Admin Kelurahan';
      badgeStyle = 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-extrabold';
    }

    return {
      type,
      label,
      badgeStyle,
      isSuper,
      isOpdDinkes,
      isOpdDlh,
      isWilayah: isKec || isKel
    };
  }, [currentUser]);

  // Check if current user can edit the item
  const canUserEditItem = (item: KinerjaTematikItem) => {
    if (!currentUser) return false;
    if (userRoleInfo.isSuper) return true;
    if (userRoleInfo.isWilayah) return true;
    if (userRoleInfo.isOpdDinkes && item.sasaran === 'Penurunan Prevalensi Stunting') return true;
    if (userRoleInfo.isOpdDlh && item.sasaran === 'Pengelolaan Sampah') return true;
    return false;
  };

  // Check if current user can verify the item
  const canUserVerifyItem = (item: KinerjaTematikItem) => {
    if (!currentUser) return false;
    if (userRoleInfo.isSuper) return true;
    if (userRoleInfo.isOpdDinkes && item.sasaran === 'Penurunan Prevalensi Stunting') return true;
    if (userRoleInfo.isOpdDlh && item.sasaran === 'Pengelolaan Sampah') return true;
    return false;
  };

  // Active Selected Record Key
  const activeRecordKey = useMemo(() => {
    return getKinerjaRecordKey(selectedKecamatan, selectedKelurahan, selectedYear, selectedPeriode);
  }, [selectedKecamatan, selectedKelurahan, selectedYear, selectedPeriode]);

  // Active Record Data
  const activeRecord: KinerjaTematikRecord = useMemo(() => {
    if (db[activeRecordKey]) {
      return db[activeRecordKey];
    }
    const isKecScope = selectedKelurahan.includes('Kecamatan');
    return {
      tahun: selectedYear,
      periode: selectedPeriode,
      kecamatan: selectedKecamatan,
      kelurahan: selectedKelurahan,
      is_kecamatan_scope: isKecScope,
      items: createDefaultKinerjaItems(isKecScope),
      updated_at: new Date().toISOString()
    };
  }, [db, activeRecordKey, selectedKecamatan, selectedKelurahan, selectedYear, selectedPeriode]);

  // Update Kecamatan change handler
  const handleKecamatanChange = (kec: string) => {
    setSelectedKecamatan(kec);
    const availableKels = KECAMATAN_KELURAHAN_MAP[kec] || [];
    if (availableKels.length > 0) {
      setSelectedKelurahan(availableKels[0]);
    } else {
      setSelectedKelurahan('Kecamatan (Seluruh Kelurahan)');
    }
  };

  // Open Edit Modal for an item
  const handleOpenEdit = (item: KinerjaTematikItem) => {
    setEditingItem(item);
    setEditForm({
      pembilang: item.pembilang || 0,
      penyebut: item.penyebut || 0,
      realisasi: item.realisasi || 0,
      catatan_kinerja: item.catatan_kinerja || '',
      data_dukung_nama: item.data_dukung_nama || '',
      data_dukung_url: item.data_dukung_url || '',
      status_verifikasi: item.status_verifikasi || 'Menunggu',
      catatan_verifikasi: item.catatan_verifikasi || ''
    });
    setIsEditModalOpen(true);
  };

  // Save Edit Item
  const handleSaveEdit = async () => {
    if (!editingItem) return;

    // Calculate realisasi if penyebut > 0
    let computedRealisasi = editForm.realisasi;
    if (editForm.penyebut > 0 && editingItem.satuan === '%') {
      computedRealisasi = +((editForm.pembilang / editForm.penyebut) * 100).toFixed(2);
    } else if (editingItem.satuan !== '%') {
      computedRealisasi = editForm.pembilang;
    }

    const updatedItems = activeRecord.items.map(it => {
      if (it.id === editingItem.id) {
        return {
          ...it,
          pembilang: editForm.pembilang,
          penyebut: editForm.penyebut,
          realisasi: computedRealisasi,
          catatan_kinerja: editForm.catatan_kinerja,
          data_dukung_nama: editForm.data_dukung_nama || it.data_dukung_nama,
          data_dukung_url: editForm.data_dukung_url || it.data_dukung_url,
          status_verifikasi: canUserVerifyItem(it) ? editForm.status_verifikasi : it.status_verifikasi,
          catatan_verifikasi: canUserVerifyItem(it) ? editForm.catatan_verifikasi : it.catatan_verifikasi,
          updated_at: new Date().toISOString()
        };
      }
      return it;
    });

    const newRecord: KinerjaTematikRecord = {
      ...activeRecord,
      tahun: selectedYear,
      periode: selectedPeriode,
      kecamatan: selectedKecamatan,
      kelurahan: selectedKelurahan,
      items: updatedItems,
      updated_at: new Date().toISOString()
    };

    // Optimistic Update in memory
    // Optimistic Update in memory
    setDb(prev => ({ ...prev, [activeRecordKey]: newRecord }));
    const saveRes = await saveKinerjaTematikRecord(newRecord);

    // Direct sync to Supabase table `kinerja_matriks`
    try {
      const { data: existing } = await supabase
        .from('kinerja_matriks')
        .select('id')
        .eq('kecamatan_nama', selectedKecamatan)
        .eq('kelurahan_nama', selectedKelurahan)
        .eq('tahun', selectedYear || reportingYear())
        .eq('indikator_kinerja', editingItem.indikator)
        .maybeSingle();

      const itemPayload = {
        kecamatan_nama: selectedKecamatan,
        kelurahan_nama: selectedKelurahan,
        sasaran_strategis: editingItem.sasaran || 'Penurunan Prevalensi Stunting',
        kegiatan: editingItem.kegiatan || editingItem.indikator,
        indikator_kinerja: editingItem.indikator,
        target: Number(editingItem.target) || 0,
        satuan: editingItem.satuan,
        opd_pengampu: editingItem.opd_penanggung_jawab || 'Dinas Kesehatan',
        angka_pembilang: Number(editForm.pembilang) || 0,
        angka_penyebut: Number(editForm.penyebut) || 0,
        realisasi_persen: Number(computedRealisasi) || 0,
        catatan_kinerja: editForm.catatan_kinerja || '',
        nama_dokumen_dukung: editForm.data_dukung_nama || '',
        link_dokumen_dukung: editForm.data_dukung_url || '',
        status_verifikasi: editForm.status_verifikasi === 'Terverifikasi' ? 'TERVERIFIKASI' : 'MENUNGGU',
        catatan_verifikator: editForm.catatan_verifikasi || '',
        tahun: selectedYear || reportingYear(),
        updated_at: new Date().toISOString()
      };

      if (existing && existing.id) {
        await supabase.from('kinerja_matriks').update(itemPayload).eq('id', existing.id);
      } else {
        await supabase.from('kinerja_matriks').insert([itemPayload]);
      }
    } catch (e) {
      console.warn('kinerja_matriks direct sync notice:', e);
    }

    setIsEditModalOpen(false);
    
    if (saveRes.success) {
      showToast('Data capaian realisasi berhasil disimpan langsung ke Supabase!');
    } else {
      showToast(`Tersimpan lokal. Catatan Supabase: ${saveRes.error || 'Gagal'}`);
    }
  };

  // Open Quick Verify Modal
  const handleOpenVerify = (item: KinerjaTematikItem) => {
    if (!canUserVerifyItem(item)) return;
    setVerifyingItem(item);
    setVerifyStatusInput(item.status_verifikasi === 'Terverifikasi' ? 'Menunggu' : 'Terverifikasi');
    setVerifyCatatanInput(item.catatan_verifikasi || '');
    setIsVerifyModalOpen(true);
  };

  // Save Verification
  const handleSaveVerify = async () => {
    if (!verifyingItem) return;

    const updatedItems = activeRecord.items.map(it => {
      if (it.id === verifyingItem.id) {
        return {
          ...it,
          status_verifikasi: verifyStatusInput,
          catatan_verifikasi: verifyCatatanInput,
          verifikator_name: currentUser?.name || userRoleInfo.label,
          verified_at: new Date().toISOString().split('T')[0],
          updated_at: new Date().toISOString()
        };
      }
      return it;
    });

    const newRecord: KinerjaTematikRecord = {
      ...activeRecord,
      tahun: selectedYear,
      periode: selectedPeriode,
      kecamatan: selectedKecamatan,
      kelurahan: selectedKelurahan,
      items: updatedItems,
      updated_at: new Date().toISOString()
    };

    setDb(prev => ({ ...prev, [activeRecordKey]: newRecord }));
    const verifyRes = await saveKinerjaTematikRecord(newRecord);

    // Direct update status_verifikasi in Supabase `kinerja_matriks`
    try {
      const { data: existing } = await supabase
        .from('kinerja_matriks')
        .select('id')
        .eq('kecamatan_nama', selectedKecamatan)
        .eq('kelurahan_nama', selectedKelurahan)
        .eq('tahun', selectedYear || reportingYear())
        .eq('indikator_kinerja', verifyingItem.indikator)
        .maybeSingle();

      if (existing && existing.id) {
        await supabase
          .from('kinerja_matriks')
          .update({
            status_verifikasi: verifyStatusInput === 'Terverifikasi' ? 'TERVERIFIKASI' : 'MENUNGGU',
            catatan_verifikator: verifyCatatanInput || '',
            updated_at: new Date().toISOString()
          })
          .eq('id', existing.id);
      }
    } catch (e) {
      console.warn('kinerja_matriks verify sync notice:', e);
    }

    setIsVerifyModalOpen(false);
    
    if (verifyRes.success) {
      showToast(`Status verifikasi berhasil disimpan ke Supabase (${verifyStatusInput})`);
    } else {
      showToast(`Status diperbarui. Catatan Supabase: ${verifyRes.error || 'Gagal'}`);
    }
  };

  // Helper to convert URL into iframe-embeddable viewer URL
  const getEmbedViewerUrl = (url: string) => {
    if (!url) return '';
    if (url.includes('drive.google.com/file/d/')) {
      const match = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
      if (match && match[1]) {
        return `https://drive.google.com/file/d/${match[1]}/preview`;
      }
    }
    return url;
  };

  // Open Upload PK Modal
  const handleOpenUploadModal = () => {
    const kec = selectedKecamatan === 'Kota Bontang' ? 'Kecamatan Bontang Utara' : selectedKecamatan;
    const kelList = KECAMATAN_KELURAHAN_MAP[kec] || ['Guntung'];
    const kel = selectedKelurahan && selectedKelurahan !== 'Semua Kelurahan' && selectedKelurahan !== 'Kecamatan (Seluruh Kelurahan)' ? selectedKelurahan : kelList[0];
    setUploadKecamatan(kec);
    setUploadKelurahan(uploadDocForm.pihak_kesatu_type === 'Camat' ? '-' : kel);
    setIsUploadDocModalOpen(true);
  };

  // Submit Upload PK Document
  const handleUploadDocSubmit = async () => {
    if (!uploadDocForm.file_url || !uploadDocForm.file_url.trim()) {
      alert('Mohon masukkan nama / tautan file PDF Perjanjian Kinerja.');
      return;
    }

    setIsSavingDoc(true);
    try {
      const hasNomor = uploadDocForm.has_nomor === 'Ada' && Boolean(uploadDocForm.nomor_dokumen.trim());
      const finalNomor = hasNomor ? uploadDocForm.nomor_dokumen.trim() : '-';

      const isCamatLevel = uploadDocForm.pihak_kesatu_type === 'Camat';
      const effectiveKel = isCamatLevel ? '-' : uploadKelurahan;

      const p1Jabatan = isCamatLevel
        ? `Camat ${uploadKecamatan}`
        : `Lurah ${effectiveKel}`;

      const p2Jabatan = isCamatLevel
        ? 'Wali Kota Bontang'
        : `Camat ${uploadKecamatan}`;

      const entityName = isCamatLevel ? uploadKecamatan : `Kelurahan ${effectiveKel}`;

      const newDoc: DokumenPerjanjianKinerja = {
        id: `PK-${uploadDocForm.tahun}-${(isCamatLevel ? uploadKecamatan : effectiveKel).replace(/\s+/g, '-').toUpperCase()}-${Date.now()}`,
        tahun: uploadDocForm.tahun,
        kecamatan: uploadKecamatan,
        kelurahan: effectiveKel,
        nomor_dokumen: finalNomor,
        judul_dokumen: `Perjanjian Kinerja Tahun ${uploadDocForm.tahun} ${entityName}`,
        tanggal_penetapan: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }),
        pihak_pertama: {
          nama: uploadDocForm.pihak_kesatu_nama.trim() || p1Jabatan,
          jabatan: p1Jabatan,
          nip: uploadDocForm.pihak_kesatu_nip.trim() || '-'
        },
        pihak_kedua: {
          nama: uploadDocForm.pihak_kedua_nama.trim() || (isCamatLevel ? 'Wali Kota Bontang' : `Camat ${uploadKecamatan}`),
          jabatan: p2Jabatan,
          nip: uploadDocForm.pihak_kedua_nip.trim() || '-'
        },
        file_url: uploadDocForm.file_url.trim(),
        file_name: `PK_${(isCamatLevel ? uploadKecamatan : effectiveKel).replace(/\s+/g, '_')}_${uploadDocForm.tahun}_Signed.pdf`,
        file_size: '2.5 MB',
        status_ttd: 'Sudah Ditandatangani',
        uploaded_at: new Date().toISOString()
      };

      const res = await saveDokumenPK(newDoc);

      // Direct insert to Supabase `kinerja_arsip_pk`
      try {
        await supabase
          .from('kinerja_arsip_pk')
          .insert([{
            tingkat_komitmen: uploadDocForm.pihak_kesatu_type,
            kecamatan_nama: uploadKecamatan,
            kelurahan_nama: isCamatLevel ? null : effectiveKel,
            ada_nomor_dokumen: hasNomor,
            nomor_dokumen: hasNomor ? uploadDocForm.nomor_dokumen.trim() : null,
            tahun: Number(uploadDocForm.tahun) || reportingYear(),
            file_url: uploadDocForm.file_url.trim(),
            pihak_kesatu_jabatan: p1Jabatan,
            pihak_kesatu_nama: uploadDocForm.pihak_kesatu_nama.trim() || p1Jabatan,
            pihak_kesatu_nip: uploadDocForm.pihak_kesatu_nip.trim() || null,
            pihak_kedua_jabatan: p2Jabatan,
            pihak_kedua_nama: uploadDocForm.pihak_kedua_nama.trim() || (isCamatLevel ? 'Wali Kota Bontang' : `Camat ${uploadKecamatan}`),
            pihak_kedua_nip: uploadDocForm.pihak_kedua_nip.trim() || null,
            updated_at: new Date().toISOString()
          }]);
      } catch (e) {
        console.warn('kinerja_arsip_pk direct sync notice:', e);
      }

      if (res.success) {
        setDocList(prev => [newDoc, ...prev.filter(d => d.id !== newDoc.id)]);
        setIsUploadDocModalOpen(false);
        showToast('Dokumen PK berhasil disimpan langsung ke database Supabase!');
        setUploadDocForm({
          has_nomor: 'Ada',
          nomor_dokumen: '',
          tahun: reportingYear(),
          file_url: '',
          pihak_kesatu_type: 'Lurah',
          pihak_kesatu_nama: '',
          pihak_kesatu_nip: '',
          pihak_kedua_type: 'Camat',
          pihak_kedua_nama: '',
          pihak_kedua_nip: ''
        });
      } else {
        alert(`Gagal menyimpan ke Supabase: ${res.error || 'Terjadi kendala koneksi'}`);
        showToast(`Gagal menyimpan: ${res.error || 'Terjadi kesalahan'}`);
      }
    } catch (err: any) {
      console.error('Submit error:', err);
      alert(`Terjadi kesalahan: ${err?.message || 'Gagal memproses dokumen'}`);
    } finally {
      setIsSavingDoc(false);
    }
  };

  // Open Edit PK Document Modal
  const handleOpenEditDoc = (doc: DokumenPerjanjianKinerja) => {
    setEditingDoc(doc);
    const hasNomorVal = doc.nomor_dokumen && doc.nomor_dokumen !== '-' && doc.nomor_dokumen !== 'Tidak Ada' ? 'Ada' : 'Tidak Ada';
    const isP1Camat = (doc.pihak_pertama?.jabatan || '').toLowerCase().includes('camat');
    const isP2WaliKota = (doc.pihak_kedua?.jabatan || '').toLowerCase().includes('wali kota') || (doc.pihak_kedua?.jabatan || '').toLowerCase().includes('walikota');

    setEditDocForm({
      id: doc.id,
      has_nomor: hasNomorVal,
      nomor_dokumen: hasNomorVal === 'Ada' ? doc.nomor_dokumen : '',
      tahun: doc.tahun || reportingYear(),
      kecamatan: doc.kecamatan,
      kelurahan: doc.kelurahan,
      file_url: doc.file_url || '',
      pihak_kesatu_type: isP1Camat ? 'Camat' : 'Lurah',
      pihak_kesatu_nama: doc.pihak_pertama?.nama || '',
      pihak_kesatu_nip: doc.pihak_pertama?.nip || '',
      pihak_kedua_type: isP2WaliKota ? 'Wali Kota' : 'Camat',
      pihak_kedua_nama: doc.pihak_kedua?.nama || '',
      pihak_kedua_nip: doc.pihak_kedua?.nip || '',
      status_ttd: doc.status_ttd || 'Sudah Ditandatangani',
      catatan: doc.catatan || ''
    });
    setIsEditDocModalOpen(true);
  };

  // Save Edit PK Document
  const handleSaveEditDoc = async () => {
    if (!editingDoc) return;
    setIsSavingDoc(true);

    try {
      const p1Jabatan = editDocForm.pihak_kesatu_type === 'Lurah'
        ? `Lurah ${editDocForm.kelurahan}`
        : editDocForm.kecamatan;

      const p2Jabatan = editDocForm.pihak_kedua_type === 'Wali Kota'
        ? 'Wali Kota Bontang'
        : editDocForm.kecamatan;

      const finalNomor = editDocForm.has_nomor === 'Ada' && editDocForm.nomor_dokumen.trim()
        ? editDocForm.nomor_dokumen.trim()
        : '-';

      const updatedDoc: DokumenPerjanjianKinerja = {
        id: editDocForm.id || editingDoc.id,
        tahun: Number(editDocForm.tahun) || reportingYear(),
        kecamatan: editDocForm.kecamatan || editingDoc.kecamatan,
        kelurahan: editDocForm.kelurahan || editingDoc.kelurahan,
        nomor_dokumen: finalNomor,
        judul_dokumen: `Perjanjian Kinerja Tahun ${editDocForm.tahun} ${editDocForm.kelurahan}`,
        tanggal_penetapan: editingDoc.tanggal_penetapan || new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }),
        pihak_pertama: {
          nama: editDocForm.pihak_kesatu_nama || '-',
          jabatan: p1Jabatan,
          nip: editDocForm.pihak_kesatu_nip || '-'
        },
        pihak_kedua: {
          nama: editDocForm.pihak_kedua_nama || '-',
          jabatan: p2Jabatan,
          nip: editDocForm.pihak_kedua_nip || '-'
        },
        file_url: editDocForm.file_url,
        file_name: `PK_${editDocForm.kelurahan}_${editDocForm.tahun}_Signed.pdf`,
        file_size: editingDoc.file_size || '2.0 MB',
        status_ttd: editDocForm.status_ttd || 'Sudah Ditandatangani',
        catatan: editDocForm.catatan || '',
        uploaded_at: editingDoc.uploaded_at || new Date().toISOString()
      };

      const res = await saveDokumenPK(updatedDoc);

      // Direct update to Supabase `kinerja_arsip_pk`
      try {
        const hasNomor = editDocForm.has_nomor === 'Ada' && Boolean(finalNomor && finalNomor !== '-');
        const payload = {
          tingkat_komitmen: editDocForm.pihak_kesatu_type,
          kecamatan_nama: editDocForm.kecamatan || editingDoc.kecamatan,
          kelurahan_nama: editDocForm.pihak_kesatu_type === 'Camat' ? null : (editDocForm.kelurahan || editingDoc.kelurahan),
          ada_nomor_dokumen: hasNomor,
          nomor_dokumen: hasNomor ? finalNomor : null,
          tahun: Number(editDocForm.tahun) || reportingYear(),
          file_url: editDocForm.file_url,
          pihak_kesatu_jabatan: p1Jabatan,
          pihak_kesatu_nama: editDocForm.pihak_kesatu_nama || '-',
          pihak_kesatu_nip: editDocForm.pihak_kesatu_nip || null,
          pihak_kedua_jabatan: p2Jabatan,
          pihak_kedua_nama: editDocForm.pihak_kedua_nama || '-',
          pihak_kedua_nip: editDocForm.pihak_kedua_nip || null,
          updated_at: new Date().toISOString()
        };

        const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(updatedDoc.id);
        if (isUUID) {
          await supabase.from('kinerja_arsip_pk').update(payload).eq('id', updatedDoc.id);
        } else {
          await supabase.from('kinerja_arsip_pk').insert([payload]);
        }
      } catch (e) {
        console.warn('kinerja_arsip_pk edit sync notice:', e);
      }

      if (res.success) {
        showToast('Arsip Dokumen Perjanjian Kinerja berhasil diperbarui di Supabase!');
        const updatedList = await fetchDokumenPKList();
        setDocList(updatedList);
        if (selectedDocPreview && selectedDocPreview.id === updatedDoc.id) {
          setSelectedDocPreview(updatedDoc);
        }
        setIsEditDocModalOpen(false);
      } else {
        alert(`Gagal menyimpan ke Supabase: ${res.error || 'Terjadi kesalahan'}`);
        showToast(`Gagal menyimpan ke Supabase: ${res.error || 'Terjadi kesalahan'}`);
      }
    } catch (err: any) {
      console.error('Save edit error:', err);
      alert(`Terjadi kesalahan: ${err?.message || 'Gagal menyimpan perubahan'}`);
    } finally {
      setIsSavingDoc(false);
    }
  };

  // Delete PK Document
  const handleDeleteDoc = async (docId: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus arsip Dokumen Perjanjian Kinerja ini dari database?')) return;
    const res = await deleteDokumenPK(docId);

    // Direct delete from Supabase `kinerja_arsip_pk`
    try {
      await supabase.from('kinerja_arsip_pk').delete().eq('id', docId);
    } catch (e) {
      console.warn('kinerja_arsip_pk delete notice:', e);
    }

    if (res.success) {
      showToast('Arsip Dokumen PK berhasil dihapus dari database!');
      setDocList(prev => prev.filter(d => d.id !== docId));
      if (selectedDocPreview?.id === docId) {
        setSelectedDocPreview(null);
      }
    } else {
      showToast(`Gagal menghapus dari Supabase: ${res.error || 'Terjadi kesalahan'}`);
    }
  };

  // Summary Metrics Calculation for Active View
  const metrics = useMemo(() => {
    const items = activeRecord.items || [];
    const itemBalita = items.find(i => i.id === 'stunting_balita_ditimbang');
    const itemInovasi = items.find(i => i.id === 'stunting_inovasi');
    const itemKrs = items.find(i => i.id === 'stunting_pendampingan_krs');
    const itemSampahEdukasi = items.find(i => i.id === 'sampah_edukasi_pemilahan');
    const itemKurvei = items.find(i => i.id.startsWith('sampah_kurvei'));

    const totalItems = items.length || 1;
    const verifiedCount = items.filter(i => i.status_verifikasi === 'Terverifikasi').length;
    const overallProgress = Math.round((verifiedCount / totalItems) * 100);

    return {
      balita: itemBalita || { id: 'stunting_balita_ditimbang', target: 90, realisasi: 0, pembilang: 0, penyebut: 0, satuan: '%', status_verifikasi: 'Menunggu' as const },
      inovasi: itemInovasi || { id: 'stunting_inovasi', target: 1, realisasi: 0, pembilang: 0, penyebut: 0, satuan: 'Inovasi', status_verifikasi: 'Menunggu' as const },
      krs: itemKrs || { id: 'stunting_pendampingan_krs', target: 100, realisasi: 0, pembilang: 0, penyebut: 0, satuan: '%', status_verifikasi: 'Menunggu' as const },
      sampahEdukasi: itemSampahEdukasi || { id: 'sampah_edukasi_pemilahan', target: 20, realisasi: 0, pembilang: 0, penyebut: 0, satuan: '%', status_verifikasi: 'Menunggu' as const },
      kurvei: itemKurvei || { id: 'sampah_kurvei_kelurahan', target: 14, realisasi: 0, pembilang: 0, penyebut: 0, satuan: 'Kegiatan', status_verifikasi: 'Menunggu' as const },
      overallProgress,
      verifiedCount,
      totalItems
    };
  }, [activeRecord]);

  // 15 Kelurahans Comparison Matrix for Kota-wide overview
  const cityOverviewList = useMemo(() => {
    return ALL_15_KELURAHAN_TEMATIK.map((kelName, idx) => {
      const kecName = getKecamatanOfKelurahan(kelName);
      const key = getKinerjaRecordKey(kecName, kelName, selectedYear, selectedPeriode);
      const rec = db[key];
      const items = rec?.items || createDefaultKinerjaItems(false);

      const balita = items.find(i => i.id === 'stunting_balita_ditimbang')?.realisasi || 0;
      const inovasi = items.find(i => i.id === 'stunting_inovasi')?.realisasi || 0;
      const krs = items.find(i => i.id === 'stunting_pendampingan_krs')?.realisasi || 0;
      const edukasi = items.find(i => i.id === 'sampah_edukasi_pemilahan')?.realisasi || 0;
      const kurvei = items.find(i => i.id.startsWith('sampah_kurvei'))?.realisasi || 0;

      const verifiedDinkes = items.filter(i => i.sasaran === 'Penurunan Prevalensi Stunting' && i.status_verifikasi === 'Terverifikasi').length === 3;
      const verifiedDlh = items.filter(i => i.sasaran === 'Pengelolaan Sampah' && i.status_verifikasi === 'Terverifikasi').length === 2;

      // Average score vs target
      const scoreStunting = Math.min((balita / 90) * 100, 100) * 0.4 + Math.min((inovasi / 1) * 100, 100) * 0.3 + Math.min((krs / 100) * 100, 100) * 0.3;
      const scoreSampah = Math.min((edukasi / 20) * 100, 100) * 0.5 + Math.min((kurvei / 14) * 100, 100) * 0.5;
      const avgScore = +((scoreStunting + scoreSampah) / 2).toFixed(1);

      return {
        no: idx + 1,
        kelurahan: kelName,
        kecamatan: kecName,
        balita,
        inovasi,
        krs,
        edukasi,
        kurvei,
        verifiedDinkes,
        verifiedDlh,
        avgScore,
        isActive: selectedKelurahan === kelName
      };
    }).filter(row => {
      if (!searchTerm) return true;
      return (
        row.kelurahan.toLowerCase().includes(searchTerm.toLowerCase()) ||
        row.kecamatan.toLowerCase().includes(searchTerm.toLowerCase())
      );
    });
  }, [db, selectedKelurahan, searchTerm]);

  return (
    <div className="min-h-screen bg-[#071526] text-white flex flex-col font-sans selection:bg-[#D4AF37] selection:text-[#0A2540] relative overflow-x-hidden">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 bg-[#0A2540] border-2 border-[#D4AF37] text-white px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-3 animate-slideIn">
          <Sparkles className="w-5 h-5 text-[#D4AF37] shrink-0 animate-spin" />
          <span className="text-xs font-bold text-slate-100">{toastMessage}</span>
        </div>
      )}

      {/* Main GovSphere Top Header Navbar */}
      <SimkerdaNavbar />

      {/* Main Split Layout: Left Sidebar + Right Content Area */}
      <div className="flex-1 flex flex-col lg:flex-row w-full max-w-[1600px] mx-auto relative z-10">
        
        {/* ==================================================================== */}
        {/* 🏛️ LEFT SIDEBAR (STICKY NAVIGATION & JURISDICTION FILTERS)          */}
        {/* ==================================================================== */}
        <aside className="w-full lg:w-80 bg-[#071526] border-b lg:border-b-0 lg:border-r border-white/10 px-4 pt-3.5 pb-5 flex flex-col justify-between shrink-0 space-y-3.5 lg:min-h-[calc(100vh-70px)]">
          <div className="space-y-3">
            
            {/* 1. Tombol Back (Teratas) */}
            <div className="pb-0.5">
              <Link
                href="/adpem"
                className="text-[11px] font-bold text-slate-400 hover:text-[#D4AF37] flex items-center gap-1.5 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Kembali ke Portal Adpem</span>
              </Link>
            </div>

            {/* 2. Wilayah Selection Filter */}
            <div className="bg-[#0A2540]/60 p-3.5 rounded-2xl border border-white/10 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black text-[#D4AF37] uppercase tracking-wider flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Filter Wilayah Kerja</span>
                </span>
                <span className="text-[10px] text-slate-400 font-mono">Bontang</span>
              </div>

              {/* Quick Search Wilayah */}
              <div className="space-y-1">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Cari / filter kelurahan..."
                    value={sidebarWilayahSearch}
                    onChange={(e) => {
                      const q = e.target.value;
                      setSidebarWilayahSearch(q);
                      if (q) {
                        const found = ALL_15_KELURAHAN_TEMATIK.find(k => k.toLowerCase().includes(q.toLowerCase()));
                        if (found) {
                          const parentKec = getKecamatanOfKelurahan(found);
                          setSelectedKecamatan(parentKec);
                          setSelectedKelurahan(found);
                        }
                      }
                    }}
                    className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none"
                  />
                  {sidebarWilayahSearch && (
                    <button
                      onClick={() => setSidebarWilayahSearch('')}
                      className="absolute right-2.5 top-2 text-slate-400 hover:text-white text-xs font-bold"
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>

              {/* 1. Dropdown Kecamatan */}
              <div className="space-y-0.5">
                <label className="text-[10px] font-bold text-slate-300 block">Pilih Kecamatan</label>
                <div className="relative">
                  <select
                    value={selectedKecamatan}
                    onChange={(e) => handleKecamatanChange(e.target.value)}
                    className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-2.5 py-1.5 text-xs text-white font-bold focus:outline-none appearance-none cursor-pointer pr-8"
                  >
                    {Object.keys(KECAMATAN_KELURAHAN_MAP).map((kec) => (
                      <option key={kec} value={kec}>
                        🏢 {kec}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-[#D4AF37] absolute right-2.5 top-2.5 pointer-events-none" />
                </div>
              </div>

              {/* 2. Dropdown Kelurahan */}
              <div className="space-y-0.5">
                <label className="text-[10px] font-bold text-slate-300 block">Pilih Kelurahan</label>
                <div className="relative">
                  <select
                    value={selectedKelurahan}
                    onChange={(e) => setSelectedKelurahan(e.target.value)}
                    className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-2.5 py-1.5 text-xs text-white font-bold focus:outline-none appearance-none cursor-pointer pr-8"
                  >
                    <option value="Kecamatan (Seluruh Kelurahan)" className="text-[#D4AF37] font-extrabold">
                      🏢 {selectedKecamatan}
                    </option>
                    <optgroup label={`Kelurahan di ${selectedKecamatan}`}>
                      {(KECAMATAN_KELURAHAN_MAP[selectedKecamatan] || [])
                        .filter(kel => !sidebarWilayahSearch || kel.toLowerCase().includes(sidebarWilayahSearch.toLowerCase()))
                        .map((kel) => (
                          <option key={kel} value={kel}>
                            &bull; Kelurahan {kel}
                          </option>
                        ))}
                    </optgroup>
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-[#D4AF37] absolute right-2.5 top-2.5 pointer-events-none" />
                </div>
              </div>

              {/* 3. Tahun & Periode */}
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
                    value={selectedPeriode}
                    onChange={(e) => setSelectedPeriode(e.target.value as 'Semester I' | 'Semester II')}
                    className="w-full bg-[#071526] border border-white/20 rounded-xl px-2 py-1.5 text-xs text-white font-bold"
                  >
                    <option value="Semester I">Semester I</option>
                    <option value="Semester II">Semester II</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Menu Navigasi Modul (3 Main Tabs) */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block px-1">
                Menu Utama Modul
              </span>

              {/* Tab 1: Dashboard */}
              <button
                onClick={() => setActiveMenu('dashboard')}
                className={`w-full p-3 rounded-xl text-xs font-black text-left flex items-center justify-between transition-all cursor-pointer ${
                  activeMenu === 'dashboard'
                    ? 'bg-[#D4AF37] text-[#0A2540] shadow-xl shadow-[#D4AF37]/20 font-extrabold scale-[1.02]'
                    : 'bg-[#0A2540] text-slate-300 hover:bg-[#0A2540]/80 hover:text-white border border-white/5'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <BarChart3 className="w-4 h-4" />
                  <span>Dashboard Kinerja Tematik</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 opacity-70" />
              </button>

              {/* Tab 2: Matriks Perjanjian Kinerja */}
              <button
                onClick={() => setActiveMenu('matriks')}
                className={`w-full p-3 rounded-xl text-xs font-black text-left flex items-center justify-between transition-all cursor-pointer ${
                  activeMenu === 'matriks'
                    ? 'bg-[#D4AF37] text-[#0A2540] shadow-xl shadow-[#D4AF37]/20 font-extrabold scale-[1.02]'
                    : 'bg-[#0A2540] text-slate-300 hover:bg-[#0A2540]/80 hover:text-white border border-white/5'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Matriks Perjanjian Kinerja</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 opacity-70" />
              </button>

              {/* Tab 3: Dokumen Perjanjian Kinerja */}
              <button
                onClick={() => setActiveMenu('dokumen')}
                className={`w-full p-3 rounded-xl text-xs font-black text-left flex items-center justify-between transition-all cursor-pointer ${
                  activeMenu === 'dokumen'
                    ? 'bg-[#D4AF37] text-[#0A2540] shadow-xl shadow-[#D4AF37]/20 font-extrabold scale-[1.02]'
                    : 'bg-[#0A2540] text-slate-300 hover:bg-[#0A2540]/80 hover:text-white border border-white/5'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <FileCheck2 className="w-4 h-4" />
                  <span>Dokumen Perjanjian Kinerja</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 opacity-70" />
              </button>
            </div>

          </div>

          {/* Sidebar Footer Info */}
          <div className="pt-3 border-t border-white/10 text-center text-[10px] text-slate-500">
            <p>Bagian Administrasi Pemerintahan</p>
            <p>Setda Kota Bontang &copy; {reportingYear()}</p>
          </div>
        </aside>

        {/* ==================================================================== */}
        {/* 📊 MAIN CONTENT VIEWPORT                                             */}
        {/* ==================================================================== */}
        <main className="flex-1 bg-[#050E18] p-5 sm:p-7 lg:p-8 space-y-6 overflow-y-auto min-w-0">

          {/* Top Bar Banner with Active Jurisdiction Header */}
          <div className="bg-[#0A2540] p-5 sm:p-6 rounded-3xl border border-[#D4AF37]/30 shadow-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#D4AF37] to-amber-600 text-[#0A2540] font-black text-xl flex items-center justify-center shadow-lg shrink-0">
                {activeMenu === 'dashboard' ? '📊' : activeMenu === 'matriks' ? '📋' : <FileCheck2 className="w-6 h-6 text-[#0A2540]" />}
              </div>
              <div>
                {activeMenu !== 'dokumen' && (
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] uppercase font-mono tracking-wider text-[#D4AF37] font-bold">
                      {selectedKecamatan} &bull; {selectedKelurahan}
                    </span>
                    <span className="px-2 py-0.5 bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-[10px] font-extrabold rounded-md">
                      TA {selectedYear} &bull; {selectedPeriode}
                    </span>
                  </div>
                )}
                <h2 className="text-lg sm:text-xl font-extrabold text-white mt-0.5">
                  {activeMenu === 'dashboard'
                    ? `Dashboard Monitoring Kinerja: ${selectedKelurahan}`
                    : activeMenu === 'matriks'
                    ? `Matriks Evaluasi Perjanjian Kinerja: ${selectedKelurahan}`
                    : `Arsip Digital Dokumen Perjanjian Kinerja (PK)`}
                </h2>
                {activeMenu === 'dokumen' && (
                  <p className="text-xs text-slate-300 mt-1">
                    Dokumen Perjanjian Kinerja formal yang ditandatangani antara Lurah, Camat, dan Wali Kota Bontang.
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              {activeMenu === 'matriks' && (
                <div className="px-3 py-1.5 bg-[#071526] border border-white/10 rounded-xl text-xs font-bold text-slate-300 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Verifikasi: {metrics.verifiedCount} / {metrics.totalItems} Indikator</span>
                </div>
              )}

              {activeMenu === 'dokumen' && (
                <div className="flex items-center gap-3 flex-wrap">
                  {/* Dropdown Pemilihan Tahun Perjanjian Kinerja */}
                  <div className="flex items-center gap-2 bg-[#071526] px-3.5 py-2.5 rounded-2xl border border-white/10 shrink-0">
                    <span className="text-xs font-bold text-slate-300">Tahun:</span>
                    <select
                      value={docYearFilter}
                      onChange={(e) => setDocYearFilter(Number(e.target.value))}
                      className="bg-[#0A2540] border border-white/20 focus:border-[#D4AF37] rounded-xl px-2.5 py-1 text-xs text-white font-bold focus:outline-none cursor-pointer"
                    >
                      {getAvailableYearsUntilCurrent(2020).map((year) => (
                        <option key={year} value={year}>Tahun {year}</option>
                      ))}
                      <option value={0}>Semua Tahun</option>
                    </select>
                  </div>

                  {userRoleInfo.isSuper && (
                    <button
                      onClick={handleOpenUploadModal}
                      className="px-4 py-2.5 bg-[#D4AF37] hover:bg-amber-400 text-[#0A2540] font-black text-xs rounded-2xl shadow-lg flex items-center gap-2 cursor-pointer transition-all hover:scale-105 shrink-0"
                    >
                      <Upload className="w-4 h-4" />
                      <span>Unggah Dokumen Perjanjian Kinerja</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* ================================================================== */}
          {/* TAB 1: DASHBOARD KINERJA TEMATIK VIEW                              */}
          {/* ================================================================== */}
          {activeMenu === 'dashboard' && (
            <div className="space-y-6">

              {/* 5 KPI Cards Section */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                
                {/* 1. Balita Ditimbang */}
                <div className="bg-[#0A2540] p-5 rounded-3xl border border-white/10 shadow-xl space-y-3 relative overflow-hidden group hover:border-[#D4AF37]/50 transition-all">
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <span className="px-2.5 py-0.5 bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[9px] font-black rounded-md uppercase">
                        Stunting &bull; Dinkes
                      </span>
                      <h4 className="text-xs font-extrabold text-slate-200">1. Balita Ditimbang (D/S)</h4>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400">
                      <HeartPulse className="w-5 h-5" />
                    </div>
                  </div>

                  <div className="flex items-baseline justify-between pt-1">
                    <span className="text-2xl font-black text-white">{metrics.balita.realisasi}%</span>
                    <span className="text-xs font-bold text-slate-400">Target: {metrics.balita.target}%</span>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full bg-[#071526] h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-blue-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(metrics.balita.realisasi, 100)}%` }}
                    />
                  </div>

                  <div className="flex justify-between text-[11px] text-slate-400 border-t border-white/5 pt-2">
                    <span>Pembilang: <b className="text-white">{metrics.balita.pembilang}</b></span>
                    <span>Penyebut: <b className="text-white">{metrics.balita.penyebut}</b></span>
                  </div>
                </div>

                {/* 2. Inovasi Stunting */}
                <div className="bg-[#0A2540] p-5 rounded-3xl border border-white/10 shadow-xl space-y-3 relative overflow-hidden group hover:border-[#D4AF37]/50 transition-all">
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <span className="px-2.5 py-0.5 bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[9px] font-black rounded-md uppercase">
                        Stunting &bull; Dinkes
                      </span>
                      <h4 className="text-xs font-extrabold text-slate-200">2. Inovasi Stunting</h4>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                      <Sparkles className="w-5 h-5" />
                    </div>
                  </div>

                  <div className="flex items-baseline justify-between pt-1">
                    <span className="text-2xl font-black text-[#D4AF37]">{metrics.inovasi.realisasi} Inovasi</span>
                    <span className="text-xs font-bold text-slate-400">Target: {metrics.inovasi.target} Inovasi</span>
                  </div>

                  <div className="w-full bg-[#071526] h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-[#D4AF37] h-full rounded-full transition-all duration-500"
                      style={{ width: `${metrics.inovasi.realisasi >= 1 ? 100 : 0}%` }}
                    />
                  </div>

                  <div className="flex justify-between text-[11px] text-slate-400 border-t border-white/5 pt-2">
                    <span>Status Program:</span>
                    <span className="text-emerald-400 font-bold">1 Inovasi Aktif (DASHAT)</span>
                  </div>
                </div>

                {/* 3. Pendampingan Keluarga Berisiko */}
                <div className="bg-[#0A2540] p-5 rounded-3xl border border-white/10 shadow-xl space-y-3 relative overflow-hidden group hover:border-[#D4AF37]/50 transition-all">
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <span className="px-2.5 py-0.5 bg-pink-500/20 text-pink-300 border border-pink-500/30 text-[9px] font-black rounded-md uppercase">
                        Stunting &bull; Dinkes
                      </span>
                      <h4 className="text-xs font-extrabold text-slate-200">3. Pendampingan KRS</h4>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-pink-500/10 border border-pink-500/30 flex items-center justify-center text-pink-400">
                      <Users className="w-5 h-5" />
                    </div>
                  </div>

                  <div className="flex items-baseline justify-between pt-1">
                    <span className="text-2xl font-black text-white">{metrics.krs.realisasi}%</span>
                    <span className="text-xs font-bold text-slate-400">Target: {metrics.krs.target}%</span>
                  </div>

                  <div className="w-full bg-[#071526] h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-pink-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(metrics.krs.realisasi, 100)}%` }}
                    />
                  </div>

                  <div className="flex justify-between text-[11px] text-slate-400 border-t border-white/5 pt-2">
                    <span>Didampingi: <b className="text-white">{metrics.krs.pembilang} KK</b></span>
                    <span>Total KRS: <b className="text-white">{metrics.krs.penyebut} KK</b></span>
                  </div>
                </div>

                {/* 4. Edukasi Pemilahan Sampah */}
                <div className="bg-[#0A2540] p-5 rounded-3xl border border-white/10 shadow-xl space-y-3 relative overflow-hidden group hover:border-[#D4AF37]/50 transition-all">
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <span className="px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[9px] font-black rounded-md uppercase">
                        Sampah &bull; DLH
                      </span>
                      <h4 className="text-xs font-extrabold text-slate-200">4. Edukasi Pilah Sampah</h4>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                      <Trash className="w-5 h-5" />
                    </div>
                  </div>

                  <div className="flex items-baseline justify-between pt-1">
                    <span className="text-2xl font-black text-emerald-400">{metrics.sampahEdukasi.realisasi}%</span>
                    <span className="text-xs font-bold text-slate-400">Target: {metrics.sampahEdukasi.target}%</span>
                  </div>

                  <div className="w-full bg-[#071526] h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${Math.min((metrics.sampahEdukasi.realisasi / 20) * 100, 100)}%` }}
                    />
                  </div>

                  <div className="flex justify-between text-[11px] text-slate-400 border-t border-white/5 pt-2">
                    <span>Teredukasi: <b className="text-white">{metrics.sampahEdukasi.pembilang} Jiwa</b></span>
                    <span>Total Target: <b className="text-white">{metrics.sampahEdukasi.penyebut} Jiwa</b></span>
                  </div>
                </div>

                {/* 5. Pelaksanaan Kurvei / Kerja Bakti */}
                <div className="bg-[#0A2540] p-5 rounded-3xl border border-white/10 shadow-xl space-y-3 relative overflow-hidden group hover:border-[#D4AF37]/50 transition-all md:col-span-2 lg:col-span-2">
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <span className="px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[9px] font-black rounded-md uppercase">
                        Sampah &bull; DLH
                      </span>
                      <h4 className="text-xs font-extrabold text-slate-200">
                        5. Pelaksanaan Kurvei / Kerja Bakti Lingkungan
                      </h4>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                      <Building2 className="w-5 h-5" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    <div>
                      <div className="flex items-baseline justify-between">
                        <span className="text-2xl font-black text-white">{metrics.kurvei.pembilang}</span>
                        <span className="text-xs font-bold text-slate-400">
                          Target: {metrics.kurvei.target} {metrics.kurvei.satuan}
                        </span>
                      </div>
                      <div className="w-full bg-[#071526] h-2 rounded-full overflow-hidden mt-2">
                        <div
                          className="bg-teal-400 h-full rounded-full transition-all duration-500"
                          style={{ width: `${Math.min((metrics.kurvei.pembilang / metrics.kurvei.target) * 100, 100)}%` }}
                        />
                      </div>
                    </div>

                    <div className="bg-[#071526] p-3 rounded-2xl border border-white/5 flex items-center justify-between text-xs">
                      <div>
                        <span className="text-slate-400 block text-[10px]">Capaian Akumulasi:</span>
                        <span className="text-emerald-400 font-extrabold text-sm">
                          {((metrics.kurvei.pembilang / (metrics.kurvei.target || 1)) * 100).toFixed(1)}% Terpenuhi
                        </span>
                      </div>
                      <span className="px-2 py-1 bg-emerald-500/20 text-emerald-300 font-black text-[10px] rounded-md">
                        2x / Bulan
                      </span>
                    </div>
                  </div>
                </div>

              </div>

              {/* 15 Kelurahan Se-Kota Bontang Mini Table & Progress Grid */}
              <div className="bg-[#0A2540] p-6 rounded-3xl border border-white/10 shadow-xl space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
                  <div>
                    <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                      <span>📊 Matriks Keterisian &amp; Capaian 15 Kelurahan se-Kota Bontang</span>
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Monitoring real-time komparasi capaian indikator Stunting dan Pengelolaan Sampah
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                      <input
                        type="text"
                        placeholder="Cari nama kelurahan..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none w-56"
                      />
                    </div>
                  </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-white/10 text-slate-400 font-bold bg-[#071526]/80">
                        <th className="p-3">No</th>
                        <th className="p-3">Kelurahan</th>
                        <th className="p-3">Kecamatan</th>
                        <th className="p-3 text-center">Balita Ditimbang (Target 90%)</th>
                        <th className="p-3 text-center">Inovasi Stunting (Target 1)</th>
                        <th className="p-3 text-center">Pendampingan KRS (Target 100%)</th>
                        <th className="p-3 text-center">Edukasi Sampah (Target 20%)</th>
                        <th className="p-3 text-center">Kurvei (Target 14 Keg)</th>
                        <th className="p-3 text-center">Verifikasi Dinkes</th>
                        <th className="p-3 text-center">Verifikasi DLH</th>
                        <th className="p-3 text-center">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {cityOverviewList.map((row) => (
                        <tr
                          key={row.kelurahan}
                          className={`transition-colors hover:bg-white/5 ${
                            row.isActive ? 'bg-[#D4AF37]/15 border-l-4 border-l-[#D4AF37]' : ''
                          }`}
                        >
                          <td className="p-3 font-mono text-slate-400">{row.no}</td>
                          <td className="p-3 font-bold text-white flex items-center gap-1.5">
                            <span>{row.kelurahan}</span>
                            {row.isActive && (
                              <span className="px-1.5 py-0.5 bg-[#D4AF37] text-[#0A2540] text-[9px] font-black rounded">
                                AKTIF
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-slate-400">{row.kecamatan.replace('Kecamatan ', '')}</td>
                          <td className="p-3 text-center font-bold text-blue-400">
                            {row.balita}%
                          </td>
                          <td className="p-3 text-center font-bold text-amber-300">
                            {row.inovasi} Inovasi
                          </td>
                          <td className="p-3 text-center font-bold text-pink-400">
                            {row.krs}%
                          </td>
                          <td className="p-3 text-center font-bold text-emerald-400">
                            {row.edukasi}%
                          </td>
                          <td className="p-3 text-center font-bold text-white">
                            {row.kurvei} Keg
                          </td>
                          <td className="p-3 text-center">
                            {row.verifiedDinkes ? (
                              <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold rounded-md">
                                Valid
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold rounded-md">
                                Menunggu
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-center">
                            {row.verifiedDlh ? (
                              <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold rounded-md">
                                Valid
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold rounded-md">
                                Menunggu
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-center">
                            <button
                              onClick={() => {
                                setSelectedKecamatan(row.kecamatan);
                                setSelectedKelurahan(row.kelurahan);
                                setActiveMenu('matriks');
                              }}
                              className="px-2.5 py-1 bg-slate-800 hover:bg-[#D4AF37] hover:text-[#0A2540] text-slate-300 text-[10px] font-bold rounded-lg transition-colors cursor-pointer"
                            >
                              Buka Matriks &rarr;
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

          {/* ================================================================== */}
          {/* TAB 2: MATRIKS PERJANJIAN KINERJA (10 COLUMNS FULL TABLE)          */}
          {/* ================================================================== */}
          {activeMenu === 'matriks' && (
            <div className="space-y-6">

              {/* Matriks Control Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0A2540] p-4 rounded-2xl border border-white/10">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-400">Filter Urusan:</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setFilterOpdTab('ALL')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        filterOpdTab === 'ALL'
                          ? 'bg-[#D4AF37] text-[#0A2540] font-black'
                          : 'bg-[#071526] text-slate-300 hover:text-white'
                      }`}
                    >
                      Semua Urusan
                    </button>
                    <button
                      onClick={() => setFilterOpdTab('DINKES')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        filterOpdTab === 'DINKES'
                          ? 'bg-blue-600 text-white font-black'
                          : 'bg-[#071526] text-slate-300 hover:text-white'
                      }`}
                    >
                      Dinas Kesehatan (Stunting)
                    </button>
                    <button
                      onClick={() => setFilterOpdTab('DLH')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        filterOpdTab === 'DLH'
                          ? 'bg-emerald-600 text-white font-black'
                          : 'bg-[#071526] text-slate-300 hover:text-white'
                      }`}
                    >
                      Dinas Lingkungan Hidup (Sampah)
                    </button>
                  </div>
                </div>

                <div className="text-xs text-slate-400">
                  Total Indikator: <b className="text-white">{activeRecord.items.length} Sasaran Kinerja</b>
                </div>
              </div>

              {/* 10-Column Matriks Table */}
              <div className="bg-[#0A2540] rounded-3xl border border-[#D4AF37]/30 shadow-2xl overflow-hidden">
                <div className="p-5 border-b border-white/10 bg-gradient-to-r from-[#0A2540] via-[#071526] to-[#0A2540] flex items-center justify-between">
                  <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-[#D4AF37]" />
                    <span>Tabel Matriks Perjanjian Kinerja &bull; {selectedKelurahan}</span>
                  </h3>
                  <span className="text-xs text-slate-400 font-mono">
                    Struktur Resmi 10 Kolom Evaluasi
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse min-w-[1000px]">
                    <thead>
                      <tr className="border-b border-white/15 text-slate-300 font-extrabold bg-[#071526]">
                        <th className="p-3.5 text-center w-12">No</th>
                        <th className="p-3.5 text-center w-16">Aksi</th>
                        <th className="p-3.5 w-44">Sasaran Strategis</th>
                        <th className="p-3.5 w-56">Kegiatan</th>
                        <th className="p-3.5 w-60">Indikator Kinerja</th>
                        <th className="p-3.5 text-center w-20">Target</th>
                        <th className="p-3.5 text-center w-24">Satuan</th>
                        <th className="p-3.5 text-center w-24">Pembilang</th>
                        <th className="p-3.5 text-center w-24">Penyebut</th>
                        <th className="p-3.5 text-center w-24">Realisasi</th>
                        <th className="p-3.5 w-40">Data Dukung</th>
                        <th className="p-3.5 text-center w-32">Status Verifikasi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {activeRecord.items
                        .filter(item => {
                          if (filterOpdTab === 'DINKES') return item.sasaran === 'Penurunan Prevalensi Stunting';
                          if (filterOpdTab === 'DLH') return item.sasaran === 'Pengelolaan Sampah';
                          return true;
                        })
                        .map((item, idx) => {
                          const isStunting = item.sasaran === 'Penurunan Prevalensi Stunting';
                          const canEdit = canUserEditItem(item);
                          const canVerify = canUserVerifyItem(item);

                          return (
                            <tr key={item.id} className="hover:bg-white/5 transition-colors">
                              {/* 1. No */}
                              <td className="p-3.5 text-center font-mono text-slate-400">{idx + 1}</td>

                              {/* 2. Aksi (Pencil Edit Button) */}
                              <td className="p-3.5 text-center">
                                {canEdit ? (
                                  <button
                                    onClick={() => handleOpenEdit(item)}
                                    title="Edit Pembilang, Penyebut, dan Data Dukung"
                                    className="p-2 bg-[#D4AF37]/20 hover:bg-[#D4AF37] text-[#D4AF37] hover:text-[#0A2540] rounded-xl border border-[#D4AF37]/40 transition-all cursor-pointer shadow-sm hover:scale-110"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                ) : (
                                  <button
                                    disabled
                                    title="Akses edit terbatas pada wilayah/dinas terkait"
                                    className="p-2 bg-slate-800 text-slate-600 rounded-xl cursor-not-allowed"
                                  >
                                    <Lock className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </td>

                              {/* 3. Sasaran */}
                              <td className="p-3.5">
                                <span className={`px-2 py-1 rounded-lg text-[10px] font-black uppercase inline-block ${
                                  isStunting
                                    ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                }`}>
                                  {item.sasaran}
                                </span>
                                <span className="text-[10px] text-slate-400 block mt-1">
                                  {item.opd_penanggung_jawab}
                                </span>
                              </td>

                              {/* 4. Kegiatan */}
                              <td className="p-3.5 text-slate-200 font-medium leading-snug">
                                {item.kegiatan}
                              </td>

                              {/* 5. Indikator */}
                              <td className="p-3.5 text-white font-bold leading-snug">
                                {item.indikator}
                              </td>

                              {/* 6. Target */}
                              <td className="p-3.5 text-center font-black text-[#D4AF37] text-sm">
                                {item.target}
                              </td>

                              {/* 7. Satuan */}
                              <td className="p-3.5 text-center text-slate-400 font-medium">
                                {item.satuan}
                              </td>

                              {/* 8. Pembilang */}
                              <td className="p-3.5 text-center font-mono text-white font-bold bg-[#071526]/50">
                                {item.pembilang.toLocaleString('id-ID')}
                              </td>

                              {/* 9. Penyebut */}
                              <td className="p-3.5 text-center font-mono text-slate-300 font-bold bg-[#071526]/50">
                                {item.penyebut.toLocaleString('id-ID')}
                              </td>

                              {/* 10. Realisasi */}
                              <td className="p-3.5 text-center font-mono font-black text-sm">
                                <span className={
                                  item.realisasi >= item.target
                                    ? 'text-emerald-400'
                                    : 'text-amber-400'
                                }>
                                  {item.realisasi}{item.satuan === '%' ? '%' : ''}
                                </span>
                              </td>

                              {/* 11. Data Dukung */}
                              <td className="p-3.5">
                                {item.data_dukung_url ? (
                                  <a
                                    href={item.data_dukung_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="px-2.5 py-1.5 bg-[#071526] hover:bg-[#D4AF37]/20 border border-white/10 hover:border-[#D4AF37]/50 text-blue-300 hover:text-amber-200 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition-all max-w-[160px] truncate"
                                    title={item.data_dukung_nama || 'Buka Data Dukung'}
                                  >
                                    <Paperclip className="w-3.5 h-3.5 shrink-0 text-[#D4AF37]" />
                                    <span className="truncate">{item.data_dukung_nama || 'Berkas Dukung'}</span>
                                    <ExternalLink className="w-3 h-3 shrink-0 opacity-70" />
                                  </a>
                                ) : (
                                  <span className="text-[10px] text-slate-500 italic">Belum ada berkas</span>
                                )}
                              </td>

                              {/* 12. Status Verifikasi (Toggle for Super/OPD, Readonly Badge for Wilayah) */}
                              <td className="p-3.5 text-center">
                                {canVerify ? (
                                  <button
                                    onClick={() => handleOpenVerify(item)}
                                    title="Klik untuk mengubah status verifikasi & catatan reviu"
                                    className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase flex items-center justify-center gap-1 mx-auto transition-all cursor-pointer hover:scale-105 shadow-md ${
                                      item.status_verifikasi === 'Terverifikasi'
                                        ? 'bg-emerald-500 text-[#0A2540] hover:bg-emerald-400'
                                        : 'bg-amber-500/30 text-amber-300 border border-amber-500/50 hover:bg-amber-500 hover:text-[#0A2540]'
                                    }`}
                                  >
                                    {item.status_verifikasi === 'Terverifikasi' ? (
                                      <>
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        <span>Terverifikasi</span>
                                      </>
                                    ) : (
                                      <>
                                        <Clock className="w-3.5 h-3.5" />
                                        <span>Menunggu</span>
                                      </>
                                    )}
                                  </button>
                                ) : (
                                  <span className={`px-2.5 py-1 rounded-xl text-[10px] font-extrabold uppercase inline-flex items-center gap-1 select-none ${
                                    item.status_verifikasi === 'Terverifikasi'
                                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                  }`}>
                                    {item.status_verifikasi === 'Terverifikasi' ? (
                                      <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                                    ) : (
                                      <Clock className="w-3 h-3 text-amber-400" />
                                    )}
                                    <span>{item.status_verifikasi}</span>
                                  </span>
                                )}

                                {item.verifikator_name && (
                                  <span className="text-[8.5px] text-slate-400 block mt-1 truncate max-w-[110px] mx-auto">
                                    oleh: {item.verifikator_name.split(' ')[0]}
                                  </span>
                                )}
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

          {/* ================================================================== */}
          {/* TAB 3: DOKUMEN PERJANJIAN KINERJA (DIGITAL PK REPOSITORY)          */}
          {/* ================================================================== */}
          {activeMenu === 'dokumen' && (
            <div className="space-y-6">

              {/* PK Documents Grid */}
              {docList.filter(d => docYearFilter === 0 || d.tahun === docYearFilter).length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {docList
                    .filter(d => docYearFilter === 0 || d.tahun === docYearFilter)
                    .map((doc) => (
                      <div
                        key={doc.id}
                        className="bg-[#0A2540] p-6 rounded-3xl border border-white/10 hover:border-[#D4AF37]/60 shadow-xl space-y-4 flex flex-col justify-between transition-all group hover:-translate-y-1"
                      >
                        <div className="space-y-3">
                          <div className="flex justify-between items-start">
                            <span className="px-2.5 py-0.5 bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/40 text-[10px] font-black rounded-lg uppercase">
                              Tahun {doc.tahun}
                            </span>
                            <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold rounded-md flex items-center gap-1">
                              <Check className="w-3 h-3" />
                              <span>{doc.status_ttd}</span>
                            </span>
                          </div>

                          <div>
                            <h4 className="text-sm font-black text-white group-hover:text-[#D4AF37] transition-colors leading-snug">
                              {doc.judul_dokumen}
                            </h4>
                            <p className="text-[11px] font-mono text-slate-400 mt-1">
                              Nomor: {doc.nomor_dokumen}
                            </p>
                          </div>

                          <div className="bg-[#071526] p-3 rounded-2xl border border-white/5 space-y-2 text-xs">
                            <div className="border-b border-white/5 pb-1.5">
                              <span className="text-[10px] text-slate-400 block">Pihak Pertama (Pembuat Komitmen):</span>
                              <p className="font-bold text-white mt-0.5">{doc.pihak_pertama.nama}</p>
                              <p className="text-[10px] text-slate-400">{doc.pihak_pertama.jabatan}</p>
                            </div>
                            <div>
                              <span className="text-[10px] text-slate-400 block">Pihak Kedua (Penerima Komitmen):</span>
                              <p className="font-bold text-amber-300 mt-0.5">{doc.pihak_kedua.nama}</p>
                              <p className="text-[10px] text-slate-400">{doc.pihak_kedua.jabatan}</p>
                            </div>
                          </div>
                        </div>

                        {/* Card Action Buttons: 2 Utama Berdampingan + Edit & Hapus untuk Super Admin */}
                        <div className="pt-3 border-t border-white/10 space-y-2">
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              onClick={() => setSelectedDocPreview(doc)}
                              className="px-3 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-black text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-md"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Preview PK</span>
                            </button>

                            <a
                              href={doc.file_url || '#'}
                              target="_blank"
                              rel="noopener noreferrer"
                              download
                              className="px-3 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-md"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Unduh PK</span>
                            </a>
                          </div>

                          {/* Tombol Manajemen Khusus Super Admin */}
                          {userRoleInfo.isSuper && (
                            <div className="flex items-center justify-end gap-2 pt-1 border-t border-white/5">
                              <button
                                onClick={() => handleOpenEditDoc(doc)}
                                title="Edit Arsip Dokumen PK"
                                className="px-3 py-1.5 bg-amber-500/20 hover:bg-[#D4AF37] text-amber-300 hover:text-[#0A2540] border border-amber-500/40 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Edit PK</span>
                              </button>

                              <button
                                onClick={() => handleDeleteDoc(doc.id)}
                                title="Hapus Dokumen PK"
                                className="px-3 py-1.5 bg-rose-500/20 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/40 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                              >
                                <Trash className="w-3.5 h-3.5" />
                                <span>Hapus</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              ) : (
                <div className="bg-[#0A2540] border border-white/10 rounded-3xl p-12 text-center space-y-4 shadow-xl">
                  <div className="w-16 h-16 rounded-3xl bg-[#071526] border border-white/10 flex items-center justify-center text-slate-400 mx-auto">
                    <FileCheck2 className="w-8 h-8 opacity-60" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-base font-extrabold text-white">
                      Belum Ada Berkas Dokumen PK
                    </h4>
                    <p className="text-xs text-slate-400 max-w-md mx-auto">
                      Belum ada arsip dokumen Perjanjian Kinerja resmi yang diunggah untuk {docYearFilter ? `Tahun ${docYearFilter}` : 'filter ini'}.
                    </p>
                  </div>
                  {userRoleInfo.isSuper && (
                    <button
                      onClick={handleOpenUploadModal}
                      className="px-5 py-2.5 bg-[#D4AF37] hover:bg-amber-400 text-[#0A2540] font-extrabold text-xs rounded-xl shadow-lg inline-flex items-center gap-2 cursor-pointer transition-all hover:scale-105"
                    >
                      <Upload className="w-4 h-4" />
                      <span>Unggah Dokumen PK Baru</span>
                    </button>
                  )}
                </div>
              )}

            </div>
          )}

        </main>
      </div>

      {/* ==================================================================== */}
      {/* 🛠️ MODAL EDIT CAPAIAN, PEMBILANG & DATA DUKUNG                       */}
      {/* ==================================================================== */}
      {isEditModalOpen && editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
          <div className="bg-[#0A2540] border-2 border-[#D4AF37] w-full max-w-2xl rounded-3xl p-6 shadow-2xl space-y-6 relative max-h-[90vh] overflow-y-auto">
            
            {/* Modal Header */}
            <div className="flex justify-between items-start border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#D4AF37]/20 border border-[#D4AF37] flex items-center justify-center text-[#D4AF37] shrink-0">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-black text-[#D4AF37] uppercase tracking-wider block">
                    Form Input Realisasi &bull; {selectedKelurahan}
                  </span>
                  <h3 className="text-base font-extrabold text-white">
                    {editingItem.indikator}
                  </h3>
                </div>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Read-Only References */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-[#071526] p-4 rounded-2xl border border-white/5 text-xs">
              <div>
                <span className="text-slate-400 block text-[10px]">Sasaran:</span>
                <span className="font-bold text-white">{editingItem.sasaran}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Target Kinerja:</span>
                <span className="font-black text-[#D4AF37]">{editingItem.target} {editingItem.satuan}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">OPD Pengampu:</span>
                <span className="font-bold text-blue-300">{editingItem.opd_penanggung_jawab}</span>
              </div>
            </div>

            {/* Input Form Fields */}
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-200 block mb-1.5">
                    Angka Pembilang (Realisasi Capaian Riil)
                  </label>
                  <input
                    type="number"
                    value={editForm.pembilang || ''}
                    onChange={(e) => {
                      const p = Number(e.target.value);
                      const peny = editForm.penyebut;
                      let r = p;
                      if (peny > 0 && editingItem.satuan === '%') {
                        r = +((p / peny) * 100).toFixed(2);
                      }
                      setEditForm({ ...editForm, pembilang: p, realisasi: r });
                    }}
                    placeholder="Contoh: 855"
                    className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-4 py-2.5 text-xs text-white font-bold focus:outline-none"
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">
                    Jumlah capaian riil di lapangan (misal: jumlah balita yang ditimbang)
                  </span>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-200 block mb-1.5">
                    Angka Penyebut (Total Populasi Sasaran)
                  </label>
                  <input
                    type="number"
                    value={editForm.penyebut || ''}
                    onChange={(e) => {
                      const peny = Number(e.target.value);
                      const p = editForm.pembilang;
                      let r = p;
                      if (peny > 0 && editingItem.satuan === '%') {
                        r = +((p / peny) * 100).toFixed(2);
                      }
                      setEditForm({ ...editForm, penyebut: peny, realisasi: r });
                    }}
                    placeholder="Contoh: 920"
                    className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-4 py-2.5 text-xs text-white font-bold focus:outline-none"
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">
                    Total target sasaran di kelurahan
                  </span>
                </div>
              </div>

              {/* Hasil Kalkulasi Persentase */}
              <div className="bg-[#071526] p-3.5 rounded-2xl border border-white/10 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-300">Hasil Kalkulasi Capaian:</span>
                <span className="text-base font-black text-emerald-400">
                  {editForm.realisasi} {editingItem.satuan === '%' ? '%' : editingItem.satuan}
                </span>
              </div>

              {/* Catatan Kinerja */}
              <div>
                <label className="text-xs font-bold text-slate-200 block mb-1.5">
                  Catatan Kinerja &amp; Tindak Lanjut Wilayah
                </label>
                <textarea
                  rows={2}
                  value={editForm.catatan_kinerja}
                  onChange={(e) => setEditForm({ ...editForm, catatan_kinerja: e.target.value })}
                  placeholder="Keterangan pelaksanaan program, kendala lapangan, sweeping posyandu..."
                  className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl p-3 text-xs text-white focus:outline-none"
                />
              </div>

              {/* Data Dukung Attachment */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-200 block mb-1.5">
                    Nama Dokumen Data Dukung
                  </label>
                  <input
                    type="text"
                    value={editForm.data_dukung_nama}
                    onChange={(e) => setEditForm({ ...editForm, data_dukung_nama: e.target.value })}
                    placeholder="Contoh: Laporan_ePPGBM_Januari.pdf"
                    className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-200 block mb-1.5">
                    Link / URL Berkas (Google Drive / Storage)
                  </label>
                  <input
                    type="url"
                    value={editForm.data_dukung_url}
                    onChange={(e) => setEditForm({ ...editForm, data_dukung_url: e.target.value })}
                    placeholder="https://drive.google.com/file/..."
                    className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none"
                  />
                </div>
              </div>

              {/* If Authorized (Super Admin / OPD): Can update Verification Status directly */}
              {canUserVerifyItem(editingItem) && (
                <div className="pt-3 border-t border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-[#D4AF37] uppercase tracking-wider block">
                      Status Verifikasi (Hak Akses Reviu Aktif)
                    </label>
                    <select
                      value={editForm.status_verifikasi}
                      onChange={(e) => setEditForm({ ...editForm, status_verifikasi: e.target.value as any })}
                      className="bg-[#071526] border border-[#D4AF37] rounded-xl px-3 py-1.5 text-xs text-white font-bold"
                    >
                      <option value="Terverifikasi">Terverifikasi (Valid)</option>
                      <option value="Menunggu">Menunggu Verifikasi</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    value={editForm.catatan_verifikasi}
                    onChange={(e) => setEditForm({ ...editForm, catatan_verifikasi: e.target.value })}
                    placeholder="Catatan verifikator OPD / Setda..."
                    className="w-full bg-[#071526] border border-white/20 rounded-xl p-2.5 text-xs text-white"
                  />
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl cursor-pointer transition-colors"
              >
                Batal
              </button>
              <button
                onClick={handleSaveEdit}
                className="px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-extrabold text-xs rounded-xl shadow-lg flex items-center gap-2 cursor-pointer transition-all hover:scale-105"
              >
                <Save className="w-4 h-4" />
                <span>Simpan Perubahan</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 🔍 MODAL QUICK VERIFIKASI (SUPER ADMIN / OPD DINKES / DLH)           */}
      {/* ==================================================================== */}
      {isVerifyModalOpen && verifyingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
          <div className="bg-[#0A2540] border-2 border-emerald-500 w-full max-w-lg rounded-3xl p-6 shadow-2xl space-y-5 relative">
            <div className="flex justify-between items-start border-b border-white/10 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-500 flex items-center justify-center text-emerald-400 shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-black text-emerald-400 uppercase tracking-wider block">
                    Verifikasi Validitas &bull; {verifyingItem.opd_penanggung_jawab}
                  </span>
                  <h3 className="text-sm font-extrabold text-white">
                    {verifyingItem.indikator}
                  </h3>
                </div>
              </div>
              <button
                onClick={() => setIsVerifyModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-[#071526] p-4 rounded-2xl border border-white/5 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Wilayah:</span>
                <span className="font-bold text-white">{selectedKelurahan}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Realisasi Input:</span>
                <span className="font-black text-emerald-400">{verifyingItem.realisasi}{verifyingItem.satuan === '%' ? '%' : ''}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Data Dukung:</span>
                <span className="font-bold text-blue-300">{verifyingItem.data_dukung_nama || '-'}</span>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">Pilih Status Verifikasi</label>
                <select
                  value={verifyStatusInput}
                  onChange={(e) => setVerifyStatusInput(e.target.value as any)}
                  className="w-full bg-[#071526] border border-white/20 focus:border-emerald-500 rounded-xl px-3 py-2.5 text-xs text-white font-bold"
                >
                  <option value="Terverifikasi">Terverifikasi (Data Valid &amp; Sesuai)</option>
                  <option value="Menunggu">Menunggu (Perlu Revisi / Bukti Tambahan)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">Catatan Verifikator / Catatan Reviu</label>
                <textarea
                  rows={2}
                  value={verifyCatatanInput}
                  onChange={(e) => setVerifyCatatanInput(e.target.value)}
                  placeholder="Contoh: Bukti geolokasi kurvei dan presensi kader posyandu valid."
                  className="w-full bg-[#071526] border border-white/20 rounded-xl p-3 text-xs text-white"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
              <button
                onClick={() => setIsVerifyModalOpen(false)}
                className="px-4 py-2 bg-slate-800 text-slate-300 font-bold text-xs rounded-xl"
              >
                Batal
              </button>
              <button
                onClick={handleSaveVerify}
                className="px-5 py-2 bg-emerald-500 hover:bg-emerald-400 text-[#0A2540] font-extrabold text-xs rounded-xl shadow-lg flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>Simpan Status Verifikasi</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 📄 MODAL PREVIEW DOKUMEN PERJANJIAN KINERJA                          */}
      {/* ==================================================================== */}
      {selectedDocPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
          <div className="bg-[#0A2540] border-2 border-[#D4AF37] w-full max-w-4xl rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5 relative max-h-[92vh] flex flex-col justify-between">
            
            {/* Header Preview */}
            <div className="flex justify-between items-start border-b border-white/10 pb-4 shrink-0">
              <div className="flex items-center gap-3">
                <img src="/logo-bontang.png" alt="Logo Pemkot" className="w-10 h-10 object-contain" />
                <div>
                  <span className="text-[10px] font-black text-[#D4AF37] uppercase tracking-wider block">
                    Arsip Perjanjian Kinerja &bull; {selectedDocPreview.kelurahan}
                  </span>
                  <h3 className="text-base font-extrabold text-white">
                    {selectedDocPreview.judul_dokumen}
                  </h3>
                  <p className="text-xs font-mono text-slate-300 mt-0.5">
                    Nomor: {selectedDocPreview.nomor_dokumen} &bull; Tahun {selectedDocPreview.tahun}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                {selectedDocPreview.file_url && (
                  <a
                    href={selectedDocPreview.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Buka Dokumen Asli</span>
                  </a>
                )}
                
                {userRoleInfo.isSuper && (
                  <button
                    onClick={() => {
                      const docToEdit = selectedDocPreview;
                      setSelectedDocPreview(null);
                      handleOpenEditDoc(docToEdit);
                    }}
                    className="px-3 py-1.5 bg-amber-500/20 hover:bg-[#D4AF37] text-amber-300 hover:text-[#0A2540] border border-amber-500/40 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit Arsip</span>
                  </button>
                )}

                <button
                  onClick={() => setSelectedDocPreview(null)}
                  className="p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Document Embedded Viewer or Sheet Simulation */}
            <div className="flex-1 overflow-y-auto space-y-4">
              {selectedDocPreview.file_url ? (
                <div className="space-y-3">
                  <div className="w-full h-[480px] sm:h-[540px] bg-[#071526] rounded-2xl border border-white/10 overflow-hidden shadow-inner relative">
                    <iframe
                      src={getEmbedViewerUrl(selectedDocPreview.file_url)}
                      className="w-full h-full border-0"
                      title="Preview Dokumen PK"
                      allow="autoplay"
                    />
                  </div>
                  
                  <div className="flex items-center justify-between text-xs bg-[#071526] p-3 rounded-xl border border-white/5">
                    <span className="text-slate-300 text-[11px] truncate max-w-[70%]">
                      Link Berkas: <a href={selectedDocPreview.file_url} target="_blank" rel="noopener noreferrer" className="text-[#D4AF37] underline hover:text-amber-300 font-mono ml-1">{selectedDocPreview.file_url}</a>
                    </span>
                    <span className="px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold rounded-lg flex items-center gap-1">
                      <Check className="w-3 h-3" />
                      <span>{selectedDocPreview.status_ttd}</span>
                    </span>
                  </div>
                </div>
              ) : (
                <div className="bg-[#071526] text-center p-10 rounded-2xl border border-white/10 space-y-3">
                  <FileCheck2 className="w-12 h-12 text-slate-500 mx-auto" />
                  <p className="text-sm font-bold text-white">Tautan File Dokumen Belum Diisi</p>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    Dokumen ini belum memiliki link file berkas resmi. Silakan edit dokumen untuk menyertakan tautan PDF atau Google Drive.
                  </p>
                  {userRoleInfo.isSuper && (
                    <button
                      onClick={() => {
                        const docToEdit = selectedDocPreview;
                        setSelectedDocPreview(null);
                        handleOpenEditDoc(docToEdit);
                      }}
                      className="px-4 py-2 bg-[#D4AF37] text-[#0A2540] font-extrabold text-xs rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                      <span>Masukkan Link Berkas</span>
                    </button>
                  )}
                </div>
              )}

              {/* Metadata Parties */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#071526] p-4 rounded-2xl border border-white/5 text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 block font-bold">Pihak Pertama (Pembuat Komitmen):</span>
                  <p className="font-extrabold text-white mt-0.5">{selectedDocPreview.pihak_pertama?.nama || '-'}</p>
                  <p className="text-[11px] text-slate-400">{selectedDocPreview.pihak_pertama?.jabatan || '-'}</p>
                  <p className="text-[10px] font-mono text-slate-500">NIP: {selectedDocPreview.pihak_pertama?.nip || '-'}</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-bold">Pihak Kedua (Penerima Komitmen):</span>
                  <p className="font-extrabold text-amber-300 mt-0.5">{selectedDocPreview.pihak_kedua?.nama || '-'}</p>
                  <p className="text-[11px] text-slate-400">{selectedDocPreview.pihak_kedua?.jabatan || '-'}</p>
                  <p className="text-[10px] font-mono text-slate-500">NIP: {selectedDocPreview.pihak_kedua?.nip || '-'}</p>
                </div>
              </div>
            </div>

            {/* Modal Bottom Actions */}
            <div className="flex items-center justify-between pt-3 border-t border-white/10 shrink-0">
              <span className="text-xs text-slate-400 font-mono">
                Tanggal Penetapan: {selectedDocPreview.tanggal_penetapan || '-'}
              </span>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setSelectedDocPreview(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl cursor-pointer"
                >
                  Tutup
                </button>
                {selectedDocPreview.file_url && (
                  <a
                    href={selectedDocPreview.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-5 py-2 bg-[#D4AF37] hover:bg-amber-400 text-[#0A2540] font-black text-xs rounded-xl shadow-lg flex items-center gap-1.5 cursor-pointer"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>Buka File Asli</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 📤 MODAL UPLOAD LEMBAR TTD RESMI (SUPER ADMIN)                       */}
      {/* ==================================================================== */}
      {isUploadDocModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
          <div className="bg-[#0A2540] border-2 border-[#D4AF37] w-full max-w-xl rounded-3xl p-6 sm:p-7 shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto">
            
            <div className="flex justify-between items-start border-b border-white/10 pb-3">
              <div>
                <span className="text-[10px] font-black text-[#D4AF37] uppercase tracking-wider block">
                  Unggah Lembar Pengesahan PK
                </span>
                <h3 className="text-base font-extrabold text-white">
                  Perjanjian Kinerja &bull; {uploadDocForm.pihak_kesatu_type === 'Camat' ? uploadKecamatan : `Kelurahan ${uploadKelurahan}`}
                </h3>
              </div>
              <button
                onClick={() => setIsUploadDocModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">

              {/* 1. Dropdown / Radio Pilihan Tingkat Pihak Kesatu: Lurah vs Camat */}
              <div className="bg-[#071526] p-3.5 rounded-2xl border border-white/10 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#D4AF37]">Tingkat Pembuat Komitmen (Pihak Kesatu)</span>
                  <div className="flex items-center gap-4">
                    <label className="flex items-center gap-1.5 text-xs text-white cursor-pointer font-bold">
                      <input
                        type="radio"
                        name="modal_p1_type"
                        checked={uploadDocForm.pihak_kesatu_type === 'Lurah'}
                        onChange={() => {
                          const kels = KECAMATAN_KELURAHAN_MAP[uploadKecamatan] || ['Guntung'];
                          setUploadDocForm({
                            ...uploadDocForm,
                            pihak_kesatu_type: 'Lurah',
                            pihak_kedua_type: 'Camat'
                          });
                          setUploadKelurahan(kels[0]);
                        }}
                        className="accent-[#D4AF37]"
                      />
                      <span>Lurah</span>
                    </label>
                    <label className="flex items-center gap-1.5 text-xs text-white cursor-pointer font-bold">
                      <input
                        type="radio"
                        name="modal_p1_type"
                        checked={uploadDocForm.pihak_kesatu_type === 'Camat'}
                        onChange={() => {
                          setUploadDocForm({
                            ...uploadDocForm,
                            pihak_kesatu_type: 'Camat',
                            pihak_kedua_type: 'Wali Kota'
                          });
                          setUploadKelurahan('-');
                        }}
                        className="accent-[#D4AF37]"
                      />
                      <span>Camat</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Pilihan Wilayah (Kecamatan & Kelurahan) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-bold block mb-1">Kecamatan (Aktif)</label>
                  <select
                    value={uploadKecamatan}
                    onChange={(e) => {
                      const newKec = e.target.value;
                      setUploadKecamatan(newKec);
                      if (uploadDocForm.pihak_kesatu_type === 'Lurah') {
                        const kels = KECAMATAN_KELURAHAN_MAP[newKec] || ['Guntung'];
                        setUploadKelurahan(kels[0]);
                      }
                    }}
                    className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl p-2.5 text-white font-bold cursor-pointer"
                  >
                    <option value="Kecamatan Bontang Utara">Kecamatan Bontang Utara</option>
                    <option value="Kecamatan Bontang Selatan">Kecamatan Bontang Selatan</option>
                    <option value="Kecamatan Bontang Barat">Kecamatan Bontang Barat</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-300 font-bold block mb-1">
                    Kelurahan {uploadDocForm.pihak_kesatu_type === 'Camat' ? '(Terkunci/Disabled)' : '(Pilih Kelurahan)'}
                  </label>
                  {uploadDocForm.pihak_kesatu_type === 'Camat' ? (
                    <input
                      type="text"
                      disabled
                      value="- (Tingkat Kecamatan / Seluruh Kelurahan)"
                      className="w-full bg-slate-900 border border-white/10 rounded-xl p-2.5 text-slate-400 font-bold cursor-not-allowed opacity-75"
                    />
                  ) : (
                    <select
                      value={uploadKelurahan}
                      onChange={(e) => setUploadKelurahan(e.target.value)}
                      className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl p-2.5 text-white font-bold cursor-pointer"
                    >
                      {(KECAMATAN_KELURAHAN_MAP[uploadKecamatan] || []).map((kel: string) => (
                        <option key={kel} value={kel}>Kelurahan {kel}</option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
              
              {/* 2. Nomor Dokumen Perjanjian Kinerja (Pilihan Ada / Tidak Ada) */}
              <div className="bg-[#071526] p-3.5 rounded-2xl border border-white/10 space-y-2.5">
                <label className="text-slate-300 font-bold block">
                  Nomor Dokumen Perjanjian Kinerja
                </label>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 text-white cursor-pointer font-bold">
                    <input
                      type="radio"
                      name="upload_has_nomor"
                      checked={uploadDocForm.has_nomor === 'Ada'}
                      onChange={() => setUploadDocForm({ ...uploadDocForm, has_nomor: 'Ada' })}
                      className="accent-[#D4AF37]"
                    />
                    <span>Ada Nomor Dokumen</span>
                  </label>
                  <label className="flex items-center gap-2 text-slate-300 cursor-pointer font-bold">
                    <input
                      type="radio"
                      name="upload_has_nomor"
                      checked={uploadDocForm.has_nomor === 'Tidak Ada'}
                      onChange={() => setUploadDocForm({ ...uploadDocForm, has_nomor: 'Tidak Ada', nomor_dokumen: '' })}
                      className="accent-[#D4AF37]"
                    />
                    <span>Tidak Ada Nomor</span>
                  </label>
                </div>

                {uploadDocForm.has_nomor === 'Ada' && (
                  <input
                    type="text"
                    placeholder={uploadDocForm.pihak_kesatu_type === 'Camat' ? 'Contoh: 100.3.3/01/PK-KEC-BU/2026' : 'Contoh: 100.3.3/04/PK-GUNTUNG/2026'}
                    value={uploadDocForm.nomor_dokumen}
                    onChange={(e) => setUploadDocForm({ ...uploadDocForm, nomor_dokumen: e.target.value })}
                    className="w-full bg-[#0A2540] border border-white/20 focus:border-[#D4AF37] rounded-xl p-2.5 text-white font-mono mt-1"
                  />
                )}
              </div>

              {/* 3. Pilih Tahun Dropdown */}
              <div>
                <label className="text-slate-300 font-bold block mb-1">Pilih Tahun Perjanjian Kinerja</label>
                <select
                  value={uploadDocForm.tahun}
                  onChange={(e) => setUploadDocForm({ ...uploadDocForm, tahun: Number(e.target.value) })}
                  className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl p-2.5 text-white font-bold cursor-pointer"
                >
                  {getAvailableYearsUntilCurrent(2020).map((year) => (
                    <option key={year} value={year}>Tahun {year}</option>
                  ))}
                </select>
              </div>

              {/* 4. Nama/Tautan File PDF Perjanjian Kinerja */}
              <div>
                <label className="text-slate-300 font-bold block mb-1">
                  Nama / Tautan File PDF Perjanjian Kinerja <span className="text-rose-400">*</span>
                </label>
                <div className="relative">
                  <Paperclip className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="url"
                    placeholder="https://drive.google.com/file/d/... atau tautan file PDF"
                    value={uploadDocForm.file_url}
                    onChange={(e) => setUploadDocForm({ ...uploadDocForm, file_url: e.target.value })}
                    className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl pl-9 pr-3 py-2.5 text-white font-mono"
                    required
                  />
                </div>
              </div>

              {/* 5. Pihak Kesatu (Lurah / Camat) */}
              <div className="bg-[#071526] p-3.5 rounded-2xl border border-white/10 space-y-2.5">
                <span className="text-[11px] font-bold text-[#D4AF37] block">
                  Pihak Kesatu (Pembuat Komitmen: {uploadDocForm.pihak_kesatu_type})
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-0.5">
                      {uploadDocForm.pihak_kesatu_type === 'Lurah' ? `Nama Lurah (${uploadKelurahan})` : `Nama Camat (${uploadKecamatan})`}
                    </label>
                    <input
                      type="text"
                      placeholder={uploadDocForm.pihak_kesatu_type === 'Lurah' ? 'Nama lengkap Lurah' : 'Nama lengkap Camat'}
                      value={uploadDocForm.pihak_kesatu_nama}
                      onChange={(e) => setUploadDocForm({ ...uploadDocForm, pihak_kesatu_nama: e.target.value })}
                      className="w-full bg-[#0A2540] border border-white/20 rounded-xl p-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-0.5">
                      {uploadDocForm.pihak_kesatu_type === 'Lurah' ? 'NIP Lurah (Opsional)' : 'NIP Camat (Opsional)'}
                    </label>
                    <input
                      type="text"
                      placeholder="NIP 18 digit"
                      value={uploadDocForm.pihak_kesatu_nip}
                      onChange={(e) => setUploadDocForm({ ...uploadDocForm, pihak_kesatu_nip: e.target.value })}
                      className="w-full bg-[#0A2540] border border-white/20 rounded-xl p-2 text-white font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* 6. Pihak Kedua (Otomatis Wali Kota untuk Camat, atau Camat untuk Lurah) */}
              <div className="bg-[#071526] p-3.5 rounded-2xl border border-white/10 space-y-2.5">
                <span className="text-[11px] font-bold text-[#D4AF37] block">
                  Pihak Kedua (Penerima Komitmen: {uploadDocForm.pihak_kesatu_type === 'Camat' ? 'Wali Kota Bontang' : `Camat ${uploadKecamatan}`})
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-0.5">
                      {uploadDocForm.pihak_kesatu_type === 'Camat' ? 'Nama Wali Kota Bontang' : `Nama Camat (${uploadKecamatan})`}
                    </label>
                    <input
                      type="text"
                      placeholder={uploadDocForm.pihak_kesatu_type === 'Camat' ? 'Nama Wali Kota Bontang' : `Nama Camat ${uploadKecamatan}`}
                      value={uploadDocForm.pihak_kedua_nama}
                      onChange={(e) => setUploadDocForm({ ...uploadDocForm, pihak_kedua_nama: e.target.value })}
                      className="w-full bg-[#0A2540] border border-white/20 rounded-xl p-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-0.5">NIP (Opsional)</label>
                    <input
                      type="text"
                      placeholder="NIP 18 digit"
                      value={uploadDocForm.pihak_kedua_nip}
                      onChange={(e) => setUploadDocForm({ ...uploadDocForm, pihak_kedua_nip: e.target.value })}
                      className="w-full bg-[#0A2540] border border-white/20 rounded-xl p-2 text-white font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Submit & Cancel Buttons */}
              <div className="pt-3 border-t border-white/10 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsUploadDocModalOpen(false)}
                  disabled={isSavingDoc}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={isSavingDoc}
                  onClick={handleUploadDocSubmit}
                  className="px-5 py-2.5 bg-[#D4AF37] hover:bg-amber-400 text-[#0A2540] font-black text-xs rounded-xl shadow-lg flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                >
                  {isSavingDoc ? (
                    <>
                      <Sparkles className="w-4 h-4 animate-spin" />
                      <span>Menyimpan ke Supabase...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>Simpan Dokumen PK</span>
                    </>
                  )}
                </button>
              </div>

            </div>

          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* ✏️ MODAL EDIT ARSIP DOKUMEN PK (SUPER ADMIN)                         */}
      {/* ==================================================================== */}
      {isEditDocModalOpen && editingDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
          <div className="bg-[#0A2540] border-2 border-[#D4AF37] w-full max-w-xl rounded-3xl p-6 sm:p-7 shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto">
            
            <div className="flex justify-between items-start border-b border-white/10 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#D4AF37]/20 border border-[#D4AF37] flex items-center justify-center text-[#D4AF37]">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-black text-[#D4AF37] uppercase tracking-wider block">
                    Super Admin &bull; Edit Arsip Dokumen PK
                  </span>
                  <h3 className="text-base font-extrabold text-white">
                    Perjanjian Kinerja &bull; {editDocForm.kelurahan}
                  </h3>
                </div>
              </div>
              <button
                onClick={() => setIsEditDocModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              
              {/* 1. Nomor Dokumen Perjanjian Kinerja (Pilihan Ada / Tidak Ada) */}
              <div className="bg-[#071526] p-3.5 rounded-2xl border border-white/10 space-y-2.5">
                <label className="text-slate-300 font-bold block">
                  Nomor Dokumen Perjanjian Kinerja
                </label>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 text-white cursor-pointer font-bold">
                    <input
                      type="radio"
                      name="edit_has_nomor"
                      checked={editDocForm.has_nomor === 'Ada'}
                      onChange={() => setEditDocForm({ ...editDocForm, has_nomor: 'Ada' })}
                      className="accent-[#D4AF37]"
                    />
                    <span>Ada Nomor Dokumen</span>
                  </label>
                  <label className="flex items-center gap-2 text-slate-300 cursor-pointer font-bold">
                    <input
                      type="radio"
                      name="edit_has_nomor"
                      checked={editDocForm.has_nomor === 'Tidak Ada'}
                      onChange={() => setEditDocForm({ ...editDocForm, has_nomor: 'Tidak Ada', nomor_dokumen: '' })}
                      className="accent-[#D4AF37]"
                    />
                    <span>Tidak Ada Nomor</span>
                  </label>
                </div>

                {editDocForm.has_nomor === 'Ada' && (
                  <input
                    type="text"
                    placeholder="Contoh: 100.3.3/04/PK-GUNTUNG/2026"
                    value={editDocForm.nomor_dokumen}
                    onChange={(e) => setEditDocForm({ ...editDocForm, nomor_dokumen: e.target.value })}
                    className="w-full bg-[#0A2540] border border-white/20 focus:border-[#D4AF37] rounded-xl p-2.5 text-white font-mono mt-1"
                  />
                )}
              </div>

              {/* 2. Pilih Tahun Dropdown */}
              <div>
                <label className="text-slate-300 font-bold block mb-1">Pilih Tahun Perjanjian Kinerja</label>
                <select
                  value={editDocForm.tahun}
                  onChange={(e) => setEditDocForm({ ...editDocForm, tahun: Number(e.target.value) })}
                  className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl p-2.5 text-white font-bold"
                >
                  {getAvailableYearsUntilCurrent(2020).map((year) => (
                    <option key={year} value={year}>Tahun {year}</option>
                  ))}
                </select>
              </div>

              {/* 3. Nama/Tautan File PDF Perjanjian Kinerja */}
              <div>
                <label className="text-slate-300 font-bold block mb-1">Nama / Tautan File PDF Perjanjian Kinerja</label>
                <div className="relative">
                  <Paperclip className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="url"
                    placeholder="https://drive.google.com/file/d/... atau tautan file PDF"
                    value={editDocForm.file_url}
                    onChange={(e) => setEditDocForm({ ...editDocForm, file_url: e.target.value })}
                    className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl pl-9 pr-3 py-2.5 text-white font-mono"
                  />
                </div>
              </div>

              {/* 4. Pihak Kesatu (Pilihan Lurah / Camat) */}
              <div className="bg-[#071526] p-3.5 rounded-2xl border border-white/10 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#D4AF37]">Pihak Kesatu (Pembuat Komitmen)</span>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-1.5 text-xs text-white cursor-pointer font-bold">
                      <input
                        type="radio"
                        name="edit_p1_type"
                        checked={editDocForm.pihak_kesatu_type === 'Lurah'}
                        onChange={() => setEditDocForm({ ...editDocForm, pihak_kesatu_type: 'Lurah' })}
                        className="accent-[#D4AF37]"
                      />
                      <span>Lurah</span>
                    </label>
                    <label className="flex items-center gap-1.5 text-xs text-white cursor-pointer font-bold">
                      <input
                        type="radio"
                        name="edit_p1_type"
                        checked={editDocForm.pihak_kesatu_type === 'Camat'}
                        onChange={() => setEditDocForm({ ...editDocForm, pihak_kesatu_type: 'Camat' })}
                        className="accent-[#D4AF37]"
                      />
                      <span>Camat</span>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-0.5">
                      {editDocForm.pihak_kesatu_type === 'Lurah' ? 'Nama Lurah' : 'Nama Camat'}
                    </label>
                    <input
                      type="text"
                      placeholder={editDocForm.pihak_kesatu_type === 'Lurah' ? 'Nama lengkap Lurah' : 'Nama lengkap Camat'}
                      value={editDocForm.pihak_kesatu_nama}
                      onChange={(e) => setEditDocForm({ ...editDocForm, pihak_kesatu_nama: e.target.value })}
                      className="w-full bg-[#0A2540] border border-white/20 rounded-xl p-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-0.5">NIP (Opsional)</label>
                    <input
                      type="text"
                      placeholder="NIP 18 digit"
                      value={editDocForm.pihak_kesatu_nip}
                      onChange={(e) => setEditDocForm({ ...editDocForm, pihak_kesatu_nip: e.target.value })}
                      className="w-full bg-[#0A2540] border border-white/20 rounded-xl p-2 text-white font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* 5. Pihak Kedua (Pilihan Wali Kota / Camat) */}
              <div className="bg-[#071526] p-3.5 rounded-2xl border border-white/10 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#D4AF37]">Pihak Kedua (Penerima Komitmen)</span>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-1.5 text-xs text-white cursor-pointer font-bold">
                      <input
                        type="radio"
                        name="edit_p2_type"
                        checked={editDocForm.pihak_kedua_type === 'Wali Kota'}
                        onChange={() => setEditDocForm({ ...editDocForm, pihak_kedua_type: 'Wali Kota' })}
                        className="accent-[#D4AF37]"
                      />
                      <span>Wali Kota</span>
                    </label>
                    <label className="flex items-center gap-1.5 text-xs text-white cursor-pointer font-bold">
                      <input
                        type="radio"
                        name="edit_p2_type"
                        checked={editDocForm.pihak_kedua_type === 'Camat'}
                        onChange={() => setEditDocForm({ ...editDocForm, pihak_kedua_type: 'Camat' })}
                        className="accent-[#D4AF37]"
                      />
                      <span>Camat</span>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-0.5">
                      {editDocForm.pihak_kedua_type === 'Wali Kota' ? 'Nama Wali Kota' : 'Nama Camat'}
                    </label>
                    <input
                      type="text"
                      placeholder={editDocForm.pihak_kedua_type === 'Wali Kota' ? 'Nama Wali Kota Bontang' : 'Nama Camat'}
                      value={editDocForm.pihak_kedua_nama}
                      onChange={(e) => setEditDocForm({ ...editDocForm, pihak_kedua_nama: e.target.value })}
                      className="w-full bg-[#0A2540] border border-white/20 rounded-xl p-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-0.5">NIP (Opsional)</label>
                    <input
                      type="text"
                      placeholder="NIP 18 digit"
                      value={editDocForm.pihak_kedua_nip}
                      onChange={(e) => setEditDocForm({ ...editDocForm, pihak_kedua_nip: e.target.value })}
                      className="w-full bg-[#0A2540] border border-white/20 rounded-xl p-2 text-white font-mono"
                    />
                  </div>
                </div>
              </div>

            </div>

            <div className="flex items-center justify-between pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => handleDeleteDoc(editDocForm.id)}
                disabled={isSavingDoc}
                className="px-4 py-2 bg-rose-500/20 hover:bg-rose-600 text-rose-300 hover:text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Trash className="w-4 h-4" />
                <span>Hapus Arsip</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditDocModalOpen(false)}
                  disabled={isSavingDoc}
                  className="px-4 py-2 bg-slate-800 text-slate-300 font-bold text-xs rounded-xl cursor-pointer disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleSaveEditDoc}
                  disabled={isSavingDoc}
                  className="px-5 py-2 bg-[#D4AF37] hover:bg-amber-400 text-[#0A2540] font-black text-xs rounded-xl shadow-lg flex items-center gap-1.5 cursor-pointer transition-all hover:scale-105 disabled:opacity-50"
                >
                  {isSavingDoc ? (
                    <>
                      <div className="w-4 h-4 border-2 border-[#0A2540] border-t-transparent rounded-full animate-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Simpan Perubahan</span>
                    </>
                  )}
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 🔔 FLOATING TOAST NOTIFICATION                                       */}
      {/* ==================================================================== */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-bounce">
          <div className="bg-[#0A2540] border-2 border-[#D4AF37] text-white px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-3 backdrop-blur-xl">
            <div className="w-8 h-8 rounded-xl bg-[#D4AF37]/20 border border-[#D4AF37] flex items-center justify-center text-[#D4AF37] shrink-0">
              <Check className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-black text-white">{toastMessage}</p>
              <span className="text-[10px] text-[#D4AF37]">Database Supabase Terkoneksi</span>
            </div>
          </div>
        </div>
      )}

      {/* Universal App Footer */}
      <AppFooter />
    </div>
  );
}
