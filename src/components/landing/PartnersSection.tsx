'use client';

import React, { useState } from 'react';
import { MOCK_PARTNERS } from '@/data/mockData';
import { Building2, Award, Briefcase, GraduationCap, ArrowUpRight } from 'lucide-react';

export const PartnersSection: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const filteredPartners = selectedCategory === 'all'
    ? MOCK_PARTNERS
    : MOCK_PARTNERS.filter(p => p.category === selectedCategory);

  const categories = [
    { label: 'Semua Mitra', value: 'all' },
    { label: 'BUMN / BUMD', value: 'BUMN / BUMD' },
    { label: 'Pemerintah Daerah', value: 'Pemerintah Daerah' },
    { label: 'Perguruan Tinggi', value: 'Perguruan Tinggi' },
    { label: 'Swasta / Industri', value: 'Swasta / Industri' },
  ];

  return (
    <section id="mitra" className="py-24 bg-slate-950/90 relative border-t border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12 space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
            <Building2 className="w-3.5 h-3.5" />
            <span>Ekosistem Kemitraan Daerah</span>
          </div>
          <h2 className="text-3xl font-extrabold text-white tracking-tight">
            Mitra Kerja Sama Kota Bontang
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            Kolaborasi lintas sektor antara Pemerintah Kota Bontang dengan Pemerintah Daerah tetangga, BUMN, perbankan, dan institusi pendidikan tinggi.
          </p>
        </div>

        {/* Category Pills */}
        <div className="flex items-center justify-center gap-2 mb-10 flex-wrap">
          {categories.map((cat) => (
            <button
              key={cat.value}
              onClick={() => setSelectedCategory(cat.value)}
              className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all ${
                selectedCategory === cat.value
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-lg shadow-emerald-500/20'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Partners Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPartners.map((partner) => (
            <div
              key={partner.id}
              className="glass-card glass-card-hover rounded-2xl p-6 border border-white/10 space-y-4 relative overflow-hidden"
            >
              <div className="flex items-start justify-between">
                <span className={`text-[11px] font-bold px-2.5 py-1 rounded-md border ${partner.badgeColor}`}>
                  {partner.category}
                </span>
                <span className="text-[11px] text-emerald-400 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                  {partner.activeProjects} PKS Aktif
                </span>
              </div>

              <div>
                <h3 className="text-base font-bold text-white group-hover:text-emerald-400 transition-colors">
                  {partner.name}
                </h3>
                <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                  <span className="text-slate-300 font-medium">Fokus Sektor:</span> {partner.sector}
                </p>
              </div>

              <div className="pt-3 border-t border-white/5 flex items-center justify-between text-xs text-slate-400">
                <span>Nilai Sinergi: <strong className="text-white">{partner.totalInvestment}</strong></span>
                <span className="text-emerald-400 flex items-center gap-1 font-medium hover:underline cursor-pointer">
                  Detail <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};
