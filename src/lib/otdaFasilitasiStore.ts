'use client';

import { reportingYear } from '@/lib/dateUtils';
import { supabase } from '@/lib/db';
import * as XLSX from 'xlsx';
import { getSimkerdaSession, isSuperAdminRole } from '@/lib/simkerdaAuth';

// ============================================================
// TYPES & ENUMS FOR OTDA FASILITASI
// ============================================================

export type FasilitasiServiceId = 1 | 2 | 3 | 4 | 5 | 6;

export type FasilitasiStatus = 
  | 'SUBMITTED'     // Baru diajukan pemohon
  | 'VERIFIKASI'    // Sedang diperiksa kelengkapan berkas oleh admin
  | 'DIPROSES'      // Berkas lengkap, sedang diproses ke Kemensetneg / Gubernur / Kemendagri
  | 'REVISI'        // Berkas belum lengkap / ada catatan revisi
  | 'SELESAI'       // Selesai & Dokumen Rekomendasi/SK telah terbit
  | 'DITOLAK';      // Ditolak dengan alasan tertentu

export interface FasilitasiRequiredDoc {
  id: string;
  name: string;
  description?: string;
  required: boolean;
  fileTypes: string[]; // e.g. ['.pdf', '.jpg', '.png']
}

export type DocumentVerificationStatus = 'approved' | 'rejected' | 'pending';

export interface DocumentVerificationItem {
  status: DocumentVerificationStatus;
  notes?: string;
  rejection_reason?: string;
  verified_at?: string;
}

export type DocumentVerificationsMap = Record<string, DocumentVerificationItem>;

export interface FasilitasiUploadedDoc {
  id: string;
  doc_id: string;          // corresponds to FasilitasiRequiredDoc.id
  doc_name: string;
  file_name: string;
  file_url: string;        // Supabase storage URL or base64 data url
  file_size?: number;
  is_verified?: boolean;
  status?: DocumentVerificationStatus;
  rejection_reason?: string;
  notes?: string;
  uploaded_at: string;
}

export interface TieredPublishedDoc {
  number: string;
  date: string;
  file_url: string;
  file_name?: string;
  file_size?: number;
}

export interface PublishedDocuments {
  surat_walikota?: TieredPublishedDoc;
  surat_gubernur?: TieredPublishedDoc;
  surat_kemendagri?: TieredPublishedDoc; // khusus PDLN
  surat_kemensetneg?: TieredPublishedDoc; // khusus PDLN
}

export interface FinalIssuedDocument {
  file_name?: string;
  file_url?: string;
  document_number?: string;
  issuing_date?: string;
  issuing_agency?: 'PEMKOT_BONTANG' | 'GUBERNUR_KALTIM' | 'KEMENDAGRI' | 'KEMENSETNEG' | 'BERTINGKAT';
  notes?: string;
  uploaded_at: string;
  published_documents?: PublishedDocuments;
}

export function isPdlnService(serviceNameOrId?: string | number): boolean {
  if (!serviceNameOrId) return false;
  if (typeof serviceNameOrId === 'number') {
    return serviceNameOrId === 2 || serviceNameOrId === 3;
  }
  const str = String(serviceNameOrId).toLowerCase();
  return str.includes('pdln') || str.includes('perjalanan dinas luar negeri');
}

export function isIzinPentingService(serviceNameOrId?: string | number): boolean {
  if (!serviceNameOrId) return false;
  if (typeof serviceNameOrId === 'number') {
    return serviceNameOrId === 1;
  }
  const str = String(serviceNameOrId).toLowerCase();
  return str.includes('izin keluar negeri');
}

export function isForeignTravelService(serviceNameOrId?: string | number): boolean {
  return isPdlnService(serviceNameOrId) || isIzinPentingService(serviceNameOrId);
}

export function calculateTieredStatusAndStep(
  serviceIdOrName: number | string,
  publishedDocs?: PublishedDocuments,
  forceComplete: boolean = false
): { status: FasilitasiStatus; stepLabel: string; isFullyComplete: boolean } {
  const isPdln = isPdlnService(serviceIdOrName);
  const isIzinPenting = isIzinPentingService(serviceIdOrName);
  const hasWalikota = Boolean(publishedDocs?.surat_walikota?.file_url && publishedDocs.surat_walikota.number);
  const hasGubernur = Boolean(publishedDocs?.surat_gubernur?.file_url && publishedDocs.surat_gubernur.number);
  const hasKemendagri = Boolean(publishedDocs?.surat_kemendagri?.file_url && publishedDocs.surat_kemendagri.number);
  const hasKemensetneg = Boolean(publishedDocs?.surat_kemensetneg?.file_url && publishedDocs.surat_kemensetneg.number);

  const isFullyComplete = isPdln 
    ? (hasWalikota && hasGubernur && hasKemendagri && hasKemensetneg)
    : isIzinPenting
    ? (hasWalikota && hasGubernur && hasKemendagri)
    : (hasWalikota && hasGubernur);

  if (forceComplete || isFullyComplete) {
    return {
      status: 'SELESAI',
      stepLabel: 'Selesai / Dokumen Terbit Lengkap',
      isFullyComplete: true
    };
  }

  if (isPdln) {
    if (hasKemensetneg) {
      return {
        status: 'SELESAI',
        stepLabel: 'Selesai / Dokumen Terbit Lengkap',
        isFullyComplete: true
      };
    }
    if (hasKemendagri) {
      return {
        status: 'DIPROSES',
        stepLabel: 'Proses Persetujuan Kemensetneg (Surat Kemendagri Terbit)',
        isFullyComplete: false
      };
    }
    if (hasGubernur) {
      return {
        status: 'DIPROSES',
        stepLabel: 'Proses Persetujuan Pusat (Surat Gubernur Terbit)',
        isFullyComplete: false
      };
    }
    if (hasWalikota) {
      return {
        status: 'DIPROSES',
        stepLabel: 'Proses Rekomendasi Provinsi (Surat Wali Kota Terbit)',
        isFullyComplete: false
      };
    }
  } else if (isIzinPenting) {
    if (hasKemendagri) {
      return {
        status: 'SELESAI',
        stepLabel: 'Selesai / Dokumen Terbit Lengkap',
        isFullyComplete: true
      };
    }
    if (hasGubernur) {
      return {
        status: 'DIPROSES',
        stepLabel: 'Proses Persetujuan Kemendagri (Surat Gubernur Terbit)',
        isFullyComplete: false
      };
    }
    if (hasWalikota) {
      return {
        status: 'DIPROSES',
        stepLabel: 'Proses Rekomendasi Provinsi (Surat Wali Kota Terbit)',
        isFullyComplete: false
      };
    }
  } else {
    // Non-PDLN Standard
    if (hasGubernur) {
      return {
        status: 'SELESAI',
        stepLabel: 'Selesai / Dokumen Terbit Lengkap',
        isFullyComplete: true
      };
    }
    if (hasWalikota) {
      return {
        status: 'DIPROSES',
        stepLabel: 'Proses Rekomendasi Provinsi (Surat Wali Kota Terbit)',
        isFullyComplete: false
      };
    }
  }

  return {
    status: 'DIPROSES',
    stepLabel: 'Sedang Diproses Fasilitasi Otonomi Daerah',
    isFullyComplete: false
  };
}

export interface FasilitasiRequest {
  id: string;
  ticket_number: string;     // e.g. "FAS/2026/02/001"
  service_id: FasilitasiServiceId;
  service_name: string;
  
  // Multi-Tenant Isolation
  user_id?: string;
  applicant_user_id?: string;
  created_by_user_id?: string;
  created_by_username?: string;

