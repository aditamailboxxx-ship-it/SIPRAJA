'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { getSimkerdaSession, SimkerdaUser } from '@/lib/simkerdaAuth';
import { SimkerdaNavbar } from '@/components/simkerda/Navbar';
import { AppFooter } from '@/components/layout/AppFooter';

export default function AdpemPage() {
  const [isOpen, setIsOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<SimkerdaUser | null>(null);
  const closeTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    document.title = 'Sub-Portal Administrasi Pemerintahan | Setda Bontang';
    setCurrentUser(getSimkerdaSession());
  }, []);

  const handleMouseEnter = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
    }
    setIsOpen(true);
  };

  const handleMouseLeave = () => {
    closeTimerRef.current = setTimeout(() => {
      setIsOpen(false);
    }, 300);
  };

  return (
    <div className="min-h-screen bg-[#071526] text-white flex flex-col font-sans selection:bg-[#D4AF37] selection:text-[#0A2540] relative overflow-hidden bg-pattern-grid">
      
      {/* Background Radial Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[750px] h-[750px] bg-gradient-to-tr from-[#D4AF37]/15 via-amber-500/10 to-indigo-600/15 rounded-full blur-[170px] pointer-events-none" />

      {/* Top Main Navbar */}
      <SimkerdaNavbar />

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col items-center justify-center relative z-10 my-auto">
        <div className="relative flex items-center justify-center min-h-[640px]">
          
          {/* Container Hitbox Lingkaran Orbit Kuning */}
          <div 
            className="relative flex items-center justify-center w-[620px] h-[620px] rounded-full"
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
          >
            {/* Garis Lingkaran Orbit Kuning */}
            <div 
              className={`absolute inset-0 rounded-full border border-dashed border-amber-400/40 pointer-events-none transition-opacity duration-500 ${
                isOpen ? 'opacity-100' : 'opacity-40'
              }`} 
            />

            {/* Lingkaran Inti Tengah */}
            <div className="relative z-30 w-52 h-52 rounded-full bg-[#07172e]/95 border-2 border-amber-400/80 shadow-[0_0_50px_rgba(245,158,11,0.35)] flex flex-col items-center justify-center p-4 text-center cursor-pointer transition-transform duration-300 hover:scale-105 select-none">
              <div className="w-14 h-14 mb-2">
                <img 
                  src="/logo-bontang.png" 
                  alt="Logo Setda Bontang" 
                  className="w-full h-full object-contain pointer-events-none" 
                />
              </div>
              <h2 className="text-xs font-black text-amber-400 uppercase tracking-wider">Administrasi</h2>
              <h1 className="text-sm font-black text-white uppercase tracking-tight">Pemerintahan</h1>
              <p className="text-[10px] text-slate-300 mt-1">Sekretariat Daerah Kota Bontang</p>
              
              {!isOpen && (
                <span className="absolute -bottom-8 text-[11px] text-amber-400/90 animate-pulse font-medium whitespace-nowrap pointer-events-none">
                  ✦ Arahkan kursor ke area lingkaran ✦
                </span>
              )}
            </div>

            {/* Satelit 1: Kinerja Tematik (Atas Tengah) */}
            <div 
              className={`absolute z-20 flex flex-col items-center transition-all duration-400 ease-out ${
                isOpen 
                  ? 'translate-x-0 -translate-y-[230px] opacity-100 scale-100 pointer-events-auto' 
                  : 'translate-x-0 translate-y-0 opacity-0 scale-50 pointer-events-none'
              }`}
            >
              <Link className="group" href="/adpem/kinerja-tematik">
                <div className="w-22 h-22 rounded-full bg-[#0a203a] border-2 border-emerald-400 shadow-[0_0_30px_rgba(16,185,129,0.4)] flex flex-col items-center justify-center p-2 text-center group-hover:scale-110 transition-transform cursor-pointer">
                  <span className="text-xl mb-1">✨</span>
                  <span className="text-[11px] font-bold text-white">Kinerja Tematik</span>
                </div>
              </Link>
              <div className="mt-2 w-48 bg-slate-900/95 border border-slate-700/80 backdrop-blur-md rounded-xl p-2.5 text-center shadow-2xl">
                <h4 className="text-xs font-bold text-white">Kinerja Tematik Wilayah</h4>
                <p className="text-[10px] text-slate-300 my-1 line-clamp-2">Evaluasi Stunting & Sampah Wilayah</p>
                <Link className="inline-block text-[10px] font-semibold text-emerald-400 hover:underline" href="/adpem/kinerja-tematik">
                  Buka Kinerja Tematik →
                </Link>
              </div>
            </div>

            {/* Satelit 2: Monografi Kelurahan (Kiri Bawah / Samping Kiri) */}
            <div 
              className={`absolute z-20 flex flex-col items-center transition-all duration-400 ease-out ${
                isOpen 
                  ? '-translate-x-[250px] translate-y-[60px] opacity-100 scale-100 pointer-events-auto' 
                  : 'translate-x-0 translate-y-0 opacity-0 scale-50 pointer-events-none'
              }`}
            >
              <Link className="group" href="/adpem/monografi">
                <div className="w-22 h-22 rounded-full bg-[#0a203a] border-2 border-amber-400 shadow-[0_0_30px_rgba(245,158,11,0.4)] flex flex-col items-center justify-center p-2 text-center group-hover:scale-110 transition-transform cursor-pointer">
                  <span className="text-xl mb-1">📊</span>
                  <span className="text-[11px] font-bold text-white">Monografi</span>
                </div>
              </Link>
              <div className="mt-2 w-44 bg-slate-900/95 border border-slate-700/80 backdrop-blur-md rounded-xl p-2.5 text-center shadow-2xl">
                <h4 className="text-xs font-bold text-white">Monografi Kelurahan</h4>
                <p className="text-[10px] text-slate-300 my-1 line-clamp-2">Statistik, Demografi & Profil 15 Kelurahan</p>
                <Link className="inline-block text-[10px] font-semibold text-amber-400 hover:underline" href="/adpem/monografi">
                  Buka Monografi →
                </Link>
              </div>
            </div>

            {/* Satelit 3: Pemetaan Spasial GIS / e-Wilayah (Kanan Bawah / Samping Kanan) */}
            <div 
              className={`absolute z-20 flex flex-col items-center transition-all duration-400 ease-out ${
                isOpen 
                  ? 'translate-x-[250px] translate-y-[60px] opacity-100 scale-100 pointer-events-auto' 
                  : 'translate-x-0 translate-y-0 opacity-0 scale-50 pointer-events-none'
              }`}
            >
              <a 
                className="group" 
                href="https://geoportal.bontangkota.go.id/catalogue/#/dashboard/86"
                target="_blank"
                rel="noopener noreferrer"
              >
                <div className="w-22 h-22 rounded-full bg-[#0a203a] border-2 border-sky-400 shadow-[0_0_30px_rgba(14,165,233,0.4)] flex flex-col items-center justify-center p-2 text-center group-hover:scale-110 transition-transform cursor-pointer">
                  <span className="text-xl mb-1">🧭</span>
                  <span className="text-[11px] font-bold text-white">e-Wilayah</span>
                </div>
              </a>
              <div className="mt-2 w-44 bg-slate-900/95 border border-slate-700/80 backdrop-blur-md rounded-xl p-2.5 text-center shadow-2xl">
                <h4 className="text-xs font-bold text-white">Pemetaan Spasial GIS</h4>
                <p className="text-[10px] text-slate-300 my-1 line-clamp-2">Batas Wilayah & Peta Geospasial</p>
                <a
                  href="https://geoportal.bontangkota.go.id/catalogue/#/dashboard/86"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-sky-400 hover:text-sky-300 font-medium transition-colors"
                >
                  Eksplor e-Wilayah →
                </a>
              </div>
            </div>

          </div>
        </div>
      </main>

      {/* Footer */}
      <AppFooter />
    </div>
  );
}
