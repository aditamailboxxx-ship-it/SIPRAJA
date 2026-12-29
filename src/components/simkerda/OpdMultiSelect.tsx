'use client';

import React, { useState, useRef, useEffect } from 'react';
import { X, Check, ChevronDown, Search } from 'lucide-react';
import { BONTANG_OPD_LIST } from '@/lib/simkerdaProposalStore';

interface OpdMultiSelectProps {
  selectedOpds?: string[];
  onChange: (opds: string[]) => void;
  placeholder?: string;
  excludeOpd?: string;
  className?: string;
}

export function OpdMultiSelect({
  selectedOpds = [],
  onChange,
  placeholder = 'Pilih OPD terkait jika ada (opsional)...',
  excludeOpd,
  className = '',
}: OpdMultiSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const availableOpds = BONTANG_OPD_LIST.filter(
    (opd) => opd !== excludeOpd
  );

  const filteredOpds = availableOpds.filter((opd) =>
    opd.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const toggleOpd = (opd: string) => {
    if (selectedOpds.includes(opd)) {
      onChange(selectedOpds.filter((item) => item !== opd));
    } else {
      onChange([...selectedOpds, opd]);
    }
  };

  const removeOpd = (opd: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(selectedOpds.filter((item) => item !== opd));
  };

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      {/* Trigger Box / Selected Badges Area */}
      <div
        onClick={() => setIsOpen(!isOpen)}
        className="w-full min-h-[42px] bg-[#071526] border border-white/15 hover:border-amber-400/50 focus-within:border-amber-400 rounded-xl p-2 flex items-center justify-between gap-2 cursor-pointer transition-colors"
      >
        <div className="flex flex-wrap items-center gap-1.5 flex-1 min-w-0">
          {selectedOpds.length > 0 ? (
            selectedOpds.map((opd) => (
              <span
                key={opd}
                className="bg-amber-400/20 text-amber-300 border border-amber-400/40 rounded-lg px-2.5 py-1 text-xs flex items-center gap-1.5 font-semibold animate-fadeIn max-w-[280px]"
                title={opd}
              >
                <span className="truncate">{opd}</span>
                <button
                  type="button"
                  onClick={(e) => removeOpd(opd, e)}
                  className="text-amber-300 hover:text-white p-0.5 hover:bg-amber-400/30 rounded transition-colors shrink-0"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))
          ) : (
            <span className="text-slate-400 text-xs px-1 select-none font-medium">
              {placeholder}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 text-slate-400 shrink-0 pl-1">
          {selectedOpds.length > 0 && (
            <span className="text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded">
              {selectedOpds.length}
            </span>
          )}
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${
              isOpen ? 'rotate-180 text-amber-400' : 'text-slate-400'
            }`}
          />
        </div>
      </div>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute z-50 left-0 right-0 top-full mt-1.5 bg-[#0A2540] border border-[#D4AF37]/40 rounded-2xl shadow-2xl overflow-hidden backdrop-blur-2xl animate-fadeIn flex flex-col max-h-64 font-sans text-white">
          {/* Search Box in Dropdown */}
          <div className="p-2 border-b border-white/10 bg-[#071526]/80 flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama Perangkat Daerah / OPD..."
              className="w-full bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
              onClick={(e) => e.stopPropagation()}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSearchQuery('');
                }}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* OPD Item List */}
          <div className="overflow-y-auto custom-scrollbar p-1.5 space-y-1 flex-1">
            {filteredOpds.length > 0 ? (
              filteredOpds.map((opd) => {
                const isSelected = selectedOpds.includes(opd);
                return (
                  <div
                    key={opd}
                    onClick={() => toggleOpd(opd)}
                    className={`px-3 py-2 text-xs rounded-xl flex items-center justify-between cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-amber-400/20 text-amber-300 font-bold border border-amber-400/40 shadow-sm'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <span className="truncate pr-2">{opd}</span>
                    <div
                      className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                        isSelected
                          ? 'bg-amber-400 border-amber-400 text-[#0A2540]'
                          : 'border-white/20 bg-[#071526]'
                      }`}
                    >
                      {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="p-4 text-center text-slate-400 text-xs">
                Tidak ada OPD yang sesuai pencarian.
              </div>
            )}
          </div>

          {/* Footer of Dropdown */}
          <div className="p-2 border-t border-white/10 bg-[#071526]/80 flex items-center justify-between text-[11px]">
            <span className="text-slate-400">
              Terpilih: <strong className="text-amber-300">{selectedOpds.length}</strong> OPD
            </span>
            {selectedOpds.length > 0 ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange([]);
                }}
                className="text-red-400 hover:text-red-300 font-bold px-2 py-0.5 hover:bg-red-500/10 rounded"
              >
                Reset Pilihan
              </button>
            ) : (
              <span className="text-slate-500 italic text-[10px]">Klik untuk memilih</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