  // Data Pemohon & OPD
  applicant_name: string;
  applicant_nik?: string;
  applicant_nip?: string;
  applicant_address?: string;
  applicant_phone?: string;
  applicant_email?: string;
  institution?: string;       // e.g. "Sekretariat DPRD Kota Bontang" or "Dinas Kesehatan"
  application_opd?: string;   // Column in Supabase otda_fasilitasi
  applicant_opd?: string;     // Column in Supabase otda_fasilitasi
  opd?: string;
  applicant_role_title?: string; // Jabatan: e.g. "Wali Kota", "Ketua DPRD", "Anggota DPRD", "Kepala Dinas"
  partai_politik?: string;   // Khusus Layanan 4, 5, 6
  applicant_ktp_file?: {
    file_name: string;
    file_url: string;
    file_size?: number;
  };

  // Tujuan & Waktu (Khusus Layanan 1, 2, 3)
  destination_country?: string;
  city_destination?: string;
  start_date?: string;       // Tanggal Keberangkatan
  end_date?: string;         // Tanggal Kepulangan

  // Jenis Kegiatan
  activity_type?: string;    // Dropdown value (Layanan 1: 3 opsi, Layanan 2 & 3: 12 opsi)
  purpose_description?: string;
  funding_source?: 'APBD' | 'MANDIRI' | 'SPONSOR' | 'BEASISWA';

  // Dokumen Berkas Persyaratan
  documents: FasilitasiUploadedDoc[];

  // Status & Tracking
  status: FasilitasiStatus;
  current_step_label: string;
  verification_notes?: string;
  revision_checklist?: string[] | DocumentVerificationsMap;
  document_verifications?: DocumentVerificationsMap;

  // Dokumen Hasil Terbit (dari Super Admin)
  final_document?: FinalIssuedDocument;
  published_documents?: PublishedDocuments;

  created_at: string;
  updated_at: string;
}

// ============================================================
// DROPDOWN OPTIONS KHUSUS LAYANAN 1, 2, 3
// ============================================================

export const JENIS_KEGIATAN_IZIN_PENTING = [
  'Menjalankan Ibadah Agama',
  'Menjalani Pengobatan',
  'Keperluan Keluarga'
];

export const KEGIATAN_PDLN_OPTIONS = [
  'Penjajakan Kerjasama Pemda dengan Pihak Luar Negeri',
  'Tindak Lanjut Kerjasama Pemda dengan Pihak Luar Negeri',
  'Promosi dan Pameran Potensi dan Budaya Daerah',
  'Kunjungan Persahabatan / Kebudayaan',
  'Pendidikan dan Pelatihan',
  'Studi Banding',
  'Seminar',
  'Lokakarya',
  'Konferensi',
  'Pertemuan Internasional',
  'Penandatanganan Naskah Kerjasama / Perjanjian Internasional',
  'Menjadi Narasumber / Pembicara'
];

// ============================================================
// 6 DAFTAR LAYANAN FASILITASI & PERSYARATAN RESMI SESUAI ATURAN
// ============================================================

export interface FasilitasiServiceMeta {
  id: FasilitasiServiceId;
  title: string;
  shortTitle: string;
  category: 'KDH_DPRD' | 'ASN' | 'DPRD_KELEMBAGAAN';
  targetAudience: string;
  description: string;
  iconName: string;
  colorScheme: {
    primary: string;
    border: string;
    bgGlow: string;
  };
  requiredDocs: FasilitasiRequiredDoc[];
}

