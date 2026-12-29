'use client';

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });
}

export function getFileExtension(fileName?: string): string {
  if (!fileName) return 'pdf';
  const parts = fileName.split('.');
  if (parts.length > 1) {
    return parts.pop()!.toLowerCase();
  }
  return 'pdf';
}

export function cleanBase64DataUri(fileData: string, defaultMime: string = 'application/pdf'): string {
  if (!fileData || typeof fileData !== 'string') return '';
  let str = fileData.trim();
  
  // Remove recursive double data: prefixes if present
  while (str.indexOf('data:') !== str.lastIndexOf('data:')) {
    const secondDataIndex = str.lastIndexOf('data:');
    str = str.substring(secondDataIndex);
  }

  if (str.startsWith('data:') || str.startsWith('blob:') || str.startsWith('http://') || str.startsWith('https://')) {
    return str;
  }

  return `data:${defaultMime};base64,${str}`;
}

export function isPdfFormat(fileName?: string, fileData?: string): boolean {
  const ext = getFileExtension(fileName);
  if (ext === 'pdf') return true;
  if (fileData) {
    const cleaned = cleanBase64DataUri(fileData);
    if (cleaned.startsWith('data:application/pdf')) return true;
  }
  return false;
}

export function getValidPdfUrl(fileData?: string, fileName?: string): string | null {
  if (!fileData || typeof fileData !== 'string' || fileData.trim() === '') {
    return null;
  }
  const isPdf = isPdfFormat(fileName, fileData);
  const mime = isPdf ? 'application/pdf' : 'application/octet-stream';
  return cleanBase64DataUri(fileData, mime);
}

export function getMimeType(fileName: string): string {
  const ext = getFileExtension(fileName);
  switch (ext) {
    case 'docx':
      return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    case 'doc':
      return 'application/msword';
    case 'xlsx':
      return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    case 'xls':
      return 'application/vnd.ms-excel';
    case 'pdf':
      return 'application/pdf';
    case 'zip':
      return 'application/zip';
    case 'png':
      return 'image/png';
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg';
    default:
      return 'application/octet-stream';
  }
}

export function base64ToBlob(base64Data: string, mimeType: string): Blob {
  let base64 = base64Data.trim();
  // Strip header prefix if present (e.g., data:application/pdf;base64,...)
  if (base64.includes(',')) {
    base64 = base64.split(',')[1];
  }
  // Remove whitespace and newlines
  base64 = base64.replace(/\s/g, '');

  try {
    const byteCharacters = atob(base64);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    return new Blob([byteArray], { type: mimeType });
  } catch {
    // Fallback if not valid base64
    return new Blob([base64Data], { type: mimeType });
  }
}

export function handleSafeDownload(fileData: any, defaultFileName?: string) {
  if (typeof window === 'undefined' || !fileData) {
    if (typeof window !== 'undefined') alert('Berkas tidak ditemukan atau belum di-upload.');
    return;
  }

  try {
    const fileName =
      (typeof fileData === 'object' && (fileData.fileName || fileData.name)) ||
      defaultFileName ||
      'Dokumen_Naskah.pdf';

    let rawData =
      typeof fileData === 'string'
        ? fileData
        : fileData.fileUrl || fileData.url || fileData.data || fileData;

    if (!rawData || typeof rawData !== 'string') {
      alert('Format berkas tidak valid.');
      return;
    }

    let downloadUrl = rawData.trim();

    // Clean recursive data: prefixes if present
    while (downloadUrl.indexOf('data:') !== downloadUrl.lastIndexOf('data:')) {
      const lastIndex = downloadUrl.lastIndexOf('data:');
      downloadUrl = downloadUrl.substring(lastIndex);
    }

    const mime = getMimeType(fileName);

    // If file is plain base64 without prefix, attach MIME type prefix
    if (
      !downloadUrl.startsWith('data:') &&
      !downloadUrl.startsWith('http://') &&
      !downloadUrl.startsWith('https://') &&
      !downloadUrl.startsWith('blob:')
    ) {
      downloadUrl = `data:${mime};base64,${downloadUrl}`;
    }

    // If Google Drive or Cloud Storage link, bypass CORS and open directly in a new tab
    if (
      downloadUrl.includes('drive.google.com') ||
      downloadUrl.includes('docs.google.com') ||
      downloadUrl.includes('dropbox.com') ||
      downloadUrl.includes('onedrive.live.com')
    ) {
      window.open(downloadUrl, '_blank');
      return;
    }

    // If HTTP / HTTPS URL, fetch as blob or download directly to guarantee genuine file download
    if (downloadUrl.startsWith('http://') || downloadUrl.startsWith('https://')) {
      fetch(downloadUrl)
        .then(async (res) => {
          if (res.ok) {
            const blob = await res.blob();
            const blobUrl = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = blobUrl;
            a.download = fileName;
            a.style.display = 'none';
            document.body.appendChild(a);
            a.click();
            setTimeout(() => {
              if (a.parentNode) a.parentNode.removeChild(a);
              URL.revokeObjectURL(blobUrl);
            }, 10000);
          } else {
            window.open(downloadUrl, '_blank');
          }
        })
        .catch(() => {
          window.open(downloadUrl, '_blank');
        });
      return;
    }

    let createdBlobUrl: string | null = null;

    // Convert Base64 Data URI to Blob URL to bypass browser CORS & Network Issue restrictions
    if (downloadUrl.startsWith('data:')) {
      try {
        const parts = downloadUrl.split(',');
        const mimeMatch = parts[0].match(/:(.*?);/);
        const actualMime = mimeMatch ? mimeMatch[1] : mime;
        const base64Str = (parts[1] || parts[0]).replace(/\s/g, '');
        const byteCharacters = atob(base64Str);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: actualMime });
        createdBlobUrl = URL.createObjectURL(blob);
        downloadUrl = createdBlobUrl;
      } catch (err) {
        console.warn('Fallback direct data URI download:', err);
      }
    }

    const link = document.createElement('a');
    link.href = downloadUrl;
    link.setAttribute('download', fileName);
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();

    setTimeout(() => {
      try {
        if (link.parentNode) {
          link.parentNode.removeChild(link);
        }
        if (createdBlobUrl) {
          URL.revokeObjectURL(createdBlobUrl);
        }
      } catch {
        // Ignore cleanup error
      }
    }, 10000); // 10s safe delay before revoking blob URL so Chrome/Edge finishes writing to disk!

  } catch (error) {
    console.error('Gagal mendownload file:', error);
    alert('Terjadi kesalahan saat mengunduh berkas.');
  }
}

export function triggerFileDownload(fileUrl: string, fileName: string) {
  handleSafeDownload(fileUrl, fileName);
}

export function getLatestProposalFile(proposal: SimkerdaProposal): {
  fileName: string;
  fileUrl?: string;
  uploaderRole: string;
  uploadDate: string;
  isExternalLink?: boolean;
} {
  // 1. PRIORITAS UTAMA: File Signed PDF Resmi / Link Drive yang diunggah Admin SETDA
  if (
    proposal.finalSignedPdf ||
    proposal.finalSignedPdfUrl ||
    proposal.fileUrls?.signedPdf ||
    proposal.fileUrls?.finalSignedPdf ||
    proposal.driveUrl ||
    proposal.documentUrl
  ) {
    const rawUrl =
      proposal.finalSignedPdfUrl ||
      proposal.driveUrl ||
      proposal.documentUrl ||
      proposal.fileUrls?.finalSignedPdf ||
      proposal.fileUrls?.signedPdf ||
      proposal.finalSignedPdf;
    const isLink = Boolean(
      proposal.driveUrl ||
      proposal.documentUrl ||
      (rawUrl && (rawUrl.startsWith('http://') || rawUrl.startsWith('https://')) && !rawUrl.includes('/storage/v1/object/'))
    );

    return {
      fileName: proposal.finalSignedPdf || (isLink ? 'Link_Dokumen_Resmi_Cloud' : 'Naskah_Resmi_Signed_TTE.pdf'),
      fileUrl: rawUrl,
      uploaderRole: 'Admin Bagian Pemerintahan SETDA (Naskah Resmi Signed/TTE)',
      uploadDate: proposal.signedDate || proposal.tanggalMulai || new Date().toLocaleDateString('id-ID'),
      isExternalLink: isLink,
    };
  }

  // 2. PRIORITAS SEKUNDER: Final Clean Draft / BA Hasil Pembahasan Akhir Rapat Bersama Mitra uploaded by TKKSD
  if (proposal.partnerMeeting && (proposal.partnerMeeting.finalCleanDraft || proposal.partnerMeeting.finalCleanDraftUrl)) {
    return {
      fileName: proposal.partnerMeeting.finalCleanDraft || 'Draft_Final_Disepakati_Clean.pdf',
      fileUrl: proposal.partnerMeeting.finalCleanDraftUrl || proposal.partnerMeeting.finalCleanDraft,
      uploaderRole: 'Tim TKKSD Kota Bontang (Hasil Rapat Bersama Mitra)',
      uploadDate: proposal.partnerMeeting.date || new Date().toLocaleDateString('id-ID'),
    };
  }

  // 3. PRIORITAS KETIGA: Draft Hasil Pembahasan Internal TKKSD
  if (proposal.internalMeeting && (proposal.internalMeeting.draftFile || proposal.internalMeeting.draftFileUrl)) {
    return {
      fileName: proposal.internalMeeting.draftFile || 'Draft_Hasil_Pembahasan_TKKSD.pdf',
      fileUrl: proposal.internalMeeting.draftFileUrl || proposal.internalMeeting.draftFile,
      uploaderRole: 'Tim TKKSD Kota Bontang (Hasil Rapat Internal)',
      uploadDate: proposal.internalMeeting.date || new Date().toLocaleDateString('id-ID'),
    };
  }

  // 4. FALLBACK: Draft Naskah Awal / Surat Permohonan uploaded by Applicant
  const applicantFile = proposal.files?.draftNaskah || proposal.files?.suratPermohonan || proposal.files?.kakProposal || 'Surat_Permohonan.pdf';
  const applicantUrl = proposal.fileUrls?.draftNaskah || proposal.fileUrls?.suratPermohonan || proposal.fileUrls?.kakProposal;

  return {
    fileName: applicantFile,
    fileUrl: applicantUrl,
    uploaderRole: `Pemohon (${proposal.applicantInstitution || 'Mitra'})`,
    uploadDate: proposal.submittedDate || new Date().toLocaleDateString('id-ID'),
  };
}

