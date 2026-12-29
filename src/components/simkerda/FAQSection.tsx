'use client';

import React, { useState } from 'react';
import {
  Search,
  ChevronDown,
  Download,
  FileText,
  HelpCircle,
  BookOpen,
} from 'lucide-react';

export const FAQSection: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<'all' | 'umum' | 'syarat' | 'regulasi'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [openFaqId, setOpenFaqId] = useState<string | null>('faq-1');

  // FAQ Database according to Permendagri No. 22 Tahun 2020
  const faqs = [
    // Kategori 1: Umum & Aplikasi
    {
      id: 'faq-1',
      category: 'umum',
      q: 'Apa itu SIMKERDA Kota Bontang?',
      a: 'SIMKERDA (Sistem Informasi Manajemen Kerja Sama Daerah) Kota Bontang adalah portal layanan digital resmi yang dikelola Bagian Pemerintahan Sekretariat Daerah Kota Bontang untuk memfasilitasi permohonan, penelaahan TKKSD, penyusunan naskah, hingga evaluasi berkala kerja sama daerah (KSDD, KSDPK, dan Sinergi Perencanaan dan Pelaksanaan Pembangunan) sesuai Permendagri No. 22 Tahun 2020.',
    },
    {
      id: 'faq-2',
      category: 'umum',
      q: 'Fasilitas utama apa saja yang disediakan di portal SIMKERDA?',
      a: 'Portal ini menyediakan fasilitasi pengajuan proposal online, live tracking status penelaahan TKKSD secara real-time, pencatatan inventaris naskah digital, peringatan dini (Early Warning System) masa berlaku naskah, serta pusat unduhan template dokumen legal resmi.',
    },
    {
      id: 'faq-3',
      category: 'umum',
      q: 'Siapa pengelola dan penanggung jawab admin sistem SIMKERDA?',
      a: 'Pengelola utama sistem adalah Bagian Pemerintahan Sekretariat Daerah Kota Bontang, berkolaborasi dengan Tim Koordinasi Kerja Sama Daerah (TKKSD) Kota Bontang serta Perangkat Daerah (OPD) pemangku kerja sama.',
    },

    // Kategori 2: Pengajuan & Syarat
    {
      id: 'faq-4',
      category: 'syarat',
      q: 'Bagaimana alur dan tata cara mengajukan kerja sama baru?',
      a: 'Calon mitra mengisi formulir pada tab "Form Ajukan Kerja Sama Baru", memilih kategori (KSDD/KSDPK) dan rencana bentuk naskah (KSB, PKS, atau Sinergi Perencanaan dan Pelaksanaan Pembangunan), serta mengunggah Surat Permohonan Resmi & KAK/Proposal. Setelah dikirim, Anda akan menerima Kode Tracing otomatis (contoh: KSDPK-2026-001) untuk memantau progress.',
    },
    {
      id: 'faq-5',
      category: 'syarat',
      q: 'Dokumen syarat apa saja yang wajib diunggah?',
      a: 'Dokumen wajib meliputi: 1) Surat Permohonan Resmi (PDF, Max 5MB), 2) Kerangka Acuan Kerja (KAK) / Proposal Teknis (PDF, Max 10MB). Dokumen opsional pendukung meliputi Draft Naskah KSB/PKS/Sinergi (Docx/PDF) dan Dokumen Legalitas/Profil Instansi (PDF).',
    },
    {
      id: 'faq-6',
      category: 'syarat',
      q: 'Siapa saja pihak yang dapat menjadi Subjek / Mitra Kerja Sama Daerah?',
      a: 'Mitra kerja sama meliputi Pemerintah Daerah Lain (KSDD), Pihak Ketiga (KSDPK) seperti Perusahaan Swasta, BUMN/BUMD, Perguruan Tinggi, Organisasi Kemasyarakatan, serta Badan Hukum/Lembaga Internasional sesuai aturan perundang-undangan.',
    },
    {
      id: 'faq-7',
      category: 'syarat',
      q: 'Siapa petugas verifikator yang akan memproses pengajuan saya?',
      a: 'Pengajuan awal diperiksa oleh Sekretariat Admin Bagian Pemerintahan Kota Bontang untuk kelengkapan berkas, kemudian dilanjutkan penelaahan substantif oleh Tim Koordinasi Kerja Sama Daerah (TKKSD) Kota Bontang.',
    },

    // Kategori 3: Jenis & Regulasi (Permendagri 22/2020)
    {
      id: 'faq-8',
      category: 'regulasi',
      q: 'Apa perbedaan antara KSDD dan KSDPK menurut Permendagri 22/2020?',
      a: 'KSDD (Kerja Sama Daerah dengan Daerah Lain) adalah kerja sama antar Pemerintah Daerah (G2G) dalam urusan pemerintahan konkuren. Sedangkan KSDPK (Kerja Sama Daerah dengan Pihak Ketiga) adalah kerja sama Pemda dengan swasta/lembaga (G2B/G2C) untuk penyediaan pelayanan publik dan efisiensi.',
    },
    {
      id: 'faq-9',
      category: 'regulasi',
      q: 'Apa itu Kerja Sama Wajib dan Kerja Sama Sukarela dalam KSDD?',
      a: 'Kerja Sama Wajib dilakukan antar-daerah yang berbatasan langsung untuk urusan pemerintahan yang berpotensi menimbulkan dampak atau masalah bersama. Kerja Sama Sukarela dilakukan antar-daerah tidak berbatasan langsung berdasarkan potensi efisiensi bersama.',
    },
    {
      id: 'faq-10',
      category: 'regulasi',
      q: 'Apa perbedaan antara KSB, PKS, dan Sinergi Perencanaan dan Pelaksanaan Pembangunan?',
      a: 'KSB (Kesepakatan Bersama) adalah dokumen payung MoU pimpinan. PKS (Perjanjian Kerja Sama) adalah aturan teknis operasional oleh Kepala OPD. Sinergi Perencanaan dan Pelaksanaan Pembangunan adalah kemitraan bersama BUMN/BUMD/Swasta untuk mendukung program prioritas pembangunan daerah tanpa beban APBD.',
    },
    {
      id: 'faq-11',
      category: 'regulasi',
      q: 'Bagaimana pelaksanaan Sinergi Perencanaan dan Pelaksanaan Pembangunan?',
      a: 'Sinergi Perencanaan dan Pelaksanaan Pembangunan dilaksanakan melalui penyelarasan program prioritas daerah (RPJMD/RKPD) dengan program investasi atau Tanggung Jawab Sosial dan Lingkungan (TJSL/CSR) badan usaha demi percepatan pembangunan daerah Kota Bontang.',
    },
    {
      id: 'faq-12',
      category: 'regulasi',
      q: 'Apa fungsi utama Tim Koordinasi Kerja Sama Daerah (TKKSD)?',
      a: 'TKKSD dibentuk oleh Wali Kota untuk menelaah pemetaan objek kerja sama, menilai kelayakan teknis/finansial, memverifikasi keselarasan RPJMD/RKPD, menyusun rekomendasi Berita Acara, serta memonitor pelaksanaan PKS dan Sinergi Perencanaan dan Pelaksanaan Pembangunan.',
    },
    {
      id: 'faq-13',
      category: 'regulasi',
      q: 'Kapan rencana Kerja Sama Daerah membutuhkan Persetujuan DPRD?',
      a: 'Persetujuan DPRD diperlukan jika rencana kerja sama daerah membebani masyarakat dan APBD secara jamak (multiyears) atau menggunakan/memindah tangankan barang milik daerah (BMD) sesuai ketentuan perundang-undangan.',
    },
    {
      id: 'faq-14',
      category: 'regulasi',
      q: 'Apa saja Objek dan Tahapan Kerja Sama Daerah dalam Permendagri 22/2020?',
      a: 'Objek mencakup seluruh urusan pemerintahan yang menjadi kewenangan daerah. Tahapan meliputi: 1) Persiapan (Pemetaan & Penawaran), 2) Penelaahan TKKSD, 3) Penyusunan Draft KSB/PKS/Sinergi, 4) Penandatanganan, 5) Pelaksanaan, dan 6) Evaluasi berkala.',
    },
  ];

  // Document Templates (dilengkapi type dan fileUrl)
  const templates = [
    {
      title: 'Permendagri Nomor 22 Tahun 2020',
      type: 'PDF',
      size: '1.2 MB',
      fileUrl: '/templates/simkerda/bn371-2020.pdf',
    },
    {
      title: 'Contoh Surat Penawaran KSDD',
      type: 'DOCX',
      size: '185 KB',
      fileUrl: '/templates/simkerda/Contoh_Surat_Penawaran_KSDD.docx',
    },
    {
      title: 'Contoh Surat Penawaran KSDPK',
      type: 'DOCX',
      size: '185 KB',
      fileUrl: '/templates/simkerda/Contoh_Surat_Penawaran_KSDPK.docx',
    },
    {
      title: 'Format Kerangka Acuan Kerja (KAK) KSDD',
      type: 'DOCX',
      size: '185 KB',
      fileUrl: '/templates/simkerda/KAK_KSDD.docx',
    },
    {
      title: 'Format Studi Kelayakan (Dalam hal prakarsa KSDPK berasal dari Pihak Ketiga)',
      type: 'DOCX',
      size: '320 KB',
      fileUrl: '/templates/simkerda/KSDPK_Studi_Kelayakan.docx',
    },
    {
      title: 'Format KAK KSDPK (Dalam hal prakarsa KSDPK berasal dari Perangkat Daerah)',
      type: 'DOCX',
      size: '290 KB',
      fileUrl: '/templates/simkerda/KAK_KSDPK_PD.docx',
    },
  ];

  // Filtered FAQ List
  const filteredFaqs = faqs.filter((item) => {
    const matchesCategory = activeCategory === 'all' || item.category === activeCategory;
    const matchesSearch =
      item.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.a.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="glass-card bg-[#0A2540]/90 p-6 sm:p-8 rounded-3xl border border-[#D4AF37]/30 shadow-2xl space-y-8 backdrop-blur-xl">
      {/* FAQ Header & Search Bar */}
      <div className="border-b border-white/10 pb-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/30 text-[#D4AF37] text-xs font-bold mb-2">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Pedoman & Dasar Hukum Permendagri 22/2020</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white">Accordion FAQ & Pusat Unduhan Template</h2>
          </div>
        </div>

        {/* Quick Search Input Bar */}
        <div className="relative">
          <input
            type="text"
            placeholder="Cari pertanyaan cepat (misal: KSDD, KSDPK, KSB, PKS, Sinergi Perencanaan, TKKSD, DPRD)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] rounded-xl px-4 py-3 pl-11 text-xs text-white placeholder-slate-400 focus:outline-none transition-colors"
          />
          <Search className="w-4 h-4 text-[#D4AF37] absolute left-4 top-3.5" />
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pt-1">
          <button
            onClick={() => setActiveCategory('all')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${activeCategory === 'all'
              ? 'bg-[#D4AF37] text-[#0A2540] shadow-md font-extrabold'
              : 'bg-[#071526] text-slate-300 border border-white/10 hover:text-white'
              }`}
          >
            Semua Pertanyaan ({faqs.length})
          </button>
          <button
            onClick={() => setActiveCategory('umum')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${activeCategory === 'umum'
              ? 'bg-[#D4AF37] text-[#0A2540] shadow-md font-extrabold'
              : 'bg-[#071526] text-slate-300 border border-white/10 hover:text-white'
              }`}
          >
            1. Umum & Aplikasi
          </button>
          <button
            onClick={() => setActiveCategory('syarat')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${activeCategory === 'syarat'
              ? 'bg-[#D4AF37] text-[#0A2540] shadow-md font-extrabold'
              : 'bg-[#071526] text-slate-300 border border-white/10 hover:text-white'
              }`}
          >
            2. Pengajuan & Syarat
          </button>
          <button
            onClick={() => setActiveCategory('regulasi')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${activeCategory === 'regulasi'
              ? 'bg-[#D4AF37] text-[#0A2540] shadow-md font-extrabold'
              : 'bg-[#071526] text-slate-300 border border-white/10 hover:text-white'
              }`}
          >
            3. Jenis & Regulasi (Permendagri 22/2020)
          </button>
        </div>
      </div>

      {/* Accordion List */}
      <div className="space-y-3">
        {filteredFaqs.length > 0 ? (
          filteredFaqs.map((faq) => {
            const isOpen = openFaqId === faq.id;
            return (
              <div
                key={faq.id}
                className={`border rounded-2xl transition-all overflow-hidden ${isOpen ? 'bg-[#071526] border-[#D4AF37]/50 shadow-lg' : 'bg-[#071526]/60 border-white/10 hover:border-white/20'
                  }`}
              >
                <button
                  onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                  className="w-full p-4 text-left font-bold text-xs sm:text-sm text-white flex items-center justify-between gap-4"
                >
                  <span className="flex items-center gap-2">
                    <HelpCircle className={`w-4 h-4 shrink-0 ${isOpen ? 'text-[#D4AF37]' : 'text-slate-400'}`} />
                    <span>{faq.q}</span>
                  </span>
                  <ChevronDown className={`w-4 h-4 text-[#D4AF37] shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
                </button>

                {isOpen && (
                  <div className="px-4 pb-4 pt-1 text-xs text-slate-300 leading-relaxed border-t border-white/5 space-y-2">
                    <p>{faq.a}</p>
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="text-center py-8 text-slate-400 text-xs">
            Tidak ada pertanyaan yang sesuai dengan kata kunci "{searchQuery}".
          </div>
        )}
      </div>

      {/* Download Template Dokumen Section */}
      <div className="pt-6 border-t border-white/10 space-y-4">
        <div className="flex items-center gap-2">
          <Download className="w-5 h-5 text-[#D4AF37]" />
          <h3 className="text-base font-extrabold text-white">Download Template Dokumen Standar Permendagri 22/2020</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {templates.map((doc, idx) => (
            <div
              key={idx}
              className="bg-[#071526] p-4 rounded-2xl border border-white/10 hover:border-[#D4AF37]/50 transition-all flex items-center justify-between gap-3 group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-[#D4AF37]/15 text-[#D4AF37] rounded-xl border border-[#D4AF37]/30 group-hover:scale-105 transition-transform">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white leading-snug">{doc.title}</h4>
                  <span className="text-[10px] text-slate-400">{doc.type} &bull; {doc.size}</span>
                </div>
              </div>

              {/* Tag <a> agar file di folder public/templates/simkerda/ langsung terunduh */}
              <a
                href={doc.fileUrl}
                download
                className="px-3 py-1.5 bg-[#0A2540] hover:bg-[#D4AF37] text-slate-200 hover:text-[#0A2540] border border-white/15 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 shadow-sm"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh</span>
              </a>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};