export const FASILITASI_SERVICES: Record<FasilitasiServiceId, FasilitasiServiceMeta> = {
  1: {
    id: 1,
    title: 'Izin Keluar Negeri dengan Alasan Penting (KDH/WKDH & DPRD)',
    shortTitle: 'Izin Keluar Negeri Alasan Penting',
    category: 'KDH_DPRD',
    targetAudience: 'Kepala Daerah, Wakil Kepala Daerah & Pimpinan/Anggota DPRD',
    description: 'Permohonan izin keluar negeri untuk alasan penting seperti ibadah agama, pengobatan medis, atau keperluan keluarga.',
    iconName: 'PlaneTakeoff',
    colorScheme: {
      primary: '#3B82F6',
      border: 'border-blue-500/40',
      bgGlow: 'from-blue-500/20 via-[#0A2540] to-blue-900/10'
    },
    requiredDocs: [
      {
        id: 'doc_1_1',
        name: 'Surat Pernyataan Biaya Pribadi (Bermaterai)',
        description: 'Surat pernyataan bermaterai yang menyatakan bahwa seluruh biaya perjalanan menggunakan dana pribadi (Non-APBD).',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_1_2',
        name: 'Surat Pernyataan Tidak Sedang Menjalani Proses Hukum (Bermaterai)',
        description: 'Surat pernyataan bermaterai bahwa yang bersangkutan tidak sedang menjalani proses peradilan pidana/hukum.',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_1_3',
        name: 'Surat Keterangan / Bukti Izin (Kewajiban Agama / Berobat / Keperluan Keluarga)',
        description: 'Surat rujukan medis rumah sakit, bukti pendaftaran ibadah, atau dokumen pendukung keperluan keluarga.',
        required: true,
        fileTypes: ['.pdf', '.jpg', '.png']
      }
    ]
  },
  2: {
    id: 2,
    title: 'Rekomendasi Perjalanan Dinas Luar Negeri (PDLN) KDH/WKDH & DPRD',
    shortTitle: 'Rekomendasi PDLN KDH/WKDH & DPRD',
    category: 'KDH_DPRD',
    targetAudience: 'Kepala Daerah, Wakil Kepala Daerah & Pimpinan/Anggota DPRD',
    description: 'Rekomendasi izin perjalanan dinas luar negeri dalam rangka tugas kedinasan, kerjasama internasional, pelatihan, atau konferensi.',
    iconName: 'Globe2',
    colorScheme: {
      primary: '#D4AF37',
      border: 'border-[#D4AF37]/50',
      bgGlow: 'from-[#D4AF37]/20 via-[#0A2540] to-amber-900/10'
    },
    requiredDocs: [
      {
        id: 'doc_2_1',
        name: 'Surat Undangan / Surat Balasan / Konfirmasi KBRI',
        description: 'Official Invitation Letter atau surat konfirmasi dari Kedutaan Besar Republik Indonesia di negara tujuan.',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_2_2',
        name: 'Kerangka Acuan Kerja (TOR / KAK)',
        description: 'Term of Reference mencakup latar belakang, tujuan, hasil yang diharapkan, dan agenda kerja PDLN.',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_2_3',
        name: 'Salinan DPA / DIPA / Surat Keterangan Pendanaan',
        description: 'Dokumen anggaran DPA-APBD atau surat keterangan sumber pendanaan resmi sponsor/beasiswa.',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_2_4',
        name: 'Jadwal Pelaksanaan Kegiatan',
        description: 'Rundown / Itinerary agenda kegiatan selama berada di luar negeri.',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_2_5',
        name: 'Rincian Biaya Perjalanan Dinas (RAB)',
        description: 'Rincian estimasi biaya tiket, akomodasi, uang harian, dan asuransi perjalanan dinas.',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_2_6',
        name: 'Scan Data Personil Peserta PDLN',
        description: 'Daftar nama dan biodata/paspor seluruh delegasi yang mengikuti perjalanan dinas.',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_2_7',
        name: 'Surat Keterangan Urgensi Keikutsertaan Peserta PDLN',
        description: 'Surat penjelasan mengenai manfaat dan urgensi pelaksanaan kegiatan bagi Pemerintah Kota Bontang.',
        required: true,
        fileTypes: ['.pdf']
      }
    ]
  },
  3: {
    id: 3,
    title: 'Rekomendasi Perjalanan Dinas Luar Negeri (PDLN) bagi ASN Pemda',
    shortTitle: 'Rekomendasi PDLN bagi ASN Pemda',
    category: 'ASN',
    targetAudience: 'Aparatur Sipil Negara (PNS / PPPK) di Lingkungan OPD/SKPD Pemkot Bontang',
    description: 'Rekomendasi izin perjalanan dinas luar negeri bagi ASN di lingkungan OPD/SKPD untuk tugas belajar, seminar, pelatihan, atau penugasan resmi.',
    iconName: 'Briefcase',
    colorScheme: {
      primary: '#10B981',
      border: 'border-emerald-500/40',
      bgGlow: 'from-emerald-500/20 via-[#0A2540] to-teal-900/10'
    },
    requiredDocs: [
      {
        id: 'doc_3_1',
        name: 'Surat Undangan / Surat Balasan / Konfirmasi KBRI',
        description: 'Surat undangan resmi dari institusi luar negeri atau surat konfirmasi KBRI.',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_3_2',
        name: 'Kerangka Acuan Kerja (TOR / KAK)',
        description: 'Kerangka acuan kerja pelaksanaan kegiatan penugasan luar negeri.',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_3_3',
        name: 'Salinan DPA / DIPA / Surat Keterangan Pendanaan',
        description: 'Dokumen pembiayaan DPA OPD atau surat jaminan pembiayaan beasiswa/penyelenggara.',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_3_4',
        name: 'Jadwal Pelaksanaan Kegiatan',
        description: 'Jadwal dan rundown pelaksanaan kegiatan luar negeri.',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_3_5',
        name: 'Rincian Biaya Perjalanan Dinas (RAB)',
        description: 'Rincian kebutuhan anggaran biaya perjalanan dinas.',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_3_6',
        name: 'Scan Data Personil Peserta PDLN',
        description: 'Biodata ASN, SK Pangkat terakhir, dan salinan paspor dinas/reguler.',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_3_7',
        name: 'Surat Keterangan Urgensi Keikutsertaan Peserta PDLN',
        description: 'Surat persetujuan dan urgensi keikutsertaan dari Kepala OPD / PPK.',
        required: true,
        fileTypes: ['.pdf']
      }
    ]
  },
  4: {
    id: 4,
    title: 'Penggantian Antar Waktu (PAW) Anggota DPRD',
    shortTitle: 'PAW Anggota DPRD',
    category: 'DPRD_KELEMBAGAAN',
    targetAudience: 'Sekretariat DPRD Kota Bontang & Fraksi / Partai Politik',
    description: 'Fasilitasi kelengkapan berkas usulan peresmian pengangkatan dan pemberhentian Anggota DPRD Penggantian Antar Waktu kepada Gubernur Kalimantan Timur.',
    iconName: 'Users2',
    colorScheme: {
      primary: '#8B5CF6',
      border: 'border-purple-500/40',
      bgGlow: 'from-purple-500/20 via-[#0A2540] to-purple-900/10'
    },
    requiredDocs: [
      {
        id: 'doc_4_1',
        name: 'Fotokopi SK Gubernur tentang Peresmian Pengangkatan Anggota DPRD yang Diberhentikan',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_4_2',
        name: 'Fotokopi Berita Acara Pengucapan Sumpah/Janji Anggota DPRD yang Diberhentikan',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_4_3',
        name: 'Fotokopi SK Gubernur tentang Peresmian Pemberhentian Antarwaktu (jika sudah terbit sebelumnya)',
        required: false,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_4_4',
        name: 'Surat Usulan Pemberhentian Anggota DPRD Kab/Kota dari Pimpinan Parpol',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_4_5',
        name: 'Surat Pimpinan DPRD kepada Ketua KPU Kab/Kota hal Penyampaian Nama Anggota yang Diberhentikan & Permintaan Nama Calon Pengganti',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_4_6',
        name: 'Surat Ketua KPU Kab/Kota kepada Pimpinan DPRD hal Penyampaian Nama Calon Pengganti',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_4_7',
        name: 'Berita Acara KPU Kab/Kota tentang Pemeriksaan Pemenuhan Persyaratan Calon Pengganti',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_4_8',
        name: 'Fotokopi Daftar Calon Tetap (DCT) Anggota DPRD',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_4_9',
        name: 'Fotokopi Daftar Peringkat Perolehan Suara Partai Politik',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_4_10',
        name: 'Fotokopi KTP Calon Pengganti Antarwaktu',
        required: true,
        fileTypes: ['.pdf', '.jpg', '.png']
      },
      {
        id: 'doc_4_11',
        name: 'Fotokopi Ijazah Terakhir dan STTB/Transkrip Nilai Calon Pengganti',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_4_12',
        name: 'SKCK Terbaru Calon Pengganti',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_4_13',
        name: 'Surat Keterangan Sehat Jasmani dan Rohani Calon Pengganti',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_4_14',
        name: 'Surat Pernyataan Kesediaan Bekerja Penuh Waktu (Bermaterai)',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_4_15',
        name: 'Surat Pernyataan Tidak Berpraktik Profesi/Pekerjaan Lain yang Menimbulkan Konflik Kepentingan (Bermaterai)',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_4_16',
        name: 'Surat Pengunduran Diri yang Tidak Dapat Ditarik Kembali (jika berstatus PNS/TNI/Polri/BUMN/BUMD)',
        required: false,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_4_17',
        name: 'Fotokopi Kartu Tanda Anggota (KTA) Parpol yang Masih Berlaku',
        required: true,
        fileTypes: ['.pdf', '.jpg', '.png']
      },
      {
        id: 'doc_4_18',
        name: 'Surat Keterangan Tidak Ada Sengketa Parpol dari Mahkamah Partai / Pengadilan Negeri',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_4_19',
        name: 'Surat Pimpinan DPRD kepada Gubernur melalui Bupati/Walikota',
        required: true,
        fileTypes: ['.pdf']
      }
    ]
  },
  5: {
    id: 5,
    title: 'Pengesahan Pemberhentian Pimpinan DPRD',
    shortTitle: 'Pemberhentian Pimpinan DPRD',
    category: 'DPRD_KELEMBAGAAN',
    targetAudience: 'Sekretariat DPRD Kota Bontang',
    description: 'Fasilitasi permohonan penetapan Keputusan Gubernur Kalimantan Timur tentang peresmian pemberhentian Pimpinan DPRD Kota Bontang.',
    iconName: 'UserMinus',
    colorScheme: {
      primary: '#EC4899',
      border: 'border-pink-500/40',
      bgGlow: 'from-pink-500/20 via-[#0A2540] to-pink-900/10'
    },
    requiredDocs: [
      {
        id: 'doc_5_1',
        name: 'Fotokopi SK Gubernur tentang Peresmian Pengangkatan Anggota DPRD yang Bersangkutan',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_5_2',
        name: 'Fotokopi Berita Acara Sumpah/Janji Anggota DPRD yang Bersangkutan',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_5_3',
        name: 'Akta Kematian dari Pejabat Berwenang (jika alasan berhenti meninggal dunia)',
        required: false,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_5_4',
        name: 'Surat Usulan dari Pimpinan Partai Politik kepada Pimpinan DPRD',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_5_5',
        name: 'Surat Pimpinan DPRD Kab/Kota kepada Gubernur melalui Bupati/Walikota',
        required: true,
        fileTypes: ['.pdf']
      }
    ]
  },
  6: {
    id: 6,
    title: 'Pengesahan Pengangkatan Pimpinan DPRD',
    shortTitle: 'Pengangkatan Pimpinan DPRD',
    category: 'DPRD_KELEMBAGAAN',
    targetAudience: 'Sekretariat DPRD Kota Bontang',
    description: 'Fasilitasi penerbitan Keputusan Gubernur Kalimantan Timur tentang peresmian pengangkatan Ketua atau Wakil Ketua DPRD Kota Bontang definitif.',
    iconName: 'Award',
    colorScheme: {
      primary: '#F59E0B',
      border: 'border-amber-500/40',
      bgGlow: 'from-amber-500/20 via-[#0A2540] to-amber-900/10'
    },
    requiredDocs: [
      {
        id: 'doc_6_1',
        name: 'Fotokopi SK Gubernur tentang Peresmian Pemberhentian Pimpinan DPRD Sebelumnya',
        required: false,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_6_2',
        name: 'Surat Usulan Pimpinan Partai Politik (Tingkat Pusat)',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_6_3',
        name: 'Surat Keterangan Tidak Adanya Gugatan Penggantian Pimpinan DPRD (dari Mahkamah Partai / PN)',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_6_4',
        name: 'Salinan Putusan Pengadilan Berkekuatan Hukum Tetap (inkracht, jika terdapat gugatan)',
        required: false,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_6_5',
        name: 'Risalah dan Berita Acara Rapat Paripurna DPRD dalam Rangka Pengangkatan Pimpinan',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_6_6',
        name: 'Keputusan DPRD tentang Pengangkatan Pimpinan DPRD',
        required: true,
        fileTypes: ['.pdf']
      },
      {
        id: 'doc_6_7',
        name: 'Surat Pimpinan DPRD kepada Gubernur melalui Bupati/Walikota',
        required: true,
        fileTypes: ['.pdf']
      }
    ]
  }
};

