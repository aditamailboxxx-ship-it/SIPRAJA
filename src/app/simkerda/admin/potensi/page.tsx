'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  LayoutDashboard, 
  FileSearch, 
  FolderKanban, 
  Users, 
  PlusCircle, 
  Search, 
  Edit3, 
  Trash2, 
  Sparkles, 
  Layers, 
  Building2, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  X, 
  ChevronDown, 
  Download, 
  Filter, 
  ArrowLeft,
  Briefcase,
  SlidersHorizontal,
  BookmarkPlus,
  ChevronLeft
} from 'lucide-react';
import { SimkerdaNavbar } from '@/components/simkerda/Navbar';
import { AppFooter } from '@/components/layout/AppFooter';
import { SearchableOpdSelect } from '@/components/simkerda/SearchableOpdSelect';
import { 
  getSimkerdaSession, 
  getCurrentUserFromSupabase,
  SimkerdaUser,
  isInternalRole,
  isSuperAdminRole
} from '@/lib/simkerdaAuth';
import { 
  BONTANG_OPD_LIST, 
  BONTANG_PRIORITY_PROGRAMS, 
  URUSAN_PEMERINTAHAN_LIST 
} from '@/lib/simkerdaProposalStore';
import { 
  SimkerdaPotensi, 
  getSimkerdaPotensi, 
  fetchSimkerdaPotensiFromSupabase, 
  saveSimkerdaPotensi, 
  deleteSimkerdaPotensi 
} from '@/lib/simkerdaPotensiStore';