export interface SimkerdaProposal {
  id: string;
  applicantInstitution: string;
  contactPerson: string;
  phone: string;
  email: string;
  category: 'KSDD' | 'SINERGI' | 'KSDPK';
  docType: string;
  docFormat?: string;
  subCategory?: string;
  documentType?: string;
  judulKerjaSama?: string;
  nomor_registrasi?: string;
  nomorRegistrasi?: string;
  ticketCode?: string;
  userId?: string;
  user_id?: string;
  created_by?: string;
  created_by_user_id?: string;
  email_pic?: string;
  description: string;
  submittedDate: string;
  status: 
    | 'SUBMITTED'
    | 'Menunggu Verifikasi Administrasi (Admin)'
    | 'Pending Admin'
    | 'Perlu Revisi Administrasi'
    | 'REVISI'
    | 'DRAFT_REVISI'
    | 'Verifikasi Substantif (TKKSD)'
    | 'Dalam Pembahasan TKKSD'
    | 'Dalam Pembahasan Internal TKKSD'
    | 'Dalam Pembahasan Bersama Mitra'
    | 'Dalam Proses Penandatanganan Pimpinan & Registrasi'
    | 'Revisi Substansi TKKSD'
    | 'Disetujui / Siap Ttd'
    | 'Disetujui / Selesai'
    | 'Disetujui / Terbit Resmi';
  adminNotes?: string;
  tkksdNotes?: string;
  tkksdRecommendation?: 'Setuju' | 'Revisi' | 'Tolak';
  
  // Sequential Berjenjang Workflow Tracking TKKSD
  tkksdWorkflow?: {
    bapperidaDone?: boolean;
    bapperidaNotes?: string;
    bapperidaDate?: string;
    inspektoratDone?: boolean;
    inspektoratNotes?: string;
    inspektoratDate?: string;
    hukumDone?: boolean;
    hukumNotes?: string;
    hukumDate?: string;
    adminDraftCategory?: 'Draf Dokumen Kelayakan' | 'Draf Kesepakatan Bersama (KSB)' | 'Draf Perjanjian Kerja Sama (PKS)' | 'Draf Sinergi';
    adminDraftFile?: string;
    adminDraftFileUrl?: string;
    internalBaFile?: string;
    internalBaFileUrl?: string;
    adminDraftDone?: boolean;
    
    // Tahap 2
    baFile?: string;
    baFileUrl?: string;
    isBaSkipped?: boolean;
    finalDraftCategory?: 'Draf Dokumen Kelayakan' | 'Draf Kesepakatan Bersama (KSB)' | 'Draf Perjanjian Kerja Sama (PKS)' | 'Draf Sinergi';
    finalDraftFile?: string;
    finalDraftFileUrl?: string;
    stage2Done?: boolean;

    // Tahap 3
    signerName?: string;
    signedDate?: string;
    stage3Done?: boolean;
  };

  // Signed Naskah Data by Admin
  finalSignedPdf?: string;
  finalSignedPdfUrl?: string;
  final_signed_pdf?: string;
  final_signed_pdf_url?: string;
  driveUrl?: string;
  drive_url?: string;
  documentUrl?: string;
  document_url?: string;
  attachmentMethod?: 'upload' | 'link';
  attachment_method?: string;

  // Rapat Pembahasan Data
  internalMeeting?: {
    date: string;
    notes: string;
    draftFile: string;
    draftFileUrl?: string;
    baFile?: string;
    baFileUrl?: string;
    isRapatInternalSelesai?: boolean;
  };
  partnerMeeting?: {
    date: string;
    baNotes: string;
    finalCleanDraft: string;
    finalCleanDraftUrl?: string;
    baFile?: string;
    baFileUrl?: string;
  };

  // Skema Data Penjadwalan Rapat (TKKSD & Mitra)
  jadwal_internal_tanggal?: string;
  jadwal_internal_jam?: string;
  jadwal_internal_lokasi?: string;
  surat_undangan_internal_url?: string;
  jadwalInternalTanggal?: string;
  jadwalInternalJam?: string;
  jadwalInternalLokasi?: string;
  suratUndanganInternalUrl?: string;

  jadwal_mitra_tanggal?: string;
  jadwal_mitra_jam?: string;
  jadwal_mitra_lokasi?: string;
  surat_undangan_mitra_url?: string;
  jadwalMitraTanggal?: string;
  jadwalMitraJam?: string;
  jadwalMitraLokasi?: string;
  suratUndanganMitraUrl?: string;

  // Parent KSB Linkage & Legacy Data
  ksbParentId?: string;
  ksbParentTitle?: string;
  manualKsbFile?: string;
  manualKsbExpiryDate?: string;
  isLegacyArsip?: boolean;

  opd: string;
  opdPengampu?: string;
  opd_pengampu?: string;
  opdTerkait?: string[];
  opd_terkait?: string[];
  nomorNaskah?: string;
  nomor_naskah?: string;
  tanggalMulai?: string;
  tanggal_mulai?: string;
  tanggalSelesai?: string;
  tanggal_selesai?: string;
  signedDate?: string;
  signed_date?: string;
  validUntil?: string;
  valid_until?: string;
  expiryStatus?: string;
  expiry_status?: string;
  priorityProgramCategory?: string;
  priority_program_category?: string;
  priorityProgramSub?: string;
  priority_program_sub?: string;
  files: {
    suratPermohonan: string;
    kakProposal: string;
    draftNaskah?: string;
    profilInstansi?: string;
  };
  fileUrls?: {
    suratPermohonan?: string;
    kakProposal?: string;
    draftNaskah?: string;
    profilInstansi?: string;
    signedPdf?: string;
    finalSignedPdf?: string;
  };
  file_urls?: Record<string, string>;
  filePaths?: {
    suratPermohonan?: string;
    kakProposal?: string;
    draftNaskah?: string;
    profilInstansi?: string;
    signedPdf?: string;
    finalSignedPdf?: string;
  };
  file_paths?: Record<string, string>;
  fileVerifications?: {
    suratPermohonan?: { status: 'Sesuai' | 'Perlu Revisi' | 'Telah Diperbarui'; note?: string };
    kakProposal?: { status: 'Sesuai' | 'Perlu Revisi' | 'Telah Diperbarui'; note?: string };
    draftNaskah?: { status: 'Sesuai' | 'Perlu Revisi' | 'Telah Diperbarui'; note?: string };
    profilInstansi?: { status: 'Sesuai' | 'Perlu Revisi' | 'Telah Diperbarui'; note?: string };
  };
  file_verifications?: Record<string, any>;
  admin_notes?: string;
  tkksd_notes?: string;
  revision_notes?: string;
  updated_at?: string;
  urusanList?: string[];
  urusan_list?: string[];
  dokumen_monev?: SimkerdaMonevDoc[];
  dokumenMonev?: SimkerdaMonevDoc[];
}

export interface SimkerdaMonevDoc {
  id: string;
  bulan: string;
  tahun: string | number;
  catatan?: string;
  attachment_method?: 'pdf' | 'drive';
  file_name?: string;
  file_url?: string;
  drive_url?: string;
  uploaded_at: string;
}

export interface PriorityProgramCategory {
  id: string;
  name: string;
  subPrograms: string[];
}