// ============================================================
// HELPER STATUS & STEP LABELS
// ============================================================

export function getStatusBadge(status: FasilitasiStatus): {
  label: string;
  badgeClass: string;
  icon: string;
} {
  switch (status) {
    case 'SUBMITTED':
      return {
        label: 'Menunggu Verifikasi',
        badgeClass: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
        icon: 'Clock'
      };
    case 'VERIFIKASI':
      return {
        label: 'Sedang Diverifikasi',
        badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
        icon: 'SearchCheck'
      };
    case 'DIPROSES':
      return {
        label: 'Diproses Fasilitasi',
        badgeClass: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
        icon: 'Cog'
      };
    case 'REVISI':
      return {
        label: 'Perlu Revisi Berkas',
        badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
        icon: 'AlertCircle'
      };
    case 'SELESAI':
      return {
        label: 'Selesai / Terbit',
        badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
        icon: 'CheckCircle2'
      };
    case 'DITOLAK':
      return {
        label: 'Ditolak',
        badgeClass: 'bg-slate-700/60 text-slate-300 border-slate-500/40',
        icon: 'XCircle'
      };
    default:
      return {
        label: status,
        badgeClass: 'bg-slate-800 text-slate-300 border-white/10',
        icon: 'HelpCircle'
      };
  }
}

export function generateTicketNumber(serviceId: FasilitasiServiceId, count: number): string {
  const year = reportingYear();
  const month = String(new Date().getMonth() + 1).padStart(2, '0');
  const seq = String(count + 1).padStart(3, '0');
  return `FAS/${year}/${month}/S${serviceId}-${seq}`;
}

// ============================================================
// SUPABASE PERSISTENCE LAYER (100% DIRECT DATABASE STORAGE)
// ============================================================

const isValidUUID = (str?: string): boolean =>
  typeof str === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);

export async function fetchAllFasilitasiRequests(
  userFilter?: { userId?: string; username?: string; isSuperAdmin?: boolean }
): Promise<FasilitasiRequest[]> {
  try {
    const { data, error } = await supabase
      .from('otda_fasilitasi')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[OTDA Fasilitasi Fetch Error]:', error.message);
      return [];
    }

    if (data && Array.isArray(data)) {
      let list: FasilitasiRequest[] = data.map(row => sanitizeRequestDocUrls({
        id: row.id,
        ticket_number: row.ticket_number || row.id,
        service_id: Number(row.service_id || 1) as FasilitasiServiceId,
        service_name: row.service_name || FASILITASI_SERVICES[Number(row.service_id || 1) as FasilitasiServiceId]?.title || 'Layanan Fasilitasi OTDA',
        applicant_user_id: row.applicant_user_id || row.created_by_user_id || row.created_by_username || '',
        created_by_user_id: row.created_by_user_id || row.applicant_user_id || row.created_by_username || '',
        created_by_username: row.created_by_username || row.applicant_name || '',
        applicant_name: row.applicant_name || '',
        applicant_nik: row.applicant_nik || '',
        applicant_nip: row.applicant_nip || '',
        applicant_address: row.applicant_address || row.details?.applicant_address || '',
        applicant_phone: row.applicant_phone || '',
        applicant_email: row.applicant_email || '',
        institution: row.institution || row.application_opd || row.opd || '',
        application_opd: row.application_opd || row.institution || row.opd || 'Bagian Pemerintahan',
        opd: row.opd || row.application_opd || row.institution || '',
        applicant_role_title: row.applicant_role_title || '',
        partai_politik: row.partai_politik || row.details?.partai_politik || '',
        applicant_ktp_file: row.applicant_ktp_file || row.details?.applicant_ktp_file || null,
        destination_country: row.destination_country || '',
        city_destination: row.city_destination || row.details?.city_destination || '',
        start_date: row.start_date || '',
        end_date: row.end_date || '',
        activity_type: row.activity_type || row.details?.activity_type || '',
        purpose_description: row.purpose_description || row.details?.purpose_description || '',
        funding_source: row.funding_source || 'APBD',
        documents: (() => {
          const docVerifications: DocumentVerificationsMap = 
            row.document_verifications || 
            (row.revision_checklist && typeof row.revision_checklist === 'object' && !Array.isArray(row.revision_checklist) ? row.revision_checklist : null) || 
            row.details?.document_verifications || 
            row.details?.verification_checklist || 
            {};
          const rawDocs = row.documents || row.details?.documents || [];
          return Array.isArray(rawDocs) ? rawDocs.map((d: any) => {
            const v = docVerifications[d.doc_id] || docVerifications[d.id];
            const itemStatus: DocumentVerificationStatus = d.status || v?.status || (d.is_verified ? 'approved' : 'pending');
            const itemNotes = d.rejection_reason || d.notes || v?.rejection_reason || v?.notes || '';
            return {
              ...d,
              status: itemStatus,
              rejection_reason: itemNotes,
              notes: itemNotes,
              is_verified: itemStatus === 'approved'
            };
          }) : [];
        })(),
        status: (row.status || 'SUBMITTED') as FasilitasiStatus,
        current_step_label: row.current_step_label || 'Menunggu Verifikasi Berkas',
        verification_notes: row.verification_notes || row.details?.verification_notes || '',
        revision_checklist: row.revision_checklist || row.details?.revision_checklist || {},
        document_verifications: row.document_verifications || 
          (row.revision_checklist && typeof row.revision_checklist === 'object' && !Array.isArray(row.revision_checklist) ? row.revision_checklist : null) || 
          row.details?.document_verifications || 
          row.details?.verification_checklist || 
          {},
        final_document: row.final_document || row.details?.final_document || null,
        published_documents: row.published_documents || row.details?.published_documents || row.final_document?.published_documents || undefined,
        created_at: row.created_at || new Date().toISOString(),
        updated_at: row.updated_at || new Date().toISOString(),
      }));

      // If userFilter specified and not super admin, isolate data
      if (userFilter && !userFilter.isSuperAdmin && (userFilter.userId || userFilter.username)) {
        const uid = (userFilter.userId || '').toLowerCase();
        const uname = (userFilter.username || '').toLowerCase();
        list = list.filter(r => {
          const rUser = (r.applicant_user_id || r.created_by_user_id || '').toLowerCase();
          const rUname = (r.created_by_username || '').toLowerCase();
          return (uid && rUser.includes(uid)) || (uname && (rUser.includes(uname) || rUname.includes(uname)));
        });
      }

      return list;
    }
  } catch (err) {
    console.error('Supabase fetch otda_fasilitasi exception:', err);
  }

  return [];
}

