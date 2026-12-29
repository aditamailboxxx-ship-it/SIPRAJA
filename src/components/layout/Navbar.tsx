'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Shield, LogIn, UserPlus } from 'lucide-react';

export const Navbar: React.FC = () => {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
      isScrolled 
        ? 'glass-navbar py-4 shadow-2xl shadow-[#0A2540]/60 border-b border-[#D4AF37]/30' 
        : 'bg-[#0A2540]/80 backdrop-blur-xl py-5 border-b border-white/10'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          
          {/* Left: Kota Bontang Emblem + SIPRAJA Identity */}
          <Link href="/" className="flex items-center gap-3.5 group focus:outline-none">
            <div className="relative flex items-center justify-center h-11 w-auto group-hover:scale-105 transition-transform">
              <img 
                src="/logo-bontang.png" 
                alt="Logo Resmi Kota Bontang" 
                className="h-11 w-auto object-contain drop-shadow-md" 
              />
            </div>
            <div className="flex items-center">
              <img 
                src="/logo-sipraja.png" 
                alt="Logo SIPRAJA" 
                className="h-9 sm:h-10 w-auto object-contain drop-shadow-md" 
              />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-xl sm:text-2xl tracking-tight text-white group-hover:text-[#D4AF37] transition-colors">
                  SIP<span className="text-[#D4AF37]">RAJA</span>
                </span>
              </div>
              <span className="text-[11px] text-slate-300 font-medium tracking-wide hidden sm:inline-block">
                Sistem Informasi Pemerintahan dan Kerja Sama
              </span>
            </div>
          </Link>

          {/* Right: Only [Daftar] and [Login Portal] Buttons */}
          <div className="flex items-center gap-3">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 px-4.5 py-2.5 text-xs font-bold text-slate-200 hover:text-white bg-[#071526]/80 hover:bg-[#0A2540] border border-white/20 hover:border-[#D4AF37]/50 rounded-xl transition-all shadow-md focus:outline-none backdrop-blur-md"
            >
              <UserPlus className="w-4 h-4 text-[#D4AF37]" />
              <span>Daftar</span>
            </Link>

            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-extrabold text-[#0A2540] bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] hover:from-amber-300 hover:to-amber-400 rounded-xl transition-all shadow-lg shadow-[#D4AF37]/25 hover:shadow-[#D4AF37]/40 hover:scale-[1.03] active:scale-[0.98] focus:outline-none"
            >
              <LogIn className="w-4 h-4" />
              <span>Login Portal</span>
            </Link>
          </div>

        </div>
      </div>
    </header>
  );
};