export const BONTANG_PRIORITY_PROGRAMS: PriorityProgramCategory[] = [
  {
    id: 'bontang-sehat',
    name: 'Program Bontang Sehat Untuk Semua (Transformasi Sosial)',
    subPrograms: [
      'Pemberian Makanan Tambahan (PMT) Bontang',
      'Gercep Zero Stunting',
      'Jemput Bola Cek Kesehatan',
      'Cek kesehatan darah rutin lengkap dan narkoba gratis bagi ASN, P3K dan TKD',
      'Menambah Puskesmas Rawat Inap (Puskesmas yang beroperasi 24 jam/7 hari)',
      'Dana Pelatihan untuk Tenaga Kesehatan (perawat dan bidan)',
      'RSB: Rumah Singgah Bontang',
      'Farmasi Bontang',
      'Puskesmas Go To School',
      'Mental Health Bontang',
      'Aliansi RS Tangani Penyakit',
      'SIMKAP',
      'Ambulan Siaga Darat dan Laut',
      'Jemput Pasien',
      'Bantuan Mobil Ambulan/Jenazah',
      'Membangun/menambah/merevitalisasi/merenovasi rumah sakit tipe B, tipe C dan tipe D serta rumah sakit khusus',
      'Menyiapkan/menambah sapras rumah sakit tipe B, tipe C dan tipe D serta rumah sakit khusus',
      'Menyiapkan SDM rumah sakit tipe B, tipe C dan tipe D serta rumah sakit khusus',
      'Menambah Puskesmas, SDM, sarpras (di setiap kelurahan yang tidak ada Puskesmas) dan Puskesmas Ranap/Rumah Sakit Tipe D/C di Bontang Lestari',
      'Membangun/ Menambah/Merevitalisasi/ Puskesmas Pembantu dan Posyandu di Kelurahan',
      'Jaminan kesehatan kota bagi warga yang tidak ditanggung BPJS',
      'Subsidi biaya pengobatan untuk masyarakat Bontang yang dirawat di rumah sakit',
      'Penanganan Vektor Nyamuk dengan Fogging dan Abatesasi',
      'Pelaksanaan Pekan Olahraga Kota dan PORSENI Kota'
    ]
  },
  {
    id: 'bontang-pintar',
    name: 'Program Bontang Pintar',
    subPrograms: [
      'Insentif bantuan pendidikan bagi siswa SD & SMP Rp. 1 sd 2 juta / orang/ tahun',
      'Beasiswa UKT Bontang',
      'Pemberian beasiswa tenaga kesehatan, warga miskin, guru, dosen, ASN',
      'Satu guru, satu laptop negeri dan swasta',
      'Insentif guru swasta menjadi 2 juta/bulan',
      'Pemberian alat perlengkapan sekolah seperti seragam, buku, sepatu, laptop/tablet dan tas sekolah',
      'Penambahan dan pengadaan bus sekolah dan kapal laut angkutan sekolah',
      'Pengadaan papan tulis interaktif setiap Kelas Negeri dan Swasta',
      'Pembangunan/peremajaan gedung-gedung sekolah negeri dan swasta',
      'Pengadaan sarana/prasarana pendidikan dan penunjang pendidikan',
      'Vokasi Bontang',
      'Ruang Belajar Bontang'
    ]
  },
  {
    id: 'gerakan-ekonomi',
    name: 'Program Gerakan Ekonomi Bontang',
    subPrograms: [
      'Klaster Industri Bontang',
      'Inkubator Bontang',
      'Transisi Menuju Ekonomi Baru Bontang',
      'Bontang Techno Park',
      'Biduk Siap Kerja',
      '75 Persen Bontangers',
      'Pendanaan untuk start-up UMKM',
      'Penciptaan 500 Wirausaha Baru',
      'Hilirisasi Perikanan',
      'Penangkapan Ikan (Peningkatan Produktivitas Perikanan Ramah Lingkungan)',
      'Pengembangan Wisata Bahari',
      'Meningkatkan kualitas dan akses transportasi laut',
      'Penyelenggaraan Pesta Budaya Kota Bontang',
      'Penyediaan Fasilitas Pendukung Pariwisata'
    ]
  },
  {
    id: 'pelayanan-publik',
    name: 'Program Pelayanan Publik Prima',
    subPrograms: [
      'SIP (Sistem Informasi Penduduk) Bontang',
      'PO (Perizinan Online) Bontang',
      'Bontang Smart Map',
      'Komunitas Bontang',
      'Lapor Bontang',
      'Rembuk Bontang',
      'Dashboard Bontang',
      'Peta Digitalisasi Potensi Investasi',
      'Membangun Mall Pelayanan Publik',
      'Menuju Smart City (Bontang Satu Data)',
      'Penyelenggaraan Pelayanan Publik',
      'Melanjutkan Reformasi Birokrasi',
      'Perluasan Sumber PAD',
      'Kolaborasi Bontang',
      'Transparansi APBD',
      'Bontang Crisis Center',
      'Pembentukan Badan Pengelola CSR'
    ]
  },
  {
    id: 'menata-bontang',
    name: 'Program Menata Bontang',
    subPrograms: [
      'Mata Bontang (CCTV kota)',
      'RekaB – Regenerasi kampung Bontang',
      'Abus -- Air Bersih untuk Semua',
      '3BR: Bontang Bebas Banjir Rob',
      'Gas-Bontang',
      'Pilah dan Olah Sampah dari rumah',
      'Ruang Bersama Bontang',
      '1 Kelurahan 1 Taman Interaktif',
      'Semua ada di Bontang',
      'Bontang Terang Terus',
      'Bontang Zero Blankspot',
      'Bontang Berhias',
      'Merenovasi Pasar Tradisional',
      'Pembangunan/Rehabilitasi Sentra Kuliner',
      'Event Bontang',
      '1 Kelurahan 1 Minisoccer',
      'Pembangunan Sirkuit',
      'Pembangunan Jalan Lingkar',
      'Pembangunan DOM',
      'Pembangunan Alun-Alun',
      'Pembangunan Gedung Budaya',
      'Pembangunan/Merenovasi Kantor-kantor Pemerintahan',
      'Pembangunan Rumah Jabatan Walikota dan Wakil Walikota di Bontang Lestari',
      'Pembangunan Rumah Jabatan Sekretaris Daerah',
      'Penyelesaian/Revitalisasi Stadion Bessai Berinta',
      'Pembangunan/renovasi Stadion Taman Prestasi dan GOR Taman Lestari',
      'Pembangunan Lahan terpadu ternak babi, potong babi dan jual babi (Lokasi Bontang Barat)',
      'Pembangunan/Rehabilitis Lapangan Olahraga',
      'Pembangunan/Rehabilitis Rumah Ibadah Pemerintah'
    ]
  },
  {
    id: 'komitmen-bontang',
    name: 'Program Komitmen Bontang',
    subPrograms: [
      'TunaAp: Tunjangan Apresiasi untuk tendik,nakes/pemyuluh',
      'Program Percepatan Pembangunan RT Kota BOntang',
      'Dana Stimulan Kelurahan Berbasis Kinerja',
      'Dana Insentif untuk rumah',
      'Premi BPJS Ketenagakerjaan untuk Ketua RT',
      'Insentif untuk Perempuan yang jadi kepala keluarga',
      'Dana Stimulan untuk lansia miskin, anak berkebutuhan khusus, anak yatim piatu, miskin ekstrim, janda miskin',
      'Insentif untuk kader sosial(kader posyandu, kader lansia, kader PPKBK dan Kader sub PPKBK, kader PKK, marbot/penjaga rumah ibadah)',
      'Pinjaman Anti-Rentenir',
      '1 Kampung 1 Usaha (1 Kelurahan 1 Unggulan',
      'Buatan Bontang (Produk Lokal Bontang)',
      'Bontang Berbagi',
      'Tengok Tetangga',
      'Food Bank Bontang',
      'Dana Operasional/Peningkatan Dana Operasional bagi PKK, Karang taruna, LPM, Babinsa, Babinkamtibmas, dan Posyandu',
      'Memfasilitasi Perjalanan (Dalam/Luar Negeri) Bagi Masyarakat yang berprestasi (Olahraga, Pendidikan, Sosial, Seni, Budaya dan Agama)',
      'Bantuan Kelompok Perikanan, Pertanian, Peternakan setiap Tahunnya',
      'Subsidi Pemasangan Jaringan Air PDAM bagi MBR',
      'Gratis Biaya PLN dan AIr Bersih bagi warga miskin Ekstrim Kota Bontang'
    ]
  },
  {
    id: 'inovasi-bontang',
    name: 'Program Inovasi Bontang',
    subPrograms: [
      'Peta Jalan SiDa (Sistem Inovasi Daerah) dan Peta Jalan Pemajuan IPTEK di Daerah',
      'Dasi (Dukungan Inovasi) Bontang',
      'Pengolahan limbah hasil laut menjadi produk',
      'Pengolahan Limbah Industri Menjadi Produk'
    ]
  },
  {
    id: 'non-program-unggulan',
    name: 'Tidak Termasuk Dalam Program Unggulan (Non-Prioritas / Reguler)',
    subPrograms: [
      'Tidak Termasuk Program Unggulan',
      'Kerja Sama Rutin / Pelayanan Operasional Reguler Perangkat Daerah',
      'Lainnya / Sektoral Non-Prioritas'
    ]
  }
];

export const BONTANG_OPD_LIST: string[] = [
  "Badan Kepegawaian dan Pengembangan Sumber Daya Manusia (BKPSDM)",
  "Badan Kesatuan Bangsa dan Politik (Bakesbangpol)",
  "Badan Penanggulangan Bencana Daerah",
  "Badan Pendapatan Daerah (Bapenda)",
  "Badan Pengelolaan Keuangan dan Aset Daerah (BPKAD)",
  "Badan Perencanaan Pembangunan, Riset, dan Inovasi Daerah (Bapperida)",
  "Bagian Administrasi Pemerintahan - SETDA",
  "Bagian Hukum - SETDA",
  "Bagian Kesejahteraan Rakyat - SETDA",
  "Bagian Organisasi - SETDA",
  "Bagian Pemerintahan - SETDA",
  "Bagian Pengadaan Barang Dan Jasa - SETDA",
  "Bagian Perekonomian dan Sumber Daya Alam - SETDA",
  "Bagian Protokol Dan Komunikasi Pimpinan - SETDA",
  "Bagian Umum - SETDA",
  "Dinas Kependudukan dan Pencatatan Sipil (DKPS)",
  "Dinas Kesehatan (Dinkes)",
  "Dinas Ketahanan Pangan, Perikanan, dan Pertanian (DKP3)",
  "Dinas Ketenagakerjaan (Disnaker)",
  "Dinas Komunikasi dan Informatika (Diskominfo)",
  "Dinas Koperasi, Usaha Mikro, Perindustrian, dan Perdagangan (DKUMPP)",
  "Dinas Lingkungan Hidup (DLH)",
  "Dinas Pekerjaan Umum dan Penataan Ruang Kota (DPUPR)",
  "Dinas Pemadam Kebakaran dan Penyelamatan (DPKP)",
  "Dinas Pemberdayaan Perempuan, Perlindungan Anak dan Keluarga Berencana (DP3AKB)",
  "Dinas Pemuda, Olahraga, dan Pariwisata (Dispopar)",
  "Dinas Penanaman Modal dan Pelayanan Terpadu Satu Pintu (DPMPTSP)",
  "Dinas Pendidikan dan Kebudayaan (Disdikbud)",
  "Dinas Perhubungan (Dishub)",
  "Dinas Perpustakaan dan Kearsipan (DPK)",
  "Dinas Perumahan, Kawasan Permukiman, dan Pertanahan (DPKPP)",
  "Dinas Sosial dan Pemberdayaan Masyarakat (DSPM)",
  "Inspektorat Daerah",
  "Kecamatan Bontang Barat",
  "Kecamatan Bontang Selatan",
  "Kecamatan Bontang Utara",
  "RSUD Taman Husada Bontang",
  "Satuan Polisi Pamong Praja (Satpol PP)",
  "Sekretariat Daerah",
  "Sekretariat DPRD"
];

export const URUSAN_PEMERINTAHAN_LIST: string[] = [
  "Kesehatan",
  "Pekerjaan umum dan penataan ruang",
  "Perumahan rakyat dan kawasan permukiman",
  "Ketenteraman, ketertiban umum, dan pelindungan masyarakat",
  "Sosial",
  "Tenaga kerja",
  "Pemberdayaan perempuan dan pelindungan anak",
  "Pangan",
  "Pertanahan",
  "Lingkungan hidup",
  "Administrasi kependudukan dan pencatatan sipil",
  "Pemberdayaan masyarakat dan desa",
  "Pengendalian penduduk dan keluarga berencana",
  "Perhubungan",
  "Komunikasi dan informatika",
  "Koperasi, usaha kecil, dan menengah",
  "Penanaman modal",
  "Kepemudaan dan olahraga",
  "Statistik",
  "Persandian",
  "Kebudayaan",
  "Perpustakaan",
  "Kearsipan",
  "Kelautan dan perikanan",
  "Pariwisata",
  "Pertanian",
  "Kehutanan",
  "Energi dan sumber daya mineral",
  "Perdagangan",
  "Perindustrian",
  "Transmigrasi",
  "Perencanaan pembangunan",
  "Keuangan daerah",
  "Kepegawaian dan pengembangan SDM",
  "Perlengkapan",
  "Pengawasan",
  "Kearsipan dan perpustakaan daerah",
  "Pelayanan Publik",
  "Pembinaan Warga Binaan"
];

import { reportingYear } from '@/lib/dateUtils';
import { supabase } from './db';
import { isSuperAdminRole, isTkksdRole, AppRole, getSimkerdaSession } from './simkerdaAuth';

export const ALLOWED_UPLOAD_EXTENSIONS = ['pdf', 'docx', 'xlsx', 'jpg', 'jpeg', 'png'] as const;
export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

export function sanitizeFileName(fileName: string): string {
  if (!fileName) return `file_${Date.now()}`;
  // Remove path traversal and directory separators
  let clean = fileName.replace(/[\/\\]/g, '_').replace(/\.\.+/g, '.');
  // Replace whitespace with underscores
  clean = clean.replace(/\s+/g, '_');
  // Remove any character that is not alphanumeric, dot, underscore, or dash
  clean = clean.replace(/[^a-zA-Z0-9._-]/g, '');
  return clean || `file_${Date.now()}`;
}