export async function fetchFasilitasiByTicket(ticketQuery: string): Promise<FasilitasiRequest | null> {
  try {
    const q = ticketQuery.trim();
    if (!q) return null;

    let query = supabase.from('otda_fasilitasi').select('*');
    if (isValidUUID(q)) {
      query = query.or(`id.eq.${q},ticket_number.ilike.%${q}%`);
    } else {
      query = query.ilike('ticket_number', `%${q}%`);
    }

    const { data, error } = await query.limit(1);
    if (error || !data || data.length === 0) {
      return null;
    }

    const row = data[0];
    return sanitizeRequestDocUrls({
      id: row.id,
      ticket_number: row.ticket_number || row.id,
      service_id: Number(row.service_id || 1) as FasilitasiServiceId,
      service_name: row.service_name || FASILITASI_SERVICES[Number(row.service_id || 1) as FasilitasiServiceId]?.title || 'Layanan Fasilitasi OTDA',
      applicant_user_id: row.applicant_user_id || row.created_by_user_id || row.created_by_username || '',
      created_by_user_id: row.created_by_user_id || row.applicant_user_id || row.created_by_username || '',
      created_by_username: row.created_by_username || row.applicant_name || '',
      applicant_name: row.applicant_name || '',
      applicant_nik: row.applicant_nik || '',
      applicant_nip: row.applicant_nip || '',
      applicant_address: row.applicant_address || row.details?.applicant_address || '',
      applicant_phone: row.applicant_phone || '',
      applicant_email: row.applicant_email || '',
      institution: row.institution || row.application_opd || row.applicant_opd || row.opd || '',
      application_opd: row.application_opd || row.applicant_opd || row.institution || 'Bagian Pemerintahan',
      applicant_opd: row.applicant_opd || row.application_opd || row.institution || 'Bagian Pemerintahan',
      opd: row.opd || row.application_opd || row.institution || '',
      applicant_role_title: row.applicant_role_title || '',
      partai_politik: row.partai_politik || row.details?.partai_politik || '',
      applicant_ktp_file: row.applicant_ktp_file || row.details?.applicant_ktp_file || null,
      destination_country: row.destination_country || '',
      city_destination: row.city_destination || row.details?.city_destination || '',
      start_date: row.start_date || '',
      end_date: row.end_date || '',
      activity_type: row.activity_type || row.details?.activity_type || '',
      purpose_description: row.purpose_description || row.details?.purpose_description || '',
      funding_source: row.funding_source || 'APBD',
      documents: (() => {
        const docVerifications: DocumentVerificationsMap = 
          row.document_verifications || 
          (row.revision_checklist && typeof row.revision_checklist === 'object' && !Array.isArray(row.revision_checklist) ? row.revision_checklist : null) || 
          row.details?.document_verifications || 
          row.details?.verification_checklist || 
          {};
        const rawDocs = row.documents || row.details?.documents || [];
        return Array.isArray(rawDocs) ? rawDocs.map((d: any) => {
          const v = docVerifications[d.doc_id] || docVerifications[d.id];
          const itemStatus: DocumentVerificationStatus = d.status || v?.status || (d.is_verified ? 'approved' : 'pending');
          const itemNotes = d.rejection_reason || d.notes || v?.rejection_reason || v?.notes || '';
          return {
            ...d,
            status: itemStatus,
            rejection_reason: itemNotes,
            notes: itemNotes,
            is_verified: itemStatus === 'approved'
          };
        }) : [];
      })(),
      status: (row.status || 'SUBMITTED') as FasilitasiStatus,
      current_step_label: row.current_step_label || 'Menunggu Verifikasi Berkas',
      verification_notes: row.verification_notes || row.details?.verification_notes || '',
      revision_checklist: row.revision_checklist || row.details?.revision_checklist || {},
      document_verifications: row.document_verifications || 
        (row.revision_checklist && typeof row.revision_checklist === 'object' && !Array.isArray(row.revision_checklist) ? row.revision_checklist : null) || 
        row.details?.document_verifications || 
        row.details?.verification_checklist || 
        {},
      final_document: row.final_document || row.details?.final_document || null,
      published_documents: row.published_documents || row.details?.published_documents || row.final_document?.published_documents || undefined,
      created_at: row.created_at || new Date().toISOString(),
      updated_at: row.updated_at || new Date().toISOString(),
    });
  } catch (err) {
    console.error('Fetch by ticket exception:', err);
    return null;
  }
}

export async function saveFasilitasiRequest(
  request: FasilitasiRequest
): Promise<{ success: boolean; data?: FasilitasiRequest; error?: string }> {
  try {
    const cleanRequest = sanitizeRequestDocUrls(request);
    const opdValue = cleanRequest.opd || cleanRequest.application_opd || cleanRequest.applicant_opd || cleanRequest.institution || 'Bagian Pemerintahan';

    const docVerifications: DocumentVerificationsMap = {
      ...(cleanRequest.document_verifications || {})
    };

    // Ensure all documents have their verification status reflected in docVerifications map
    (cleanRequest.documents || []).forEach(doc => {
      const key = doc.doc_id || doc.id;
      if (key && !docVerifications[key]) {
        docVerifications[key] = {
          status: doc.status || (doc.is_verified ? 'approved' : 'pending'),
          notes: doc.notes || doc.rejection_reason || '',
          rejection_reason: doc.rejection_reason || doc.notes || ''
        };
      }
    });

    const normalizedDocuments = (cleanRequest.documents || []).map(doc => {
      const v = docVerifications[doc.doc_id] || docVerifications[doc.id];
      const itemStatus: DocumentVerificationStatus = doc.status || v?.status || (doc.is_verified ? 'approved' : 'pending');
      const itemNotes = doc.rejection_reason || doc.notes || v?.rejection_reason || v?.notes || '';
      return {
        ...doc,
        status: itemStatus,
        rejection_reason: itemNotes,
        notes: itemNotes,
        is_verified: itemStatus === 'approved'
      };
    });

    const payload: any = {
      ticket_number: cleanRequest.ticket_number || (isValidUUID(cleanRequest.id) ? undefined : cleanRequest.id),
      service_id: cleanRequest.service_id || 1,
      service_type: 'fasilitasi',
      service_name: cleanRequest.service_name || FASILITASI_SERVICES[cleanRequest.service_id]?.title || 'Layanan Fasilitasi OTDA',
      user_id: cleanRequest.user_id || cleanRequest.applicant_user_id || cleanRequest.created_by_user_id || '',
      applicant_user_id: cleanRequest.applicant_user_id || cleanRequest.user_id || cleanRequest.created_by_user_id || cleanRequest.created_by_username || '',
      created_by_user_id: cleanRequest.created_by_user_id || cleanRequest.user_id || cleanRequest.applicant_user_id || cleanRequest.created_by_username || '',
      created_by_username: cleanRequest.created_by_username || cleanRequest.applicant_name || '',
      applicant_name: cleanRequest.applicant_name,
      applicant_nik: cleanRequest.applicant_nik || '',
      applicant_nip: cleanRequest.applicant_nip || '',
      applicant_address: cleanRequest.applicant_address || '',
      applicant_phone: cleanRequest.applicant_phone || '',
      applicant_email: cleanRequest.applicant_email || '',
      institution: opdValue,
      application_opd: opdValue,
      applicant_opd: opdValue,
      applicant_role_title: cleanRequest.applicant_role_title || '',
      partai_politik: cleanRequest.partai_politik || '',
      applicant_ktp_file: cleanRequest.applicant_ktp_file || null,
      destination_country: cleanRequest.destination_country || '',
      city_destination: cleanRequest.city_destination || '',
      start_date: cleanRequest.start_date || '',
      end_date: cleanRequest.end_date || '',
      activity_type: cleanRequest.activity_type || '',
      purpose_description: cleanRequest.purpose_description || '',
      funding_source: cleanRequest.funding_source || 'APBD',
      documents: normalizedDocuments,
      status: cleanRequest.status || 'SUBMITTED',
      current_step_label: cleanRequest.current_step_label || '',
      verification_notes: cleanRequest.verification_notes || '',
      revision_checklist: docVerifications,
      final_document: cleanRequest.final_document || null,
      details: {
        ...cleanRequest,
        documents: normalizedDocuments,
        document_verifications: docVerifications,
        verification_checklist: docVerifications,
        revision_checklist: docVerifications,
        opd: opdValue,
        application_opd: opdValue,
        applicant_opd: opdValue,
        published_documents: cleanRequest.published_documents || cleanRequest.final_document?.published_documents
      },
      updated_at: new Date().toISOString()
    };

    let resultData: any = null;

    if (isValidUUID(cleanRequest.id)) {
      payload.id = cleanRequest.id;
      const { data, error } = await supabase
        .from('otda_fasilitasi')
        .upsert(payload, { onConflict: 'id' })
        .select()
        .single();

      if (error) {
        console.error('[OTDA Fasilitasi Supabase Error]:', error.message, error);
        return { success: false, error: error.message };
      }
      resultData = data;
    } else {
      // New insert: omit non-UUID id so PostgreSQL autogenerates UUID
      payload.created_at = cleanRequest.created_at || new Date().toISOString();
      const { data, error } = await supabase
        .from('otda_fasilitasi')
        .insert(payload)
        .select()
        .single();

      if (error) {
        console.error('[OTDA Fasilitasi Supabase Error]:', error.message, error);
        return { success: false, error: error.message };
      }
      resultData = data;
    }

    const savedRequest: FasilitasiRequest = sanitizeRequestDocUrls({
      ...cleanRequest,
      id: resultData?.id || cleanRequest.id,
      ticket_number: resultData?.ticket_number || cleanRequest.ticket_number,
      documents: normalizedDocuments,
      document_verifications: docVerifications,
      revision_checklist: docVerifications
    });

    // Dispatch global sync event for local active listeners
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('simkerda_otda_fasilitasi_synced', {
        detail: savedRequest
      }));
    }

    return { success: true, data: savedRequest };
  } catch (err: any) {
    console.error('[OTDA Fasilitasi Save Exception]:', err);
    return { success: false, error: err?.message || 'Gagal menyimpan permohonan ke database Supabase' };
  }
}

