'use client';

import React, { useState } from 'react';
import { MOCK_REGULATIONS } from '@/data/mockData';
import { Regulation } from '@/types';
import { FileText, Search, Download, FileCheck2, Shield, Eye } from 'lucide-react';

export const RegulationSection: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [downloadModalReg, setDownloadModalReg] = useState<Regulation | null>(null);

  const filteredRegs = MOCK_REGULATIONS.filter((reg) => {
    const matchesSearch = reg.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          reg.number.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = selectedType === 'all' || reg.type === selectedType;
    return matchesSearch && matchesType;
  });

  const getBadgeStyle = (type: string) => {
    switch (type) {
      case 'PP': return 'bg-amber-500/15 text-amber-300 border-amber-500/40';
      case 'Permendagri': return 'bg-blue-500/15 text-blue-300 border-blue-500/40';
      case 'Perda Kota Bontang': return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40';
      case 'Perwali Kota Bontang': return 'bg-purple-500/15 text-purple-300 border-purple-500/40';
      default: return 'bg-[#D4AF37]/15 text-[#D4AF37] border-[#D4AF37]/40';
    }
  };

  return (
    <section id="regulasi" className="py-24 bg-[#0A2540] relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#D4AF37] bg-[#D4AF37]/10 px-3 py-1 rounded-full border border-[#D4AF37]/30 mb-3">
              <FileText className="w-3.5 h-3.5" />
              <span>JDIH & Payung Hukum Official</span>
            </div>
            <h2 className="text-3xl font-extrabold text-white tracking-tight">
              Regulasi Kerja Sama Daerah
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
              Dokumen peraturan perundang-undangan resmi yang menjadi pedoman hukum KSDM & KSDL Kota Bontang.
            </p>
          </div>

          {/* Search Bar */}
          <div className="relative w-full md:w-80">
            <input
              type="text"
              placeholder="Cari nomor atau judul regulasi..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl px-4 py-2.5 pl-10 text-xs text-white placeholder-slate-400 focus:outline-none transition-colors"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          </div>
        </div>

        {/* Filter Badges */}
        <div className="flex items-center gap-2 mb-8 overflow-x-auto pb-2">
          {['all', 'PP', 'Permendagri', 'Perda Kota Bontang', 'Perwali Kota Bontang'].map((type) => (
            <button
              key={type}
              onClick={() => setSelectedType(type)}
              className={`px-4 py-2 text-xs font-bold rounded-xl whitespace-nowrap transition-all ${
                selectedType === type
                  ? 'bg-[#D4AF37] text-[#0A2540] shadow-lg shadow-[#D4AF37]/20'
                  : 'bg-[#071526] text-slate-300 hover:text-white border border-white/10'
              }`}
            >
              {type === 'all' ? 'Semua Dokumen Legal' : type}
            </button>
          ))}
        </div>

        {/* Regulations Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredRegs.map((reg) => (
            <div
              key={reg.id}
              className="glass-card glass-card-hover rounded-2xl p-6 border border-white/10 flex flex-col justify-between"
            >
              <div className="space-y-3.5">
                
                {/* Badge Header with PDF Icon */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-red-500/20 text-red-400 rounded-lg border border-red-500/30 flex items-center justify-center">
                      <FileText className="w-4 h-4" />
                    </div>
                    <span className={`px-2.5 py-1 font-bold text-[11px] rounded-lg border ${getBadgeStyle(reg.type)}`}>
                      {reg.type}
                    </span>
                  </div>
                  <span className="text-[11px] text-[#D4AF37] font-extrabold bg-[#D4AF37]/10 px-2.5 py-0.5 rounded-md border border-[#D4AF37]/20">
                    Tahun {reg.year}
                  </span>
                </div>

                <h3 className="text-sm sm:text-base font-bold text-white leading-snug hover:text-[#D4AF37] transition-colors">
                  {reg.title}
                </h3>

                <p className="text-xs text-slate-300 leading-relaxed">
                  {reg.summary}
                </p>
              </div>

              {/* Card Footer: Metadata & Download Trigger */}
              <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between text-xs">
                <span className="text-slate-400 font-mono text-[11px]">
                  PDF &bull; {reg.fileSize} &bull; {reg.downloadCount} Unduhan
                </span>
                
                <button
                  onClick={() => setDownloadModalReg(reg)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#071526] hover:bg-[#D4AF37] text-slate-200 hover:text-[#0A2540] rounded-xl transition-all font-bold border border-white/15 hover:border-[#D4AF37]"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh PDF</span>
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Modal Download Preview */}
        {downloadModalReg && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071526]/85 backdrop-blur-md">
            <div className="bg-[#0A2540] border border-[#D4AF37]/30 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-[#D4AF37] font-bold text-sm">
                  <FileCheck2 className="w-5 h-5" />
                  <span>Unduh Regulasi Resmi JDIH</span>
                </div>
                <button onClick={() => setDownloadModalReg(null)} className="text-slate-400 hover:text-white">
                  ✕
                </button>
              </div>

              <div className="p-4 bg-[#071526] rounded-xl border border-white/10">
                <p className="text-xs font-bold text-white mb-1">{downloadModalReg.title}</p>
                <p className="text-[11px] text-slate-400">Nomor: {downloadModalReg.number} &bull; Ukuran: {downloadModalReg.fileSize}</p>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                Naskah ini diterbitkan secara publik oleh Bagian Hukum Sekretariat Daerah Kota Bontang sebagai acuan penyelenggaraan KSDM & KSDL.
              </p>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  onClick={() => setDownloadModalReg(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Batal
                </button>
                <button
                  onClick={() => {
                    alert(`Mengunduh dokumen legal: ${downloadModalReg.title}`);
                    setDownloadModalReg(null);
                  }}
                  className="px-5 py-2.5 bg-[#D4AF37] hover:bg-amber-400 text-[#0A2540] font-extrabold text-xs rounded-xl shadow-lg flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  <span>Mulai Unduh PDF</span>
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </section>
  );
};
