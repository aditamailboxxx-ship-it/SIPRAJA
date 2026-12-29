'use client';

import React from 'react';
import { APP_CONFIG, LEGAL_FOUNDATIONS } from '@/data/config';
import { Info, Scale, ShieldCheck, Zap, FileText, CheckCircle2 } from 'lucide-react';

export const AboutSection: React.FC = () => {
  return (
    <section id="tentang" className="py-24 relative overflow-hidden bg-slate-950">
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
            <Info className="w-3.5 h-3.5" />
            <span>Tentang SIMKERDA</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Menata Kerja Sama Daerah Kota Bontang Secara Transparan & Terukur
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            SIMKERDA dikembangkan sebagai pusat kendali digital Sekretariat Daerah Kota Bontang dalam memfasilitasi kerja sama antar daerah dan kemitraan pihak ketiga sesuai regulasi.
          </p>
        </div>

        {/* 3 Core Pillars Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
          
          <div className="glass-card glass-card-hover p-6 rounded-2xl border border-white/10 space-y-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Scale className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white">1. Kepastian Hukum & Regulatof</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Seluruh naskah Kerja Sama diharmonisasi secara ketat oleh Bagian Hukum Sekretariat Daerah dan Inspektorat Daerah.
            </p>
            <ul className="space-y-1.5 pt-2 text-xs text-slate-400">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Analisis Kebutuhan Daerah (AKD)</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Harmonisasi Legal Drafting Resmi</span>
              </li>
            </ul>
          </div>

          <div className="glass-card glass-card-hover p-6 rounded-2xl border border-white/10 space-y-4">
            <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Zap className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white">2. Efisiensi Alur TKKSD</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Memangkas birokrasi manual melalui sistem verifikasi digital Tim Koordinasi Kerja Sama Daerah (TKKSD), mempermudah calon mitra dalam memantau posisi pengajuan proposal.
            </p>
            <ul className="space-y-1.5 pt-2 text-xs text-slate-400">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Tracking Resi Pengajuan Real-time</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Verifikasi Berkas Daring Fast-track</span>
              </li>
            </ul>
          </div>

          <div className="glass-card glass-card-hover p-6 rounded-2xl border border-white/10 space-y-4">
            <div className="w-12 h-12 rounded-xl bg-teal-500/20 border border-teal-500/30 flex items-center justify-center text-teal-400">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white">3. Monitoring & Akuntabilitas</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Memastikan setiap naskah kerja sama yang telah ditandatangani ditindaklanjuti secara aktif oleh Perangkat Daerah (OPD) pemangku dengan pelaporan indikator kinerja berkala.
            </p>
            <ul className="space-y-1.5 pt-2 text-xs text-slate-400">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                <span>Evaluasi Kinerja Triwulanan OPD</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                <span>E-Archiving Naskah Digital Legal</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
};