export async function deleteFasilitasiRequest(
  id: string
): Promise<{ success: boolean; error?: string }> {
  try {
    let deleteQuery;
    if (isValidUUID(id)) {
      deleteQuery = supabase.from('otda_fasilitasi').delete().eq('id', id);
    } else {
      deleteQuery = supabase.from('otda_fasilitasi').delete().eq('ticket_number', id);
    }

    const { error: deleteError } = await deleteQuery;

    if (deleteError) {
      console.error('[OTDA Fasilitasi Delete Error]:', deleteError.message, deleteError);
      return { success: false, error: deleteError.message };
    }

    // Dispatch sync event
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('simkerda_otda_fasilitasi_synced', {
        detail: { deletedId: id }
      }));
    }

    return { success: true };
  } catch (err: any) {
    console.error('[OTDA Fasilitasi Delete Exception]:', err);
    return { success: false, error: err?.message || 'Gagal menghapus permohonan dari Supabase' };
  }
}

export async function updateFasilitasiDocuments(
  request: FasilitasiRequest,
  newPublishedDocs: Partial<PublishedDocuments>,
  forceComplete: boolean = false,
  notes?: string
): Promise<{ success: boolean; data?: FasilitasiRequest; error?: string }> {
  try {
    const existingPub = request.published_documents || request.final_document?.published_documents || {};

    const mergedPublishedDocs: PublishedDocuments = {
      ...existingPub,
      ...(newPublishedDocs.surat_walikota?.file_url ? { surat_walikota: newPublishedDocs.surat_walikota } : existingPub.surat_walikota ? { surat_walikota: existingPub.surat_walikota } : {}),
      ...(newPublishedDocs.surat_gubernur?.file_url ? { surat_gubernur: newPublishedDocs.surat_gubernur } : existingPub.surat_gubernur ? { surat_gubernur: existingPub.surat_gubernur } : {}),
      ...(newPublishedDocs.surat_kemendagri?.file_url ? { surat_kemendagri: newPublishedDocs.surat_kemendagri } : existingPub.surat_kemendagri ? { surat_kemendagri: existingPub.surat_kemendagri } : {}),
      ...(newPublishedDocs.surat_kemensetneg?.file_url ? { surat_kemensetneg: newPublishedDocs.surat_kemensetneg } : existingPub.surat_kemensetneg ? { surat_kemensetneg: existingPub.surat_kemensetneg } : {}),
    };

    const { status, stepLabel } = calculateTieredStatusAndStep(
      request.service_id || request.service_name,
      mergedPublishedDocs,
      forceComplete
    );

    const isPdln = isPdlnService(request.service_id || request.service_name);
    const isIzinPenting = isIzinPentingService(request.service_id || request.service_name);
    const highestDoc = (isPdln && mergedPublishedDocs.surat_kemensetneg?.file_url)
      ? mergedPublishedDocs.surat_kemensetneg
      : ((isPdln || isIzinPenting) && mergedPublishedDocs.surat_kemendagri?.file_url)
      ? mergedPublishedDocs.surat_kemendagri
      : mergedPublishedDocs.surat_gubernur?.file_url
      ? mergedPublishedDocs.surat_gubernur
      : mergedPublishedDocs.surat_walikota;

    const finalDoc: FinalIssuedDocument | undefined = highestDoc?.file_url ? {
      file_name: highestDoc.file_name || 'Dokumen_Terbit.pdf',
      file_url: highestDoc.file_url,
      document_number: highestDoc.number,
      issuing_date: highestDoc.date,
      issuing_agency: isPdln 
        ? 'KEMENSETNEG' 
        : (isIzinPenting && mergedPublishedDocs.surat_kemendagri?.file_url) 
        ? 'KEMENDAGRI' 
        : 'GUBERNUR_KALTIM',
      notes: notes || request.final_document?.notes || 'Dokumen Resmi Fasilitasi telah diperbarui.',
      uploaded_at: new Date().toISOString(),
      published_documents: mergedPublishedDocs
    } : request.final_document;

    const updatedRequest: FasilitasiRequest = {
      ...request,
      status,
      current_step_label: stepLabel,
      published_documents: mergedPublishedDocs,
      final_document: finalDoc,
      updated_at: new Date().toISOString()
    };

    return await saveFasilitasiRequest(updatedRequest);
  } catch (err: any) {
    console.error('updateFasilitasiDocuments exception:', err);
    return { success: false, error: err?.message || 'Terjadi kesalahan sistem saat memperbarui dokumen' };
  }
}

// ============================================================
// FILE SANITIZATION, DOWNLOAD & STORAGE HELPERS
// ============================================================

/**
 * Sanitize Supabase Storage URL to extract clean path and strip expired query tokens.
 */
export function sanitizeStorageUrl(rawUrl?: string | null): string {
  if (!rawUrl) return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) return trimmed;

  // If it's a Supabase storage URL with expired query parameters, strip query params
  if (trimmed.includes('/storage/v1/object/')) {
    return trimmed.split('?')[0];
  }

  return trimmed;
}

/**
 * Sanitizes all document file URLs in a FasilitasiRequest to eliminate expired tokens.
 */