export function validateUploadFile(file: File | { name: string; size: number }): {
  valid: boolean;
  error?: string;
  sanitizedName: string;
} {
  const sanitizedName = sanitizeFileName(file.name);

  // 1. Check max size (5MB)
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `Ukuran berkas (${(file.size / (1024 * 1024)).toFixed(1)}MB) melebihi batas maksimal 5MB.`,
      sanitizedName,
    };
  }

  // 2. Check allowed extensions
  const parts = sanitizedName.toLowerCase().split('.');
  if (parts.length < 2) {
    return {
      valid: false,
      error: 'Berkas harus memiliki ekstensi yang valid (.pdf, .docx, .xlsx, .jpg, .jpeg, .png).',
      sanitizedName,
    };
  }

  const ext = parts[parts.length - 1];
  if (!ALLOWED_UPLOAD_EXTENSIONS.includes(ext as any)) {
    return {
      valid: false,
      error: `Format berkas .${ext} tidak diizinkan. Hanya menerima: ${ALLOWED_UPLOAD_EXTENSIONS.map(e => `.${e}`).join(', ')}.`,
      sanitizedName,
    };
  }

  // 3. Reject dangerous double extensions (e.g. file.php.pdf, payload.exe.png, etc.)
  const DANGEROUS_EXTENSIONS = ['exe', 'bat', 'cmd', 'sh', 'php', 'phtml', 'js', 'vbs', 'jar', 'py', 'pl', 'cgi', 'asp', 'aspx', 'jsp', 'msi', 'scr', 'dll'];
  const innerExtensions = parts.slice(1, -1);
  for (const inner of innerExtensions) {
    if (DANGEROUS_EXTENSIONS.includes(inner)) {
      return {
        valid: false,
        error: `Berkas ditolak karena terdeteksi ekstensi ganda yang berisiko (.${inner}.${ext}).`,
        sanitizedName,
      };
    }
  }

  return {
    valid: true,
    sanitizedName,
  };
}

export const INITIAL_PROPOSALS: SimkerdaProposal[] = [];

export const PUBLIC_PROPOSAL_COLUMNS = '*';

export interface PublicSimkerdaStats {
  total: number;
  pendingAdmin: number;
  inTkksd: number;
  signed: number;
  statusDistribution: Array<{
    name: string;
    count: number;
    percentage: number;
    color: string;
    stroke: string;
  }>;
  topUrusan: Array<{
    name: string;
    count: number;
    percentage: number;
  }>;
  categoryBreakdown: Array<{
    name: string;
    count: number;
    percentage: number;
    badge: string;
    style: string;
  }>;
  opdBreakdown: Array<{
    name: string;
    count: number;
    percentage: number;
  }>;
  publishedKsbOptions?: Array<{
    id: string;
    nomorNaskah?: string;
    judulKerjaSama?: string;
    applicantInstitution?: string;
    docType?: string;
    status?: string;
  }>;
}

export const fetchPublicSimkerdaStats = async () => {
  try {
    const { data, error } = await supabase.rpc('get_public_simkerda_stats');
    if (error) {
      console.error('RPC get_public_simkerda_stats Error:', error);
      return null;
    }
    return data;
  } catch (err) {
    console.error('Fetch RPC Exception:', err);
    return null;
  }
};

export async function fetchProposalsFromSupabase(userRole?: AppRole | string): Promise<SimkerdaProposal[]> {
  try {
    const { data, error } = await supabase
      .from('simkerda_proposals')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.warn('Supabase fetch simkerda_proposals notice:', error.message);
      return getSimkerdaProposals();
    }
    if (data && Array.isArray(data)) {
      const mapped: SimkerdaProposal[] = data.map((row: any) => {
        const resolvedOpd = row.opd_pengampu || row.opdPengampu || row.opd || 'Bagian Pemerintahan SETDA Kota Bontang';
        return {
          id: row.id,
          nomor_registrasi: row.nomor_registrasi || row.nomorRegistrasi || row.id,
          nomorRegistrasi: row.nomor_registrasi || row.nomorRegistrasi || row.id,
          ticketCode: row.nomor_registrasi || row.nomorRegistrasi || row.ticketCode || row.id,
          user_id: row.user_id || row.userId || row.created_by_user_id,
          userId: row.user_id || row.userId || row.created_by_user_id,
          created_by_user_id: row.created_by_user_id || row.user_id || row.userId,
          applicantInstitution: row.applicant_institution || row.applicantInstitution || '',
          contactPerson: row.contact_person || row.contactPerson,
          phone: row.phone,
          email: row.email,
          category: row.category || 'KSDPK',
          docType: row.doc_type || row.docType || 'MoU',
          docFormat: row.doc_format || row.docFormat,
          subCategory: row.sub_category || row.subCategory,
          documentType: row.document_type || row.documentType,
          judulKerjaSama: row.judul_kerja_sama || row.judulKerjaSama || row.title || '',
          description: row.description,
          submittedDate: row.submitted_date || row.submittedDate,
          status: row.status || 'Menunggu Verifikasi Administrasi (Admin)',
          adminNotes: row.admin_notes || row.adminNotes || row.revision_notes,
          admin_notes: row.admin_notes || row.adminNotes || row.revision_notes,
          tkksdNotes: row.tkksd_notes || row.tkksdNotes,
          tkksdRecommendation: row.tkksd_recommendation || row.tkksdRecommendation,
          tkksdWorkflow: row.tkksd_workflow || row.tkksdWorkflow || {},
          internalMeeting: row.internal_meeting || row.internalMeeting,
          partnerMeeting: row.partner_meeting || row.partnerMeeting,
          fileVerifications: row.file_verifications || row.fileVerifications || {},
          files: row.files || {},
          fileUrls: row.file_urls || row.fileUrls || {},
          file_urls: row.file_urls || row.fileUrls || {},
          filePaths: row.file_paths || row.filePaths || {},
          file_paths: row.file_paths || row.filePaths || {},
          finalSignedPdf: row.final_signed_pdf || row.finalSignedPdf,
          finalSignedPdfUrl: row.final_signed_pdf_url || row.finalSignedPdfUrl,
          final_signed_pdf_url: row.final_signed_pdf_url || row.finalSignedPdfUrl,
          final_signed_pdf: row.final_signed_pdf || row.finalSignedPdf,
          driveUrl: (row.final_signed_pdf_url && (row.final_signed_pdf_url.includes('drive.google.com') || row.final_signed_pdf_url.includes('docs.google.com')))
            ? row.final_signed_pdf_url
            : (row.file_urls?.signedPdf?.includes('drive.google.com') ? row.file_urls.signedPdf : undefined),
          documentUrl: row.final_signed_pdf_url || row.file_urls?.finalSignedPdf || row.file_urls?.signedPdf,
          ksbParentId: row.ksb_parent_id || row.ksbParentId,
          ksbParentTitle: row.ksb_parent_title || row.ksbParentTitle,
          manualKsbFile: row.manual_ksb_file || row.manualKsbFile,
          manualKsbExpiryDate: row.manual_ksb_expiry_date || row.manualKsbExpiryDate,
          isLegacyArsip: row.is_legacy_arsip ?? row.isLegacyArsip ?? false,
          opd: resolvedOpd,
          opdPengampu: resolvedOpd,
          opd_pengampu: resolvedOpd,
          opdTerkait: Array.isArray(row.opd_terkait) ? row.opd_terkait : (row.opd_terkait ? [row.opd_terkait] : []),
          opd_terkait: Array.isArray(row.opd_terkait) ? row.opd_terkait : (row.opd_terkait ? [row.opd_terkait] : []),
          nomorNaskah: row.nomor_naskah || row.nomorNaskah,
          tanggalMulai: row.tanggal_mulai || row.tanggalMulai,
          tanggalSelesai: row.tanggal_selesai || row.tanggalSelesai,
          signedDate: row.signed_date || row.signedDate,
          validUntil: row.valid_until || row.validUntil,
          expiryStatus: row.expiry_status || row.expiryStatus,
          priorityProgramCategory: row.priority_program_category || row.priorityProgramCategory,
          priorityProgramSub: row.priority_program_sub || row.priorityProgramSub,
          urusanList: row.urusan_list || row.urusanList || row.fokus_urusan || row.urusan || (row.details && row.details.urusanList) || [],
          urusan_list: row.urusan_list || row.urusanList || row.fokus_urusan || row.urusan || (row.details && row.details.urusanList) || [],
          dokumen_monev: Array.isArray(row.dokumen_monev) ? row.dokumen_monev : (typeof row.dokumen_monev === 'string' ? (() => { try { return JSON.parse(row.dokumen_monev); } catch { return []; } })() : (row.dokumenMonev || [])),
          dokumenMonev: Array.isArray(row.dokumen_monev) ? row.dokumen_monev : (typeof row.dokumen_monev === 'string' ? (() => { try { return JSON.parse(row.dokumen_monev); } catch { return []; } })() : (row.dokumenMonev || [])),
          jadwal_internal_tanggal: row.jadwal_internal_tanggal || row.internal_meeting?.tanggal || row.internal_meeting?.date,
          jadwal_internal_jam: row.jadwal_internal_jam || row.internal_meeting?.jam,
          jadwal_internal_lokasi: row.jadwal_internal_lokasi || row.internal_meeting?.lokasi,
          surat_undangan_internal_url: row.surat_undangan_internal_url || row.internal_meeting?.surat_undangan_url,
          jadwalInternalTanggal: row.jadwal_internal_tanggal || row.internal_meeting?.tanggal || row.internal_meeting?.date,
          jadwalInternalJam: row.jadwal_internal_jam || row.internal_meeting?.jam,
          jadwalInternalLokasi: row.jadwal_internal_lokasi || row.internal_meeting?.lokasi,
          suratUndanganInternalUrl: row.surat_undangan_internal_url || row.internal_meeting?.surat_undangan_url,
          jadwal_mitra_tanggal: row.jadwal_mitra_tanggal || row.partner_meeting?.tanggal || row.partner_meeting?.date,
          jadwal_mitra_jam: row.jadwal_mitra_jam || row.partner_meeting?.jam,
          jadwal_mitra_lokasi: row.jadwal_mitra_lokasi || row.partner_meeting?.lokasi,
          surat_undangan_mitra_url: row.surat_undangan_mitra_url || row.partner_meeting?.surat_undangan_url,
          jadwalMitraTanggal: row.jadwal_mitra_tanggal || row.partner_meeting?.tanggal || row.partner_meeting?.date,
          jadwalMitraJam: row.jadwal_mitra_jam || row.partner_meeting?.jam,
          jadwalMitraLokasi: row.jadwal_mitra_lokasi || row.partner_meeting?.lokasi,
          suratUndanganMitraUrl: row.surat_undangan_mitra_url || row.partner_meeting?.surat_undangan_url,
        };
      });

      if (mapped.length > 0) {
        safeSaveProposalsToStore(mapped);
      }
      return mapped;
    }

    return getSimkerdaProposals();
  } catch {
    return getSimkerdaProposals();
  }
}

