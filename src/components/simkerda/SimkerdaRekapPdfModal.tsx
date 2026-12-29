'use client';

import React, { useRef, useState } from 'react';
import {
  Printer,
  X,
  FileText,
  ExternalLink,
  CheckCircle2,
  SlidersHorizontal,
  Info,
  RotateCcw
} from 'lucide-react';
import { getLatestProposalFile, SimkerdaProposal } from '@/lib/simkerdaProposalStore';

interface SimkerdaRekapPdfModalProps {
  isOpen: boolean;
  onClose: () => void;
  dataList: any[];
  activeFilters: {
    category: string;
    subCategory: string;
    priorityProgram: string;
    searchQuery: string;
    year?: string;
  };
  adminUser?: {
    name: string;
    nip: string;
    role?: string;
    office?: string;
  };
}

export function SimkerdaRekapPdfModal({
  isOpen,
  onClose,
  dataList,
  activeFilters,
  adminUser
}: SimkerdaRekapPdfModalProps) {
  const printAreaRef = useRef<HTMLDivElement>(null);

  // State Pejabat Penandatangan Dokumen Rekapitulasi
  const [kabagName, setKabagName] = useState<string>('');
  const [kabagNip, setKabagNip] = useState<string>('');

  if (!isOpen) return null;

  const tanggalCetak = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const filterTahun = activeFilters.year && activeFilters.year !== 'all' ? `Tahun ${activeFilters.year}` : 'Semua Tahun';
  const filterKategori = activeFilters.category === 'all' ? 'Semua Kategori' : activeFilters.category;
  const filterBentuk = activeFilters.subCategory === 'all'
    ? 'Semua Bentuk'
    : activeFilters.subCategory === 'KSB'
      ? 'Kesepakatan Bersama (KSB)'
      : activeFilters.subCategory === 'PKS'
        ? 'Perjanjian Kerja Sama (PKS)'
        : 'Sinergi Pembangunan';
  const filterProgram = activeFilters.priorityProgram === 'all' ? 'Semua Program Unggulan (7 Pilar)' : activeFilters.priorityProgram;
  const filterSearch = activeFilters.searchQuery ? activeFilters.searchQuery.trim() : '';

  // Resolve target document URL safely (External link, Cloud Storage, or PDF)
  const getDocumentUrl = (doc: any): string => {
    const raw: SimkerdaProposal = doc.rawProposal || doc;
    const latest = getLatestProposalFile(raw);
    const driveUrl = raw.driveUrl || (raw as any).drive_url;
    const finalPdfUrl = raw.finalSignedPdfUrl || (raw as any).final_signed_pdf_url;
    const docUrl = (raw as any).documentUrl || (raw as any).document_url;
    const candidate = driveUrl || finalPdfUrl || docUrl || latest.fileUrl || '';

    if (
      candidate &&
      (candidate.startsWith('http://') ||
        candidate.startsWith('https://') ||
        candidate.startsWith('/') ||
        candidate.startsWith('blob:') ||
        candidate.startsWith('data:'))
    ) {
      return candidate;
    }
    return '';
  };

  // Helper format masa berlaku (Tanggal Mulai s.d. Tanggal Berakhir / Durasi)
  const formatMasaBerlaku = (tglMulai?: string, tglSelesai?: string): { text: string; durasi?: string } => {
    const cleanMulai = tglMulai && tglMulai !== '-' ? tglMulai : '';
    const cleanSelesai = tglSelesai && tglSelesai !== '-' ? tglSelesai : '';

    if (!cleanMulai && !cleanSelesai) {
      return { text: 'Belum Diatur' };
    }

    let text = '';
    if (cleanMulai && cleanSelesai) {
      text = `${cleanMulai} s.d. ${cleanSelesai}`;
    } else if (cleanSelesai) {
      text = `s.d. ${cleanSelesai}`;
    } else {
      text = `Mulai ${cleanMulai}`;
    }

    let durasi: string | undefined = undefined;
    if (cleanMulai && cleanSelesai) {
      const d1 = new Date(cleanMulai);
      const d2 = new Date(cleanSelesai);
      if (!isNaN(d1.getTime()) && !isNaN(d2.getTime()) && d2.getTime() > d1.getTime()) {
        const diffDays = Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24));
        const diffYears = Math.floor(diffDays / 365);
        const remMonths = Math.round((diffDays % 365) / 30);

        if (diffYears >= 1 && remMonths === 0) {
          durasi = `${diffYears} Tahun`;
        } else if (diffYears >= 1) {
          durasi = `${diffYears} Thn ${remMonths} Bln`;
        } else {
          const months = Math.round(diffDays / 30);
          durasi = `${months > 0 ? months : 1} Bulan`;
        }
      }
    }

    return { text, durasi };
  };

  // Determine status: Aktif / Berakhir / Dalam Pembahasan
  const getStatusBadgeInfo = (doc: any): {
    label: 'Aktif' | 'Berakhir' | 'Dalam Pembahasan';
    className: string;
    printStyle: string;
  } => {
    if (doc.expiryStatus === 'Kadaluarsa') {
      return {
        label: 'Berakhir',
        className: 'bg-red-50 text-red-700 border border-red-200',
        printStyle: 'background: #FEF2F2; color: #B91C1C; border: 1px solid #FECACA;'
      };
    }
    const raw = doc.rawProposal || doc;
    const rawStatus = String(raw.status || '');
    if (
      rawStatus.includes('Pembahasan') ||
      rawStatus.includes('Verifikasi') ||
      rawStatus.includes('Penyusunan') ||
      rawStatus.includes('Fasilitasi') ||
      rawStatus.includes('Draf') ||
      rawStatus.includes('Draft') ||
      (!doc.nomorNaskah && (!doc.validUntil || doc.validUntil === '-'))
    ) {
      return {
        label: 'Dalam Pembahasan',
        className: 'bg-amber-50 text-amber-800 border border-amber-200',
        printStyle: 'background: #FFFBEB; color: #B45309; border: 1px solid #FDE68A;'
      };
    }
    return {
      label: 'Aktif',
      className: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
      printStyle: 'background: #ECFDF5; color: #047857; border: 1px solid #A7F3D0;'
    };
  };

  // Print via dedicated standalone popup window for pixel-perfect landscape output
  const handlePrint = () => {
    try {
      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        // Fallback to in-page window.print() if pop-up blocker is active
        window.print();
        return;
      }

      const rowsHtml = dataList.map((doc, idx) => {
        const raw = doc.rawProposal || doc;
        const targetUrl = getDocumentUrl(doc);
        const noNaskah = doc.nomorNaskah || 'Belum Diterbitkan';
        const judul = doc.title || raw.judulKerjaSama || '-';
        const mitra = doc.partner || raw.applicantInstitution || '-';
        const opd = doc.opd || raw.opdPengampu || '-';

        // Masa Berlaku & Durasi
        const tglMulai = doc.tanggalMulai || doc.signedDate || raw.tanggalMulai || raw.signedDate;
        const tglSelesai = doc.tanggalSelesai || doc.validUntil || raw.tanggalSelesai || raw.validUntil;
        const masaBerlakuInfo = formatMasaBerlaku(tglMulai, tglSelesai);

        const statusInfo = getStatusBadgeInfo(doc);

        let dokumenHtml = `<span style="color: #94A3B8; font-style: italic; font-size: 9px;">Belum Tersedia</span>`;
        if (targetUrl) {
          dokumenHtml = `
            <a href="${targetUrl}" target="_blank" rel="noopener noreferrer" style="color: #0284C7; text-decoration: underline; font-weight: 700; font-size: 9px; display: inline-block;">
              Lihat Berkas PDF &nearr;
            </a>
          `;
        }

        return `
          <tr>
            <td style="text-align: center; vertical-align: middle; font-size: 9.5px; font-weight: 600;">${idx + 1}</td>
            <td style="font-family: monospace; font-size: 9.5px; font-weight: 700; color: #0F172A; vertical-align: middle;">
              ${noNaskah !== 'Belum Diterbitkan' ? `<span style="background: #FEF3C7; color: #92400E; padding: 2px 6px; border-radius: 4px; border: 1px solid #FCD34D;">${noNaskah}</span>` : `<span style="color: #64748B; font-style: italic;">${noNaskah}</span>`}
            </td>
            <td style="font-size: 9.5px; font-weight: 600; color: #0F172A; vertical-align: top;">
              <div>${judul}</div>
              <div style="font-size: 8.5px; color: #64748B; margin-top: 2px;">
                ${doc.category || ''} &bull; ${doc.docType?.includes('Sinergi') ? 'Sinergi' : doc.docType?.includes('Perjanjian') ? 'PKS' : 'KSB'}
              </div>
            </td>
            <td style="font-size: 9.5px; color: #334155; vertical-align: top;">${mitra}</td>
            <td style="font-size: 9px; color: #334155; vertical-align: top;">${opd}</td>
            <td style="font-size: 9.5px; text-align: center; vertical-align: middle; color: #1E293B;">
              <div style="font-weight: 600;">${masaBerlakuInfo.text}</div>
              ${masaBerlakuInfo.durasi ? `<div style="font-size: 8.5px; color: #64748B; margin-top: 1px;">(Durasi: ${masaBerlakuInfo.durasi})</div>` : ''}
            </td>
            <td style="text-align: center; vertical-align: middle;">
              <span style="display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 9px; font-weight: 700; ${statusInfo.printStyle}">
                ${statusInfo.label}
              </span>
            </td>
            <td style="text-align: center; vertical-align: middle;">
              ${dokumenHtml}
            </td>
          </tr>
        `;
      }).join('');

      const htmlContent = `
        <!DOCTYPE html>
        <html lang="id">
        <head>
          <meta charset="UTF-8" />
          <title>Rekapitulasi Inventaris Naskah Kerja Sama Daerah - Pemkot Bontang</title>
          <style>
            @page {
              size: landscape;
              margin: 10mm 12mm;
            }
            * {
              box-sizing: border-box;
            }
            body {
              font-family: 'Segoe UI', Arial, -apple-system, BlinkMacSystemFont, Roboto, sans-serif;
              font-size: 10px;
              color: #0F172A;
              margin: 0;
              padding: 0;
              line-height: 1.35;
              background: #FFFFFF;
            }
            .header-kop {
              text-align: center;
              border-bottom: 2.5px double #0A2540;
              padding-bottom: 8px;
              margin-bottom: 12px;
            }
            .header-kop h1 {
              font-size: 15px;
              font-weight: 900;
              margin: 0;
              color: #0A2540;
              letter-spacing: 0.8px;
              text-transform: uppercase;
            }
            .header-kop h2 {
              font-size: 12px;
              font-weight: 800;
              margin: 2px 0 0 0;
              color: #1E293B;
              letter-spacing: 0.5px;
              text-transform: uppercase;
            }
            .header-kop p {
              font-size: 9px;
              color: #64748B;
              margin: 2px 0 0 0;
            }
            .sub-header-rekap {
              margin-top: 8px;
              padding-top: 6px;
              border-top: 1px solid #CBD5E1;
            }
            .sub-header-rekap h3 {
              font-size: 12.5px;
              font-weight: 900;
              margin: 0;
              color: #0A2540;
              text-transform: uppercase;
              letter-spacing: 0.5px;
            }
            .filter-info {
              display: flex;
              justify-content: space-between;
              align-items: center;
              margin-top: 4px;
              font-size: 9.5px;
              color: #475569;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 8px;
              font-size: 9.5px;
            }
            th {
              background-color: #0A2540 !important;
              color: #FFFFFF !important;
              font-weight: bold;
              text-align: left;
              padding: 6px 7px;
              border: 1px solid #94A3B8;
              font-size: 9.5px;
              text-transform: uppercase;
              letter-spacing: 0.3px;
            }
            td {
              padding: 5.5px 7px;
              border: 1px solid #CBD5E1;
              color: #1E293B;
              font-size: 9.5px;
            }
            tr:nth-child(even) {
              background-color: #F8FAFC;
            }
            .footer-sign {
              margin-top: 24px;
              float: right;
              width: 280px;
              text-align: center;
              page-break-inside: avoid;
              break-inside: avoid;
            }
            .footer-sign p {
              margin: 2px 0;
              font-size: 10px;
            }
            .sign-space {
              height: 48px;
            }
            .no-print-bar {
              background: #0A2540;
              color: #FFFFFF;
              padding: 8px 16px;
              display: flex;
              justify-content: space-between;
              align-items: center;
              border-bottom: 2px solid #D4AF37;
              margin-bottom: 12px;
            }
            .btn-print {
              background: #D4AF37;
              color: #0A2540;
              font-weight: bold;
              border: none;
              padding: 6px 14px;
              border-radius: 6px;
              cursor: pointer;
              font-size: 11px;
            }
            .btn-print:hover {
              background: #e5be47;
            }
            @media print {
              .no-print {
                display: none !important;
              }
              body {
                margin: 0;
                padding: 0;
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
              }
              tr {
                page-break-inside: avoid;
                break-inside: avoid;
              }
            }
          </style>
        </head>
        <body>
          <div class="no-print no-print-bar">
            <div>
              <strong>Pratinjau Cetak / Ekspor PDF Rekapitulasi SIMKERDA</strong>
              <span style="font-size: 10px; opacity: 0.8; margin-left: 10px;">Total ${dataList.length} Naskah Terdaftar</span>
            </div>
            <button class="btn-print" onclick="window.print()">Cetak / Simpan PDF</button>
          </div>

          <div style="padding: 0 8px;">
            <div class="header-kop">
              <h1>PEMERINTAH KOTA BONTANG</h1>
              <h2>SEKRETARIAT DAERAH &bull; BAGIAN PEMERINTAHAN</h2>
              <p>Jl. Moch. Roem, Gedung Graha Taman Praja Blok I Lt. 2, Bontang Lestari, Kota Bontang, Kalimantan Timur 75325</p>
              
              <div class="sub-header-rekap">
                <h3>REKAPITULASI INVENTARIS NASKAH KERJA SAMA DAERAH</h3>
                <div class="filter-info">
                  <span><strong>Periode Filter:</strong> Tahun: ${filterTahun} &bull; Kategori: ${filterKategori} &bull; Bentuk: ${filterBentuk} &bull; Program: ${filterProgram}${filterSearch ? ` &bull; Pencarian: &ldquo;${filterSearch}&rdquo;` : ''}</span>
                  <span><strong>Tanggal Cetak:</strong> ${tanggalCetak} &bull; <strong>Total:</strong> ${dataList.length} Dokumen</span>
                </div>
              </div>
            </div>

            <table>
              <thead>
                <tr>
                  <th style="width: 28px; text-align: center;">No.</th>
                  <th style="width: 140px;">No. Naskah Kerja Sama</th>
                  <th>Judul Kerja Sama</th>
                  <th style="width: 140px;">Nama Mitra</th>
                  <th style="width: 135px;">OPD Pengampu</th>
                  <th style="width: 130px; text-align: center;">Masa Berlaku</th>
                  <th style="width: 90px; text-align: center;">Status</th>
                  <th style="width: 105px; text-align: center;">Dokumen</th>
                </tr>
              </thead>
              <tbody>
                ${rowsHtml || `<tr><td colspan="8" style="text-align:center; padding: 20px; color: #94A3B8;">Tidak ada data naskah kerja sama yang sesuai filter.</td></tr>`}
              </tbody>
            </table>

            <div class="footer-sign">
              <p>Kota Bontang, ${tanggalCetak}</p>
              <p style="font-weight: 600; margin-top: 4px;">Mengetahui,</p>
              <p style="font-weight: 800;">Kepala Bagian Pemerintahan</p>
              <p style="font-size: 9.5px; color: #64748B;">Sekretariat Daerah Kota Bontang</p>
              <div class="sign-space"></div>
              <p style="font-size: 11px; font-weight: normal; text-decoration: none; color: #000000; text-transform: uppercase;">${(kabagName || '').trim().toUpperCase()}</p>
              <p style="font-size: 10px; font-weight: normal; color: #000000; margin-top: 2px;">NIP. ${(kabagNip || '').trim()}</p>
            </div>
          </div>

          <script>
            window.onload = function() {
              setTimeout(function() {
                window.print();
              }, 300);
            };
          </script>
        </body>
        </html>
      `;

      printWindow.document.open();
      printWindow.document.write(htmlContent);
      printWindow.document.close();
    } catch (err) {
      console.error('Gagal mencetak dokumen via popup:', err);
      window.print();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md overflow-y-auto rekap-screen-modal">
      {/* Dynamic Landscape Print Styling for fallback window.print() */}
      <style dangerouslySetInnerHTML={{
        __html: `
          @media print {
            @page {
              size: landscape;
              margin: 10mm 12mm;
            }
            body {
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
              background: #FFFFFF !important;
            }
            .no-print {
              display: none !important;
            }
            .rekap-screen-modal {
              position: static !important;
              inset: auto !important;
              background: transparent !important;
              padding: 0 !important;
            }
            .rekap-screen-card {
              border: none !important;
              box-shadow: none !important;
              max-height: none !important;
              overflow: visible !important;
              background: transparent !important;
            }
            .rekap-print-content {
              padding: 0 !important;
              border: none !important;
              box-shadow: none !important;
            }
          }
        `
      }} />

      {/* Container Modal */}
      <div className="relative w-full max-w-7xl bg-slate-900 rounded-3xl shadow-2xl border border-amber-500/40 flex flex-col max-h-[94vh] overflow-hidden animate-fadeIn rekap-screen-card">

        {/* Top Control Bar (Screen Only) */}
        <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-4 shrink-0 no-print">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 flex items-center justify-center font-black shadow-md shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-white tracking-wide flex items-center gap-2">
                <span>Pratinjau Cetak / Ekspor PDF Rekapitulasi</span>
                <span className="px-2 py-0.5 bg-amber-400/20 text-amber-300 border border-amber-400/30 rounded-full text-[10px] font-bold">
                  {dataList.length} Naskah
                </span>
              </h3>
              <p className="text-[11px] text-slate-400">
                Format Resmi Pemerintah Kota Bontang • Tata Kelola Inventaris Kerja Sama Daerah
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-extrabold text-xs rounded-xl shadow-lg flex items-center gap-2 cursor-pointer transition-all hover:scale-105 active:scale-95"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak / Simpan PDF (Landscape)</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="Tutup Pratinjau"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main Content: Left/Center Document Preview + Right Settings Sidebar */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden min-h-0">
          
          {/* Scrollable Printable Document View (Left / Center) */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-950/60 rekap-scroll-area min-w-0">
            <div
              ref={printAreaRef}
              className="bg-white text-slate-900 rounded-2xl shadow-xl border border-slate-200 p-6 sm:p-8 max-w-6xl mx-auto rekap-print-content"
            >
              {/* 1. KOP DOKUMEN RESMI */}
              <div className="text-center pb-3 mb-4 border-b-2 border-slate-900">
                <h1 className="text-base font-black text-slate-900 tracking-wider uppercase leading-tight">
                  PEMERINTAH KOTA BONTANG
                </h1>
                <h2 className="text-sm font-extrabold text-slate-800 tracking-wide uppercase leading-tight mt-0.5">
                  SEKRETARIAT DAERAH &bull; BAGIAN PEMERINTAHAN
                </h2>
                <p className="text-[10px] text-slate-600 mt-0.5">
                  Jl. Moch. Roem, Gedung Graha Taman Praja Blok I Lt. 2, Bontang Lestari, Kota Bontang, Kalimantan Timur 75325
                </p>

                <div className="pt-2.5 border-t border-slate-300 mt-2.5">
                  <h3 className="text-sm font-black text-slate-900 uppercase tracking-wide">
                    REKAPITULASI INVENTARIS NASKAH KERJA SAMA DAERAH
                  </h3>
                  <div className="flex flex-wrap items-center justify-between text-[10px] text-slate-700 mt-2 px-1 gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span><strong>Periode Filter:</strong> Tahun: {filterTahun}</span>
                      <span>&bull;</span>
                      <span>Kategori: {filterKategori}</span>
                      <span>&bull;</span>
                      <span>Bentuk: {filterBentuk}</span>
                      <span>&bull;</span>
                      <span>Program: {filterProgram}</span>
                      {filterSearch && (
                        <>
                          <span>&bull;</span>
                          <span>Pencarian: &ldquo;{filterSearch}&rdquo;</span>
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span><strong>Tanggal Cetak:</strong> {tanggalCetak}</span>
                      <span>&bull;</span>
                      <span><strong>Total:</strong> {dataList.length} Dokumen</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. KOLOM TABEL REKAPITULASI */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse border border-slate-300">
                  <thead className="bg-slate-900 text-white uppercase text-[9.5px] tracking-wider">
                    <tr>
                      <th className="py-2.5 px-3 border border-slate-300 text-center w-8">No.</th>
                      <th className="py-2.5 px-3 border border-slate-300 w-44">No. Naskah Kerja Sama</th>
                      <th className="py-2.5 px-3 border border-slate-300">Judul Kerja Sama</th>
                      <th className="py-2.5 px-3 border border-slate-300 w-40">Nama Mitra</th>
                      <th className="py-2.5 px-3 border border-slate-300 w-40">OPD Pengampu</th>
                      <th className="py-2.5 px-3 border border-slate-300 text-center w-36">Masa Berlaku</th>
                      <th className="py-2.5 px-3 border border-slate-300 text-center w-28">Status</th>
                      <th className="py-2.5 px-3 border border-slate-300 text-center w-32">Dokumen</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-slate-800">
                    {dataList.length > 0 ? (
                      dataList.map((doc, idx) => {
                        const raw = doc.rawProposal || doc;
                        const targetUrl = getDocumentUrl(doc);
                        const statusInfo = getStatusBadgeInfo(doc);

                        const tglMulai = doc.tanggalMulai || doc.signedDate || raw.tanggalMulai || raw.signedDate;
                        const tglSelesai = doc.tanggalSelesai || doc.validUntil || raw.tanggalSelesai || raw.validUntil;
                        const masaBerlakuInfo = formatMasaBerlaku(tglMulai, tglSelesai);

                        return (
                          <tr key={doc.id || idx} className="hover:bg-slate-50 transition-colors">
                            <td className="py-2 px-3 border border-slate-200 text-center font-mono text-[10px] text-slate-600">
                              {idx + 1}
                            </td>
                            <td className="py-2 px-3 border border-slate-200 font-mono text-[10px]">
                              {doc.nomorNaskah ? (
                                <span className="font-extrabold text-amber-900 bg-amber-100/80 px-2 py-0.5 rounded border border-amber-300 inline-block">
                                  {doc.nomorNaskah}
                                </span>
                              ) : (
                                <span className="text-slate-400 italic text-[9.5px]">Belum Diterbitkan</span>
                              )}
                            </td>
                            <td className="py-2 px-3 border border-slate-200 text-[10.5px]">
                              <div className="font-semibold text-slate-900 leading-tight">
                                {doc.title || raw.judulKerjaSama || '-'}
                              </div>
                              <div className="text-[9px] text-slate-500 mt-1">
                                {doc.category} &bull; {doc.docType?.includes('Sinergi') ? 'Sinergi' : doc.docType?.includes('Perjanjian') ? 'PKS' : 'KSB'}
                              </div>
                            </td>
                            <td className="py-2 px-3 border border-slate-200 text-[10.5px] text-slate-700 font-medium">
                              {doc.partner || raw.applicantInstitution || '-'}
                            </td>
                            <td className="py-2 px-3 border border-slate-200 text-[10px] text-slate-700">
                              {doc.opd || raw.opdPengampu || '-'}
                            </td>
                            <td className="py-2 px-3 border border-slate-200 text-[10px] text-center font-mono text-slate-700">
                              <div className="font-semibold">{masaBerlakuInfo.text}</div>
                              {masaBerlakuInfo.durasi && (
                                <div className="text-[8.5px] text-slate-500 font-sans mt-0.5">
                                  (Durasi: {masaBerlakuInfo.durasi})
                                </div>
                              )}
                            </td>
                            <td className="py-2 px-3 border border-slate-200 text-center">
                              <span className={`inline-block px-2 py-0.5 rounded text-[9.5px] font-bold ${statusInfo.className}`}>
                                {statusInfo.label}
                              </span>
                            </td>
                            <td className="py-2 px-3 border border-slate-200 text-center">
                              {targetUrl ? (
                                <a
                                  href={targetUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 hover:underline font-bold text-[10px] transition-colors"
                                  title="Buka berkas naskah PDF asli di tab baru"
                                >
                                  <span>Buka PDF</span>
                                  <ExternalLink className="w-3 h-3 inline shrink-0" />
                                </a>
                              ) : (
                                <span className="text-slate-400 italic text-[9.5px]">Belum Tersedia</span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-slate-500 italic">
                          Tidak ada data naskah kerja sama yang memenuhi kriteria pencarian dan filter saat ini.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* 3. BLOK TANDA TANGAN PEJABAT TERKAIT DI KANAN BAWAH */}
              <div className="mt-8 flex justify-end">
                <div className="w-72 text-center text-xs">
                  <p className="text-slate-800">Kota Bontang, {tanggalCetak}</p>
                  <p className="font-semibold text-slate-900 mt-1">Mengetahui,</p>
                  <p className="font-bold text-slate-900">Kepala Bagian Pemerintahan</p>
                  <p className="text-[10px] text-slate-600">Sekretariat Daerah Kota Bontang</p>

                  <div className="h-14"></div>

                  <p className="font-normal text-slate-900 uppercase tracking-wide text-xs">
                    {(kabagName || '').trim().toUpperCase()}
                  </p>
                  <p className="font-normal text-[10.5px] text-slate-700 mt-0.5">
                    NIP. {(kabagNip || '').trim()}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Control Sidebar (Screen Only) */}
          <div className="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-slate-800 bg-slate-900 p-5 flex flex-col justify-between shrink-0 overflow-y-auto no-print space-y-5">
            <div className="space-y-4">
              <div>
                <div className="flex items-center gap-2 text-amber-400 mb-1">
                  <SlidersHorizontal className="w-4 h-4" />
                  <h4 className="text-xs font-black uppercase tracking-wider text-white">
                    Pejabat Penandatangan
                  </h4>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Ubah nama &amp; NIP penandatangan dokumen (misal untuk Plt. atau Penjabat Sementara) sebelum mencetak.
                </p>
              </div>

              {/* Input Form Card */}
              <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-4 space-y-4 shadow-inner">
                {/* Input 1: Nama Kepala Bagian */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-200 uppercase tracking-wider mb-1">
                    Nama Kepala Bagian
                  </label>
                  <input
                    type="text"
                    value={kabagName}
                    onChange={(e) => setKabagName(e.target.value)}
                    placeholder="Nama pejabat"
                    className="w-full bg-slate-900 border border-slate-700/80 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none transition-all font-medium"
                  />
                  <span className="text-[9.5px] text-slate-400 mt-1 block">
                    Huruf kapital, reguler (tidak bold), tanpa garis bawah.
                  </span>
                </div>

                {/* Input 2: NIP Kepala Bagian */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-200 uppercase tracking-wider mb-1">
                    NIP Kepala Bagian
                  </label>
                  <input
                    type="text"
                    value={kabagNip}
                    onChange={(e) => setKabagNip(e.target.value)}
                    placeholder="NIP 18 digit"
                    className="w-full bg-slate-900 border border-slate-700/80 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none transition-all font-mono"
                  />
                  <span className="text-[9.5px] text-slate-400 mt-1 block">
                    Format naskah dinas: YYYYMMDD YYYYMM X XXX
                  </span>
                </div>

                {/* Tombol Reset ke Default */}
                {(kabagName !== '' || kabagNip !== '') && (
                  <button
                    type="button"
                    onClick={() => {
                      setKabagName('');
                      setKabagNip('');
                    }}
                    className="w-full py-1.5 px-3 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 rounded-lg text-[10.5px] text-amber-300 font-medium hover:text-amber-200 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Kosongkan data pejabat</span>
                  </button>
                )}
              </div>

              {/* Info Box */}
              <div className="bg-amber-400/10 border border-amber-400/20 rounded-xl p-3 text-[11px] text-amber-200/90 space-y-1">
                <div className="font-bold flex items-center gap-1.5 text-amber-300">
                  <Info className="w-3.5 h-3.5 shrink-0" />
                  <span>Pratinjau Sinkron Real-Time</span>
                </div>
                <p className="text-[10px] text-slate-300 leading-relaxed">
                  Perubahan pada input langsung tercermin pada tanda tangan dokumen cetak dan PDF.
                </p>
              </div>
            </div>

            {/* Print Action in Sidebar */}
            <div className="pt-2">
              <button
                type="button"
                onClick={handlePrint}
                className="w-full py-2.5 px-4 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-extrabold text-xs rounded-xl shadow-lg flex items-center justify-center gap-2 cursor-pointer transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <Printer className="w-4 h-4" />
                <span>Cetak / Ekspor PDF</span>
              </button>
            </div>
          </div>
        </div>

        {/* Modal Bottom Bar */}
        <div className="p-3.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400 shrink-0 no-print">
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4" />
            <span>Format Resmi Sesuai Permendagri No. 22 Tahun 2020 &bull; Orientasi Lanskap</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl border border-slate-700 hover:bg-slate-800 font-medium text-slate-300 transition-colors cursor-pointer"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-md"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak Sekarang</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