export function sanitizeRequestDocUrls(req: FasilitasiRequest): FasilitasiRequest {
  if (!req) return req;
  const cleaned: FasilitasiRequest = { ...req };
  
  if (cleaned.applicant_ktp_file?.file_url) {
    cleaned.applicant_ktp_file = {
      ...cleaned.applicant_ktp_file,
      file_url: sanitizeStorageUrl(cleaned.applicant_ktp_file.file_url)
    };
  }
  
  if (Array.isArray(cleaned.documents)) {
    cleaned.documents = cleaned.documents.map(d => ({
      ...d,
      file_url: sanitizeStorageUrl(d.file_url)
    }));
  }
  
  if (cleaned.final_document?.file_url) {
    cleaned.final_document = {
      ...cleaned.final_document,
      file_url: sanitizeStorageUrl(cleaned.final_document.file_url)
    };
  }

  const pub = cleaned.published_documents || cleaned.final_document?.published_documents;
  if (pub) {
    const cleanedPub: PublishedDocuments = {
      ...(pub.surat_walikota?.file_url ? {
        surat_walikota: {
          ...pub.surat_walikota,
          file_url: sanitizeStorageUrl(pub.surat_walikota.file_url)
        }
      } : pub.surat_walikota ? { surat_walikota: pub.surat_walikota } : {}),
      ...(pub.surat_gubernur?.file_url ? {
        surat_gubernur: {
          ...pub.surat_gubernur,
          file_url: sanitizeStorageUrl(pub.surat_gubernur.file_url)
        }
      } : pub.surat_gubernur ? { surat_gubernur: pub.surat_gubernur } : {}),
      ...(pub.surat_kemendagri?.file_url ? {
        surat_kemendagri: {
          ...pub.surat_kemendagri,
          file_url: sanitizeStorageUrl(pub.surat_kemendagri.file_url)
        }
      } : pub.surat_kemendagri ? { surat_kemendagri: pub.surat_kemendagri } : {}),
      ...(pub.surat_kemensetneg?.file_url ? {
        surat_kemensetneg: {
          ...pub.surat_kemensetneg,
          file_url: sanitizeStorageUrl(pub.surat_kemensetneg.file_url)
        }
      } : pub.surat_kemensetneg ? { surat_kemensetneg: pub.surat_kemensetneg } : {}),
    };
    cleaned.published_documents = cleanedPub;
    if (cleaned.final_document) {
      cleaned.final_document.published_documents = cleanedPub;
    }
  }

  return cleaned;
}

/**
 * Generate a dynamic signed URL or proxy URL for downloading / viewing.
 */
export async function getFasilitasiDownloadUrl(fileUrlOrPath: string, expiresIn: number = 3600): Promise<string> {
  if (!fileUrlOrPath) return '';
  const clean = sanitizeStorageUrl(fileUrlOrPath);
  if (!clean || clean.startsWith('data:') || clean.startsWith('blob:')) return clean;

  let bucket = '';
  let filePath = clean;

  if (clean.includes('/storage/v1/object/')) {
    try {
      const urlObj = new URL(clean);
      const pathname = urlObj.pathname;
      const matches = pathname.match(/\/storage\/v1\/object\/(?:public|authenticated|sign)\/([^/]+)\/(.+)/);
      if (matches) {
        bucket = matches[1];
        filePath = decodeURIComponent(matches[2].split('?')[0]);
      }
    } catch (e) {
      console.warn('Error parsing storage url:', e);
    }
  }

  const bucketsToTry = bucket
    ? [bucket, 'simkerda-documents', 'otda_documents', 'fasilitasi_documents']
    : ['simkerda-documents', 'otda_documents', 'fasilitasi_documents'];

  const uniqueBuckets = Array.from(new Set(bucketsToTry));

  for (const b of uniqueBuckets) {
    try {
      const { data, error } = await supabase.storage.from(b).createSignedUrl(filePath, expiresIn);
      if (!error && data?.signedUrl) {
        return data.signedUrl;
      }
    } catch (err) {
      console.warn(`Error generating signed url for ${b}:`, err);
    }
  }

  // Fallback to internal storage proxy
  return `/api/storage/download?path=${encodeURIComponent(filePath)}${bucket ? `&bucket=${encodeURIComponent(bucket)}` : ''}`;
}

/**
 * Universal safe handler to open or download any Fasilitasi document without JWT expiration issues.
 */
export async function downloadFasilitasiDocument(fileUrlOrPath?: string | null, fileName?: string): Promise<void> {
  if (!fileUrlOrPath) {
    alert('Berkas tidak tersedia atau belum diunggah.');
    return;
  }

  const clean = sanitizeStorageUrl(fileUrlOrPath);
  const targetName = fileName || 'Dokumen_Fasilitasi.pdf';

  // 1. Handle base64 Data URLs
  if (clean.startsWith('data:')) {
    try {
      const mime = clean.split(';')[0].replace('data:', '') || 'application/pdf';
      let b64 = clean.split(',')[1] || '';
      b64 = b64.replace(/\s/g, '');
      const byteCharacters = atob(b64);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: mime });
      const blobUrl = URL.createObjectURL(blob);
      const win = window.open(blobUrl, '_blank');
      if (!win) {
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = targetName;
        a.target = '_blank';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
      return;
    } catch (err) {
      console.warn('Error parsing base64 data url:', err);
    }
  }

  // 2. Try Direct Supabase Storage Blob Download (100% Reliable & Bypasses JWT Token issues)
  let bucket = '';
  let filePath = clean;

  if (clean.includes('/storage/v1/object/')) {
    try {
      const urlObj = new URL(clean);
      const pathname = urlObj.pathname;
      const matches = pathname.match(/\/storage\/v1\/object\/(?:public|authenticated|sign)\/([^/]+)\/(.+)/);
      if (matches) {
        bucket = matches[1];
        filePath = decodeURIComponent(matches[2].split('?')[0]);
      }
    } catch (e) {
      console.warn('Error parsing path for direct download:', e);
    }
  }

  const candidateBuckets = bucket
    ? [bucket, 'simkerda-documents', 'otda_documents', 'fasilitasi_documents']
    : ['simkerda-documents', 'otda_documents', 'fasilitasi_documents'];

  const uniqueBuckets = Array.from(new Set(candidateBuckets));

  for (const b of uniqueBuckets) {
    try {
      const { data: blobData, error: dlErr } = await supabase.storage.from(b).download(filePath);
      if (!dlErr && blobData && blobData.size > 0) {
        const blobUrl = URL.createObjectURL(blobData);
        const win = window.open(blobUrl, '_blank');
        if (!win) {
          const a = document.createElement('a');
          a.href = blobUrl;
          a.download = targetName;
          a.target = '_blank';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        }
        return;
      }
    } catch (storageErr) {
      console.warn(`Direct download attempt on ${b} failed:`, storageErr);
    }
  }

  // 3. Try Dynamic Signed URL
  const signedUrl = await getFasilitasiDownloadUrl(clean, 3600);
  if (signedUrl && !signedUrl.includes('/api/storage/download')) {
    window.open(signedUrl, '_blank');
    return;
  }

  // 4. Fallback to Server Proxy Download
  const proxyUrl = `/api/storage/download?path=${encodeURIComponent(filePath)}${bucket ? `&bucket=${encodeURIComponent(bucket)}` : ''}&fileName=${encodeURIComponent(targetName)}`;
  window.open(proxyUrl, '_blank');
}

export async function getFasilitasiSignedUrl(filePath: string, expiresIn: number = 3600): Promise<string> {
  return await getFasilitasiDownloadUrl(filePath, expiresIn);
}

