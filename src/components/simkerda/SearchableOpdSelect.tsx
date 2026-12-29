'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Search, ChevronDown, Check, X } from 'lucide-react';
import { BONTANG_OPD_LIST } from '@/lib/simkerdaProposalStore';

export interface SearchableOpdSelectProps {
  label?: React.ReactNode;
  options?: string[];
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  required?: boolean;
  className?: string;
  buttonClassName?: string;
  dropdownClassName?: string;
  disabled?: boolean;
}

export const SearchableOpdSelect: React.FC<SearchableOpdSelectProps> = ({
  label,
  options = BONTANG_OPD_LIST,
  value,
  onChange,
  placeholder = 'Pilih OPD Pengampu...',
  required = false,
  className = '',
  buttonClassName = '',
  dropdownClassName = '',
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Tutup dropdown saat klik di luar area
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Auto focus input when dropdown opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    } else {
      setSearchTerm('');
    }
  }, [isOpen]);

  const activeOptions = options && options.length > 0 ? options : BONTANG_OPD_LIST;
  const filteredOptions = activeOptions.filter((opd) =>
    opd.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className={`relative w-full ${className}`} ref={dropdownRef}>
      {label && (
        <label className="block text-xs font-bold text-slate-200 mb-1 flex items-center gap-1">
          {typeof label === 'string' ? (
            <>
              <span>{label}</span>
              {required && <span className="text-amber-400 font-extrabold">*Wajib</span>}
            </>
          ) : (
            label
          )}
        </label>
      )}

      {/* Button Pemicu Dropdown */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs text-left transition-all ${
          isOpen
            ? 'border-amber-400/80 bg-slate-900/95 ring-2 ring-amber-400/20'
            : 'border-white/15 bg-[#071526] hover:border-amber-400/50 text-slate-200'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} ${buttonClassName}`}
      >
        <span className={`truncate ${!value ? 'text-slate-500' : 'text-slate-100 font-medium'}`}>
          {value || placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 ml-2 shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-amber-400' : 'text-slate-400'
          }`}
        />
      </button>

      {/* Panel Dropdown Melayang */}
      {isOpen && (
        <div
          className={`absolute left-0 right-0 z-50 mt-1.5 bg-[#0A2540] border border-[#D4AF37]/50 rounded-xl shadow-2xl backdrop-blur-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 ${dropdownClassName}`}
        >
          {/* Kolom Pencarian */}
          <div className="p-2 border-b border-white/10 flex items-center gap-2 bg-[#071526]">
            <Search className="w-4 h-4 text-slate-400 shrink-0 ml-1" />
            <input
              ref={inputRef}
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari nama Perangkat Daerah / OPD..."
              className="w-full bg-transparent border-0 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-0 py-1"
              onClick={(e) => e.stopPropagation()}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSearchTerm('');
                }}
                className="text-slate-400 hover:text-white p-0.5 rounded transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Daftar OPD */}
          <div className="max-h-60 overflow-y-auto divide-y divide-white/5 p-1 custom-scrollbar">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((opd) => {
                const isSelected = value === opd;
                return (
                  <button
                    key={opd}
                    type="button"
                    onClick={() => {
                      onChange(opd);
                      setIsOpen(false);
                      setSearchTerm('');
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-lg transition-colors text-left cursor-pointer ${
                      isSelected
                        ? 'bg-amber-500/20 text-amber-300 font-bold border border-amber-400/40 shadow-sm'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span className="truncate pr-2">{opd}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-amber-400 shrink-0 stroke-[3]" />}
                  </button>
                );
              })
            ) : (
              <div className="p-3 text-center text-xs text-slate-500">
                OPD tidak ditemukan
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