export function generateRegistrationNumber(category: string = 'KSDPK', _count: number = 0): string {
  const year = reportingYear();
  const isKsdd = category.toUpperCase().includes('KSDD');
  const prefix = isKsdd ? 'KSDD' : 'KSDPK';
  // 5 Digit Random Integer (10000 s/d 99999)
  const random5Digit = Math.floor(10000 + Math.random() * 90000);
  return `${prefix}/${random5Digit}/${year}`;
}

// Whitelist of columns that strictly exist in public.simkerda_proposals schema
const ALLOWED_SIMKERDA_PROPOSAL_COLUMNS = new Set([
  'id',
  'nomor_registrasi',
  'nomorRegistrasi',
  'applicant_institution',
  'contact_person',
  'phone',
  'email',
  'category',
  'doc_type',
  'doc_format',
  'sub_category',
  'document_type',
  'judul_kerja_sama',
  'description',
  'submitted_date',
  'status',
  'admin_notes',
  'tkksd_notes',
  'tkksd_recommendation',
  'tkksd_workflow',
  'internal_meeting',
  'partner_meeting',
  'file_verifications',
  'files',
  'file_urls',
  'final_signed_pdf',
  'final_signed_pdf_url',
  'ksb_parent_id',
  'ksb_parent_title',
  'manual_ksb_file',
  'manual_ksb_expiry_date',
  'is_legacy_arsip',
  'opd',
  'opd_pengampu',
  'opd_terkait',
  'nomor_naskah',
  'tanggal_mulai',
  'tanggal_selesai',
  'signed_date',
  'valid_until',
  'expiry_status',
  'priority_program_category',
  'priority_program_sub',
  'urusan_list',
  'dokumen_monev',
  'jadwal_internal_tanggal',
  'jadwal_internal_jam',
  'jadwal_internal_lokasi',
  'surat_undangan_internal_url',
  'jadwal_mitra_tanggal',
  'jadwal_mitra_jam',
  'jadwal_mitra_lokasi',
  'surat_undangan_mitra_url',
  'created_by',
  'created_by_user_id',
  'user_id',
  'email_pic',
  'created_at',
  'updated_at',
]);

export async function saveProposalToSupabase(proposal: SimkerdaProposal, isUpdate?: boolean): Promise<{ success: boolean; error?: string; data?: any }> {
  try {
    const chosenOpd = proposal.opdPengampu || (proposal as any).opd_pengampu || proposal.opd || 'Bagian Pemerintahan SETDA Kota Bontang';
    const effectivePdfUrl = proposal.finalSignedPdfUrl || proposal.driveUrl || proposal.documentUrl || null;
    const effectiveFileUrls = {
      ...(proposal.fileUrls || {}),
      ...(effectivePdfUrl ? { signedPdf: effectivePdfUrl, finalSignedPdf: effectivePdfUrl } : {})
    };

    const effectiveEmail = proposal.email || proposal.email_pic || 'kerjasama@bontangkota.go.id';
    let rawUserId = proposal.created_by || proposal.userId || proposal.user_id || proposal.created_by_user_id;
    if (!rawUserId) {
      const sess = getSimkerdaSession();
      rawUserId = sess?.auth_user_id || sess?.id;
    }
    const validatedCreatedBy = rawUserId && typeof rawUserId === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawUserId) ? rawUserId : undefined;

    const proposalId = proposal.id && !proposal.id.startsWith('simkerda-') 
      ? proposal.id 
      : (proposal.nomor_registrasi || proposal.nomorRegistrasi || proposal.id || `simkerda-${Date.now()}`);
    const nomorRegistrasi = proposal.nomor_registrasi || proposal.nomorRegistrasi || proposalId;

    const rawPayload: any = {
      id: proposalId,
      nomor_registrasi: nomorRegistrasi,
      applicant_institution: proposal.applicantInstitution || (proposal as any).applicant_institution || (proposal as any).mitraName || '',
      contact_person: proposal.contactPerson || (proposal as any).contact_person || 'Bagian Pemerintahan / Mitra',
      phone: proposal.phone || '-',
      email: effectiveEmail,
      email_pic: proposal.email_pic || effectiveEmail,
      category: proposal.category || 'KSDPK',
      doc_type: proposal.docType || (proposal as any).doc_type || 'MoU',
      doc_format: proposal.docFormat || null,
      sub_category: proposal.subCategory || null,
      document_type: proposal.documentType || null,
      judul_kerja_sama: proposal.judulKerjaSama || (proposal as any).judul_kerja_sama || (proposal as any).title || '',
      description: proposal.description || null,
      submitted_date: proposal.submittedDate || (proposal as any).submitted_date || new Date().toISOString(),
      status: proposal.status || 'SUBMITTED',
      admin_notes: proposal.adminNotes || null,
      tkksd_notes: proposal.tkksdNotes || null,
      tkksd_recommendation: proposal.tkksdRecommendation || null,
      tkksd_workflow: proposal.tkksdWorkflow || {},
      internal_meeting: {
        ...(proposal.internalMeeting || {}),
        tanggal: proposal.jadwal_internal_tanggal || proposal.jadwalInternalTanggal || (proposal.internalMeeting as any)?.tanggal || proposal.internalMeeting?.date,
        jam: proposal.jadwal_internal_jam || proposal.jadwalInternalJam || (proposal.internalMeeting as any)?.jam,
        lokasi: proposal.jadwal_internal_lokasi || proposal.jadwalInternalLokasi || (proposal.internalMeeting as any)?.lokasi,
        surat_undangan_url: proposal.surat_undangan_internal_url || proposal.suratUndanganInternalUrl || (proposal.internalMeeting as any)?.surat_undangan_url,
      },
      partner_meeting: {
        ...(proposal.partnerMeeting || {}),
        tanggal: proposal.jadwal_mitra_tanggal || proposal.jadwalMitraTanggal || (proposal.partnerMeeting as any)?.tanggal || proposal.partnerMeeting?.date,
        jam: proposal.jadwal_mitra_jam || proposal.jadwalMitraJam || (proposal.partnerMeeting as any)?.jam,
        lokasi: proposal.jadwal_mitra_lokasi || proposal.jadwalMitraLokasi || (proposal.partnerMeeting as any)?.lokasi,
        surat_undangan_url: proposal.surat_undangan_mitra_url || proposal.suratUndanganMitraUrl || (proposal.partnerMeeting as any)?.surat_undangan_url,
      },
      jadwal_internal_tanggal: proposal.jadwal_internal_tanggal || proposal.jadwalInternalTanggal || null,
      jadwal_internal_jam: proposal.jadwal_internal_jam || proposal.jadwalInternalJam || null,
      jadwal_internal_lokasi: proposal.jadwal_internal_lokasi || proposal.jadwalInternalLokasi || null,
      surat_undangan_internal_url: proposal.surat_undangan_internal_url || proposal.suratUndanganInternalUrl || null,
      jadwal_mitra_tanggal: proposal.jadwal_mitra_tanggal || proposal.jadwalMitraTanggal || null,
      jadwal_mitra_jam: proposal.jadwal_mitra_jam || proposal.jadwalMitraJam || null,
      jadwal_mitra_lokasi: proposal.jadwal_mitra_lokasi || proposal.jadwalMitraLokasi || null,
      surat_undangan_mitra_url: proposal.surat_undangan_mitra_url || proposal.suratUndanganMitraUrl || null,
      file_verifications: proposal.fileVerifications || (proposal as any).file_verifications || {},
      files: proposal.files || {},
      file_urls: effectiveFileUrls,
      final_signed_pdf: proposal.finalSignedPdf || null,
      final_signed_pdf_url: effectivePdfUrl,
      ksb_parent_id: proposal.ksbParentId || null,
      ksb_parent_title: proposal.ksbParentTitle || null,
      manual_ksb_file: proposal.manualKsbFile || null,
      manual_ksb_expiry_date: proposal.manualKsbExpiryDate || null,
      is_legacy_arsip: proposal.isLegacyArsip ?? false,
      opd: chosenOpd,
      opd_pengampu: chosenOpd,
      opd_terkait: proposal.opdTerkait || proposal.opd_terkait || (proposal as any).opd_terkait || [],
      nomor_naskah: proposal.nomorNaskah || null,
      tanggal_mulai: proposal.tanggalMulai || null,
      tanggal_selesai: proposal.tanggalSelesai || null,
      signed_date: proposal.signedDate || null,
      valid_until: proposal.validUntil || null,
      expiry_status: proposal.expiryStatus || null,
      priority_program_category: proposal.priorityProgramCategory || null,
      priority_program_sub: proposal.priorityProgramSub || null,
      urusan_list: proposal.urusan_list || proposal.urusanList || [],
      dokumen_monev: proposal.dokumen_monev || proposal.dokumenMonev || [],
      created_by: validatedCreatedBy,
      user_id: validatedCreatedBy || rawUserId,
      created_by_user_id: validatedCreatedBy || rawUserId,
      updated_at: new Date().toISOString(),
    };

    // Strictly sanitize payload to only include columns recognized in Postgres schema
    const sanitizedPayload: Record<string, any> = {};
    for (const [key, value] of Object.entries(rawPayload)) {
      if (ALLOWED_SIMKERDA_PROPOSAL_COLUMNS.has(key) && value !== undefined) {
        sanitizedPayload[key] = value;
      }
    }

    let data: any = null;
    let error: any = null;

    if (isUpdate) {
      const res = await supabase
        .from('simkerda_proposals')
        .update(sanitizedPayload)
        .eq('id', sanitizedPayload.id)
        .select()
        .maybeSingle();
      data = res.data;
      error = res.error;
    } else {
      // Gunakan .insert() murni saat membuat permohonan baru
      const res = await supabase
        .from('simkerda_proposals')
        .insert(sanitizedPayload)
        .select()
        .maybeSingle();
      data = res.data;
      error = res.error;

      // Fallback otomatis ke update jika proposal dengan ID tersebut sudah ada
      if (error && (error.code === '23505' || error.message?.toLowerCase().includes('duplicate') || error.message?.toLowerCase().includes('already exists'))) {
        const updateRes = await supabase
          .from('simkerda_proposals')
          .update(sanitizedPayload)
          .eq('id', sanitizedPayload.id)
          .select()
          .maybeSingle();
        data = updateRes.data;
        error = updateRes.error;
      }
    }

    // Fallback jika database belum migrasi kolom baru: hapus kolom jadwal tingkat atas dan simpan via jsonb
    if (error && error.message?.includes('column')) {
      const strippedPayload = { ...sanitizedPayload };
      delete strippedPayload.jadwal_internal_tanggal;
      delete strippedPayload.jadwal_internal_jam;
      delete strippedPayload.jadwal_internal_lokasi;
      delete strippedPayload.surat_undangan_internal_url;
      delete strippedPayload.jadwal_mitra_tanggal;
      delete strippedPayload.jadwal_mitra_jam;
      delete strippedPayload.jadwal_mitra_lokasi;
      delete strippedPayload.surat_undangan_mitra_url;

      if (isUpdate) {
        const fbRes = await supabase
          .from('simkerda_proposals')
          .update(strippedPayload)
          .eq('id', strippedPayload.id)
          .select()
          .maybeSingle();
        if (!fbRes.error) {
          data = fbRes.data;
          error = null;
        }
      } else {
        const fbRes = await supabase
          .from('simkerda_proposals')
          .insert(strippedPayload)
          .select()
          .maybeSingle();
        if (!fbRes.error) {
          data = fbRes.data;
          error = null;
        }
      }
    }

    if (error) {
      console.warn('Supabase Save Notice (simkerda_proposals):', error.message);
      const isRlsError = error.message?.toLowerCase().includes('row-level security') || error.message?.toLowerCase().includes('permission denied');
      const userMessage = isRlsError
        ? 'Pemberitahuan RLS: Proposal disimpan di memori/local storage.'
        : error.message;
      return { success: false, error: userMessage };
    }

    if (data?.id) {
      return { success: true, data };
    }
    return { success: true };
  } catch (err: any) {
    console.warn('Supabase Save Exception (simkerda_proposals):', err);
    return { success: false, error: err?.message || 'Gagal menyimpan ke Supabase' };
  }
}