export async function uploadFasilitasiDocument(
  file: File,
  folder: string = 'requirements'
): Promise<{ success: boolean; url: string; fileName: string; fileSize: number }> {
  const { validateUploadFile, sanitizeFileName } = await import('./simkerdaProposalStore');

  // Security Validation: size (max 50MB, allowed extensions, anti-double extension)
  const validation = validateUploadFile(file);
  if (!validation.valid) {
    throw new Error(validation.error || 'Berkas tidak valid');
  }

  const cleanName = sanitizeFileName(file.name);
  const cleanFolder = sanitizeFileName(folder);
  const fileName = `${Date.now()}_${cleanName}`;
  const filePath = `${cleanFolder}/${fileName}`;
  const mimeType = file.type || (file.name.endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream');

  // Try verified working storage buckets in order
  const buckets = ['simkerda-documents', 'otda_documents', 'fasilitasi_documents'];

  for (const bucket of buckets) {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .upload(filePath, file, {
          contentType: mimeType,
          cacheControl: '3600',
          upsert: true
        });

      if (!error && data) {
        // Save canonical path with bucket identifier
        const storageUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/storage/v1/object/sign/${bucket}/${filePath}`;

        return {
          success: true,
          url: storageUrl,
          fileName: cleanName,
          fileSize: file.size
        };
      }
    } catch (e: any) {
      if (e.message?.includes('Berkas') || e.message?.includes('Format')) {
        throw e;
      }
      console.warn(`Storage upload to ${bucket} failed, trying next:`, e);
    }
  }

  // Fallback to local Data URL (Base64)
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      resolve({
        success: true,
        url: reader.result as string,
        fileName: cleanName,
        fileSize: file.size
      });
    };
    reader.onerror = (err) => {
      reject(err);
    };
    reader.readAsDataURL(file);
  });
}

// ============================================================
// EXPORT REPORTS (PDF & EXCEL .XLSX)
// ============================================================

export function exportFasilitasiToExcel(dataList: FasilitasiRequest[]): void {
  if (typeof window !== 'undefined') {
    const session = getSimkerdaSession();
    if (!isSuperAdminRole(session?.role) && (session?.role as string)?.toLowerCase() !== 'super_admin') {
      alert('Akses ditolak: Hanya super_admin yang dapat mengunduh data.');
      return;
    }
  }

  const rows = dataList.map((item, idx) => ({
    'No': idx + 1,
    'No. Tiket / Registrasi': item.ticket_number,
    'Jenis Layanan Fasilitasi': item.service_name,
    'Nama Pemohon / Pejabat': item.applicant_name,
    'NIK': item.applicant_nik || '-',
    'Jabatan': item.applicant_role_title || '-',
    'Partai Politik': item.partai_politik || '-',
    'Instansi / Lembaga': item.institution || '-',
    'Alamat': item.applicant_address || '-',
    'No. Telepon / WA': item.applicant_phone || '-',
    'Jenis Kegiatan': item.activity_type || item.purpose_description || '-',
    'Negara & Kota Tujuan': item.destination_country ? `${item.destination_country} (${item.city_destination || '-'})` : '-',
    'Tanggal Berangkat': item.start_date || '-',
    'Tanggal Kembali': item.end_date || '-',
    'Status Permohonan': getStatusBadge(item.status).label,
    'Jumlah Berkas Persyaratan': (item.documents || []).length,
    'No. Dokumen Terbit': item.final_document?.document_number || '-',
    'Tanggal Pengajuan': item.created_at ? item.created_at.split('T')[0] : '-'
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Fasilitasi_OTDA');
  XLSX.writeFile(workbook, `Rekapitulasi_Fasilitasi_OTDA_Bontang_${new Date().toISOString().split('T')[0]}.xlsx`);
}

export function exportFasilitasiToPDF(dataList: FasilitasiRequest[]): void {
  try {
    if (typeof window !== 'undefined') {
      const session = getSimkerdaSession();
      if (!isSuperAdminRole(session?.role) && (session?.role as string)?.toLowerCase() !== 'super_admin') {
        alert('Akses ditolak: Hanya super_admin yang dapat mengunduh data.');
        return;
      }
    }

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Harap izinkan pop-up browser untuk mencetak PDF.');
      return;
    }

    const tableRowsHtml = dataList.map((item, idx) => {
      const badge = getStatusBadge(item.status);
      const detailInfo = item.service_id <= 3 
        ? `${item.activity_type || '-'} (${item.destination_country || '-'})`
        : (item.partai_politik ? `Partai: ${item.partai_politik}` : (item.purpose_description || '-'));

      return `
        <tr>
          <td style="text-align: center;">${idx + 1}</td>
          <td style="font-family: monospace; font-weight: bold; color: #0A2540;">${item.ticket_number}</td>
          <td><strong>${item.service_name}</strong></td>
          <td>
            <strong>${item.applicant_name}</strong><br />
            <span style="font-size: 10px; color: #64748B;">${item.applicant_role_title || ''} • ${item.institution || ''}</span>
          </td>
          <td>${detailInfo}</td>
          <td style="text-align: center;">
            <span style="display: inline-block; padding: 3px 8px; border-radius: 4px; font-size: 10px; font-weight: bold; background: #F1F5F9; border: 1px solid #CBD5E1;">
              ${badge.label}
            </span>
          </td>
          <td style="text-align: center; font-size: 10px;">${item.created_at ? item.created_at.split('T')[0] : '-'}</td>
        </tr>
      `;
    }).join('');

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="id">
      <head>
        <meta charset="UTF-8" />
        <title>Rekapitulasi Pelayanan Fasilitasi OTDA - Pemerintah Kota Bontang</title>
        <style>
          @page { size: landscape A4; margin: 12mm 15mm; }
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; font-size: 11px; color: #1E293B; margin: 0; padding: 0; line-height: 1.4; }
          .header-kop { text-align: center; border-bottom: 3px double #0A2540; padding-bottom: 10px; margin-bottom: 16px; position: relative; }
          .header-kop h1 { font-size: 16px; font-weight: 900; margin: 0; color: #0A2540; letter-spacing: 0.5px; }
          .header-kop h2 { font-size: 13px; font-weight: 800; margin: 2px 0 0 0; color: #D4AF37; }
          .header-kop p { font-size: 10.5px; color: #64748B; margin: 2px 0 0 0; }
          table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 10.5px; }
          th { background-color: #0A2540; color: #FFFFFF; font-weight: bold; text-align: left; padding: 8px 6px; border: 1px solid #CBD5E1; }
          td { padding: 7px 6px; border: 1px solid #E2E8F0; vertical-align: top; }
          tr:nth-child(even) { background-color: #F8FAFC; }
          .footer-sign { margin-top: 25px; float: right; width: 280px; text-align: center; page-break-inside: avoid; }
          .footer-sign p { margin: 2px 0; font-size: 11px; }
          .sign-space { height: 50px; }
          @media print {
            .no-print { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="header-kop">
          <h1>PEMERINTAH KOTA BONTANG</h1>
          <h2>SEKRETARIAT DAERAH • BAGIAN PEMERINTAHAN</h2>
          <p>Laporan Rekapitulasi Pelayanan Fasilitasi Otonomi Daerah (OTDA)</p>
          <p style="font-size: 9.5px; color: #94A3B8;">Dicetak pada: ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>

        <table>
          <thead>
            <tr>
              <th style="width: 25px; text-align: center;">No</th>
              <th style="width: 110px;">No. Tiket</th>
              <th style="width: 170px;">Layanan Fasilitasi</th>
              <th style="width: 150px;">Pemohon & Lembaga</th>
              <th>Detail / Jenis Kegiatan</th>
              <th style="width: 90px; text-align: center;">Status</th>
              <th style="width: 75px; text-align: center;">Tgl Pengajuan</th>
            </tr>
          </thead>
          <tbody>
            ${tableRowsHtml}
          </tbody>
        </table>

        <div class="footer-sign">
          <p>Kota Bontang, ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
          <p><strong>Ketua Tim Kerja Otonomi Daerah</strong></p>
          <p>Sekretariat Daerah Kota Bontang</p>
          <div class="sign-space"></div>
          <p><strong><u>______________________________</u></strong></p>
          <p>NIP. _______________________</p>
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
    console.error('Error generating PDF:', err);
    alert('Gagal mencetak dokumen.');
  }
}
