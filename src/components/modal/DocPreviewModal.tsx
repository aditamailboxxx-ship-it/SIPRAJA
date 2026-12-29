'use client';

import React from 'react';
import { FileText, X, ExternalLink, Download, FileX } from 'lucide-react';

export interface DocPreviewModalProps {
  isOpen?: boolean;
  onClose: () => void;
  docTitle?: string;
  docFileName?: string;
  fileUrl?: string | null;
}

export const DocPreviewModal: React.FC<DocPreviewModalProps> = ({
  isOpen = true,
  onClose,
  docTitle,
  docFileName,
  fileUrl
}) => {
  if (!isOpen) return null;

  // Encode URL agar spasi dan karakter khusus pada nama file aman
  const rawUrl = fileUrl || '';
  const encodedPdfUrl = rawUrl ? encodeURI(rawUrl) : '';

  // Handler Download yang andal via Blob Fetch
  const handleDownloadNative = async () => {
    if (!encodedPdfUrl) return;
    try {
      const res = await fetch(encodedPdfUrl);
      if (!res.ok) throw new Error('Fetch failed');
      const blob = await res.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = docFileName || 'Dokumen_LPPD.pdf';
      document.body.appendChild(link);
      link.click();
      window.URL.revokeObjectURL(blobUrl);
      document.body.removeChild(link);
    } catch (e) {
      // Fallback jika CORS storage membatasi blob
      window.open(encodedPdfUrl, '_blank');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700/80 w-full max-w-7xl h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        
        {/* 1. Header (Kompak & Tetap di Atas) */}
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-slate-800 shrink-0 bg-slate-900/95">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-500/10 text-amber-400 rounded-lg shrink-0">
              <FileText className="w-5 h-5"/>
            </div>
            <div className="min-w-0">
              <h3 className="font-semibold text-slate-100 text-base line-clamp-1">{docTitle || 'Pratinjau Dokumen'}</h3>
              <p className="text-xs text-slate-400 truncate max-w-2xl">{docFileName}</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-xl transition-colors ml-4 cursor-pointer"
            title="Tutup Preview"
            aria-label="Tutup Preview"
          >
            <X className="w-5 h-5"/>
          </button>
        </div>

        {/* 2. Body Preview (Memenuhi 100% Sisa Ruang Tinggi & Lebar) */}
        <div className="flex-1 w-full min-h-0 bg-slate-950 p-2 sm:p-3 relative overflow-hidden flex flex-col">
          {fileUrl ? (
            <iframe
              src={`${encodedPdfUrl}#toolbar=1&navpanes=0&view=FitH`}
              className="w-full h-full rounded-xl border border-slate-800/80 bg-white"
              title="Pratinjau PDF"
            />
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-slate-400">
              <FileX className="w-12 h-12 mb-2 opacity-40"/>
              <p className="text-sm">Berkas dokumen tidak ditemukan atau belum diunggah.</p>
            </div>
          )}
        </div>

        {/* 3. Footer (Kompak & Selalu Terlihat) */}
        <div className="flex items-center justify-between px-6 py-3 border-t border-slate-800 shrink-0 bg-slate-900">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs sm:text-sm font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-all cursor-pointer"
          >
            Tutup Preview
          </button>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => window.open(encodedPdfUrl, '_blank', 'noopener,noreferrer')}
              className="px-4 py-2 text-xs sm:text-sm font-medium text-sky-400 hover:text-sky-300 bg-sky-950/60 border border-sky-800/60 hover:bg-sky-900/60 rounded-xl transition-all flex items-center gap-2 cursor-pointer"
            >
              <ExternalLink className="w-4 h-4"/>
              Buka di Tab Baru
            </button>

            <button
              type="button"
              onClick={handleDownloadNative}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-xl transition-all flex items-center gap-2 shadow-lg shadow-emerald-500/20 cursor-pointer"
            >
              <Download className="w-4 h-4"/>
              Unduh File Resmi PDF
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default DocPreviewModal;