export async function deleteProposalFromSupabase(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from('simkerda_proposals')
      .delete()
      .eq('id', id);

    if (error) {
      console.warn('Supabase delete simkerda_proposals error:', error.message);
      const isRlsError = error.message?.toLowerCase().includes('row-level security') || error.message?.toLowerCase().includes('permission denied');
      const userMessage = isRlsError
        ? 'Anda tidak memiliki hak akses (RLS) untuk menghapus permohonan ini.'
        : error.message;
      return { success: false, error: userMessage };
    }
    return { success: true };
  } catch (err: any) {
    console.error('Failed to delete proposal from Supabase:', err);
    return { success: false, error: err?.message || 'Gagal menghapus dari Supabase' };
  }
}

export function getSimkerdaProposals(): SimkerdaProposal[] {
  if (typeof window === 'undefined') return [];
  const data = localStorage.getItem('simkerda_proposals_db');
  if (!data) {
    return [];
  }
  try {
    const parsed: SimkerdaProposal[] = JSON.parse(data);
    return parsed.filter(
      (p) => p.id !== 'KSDPK-2026-001' && p.id !== 'KSDD-2026-004' && p.id !== 'SNG-2026-012' && p.id !== 'KSDPK-2026-998'
    );
  } catch {
    return [];
  }
}

function notifyStoreChange() {
  if (typeof window !== 'undefined') {
    try {
      window.dispatchEvent(new Event('simkerda_db_updated'));
      window.dispatchEvent(new Event('storage'));
    } catch {
      // Ignore if event dispatching fails in non-browser env
    }
  }
}

export function safeSaveProposalsToStore(proposals: SimkerdaProposal[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('simkerda_proposals_db', JSON.stringify(proposals));
  } catch (err) {
    console.warn('LocalStorage quota warning or save error:', err);
    try {
      const lightweight = proposals.map((p) => {
        const pCopy = { ...p };
        if (pCopy.internalMeeting?.draftFileUrl && pCopy.internalMeeting.draftFileUrl.length > 300000) {
          pCopy.internalMeeting = { ...pCopy.internalMeeting, draftFileUrl: undefined };
        }
        if (pCopy.partnerMeeting?.finalCleanDraftUrl && pCopy.partnerMeeting.finalCleanDraftUrl.length > 300000) {
          pCopy.partnerMeeting = { ...pCopy.partnerMeeting, finalCleanDraftUrl: undefined };
        }
        if (pCopy.tkksdWorkflow?.adminDraftFileUrl && pCopy.tkksdWorkflow.adminDraftFileUrl.length > 300000) {
          pCopy.tkksdWorkflow = { ...pCopy.tkksdWorkflow, adminDraftFileUrl: undefined };
        }
        if (pCopy.finalSignedPdfUrl && pCopy.finalSignedPdfUrl.length > 300000) {
          pCopy.finalSignedPdfUrl = undefined;
        }
        return pCopy;
      });
      localStorage.setItem('simkerda_proposals_db', JSON.stringify(lightweight));
    } catch (innerErr) {
      console.error('Safe LocalStorage fallback failed:', innerErr);
    }
  }
}

export function saveProposalsToLocalStorage(proposals: SimkerdaProposal[]) {
  safeSaveProposalsToStore(proposals);
}

export async function saveSimkerdaProposal(proposal: SimkerdaProposal, isUpdate?: boolean): Promise<{ success: boolean; error?: string; data?: any }> {
  // Ensure standardized official registration number format & consistent ID
  const list = typeof window !== 'undefined' ? getSimkerdaProposals() : [];
  const nomorRegistrasi = proposal.nomor_registrasi || proposal.nomorRegistrasi || (proposal.id && !proposal.id.startsWith('simkerda-') ? proposal.id : generateRegistrationNumber(proposal.category, list.length));

  // Gunakan ID asli yang sudah dibuat di form tamu (misal: KSDD/37046/2026)
  // Hapus fallback simkerda-Date.now() jika proposal.id atau nomorRegistrasi sudah ada
  const proposalId = proposal.id && !proposal.id.startsWith('simkerda-')
    ? proposal.id
    : (nomorRegistrasi || proposal.id || `simkerda-${Date.now()}`);

  proposal.id = proposalId;
  proposal.nomor_registrasi = nomorRegistrasi;
  proposal.nomorRegistrasi = nomorRegistrasi;
  if (!proposal.ticketCode) {
    proposal.ticketCode = nomorRegistrasi;
  }

  // Save to LocalStorage & IndexedDB immediately so user action is never blocked
  if (typeof window !== 'undefined') {
    const current = getSimkerdaProposals();
    const updated = [proposal, ...current.filter(p => p.id !== proposal.id)];
    safeSaveProposalsToStore(updated);
    notifyStoreChange();
  }

  // Asynchronously or background sync with Supabase
  const res = await saveProposalToSupabase(proposal, isUpdate);
  if (!res.success) {
    console.warn('Supabase background sync note:', res.error);
    return res;
  }
  return { success: true, data: res.data };
}

export async function updateSimkerdaProposalStatus(
  id: string, 
  status: any,
  notes?: string,
  recommendation?: any,
  opdPengampu?: string,
  priorityProgramCategory?: string,
  priorityProgramSub?: string,
  opdTerkait?: string[]
) {
  const list = getSimkerdaProposals();
  const defaultNotes = notes || 'Berkas perlu diperbaiki.';
  const updatedFields: any = { 
    status, 
    admin_notes: defaultNotes,
    revision_notes: defaultNotes,
    adminNotes: defaultNotes,
    tkksd_notes: notes || null,
    tkksdNotes: notes || null,
    tkksd_recommendation: recommendation || null,
    tkksdRecommendation: recommendation || null,
    updated_at: new Date().toISOString() 
  };

  if (opdPengampu) {
    updatedFields.opd = opdPengampu;
    updatedFields.opdPengampu = opdPengampu;
    updatedFields.opd_pengampu = opdPengampu;
  }
  if (opdTerkait !== undefined) {
    updatedFields.opdTerkait = opdTerkait;
    updatedFields.opd_terkait = opdTerkait;
  }
  if (priorityProgramCategory) {
    updatedFields.priorityProgramCategory = priorityProgramCategory;
    updatedFields.priority_program_category = priorityProgramCategory;
  }
  if (priorityProgramSub) {
    updatedFields.priorityProgramSub = priorityProgramSub;
    updatedFields.priority_program_sub = priorityProgramSub;
  }

  const isApproved = status === 'Disetujui / Siap Ttd' || status === 'Disetujui / Selesai' || status === 'Disetujui / Terbit Resmi';
  if (isApproved) {
    updatedFields.signedDate = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    updatedFields.signed_date = updatedFields.signedDate;
    updatedFields.validUntil = new Date(new Date().setFullYear(new Date().getFullYear() + 3)).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    updatedFields.valid_until = updatedFields.validUntil;
    updatedFields.expiryStatus = '> 2 Tahun';
    updatedFields.expiry_status = '> 2 Tahun';
  }

  // Update langsung ke Supabase dengan pencocokan ganda (ID atau Nomor Registrasi)
  try {
    const { error } = await supabase
      .from('simkerda_proposals')
      .update(updatedFields)
      .or(`id.eq.${id},nomor_registrasi.eq.${id}`);

    if (error) {
      console.error('Gagal memperbarui status di Supabase:', error.message);
    }
  } catch (err: any) {
    console.error('Supabase update exception:', err);
  }

  // Update state lokal
  const updatedList = list.map(item => 
    (item.id === id || item.nomor_registrasi === id || item.nomorRegistrasi === id) 
      ? { ...item, ...updatedFields } 
      : item
  );
  safeSaveProposalsToStore(updatedList);
  notifyStoreChange();
  return { success: true };
}

export function calculateEwsCategory(tanggalSelesai?: string): string {
  if (!tanggalSelesai) return 'Belum Diatur';
  const end = new Date(tanggalSelesai);
  if (isNaN(end.getTime())) return 'Belum Diatur';
  
  const now = new Date();
  const diffTime = end.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays <= 0) {
    return 'Kadaluarsa';
  } else if (diffDays <= 90) {
    return '< 3 Bulan';
  } else if (diffDays <= 180) {
    return '3 - 6 Bulan';
  } else if (diffDays <= 365) {
    return '> 6 Bulan s.d 1 Tahun';
  } else if (diffDays <= 730) {
    return '> 1 Tahun s.d 2 Tahun';
  } else {
    return '> 2 Tahun';
  }
}

export function calculateExpiryStatus(tanggalSelesai?: string): string {
  return calculateEwsCategory(tanggalSelesai);
}

