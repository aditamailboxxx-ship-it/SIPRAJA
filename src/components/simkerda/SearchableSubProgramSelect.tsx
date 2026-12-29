'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Search, ChevronDown, Check, X } from 'lucide-react';

export interface SearchableSubProgramSelectProps {
  label?: string | React.ReactNode;
  options: string[];
  value: string;
  onChange: (val: string) => void;
  disabled?: boolean;
  placeholder?: string;
  required?: boolean;
  className?: string;
}

export const SearchableSubProgramSelect: React.FC<SearchableSubProgramSelectProps> = ({
  label,
  options = [],
  value,
  onChange,
  disabled = false,
  placeholder,
  required = false,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    } else {
      setSearchTerm('');
    }
  }, [isOpen]);

  const filteredOptions = (options || []).filter((item) =>
    item.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className={`relative w-full ${className}`} ref={dropdownRef}>
      {label !== undefined ? (
        typeof label === 'string' ? (
          <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center justify-between">
            <span>{label}</span>
            {required && <span className="text-emerald-400 font-mono font-bold text-[10px]">*Wajib</span>}
          </label>
        ) : (
          label
        )
      ) : (
        <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center justify-between">
          <span>Rincian Program Aksi / Sub-Program</span>
          <span className="text-emerald-400 font-mono font-bold text-[10px]">*Wajib</span>
        </label>
      )}

      <button
        type="button"
        disabled={disabled || options.length === 0}
        onClick={() => !disabled && options.length > 0 && setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs text-left transition-all ${
          disabled || options.length === 0
            ? 'opacity-50 cursor-not-allowed bg-slate-950 border-slate-800 text-slate-500'
            : isOpen
            ? 'border-emerald-400/80 bg-slate-900 ring-2 ring-emerald-400/20 text-slate-100'
            : 'border-slate-700 bg-slate-900/60 hover:border-slate-600 text-slate-200 cursor-pointer'
        }`}
      >
        <span className={`truncate ${!value ? 'text-slate-500' : 'text-emerald-300 font-medium'}`}>
          {value ? `• ${value}` : (options.length === 0 ? 'Pilih Kategori Pilar terlebih dahulu' : (placeholder || 'Pilih / Cari Rincian Sub-Program...'))}
        </span>
        <ChevronDown
          className={`w-4 h-4 ml-2 shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-emerald-400' : 'text-slate-400'
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 right-0 z-50 mt-1.5 bg-[#0A2540] border border-emerald-500/50 rounded-xl shadow-2xl backdrop-blur-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 font-sans text-white">
          <div className="p-2 border-b border-white/10 flex items-center gap-2 bg-[#071526]">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1" />
            <input
              ref={inputRef}
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari kata kunci sub-program..."
              className="w-full bg-transparent border-0 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-0 py-1"
              onClick={(e) => e.stopPropagation()}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="text-slate-400 hover:text-white p-0.5 rounded transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="max-h-56 overflow-y-auto divide-y divide-white/5 p-1 custom-scrollbar">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((sub) => {
                const isSelected = value === sub;
                return (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => {
                      onChange(sub);
                      setIsOpen(false);
                      setSearchTerm('');
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-lg transition-colors text-left cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-400/40 shadow-sm'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span className="truncate pr-2">• {sub}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 stroke-[3]" />}
                  </button>
                );
              })
            ) : (
              <div className="p-3 text-center text-xs text-slate-500">
                Sub-program tidak ditemukan
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