export default function SimkerdaPotensiPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<SimkerdaUser | null>(null);
  const [isAccessDenied, setIsAccessDenied] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMonitoringMenuOpen, setIsMonitoringMenuOpen] = useState(true);

  // Potensi Data State
  const [potensiList, setPotensiList] = useState<SimkerdaPotensi[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('all');
  const [selectedOpdFilter, setSelectedOpdFilter] = useState('all');

  // Modal State (Add / Edit)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<SimkerdaPotensi | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete Confirm Modal State
  const [itemToDelete, setItemToDelete] = useState<SimkerdaPotensi | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Helper for Category Defaults & Sub-Programs
  const getCategoryDefaults = (categoryName: string) => {
    const found = BONTANG_PRIORITY_PROGRAMS.find(p => p.name === categoryName) || BONTANG_PRIORITY_PROGRAMS[0];
    const subPrograms = found?.subPrograms || [];
    const defaultSub = subPrograms[0] || '';
    
    let defaultOpd = BONTANG_OPD_LIST[0] || 'Dinas Kesehatan (Dinkes)';
    let defaultUrusan = URUSAN_PEMERINTAHAN_LIST[0] || 'Kesehatan';

    const catLower = categoryName.toLowerCase();
    if (catLower.includes('sehat')) {
      defaultOpd = BONTANG_OPD_LIST.find(o => o.includes('Kesehatan') || o.includes('Dinkes')) || defaultOpd;
      defaultUrusan = 'Kesehatan';
    } else if (catLower.includes('pintar')) {
      defaultOpd = BONTANG_OPD_LIST.find(o => o.includes('Pendidikan') || o.includes('Disdikbud')) || defaultOpd;
      defaultUrusan = 'Pendidikan';
    } else if (catLower.includes('ekonomi')) {
      defaultOpd = BONTANG_OPD_LIST.find(o => o.includes('Koperasi') || o.includes('DKUMPP') || o.includes('Perdagangan')) || defaultOpd;
      defaultUrusan = 'Koperasi, Usaha Kecil dan Menengah';
    } else if (catLower.includes('pelayanan publik')) {
      defaultOpd = BONTANG_OPD_LIST.find(o => o.includes('Komunikasi') || o.includes('Kominfo') || o.includes('Organisasi')) || defaultOpd;
      defaultUrusan = 'Pelayanan Publik';
    } else if (catLower.includes('menata')) {
      defaultOpd = BONTANG_OPD_LIST.find(o => o.includes('Pekerjaan Umum') || o.includes('PUPR') || o.includes('Lingkungan')) || defaultOpd;
      defaultUrusan = 'Pekerjaan Umum dan Penataan Ruang';
    } else if (catLower.includes('komitmen')) {
      defaultOpd = BONTANG_OPD_LIST.find(o => o.includes('Sosial') || o.includes('DSPM')) || defaultOpd;
      defaultUrusan = 'Sosial';
    }

    return { subPrograms, defaultSub, defaultOpd, defaultUrusan };
  };

  // Form State
  const [formState, setFormState] = useState<{
    kategoriProgram: string;
    namaProgram: string;
    opdPengampu: string;
    urusan: string;
    potensiDokumen: string;
  }>({
    kategoriProgram: BONTANG_PRIORITY_PROGRAMS[0].name,
    namaProgram: BONTANG_PRIORITY_PROGRAMS[0].subPrograms[0] || '',
    opdPengampu: BONTANG_OPD_LIST.find(o => o.includes('Kesehatan')) || BONTANG_OPD_LIST[0],
    urusan: 'Kesehatan',
    potensiDokumen: '15 Dokumen',
  });

  const handleCategoryChange = (newCat: string) => {
    const { defaultSub, defaultOpd, defaultUrusan } = getCategoryDefaults(newCat);
    setFormState(prev => ({
      ...prev,
      kategoriProgram: newCat,
      namaProgram: defaultSub,
      opdPengampu: defaultOpd,
      urusan: defaultUrusan
    }));
  };

  // Available Sub-Programs for current category selection
  const currentSubPrograms = useMemo(() => {
    const found = BONTANG_PRIORITY_PROGRAMS.find(p => p.name === formState.kategoriProgram);
    return found?.subPrograms || [];
  }, [formState.kategoriProgram]);

  // Load Session & Initial Data
  useEffect(() => {
    document.title = 'Potensi Kerja Sama | SIMKERDA Kota Bontang';

    async function initAuth() {
      let session = getSimkerdaSession();
      if (!session) {
        session = await getCurrentUserFromSupabase();
      }
      setCurrentUser(session);

      if (!session) {
        router.push('/login');
        return;
      }

      if (!isInternalRole(session.role)) {
        setIsAccessDenied(true);
        return;
      }

      // Load Local first
      setPotensiList(getSimkerdaPotensi());
      setIsLoading(false);

      // Sync with Supabase
      fetchSimkerdaPotensiFromSupabase().then((data) => {
        if (data && data.length > 0) {
          setPotensiList(data);
        }
      });
    }

    initAuth();

    const handleSync = () => {
      setPotensiList(getSimkerdaPotensi());
    };

    window.addEventListener('simkerda_potensi_updated', handleSync);
    window.addEventListener('storage', handleSync);

    return () => {
      window.removeEventListener('simkerda_potensi_updated', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, [router]);

  // Open Create Modal
  const handleOpenCreateModal = () => {
    setEditingItem(null);
    const { defaultSub, defaultOpd, defaultUrusan } = getCategoryDefaults(BONTANG_PRIORITY_PROGRAMS[0].name);
    setFormState({
      kategoriProgram: BONTANG_PRIORITY_PROGRAMS[0].name,
      namaProgram: defaultSub,
      opdPengampu: defaultOpd,
      urusan: defaultUrusan,
      potensiDokumen: '15 Dokumen',
    });
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (item: SimkerdaPotensi) => {
    setEditingItem(item);
    setFormState({
      kategoriProgram: item.kategoriProgram,
      namaProgram: item.namaProgram,
      opdPengampu: item.opdPengampu,
      urusan: item.urusan,
      potensiDokumen: item.potensiDokumen,
    });
    setIsModalOpen(true);
  };

  // Submit Save / Update
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.namaProgram.trim() || !formState.potensiDokumen.trim()) {
      alert('Mohon lengkapi Nama Program dan Jumlah Potensi Dokumen!');
      return;
    }

    setIsSubmitting(true);
    try {
      let targetId = editingItem ? editingItem.id : '';
      if (!targetId) {
        const rand = Math.floor(100 + Math.random() * 900);
        targetId = `POT-${Date.now().toString().slice(-4)}-${rand}`;
      }

      const itemPayload: SimkerdaPotensi = {
        id: targetId,
        kategoriProgram: formState.kategoriProgram,
        namaProgram: formState.namaProgram.trim(),
        opdPengampu: formState.opdPengampu.trim(),
        urusan: formState.urusan.trim(),
        potensiDokumen: formState.potensiDokumen.trim(),
      };

      await saveSimkerdaPotensi(itemPayload);
      setPotensiList(getSimkerdaPotensi());
      setIsModalOpen(false);
      alert(`✅ Data potensi "${itemPayload.namaProgram}" berhasil disimpan!`);
    } catch (err: any) {
      alert('Terjadi kesalahan saat menyimpan data: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Confirm and Execute Delete
  const handleConfirmDelete = async () => {
    if (!itemToDelete) return;
    setIsDeleting(true);
    try {
      await deleteSimkerdaPotensi(itemToDelete.id);
      setPotensiList(getSimkerdaPotensi());
      setItemToDelete(null);
      alert('🗑️ Data potensi kerja sama berhasil dihapus.');
    } catch (err: any) {
      alert('Gagal menghapus data: ' + err.message);
    } finally {
      setIsDeleting(false);
    }
  };

  // Filtered Potensi List
  const filteredList = useMemo(() => {
    return potensiList.filter((item) => {
      const matchesCategory = selectedCategoryFilter === 'all' || item.kategoriProgram === selectedCategoryFilter;
      const matchesOpd = selectedOpdFilter === 'all' || item.opdPengampu.toLowerCase().includes(selectedOpdFilter.toLowerCase());
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        searchQuery === '' ||
        item.namaProgram.toLowerCase().includes(q) ||
        item.opdPengampu.toLowerCase().includes(q) ||
        item.urusan.toLowerCase().includes(q) ||
        item.kategoriProgram.toLowerCase().includes(q) ||
        item.potensiDokumen.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q);

      return matchesCategory && matchesOpd && matchesSearch;
    });
  }, [potensiList, selectedCategoryFilter, selectedOpdFilter, searchQuery]);

  // Statistics Calculation
  const totalPrograms = potensiList.length;
  const uniqueOpds = useMemo(() => {
    const set = new Set(potensiList.map((p) => p.opdPengampu));
    return set.size;
  }, [potensiList]);

  const totalPotensiEstimasi = useMemo(() => {
    let total = 0;
    potensiList.forEach((item) => {
      const match = item.potensiDokumen.match(/\d+/);
      if (match) {
        total += parseInt(match[0], 10);
      }
    });
    return total;
  }, [potensiList]);

  if (isAccessDenied) {
    return (
      <div className="min-h-screen bg-[#071526] text-white flex flex-col items-center justify-center p-4">
        <div className="glass-card p-8 rounded-3xl border border-red-500/40 text-center max-w-md space-y-4 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-red-500/20 text-red-400 flex items-center justify-center mx-auto border border-red-500/30">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-extrabold text-white">403 Akses Ditolak</h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Halaman Potensi Kerja Sama hanya diperuntukkan bagi Administrator Bagian Pemerintahan dan Tim TKKSD.
          </p>
          <Link
            href="/portal"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#D4AF37] text-[#0A2540] font-extrabold text-xs rounded-xl shadow-lg hover:bg-amber-400 transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Portal Hub</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#071526] text-slate-100 flex flex-col font-sans">
      {/* Top Navbar */}
      <SimkerdaNavbar />

      <div className="flex-1 flex flex-col lg:flex-row relative">
        
        {/* ========================================================================= */}
        {/* SIDEBAR NAVIGATION                                                       */}
        {/* ========================================================================= */}
        <aside
          className={`bg-[#0A2540] border-r border-[#D4AF37]/20 transition-all duration-300 flex flex-col shrink-0 z-10 ${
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

          <div className="flex-1 px-3 pt-3 pb-4 overflow-y-auto custom-scrollbar">
            <nav className="space-y-4 text-xs font-semibold">
              
              {/* CATEGORY 1: BERANDA */}
              <div className="space-y-1.5">
                {!isSidebarCollapsed && (
                  <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase px-3 mb-1 block">
                    BERANDA
                  </span>
                )}
                
                <Link
                  href="/simkerda/admin"
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all text-slate-300 hover:text-white hover:bg-white/5 cursor-pointer"
                  title="Beranda Utama (Ringkasan Statistik & EWS)"
                >
                  <LayoutDashboard className="w-4 h-4 shrink-0 text-slate-400" />
                  {!isSidebarCollapsed && <span>Beranda Utama</span>}
                </Link>
              </div>

              {/* CATEGORY 2: PENGELOLAAN KERJA SAMA */}
              <div className="space-y-1.5">
                {!isSidebarCollapsed && (
                  <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase px-3 mt-4 mb-2 block">
                    PENGELOLAAN KERJA SAMA
                  </span>
                )}

                {/* Verifikasi Permohonan Masuk */}
                <Link
                  href="/simkerda/admin"
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all text-slate-300 hover:text-white hover:bg-white/5 cursor-pointer"
                  title="Verifikasi Permohonan Masuk"
                >
                  <div className="flex items-center gap-3 overflow-hidden">
                    <FileSearch className="w-4 h-4 shrink-0 text-slate-400" />
                    {!isSidebarCollapsed && <span className="truncate">Verifikasi Permohonan</span>}
                  </div>
                </Link>

                {/* Accordion / Sub-Menu: Monitoring Kerja Sama Daerah */}
                <div className="space-y-1">
                  <div
                    onClick={() => setIsMonitoringMenuOpen(!isMonitoringMenuOpen)}
                    className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all cursor-pointer bg-[#071526] text-amber-300 font-bold border border-[#D4AF37]/40 shadow-sm"
                  >
                    <div className="flex items-center gap-3 overflow-hidden">
                      <FolderKanban className="w-4 h-4 shrink-0 text-[#D4AF37]" />
                      {!isSidebarCollapsed && <span className="truncate">Monitoring Kerja Sama</span>}
                    </div>
                    {!isSidebarCollapsed && (
                      <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isMonitoringMenuOpen ? 'rotate-180' : ''}`} />
                    )}
                  </div>

                  {/* Sub-menu items */}
                  {(!isSidebarCollapsed && isMonitoringMenuOpen) && (
                    <div className="pl-6 space-y-1 border-l-2 border-[#D4AF37]/40 ml-4 animate-fadeIn">
                      <Link
                        href="/simkerda/admin"
                        className="w-full text-left py-1.5 px-2.5 rounded-lg text-[11px] font-medium transition-all text-slate-400 hover:text-white hover:bg-white/5 block"
                      >
                        • Inventaris Naskah (KSDD, KSDPK)
                      </Link>

                      <Link
                        href="/simkerda/admin"
                        className="w-full text-left py-1.5 px-2.5 rounded-lg text-[11px] font-medium transition-all text-slate-400 hover:text-white hover:bg-white/5 block"
                      >
                        • Monev &amp; Evaluasi OPD
                      </Link>

                      <Link
                        href="/simkerda/admin/potensi"
                        className="w-full text-left py-1.5 px-2.5 rounded-lg text-[11px] font-extrabold transition-all bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/40 shadow-sm block"
                      >
                        • Potensi Kerja Sama
                      </Link>
                    </div>
                  )}
                </div>
              </div>

              {/* CATEGORY 3: SISTEM & HAK AKSES (Hanya untuk Super Admin) */}
              {isSuperAdminRole(currentUser?.role) && (
                <div className="space-y-1.5">
                  {!isSidebarCollapsed && (
                    <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase px-3 mt-4 mb-2 block">
                      SISTEM &amp; HAK AKSES
                    </span>
                  )}

                  <Link
                    href="/admin/settings"
                    className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all text-slate-300 hover:text-white hover:bg-white/5 cursor-pointer"
                    title="Kelola Akun & Hak Akses Pengguna"
                  >
                    <Users className="w-4 h-4 shrink-0 text-slate-400" />
                    {!isSidebarCollapsed && <span>Kelola Akun &amp; Hak Akses</span>}
                  </Link>
                </div>
              )}

            </nav>
          </div>
        </aside>

        {/* ========================================================================= */}
        {/* MAIN CONTENT AREA                                                         */}
        {/* ========================================================================= */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 overflow-x-hidden">
          
          {/* 1. HEADER PAGE & MAIN ACTION BUTTON */}
          <div className="glass-card bg-[#0A2540]/90 p-6 rounded-3xl border border-[#D4AF37]/30 shadow-2xl backdrop-blur-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <div className="w-10 h-10 rounded-2xl bg-[#D4AF37]/20 border border-[#D4AF37]/40 flex items-center justify-center text-[#D4AF37] shadow-inner">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
                    <span>Potensi Kerja Sama</span>
                    <span className="px-2.5 py-0.5 bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/40 rounded-full text-xs font-mono font-bold">
                      7 Program Unggulan
                    </span>
                  </h1>
                  <p className="text-xs text-slate-300">
                    Inventarisasi dan Pemetaan Peluang Kerja Sama Daerah Berdasarkan 7 Program Unggulan Kota Bontang &amp; Urusan Pemerintahan.
                  </p>
                </div>
              </div>
            </div>

            {/* ACTION BUTTON: + TAMBAH POTENSI BARU */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleOpenCreateModal}
                className="px-5 py-3 bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] hover:from-amber-300 hover:to-amber-400 text-[#0A2540] font-black text-xs rounded-2xl shadow-xl shadow-[#D4AF37]/20 border border-amber-300 flex items-center gap-2 transition-all cursor-pointer transform hover:scale-[1.02] shrink-0"
              >
                <PlusCircle className="w-4 h-4" />
                <span>+ Tambah Potensi Baru</span>
              </button>
            </div>
          </div>

          {/* 2. STATISTIC SUMMARY CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-card bg-[#0A2540]/80 p-5 rounded-2xl border border-white/10 shadow-lg flex items-center justify-between">
              <div className="space-y-1">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Program Potensi</span>
                <h3 className="text-2xl font-black text-white">{totalPrograms}</h3>
                <p className="text-[10px] text-emerald-400 font-semibold">Terdaftar di Sistem SIMKERDA</p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-blue-500/20 text-blue-300 border border-blue-500/30 flex items-center justify-center">
                <Layers className="w-6 h-6" />
              </div>
            </div>

            <div className="glass-card bg-[#0A2540]/80 p-5 rounded-2xl border border-white/10 shadow-lg flex items-center justify-between">
              <div className="space-y-1">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Estimasi Peluang PKS</span>
                <h3 className="text-2xl font-black text-[#D4AF37]">
                  {totalPotensiEstimasi > 0 ? `${totalPotensiEstimasi} Dokumen` : '0 Dokumen'}
                </h3>
                <p className="text-[10px] text-amber-300 font-semibold">Total Target Dokumen Kerja Sama</p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center justify-center">
                <FileText className="w-6 h-6" />
              </div>
            </div>

            <div className="glass-card bg-[#0A2540]/80 p-5 rounded-2xl border border-white/10 shadow-lg flex items-center justify-between">
              <div className="space-y-1">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Pilar Transformasi</span>
                <h3 className="text-2xl font-black text-purple-300">
                  {potensiList.length > 0 ? `${new Set(potensiList.map(p => p.kategoriProgram)).size} Pilar Aktif` : '7 Pilar Target'}
                </h3>
                <p className="text-[10px] text-purple-400 font-semibold">Program Prioritas Kota Bontang</p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-purple-500/20 text-purple-300 border border-purple-500/30 flex items-center justify-center">
                <Sparkles className="w-6 h-6" />
              </div>
            </div>

            <div className="glass-card bg-[#0A2540]/80 p-5 rounded-2xl border border-white/10 shadow-lg flex items-center justify-between">
              <div className="space-y-1">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">OPD Pengampu Terlibat</span>
                <h3 className="text-2xl font-black text-emerald-300">{uniqueOpds}</h3>
                <p className="text-[10px] text-emerald-400 font-semibold">Perangkat Daerah Terkoneksi</p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center justify-center">
                <Building2 className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* 3. FILTER & SEARCH CONTROLS */}
          <div className="glass-card bg-[#0A2540]/90 p-5 rounded-3xl border border-[#D4AF37]/30 shadow-xl space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              
              {/* Category & OPD Dropdown Filters */}
              <div className="flex flex-wrap items-center gap-3">
                {/* 7 Program Unggulan Filter */}
                <div className="flex items-center gap-2 bg-[#071526] p-1.5 rounded-xl border border-white/15">
                  <span className="text-[10px] text-[#D4AF37] font-bold px-2 uppercase shrink-0">🎯 Pilar Program:</span>
                  <select
                    value={selectedCategoryFilter}
                    onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                    className="bg-[#0A2540] border border-white/15 focus:border-[#D4AF37] rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none max-w-[260px] truncate font-bold"
                  >
                    <option value="all">Semua Program Unggulan (7 Pilar)</option>
                    {BONTANG_PRIORITY_PROGRAMS.map((prog) => (
                      <option key={prog.id} value={prog.name}>{prog.name}</option>
                    ))}
                  </select>
                </div>

                {/* OPD Filter */}
                <div className="flex items-center gap-2 bg-[#071526] p-1.5 rounded-xl border border-white/15">
                  <span className="text-[10px] text-slate-300 font-bold px-2 uppercase shrink-0">🏢 OPD Pengampu:</span>
                  <select
                    value={selectedOpdFilter}
                    onChange={(e) => setSelectedOpdFilter(e.target.value)}
                    className="bg-[#0A2540] border border-white/15 focus:border-[#D4AF37] rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none max-w-[240px] truncate"
                  >
                    <option value="all">Semua Perangkat Daerah</option>
                    {BONTANG_OPD_LIST.map((opd) => (
                      <option key={opd} value={opd}>{opd}</option>
                    ))}
                  </select>
                </div>

                {(selectedCategoryFilter !== 'all' || selectedOpdFilter !== 'all' || searchQuery) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategoryFilter('all');
                      setSelectedOpdFilter('all');
                      setSearchQuery('');
                    }}
                    className="text-xs text-[#D4AF37] hover:underline font-bold px-2 py-1"
                  >
                    ✕ Reset Filter
                  </button>
                )}
              </div>

              {/* Search Bar */}
              <div className="relative w-full lg:w-80">
                <input
                  type="text"
                  placeholder="Cari program, urusan, atau OPD..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl px-4 py-2.5 pl-9 text-xs text-white placeholder-slate-400 focus:outline-none"
                />
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>

            </div>
          </div>

          {/* 4. DATA TABLE */}
          <div className="glass-card bg-[#0A2540]/90 p-6 rounded-3xl border border-[#D4AF37]/30 shadow-2xl space-y-4 backdrop-blur-xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                  <BookmarkPlus className="w-5 h-5 text-[#D4AF37]" />
                  <span>Matriks Pemetaan Potensi Kerja Sama Daerah</span>
                </h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  Menampilkan <strong>{filteredList.length}</strong> data potensi kerja sama riil dari database Supabase.
                </p>
              </div>
              <span className="px-3 py-1 bg-amber-500/15 text-amber-300 border border-amber-500/30 rounded-full text-xs font-bold font-mono">
                Total: {filteredList.length} Baris
              </span>
            </div>

            {filteredList.length > 0 ? (
              <div className="overflow-x-auto scrollbar-thin">
                <table className="w-full text-left text-xs text-slate-200">
                  <thead className="bg-[#071526] text-[#D4AF37] uppercase text-[10.5px] font-black tracking-wider border-b border-white/10">
                    <tr>
                      <th className="py-3.5 px-3 text-center w-12">No</th>
                      <th className="py-3.5 px-4 min-w-[220px]">Kategori Program Unggulan</th>
                      <th className="py-3.5 px-4 min-w-[240px]">Nama Program / Rincian Aksi</th>
                      <th className="py-3.5 px-4 min-w-[200px]">OPD Pengampu</th>
                      <th className="py-3.5 px-3 min-w-[140px]">Urusan</th>
                      <th className="py-3.5 px-4 min-w-[160px] text-center">
                        Potensi Kerja Sama Melalui PKS (Jumlah Dokumen)
                      </th>
                      <th className="py-3.5 px-4 text-center w-28">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {filteredList.map((item, idx) => (
                      <tr key={item.id} className="hover:bg-white/5 transition-all group">
                        {/* 1. No */}
                        <td className="py-4 px-3 text-center font-bold text-slate-400 font-mono">
                          {idx + 1}
                        </td>

                        {/* 2. Kategori Program Unggulan */}
                        <td className="py-4 px-4">
                          <span className="px-2.5 py-1 bg-[#D4AF37]/15 text-[#D4AF37] border border-[#D4AF37]/40 rounded-xl text-[10.5px] font-black block w-fit shadow-sm">
                            🎯 {item.kategoriProgram}
                          </span>
                        </td>

                        {/* 3. Nama Program / Rincian Aksi */}
                        <td className="py-4 px-4">
                          <div className="space-y-0.5">
                            <p className="font-extrabold text-white text-xs leading-snug">
                              {item.namaProgram}
                            </p>
                            <span className="font-mono text-[9.5px] text-slate-400 block">ID: {item.id}</span>
                          </div>
                        </td>

                        {/* 4. OPD Pengampu */}
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-1.5">
                            <Building2 className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                            <span className="font-bold text-slate-200">{item.opdPengampu}</span>
                          </div>
                        </td>

                        {/* 5. Urusan */}
                        <td className="py-4 px-3">
                          <span className="px-2 py-0.5 bg-blue-500/20 text-blue-300 border border-blue-500/30 rounded-lg text-[10px] font-bold inline-block">
                            {item.urusan}
                          </span>
                        </td>

                        {/* 6. Potensi Dokumen */}
                        <td className="py-4 px-4 text-center">
                          <span className="px-3 py-1.5 bg-gradient-to-r from-emerald-500/20 to-teal-500/20 text-emerald-300 border border-emerald-500/40 rounded-xl text-xs font-black font-mono inline-block shadow-sm">
                            📄 {item.potensiDokumen}
                          </span>
                        </td>

                        {/* 7. Aksi (Edit & Delete) */}
                        <td className="py-4 px-4 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-2">
                            {/* Edit Button */}
                            <button
                              type="button"
                              onClick={() => handleOpenEditModal(item)}
                              className="p-2 bg-[#071526] hover:bg-[#D4AF37] text-slate-300 hover:text-[#0A2540] rounded-xl border border-white/10 transition-all cursor-pointer shadow-sm"
                              title="Edit Data Potensi (✏️)"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>

                            {/* Delete Button */}
                            <button
                              type="button"
                              onClick={() => setItemToDelete(item)}
                              className="p-2 bg-[#071526] hover:bg-red-500 text-slate-300 hover:text-white rounded-xl border border-white/10 transition-all cursor-pointer shadow-sm"
                              title="Hapus Data Potensi (🗑️)"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : potensiList.length === 0 ? (
              <div className="text-center py-16 px-6 bg-[#071526] rounded-2xl border border-white/10 space-y-4 max-w-xl mx-auto">
                <div className="w-14 h-14 bg-[#D4AF37]/15 border border-[#D4AF37]/30 rounded-full flex items-center justify-center mx-auto text-[#D4AF37]">
                  <BookmarkPlus className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-extrabold text-white">Belum Ada Data Potensi Kerja Sama</h3>
                  <p className="text-xs text-slate-400">
                    Database potensi kerja sama belum memiliki data. Klik tombol di bawah untuk menambahkan program potensi kerja sama pertama Anda.
                  </p>
                </div>
                <button
                  onClick={handleOpenCreateModal}
                  className="px-5 py-2.5 bg-[#D4AF37] text-[#0A2540] font-black text-xs rounded-xl shadow-lg hover:bg-amber-400 cursor-pointer"
                >
                  + Tambah Potensi Pertama
                </button>
              </div>
            ) : (
              <div className="text-center py-16 px-6 bg-[#071526] rounded-2xl border border-white/10 space-y-4 max-w-xl mx-auto">
                <div className="w-14 h-14 bg-[#D4AF37]/15 border border-[#D4AF37]/30 rounded-full flex items-center justify-center mx-auto text-[#D4AF37]">
                  <BookmarkPlus className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-extrabold text-white">Tidak ada data potensi yang sesuai filter</h3>
                  <p className="text-xs text-slate-400">
                    Coba sesuaikan kata kunci pencarian atau ubah filter Kategori Program Unggulan dan OPD.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setSelectedCategoryFilter('all');
                    setSelectedOpdFilter('all');
                    setSearchQuery('');
                  }}
                  className="px-4 py-2 bg-[#D4AF37] text-[#0A2540] font-bold text-xs rounded-xl"
                >
                  Reset Filter
                </button>
              </div>
            )}
          </div>

        </main>
      </div>

      {/* ========================================================================= */}
      {/* MODAL: TAMBAH / EDIT DATA POTENSI                                          */}
      {/* ========================================================================= */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
          <div className="bg-[#0A2540] border-2 border-[#D4AF37]/60 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl space-y-0 text-slate-100 my-8">
            
            {/* Modal Header */}
            <div className="p-6 bg-[#071526] border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/20 border border-[#D4AF37]/40 flex items-center justify-center text-[#D4AF37]">
                  {editingItem ? <Edit3 className="w-5 h-5" /> : <PlusCircle className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="text-base font-black text-white">
                    {editingItem ? 'Edit Data Potensi Kerja Sama' : 'Tambah Potensi Kerja Sama Baru'}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Petakan peluang kerja sama baru berdasarkan program aksi dan urusan pemerintahan.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-red-500/20 text-slate-300 hover:text-red-400 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmitForm} className="p-6 space-y-4 text-xs">
              
              {/* Field 1: Kategori Program Unggulan (Dropdown 7 Program) */}
              <div>
                <label className="block text-xs font-bold text-[#D4AF37] mb-1">
                  1. Kategori Program Unggulan (7 Pilar Transformasi Kota Bontang) <span className="text-red-400">*Wajib</span>
                </label>
                <select
                  value={formState.kategoriProgram}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  className="w-full bg-[#071526] border border-[#D4AF37]/50 focus:border-[#D4AF37] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none font-bold cursor-pointer"
                >
                  {BONTANG_PRIORITY_PROGRAMS.map((prog) => (
                    <option key={prog.id} value={prog.name}>{prog.name}</option>
                  ))}
                </select>
              </div>

              {/* Field 2: Nama Program / Rincian Aksi (Dropdown Terbaca Otomatis Sesuai Data + Input Fleksibel) */}
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1">
                  2. Nama Program / Rincian Aksi <span className="text-red-400">*Wajib</span>
                </label>
                <div className="space-y-2">
                  <select
                    value={currentSubPrograms.includes(formState.namaProgram) ? formState.namaProgram : '__custom__'}
                    onChange={(e) => {
                      if (e.target.value !== '__custom__') {
                        setFormState({ ...formState, namaProgram: e.target.value });
                      }
                    }}
                    className="w-full bg-[#071526] border border-[#D4AF37]/40 focus:border-[#D4AF37] rounded-xl px-3 py-2.5 text-xs text-amber-200 focus:outline-none font-semibold cursor-pointer"
                  >
                    {currentSubPrograms.map((sub, idx) => (
                      <option key={idx} value={sub}>
                        {sub}
                      </option>
                    ))}
                    <option value="__custom__">&bull; [Ketik / Ubah Kustom Manual]</option>
                  </select>
                  <input
                    type="text"
                    required
                    placeholder="Nama program atau rincian aksi..."
                    value={formState.namaProgram}
                    onChange={(e) => setFormState({ ...formState, namaProgram: e.target.value })}
                    className="w-full bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl px-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none font-medium"
                  />
                </div>
              </div>

              {/* Field 3: OPD Pengampu (Hanya 1 Pilihan / Dropdown Mandiri) */}
              <div>
                <SearchableOpdSelect
                  label={
                    <span className="flex items-center gap-1">
                      <span>3. Perangkat Daerah (OPD) Pengampu</span>
                      <span className="text-red-400">*Wajib</span>
                    </span>
                  }
                  options={BONTANG_OPD_LIST}
                  value={formState.opdPengampu}
                  onChange={(val) => setFormState({ ...formState, opdPengampu: val })}
                  placeholder="Pilih OPD Pengampu..."
                />
              </div>

              {/* Field 4: Urusan (Hanya 1 Pilihan / Dropdown Mandiri) */}
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1">
                  4. Fokus Bidang Urusan Pemerintahan <span className="text-red-400">*Wajib</span>
                </label>
                <select
                  value={formState.urusan}
                  onChange={(e) => setFormState({ ...formState, urusan: e.target.value })}
                  className="w-full bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none font-medium cursor-pointer"
                >
                  {URUSAN_PEMERINTAHAN_LIST.map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              </div>

              {/* Field 5: Potensi Dokumen (Text Input, e.g.: "11 Dokumen", "53 Dokumen") */}
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1">
                  5. Potensi Kerja Sama Melalui Perjanjian Kerja Sama (Jumlah Dokumen) <span className="text-red-400">*Wajib</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: 18 Dokumen, 53 Dokumen, 25 Dokumen"
                  value={formState.potensiDokumen}
                  onChange={(e) => setFormState({ ...formState, potensiDokumen: e.target.value })}
                  className="w-full bg-[#071526] border border-emerald-500/40 focus:border-emerald-400 rounded-xl px-4 py-2.5 text-xs text-emerald-300 placeholder-slate-500 focus:outline-none font-bold"
                />
              </div>

              {/* Modal Footer Buttons */}
              <div className="pt-4 border-t border-white/10 flex justify-end gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] hover:from-amber-300 hover:to-amber-400 text-[#0A2540] text-xs font-extrabold rounded-xl shadow-lg border border-amber-300 flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <span>Menyimpan ke Database...</span>
                  ) : (
                    <span>💾 Simpan Data Potensi</span>
                  )}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: DELETE CONFIRMATION                                                */}
      {/* ========================================================================= */}
      {itemToDelete && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-[#0A2540] border-2 border-red-500/60 rounded-3xl w-full max-w-md p-6 space-y-4 text-center shadow-2xl">
            <div className="w-14 h-14 rounded-2xl bg-red-500/20 text-red-400 border border-red-500/40 flex items-center justify-center mx-auto">
              <Trash2 className="w-7 h-7" />
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-black text-white">Hapus Data Potensi Kerja Sama?</h3>
              <p className="text-xs text-slate-300">
                Apakah Anda yakin ingin menghapus data potensi: <strong className="text-amber-300">&quot;{itemToDelete.namaProgram}&quot;</strong>? Tindakan ini tidak dapat dibatalkan.
              </p>
            </div>

            <div className="pt-2 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setItemToDelete(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="px-5 py-2 bg-red-500 hover:bg-red-600 text-white text-xs font-black rounded-xl shadow-lg border border-red-400 cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? 'Menghapus...' : 'Ya, Hapus Data'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Universal App Footer */}
      <AppFooter />
    </div>
  );
}