export function updateSimkerdaFileVerifications(
  id: string,
  verifications: SimkerdaProposal['fileVerifications'],
  overallAdminNotes?: string,
  selectedOpdPengampu?: string,
  naskahDetails?: {
    nomorNaskah?: string;
    tanggalMulai?: string;
    tanggalSelesai?: string;
  },
  priorityProgramCategory?: string,
  priorityProgramSub?: string,
  opdTerkait?: string[]
) {
  if (typeof window !== 'undefined') {
    const list = getSimkerdaProposals();
    const hasRevisionsNeeded = Object.values(verifications || {}).some(
      (item) => item?.status === 'Perlu Revisi'
    );
    const newStatus = hasRevisionsNeeded
      ? 'Perlu Revisi Administrasi'
      : 'Dalam Pembahasan TKKSD';

    let updatedItem: SimkerdaProposal | null = null;
    const updated: SimkerdaProposal[] = list.map((item): SimkerdaProposal => {
      if (item.id === id || item.nomor_registrasi === id || item.nomorRegistrasi === id) {
        const expiryStatus = naskahDetails?.tanggalSelesai 
          ? calculateExpiryStatus(naskahDetails.tanggalSelesai) 
          : item.expiryStatus;

        const opdVal = selectedOpdPengampu || item.opdPengampu || item.opd || 'Bagian Pemerintahan SETDA Kota Bontang';

        const newItem: SimkerdaProposal = {
          ...item,
          status: newStatus as SimkerdaProposal['status'],
          fileVerifications: verifications,
          ...(overallAdminNotes ? { adminNotes: overallAdminNotes, admin_notes: overallAdminNotes } : {}),
          opdPengampu: opdVal,
          opd: opdVal,
          opd_pengampu: opdVal,
          ...(opdTerkait !== undefined ? { opdTerkait, opd_terkait: opdTerkait } : {}),
          ...(priorityProgramCategory ? { priorityProgramCategory, priority_program_category: priorityProgramCategory } : {}),
          ...(priorityProgramSub ? { priorityProgramSub, priority_program_sub: priorityProgramSub } : {}),
          ...(naskahDetails?.nomorNaskah !== undefined ? { nomorNaskah: naskahDetails.nomorNaskah, nomor_naskah: naskahDetails.nomorNaskah } : {}),
          ...(naskahDetails?.tanggalMulai !== undefined ? { tanggalMulai: naskahDetails.tanggalMulai, signedDate: naskahDetails.tanggalMulai } : {}),
          ...(naskahDetails?.tanggalSelesai !== undefined ? { 
            tanggalSelesai: naskahDetails.tanggalSelesai, 
            validUntil: naskahDetails.tanggalSelesai,
            expiryStatus
          } : {}),
        };
        updatedItem = newItem;
        return newItem;
      }
      return item;
    });
    safeSaveProposalsToStore(updated);
    if (updatedItem) saveProposalToSupabase(updatedItem).catch(() => {});
    notifyStoreChange();
  }
}

export function saveSimkerdaNaskahDetails(
  id: string,
  details: {
    nomorNaskah?: string;
    tanggalMulai?: string;
    tanggalSelesai?: string;
    finalSignedPdf?: string;
    finalSignedPdfUrl?: string;
    driveUrl?: string;
    documentUrl?: string;
    attachmentMethod?: 'upload' | 'link';
  }
) {
  if (typeof window !== 'undefined') {
    const list = getSimkerdaProposals();
    let updatedItem: SimkerdaProposal | null = null;
    const updated = list.map((item): SimkerdaProposal => {
      if (item.id === id || item.nomor_registrasi === id || item.nomorRegistrasi === id) {
        const expiryStatus = details.tanggalSelesai 
          ? calculateExpiryStatus(details.tanggalSelesai) 
          : item.expiryStatus;

        const signedDateVal = details.tanggalMulai || item.signedDate || new Date().toLocaleDateString('id-ID');
        const validUntilVal = details.tanggalSelesai || item.validUntil || new Date(new Date().setFullYear(new Date().getFullYear() + 3)).toLocaleDateString('id-ID');
        const effectiveFileUrl = details.finalSignedPdfUrl || details.driveUrl || details.documentUrl;

        updatedItem = {
          ...item,
          status: 'Disetujui / Terbit Resmi',
          ...(details.nomorNaskah !== undefined ? { nomorNaskah: details.nomorNaskah, nomor_naskah: details.nomorNaskah } : {}),
          ...(details.tanggalMulai !== undefined ? { tanggalMulai: details.tanggalMulai, tanggal_mulai: details.tanggalMulai, signedDate: signedDateVal, signed_date: signedDateVal } : {}),
          ...(details.tanggalSelesai !== undefined ? { 
            tanggalSelesai: details.tanggalSelesai, 
            tanggal_selesai: details.tanggalSelesai, 
            validUntil: validUntilVal,
            valid_until: validUntilVal,
            expiryStatus,
            expiry_status: expiryStatus
          } : {}),
          ...(details.finalSignedPdf ? { finalSignedPdf: details.finalSignedPdf, final_signed_pdf: details.finalSignedPdf } : {}),
          ...(details.finalSignedPdfUrl ? { finalSignedPdfUrl: details.finalSignedPdfUrl, final_signed_pdf_url: details.finalSignedPdfUrl } : {}),
          ...(details.driveUrl !== undefined ? { driveUrl: details.driveUrl, drive_url: details.driveUrl } : {}),
          ...(details.documentUrl !== undefined ? { documentUrl: details.documentUrl, document_url: details.documentUrl } : {}),
          ...(details.attachmentMethod !== undefined ? { attachmentMethod: details.attachmentMethod, attachment_method: details.attachmentMethod } : {}),
          fileUrls: {
            ...item.fileUrls,
            ...(effectiveFileUrl ? { signedPdf: effectiveFileUrl, finalSignedPdf: effectiveFileUrl } : {}),
          },
          file_urls: {
            ...(item.file_urls || {}),
            ...(effectiveFileUrl ? { signedPdf: effectiveFileUrl, finalSignedPdf: effectiveFileUrl, final_signed_pdf_url: effectiveFileUrl } : {}),
          }
        };
        return updatedItem;
      }
      return item;
    });
    safeSaveProposalsToStore(updated);
    if (updatedItem) saveProposalToSupabase(updatedItem).catch(() => {});
    notifyStoreChange();
  }
}

export function saveSimkerdaInternalMeeting(
  id: string,
  meetingData: { date: string; notes: string; draftFile: string; draftFileUrl?: string; isRapatInternalSelesai?: boolean },
  advanceToStep4: boolean = false
) {
  if (typeof window !== 'undefined') {
    const list = getSimkerdaProposals();
    let updatedItem: SimkerdaProposal | null = null;
    const updated = list.map((item) => {
      if (item.id === id || item.nomor_registrasi === id || item.nomorRegistrasi === id) {
        updatedItem = {
          ...item,
          status: (advanceToStep4 ? 'Dalam Pembahasan Bersama Mitra' : 'Dalam Pembahasan Internal TKKSD') as SimkerdaProposal['status'],
          internalMeeting: {
            ...meetingData,
            isRapatInternalSelesai: advanceToStep4 ? true : (meetingData.isRapatInternalSelesai ?? false),
          },
        };
        return updatedItem;
      }
      return item;
    });
    safeSaveProposalsToStore(updated);
    if (updatedItem) saveProposalToSupabase(updatedItem).catch(() => {});
    notifyStoreChange();
  }
}

export function completeInternalMeetingAndAdvanceToPartner(id: string) {
  if (typeof window !== 'undefined') {
    const list = getSimkerdaProposals();
    let updatedItem: SimkerdaProposal | null = null;
    const updated = list.map((item) => {
      if (item.id === id || item.nomor_registrasi === id || item.nomorRegistrasi === id) {
        updatedItem = {
          ...item,
          status: 'Dalam Pembahasan Bersama Mitra' as SimkerdaProposal['status'],
          internalMeeting: item.internalMeeting ? {
            ...item.internalMeeting,
            isRapatInternalSelesai: true,
          } : {
            date: new Date().toLocaleDateString('id-ID'),
            notes: 'Hasil rapat internal TKKSD telah diselesaikan dan diterbitkan ke Mitra.',
            draftFile: 'Draft_Hasil_Pembahasan_TKKSD.pdf',
            isRapatInternalSelesai: true,
          },
        };
        return updatedItem;
      }
      return item;
    });
    safeSaveProposalsToStore(updated);
    if (updatedItem) saveProposalToSupabase(updatedItem).catch(() => {});
    notifyStoreChange();
  }
}

export function saveSimkerdaPartnerMeeting(
  id: string,
  meetingData: { date: string; baNotes: string; finalCleanDraft: string; finalCleanDraftUrl?: string }
) {
  if (typeof window !== 'undefined') {
    const list = getSimkerdaProposals();
    let updatedItem: SimkerdaProposal | null = null;
    const updated = list.map((item) => {
      if (item.id === id || item.nomor_registrasi === id || item.nomorRegistrasi === id) {
        updatedItem = {
          ...item,
          status: 'Dalam Pembahasan Bersama Mitra' as SimkerdaProposal['status'],
          partnerMeeting: meetingData,
        };
        return updatedItem;
      }
      return item;
    });
    safeSaveProposalsToStore(updated);
    if (updatedItem) saveProposalToSupabase(updatedItem).catch(() => {});
    notifyStoreChange();
  }
}

