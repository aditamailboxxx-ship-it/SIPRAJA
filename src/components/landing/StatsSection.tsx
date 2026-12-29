'use client';

import React, { useState, useEffect } from 'react';
import { MOCK_STATS } from '@/data/mockData';
import { Building2, Handshake, Coins, Users, TrendingUp, Filter } from 'lucide-react';

// Count Up Animated Counter Helper
const AnimatedCounter: React.FC<{ target: number; decimals?: number }> = ({ target, decimals = 0 }) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let start = 0;
    const duration = 1500; // ms
    const frameTime = 1000 / 60;
    const totalFrames = Math.round(duration / frameTime);
    let frame = 0;

    const timer = setInterval(() => {
      frame++;
      const progress = frame / totalFrames;
      const currentCount = target * Math.min(progress, 1);
      setCount(currentCount);

      if (frame >= totalFrames) {
        clearInterval(timer);
      }
    }, frameTime);

    return () => clearInterval(timer);
  }, [target]);

  return (
    <span>
      {count.toFixed(decimals)}
    </span>
  );
};

export const StatsSection: React.FC = () => {
  const [filter, setFilter] = useState<'all' | 'KSDD' | 'KSDPK' | 'sinergi'>('all');

  const filteredStats = filter === 'all' 
    ? MOCK_STATS 
    : MOCK_STATS.filter(s => s.category === filter || s.category === 'all');

  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'Building2': return <Building2 className="w-6 h-6 text-emerald-400" />;
      case 'Handshake': return <Handshake className="w-6 h-6 text-[#D4AF37]" />;
      case 'Coins': return <Coins className="w-6 h-6 text-teal-400" />;
      default: return <Users className="w-6 h-6 text-blue-400" />;
    }
  };

  return (
    <section className="py-20 bg-[#071526] relative border-y border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Title */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#D4AF37] bg-[#D4AF37]/10 px-3 py-1 rounded-full border border-[#D4AF37]/30 mb-3">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Capaian Kinerja Kerja Sama</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Statistik Kerja Sama Daerah Kota Bontang
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-xl">
              Gambaran transparan realisasi naskah Kerja Sama Antar Daerah (KSDD) dan Kerja Sama Pihak Ketiga (KSDPK).
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 bg-[#0A2540] p-1.5 rounded-xl border border-white/10 overflow-x-auto shrink-0">
            <span className="text-xs text-slate-400 px-2 flex items-center gap-1">
              <Filter className="w-3.5 h-3.5 text-[#D4AF37]" /> Kategori:
            </span>
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                filter === 'all' ? 'bg-[#D4AF37] text-[#0A2540] shadow-md font-bold' : 'text-slate-300 hover:text-white'
              }`}
            >
              Semua
            </button>
            <button
              onClick={() => setFilter('KSDD')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                filter === 'KSDD' ? 'bg-[#D4AF37] text-[#0A2540] shadow-md font-bold' : 'text-slate-300 hover:text-white'
              }`}
            >
              KSDD
            </button>
            <button
              onClick={() => setFilter('KSDPK')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                filter === 'KSDPK' ? 'bg-[#D4AF37] text-[#0A2540] shadow-md font-bold' : 'text-slate-300 hover:text-white'
              }`}
            >
              KSDPK
            </button>
            <button
              onClick={() => setFilter('sinergi')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                filter === 'sinergi' ? 'bg-[#D4AF37] text-[#0A2540] shadow-md font-bold' : 'text-slate-300 hover:text-white'
              }`}
            >
              Nilai Investasi
            </button>
          </div>
        </div>

        {/* Stats Grid with Count-Up Numbers */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredStats.map((stat) => (
            <div
              key={stat.id}
              className="glass-card glass-card-hover rounded-2xl p-6 relative overflow-hidden group border border-[#D4AF37]/20"
            >
              {/* Card top bar accent */}
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-[#071526] rounded-xl border border-white/10 group-hover:scale-110 transition-transform">
                  {getIcon(stat.icon)}
                </div>
                <span className="text-[11px] font-bold text-[#D4AF37] bg-[#D4AF37]/10 border border-[#D4AF37]/30 px-2.5 py-1 rounded-full">
                  {stat.change}
                </span>
              </div>

              {/* Counter Value with Count-Up Animation */}
              <div className="space-y-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                    <AnimatedCounter 
                      target={stat.numericValue} 
                      decimals={stat.numericValue % 1 !== 0 ? 2 : 0} 
                    />
                  </span>
                  <span className="text-xs font-bold text-[#D4AF37]">{stat.unit}</span>
                </div>
                <h3 className="text-sm font-bold text-slate-200">{stat.title}</h3>
              </div>

              {/* Description */}
              <p className="text-xs text-slate-400 leading-relaxed mt-3 pt-3 border-t border-white/5">
                {stat.description}
              </p>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};
