'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { MOCK_NEWS } from '@/data/mockData';
import { NewsItem } from '@/types';
import { Newspaper, Calendar, User, ArrowRight, X } from 'lucide-react';

export const NewsSection: React.FC = () => {
  const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null);

  return (
    <section id="berita" className="py-24 bg-[#071526] relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#D4AF37] bg-[#D4AF37]/10 px-3 py-1 rounded-full border border-[#D4AF37]/30 mb-3">
              <Newspaper className="w-3.5 h-3.5" />
              <span>Publikasi & Kabar Kerja Sama</span>
            </div>
            <h2 className="text-3xl font-extrabold text-white tracking-tight">
              Berita & Informasi Terbaru
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-xl">
              Perkembangan penandatanganan naskah kerja sama, kegiatan TKKSD, dan program strategis Kota Bontang.
            </p>
          </div>
        </div>

        {/* News Grid with Image Banners */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {MOCK_NEWS.map((news) => (
            <article
              key={news.id}
              className="glass-card glass-card-hover rounded-2xl overflow-hidden border border-white/10 flex flex-col justify-between group cursor-pointer"
              onClick={() => setSelectedNews(news)}
            >
              <div>
                {/* News Image Thumbnail */}
                <div className="relative h-48 w-full overflow-hidden bg-[#0A2540]">
                  {news.imageUrl ? (
                    <Image
                      src={news.imageUrl}
                      alt={news.title}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full bg-[#0A2540] flex items-center justify-center text-slate-600">
                      <Newspaper className="w-10 h-10 text-[#D4AF37]/40" />
                    </div>
                  )}

                  {/* Category overlay badge */}
                  <div className="absolute top-3 left-3 z-10">
                    <span className="px-3 py-1 bg-[#0A2540]/90 backdrop-blur-md text-[#D4AF37] font-bold text-[11px] rounded-lg border border-[#D4AF37]/30 shadow-md">
                      {news.category}
                    </span>
                  </div>
                </div>

                <div className="p-6 space-y-3">
                  {/* News Date */}
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#D4AF37]" />
                      {news.publishedAt}
                    </span>
                    <span className="text-slate-400 font-medium">Sekretariat Sekda</span>
                  </div>

                  {/* News Title */}
                  <h3 className="text-base font-bold text-white group-hover:text-[#D4AF37] transition-colors leading-snug line-clamp-2">
                    {news.title}
                  </h3>

                  {/* News Summary */}
                  <p className="text-xs text-slate-400 leading-relaxed line-clamp-3">
                    {news.summary}
                  </p>
                </div>
              </div>

              {/* Card Footer */}
              <div className="p-6 pt-0 flex items-center justify-between text-xs text-slate-400 border-t border-white/5 mt-2">
                <span className="flex items-center gap-1 text-[11px]">
                  <User className="w-3.5 h-3.5 text-slate-500" />
                  {news.author}
                </span>
                <span className="text-[#D4AF37] font-bold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                  Baca Detail <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>

            </article>
          ))}
        </div>

        {/* News Detail Modal */}
        {selectedNews && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071526]/85 backdrop-blur-md">
            <div className="bg-[#0A2540] border border-[#D4AF37]/30 rounded-2xl p-6 sm:p-8 max-w-2xl w-full space-y-5 shadow-2xl relative max-h-[85vh] overflow-y-auto">
              
              <button
                onClick={() => setSelectedNews(null)}
                className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-white bg-[#071526] rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Modal Image Header */}
              {selectedNews.imageUrl && (
                <div className="relative h-56 w-full rounded-xl overflow-hidden">
                  <Image
                    src={selectedNews.imageUrl}
                    alt={selectedNews.title}
                    fill
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0A2540] to-transparent" />
                </div>
              )}

              <div className="flex items-center gap-3">
                <span className="px-3 py-1 bg-[#D4AF37]/20 text-[#D4AF37] font-bold text-xs rounded-full border border-[#D4AF37]/30">
                  {selectedNews.category}
                </span>
                <span className="text-xs text-slate-300 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#D4AF37]" />
                  {selectedNews.publishedAt}
                </span>
              </div>

              <h3 className="text-xl font-bold text-white leading-tight">
                {selectedNews.title}
              </h3>

              <div className="p-4 bg-[#071526] rounded-xl border border-white/5 text-xs text-slate-300 leading-relaxed font-normal italic">
                "{selectedNews.summary}"
              </div>

              <div className="text-xs sm:text-sm text-slate-300 leading-relaxed space-y-3">
                <p>{selectedNews.content}</p>
                <p>
                  Melalui keterbukaan informasi publik ini, Bagian Pemerintahan Sekretariat Daerah Kota Bontang berkomitmen memastikan seluruh naskah kerja sama dapat dipertanggungjawabkan dan memberikan dampak sosial ekonomi nyata bagi warga Kota Bontang.
                </p>
              </div>

              <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
                <span>Penulis: <strong className="text-white">{selectedNews.author}</strong></span>
                <button
                  onClick={() => setSelectedNews(null)}
                  className="px-5 py-2 bg-[#D4AF37] hover:bg-amber-400 text-[#0A2540] rounded-xl font-bold"
                >
                  Tutup Berita
                </button>
              </div>

            </div>
          </div>
        )}

      </div>
    </section>
  );
};
