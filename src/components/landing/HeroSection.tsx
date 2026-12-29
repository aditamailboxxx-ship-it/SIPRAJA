'use client';

import React from 'react';
import Link from 'next/link';
import { LogIn, UserPlus, Sparkles } from 'lucide-react';

export const HeroSection: React.FC = () => {
  return (
    <section id="beranda" className="relative w-full flex items-center justify-center pt-28 pb-20 overflow-hidden bg-transparent">
      
      {/* Subtle Gold (#D4AF37) Futuristic Center Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#D4AF37]/15 rounded-full blur-[150px] pointer-events-none z-0" />

      {/* 2. CENTERED & MINIMALIST CONTENT */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full text-center space-y-8 my-auto">
        
        {/* Top: Logos in Glassmorphism Container */}
        <div className="flex items-center justify-center gap-4">
          <div className="inline-flex items-center justify-center p-4 rounded-3xl bg-[#0A2540]/80 border border-[#D4AF37]/40 shadow-2xl backdrop-blur-xl shadow-[#D4AF37]/25 hover:scale-105 transition-transform">
            <img 
              src="/logo-bontang.png" 
              alt="Logo Resmi Kota Bontang" 
              className="w-20 h-20 sm:w-24 sm:h-24 object-contain mx-auto drop-shadow-2xl" 
            />
          </div>
          <div className="inline-flex items-center justify-center p-4 rounded-3xl bg-[#0A2540]/80 border border-[#D4AF37]/40 shadow-2xl backdrop-blur-xl shadow-[#D4AF37]/25 hover:scale-105 transition-transform">
            <img 
              src="/logo-sipraja.png" 
              alt="Logo SIPRAJA" 
              className="w-20 h-20 sm:w-24 sm:h-24 object-contain mx-auto drop-shadow-2xl" 
            />
          </div>
        </div>

        {/* Main Title: SIPRAJA */}
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#D4AF37]/10 border border-[#D4AF37]/30 text-[#D4AF37] text-xs font-extrabold shadow-sm badge-gold-glow">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Bagian Pemerintahan Sekretariat Daerah Kota Bontang</span>
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold text-white tracking-tight leading-none">
            SIP<span className="gradient-text-gold">RAJA</span>
          </h1>
          <p className="text-base sm:text-lg lg:text-xl font-bold text-amber-300 tracking-wide">
            Sistem Informasi Pemerintahan dan Kerja Sama
          </p>
        </div>

        {/* Brief Explanation Text */}
        <p className="text-slate-200 text-sm sm:text-base lg:text-lg leading-relaxed max-w-2xl mx-auto font-normal">
          SIPRAJA Bagian Pemerintahan Sekretariat Daerah Kota Bontang merupakan platform digital terintegrasi pendukung tugas dan fungsi Bagian Pemerintahan Sekretariat Daerah Kota Bontang.
        </p>

        {/* 2 Centered Primary Buttons */}
        <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4 max-w-md mx-auto">
          
          {/* Button 1: [Login Portal] -> /login (Gold Gradient Button) */}
          <Link
            href="/login"
            className="w-full sm:w-1/2 py-4 px-6 bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] hover:from-amber-300 hover:to-amber-400 text-[#0A2540] font-extrabold text-sm rounded-xl shadow-xl shadow-[#D4AF37]/25 hover:shadow-[#D4AF37]/45 transition-all hover:scale-[1.03] active:scale-[0.98] flex items-center justify-center gap-2"
          >
            <LogIn className="w-4.5 h-4.5" />
            <span>Login Portal</span>
          </Link>

          {/* Button 2: [Daftar Akun] -> /register (Glassmorphism / Border White Button) */}
          <Link
            href="/register"
            className="w-full sm:w-1/2 py-4 px-6 bg-[#071526]/80 hover:bg-[#0A2540] text-slate-100 hover:text-white border border-white/20 hover:border-[#D4AF37]/60 text-sm font-bold rounded-xl transition-all backdrop-blur-md hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2"
          >
            <UserPlus className="w-4.5 h-4.5 text-[#D4AF37]" />
            <span>Daftar Akun</span>
          </Link>

        </div>

        {/* Sub-badge footer indicator */}
        <div className="pt-6 border-t border-white/10 flex items-center justify-center gap-6 text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#D4AF37] animate-pulse" />
            Sistem Informasi Terintegrasi
          </span>
          <span className="text-slate-600">&bull;</span>
          <span>Pemerintah Kota Bontang</span>
        </div>

      </div>
    </section>
  );
};
