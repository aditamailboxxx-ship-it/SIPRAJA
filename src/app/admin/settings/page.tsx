'use client';

import { reportingYear } from '@/lib/dateUtils';
import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  ShieldAlert, 
  ShieldCheck, 
  Search, 
  Filter, 
  RefreshCw, 
  Download, 
  Clock, 
  User, 
  Building2, 
  FileText, 
  Layers, 
  ArrowLeft, 
  CheckCircle2, 
  Lock, 
  Database,
  Activity,
  Code,
  X,
  ChevronRight,
  Eye,
  Calendar,
  CalendarDays
} from 'lucide-react';
import { 
  getSimkerdaSession, 
  getCurrentUserFromSupabase,
  isSuperAdminRole, 
  SimkerdaUser 
} from '@/lib/simkerdaAuth';
import { fetchAuditLogsFromSupabase, AuditLogItem } from '@/lib/auditLogger';
import { SimkerdaNavbar } from '@/components/simkerda/Navbar';
import { AppFooter } from '@/components/layout/AppFooter';

export default function AdminSettingsAuditPage() {
  const router = useRouter();

  const [currentUser, setCurrentUser] = useState<SimkerdaUser | null>(null);
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedModule, setSelectedModule] = useState<string>('ALL');
  const [selectedRole, setSelectedRole] = useState<string>('ALL');
  const [selectedLogDetail, setSelectedLogDetail] = useState<AuditLogItem | null>(null);

  // Date Range Filter States
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [activeDatePreset, setActiveDatePreset] = useState<'ALL' | 'TODAY' | 'LAST_7_DAYS' | 'THIS_MONTH' | 'CURRENT_YEAR' | 'CUSTOM'>('ALL');

  // Check role authorization on mount
  useEffect(() => {
    document.title = 'Pengaturan Sistem & Audit Log | SIPRAJA Admin';

    const checkAccess = async () => {
      const session = getSimkerdaSession();
      setCurrentUser(session);

      const hasAdmin = isSuperAdminRole(session?.role);
      if (hasAdmin) {
        setIsAuthorized(true);
      }

      try {
        const freshUser = await getCurrentUserFromSupabase();
        if (freshUser) {
          setCurrentUser(freshUser);
          setIsAuthorized(isSuperAdminRole(freshUser.role));
        } else if (!hasAdmin) {
          setIsAuthorized(false);
        }
      } catch {
        if (!hasAdmin) setIsAuthorized(false);
      }
    };

    checkAccess();
  }, []);

  // Format Date to YYYY-MM-DD
  const formatDateStr = (date: Date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  // Preset Handlers
  const handlePresetSelect = (preset: 'ALL' | 'TODAY' | 'LAST_7_DAYS' | 'THIS_MONTH' | 'CURRENT_YEAR') => {
    const now = new Date();
    setActiveDatePreset(preset);

    switch (preset) {
      case 'ALL':
        setStartDate('');
        setEndDate('');
        break;
      case 'TODAY': {
        const todayStr = formatDateStr(now);
        setStartDate(todayStr);
        setEndDate(todayStr);
        break;
      }
      case 'LAST_7_DAYS': {
        const past7 = new Date();
        past7.setDate(now.getDate() - 7);
        setStartDate(formatDateStr(past7));
        setEndDate(formatDateStr(now));
        break;
      }
      case 'THIS_MONTH': {
        const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
        setStartDate(formatDateStr(firstDay));
        setEndDate(formatDateStr(now));
        break;
      }
      case 'CURRENT_YEAR':
        setStartDate(reportingYear()+'-01-01');
        setEndDate(reportingYear()+'-12-31');
        break;
    }
  };

  // Load audit logs with date range query and filters
  const loadLogs = async () => {
    setIsLoading(true);
    try {
      const data = await fetchAuditLogsFromSupabase({
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        selectedModul: selectedModule,
        selectedRole: selectedRole,
      });
      setLogs(data);
    } catch (e) {
      console.error('Error fetching audit logs:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthorized) {
      loadLogs();
    }
  }, [isAuthorized, startDate, endDate, selectedModule, selectedRole]);

  // Filtered logs calculation (Module, Role, Search Query, and Date Range)
  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const logModule = log.modul || log.module;
      const logRole = log.role || log.user_role;

      // Filter by module
      if (selectedModule !== 'ALL' && logModule !== selectedModule) {
        return false;
      }
      // Filter by role
      if (selectedRole !== 'ALL' && logRole !== selectedRole) {
        return false;
      }
      // Filter by date range (local check fallback)
      if (startDate) {
        const logDate = new Date(log.created_at).getTime();
        const startTs = new Date(`${startDate}T00:00:00.000Z`).getTime();
        if (logDate < startTs) return false;
      }
      if (endDate) {
        const logDate = new Date(log.created_at).getTime();
        const endTs = new Date(`${endDate}T23:59:59.999Z`).getTime();
        if (logDate > endTs) return false;
      }
      // Filter by search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = (log.nama_pengguna || log.user_name || '').toLowerCase().includes(q);
        const matchesAction = (log.aksi || log.action || '').toLowerCase().includes(q);
        const matchesInst = (log.instansi || log.institution_name || '').toLowerCase().includes(q);
        const matchesRecord = (log.id_rekord || log.record_id || '').toLowerCase().includes(q);
        const matchesModule = logModule.toLowerCase().includes(q);
        return matchesName || matchesAction || matchesInst || matchesRecord || matchesModule;
      }
      return true;
    });
  }, [logs, selectedModule, selectedRole, searchQuery, startDate, endDate]);

  // Export to CSV (reflects filtered results in WITA timezone)
  const handleExportCsv = () => {
    if (filteredLogs.length === 0) return;

    const headers = ['Waktu (WITA)', 'Pengguna', 'Role', 'Instansi/OPD', 'Modul', 'Aksi', 'ID Rekord', 'User Agent'];
    const rows = filteredLogs.map((l) => [
      `"${new Date(l.created_at).toLocaleString('id-ID', { timeZone: 'Asia/Makassar' })} WITA"`,
      `"${l.nama_pengguna || l.user_name}"`,
      `"${l.role || l.user_role}"`,
      `"${l.instansi || l.institution_name}"`,
      `"${l.modul || l.module}"`,
      `"${l.aksi || l.action}"`,
      `"${l.id_rekord || l.record_id || '-'}"`,
      `"${(l.user_agent || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    const dateTag = startDate && endDate ? `${startDate}_sd_${endDate}` : new Date().toISOString().split('T')[0];
    link.setAttribute('download', `sipraja-audit-logs-${dateTag}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // If authorization check is still resolving
  if (isAuthorized === null) {
    return (
      <div className="min-h-screen bg-[#071526] text-white flex items-center justify-center font-sans">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="w-8 h-8 text-[#D4AF37] animate-spin" />
          <p className="text-xs text-slate-300 font-bold">Memverifikasi Hak Akses Administrator...</p>
        </div>
      </div>
    );
  }

  // 403 Forbidden View for non-SUPER_ADMIN users
  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-[#071526] text-white flex flex-col font-sans">
        <SimkerdaNavbar title="Akses Dibatasi" subtitle="SIPRAJA Security Guard" />
        
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-[#0A2540] border border-red-500/40 rounded-2xl p-8 text-center space-y-4 shadow-2xl backdrop-blur-xl">
            <div className="w-16 h-16 rounded-full bg-red-500/20 border border-red-500/40 flex items-center justify-center mx-auto text-red-400">
              <Lock className="w-8 h-8" />
            </div>

            <span className="inline-block px-3 py-1 bg-red-500/20 text-red-300 border border-red-500/40 rounded-full text-[11px] font-extrabold uppercase tracking-wider">
              Error 403 &bull; Akses Terbatas
            </span>

            <h2 className="text-xl font-extrabold text-white">
              Khusus Administrator Bagian Pemerintahan
            </h2>

            <p className="text-xs text-slate-300 leading-relaxed">
              Halaman Pengaturan Sistem dan Jejak Audit Log Keamanan hanya dapat diakses oleh akun dengan peran <strong>SUPER_ADMIN</strong>.
            </p>

            <div className="pt-2">
              <Link
                href="/portal"
                className="inline-flex items-center justify-center gap-2 w-full py-3 px-4 bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] text-[#0A2540] font-extrabold text-xs rounded-xl shadow-lg hover:scale-105 transition-all"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali ke Portal Hub</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Module Badges mapping
  const getModuleBadge = (mod: string) => {
    switch (mod) {
      case 'AUTH':
        return 'bg-purple-500/20 text-purple-300 border-purple-500/40';
      case 'OTDA_FASILITASI':
        return 'bg-blue-500/20 text-blue-300 border-blue-500/40';
      case 'SIMKERDA':
        return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
      case 'MONOGRAFI':
        return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
      case 'ADPEM':
        return 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40';
      case 'LPPD':
        return 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40';
      default:
        return 'bg-slate-500/20 text-slate-300 border-slate-500/40';
    }
  };

  return (
    <div className="min-h-screen bg-[#071526] text-white flex flex-col font-sans selection:bg-[#D4AF37] selection:text-[#0A2540]">
      {/* Universal Top Navbar */}
      <SimkerdaNavbar 
        title="Pengaturan Sistem & Audit Log" 
        subtitle="Sekretariat Daerah Kota Bontang" 
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Top Header & Breadcrumb */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Link
                href="/portal"
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#0A2540] hover:bg-[#D4AF37] text-slate-300 hover:text-[#0A2540] border border-[#D4AF37]/30 rounded-xl text-xs font-bold transition-all"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Portal Hub</span>
              </Link>
              <span className="text-slate-500 text-xs">/</span>
              <span className="text-xs text-amber-400 font-bold">Audit Trail & Security</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-3">
              <ShieldCheck className="w-8 h-8 text-[#D4AF37]" />
              <span>Pusat Audit Log & Pengaturan Sistem</span>
            </h1>
            <p className="text-xs text-slate-300 mt-1">
              Rekaman jejak aktivitas pengguna, autentikasi, mutasi data, dan kepatuhan sistem SIPRAJA Kota Bontang.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={loadLogs}
              disabled={isLoading}
              className="px-3.5 py-2.5 bg-[#0A2540] hover:bg-[#D4AF37]/15 text-[#D4AF37] border border-[#D4AF37]/40 hover:border-[#D4AF37] rounded-xl text-xs font-bold transition-all flex items-center gap-2 shadow-md disabled:opacity-50 cursor-pointer"
              title="Segarkan Log"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Segarkan</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredLogs.length === 0}
              className="px-4 py-2.5 bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] hover:from-amber-300 hover:to-amber-400 text-[#0A2540] font-extrabold text-xs rounded-xl shadow-lg transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Ekspor CSV</span>
            </button>
          </div>
        </div>

        {/* Metric Cards Banner */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-[#0A2540]/80 border border-[#D4AF37]/30 rounded-2xl p-4.5 backdrop-blur-md shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-2">
              <span>Total Jejak Audit</span>
              <Database className="w-4 h-4 text-[#D4AF37]" />
            </div>
            <div className="text-2xl font-black text-white">{logs.length}</div>
            <div className="text-[10px] text-emerald-400 font-semibold mt-1">
              &bull; Rekaman aktif terkonsolidasi
            </div>
          </div>

          <div className="bg-[#0A2540]/80 border border-[#D4AF37]/30 rounded-2xl p-4.5 backdrop-blur-md shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-2">
              <span>Aktivitas Hasil Filter</span>
              <Filter className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-2xl font-black text-amber-400">{filteredLogs.length}</div>
            <div className="text-[10px] text-slate-400 mt-1">
              Dari {logs.length} total rekaman
            </div>
          </div>

          <div className="bg-[#0A2540]/80 border border-[#D4AF37]/30 rounded-2xl p-4.5 backdrop-blur-md shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-2">
              <span>Status Keamanan SSO</span>
              <ShieldAlert className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-black text-emerald-400">Terlindungi</div>
            <div className="text-[10px] text-slate-400 mt-1">
              Idle auto-logout & SSO aktif
            </div>
          </div>

          <div className="bg-[#0A2540]/80 border border-[#D4AF37]/30 rounded-2xl p-4.5 backdrop-blur-md shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-2">
              <span>Tingkat Kepatuhan (Audit)</span>
              <CheckCircle2 className="w-4 h-4 text-blue-400" />
            </div>
            <div className="text-2xl font-black text-blue-400">100%</div>
            <div className="text-[10px] text-slate-400 mt-1">
              Standar SPBE Pemkot Bontang
            </div>
          </div>
        </div>

        {/* Filter and Search Bar with Date Range Picker */}
        <div className="bg-[#0A2540]/90 border border-white/15 rounded-2xl p-5 mb-6 backdrop-blur-xl space-y-4 shadow-xl">
          
          {/* Row 1: Search Box, Module Filter, Role Filter */}
          <div className="flex flex-col md:flex-row items-center gap-3">
            {/* Search Box */}
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari berdasarkan nama pengguna, aksi, instansi, atau ID tiket..."
                className="w-full bg-[#071526] border border-white/10 focus:border-[#D4AF37] rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-3 text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Module Filter */}
            <div className="flex items-center gap-2 w-full md:w-auto">
              <select
                value={selectedModule}
                onChange={(e) => setSelectedModule(e.target.value)}
                className="bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none w-full md:w-44"
              >
                <option value="ALL">Semua Modul</option>
                <option value="AUTH">AUTH (Otentikasi)</option>
                <option value="OTDA_FASILITASI">OTDA Fasilitasi</option>
                <option value="SIMKERDA">SIMKERDA</option>
                <option value="MONOGRAFI">Monografi Wilayah</option>
                <option value="ADPEM">Administrasi Pemerintahan</option>
                <option value="LPPD">e-LPPD</option>
                <option value="SETTINGS">Pengaturan Sistem</option>
              </select>

              {/* Role Filter */}
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none w-full md:w-44"
              >
                <option value="ALL">Semua Role</option>
                <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                <option value="TKKSD">TKKSD</option>
                <option value="ADMIN_OPD">ADMIN_OPD</option>
                <option value="ADMIN_KECAMATAN">ADMIN_KECAMATAN</option>
                <option value="ADMIN_KELURAHAN">ADMIN_KELURAHAN</option>
                <option value="MITRA">MITRA</option>
                <option value="TAMU">TAMU</option>
              </select>
            </div>
          </div>

          {/* Row 2: Date Range Picker & Quick Presets */}
          <div className="pt-3 border-t border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            
            {/* Quick Presets */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-bold text-slate-400 mr-1 flex items-center gap-1.5">
                <CalendarDays className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>Rentang Waktu:</span>
              </span>

              <button
                type="button"
                onClick={() => handlePresetSelect('ALL')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeDatePreset === 'ALL' && !startDate && !endDate
                    ? 'bg-[#D4AF37] text-[#0A2540] font-black shadow-md'
                    : 'bg-[#071526] text-slate-300 hover:text-white border border-white/10 hover:border-[#D4AF37]/40'
                }`}
              >
                Semua
              </button>

              <button
                type="button"
                onClick={() => handlePresetSelect('TODAY')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeDatePreset === 'TODAY'
                    ? 'bg-[#D4AF37] text-[#0A2540] font-black shadow-md'
                    : 'bg-[#071526] text-slate-300 hover:text-white border border-white/10 hover:border-[#D4AF37]/40'
                }`}
              >
                Hari Ini
              </button>

              <button
                type="button"
                onClick={() => handlePresetSelect('LAST_7_DAYS')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeDatePreset === 'LAST_7_DAYS'
                    ? 'bg-[#D4AF37] text-[#0A2540] font-black shadow-md'
                    : 'bg-[#071526] text-slate-300 hover:text-white border border-white/10 hover:border-[#D4AF37]/40'
                }`}
              >
                7 Hari Terakhir
              </button>

              <button
                type="button"
                onClick={() => handlePresetSelect('THIS_MONTH')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeDatePreset === 'THIS_MONTH'
                    ? 'bg-[#D4AF37] text-[#0A2540] font-black shadow-md'
                    : 'bg-[#071526] text-slate-300 hover:text-white border border-white/10 hover:border-[#D4AF37]/40'
                }`}
              >
                Bulan Ini
              </button>

              <button
                type="button"
                onClick={() => handlePresetSelect('CURRENT_YEAR')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeDatePreset === 'CURRENT_YEAR'
                    ? 'bg-[#D4AF37] text-[#0A2540] font-black shadow-md'
                    : 'bg-[#071526] text-slate-300 hover:text-white border border-white/10 hover:border-[#D4AF37]/40'
                }`}
              >
                Tahun {reportingYear()}
              </button>
            </div>

            {/* Custom Date Inputs */}
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 bg-[#071526] px-3 py-1.5 rounded-xl border border-white/10">
                <span className="text-[10px] text-slate-400 font-bold">Mulai:</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    setActiveDatePreset('CUSTOM');
                  }}
                  className="bg-transparent text-xs text-white focus:outline-none cursor-pointer [color-scheme:dark]"
                />
              </div>

              <span className="text-slate-500 text-xs font-bold">s/d</span>

              <div className="flex items-center gap-1.5 bg-[#071526] px-3 py-1.5 rounded-xl border border-white/10">
                <span className="text-[10px] text-slate-400 font-bold">Akhir:</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    setActiveDatePreset('CUSTOM');
                  }}
                  className="bg-transparent text-xs text-white focus:outline-none cursor-pointer [color-scheme:dark]"
                />
              </div>

              {(startDate || endDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setStartDate('');
                    setEndDate('');
                    setActiveDatePreset('ALL');
                  }}
                  className="px-2.5 py-1.5 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 rounded-xl text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                  title="Reset Filter Tanggal"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>

          </div>

        </div>

        {/* Audit Logs Table Card */}
        <div className="bg-[#0A2540]/90 border border-[#D4AF37]/30 rounded-2xl shadow-2xl overflow-hidden backdrop-blur-xl">
          
          <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#D4AF37]" />
              <span>Tabel Log Audit Interaktif</span>
            </h2>
            <span className="text-xs text-slate-400">
              Menampilkan {filteredLogs.length} dari {logs.length} data
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#071526] text-slate-300 border-b border-white/10 uppercase tracking-wider text-[10px] font-bold">
                  <th className="py-3.5 px-4">Waktu (WITA)</th>
                  <th className="py-3.5 px-4">Nama Pengguna</th>
                  <th className="py-3.5 px-4">Role & Instansi</th>
                  <th className="py-3.5 px-4">Modul & Aksi</th>
                  <th className="py-3.5 px-4">ID Rekord</th>
                  <th className="py-3.5 px-4 text-center">Detail Metadata</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#D4AF37] mb-2" />
                      <p>Memuat rekaman log dari database Supabase...</p>
                    </td>
                  </tr>
                ) : filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      <ShieldAlert className="w-8 h-8 mx-auto text-slate-500 mb-2" />
                      <p className="font-bold text-slate-300">Tidak ada log aktivitas yang cocok.</p>
                      <p className="text-[11px] text-slate-500 mt-1">Coba sesuaikan kata kunci pencarian atau filter modul.</p>
                    </td>
                  </tr>
                ) : (
                  filteredLogs.map((log, idx) => (
                    <tr 
                      key={log.id || idx}
                      className="hover:bg-white/[0.04] transition-colors group cursor-pointer"
                      onClick={() => setSelectedLogDetail(log)}
                    >
                      {/* 1. Waktu */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 text-slate-300 font-mono text-[11px]">
                          <Clock className="w-3.5 h-3.5 text-slate-500" />
                          <span>{new Date(log.created_at).toLocaleString('id-ID', { timeZone: 'Asia/Makassar' })} WITA</span>
                        </div>
                      </td>

                      {/* 2. Pengguna */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#D4AF37] to-amber-600 text-[#0A2540] font-black text-[10px] flex items-center justify-center shrink-0 shadow-sm">
                            {(log.nama_pengguna || log.user_name).substring(0, 2).toUpperCase()}
                          </div>
                          <span className="font-bold text-white group-hover:text-amber-300 transition-colors truncate max-w-[180px]" title={log.nama_pengguna || log.user_name}>
                            {log.nama_pengguna || log.user_name}
                          </span>
                        </div>
                      </td>

                      {/* 3. Role & Instansi */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col gap-0.5 max-w-[200px]">
                          <span className="font-extrabold text-[10px] text-amber-400">
                            {log.role || log.user_role}
                          </span>
                          <span className="text-[10px] text-slate-400 truncate" title={log.instansi || log.institution_name}>
                            {log.instansi || log.institution_name}
                          </span>
                        </div>
                      </td>

                      {/* 4. Modul & Aksi */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col items-start gap-1">
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold border ${getModuleBadge(log.modul || log.module)}`}>
                            {log.modul || log.module}
                          </span>
                          <span className="font-mono text-[11px] text-slate-200 font-semibold">
                            {log.aksi || log.action}
                          </span>
                        </div>
                      </td>

                      {/* 5. ID Rekord */}
                      <td className="py-3.5 px-4">
                        {(log.id_rekord || log.record_id) && (log.id_rekord !== '-' && log.record_id !== '-') ? (
                          <span className="px-2 py-1 rounded bg-white/5 border border-white/10 font-mono text-[10px] text-[#D4AF37]">
                            {log.id_rekord || log.record_id}
                          </span>
                        ) : (
                          <span className="text-slate-500 font-mono text-[10px]">-</span>
                        )}
                      </td>

                      {/* 6. Aksi Detail */}
                      <td className="py-3.5 px-4 text-center">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedLogDetail(log);
                          }}
                          className="px-2.5 py-1.5 bg-[#071526] hover:bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/40 rounded-lg text-[10px] font-bold transition-all inline-flex items-center gap-1 shadow-sm"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Lihat JSON</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

        </div>

      </main>

      {/* Detail JSON Metadata Modal */}
      {selectedLogDetail && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#0A2540] border border-[#D4AF37]/40 rounded-2xl max-w-2xl w-full p-6 text-white shadow-2xl overflow-hidden relative transform transition-all">
            
            <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-4">
              <div className="flex items-center gap-2">
                <Code className="w-5 h-5 text-[#D4AF37]" />
                <h3 className="text-base font-bold text-white">
                  Detail Metadata Audit Log
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setSelectedLogDetail(null)}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-[#071526] p-3 rounded-xl border border-white/5">
                  <span className="text-[10px] text-slate-400 block mb-0.5">Pengguna & Role:</span>
                  <strong className="text-white">{selectedLogDetail.nama_pengguna || selectedLogDetail.user_name}</strong>
                  <span className="text-[#D4AF37] block text-[11px] font-mono font-bold mt-0.5">
                    {selectedLogDetail.role || selectedLogDetail.user_role}
                  </span>
                  <span className="text-slate-400 block text-[10px] mt-0.5 truncate">
                    {selectedLogDetail.instansi || selectedLogDetail.institution_name}
                  </span>
                </div>

                <div className="bg-[#071526] p-3 rounded-xl border border-white/5">
                  <span className="text-[10px] text-slate-400 block mb-0.5">Modul & Aksi:</span>
                  <span className={`inline-block px-2 py-0.2 rounded text-[9px] font-bold border mb-1 ${getModuleBadge(selectedLogDetail.modul || selectedLogDetail.module)}`}>
                    {selectedLogDetail.modul || selectedLogDetail.module}
                  </span>
                  <strong className="text-white block font-mono text-[11px]">{selectedLogDetail.aksi || selectedLogDetail.action}</strong>
                  <span className="text-slate-400 block text-[10px] font-mono mt-0.5">
                    ID: {selectedLogDetail.id_rekord || selectedLogDetail.record_id || '-'}
                  </span>
                </div>
              </div>

              {/* User Agent */}
              {selectedLogDetail.user_agent && (
                <div className="bg-[#071526] p-3 rounded-xl border border-white/5 text-[11px]">
                  <span className="text-[10px] text-slate-400 block mb-1">User Agent & Perangkat:</span>
                  <p className="font-mono text-slate-300 break-all">{selectedLogDetail.user_agent}</p>
                </div>
              )}

              {/* JSON Details */}
              <div>
                <span className="text-xs text-slate-300 font-bold block mb-1.5">
                  Metadata JSON Payload:
                </span>
                <pre className="bg-[#071526] border border-white/10 rounded-xl p-4 text-[11px] font-mono text-amber-300 overflow-x-auto max-h-56">
                  {JSON.stringify(selectedLogDetail.detail_metadata || selectedLogDetail.details || {}, null, 2)}
                </pre>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-white/10 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedLogDetail(null)}
                className="px-5 py-2 bg-[#D4AF37] hover:bg-amber-300 text-[#0A2540] font-extrabold text-xs rounded-xl shadow-md cursor-pointer"
              >
                Tutup Jendela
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
