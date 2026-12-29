import { reportingYear } from '@/lib/dateUtils';
import React from 'react';

export default function AppFooter({ landing = false }: { landing?: boolean }) {
  return (
    <footer className={landing ? 'w-full px-5 py-4 text-center text-xs text-white/80' : 'w-full py-4 text-center text-xs text-slate-400 border-t border-slate-800/60 bg-transparent'}>
      <p>
        &copy; {reportingYear()} Bagian Pemerintahan Sekretariat Daerah Kota Bontang, developed by{' '}
        <a
          href="https://instagram.com/aditamawhyuu"
          target="_blank"
          rel="noopener noreferrer"
          className={landing ? 'text-[#FFB800] font-bold hover:underline' : 'text-amber-400 font-bold hover:underline hover:text-amber-300 transition-colors'}
        >
          BOMPI
        </a>
      </p>
    </footer>
  );
}

export { AppFooter };
