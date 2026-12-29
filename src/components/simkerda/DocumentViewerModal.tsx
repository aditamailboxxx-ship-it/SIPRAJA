'use client';

import React, { useEffect, useState } from 'react';
import { 
  FileText, 
  X, 
  Download, 
  ExternalLink, 
  Loader2, 
  CheckCircle2 
} from 'lucide-react';
import { resolveDocumentSource, getFileBlob, isPdfFileName } from '@/lib/simkerdaFileStore';
import { triggerFileDownload } from '@/lib/simkerdaProposalStore';

interface DocumentViewerModalProps {
  fileName: string;
  fileUrl?: string;
  proposalId?: string;
  fileTitle?: string;
  applicant?: string;
  uploaderRole?: string;
  uploadDate?: string;
  onClose: () => void;
}

export const DocumentViewerModal: React.FC<DocumentViewerModalProps> = ({
  fileName,
  fileUrl,
  proposalId,
  applicant,
  uploaderRole,
  uploadDate,
  onClose
}) => {
  const [resolvedUrl, setResolvedUrl] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const [previewError, setPreviewError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let ownedUrl = '';

    async function resolveUrl() {
      setIsLoading(true);
      setResolvedUrl('');
      setPreviewError('');
      try {
        const name = fileName || 'dokumen.pdf';
        const source = fileUrl?.trim();
        let url: string;
        if (source && source !== '/sample-document.pdf') {
          const path = source.startsWith('/') ? new URL(source, window.location.origin).href : source;
          const result = await resolveDocumentSource(name, path);
          url = result.blobUrl;
          if (url.startsWith('blob:') && url !== source) ownedUrl = url;
          if (result.isSample) throw new Error();
        } else {
          const file = proposalId && await getFileBlob(proposalId + '_' + name);
          if (!file) throw new Error();
          url = ownedUrl = URL.createObjectURL(file);
        }
        if (signal.aborted) {
          if (ownedUrl) URL.revokeObjectURL(ownedUrl);
          return;
        }

        // Private PDFs must be read by this browser, never passed to a third-party viewer.
        const target = new URL(url, window.location.origin);
        if (target.origin === window.location.origin && target.protocol !== 'blob:' && isPdfFileName(name)) {
          const response = await fetch(target, { signal, mode: 'same-origin' });
          if (!response.ok) {
            if (response.status === 401 || response.status === 403) {
              setPreviewError('Akses dokumen ditolak atau tautan kedaluwarsa. Muat ulang halaman dan coba lagi.');
              return;
            }
            throw new Error();
          }
          const pdf = await response.blob();
          const header = await pdf.slice(0, 1024).text();
          if (signal.aborted) return;
          if (!header.includes('%PDF-')) {
            setPreviewError('Berkas yang diterima tidak memiliki format PDF yang valid.');
            return;
          }
          url = ownedUrl = URL.createObjectURL(pdf.slice(0, pdf.size, 'application/pdf'));
        }
        setResolvedUrl(url);
      } catch {
        if (!signal.aborted) setPreviewError('Dokumen tidak ditemukan atau gagal dimuat. Periksa berkas unggahan dan coba lagi.');
      } finally {
        if (!signal.aborted) setIsLoading(false);
      }
    }

    resolveUrl();
    return () => {
      controller.abort();
      if (ownedUrl) URL.revokeObjectURL(ownedUrl);
    };
  }, [fileUrl, fileName, proposalId]);

  const handleDownloadReal = () => {
    const target = resolvedUrl;
    if (!target) {
      alert('Tautan berkas belum tersedia.');
      return;
    }
    const cleanName = fileName || 'dokumen.pdf';
    triggerFileDownload(target, cleanName);
  };

  const handleOpenNewTab = () => {
    const target = resolvedUrl;
    if (target) {
      window.open(target, '_blank', 'noopener,noreferrer');
    } else {
      alert('Tautan berkas belum tersedia.');
    }
  };

  const isDriveLink = Boolean(
    (resolvedUrl || '').includes('drive.google.com') ||
    (resolvedUrl || '').includes('docs.google.com')
  );

  const isExternalCloud = Boolean(
    (resolvedUrl || '').startsWith('http://') ||
    (resolvedUrl || '').startsWith('https://')
  );

  const getEmbeddableUrl = (raw: string) => {
    if (!raw) return '';
    if (raw.startsWith('blob:') || raw.startsWith('data:')) return `${raw}#toolbar=1`;
    
    // Google Drive URL transformation to /preview
    if (raw.includes('drive.google.com')) {
      const matchFileId = raw.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
      if (matchFileId && matchFileId[1]) {
        return `https://drive.google.com/file/d/${matchFileId[1]}/preview`;
      }
      const matchOpenId = raw.match(/[?&]id=([a-zA-Z0-9_-]+)/);
      if (matchOpenId && matchOpenId[1]) {
        return `https://drive.google.com/file/d/${matchOpenId[1]}/preview`;
      }
      return raw;
    }

    if (raw.includes('docs.google.com')) {
      return raw;
    }

    return raw;
  };

  const previewSourceUrl = getEmbeddableUrl(resolvedUrl || '');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/90 backdrop-blur-md font-sans text-white animate-fadeIn">
      
      {/* Modal Container */}
      <div className="glass-card bg-[#0A2540] border border-[#D4AF37]/40 w-full max-w-6xl rounded-2xl overflow-hidden shadow-2xl flex flex-col h-[92vh]">
        
        {/* ── Header Bar ── */}
        <div className="bg-[#071526] px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3 truncate">
            <div className="w-8 h-8 rounded-lg bg-[#D4AF37]/20 border border-[#D4AF37]/50 flex items-center justify-center text-[#D4AF37] shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="truncate space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] text-[#D4AF37] font-extrabold uppercase tracking-wider">
                  PRATINJAU DOKUMEN {isDriveLink ? '• GOOGLE DRIVE CLOUD' : 'PDF • NATIVE SECURE VIEWER'}
                </span>
                {(uploaderRole || applicant) && (
                  <span className="px-2 py-0.5 bg-amber-500/20 text-amber-300 text-[9px] font-bold rounded-md border border-amber-500/40">
                    Pengunggah: {uploaderRole || applicant}
                  </span>
                )}
                {isDriveLink ? (
                  <span className="px-2 py-0.5 bg-blue-500/20 text-blue-300 text-[9px] font-bold rounded-md border border-blue-500/40 flex items-center gap-1">
                    <ExternalLink className="w-3 h-3 text-blue-400" />
                    <span>✓ Tautan Google Drive Resmi</span>
                  </span>
                ) : isExternalCloud ? (
                  <span className="px-2 py-0.5 bg-teal-500/20 text-teal-300 text-[9px] font-bold rounded-md border border-teal-500/40 flex items-center gap-1">
                    <ExternalLink className="w-3 h-3 text-teal-400" />
                    <span>✓ Cloud Document Link</span>
                  </span>
                ) : resolvedUrl ? (
                  <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 text-[9px] font-bold rounded-md border border-emerald-500/40 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>✓ Dokumen Asli Terunggah</span>
                  </span>
                ) : null}
              </div>
              <h3 className="text-xs sm:text-sm font-extrabold text-white truncate max-w-xl">{fileName}</h3>
              {uploadDate && (
                <span className="text-[10px] text-slate-400 font-mono block">Tanggal: {uploadDate}</span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={!resolvedUrl || isLoading}
              onClick={handleOpenNewTab}
              className="px-3 py-1.5 bg-[#0A2540] hover:bg-slate-800 text-slate-200 hover:text-white border border-white/20 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
              title="Buka Dokumen di Tab Baru"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span className="hidden sm:inline">{isDriveLink ? 'Buka Google Drive' : 'Buka Tab Baru'}</span>
            </button>

            <button
              type="button"
              disabled={!resolvedUrl || isLoading}
              onClick={handleDownloadReal}
              className="px-3.5 py-1.5 bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] hover:from-amber-300 hover:to-amber-400 text-[#0A2540] rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 shadow-md hover:scale-105 active:scale-95 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isDriveLink ? 'Buka / Unduh' : 'Unduh Berkas'}</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors ml-1 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ── Content Viewer Body ── */}
        <div className="w-full flex-1 bg-slate-950 rounded-b-2xl overflow-hidden relative flex flex-col items-center justify-center">
          {isLoading ? (
            <div className="flex flex-col items-center gap-3 text-slate-400">
              <Loader2 className="w-8 h-8 animate-spin text-[#D4AF37]" />
              <p className="text-xs font-mono">Memuat dokumen aman dari cloud storage...</p>
            </div>
          ) : previewError ? (
            <p role="alert" className="max-w-md px-5 text-center text-sm text-slate-200">{previewError}</p>
          ) : !isDriveLink && !isPdfFileName(fileName) ? (
            <p className="text-sm text-slate-200">Pratinjau tersedia untuk PDF. Unduh berkas untuk membukanya.</p>
          ) : (
            <div className="w-full h-full relative flex flex-col">
              {isDriveLink && (
                <div className="bg-[#071526]/90 border-b border-white/10 px-4 py-2 flex items-center justify-between text-xs shrink-0">
                  <span className="text-slate-300 text-[11px] flex items-center gap-1.5">
                    <span>💡 Dokumen ditautkan dari <strong>Google Drive / Cloud Storage</strong>.</span>
                  </span>
                  <button
                    onClick={handleOpenNewTab}
                    className="text-xs font-extrabold text-blue-400 hover:text-blue-300 flex items-center gap-1 hover:underline cursor-pointer"
                  >
                    <span>Buka Tautan Sumber</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              )}
              <iframe
                src={previewSourceUrl}
                className="w-full h-full border-none flex-1"
                title={fileName || 'Pratinjau Dokumen'}
                referrerPolicy="no-referrer"
              />
            </div>
          )}
        </div>
      </div>

    </div>
  );
};