export async function saveSimkerdaProposalRevision(
  id: string,
  revisedFiles: {
    suratPermohonan?: string;
    suratPermohonanUrl?: string;
    kakProposal?: string;
    kakProposalUrl?: string;
    draftNaskah?: string;
    draftNaskahUrl?: string;
  },
  applicantRevisionNotes?: string
): Promise<{ success: boolean; error?: string; data?: any }> {
  if (typeof window !== 'undefined') {
    const list = getSimkerdaProposals();
    let updatedItem: SimkerdaProposal | null = null;
    const updated = list.map((item) => {
      if (item.id === id || item.nomor_registrasi === id || item.nomorRegistrasi === id) {
        const updatedVerifications = { ...(item.fileVerifications || {}) };
        if (revisedFiles.suratPermohonan) {
          updatedVerifications.suratPermohonan = { status: 'Telah Diperbarui', note: 'Berkas perbaikan baru telah diunggah pemohon.' };
        }
        if (revisedFiles.kakProposal) {
          updatedVerifications.kakProposal = { status: 'Telah Diperbarui', note: 'Berkas perbaikan baru telah diunggah pemohon.' };
        }
        if (revisedFiles.draftNaskah) {
          updatedVerifications.draftNaskah = { status: 'Telah Diperbarui', note: 'Berkas perbaikan baru telah diunggah pemohon.' };
        }

        updatedItem = {
          ...item,
          status: 'Menunggu Verifikasi Administrasi (Admin)' as const,
          files: {
            ...item.files,
            ...(revisedFiles.suratPermohonan ? { suratPermohonan: revisedFiles.suratPermohonan } : {}),
            ...(revisedFiles.kakProposal ? { kakProposal: revisedFiles.kakProposal } : {}),
            ...(revisedFiles.draftNaskah ? { draftNaskah: revisedFiles.draftNaskah } : {}),
          },
          fileUrls: {
            ...item.fileUrls,
            ...(revisedFiles.suratPermohonanUrl ? { suratPermohonan: revisedFiles.suratPermohonanUrl, surat_permohonan: revisedFiles.suratPermohonanUrl } : {}),
            ...(revisedFiles.kakProposalUrl ? { kakProposal: revisedFiles.kakProposalUrl, kak_proposal: revisedFiles.kakProposalUrl, proposal: revisedFiles.kakProposalUrl } : {}),
            ...(revisedFiles.draftNaskahUrl ? { draftNaskah: revisedFiles.draftNaskahUrl, draft_naskah: revisedFiles.draftNaskahUrl } : {}),
          },
          file_urls: {
            ...(item.file_urls || {}),
            ...(revisedFiles.suratPermohonanUrl ? { suratPermohonan: revisedFiles.suratPermohonanUrl, surat_permohonan: revisedFiles.suratPermohonanUrl } : {}),
            ...(revisedFiles.kakProposalUrl ? { kakProposal: revisedFiles.kakProposalUrl, kak_proposal: revisedFiles.kakProposalUrl, proposal: revisedFiles.kakProposalUrl } : {}),
            ...(revisedFiles.draftNaskahUrl ? { draftNaskah: revisedFiles.draftNaskahUrl, draft_naskah: revisedFiles.draftNaskahUrl } : {}),
          },
          fileVerifications: updatedVerifications,
          adminNotes: applicantRevisionNotes 
            ? `[Revisi Terkirim Pemohon]: ${applicantRevisionNotes} (Catatan Admin Sebelumnya: ${item.adminNotes || '-'})`
            : item.adminNotes,
          admin_notes: applicantRevisionNotes 
            ? `[Revisi Terkirim Pemohon]: ${applicantRevisionNotes} (Catatan Admin Sebelumnya: ${item.adminNotes || '-'})`
            : item.adminNotes,
        };
        return updatedItem;
      }
      return item;
    });

    safeSaveProposalsToStore(updated);
    notifyStoreChange();

    if (updatedItem) {
      try {
        const item = updatedItem as SimkerdaProposal;
        // Update langsung ke database Supabase dengan status eksplisit
        const { data: dbData, error: dbError } = await supabase
          .from('simkerda_proposals')
          .update({
            status: 'Menunggu Verifikasi Administrasi (Admin)',
            files: item.files || {},
            file_urls: item.file_urls || item.fileUrls || {},
            file_verifications: item.fileVerifications || {},
            admin_notes: item.admin_notes || item.adminNotes || null,
            updated_at: new Date().toISOString(),
          })
          .eq('id', item.id)
          .select()
          .maybeSingle();

        if (dbError) {
          console.warn('Update langsung simkerda_proposals bermasalah, mencoba fallback upsert:', dbError.message);
          const fbRes = await saveProposalToSupabase(item);
          if (!fbRes.success) {
            console.error('Gagal memperbarui permohonan ke Supabase:', fbRes.error);
            return { success: false, error: fbRes.error || dbError.message };
          }
          return { success: true, data: fbRes.data };
        }

        return { success: true, data: dbData };
      } catch (err: any) {
        console.error('Exception saat mengirim revisi ke Supabase:', err);
        return { success: false, error: err?.message || 'Gagal mengirim revisi ke server' };
      }
    }
  }
  return { success: true };
}

export function clearSimkerdaProposalsStore() {
  if (typeof window !== 'undefined') {
    safeSaveProposalsToStore([]);
    notifyStoreChange();
  }
}

export function deleteSimkerdaProposal(id: string) {
  if (typeof window !== 'undefined') {
    const list = getSimkerdaProposals();
    const updated = list.filter(p => p.id !== id);
    safeSaveProposalsToStore(updated);
    deleteProposalFromSupabase(id).catch(() => {});
    notifyStoreChange();
  }
}

export function calculateDaysLeft(endDateStr?: string): number | null {
  if (!endDateStr) return null;
  let targetDate: Date | null = null;
  if (endDateStr.includes('-')) {
    targetDate = new Date(endDateStr);
  } else {
    try {
      const parts = endDateStr.trim().split(' ');
      if (parts.length === 3) {
        const months: Record<string, number> = {
          Jan: 0, Feb: 1, Mar: 2, Apr: 3, Mei: 4, Jun: 5,
          Jul: 6, Agu: 7, Agt: 7, Sep: 8, Okt: 9, Nov: 10, Des: 11
        };
        const day = parseInt(parts[0], 10);
        const month = months[parts[1]] ?? 7;
        const year = parseInt(parts[2], 10);
        targetDate = new Date(year, month, day);
      }
    } catch {
      targetDate = null;
    }
  }
  if (!targetDate || isNaN(targetDate.getTime())) return null;
  const diffMs = targetDate.getTime() - new Date().getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function formatRemainingExpiryTime(endDateStr?: string): string {
  const daysLeft = calculateDaysLeft(endDateStr);
  if (daysLeft === null) return 'Masa berlaku belum ditentukan';
  if (daysLeft <= 0) return 'Expired / Kadaluarsa';
  
  const years = Math.floor(daysLeft / 365);
  const remainingDaysAfterYears = daysLeft % 365;
  const months = Math.floor(remainingDaysAfterYears / 30);
  
  let formatted = '';
  if (years > 0) formatted += `${years} Tahun `;
  if (months > 0) formatted += `${months} Bulan `;
  if (years === 0 && months === 0) formatted += `${daysLeft} Hari `;
  
  formatted += `(${daysLeft} Hari Lagi)`;
  
  if (daysLeft <= 90) formatted += ' - 🔴 Kritis';
  else if (daysLeft <= 180) formatted += ' - ⚠️ Waspada';
  
  return formatted;
}

export async function updateSimkerdaTkksdWorkflowData(
  id: string,
  workflowUpdates: Partial<NonNullable<SimkerdaProposal['tkksdWorkflow']>>,
  newStatus?: SimkerdaProposal['status']
): Promise<SimkerdaProposal | null> {
  const list = getSimkerdaProposals();
  let updatedItem: SimkerdaProposal | null = null;
  const updated: SimkerdaProposal[] = list.map((item): SimkerdaProposal => {
    if (item.id === id || item.nomor_registrasi === id || item.nomorRegistrasi === id) {
      const mergedWorkflow = {
        ...(item.tkksdWorkflow || {}),
        ...workflowUpdates,
      };

      // AUTO-SYNC FASE 2: When TKKSD finalises admin draft upload & internal BA
      let internalMeetingUpdate = item.internalMeeting;
      const isDraftDone = workflowUpdates.adminDraftDone === true ||
        mergedWorkflow.adminDraftDone === true ||
        newStatus === 'Dalam Pembahasan Bersama Mitra' ||
        newStatus === 'Dalam Proses Penandatanganan Pimpinan & Registrasi';

      if (isDraftDone || workflowUpdates.adminDraftFile || workflowUpdates.internalBaFile) {
        const draftFileName = workflowUpdates.adminDraftFile || mergedWorkflow.adminDraftFile || item.internalMeeting?.draftFile || 'Draft_Hasil_Pembahasan_Internal_TKKSD.pdf';
        const draftFileUrl = workflowUpdates.adminDraftFileUrl || mergedWorkflow.adminDraftFileUrl || item.internalMeeting?.draftFileUrl;
        const baFileName = workflowUpdates.internalBaFile || mergedWorkflow.internalBaFile || item.internalMeeting?.baFile;
        const baFileUrl = workflowUpdates.internalBaFileUrl || mergedWorkflow.internalBaFileUrl || item.internalMeeting?.baFileUrl;

        internalMeetingUpdate = {
          date: item.internalMeeting?.date || new Date().toLocaleDateString('id-ID'),
          notes: item.internalMeeting?.notes || `Pembahasan internal TKKSD selesai. Draf ${mergedWorkflow.adminDraftCategory || 'naskah'} & Berita Acara Internal telah disiapkan oleh Bagian Pemerintahan SETDA.`,
          draftFile: draftFileName,
          draftFileUrl: draftFileUrl,
          baFile: baFileName,
          baFileUrl: baFileUrl,
          isRapatInternalSelesai: true,
        };
      }

      // AUTO-SYNC FASE 3: When TKKSD finalises partner meeting & final clean draft
      let partnerMeetingUpdate = item.partnerMeeting;
      if (mergedWorkflow.stage2Done || workflowUpdates.finalDraftFile || workflowUpdates.baFile) {
        const finalDraftName = workflowUpdates.finalDraftFile || mergedWorkflow.finalDraftFile || item.partnerMeeting?.finalCleanDraft || 'Draft_Hasil_Pembahasan_Bersama.pdf';
        const finalDraftUrl = workflowUpdates.finalDraftFileUrl || mergedWorkflow.finalDraftFileUrl || item.partnerMeeting?.finalCleanDraftUrl;
        const partnerBaName = workflowUpdates.baFile || mergedWorkflow.baFile || item.partnerMeeting?.baFile;
        const partnerBaUrl = workflowUpdates.baFileUrl || mergedWorkflow.baFileUrl || item.partnerMeeting?.baFileUrl;

        partnerMeetingUpdate = {
          date: item.partnerMeeting?.date || new Date().toLocaleDateString('id-ID'),
          baNotes: item.partnerMeeting?.baNotes || `Pembahasan bersama Mitra & OPD Pengampu selesai. Draf naskah hasil pembahasan bersama disepakati.`,
          finalCleanDraft: finalDraftName,
          finalCleanDraftUrl: finalDraftUrl,
          baFile: partnerBaName,
          baFileUrl: partnerBaUrl,
        };
      }

      const isSentToSuperAdmin = Boolean(
        mergedWorkflow.stage3Done ||
        (mergedWorkflow as Record<string, any>).isSentToSuperAdmin ||
        newStatus === 'Dalam Proses Penandatanganan Pimpinan & Registrasi'
      );

      const resolvedItem: SimkerdaProposal = {
        ...item,
        status: newStatus || item.status,
        ...(isSentToSuperAdmin ? { isSentToSuperAdmin: true, currentStage: 'SUPER_ADMIN_INVENTORY', tkksdCompletedAt: new Date().toISOString() } : {}),
        tkksdWorkflow: {
          ...mergedWorkflow,
          ...(isSentToSuperAdmin ? { isSentToSuperAdmin: true } : {})
        },
        internalMeeting: internalMeetingUpdate,
        partnerMeeting: partnerMeetingUpdate,
        updated_at: new Date().toISOString(),
      };
      updatedItem = resolvedItem;
      return resolvedItem;
    }
    return item;
  });

  safeSaveProposalsToStore(updated);
  if (updatedItem) {
    await saveProposalToSupabase(updatedItem);
  }
  notifyStoreChange();
  return updatedItem;
}
