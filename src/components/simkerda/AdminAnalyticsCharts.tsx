'use client';

import { reportingYear } from '@/lib/dateUtils';
import React, { useMemo, useState } from 'react';
import { 
  BarChart3, 
  PieChart, 
  TrendingUp, 
  Layers, 
  Layers3,
  Award,
  CheckCircle2,
  AlertCircle,
  Clock,
  FileSearch,
  X
} from 'lucide-react';
import { SimkerdaProposal } from '@/lib/simkerdaProposalStore';

interface AdminAnalyticsChartsProps {
  proposals: SimkerdaProposal[];
  onOpenReviewModal?: (proposal: SimkerdaProposal) => void;
  onFilterInventoryByStatus?: (statusKey: string) => void;
}

export const AdminAnalyticsCharts: React.FC<AdminAnalyticsChartsProps> = ({ 
  proposals,
  onOpenReviewModal,
  onFilterInventoryByStatus
}) => {
  const [selectedStatusModal, setSelectedStatusModal] = useState<{
    label: string;
    color: string;
    statusMatcher: (status: string) => boolean;
  } | null>(null);

  const handleOpenStatusModal = (label: string, color: string) => {
    let matcher = (status: string) => false;

    if (label.includes('Verifikasi Admin')) {
      matcher = (status: string) => {
        const s = (status || '').toUpperCase();
        return s.includes('VERIFIKASI ADMINISTRASI') || s === 'SUBMITTED' || s === 'PENDING ADMIN';
      };
    } else if (label.includes('Revisi')) {
      matcher = (status: string) => {
        const s = (status || '').toUpperCase();
        return s.includes('REVISI');
      };
    } else if (label.includes('Disetujui') || label.includes('Terbit')) {
      matcher = (status: string) => {
        const s = (status || '').toUpperCase();
        return s.includes('TERBIT') || s.includes('SELESAI') || s.includes('DISETUJUI') || s.includes('SIAP TTD');
      };
    } else if (label.includes('TKKSD') || label.includes('Pembahasan')) {
      matcher = (status: string) => {
        const s = (status || '').toUpperCase();
        const isApproved = s.includes('TERBIT') || s.includes('SELESAI') || s.includes('DISETUJUI') || s.includes('SIAP TTD');
        const isRevision = s.includes('REVISI');
        const isPendingAdmin = s.includes('VERIFIKASI ADMINISTRASI') || s === 'SUBMITTED' || s === 'PENDING ADMIN';
        return !isApproved && !isRevision && !isPendingAdmin;
      };
    }

    setSelectedStatusModal({
      label,
      color,
      statusMatcher: matcher
    });
  };

  const handleScrollToInventory = (statusLabel: string) => {
    setSelectedStatusModal(null);
    setTimeout(() => {
      const el = document.getElementById('tabel-inventaris-section');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }, 150);
  };

  const filteredModalProposals = useMemo(() => {
    if (!selectedStatusModal) return [];
    return proposals.filter(p => {
      const isSigned = Boolean(p.finalSignedPdf || p.finalSignedPdfUrl || (p as any).final_signed_pdf);
      if (selectedStatusModal.label.includes('Disetujui') || selectedStatusModal.label.includes('Terbit')) {
        if (isSigned) return true;
      }
      return selectedStatusModal.statusMatcher(p.status);
    });
  }, [proposals, selectedStatusModal]);

  // A. Top Urusan Pemerintahan Data Computation
  const topUrusanData = useMemo(() => {
    const counts: { [key: string]: number } = {};
    
    // Aggregate counts
    proposals.forEach((p) => {
      let urusans: string[] = [];

      if (p.urusan_list && Array.isArray(p.urusan_list) && p.urusan_list.length > 0) {
        urusans = p.urusan_list;
      } else if (p.urusanList && Array.isArray(p.urusanList) && p.urusanList.length > 0) {
        urusans = p.urusanList;
      } else if (typeof (p as any).urusan_list === 'string') {
        try {
          const parsed = JSON.parse((p as any).urusan_list);
          if (Array.isArray(parsed) && parsed.length > 0) urusans = parsed;
          else if (parsed) urusans = [String(parsed)];
          else urusans = [(p as any).urusan_list];
        } catch {
          urusans = [(p as any).urusan_list];
        }
      } else if (typeof p.urusanList === 'string') {
        try {
          const parsed = JSON.parse(p.urusanList);
          if (Array.isArray(parsed) && parsed.length > 0) urusans = parsed;
          else if (parsed) urusans = [String(parsed)];
          else urusans = [p.urusanList];
        } catch {
          urusans = [p.urusanList];
        }
      } else if ((p as any).urusan) {
        urusans = [(p as any).urusan];
      } else if ((p as any).fokusUrusan || (p as any).fokus_urusan) {
        urusans = [(p as any).fokusUrusan || (p as any).fokus_urusan];
      } else {
        // Fallback deduction based on OPD and Priority Program
        const opdLower = (p.opdPengampu || p.opd || '').toLowerCase();
        const progLower = (p.priorityProgramCategory || p.priorityProgramSub || '').toLowerCase();
        const titleLower = (p.judulKerjaSama || p.description || '').toLowerCase();

        if (opdLower.includes('kesehatan') || opdLower.includes('dinkes') || progLower.includes('sehat') || titleLower.includes('kesehatan') || titleLower.includes('stunting') || titleLower.includes('medis')) {
          urusans = ['Kesehatan'];
        } else if (opdLower.includes('pendidikan') || opdLower.includes('disdikbud') || progLower.includes('pintar') || titleLower.includes('sekolah') || titleLower.includes('beasiswa')) {
          urusans = ['Pendidikan'];
        } else if (opdLower.includes('lingkungan') || opdLower.includes('dlh') || titleLower.includes('sampah') || titleLower.includes('kebersihan')) {
          urusans = ['Lingkungan Hidup'];
        } else if (opdLower.includes('pupr') || opdLower.includes('pekerjaan umum') || titleLower.includes('infrastruktur') || titleLower.includes('jalan') || titleLower.includes('drainase')) {
          urusans = ['Pekerjaan Umum dan Penataan Ruang'];
        } else if (opdLower.includes('sosial') || opdLower.includes('dspm') || titleLower.includes('sosial') || titleLower.includes('bantuan')) {
          urusans = ['Sosial'];
        } else if (opdLower.includes('kominfo') || titleLower.includes('digital') || titleLower.includes('smart') || titleLower.includes('aplikasi') || titleLower.includes('jaringan')) {
          urusans = ['Komunikasi dan Informatika'];
        } else if (opdLower.includes('koperasi') || opdLower.includes('umkm') || opdLower.includes('perindag') || titleLower.includes('umkm') || titleLower.includes('pasar')) {
          urusans = ['Koperasi, Usaha Kecil dan Menengah'];
        } else if (opdLower.includes('perhubungan') || opdLower.includes('dishub') || titleLower.includes('transportasi') || titleLower.includes('lalu lintas')) {
          urusans = ['Perhubungan'];
        } else if (opdLower.includes('pemuda') || opdLower.includes('olahraga') || opdLower.includes('dispopar') || opdLower.includes('pariwisata') || titleLower.includes('wisata')) {
          urusans = ['Kepemudaan dan Olahraga'];
        } else {
          urusans = ['Perencanaan pembangunan'];
        }
      }

      urusans.forEach((u) => {
        if (u && typeof u === 'string' && u.trim() !== '') {
          const cleanU = u.trim();
          counts[cleanU] = (counts[cleanU] || 0) + 1;
        }
      });
    });

    const totalSelections = Object.values(counts).reduce((a, b) => a + b, 0) || 1;

    // Convert to sorted array
    const sorted = Object.entries(counts)
      .map(([name, count]) => ({
        name,
        count,
        percentage: Math.round((count / totalSelections) * 100),
      }))
      .sort((a, b) => b.count - a.count);

    return sorted;
  }, [proposals]);

  // B. Status Distribution Data Computation
  const statusData = useMemo(() => {
    let pending = 0;
    let revision = 0;
    let approved = 0;
    let inReview = 0;

    proposals.forEach((p) => {
      const st = (p.status || '').toUpperCase();
      const isSigned = Boolean(p.finalSignedPdf || p.finalSignedPdfUrl || (p as any).final_signed_pdf);

      if (isSigned || st.includes('TERBIT') || st.includes('SELESAI') || st.includes('DISETUJUI') || st.includes('SIAP TTD')) {
        approved++;
      } else if (st.includes('REVISI')) {
        revision++;
      } else if (st.includes('VERIFIKASI ADMINISTRASI') || st === 'SUBMITTED' || st === 'PENDING ADMIN') {
        pending++;
      } else {
        inReview++;
      }
    });

    const total = proposals.length || 1;

    return [
      { label: 'Menunggu Verifikasi Admin', count: pending, color: '#3B82F6', percentage: Math.round((pending / total) * 100) },
      { label: 'Perlu Revisi Administrasi', count: revision, color: '#EF4444', percentage: Math.round((revision / total) * 100) },
      { label: 'Dalam Pembahasan TKKSD', count: inReview, color: '#F59E0B', percentage: Math.round((inReview / total) * 100) },
      { label: 'Disetujui / Terbit Resmi', count: approved, color: '#10B981', percentage: Math.round((approved / total) * 100) },
    ];
  }, [proposals]);

  // C. Category Composition Data Computation
  const categoryData = useMemo(() => {
    let ksdd = 0;
    let sinergi = 0;
    let ksdpk = 0;

    proposals.forEach((p) => {
      if (p.category === 'KSDD') ksdd++;
      else if (p.category === 'SINERGI') sinergi++;
      else ksdpk++;
    });

    const maxCount = Math.max(ksdd, sinergi, ksdpk, 1);

    return [
      { label: 'KSDD (Antar Pemda)', count: ksdd, color: 'from-blue-500 to-indigo-600', max: maxCount },
      { label: 'Sinergi Pembangunan', count: sinergi, color: 'from-purple-500 to-pink-600', max: maxCount },
      { label: 'KSDPK (Pihak Ketiga)', count: ksdpk, color: 'from-[#D4AF37] to-amber-500', max: maxCount },
    ];
  }, [proposals]);

  // D. Monthly Trend Data Computation
  const [trendYear,setTrendYear]=useState(reportingYear());
  const trendData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const monthNamesFull = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    const monthlyCounts = new Array(12).fill(0);

    proposals.forEach((p) => {
      const dateStr = p.submittedDate || p.tanggalMulai || '';
      if (Number(dateStr.match(/\b(?:19|20)\d{2}\b/)?.[0]) !== trendYear) return;
      let matched = false;

      if (dateStr) {
        const lower = dateStr.toLowerCase();
        if (lower.includes('jan')) { monthlyCounts[0]++; matched = true; }
        else if (lower.includes('feb')) { monthlyCounts[1]++; matched = true; }
        else if (lower.includes('mar')) { monthlyCounts[2]++; matched = true; }
        else if (lower.includes('apr')) { monthlyCounts[3]++; matched = true; }
        else if (lower.includes('mei') || lower.includes('may')) { monthlyCounts[4]++; matched = true; }
        else if (lower.includes('jun')) { monthlyCounts[5]++; matched = true; }
        else if (lower.includes('jul')) { monthlyCounts[6]++; matched = true; }
        else if (lower.includes('agu') || lower.includes('agt') || lower.includes('aug')) { monthlyCounts[7]++; matched = true; }
        else if (lower.includes('sep')) { monthlyCounts[8]++; matched = true; }
        else if (lower.includes('okt') || lower.includes('oct')) { monthlyCounts[9]++; matched = true; }
        else if (lower.includes('nov')) { monthlyCounts[10]++; matched = true; }
        else if (lower.includes('des') || lower.includes('dec')) { monthlyCounts[11]++; matched = true; }

        if (!matched && dateStr.includes('-')) {
          try {
            const m = new Date(dateStr).getMonth();
            if (!isNaN(m) && m >= 0 && m < 12) {
              monthlyCounts[m]++;
              matched = true;
            }
          } catch {
            // ignore
          }
        }
      }


    });

    const maxVal = Math.max(...monthlyCounts, 4);

    return months.map((m, idx) => ({
      month: m,
      fullMonth: monthNamesFull[idx],
      count: monthlyCounts[idx],
      heightPercent: Math.round((monthlyCounts[idx] / maxVal) * 100),
    }));
  }, [proposals, trendYear]);

  return (
    <div className="space-y-6 font-sans text-white">
      
      {/* Widget Section Title */}
      {/* Widget Section Title */}
      <div className="flex items-center justify-between border-b border-white/10 pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/30 text-[#D4AF37] text-xs font-bold mb-1">
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Real-Time Executive Analytics Suite</span>
          </div>
          <p className="text-xs text-slate-300">Visualisasi statistik permohonan masuk, rekapitulasi urusan terbanyak, distribusi status, dan tren bulanan.</p>
        </div>

        <div className="hidden sm:flex items-center gap-3 bg-[#071526] px-4 py-2 rounded-xl border border-white/10 text-xs">
          <span className="text-slate-400">Total Permohonan:</span>
          <strong className="text-amber-400 font-mono text-sm">{proposals.length}</strong>
        </div>
      </div>

      {/* 2x2 Grid Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* CHART A: REKAPITULASI FOKUS URUSAN TERBANYAK (Horizontal Bar Chart) */}
        <div className="glass-card bg-[#0A2540]/90 p-6 rounded-3xl border border-[#D4AF37]/30 shadow-2xl space-y-4 backdrop-blur-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#D4AF37]" />
                <h3 className="text-xs font-extrabold text-white uppercase tracking-wider">Statistik Fokus Urusan Pemerintahan (Top Urusan)</h3>
              </div>
              <span className="text-[10px] text-slate-400 font-mono">Real-Time</span>
            </div>

            {topUrusanData.length > 0 ? (
              <div className="space-y-3 pt-4 max-h-[280px] overflow-y-auto custom-scrollbar pr-2">
                {(() => {
                  const topList = topUrusanData.slice(0, 7);
                  const maxCount = Math.max(...topList.map((item) => item.count), 1);
                  const totalSubmissions = proposals.length || 1;

                  return topList.map((item, idx) => {
                    const barWidth = Math.max(Math.round((item.count / maxCount) * 100), 12);
                    const realPercentage = Math.round((item.count / totalSubmissions) * 100);

                    return (
                      <div key={item.name} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span className="text-slate-200 truncate max-w-[260px]">{idx + 1}. {item.name}</span>
                          <span className="text-amber-400 font-mono text-[11px] shrink-0">
                            {item.count} Pengajuan <span className="text-slate-400">({realPercentage}%)</span>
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
              <div className="py-12 text-center text-slate-400 text-xs space-y-2">
                <Layers3 className="w-8 h-8 mx-auto text-slate-500 opacity-50" />
                <p>Belum ada data fokus urusan pemerintahan yang dipilih pemohon.</p>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-white/10 flex justify-between text-[11px] text-slate-400">
            <span>Total Urusan Terpilih: <strong>{topUrusanData.length} Jenis</strong></span>
            <span>Permendagri No. 22/2020</span>
          </div>
        </div>

        {/* CHART B: DISTRIBUSI STATUS PERMOHONAN (Donut Chart & Segment) */}
        <div className="glass-card bg-[#0A2540]/90 p-6 rounded-3xl border border-[#D4AF37]/30 shadow-2xl space-y-4 backdrop-blur-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <PieChart className="w-4 h-4 text-emerald-400" />
                <h3 className="text-xs font-extrabold text-white uppercase tracking-wider">Persentase Distribusi Status Permohonan</h3>
              </div>
              <span className="text-[10px] text-[#D4AF37] font-mono font-bold bg-[#D4AF37]/15 px-2 py-0.5 rounded-full border border-[#D4AF37]/30 animate-pulse">
                Klik chart/item untuk detail
              </span>
            </div>

            {proposals.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center pt-4">
                {/* SVG Donut Visualizer */}
                <div className="relative w-36 h-36 mx-auto flex items-center justify-center group cursor-pointer" title="Klik untuk melihat detail permohonan">
                  <svg viewBox="0 0 36 36" className="w-full h-full transform -rotate-90">
                    <path
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="#071526"
                      strokeWidth="3.8"
                    />
                    {statusData.map((item, i) => {
                      const strokeDash = `${item.percentage} ${100 - item.percentage}`;
                      const prevPercentages = statusData.slice(0, i).reduce((a, b) => a + b.percentage, 0);
                      const offset = 100 - prevPercentages + 25;
                      return (
                        <path
                          key={item.label}
                          onClick={() => handleOpenStatusModal(item.label, item.color)}
                          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          fill="none"
                          stroke={item.color}
                          strokeWidth="3.8"
                          strokeDasharray={strokeDash}
                          strokeDashoffset={offset}
                          className="transition-all duration-300 hover:stroke-width-[5] cursor-pointer"
                        />
                      );
                    })}
                  </svg>
                  <div 
                    onClick={() => handleOpenStatusModal('Semua Status', '#D4AF37')}
                    className="absolute flex flex-col items-center justify-center text-center group-hover:scale-110 transition-transform"
                  >
                    <span className="text-xl font-extrabold text-white font-mono">{proposals.length}</span>
                    <span className="text-[9px] text-slate-400 uppercase tracking-wider">Berkas</span>
                  </div>
                </div>

                {/* Legend List */}
                <div className="space-y-2.5 text-xs">
                  {statusData.map((st) => (
                    <div 
                      key={st.label} 
                      onClick={() => handleOpenStatusModal(st.label, st.color)}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-[#071526] border border-white/10 hover:border-[#D4AF37]/50 hover:bg-[#071526]/90 hover:scale-[1.02] cursor-pointer transition-all shadow-sm group"
                      title={`Klik untuk melihat ${st.count} berkas ${st.label}`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0 shadow-sm" style={{ backgroundColor: st.color }} />
                        <span className="text-slate-300 font-bold text-[11px] truncate max-w-[130px] group-hover:text-white transition-colors">{st.label}</span>
                      </div>
                      <span className="font-mono text-[#D4AF37] font-extrabold text-[11px] group-hover:scale-110 transition-transform">{st.count} ({st.percentage}%)</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-slate-400 text-xs space-y-2">
                <PieChart className="w-8 h-8 mx-auto text-slate-500 opacity-50" />
                <p>Belum ada permohonan terdaftar untuk menghitung persentase status.</p>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-white/10 text-[11px] text-slate-400 text-right">
            <span>Workflow Status: Stage 1 &bull; Stage 2</span>
          </div>
        </div>

        {/* CHART C: KOMPOSISI KATEGORI MITRA (Bar Chart) */}
        <div className="glass-card bg-[#0A2540]/90 p-6 rounded-3xl border border-[#D4AF37]/30 shadow-2xl space-y-4 backdrop-blur-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-purple-400" />
                <h3 className="text-xs font-extrabold text-white uppercase tracking-wider">Komposisi Kategori Pemohon / Mitra</h3>
              </div>
              <span className="text-[10px] text-slate-400 font-mono">Mitra Categorization</span>
            </div>

            {proposals.length > 0 ? (
              <div className="space-y-4 pt-4">
                {categoryData.map((cat) => (
                  <div key={cat.label} className="space-y-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-extrabold text-slate-200">{cat.label}</span>
                      <span className="font-mono text-[#D4AF37] font-bold">{cat.count} Permohonan</span>
                    </div>
                    <div className="w-full h-3 bg-[#071526] rounded-full overflow-hidden border border-white/10 p-0.5">
                      <div 
                        className={`h-full rounded-full bg-gradient-to-r ${cat.color} transition-all duration-700 shadow-md`}
                        style={{ width: `${Math.max(Math.round((cat.count / cat.max) * 100), 10)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-12 text-center text-slate-400 text-xs space-y-2">
                <BarChart3 className="w-8 h-8 mx-auto text-slate-500 opacity-50" />
                <p>Belum ada data kategori permohonan yang tercatat.</p>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-white/10 text-[11px] text-slate-400 flex justify-between">
            <span>Mitra Swasta, Pemda, & Sinergi</span>
            <span>Klasifikasi Legal</span>
          </div>
        </div>

        {/* CHART D: TREN VOLUME PENGAJUAN (Line / Trend Chart) */}
        <div className="glass-card bg-[#0A2540]/90 p-6 rounded-3xl border border-[#D4AF37]/30 shadow-2xl space-y-4 backdrop-blur-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-amber-400" />
                <h3 className="text-xs font-extrabold text-white uppercase tracking-wider">Tren Volume Permohonan Kerja Sama (Tahun {trendYear})</h3>
              </div>
              <select aria-label="Tahun tren permohonan" className="bg-[#071526] rounded-lg px-2 py-1 text-sm" value={trendYear} onChange={e=>setTrendYear(Number(e.target.value))}>{Array.from({length:reportingYear()-2019},(_,i)=>reportingYear()-i).map(y=><option key={y}>{y}</option>)}</select>
            </div>

            {proposals.length > 0 ? (
              <div className="pt-4 space-y-3">
                {/* 1. VERTIKAL BAR CHART 12 BULAN */}
                <div className="h-44 flex items-end justify-between gap-1.5 bg-[#071526] p-3.5 pt-7 rounded-2xl border border-white/10 relative">
                  {trendData.map((d) => {
                    const hasCount = d.count > 0;
                    return (
                      <div 
                        key={d.month} 
                        className="flex-1 flex flex-col items-center justify-end h-full gap-1 group relative cursor-pointer"
                        title={`${d.fullMonth} ${trendYear}: ${d.count} Permohonan Masuk`}
                      >
                        {/* 3. FLOATING TOOLTIP ON HOVER / KLIK */}
                        <div className="absolute -top-10 opacity-0 group-hover:opacity-100 transition-all duration-200 bg-[#0A2540] text-white border border-[#D4AF37] font-bold text-[10px] px-2.5 py-1 rounded-xl shadow-2xl pointer-events-none whitespace-nowrap z-30 transform group-hover:-translate-y-1">
                          <span className="text-[#D4AF37]">{d.fullMonth} {trendYear}</span>: <strong>{d.count} Permohonan Masuk</strong>
                        </div>

                        {/* 2. PENAMPILAN LABEL ANGKA / JUMLAH DOKUMEN DI ATAS BAR */}
                        <div className="shrink-0 mb-0.5 transition-transform group-hover:scale-125">
                          {hasCount ? (
                            <span className="text-[10px] font-extrabold text-[#D4AF37] font-mono bg-[#D4AF37]/20 px-1.5 py-0.5 rounded-full border border-[#D4AF37]/40 shadow-sm">
                              {d.count}
                            </span>
                          ) : (
                            <span className="text-[9px] font-mono text-slate-500 font-bold opacity-60">
                              0
                            </span>
                          )}
                        </div>

                        {/* 3. BAR COLUMNS GRADIENT WITH GOVSPHERE THEME */}
                        <div className="w-full flex-1 flex items-end justify-center">
                          <div 
                            className={`w-full max-w-[24px] rounded-t-md transition-all duration-500 group-hover:brightness-125 group-hover:scale-x-110 shadow-lg ${
                              hasCount 
                                ? 'bg-gradient-to-t from-amber-500 via-amber-400 to-[#D4AF37] shadow-amber-500/20 border-t-2 border-amber-200' 
                                : 'bg-slate-800/40 border-t border-slate-700/50'
                            }`}
                            style={{ height: hasCount ? `${Math.max(d.heightPercent, 18)}%` : '4px' }}
                          />
                        </div>

                        {/* Month Label Sumbu-X */}
                        <span className="text-[10px] text-slate-400 font-mono font-bold group-hover:text-[#D4AF37] transition-colors mt-1">
                          {d.month}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-slate-400 text-xs space-y-2">
                <TrendingUp className="w-8 h-8 mx-auto text-slate-500 opacity-50" />
                <p>Belum ada tren grafik bulanan permohonan masuk.</p>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-white/10 text-[11px] text-slate-400 flex justify-between">
            <span>Periode: Jan - Des {trendYear}</span>
            <span>Statistik Pemda Bontang</span>
          </div>
        </div>

      </div>

      {/* MODAL POPUP PORTAL DETAIL STATUS PERMOHONAN */}
      {selectedStatusModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn font-sans text-white">
          <div className="glass-card bg-[#0A2540] border border-[#D4AF37]/50 w-full max-w-5xl rounded-3xl overflow-hidden shadow-2xl space-y-0">
            
            {/* Modal Header */}
            <div className="bg-[#071526] px-6 py-4 border-b border-white/10 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div 
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-extrabold shadow-md shrink-0"
                  style={{ backgroundColor: selectedStatusModal.color }}
                >
                  <PieChart className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-extrabold text-white">
                      Daftar Permohonan: {selectedStatusModal.label}
                    </h3>
                    <span 
                      className="px-2.5 py-0.5 text-[10px] font-extrabold rounded-full border"
                      style={{ 
                        backgroundColor: `${selectedStatusModal.color}20`,
                        color: selectedStatusModal.color,
                        borderColor: `${selectedStatusModal.color}60`
                      }}
                    >
                      {filteredModalProposals.length} Berkas
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">Daftar permohonan yang saat ini berada pada tahap status ini.</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleScrollToInventory(selectedStatusModal.label)}
                  className="px-3.5 py-1.5 bg-[#D4AF37]/20 hover:bg-[#D4AF37] text-[#D4AF37] hover:text-[#0A2540] border border-[#D4AF37]/40 rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
                  title="Filter Tabel Utama & Scroll ke Bawah"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Filter Tabel Utama &amp; Scroll</span>
                </button>

                <button
                  onClick={() => setSelectedStatusModal(null)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Table Content */}
            <div className="p-6 max-h-[60vh] overflow-y-auto custom-scrollbar">
              {filteredModalProposals.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-white/10 text-slate-400 font-extrabold text-[11px] uppercase tracking-wider bg-[#071526]/60">
                        <th className="py-3 px-4">1. No. Tiket &amp; Kategori</th>
                        <th className="py-3 px-4">2. Judul Kerja Sama</th>
                        <th className="py-3 px-4">3. Nama Pemohon / Mitra</th>
                        <th className="py-3 px-4">4. OPD Pengampu</th>
                        <th className="py-3 px-4">5. Tanggal Pengajuan</th>
                        <th className="py-3 px-4 text-center">6. Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {filteredModalProposals.map((item) => (
                        <tr key={item.id} className="hover:bg-white/5 transition-colors">
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span className="font-mono text-[#D4AF37] font-extrabold block text-xs">{item.id}</span>
                            <span className="px-2 py-0.5 bg-[#D4AF37]/15 text-[#D4AF37] text-[9px] font-bold rounded-full border border-[#D4AF37]/30 inline-block mt-0.5">
                              {item.category} &bull; {item.docType}
                            </span>
                          </td>
                          <td className="py-3 px-4 max-w-xs font-semibold text-white leading-relaxed">
                            {item.judulKerjaSama || item.description}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span className="font-bold text-slate-200 block text-xs">{item.applicantInstitution}</span>
                            <span className="text-[10px] text-slate-400">PIC: {item.contactPerson}</span>
                          </td>
                          <td className="py-3 px-4 text-slate-300 whitespace-nowrap">{item.opdPengampu || item.opd}</td>
                          <td className="py-3 px-4 font-mono text-slate-300 whitespace-nowrap">{item.submittedDate}</td>
                          <td className="py-3 px-4 text-center whitespace-nowrap">
                            <button
                              onClick={() => {
                                setSelectedStatusModal(null);
                                if (onOpenReviewModal) {
                                  onOpenReviewModal(item);
                                }
                              }}
                              className="px-3 py-1.5 bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] hover:from-amber-300 hover:to-amber-400 text-[#0A2540] font-extrabold text-[11px] rounded-xl shadow-md flex items-center gap-1.5 mx-auto hover:scale-105 transition-all"
                            >
                              <FileSearch className="w-3.5 h-3.5" />
                              <span>Buka Detail / Reviu</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="py-12 text-center text-slate-400 text-xs space-y-2">
                  <PieChart className="w-8 h-8 mx-auto text-slate-500 opacity-50" />
                  <p>Tidak ada permohonan dengan status "{selectedStatusModal.label}".</p>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="bg-[#071526] px-6 py-3 border-t border-white/10 flex justify-between items-center text-xs text-slate-400">
              <span>Total Permohonan: <strong>{filteredModalProposals.length} Berkas</strong></span>
              <button
                onClick={() => setSelectedStatusModal(null)}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl"
              >
                Tutup
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
