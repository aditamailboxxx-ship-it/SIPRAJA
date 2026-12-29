'use client';

import { reportingYear } from '@/lib/dateUtils';
import React from 'react';
import Link from 'next/link';
import { APP_CONFIG, NAV_LINKS, LEGAL_FOUNDATIONS } from '@/data/config';
import { Shield, MapPin, Mail, Phone, Clock, FileText, ArrowUp, Lock, LogIn } from 'lucide-react';

export const Footer: React.FC = () => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-[#071526] border-t border-[#D4AF37]/30 relative overflow-hidden text-slate-300 text-sm">
      
      {/* Background Ambient Glow */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-[#D4AF37]/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-blue-600/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          
          {/* Col 1: Government Identity */}
          <div className="space-y-4">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#D4AF37] to-[#0A2540] p-0.5 flex items-center justify-center shadow-md">
                <div className="w-full h-full bg-[#0A2540] rounded-[10px] flex items-center justify-center">
                  <Shield className="w-5 h-5 text-[#D4AF37]" />
                </div>
              </div>
              <div>
                <h3 className="text-white font-extrabold text-lg leading-tight tracking-tight">SIMKERDA</h3>
                <p className="text-xs text-[#D4AF37] font-bold">Pemerintah Kota Bontang</p>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-slate-300">
              {APP_CONFIG.description}
            </p>
            <div className="pt-2">
              <span className="inline-flex items-center gap-2 text-[11px] font-bold text-slate-200 bg-[#0A2540] border border-[#D4AF37]/30 px-3 py-1.5 rounded-lg shadow-sm">
                <span className="w-2 h-2 rounded-full bg-[#D4AF37] animate-pulse" />
                {APP_CONFIG.governmentEntity}
              </span>
            </div>
          </div>

          {/* Col 2: Navigation Links */}
          <div className="space-y-4">
            <h4 className="text-white font-bold text-sm tracking-wide border-b border-[#D4AF37]/20 pb-2">Navigasi Portal Publik</h4>
            <ul className="space-y-2 text-xs">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="hover:text-[#D4AF37] transition-colors inline-flex items-center gap-1.5"
                  >
                    <span className="text-[#D4AF37] font-bold">›</span>
                    <span>{link.label}</span>
                  </a>
                </li>
              ))}
              <li>
                <Link
                  href="/login"
                  className="hover:text-[#D4AF37] text-[#D4AF37] font-bold transition-colors inline-flex items-center gap-1.5 pt-1"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Login Portal Mitra & ASN</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Legal Basis */}
          <div className="space-y-4">
            <h4 className="text-white font-bold text-sm tracking-wide border-b border-[#D4AF37]/20 pb-2">Payung Hukum Utama</h4>
            <div className="space-y-2.5">
              {LEGAL_FOUNDATIONS.slice(0, 3).map((item, idx) => (
                <div key={idx} className="bg-[#0A2540]/80 border border-white/10 rounded-lg p-2.5">
                  <p className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                    <span>{item.title}</span>
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">{item.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Col 4: Official Secretariat Contact */}
          <div className="space-y-4">
            <h4 className="text-white font-bold text-sm tracking-wide border-b border-[#D4AF37]/20 pb-2">Sekretariat TKKSD Kota Bontang</h4>
            <ul className="space-y-3 text-xs">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                <span className="leading-relaxed">{APP_CONFIG.address}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <a href={`mailto:${APP_CONFIG.email}`} className="hover:text-[#D4AF37] transition-colors">
                  {APP_CONFIG.email}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <span>{APP_CONFIG.phone}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <span>{APP_CONFIG.workingHours}</span>
              </li>
            </ul>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-4 text-xs">
          <p className="text-xs text-slate-400">
            &copy; {reportingYear()} Bagian Pemerintahan Sekretariat Daerah Kota Bontang, developed by{' '}
            <a
              href="https://instagram.com/aditamawhyuu"
              target="_blank"
              rel="noopener noreferrer"
              className="text-amber-400 font-bold hover:underline hover:text-amber-300 transition-colors"
            >
              BOMPI
            </a>
          </p>
            
          <button
            onClick={scrollToTop}
            className="p-2.5 bg-[#0A2540] hover:bg-[#D4AF37] text-slate-300 hover:text-[#0A2540] border border-[#D4AF37]/30 rounded-xl transition-colors focus:outline-none shadow-md cursor-pointer"
            aria-label="Kembali ke atas"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        </div>

      </div>
    </footer>
  );
};
