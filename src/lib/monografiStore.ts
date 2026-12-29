'use client';

import { reportingYear } from '@/lib/dateUtils';
import * as XLSX from 'xlsx';
import { supabase } from '@/lib/db';

// ============================================================
// MONOGRAFI KELURAHAN COMPLETE DATA INTERFACES
// ============================================================

export interface RiwayatJabatanItem {
  id?: string;
  jabatan: string;
  tahun: string; // Contoh: "2022 - 2024" atau "2024"
}

export interface MonografiRecord {
  id?: string;
  // 1. IDENTITAS KELURAHAN
  nama_kelurahan: string;
  tahun_pembentukan: string | number;
  dasar_hukum: string;
  kode_wilayah: string;
  kode_pos: string;
  kecamatan: string;
  kota: string; // Auto-fill & READ-ONLY / LOCKED -> "Kota Bontang"
  provinsi: string; // Auto-fill & READ-ONLY / LOCKED -> "Provinsi Kalimantan Timur"

  // 2. DATA UMUM
  tipologi_kelurahan: string;
  luas_wilayah: number; // Ha
  batas_wilayah: {
    utara: string;
    selatan: string;
    barat: string;
    timur: string;
  };
  orbitrasi?: {
    jarak_ke_kecamatan?: string | number;
    jarak_ke_kota?: string | number;
    jarak_ke_kabupaten?: string | number;
    jarak_ke_provinsi?: string | number;
  };
  jumlah_penduduk?: {
    laki_laki?: number;
    perempuan?: number;
    jumlah_kk?: number;
    usia_0_15?: number;
    usia_15_65?: number;
    usia_diatas_66?: number;
  };
  pekerjaan?: {
    pns?: number;
    tni_polri?: number;
    swasta?: number;
    karyawan_abri_pns_swasta?: number;
    wiraswasta?: number;
    tani?: number;
    pertukangan?: number;
    buruh_tani?: number;
    pensiunan?: number;
    nelayan?: number;
    pemulung?: number;
    jasa?: number;
  };
  tingkat_pendidikan?: {
    umum?: {
      tk?: number;
      sd?: number;
      smp?: number;
      sma?: number;
      d1_d3?: number;
      sarjana?: number;
      pascasarjana?: number;
    };
    khusus?: {
      pesantren?: number;
      keagamaan?: number;
      slb?: number;
      kursus_keterampilan?: number;
    };
  };
  jumlah_penduduk_miskin?: number;
  umr_kota?: number;
  sarana_prasarana?: {
    kesehatan_pemerintahan?: {
      kantor_kelurahan?: string | number; // 'Permanen' | 'Non Permanen' | 'Semi Permanen'
      puskesmas?: number;
      posyandu?: number;
      poliklinik?: number;
    };
    gedung_sekolah?: {
      paud?: number;
      tk?: number;
      sd?: number;
      smp?: number;
      sma?: number;
      perguruan_tinggi?: number;
    };
    sarana_ibadah?: {
      masjid?: number;
      mushola?: number;
      gereja?: number;
      pura?: number;
      vihara?: number;
      klenteng?: number;
    };
    prasarana_umum?: {
      olahraga?: number;
      kesenian_budaya?: number;
      balai_pertemuan?: number;
    };
  };
  sarana_ibadah?: {
    masjid?: number;
    mushola?: number;
    gereja?: number;
    pura?: number;
    vihara?: number;
    klenteng?: number;
  };
  prasarana_umum?: {
    olahraga?: number;
    kesenian_budaya?: number;
    balai_pertemuan?: number;
  };

  // 3. DATA PERSONIL KELURAHAN
  lurah_tmt?: string;
  seklur_tmt?: string;
  lurah: {
    nama: string;
    pangkat: string;
    nip: string;
    pendidikan: string;
    tmt?: string;
    jenis_kelamin: string;
    riwayat_jabatan: string;
    riwayat_jabatan_list?: RiwayatJabatanItem[];
  };
  lurah_career_history?: RiwayatJabatanItem[];
  sekretaris_lurah: {
    nama: string;
    pangkat: string;
    nip: string;
    pendidikan: string;
    tmt?: string;
    jenis_kelamin: string;
    riwayat_jabatan: string;
    riwayat_jabatan_list?: RiwayatJabatanItem[];
  };
  sekretaris_career_history?: RiwayatJabatanItem[];
  jumlah_pegawai: {
    gol_1: number;
    gol_2: number;
    gol_3: number;
    gol_4: number;
  };

  // 4. DATA KEWENANGAN
  urusan_wajib: Array<{ bidang: string; urusan: string }>;
  urusan_pilihan: Array<{ bidang: string; urusan: string }>;

  // 5. JUMLAH PROGRAM YANG DITERIMA KELURAHAN
  program_pusat: Array<{ nama_program: string; besar_anggaran: number | string }>;
  program_provinsi: Array<{ nama_program: string; besar_anggaran: number | string }>;
  program_kota: Array<{ nama_program: string; besar_anggaran: number | string }>;

  // 6. DATA KEUANGAN
  anggaran_apbd_kota: number;
  skpd: string;
  bantuan_keuangan: {
    pusat: number;
    provinsi: number;
    kota: number;
    hibah: number;
    sumbangan: number;
    swadaya: number;
  };

  // 7. KELEMBAGAAN
  lpm: {
    jumlah_pengurus: number;
    jumlah_anggota: number;
    jumlah_kegiatan_per_bulan: number;
    dana_dikelola: number;
  };
  pkk: {
    jumlah_pengurus: number;
    jumlah_anggota: number;
    jumlah_kegiatan_per_bulan: number;
    jumlah_buku_administrasi: number;
    dana_dikelola: number;
  };
  rt_rw: {
    jumlah_rw: number;
    jumlah_rt: number;
    penghasilan_ketua_rw_bulan: number;
    penghasilan_ketua_rt_bulan: number;
  };
  karang_taruna: {
    jenis_karang_taruna: string;
    jumlah_karang_taruna: number; // unit
    jumlah_anggota?: number; // anggota
  };
  lembaga_lainnya: Array<{ nama_lembaga: string; jumlah_pengurus: number }>;

  // 8. KETENTRAMAN DAN KETERTIBAN
  linmas_count: number;
  pos_kamling_count: number;
  operasi_penertiban_count: number;
  kejadian_kriminal: {
    pencurian: number;
    pemerkosaan: number;
    kenakalan_remaja: number;
    pembunuhan: number;
    perampokan: number;
    penipuan: number;
  };
  kejadian_bencana_count: number;
  pos_bencana_count: number;
  pembalakan_liar_count: number;
  pos_hutan_lindung_count: number;

  // Metadata & Status Workflow
  status?: MonografiStatus;
  catatan_verifikator?: string;
  tanggal_pengiriman?: string;
  periode_semester?: 'Semester I' | 'Semester II';
  tahun_anggaran?: number;
  updated_at?: string;
}

export type MonografiStatus = 'draf' | 'menunggu_verifikasi' | 'perlu_revisi' | 'terverifikasi';

// ============================================================
// DEFAULT FACTORY FUNCTION FOR KELURAHAN RECORD
// ============================================================

export function createDefaultMonografiRecord(
  namaKelurahan: string,
  kecamatan: string,
  overrides?: Partial<MonografiRecord>
): MonografiRecord {
  return {
    nama_kelurahan: namaKelurahan,
    tahun_pembentukan: '',
    dasar_hukum: '',
    kode_wilayah: '',
    kode_pos: '',
    kecamatan: kecamatan,
    kota: 'Kota Bontang',
    provinsi: 'Provinsi Kalimantan Timur',

    tipologi_kelurahan: '',
    luas_wilayah: 0,
    batas_wilayah: {
      utara: '',
      selatan: '',
      barat: '',
      timur: '',
    },
    orbitrasi: {
      jarak_ke_kecamatan: 0,
      jarak_ke_kota: 0,
      jarak_ke_kabupaten: 0,
      jarak_ke_provinsi: 0,
    },
    jumlah_penduduk: {
      laki_laki: 0,
      perempuan: 0,
      jumlah_kk: 0,
      usia_0_15: 0,
      usia_15_65: 0,
      usia_diatas_66: 0,
    },
    pekerjaan: {
      pns: 0,
      tni_polri: 0,
      swasta: 0,
      karyawan_abri_pns_swasta: 0,
      wiraswasta: 0,
      tani: 0,
      pertukangan: 0,
      buruh_tani: 0,
      pensiunan: 0,
      nelayan: 0,
      pemulung: 0,
      jasa: 0,
    },
    tingkat_pendidikan: {
      umum: {
        tk: 0,
        sd: 0,
        smp: 0,
        sma: 0,
        d1_d3: 0,
        sarjana: 0,
        pascasarjana: 0,
      },
      khusus: {
        pesantren: 0,
        keagamaan: 0,
        slb: 0,
        kursus_keterampilan: 0,
      },
    },
    jumlah_penduduk_miskin: 0,
    umr_kota: 3549307,
    sarana_prasarana: {
      kesehatan_pemerintahan: {
        kantor_kelurahan: 'Permanen',
        puskesmas: 0,
        posyandu: 0,
        poliklinik: 0,
      },
      gedung_sekolah: {
        paud: 0,
        tk: 0,
        sd: 0,
        smp: 0,
        sma: 0,
        perguruan_tinggi: 0,
      },
      sarana_ibadah: {
        masjid: 0,
        mushola: 0,
        gereja: 0,
        pura: 0,
        vihara: 0,
        klenteng: 0,
      },
      prasarana_umum: {
        olahraga: 0,
        kesenian_budaya: 0,
        balai_pertemuan: 0,
      },
    },
    sarana_ibadah: {
      masjid: 0,
      mushola: 0,
      gereja: 0,
      pura: 0,
      vihara: 0,
      klenteng: 0,
    },
    prasarana_umum: {
      olahraga: 0,
      kesenian_budaya: 0,
      balai_pertemuan: 0,
    },

    lurah_tmt: '',
    seklur_tmt: '',
    lurah: {
      nama: '',
      pangkat: '',
      nip: '',
      pendidikan: '',
      tmt: '',
      jenis_kelamin: 'Laki-Laki',
      riwayat_jabatan: 'Sekretaris Kelurahan Loktuan (2020 - 2023)',
      riwayat_jabatan_list: [
        { jabatan: 'Sekretaris Kelurahan Loktuan', tahun: '2020 - 2023' }
      ],
    },
    lurah_career_history: [
      { jabatan: 'Sekretaris Kelurahan Loktuan', tahun: '2020 - 2023' }
    ],
    sekretaris_lurah: {
      nama: '',
      pangkat: '',
      nip: '',
      pendidikan: '',
      tmt: '',
      jenis_kelamin: 'Perempuan',
      riwayat_jabatan: '',
      riwayat_jabatan_list: [],
    },
    sekretaris_career_history: [],
    jumlah_pegawai: {
      gol_1: 0,
      gol_2: 0,
      gol_3: 0,
      gol_4: 0,
    },

    urusan_wajib: [],
    urusan_pilihan: [],

    program_pusat: [],
    program_provinsi: [],
    program_kota: [],

    anggaran_apbd_kota: 0,
    skpd: '',
    bantuan_keuangan: {
      pusat: 0,
      provinsi: 0,
      kota: 0,
      hibah: 0,
      sumbangan: 0,
      swadaya: 0,
    },

    lpm: {
      jumlah_pengurus: 0,
      jumlah_anggota: 0,
      jumlah_kegiatan_per_bulan: 0,
      dana_dikelola: 0,
    },
    pkk: {
      jumlah_pengurus: 0,
      jumlah_anggota: 0,
      jumlah_kegiatan_per_bulan: 0,
      jumlah_buku_administrasi: 0,
      dana_dikelola: 0,
    },
    rt_rw: {
      jumlah_rw: 0,
      jumlah_rt: 0,
      penghasilan_ketua_rw_bulan: 1250000,
      penghasilan_ketua_rt_bulan: 1000000,
    },
    karang_taruna: {
      jenis_karang_taruna: 'Karang Taruna Kelurahan',
      jumlah_karang_taruna: 1,
      jumlah_anggota: 0,
    },
    lembaga_lainnya: [],

    linmas_count: 0,
    pos_kamling_count: 0,
    operasi_penertiban_count: 0,
    kejadian_kriminal: {
      pencurian: 0,
      pemerkosaan: 0,
      kenakalan_remaja: 0,
      pembunuhan: 0,
      perampokan: 0,
      penipuan: 0,
    },
    kejadian_bencana_count: 0,
    pos_bencana_count: 0,
    pembalakan_liar_count: 0,
    pos_hutan_lindung_count: 0,

    periode_semester: 'Semester I',
    tahun_anggaran: reportingYear(),
    status: 'draf',
    catatan_verifikator: '',
    tanggal_pengiriman: '',
    updated_at: new Date().toISOString(),
    ...overrides,
  };
}

// 15 Kelurahan Baseline Clean Data
export const INITIAL_ALL_KELURAHAN_DATA: Record<string, MonografiRecord> = {
  // Bontang Selatan
  'Tanjung Laut': createDefaultMonografiRecord('Tanjung Laut', 'Bontang Selatan'),
  'Tanjung Laut Indah': createDefaultMonografiRecord('Tanjung Laut Indah', 'Bontang Selatan'),
  'Berbas Tengah': createDefaultMonografiRecord('Berbas Tengah', 'Bontang Selatan'),
  'Berbas Pantai': createDefaultMonografiRecord('Berbas Pantai', 'Bontang Selatan'),
  'Satimpo': createDefaultMonografiRecord('Satimpo', 'Bontang Selatan'),
  'Bontang Lestari': createDefaultMonografiRecord('Bontang Lestari', 'Bontang Selatan'),

  // Bontang Utara
  'Api-Api': createDefaultMonografiRecord('Api-Api', 'Bontang Utara'),
  'Bontang Kuala': createDefaultMonografiRecord('Bontang Kuala', 'Bontang Utara'),
  'Bontang Baru': createDefaultMonografiRecord('Bontang Baru', 'Bontang Utara'),
  'Loktuan': createDefaultMonografiRecord('Loktuan', 'Bontang Utara'),
  'Guntung': createDefaultMonografiRecord('Guntung', 'Bontang Utara'),
  'Gunung Elai': createDefaultMonografiRecord('Gunung Elai', 'Bontang Utara'),

  // Bontang Barat
  'Belimbing': createDefaultMonografiRecord('Belimbing', 'Bontang Barat'),
  'Telihan': createDefaultMonografiRecord('Telihan', 'Bontang Barat'),
  'Kanaan': createDefaultMonografiRecord('Kanaan', 'Bontang Barat'),
};

// ============================================================
// AGGREGATION / COMPILATION ENGINE FOR CITY & DISTRICTS
// ============================================================

export const KELURAHAN_BY_KECAMATAN: Record<string, string[]> = {
  'Bontang Selatan': [
    'Tanjung Laut',
    'Tanjung Laut Indah',
    'Berbas Tengah',
    'Berbas Pantai',
    'Satimpo',
    'Bontang Lestari'
  ],
  'Bontang Utara': [
    'Api-Api',
    'Bontang Kuala',
    'Bontang Baru',
    'Loktuan',
    'Guntung',
    'Gunung Elai'
  ],
  'Bontang Barat': [
    'Belimbing',
    'Telihan',
    'Kanaan'
  ]
};

export const ALL_15_KELURAHAN = [
  ...KELURAHAN_BY_KECAMATAN['Bontang Selatan'],
  ...KELURAHAN_BY_KECAMATAN['Bontang Utara'],
  ...KELURAHAN_BY_KECAMATAN['Bontang Barat'],
];

export const DEFAULT_PEJABAT_BONTANG = {
  KOTA: {
    waliKota: {
      nama: '',
      pangkat: '',
      nip: '',
      pendidikan: '',
      tmt: '',
      jenis_kelamin: '',
      riwayat_jabatan: '',
    },
    sekda: {
      nama: '',
      pangkat: '',
      nip: '',
      pendidikan: '',
      tmt: '',
      jenis_kelamin: '',
      riwayat_jabatan: '',
    },
  },
  KECAMATAN: {
    KEC_BONTANG_SELATAN: {
      camat: {
        nama: '',
        pangkat: '',
        nip: '',
        pendidikan: '',
        tmt: '',
        jenis_kelamin: '',
        riwayat_jabatan: '',
      },
      sekcam: {
        nama: '',
        pangkat: '',
        nip: '',
        pendidikan: '',
        tmt: '',
        jenis_kelamin: '',
        riwayat_jabatan: '',
      },
    },
    KEC_BONTANG_UTARA: {
      camat: {
        nama: '',
        pangkat: '',
        nip: '',
        pendidikan: '',
        tmt: '',
        jenis_kelamin: '',
        riwayat_jabatan: '',
      },
      sekcam: {
        nama: '',
        pangkat: '',
        nip: '',
        pendidikan: '',
        tmt: '',
        jenis_kelamin: '',
        riwayat_jabatan: '',
      },
    },
    KEC_BONTANG_BARAT: {
      camat: {
        nama: '',
        pangkat: '',
        nip: '',
        pendidikan: '',
        tmt: '',
        jenis_kelamin: '',
        riwayat_jabatan: '',
      },
      sekcam: {
        nama: '',
        pangkat: '',
        nip: '',
        pendidikan: '',
        tmt: '',
        jenis_kelamin: '',
        riwayat_jabatan: '',
      },
    },
  },
};

export function computeAggregatedMonografiRecord(
  db: Record<string, MonografiRecord>,
  scope: 'KOTA_BONTANG' | 'KEC_BONTANG_SELATAN' | 'KEC_BONTANG_UTARA' | 'KEC_BONTANG_BARAT',
  semester: 'Semester I' | 'Semester II' = 'Semester I',
  year: number = reportingYear()
): MonografiRecord {
  let targetKelurahans: string[] = [];
  let titleName = '';
  let kecName = '';
  let kodeWilayah = '';
  let kodePos = '';

  const defaultEmptyOfficial = {
    nama: '',
    pangkat: '',
    nip: '',
    pendidikan: '',
    tmt: '',
    jenis_kelamin: '',
    riwayat_jabatan: '',
  };

  const savedScopeRecord = db[scope] || null;

  if (scope === 'KOTA_BONTANG') {
    targetKelurahans = ALL_15_KELURAHAN;
    titleName = 'Kota Bontang';
    kecName = '3 Wilayah Kecamatan (Bontang Selatan, Bontang Utara, Bontang Barat)';
    kodeWilayah = '64.74';
    kodePos = savedScopeRecord?.kode_pos || '';
  } else if (scope === 'KEC_BONTANG_SELATAN') {
    targetKelurahans = KELURAHAN_BY_KECAMATAN['Bontang Selatan'];
    titleName = 'Kecamatan Bontang Selatan';
    kecName = 'Kecamatan Bontang Selatan (6 Kelurahan)';
    kodeWilayah = '64.74.01';
    kodePos = savedScopeRecord?.kode_pos || '';
  } else if (scope === 'KEC_BONTANG_UTARA') {
    targetKelurahans = KELURAHAN_BY_KECAMATAN['Bontang Utara'];
    titleName = 'Kecamatan Bontang Utara';
    kecName = 'Kecamatan Bontang Utara (6 Kelurahan)';
    kodeWilayah = '64.74.02';
    kodePos = savedScopeRecord?.kode_pos || '';
  } else {
    targetKelurahans = KELURAHAN_BY_KECAMATAN['Bontang Barat'];
    titleName = 'Kecamatan Bontang Barat';
    kecName = 'Kecamatan Bontang Barat (3 Kelurahan)';
    kodeWilayah = '64.74.03';
    kodePos = savedScopeRecord?.kode_pos || '';
  }

  const lurahData = savedScopeRecord?.lurah?.nama ? savedScopeRecord.lurah : defaultEmptyOfficial;
  const seklurData = savedScopeRecord?.sekretaris_lurah?.nama ? savedScopeRecord.sekretaris_lurah : defaultEmptyOfficial;
  const batasUtara = savedScopeRecord?.batas_wilayah?.utara || '';
  const batasSelatan = savedScopeRecord?.batas_wilayah?.selatan || '';
  const batasBarat = savedScopeRecord?.batas_wilayah?.barat || '';
  const batasTimur = savedScopeRecord?.batas_wilayah?.timur || '';

  // Collect records to sum
  const records = targetKelurahans.map(name => {
    if (db[name]) return db[name];
    let kec = 'Bontang Selatan';
    if (KELURAHAN_BY_KECAMATAN['Bontang Utara'].includes(name)) kec = 'Bontang Utara';
    else if (KELURAHAN_BY_KECAMATAN['Bontang Barat'].includes(name)) kec = 'Bontang Barat';
    return createDefaultMonografiRecord(name, kec, { periode_semester: semester, tahun_anggaran: year });
  });

  const sum = (fn: (r: MonografiRecord) => number | undefined) =>
    records.reduce((acc, r) => acc + (fn(r) || 0), 0);

  const urusanWajibMap = new Map<string, { bidang: string; urusan: string }>();
  const urusanPilihanMap = new Map<string, { bidang: string; urusan: string }>();
  const programPusatArr: Array<{ nama_program: string; besar_anggaran: number | string }> = [];
  const programProvinsiArr: Array<{ nama_program: string; besar_anggaran: number | string }> = [];
  const programKotaArr: Array<{ nama_program: string; besar_anggaran: number | string }> = [];
  const lembagaLainArr: Array<{ nama_lembaga: string; jumlah_pengurus: number }> = [];

  records.forEach(r => {
    (r.urusan_wajib || []).forEach(item => {
      if (item.bidang || item.urusan) {
        urusanWajibMap.set(`${item.bidang}-${item.urusan}`, item);
      }
    });
    (r.urusan_pilihan || []).forEach(item => {
      if (item.bidang || item.urusan) {
        urusanPilihanMap.set(`${item.bidang}-${item.urusan}`, item);
      }
    });
    (r.program_pusat || []).forEach(item => {
      if (item.nama_program) programPusatArr.push(item);
    });
    (r.program_provinsi || []).forEach(item => {
      if (item.nama_program) programProvinsiArr.push(item);
    });
    (r.program_kota || []).forEach(item => {
      if (item.nama_program) programKotaArr.push(item);
    });
    const rawRec = r as any;
    const rawLembaga = rawRec.lembaga_lainnya || rawRec.lkk_lainnya || rawRec.lembaga_kemasyarakatan_lainnya || rawRec.lkk_lainnya_list || rawRec.details?.lembaga_lainnya || [];
    if (Array.isArray(rawLembaga)) {
      rawLembaga.forEach((item: any) => {
        if (!item) return;
        if (typeof item === 'string') {
          lembagaLainArr.push({ nama_lembaga: item, jumlah_pengurus: 0 });
        } else if (item.nama_lembaga || item.nama) {
          lembagaLainArr.push({
            nama_lembaga: item.nama_lembaga || item.nama,
            jumlah_pengurus: item.jumlah_pengurus ?? item.pengurus ?? item.anggota ?? 0
          });
        }
      });
    }
  });

  const rwHonors = records.map(r => r.rt_rw?.penghasilan_ketua_rw_bulan || 0).filter(v => v > 0);
  const avgRwHonor = rwHonors.length > 0 ? Math.round(rwHonors.reduce((a, b) => a + b, 0) / rwHonors.length) : 1000000;

  const rtHonors = records.map(r => r.rt_rw?.penghasilan_ketua_rt_bulan || 0).filter(v => v > 0);
  const avgRtHonor = rtHonors.length > 0 ? Math.round(rtHonors.reduce((a, b) => a + b, 0) / rtHonors.length) : 1000000;

  return {
    nama_kelurahan: titleName,
    tahun_pembentukan: '1999 (UU No. 47 Tahun 1999)',
    dasar_hukum: 'Undang-Undang Republik Indonesia Nomor 47 Tahun 1999',
    kode_wilayah: kodeWilayah,
    kode_pos: kodePos,
    kecamatan: kecName,
    kota: 'Kota Bontang',
    provinsi: 'Provinsi Kalimantan Timur',
    tipologi_kelurahan: 'Kompilasi Perkotaan, Pesisir/Kelautan, dan Kawasan Industri',
    luas_wilayah: Number(sum(r => r.luas_wilayah).toFixed(2)),
    batas_wilayah: {
      utara: batasUtara,
      selatan: batasSelatan,
      barat: batasBarat,
      timur: batasTimur,
    },
    orbitrasi: {
      jarak_ke_kecamatan: 0,
      jarak_ke_kota: 0,
      jarak_ke_kabupaten: 0,
      jarak_ke_provinsi: 120,
    },
    jumlah_penduduk: {
      laki_laki: sum(r => r.jumlah_penduduk?.laki_laki),
      perempuan: sum(r => r.jumlah_penduduk?.perempuan),
      jumlah_kk: sum(r => r.jumlah_penduduk?.jumlah_kk),
      usia_0_15: sum(r => r.jumlah_penduduk?.usia_0_15),
      usia_15_65: sum(r => r.jumlah_penduduk?.usia_15_65),
      usia_diatas_66: sum(r => r.jumlah_penduduk?.usia_diatas_66),
    },
    pekerjaan: {
      pns: sum(r => r.pekerjaan?.pns),
      tni_polri: sum(r => r.pekerjaan?.tni_polri),
      swasta: sum(r => r.pekerjaan?.swasta),
      karyawan_abri_pns_swasta: sum(r => (r.pekerjaan?.pns || 0) + (r.pekerjaan?.tni_polri || 0) + (r.pekerjaan?.swasta || 0) || r.pekerjaan?.karyawan_abri_pns_swasta),
      wiraswasta: sum(r => r.pekerjaan?.wiraswasta),
      tani: sum(r => r.pekerjaan?.tani),
      pertukangan: sum(r => r.pekerjaan?.pertukangan),
      buruh_tani: sum(r => r.pekerjaan?.buruh_tani),
      pensiunan: sum(r => r.pekerjaan?.pensiunan),
      nelayan: sum(r => r.pekerjaan?.nelayan),
      pemulung: sum(r => r.pekerjaan?.pemulung),
      jasa: sum(r => r.pekerjaan?.jasa),
    },
    tingkat_pendidikan: {
      umum: {
        tk: sum(r => r.tingkat_pendidikan?.umum?.tk),
        sd: sum(r => r.tingkat_pendidikan?.umum?.sd),
        smp: sum(r => r.tingkat_pendidikan?.umum?.smp),
        sma: sum(r => r.tingkat_pendidikan?.umum?.sma),
        d1_d3: sum(r => r.tingkat_pendidikan?.umum?.d1_d3),
        sarjana: sum(r => r.tingkat_pendidikan?.umum?.sarjana),
        pascasarjana: sum(r => r.tingkat_pendidikan?.umum?.pascasarjana),
      },
      khusus: {
        pesantren: sum(r => r.tingkat_pendidikan?.khusus?.pesantren),
        keagamaan: sum(r => r.tingkat_pendidikan?.khusus?.keagamaan),
        slb: sum(r => r.tingkat_pendidikan?.khusus?.slb),
        kursus_keterampilan: sum(r => r.tingkat_pendidikan?.khusus?.kursus_keterampilan),
      },
    },
    jumlah_penduduk_miskin: sum(r => r.jumlah_penduduk_miskin),
    umr_kota: 3549307,
    sarana_prasarana: {
      kesehatan_pemerintahan: {
        kantor_kelurahan: `${targetKelurahans.length} Kantor Permanen`,
        puskesmas: sum(r => r.sarana_prasarana?.kesehatan_pemerintahan?.puskesmas),
        posyandu: sum(r => r.sarana_prasarana?.kesehatan_pemerintahan?.posyandu),
        poliklinik: sum(r => r.sarana_prasarana?.kesehatan_pemerintahan?.poliklinik),
      },
      gedung_sekolah: {
        paud: sum(r => r.sarana_prasarana?.gedung_sekolah?.paud),
        tk: sum(r => r.sarana_prasarana?.gedung_sekolah?.tk),
        sd: sum(r => r.sarana_prasarana?.gedung_sekolah?.sd),
        smp: sum(r => r.sarana_prasarana?.gedung_sekolah?.smp),
        sma: sum(r => r.sarana_prasarana?.gedung_sekolah?.sma),
        perguruan_tinggi: sum(r => r.sarana_prasarana?.gedung_sekolah?.perguruan_tinggi),
      },
      sarana_ibadah: {
        masjid: sum(r => r.sarana_prasarana?.sarana_ibadah?.masjid || r.sarana_ibadah?.masjid),
        mushola: sum(r => r.sarana_prasarana?.sarana_ibadah?.mushola || r.sarana_ibadah?.mushola),
        gereja: sum(r => r.sarana_prasarana?.sarana_ibadah?.gereja || r.sarana_ibadah?.gereja),
        pura: sum(r => r.sarana_prasarana?.sarana_ibadah?.pura || r.sarana_ibadah?.pura),
        vihara: sum(r => r.sarana_prasarana?.sarana_ibadah?.vihara || r.sarana_ibadah?.vihara),
        klenteng: sum(r => r.sarana_prasarana?.sarana_ibadah?.klenteng || r.sarana_ibadah?.klenteng),
      },
      prasarana_umum: {
        olahraga: sum(r => r.sarana_prasarana?.prasarana_umum?.olahraga || r.prasarana_umum?.olahraga),
        kesenian_budaya: sum(r => r.sarana_prasarana?.prasarana_umum?.kesenian_budaya || r.prasarana_umum?.kesenian_budaya),
        balai_pertemuan: sum(r => r.sarana_prasarana?.prasarana_umum?.balai_pertemuan || r.prasarana_umum?.balai_pertemuan),
      },
    },
    sarana_ibadah: {
      masjid: sum(r => r.sarana_ibadah?.masjid || r.sarana_prasarana?.sarana_ibadah?.masjid),
      mushola: sum(r => r.sarana_ibadah?.mushola || r.sarana_prasarana?.sarana_ibadah?.mushola),
      gereja: sum(r => r.sarana_ibadah?.gereja || r.sarana_prasarana?.sarana_ibadah?.gereja),
      pura: sum(r => r.sarana_ibadah?.pura || r.sarana_prasarana?.sarana_ibadah?.pura),
      vihara: sum(r => r.sarana_ibadah?.vihara || r.sarana_prasarana?.sarana_ibadah?.vihara),
      klenteng: sum(r => r.sarana_ibadah?.klenteng || r.sarana_prasarana?.sarana_ibadah?.klenteng),
    },
    prasarana_umum: {
      olahraga: sum(r => r.prasarana_umum?.olahraga || r.sarana_prasarana?.prasarana_umum?.olahraga),
      kesenian_budaya: sum(r => r.prasarana_umum?.kesenian_budaya || r.sarana_prasarana?.prasarana_umum?.kesenian_budaya),
      balai_pertemuan: sum(r => r.prasarana_umum?.balai_pertemuan || r.sarana_prasarana?.prasarana_umum?.balai_pertemuan),
    },
    lurah: lurahData,
    sekretaris_lurah: seklurData,
    jumlah_pegawai: {
      gol_1: sum(r => r.jumlah_pegawai?.gol_1),
      gol_2: sum(r => r.jumlah_pegawai?.gol_2),
      gol_3: sum(r => r.jumlah_pegawai?.gol_3),
      gol_4: sum(r => r.jumlah_pegawai?.gol_4),
    },
    urusan_wajib: (savedScopeRecord?.urusan_wajib && savedScopeRecord.urusan_wajib.length > 0) ? savedScopeRecord.urusan_wajib : Array.from(urusanWajibMap.values()),
    urusan_pilihan: (savedScopeRecord?.urusan_pilihan && savedScopeRecord.urusan_pilihan.length > 0) ? savedScopeRecord.urusan_pilihan : Array.from(urusanPilihanMap.values()),
    program_pusat: (savedScopeRecord?.program_pusat && savedScopeRecord.program_pusat.length > 0) ? savedScopeRecord.program_pusat : programPusatArr,
    program_provinsi: (savedScopeRecord?.program_provinsi && savedScopeRecord.program_provinsi.length > 0) ? savedScopeRecord.program_provinsi : programProvinsiArr,
    program_kota: (savedScopeRecord?.program_kota && savedScopeRecord.program_kota.length > 0) ? savedScopeRecord.program_kota : programKotaArr,
    anggaran_apbd_kota: (savedScopeRecord?.anggaran_apbd_kota != null && savedScopeRecord.anggaran_apbd_kota > 0) ? savedScopeRecord.anggaran_apbd_kota : sum(r => r.anggaran_apbd_kota),
    skpd: savedScopeRecord?.skpd || (scope === 'KOTA_BONTANG' ? 'Pemerintah Kota Bontang' : `Pemerintah ${titleName}`),
    bantuan_keuangan: {
      pusat: sum(r => r.bantuan_keuangan?.pusat),
      provinsi: sum(r => r.bantuan_keuangan?.provinsi),
      kota: sum(r => r.bantuan_keuangan?.kota),
      hibah: sum(r => r.bantuan_keuangan?.hibah),
      sumbangan: sum(r => r.bantuan_keuangan?.sumbangan),
      swadaya: sum(r => r.bantuan_keuangan?.swadaya),
    },
    lpm: {
      jumlah_pengurus: sum(r => r.lpm?.jumlah_pengurus),
      jumlah_anggota: sum(r => r.lpm?.jumlah_anggota),
      jumlah_kegiatan_per_bulan: sum(r => r.lpm?.jumlah_kegiatan_per_bulan),
      dana_dikelola: sum(r => r.lpm?.dana_dikelola),
    },
    pkk: {
      jumlah_pengurus: sum(r => r.pkk?.jumlah_pengurus),
      jumlah_anggota: sum(r => r.pkk?.jumlah_anggota),
      jumlah_kegiatan_per_bulan: sum(r => r.pkk?.jumlah_kegiatan_per_bulan),
      jumlah_buku_administrasi: sum(r => r.pkk?.jumlah_buku_administrasi),
      dana_dikelola: sum(r => r.pkk?.dana_dikelola),
    },
    rt_rw: {
      jumlah_rw: sum(r => r.rt_rw?.jumlah_rw),
      jumlah_rt: sum(r => r.rt_rw?.jumlah_rt),
      penghasilan_ketua_rw_bulan: avgRwHonor,
      penghasilan_ketua_rt_bulan: avgRtHonor,
    },
    karang_taruna: {
      jenis_karang_taruna: `${targetKelurahans.length} Unit Karang Taruna Kelurahan`,
      jumlah_karang_taruna: sum(r => r.karang_taruna?.jumlah_karang_taruna || 1),
      jumlah_anggota: sum(r => r.karang_taruna?.jumlah_anggota || 0),
    },
    lembaga_lainnya: (savedScopeRecord?.lembaga_lainnya && savedScopeRecord.lembaga_lainnya.length > 0) ? savedScopeRecord.lembaga_lainnya : lembagaLainArr,
    linmas_count: sum(r => r.linmas_count),
    pos_kamling_count: sum(r => r.pos_kamling_count),
    operasi_penertiban_count: sum(r => r.operasi_penertiban_count),
    kejadian_kriminal: {
      pencurian: sum(r => r.kejadian_kriminal?.pencurian),
      pemerkosaan: sum(r => r.kejadian_kriminal?.pemerkosaan),
      kenakalan_remaja: sum(r => r.kejadian_kriminal?.kenakalan_remaja),
      pembunuhan: sum(r => r.kejadian_kriminal?.pembunuhan),
      perampokan: sum(r => r.kejadian_kriminal?.perampokan),
      penipuan: sum(r => r.kejadian_kriminal?.penipuan),
    },
    kejadian_bencana_count: sum(r => r.kejadian_bencana_count),
    pos_bencana_count: sum(r => r.pos_bencana_count),
    pembalakan_liar_count: sum(r => r.pembalakan_liar_count),
    pos_hutan_lindung_count: sum(r => r.pos_hutan_lindung_count),
    periode_semester: semester,
    tahun_anggaran: year,
    updated_at: new Date().toISOString(),
  };
}

// ============================================================
// SUPABASE REALTIME PERSISTENCE INTEGRATION (monografi_records)
// ============================================================

export function extractCleanKelurahanName(compositeOrRawName: string): string {
  if (!compositeOrRawName) return '';
  if (compositeOrRawName.includes('___')) {
    return compositeOrRawName.split('___')[0];
  }
  return compositeOrRawName;
}

function mapRowToMonografiRecord(row: any): MonografiRecord {
  const rawName = row.nama || row.nama_kelurahan;
  const kelName = row.details?.nama_kelurahan || extractCleanKelurahanName(rawName);
  const det = row.details || {};
  const base = INITIAL_ALL_KELURAHAN_DATA[kelName] || createDefaultMonografiRecord(kelName, row.kecamatan || 'Bontang Selatan');

    const lurahCareerHistory: RiwayatJabatanItem[] = det.lurah_career_history ||
      det.lurah?.riwayat_jabatan_list ||
      row.lurah_career_history ||
      (det.lurah?.riwayat_jabatan
        ? [{ jabatan: det.lurah.riwayat_jabatan, tahun: '' }]
        : base.lurah_career_history || []);

    const seklurCareerHistory: RiwayatJabatanItem[] = det.sekretaris_career_history ||
      det.sekretaris_lurah?.riwayat_jabatan_list ||
      row.sekretaris_career_history ||
      (det.sekretaris_lurah?.riwayat_jabatan
        ? [{ jabatan: det.sekretaris_lurah.riwayat_jabatan, tahun: '' }]
        : base.sekretaris_career_history || []);

    return {
      ...base,
      ...det,
      nama_kelurahan: kelName,
      kecamatan: row.kecamatan || det.kecamatan || base.kecamatan,
      kode_pos: row.kode_pos || det.kode_pos || base.kode_pos,
      tahun_pembentukan: row.tahun_pembentukan || det.tahun_pembentukan || base.tahun_pembentukan,
      dasar_hukum: row.dasar_hukum || det.dasar_hukum || base.dasar_hukum,
      kode_wilayah: row.kode_wilayah || det.kode_wilayah || base.kode_wilayah,
      kota: row.kota || det.kota || base.kota || 'Kota Bontang',
      provinsi: row.provinsi || det.provinsi || base.provinsi || 'Provinsi Kalimantan Timur',
      tipologi_kelurahan: row.tipologi || det.tipologi_kelurahan || base.tipologi_kelurahan,
      luas_wilayah: row.luas_ha != null ? Number(row.luas_ha) : (det.luas_wilayah ?? base.luas_wilayah),
      batas_wilayah: det.batas_wilayah || base.batas_wilayah,
      orbitrasi: det.orbitrasi || base.orbitrasi,
      jumlah_penduduk: det.jumlah_penduduk || {
        ...base.jumlah_penduduk,
        laki_laki: row.laki_laki ?? base.jumlah_penduduk?.laki_laki,
        perempuan: row.perempuan ?? base.jumlah_penduduk?.perempuan,
      },
      pekerjaan: det.pekerjaan || base.pekerjaan,
      tingkat_pendidikan: det.tingkat_pendidikan || base.tingkat_pendidikan,
      jumlah_penduduk_miskin: det.jumlah_penduduk_miskin ?? base.jumlah_penduduk_miskin,
      umr_kota: det.umr_kota ?? base.umr_kota,
      sarana_prasarana: det.sarana_prasarana || base.sarana_prasarana,
      lurah_tmt: det.lurah_tmt || det.lurah?.tmt || row.lurah_tmt || base.lurah_tmt || '',
      seklur_tmt: det.seklur_tmt || det.sekretaris_lurah?.tmt || row.seklur_tmt || base.seklur_tmt || '',
      lurah: det.lurah
        ? { ...base.lurah, ...det.lurah, tmt: det.lurah_tmt || det.lurah?.tmt || base.lurah?.tmt || '', riwayat_jabatan_list: lurahCareerHistory }
        : (row.lurah ? { ...base.lurah, nama: row.lurah, tmt: det.lurah_tmt || base.lurah?.tmt || '', riwayat_jabatan_list: lurahCareerHistory } : { ...base.lurah, tmt: det.lurah_tmt || base.lurah?.tmt || '', riwayat_jabatan_list: lurahCareerHistory }),
      lurah_career_history: lurahCareerHistory,
      sekretaris_lurah: det.sekretaris_lurah
        ? { ...base.sekretaris_lurah, ...det.sekretaris_lurah, tmt: det.seklur_tmt || det.sekretaris_lurah?.tmt || base.sekretaris_lurah?.tmt || '', riwayat_jabatan_list: seklurCareerHistory }
        : (row.seklur ? { ...base.sekretaris_lurah, nama: row.seklur, tmt: det.seklur_tmt || base.sekretaris_lurah?.tmt || '', riwayat_jabatan_list: seklurCareerHistory } : { ...base.sekretaris_lurah, tmt: det.seklur_tmt || base.sekretaris_lurah?.tmt || '', riwayat_jabatan_list: seklurCareerHistory }),
      sekretaris_career_history: seklurCareerHistory,
      jumlah_pegawai: det.jumlah_pegawai || base.jumlah_pegawai,
    urusan_wajib: det.urusan_wajib || base.urusan_wajib,
    urusan_pilihan: det.urusan_pilihan || base.urusan_pilihan,
    program_pusat: det.program_pusat || base.program_pusat,
    program_provinsi: det.program_provinsi || base.program_provinsi,
    program_kota: det.program_kota || base.program_kota,
    anggaran_apbd_kota: det.anggaran_apbd_kota ?? base.anggaran_apbd_kota,
    skpd: det.skpd || base.skpd,
    bantuan_keuangan: det.bantuan_keuangan || base.bantuan_keuangan,
    lpm: det.lpm || (row.lpm_count ? { ...base.lpm, jumlah_pengurus: row.lpm_count } : base.lpm),
    pkk: det.pkk || (row.pkk_count ? { ...base.pkk, jumlah_pengurus: row.pkk_count } : base.pkk),
    rt_rw: det.rt_rw || (row.rt_count ? { ...base.rt_rw, jumlah_rt: row.rt_count } : base.rt_rw),
    karang_taruna: det.karang_taruna || (row.karang_taruna_count ? { ...base.karang_taruna, jumlah_karang_taruna: row.karang_taruna_count } : base.karang_taruna),
    lembaga_lainnya: det.lembaga_lainnya || base.lembaga_lainnya,
    linmas_count: row.satlinmas_count ?? det.linmas_count ?? base.linmas_count,
    pos_kamling_count: row.pos_ronda_count ?? det.pos_kamling_count ?? base.pos_kamling_count,
    operasi_penertiban_count: det.operasi_penertiban_count ?? base.operasi_penertiban_count,
    kejadian_kriminal: det.kejadian_kriminal || base.kejadian_kriminal,
    periode_semester: row.periode_semester || det.periode_semester || base.periode_semester || 'Semester I',
    tahun_anggaran: row.tahun_anggaran ? Number(row.tahun_anggaran) : (det.tahun_anggaran ? Number(det.tahun_anggaran) : 2026),
    status: (row.status || det.status || 'draf') as MonografiStatus,
    catatan_verifikator: row.catatan_verifikator || det.catatan_verifikator || '',
    tanggal_pengiriman: row.tanggal_pengiriman || det.tanggal_pengiriman || row.updated_at || det.updated_at || '',
    updated_at: row.updated_at || det.updated_at || new Date().toISOString()
  };
}

/**
 * Fetch all Monografi records from Supabase public.monografi_records table filtered by year & semester.
 */
export async function fetchAllMonografiFromSupabase(
  year: number = reportingYear(),
  semester: string = 'Semester I'
): Promise<Record<string, MonografiRecord>> {
  try {
    // 1. Query records specifically matching this year & semester
    const { data, error } = await supabase
      .from('monografi_records')
      .select('*')
      .eq('tahun_anggaran', year)
      .eq('periode_semester', semester);

    if (error) {
      console.warn('Supabase fetch monografi notice:', error.message);
      return INITIAL_ALL_KELURAHAN_DATA;
    }

    // 2. Build period-specific database with clean base state
    const result: Record<string, MonografiRecord> = {};
    ALL_15_KELURAHAN.forEach(name => {
      let kec = 'Bontang Selatan';
      if (['Api-Api', 'Bontang Kuala', 'Bontang Baru', 'Loktuan', 'Guntung', 'Gunung Elai'].includes(name)) kec = 'Bontang Utara';
      else if (['Belimbing', 'Telihan', 'Kanaan'].includes(name)) kec = 'Bontang Barat';
      result[name] = createDefaultMonografiRecord(name, kec, { periode_semester: semester as any, tahun_anggaran: year });
    });

    if (data && Array.isArray(data) && data.length > 0) {
      data.forEach((row: any) => {
        const cleanName = row.details?.nama_kelurahan || extractCleanKelurahanName(row.nama || row.nama_kelurahan || row.subdistrict_name);
        if (cleanName) {
          result[cleanName] = mapRowToMonografiRecord(row);
        }
      });
      return result;
    }

    // If 2026 Semester I has legacy records without suffix, load them
    if (year === 2026 && semester === 'Semester I') {
      const fallbackQuery = await supabase.from('monografi_records').select('*');
      if (fallbackQuery.data && Array.isArray(fallbackQuery.data)) {
        fallbackQuery.data.forEach((row: any) => {
          if (row.nama?.includes('___') || Number(row.tahun_anggaran??2026)!==2026 || (row.periode_semester && row.periode_semester!==semester)) return;
          const cleanName = row.details?.nama_kelurahan || extractCleanKelurahanName(row.nama || row.nama_kelurahan || row.subdistrict_name);
          if (cleanName) {
            result[cleanName] = mapRowToMonografiRecord(row);
          }
        });
      }
    }

    return result;
  } catch (err) {
    console.error('Error fetching monografi from Supabase:', err);
    return INITIAL_ALL_KELURAHAN_DATA;
  }
}

/**
 * Fetch a single kelurahan record from Supabase
 */
export async function fetchKelurahanMonografi(
  namaKelurahan: string,
  year: number = reportingYear(),
  semester: string = 'Semester I'
): Promise<MonografiRecord> {
  try {
    const storageKey = `${namaKelurahan}___${year}___${semester.replace(/\s+/g, '_')}`;
    const { data, error } = await supabase
      .from('monografi_records')
      .select('*')
      .in('nama', year===2026 && semester==='Semester I' ? [storageKey,namaKelurahan] : [storageKey])
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!error && data) {
      return mapRowToMonografiRecord(data);
    }
  } catch (err) {
    console.error(`Failed to fetch kelurahan ${namaKelurahan} from Supabase:`, err);
  }

  return createDefaultMonografiRecord(namaKelurahan, INITIAL_ALL_KELURAHAN_DATA[namaKelurahan]?.kecamatan || 'Bontang Selatan', { periode_semester: semester as any, tahun_anggaran: year });
}

/**
 * Save / Upsert record directly to Supabase public.monografi_records and public.monografi_data tables
 */
export async function saveMonografiToSupabase(
  record: MonografiRecord,
  targetYear?: number,
  targetSemester?: 'Semester I' | 'Semester II'
): Promise<{ success: boolean; error?: string }> {
  try {
    const rawKelName = record.nama_kelurahan;
    const cleanKelName = extractCleanKelurahanName(rawKelName);
    const isCity = cleanKelName === 'Kota Bontang' || cleanKelName === 'KOTA_BONTANG';
    const isKecamatan = cleanKelName.startsWith('Kecamatan') || cleanKelName.startsWith('KEC_');
    const level: 'kota' | 'kecamatan' | 'kelurahan' = isCity ? 'kota' : isKecamatan ? 'kecamatan' : 'kelurahan';
    const districtName = isCity ? 'Kota Bontang' : (record.kecamatan || cleanKelName);
    const subdistrictName = cleanKelName;
    const year = record.tahun_anggaran || targetYear || reportingYear();
    const semester = record.periode_semester || targetSemester || 'Semester I';

    // Unique primary key composite per period: e.g. "Api-Api___2026___Semester_I"
    const storageKey = `${subdistrictName}___${year}___${semester.replace(/\s+/g, '_')}`;

    const totalPenduduk = (record.jumlah_penduduk?.laki_laki || 0) + (record.jumlah_penduduk?.perempuan || 0);
    const kepadatanVal = record.luas_wilayah ? Number((totalPenduduk / record.luas_wilayah).toFixed(2)) : 0;
    const lurahNama = record.lurah?.nama || '';
    const seklurNama = record.sekretaris_lurah?.nama || '';

    const payload = {
      nama: storageKey,
      kecamatan: districtName,
      kode_pos: record.kode_pos || '',
      luas_ha: record.luas_wilayah || 0,
      penduduk_jiwa: totalPenduduk,
      kepadatan: kepadatanVal,
      tipologi: record.tipologi_kelurahan || '',
      total_kk: totalPenduduk > 0 ? Math.round(totalPenduduk / 3.5) : 0,
      laki_laki: record.jumlah_penduduk?.laki_laki || 0,
      perempuan: record.jumlah_penduduk?.perempuan || 0,
      rt_count: record.rt_rw?.jumlah_rt || 0,
      lurah: lurahNama,
      seklur: seklurNama,
      satlinmas_count: record.linmas_count || 0,
      pos_ronda_count: record.pos_kamling_count || 0,
      lpm_count: record.lpm?.jumlah_pengurus || 0,
      pkk_count: record.pkk?.jumlah_pengurus || 0,
      karang_taruna_count: record.karang_taruna?.jumlah_karang_taruna || 0,
      periode_semester: semester,
      tahun_anggaran: year,
      last_updated: new Date().toISOString().split('T')[0],
      details: {
        ...record,
        nama_kelurahan: subdistrictName,
        periode_semester: semester,
        tahun_anggaran: year,
        status: record.status || 'draf',
        catatan_verifikator: record.catatan_verifikator || '',
        tanggal_pengiriman: record.tanggal_pengiriman || (record.status === 'menunggu_verifikasi' ? new Date().toISOString() : ''),
        updated_at: new Date().toISOString()
      },
      updated_at: new Date().toISOString()
    };

    const { error: upsertError } = await supabase
      .from('monografi_records')
      .upsert(payload, { onConflict: 'nama' });

    if (upsertError) {
      console.error('Supabase upsert monografi_records error:', upsertError);
      return { success: false, error: upsertError.message };
    }

    // Also update base legacy row if default period (2026 Semester I)
    if (year === 2026 && semester === 'Semester I') {
      try {
        await supabase
          .from('monografi_records')
          .upsert({ ...payload, nama: subdistrictName }, { onConflict: 'nama' });
      } catch (e) {}
    }

    // Also sync to public.monografi_data table if available
    try {
      await supabase
        .from('monografi_data')
        .upsert({
          level,
          district_name: districtName,
          subdistrict_name: subdistrictName,
          year,
          semester,
          data: {
            ...record,
            nama_kelurahan: subdistrictName,
            periode_semester: semester,
            tahun_anggaran: year
          },
          updated_at: new Date().toISOString()
        });
    } catch (dataSyncErr) {
      // Ignored if table structure differs
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('simkerda_monografi_synced', {
        detail: {
          ...record,
          nama_kelurahan: subdistrictName,
          periode_semester: semester,
          tahun_anggaran: year,
          status: record.status || 'draf',
          catatan_verifikator: record.catatan_verifikator || '',
          tanggal_pengiriman: record.tanggal_pengiriman || ''
        }
      }));
    }

    return { success: true };
  } catch (err: any) {
    console.error('Failed to save monografi record to Supabase:', err);
    return { success: false, error: err?.message || 'Gagal menyimpan ke Supabase' };
  }
}

/**
 * Update verification status of a kelurahan (e.g. approve or send back for revision)
 */
export async function updateMonografiStatus(
  kelurahanName: string,
  newStatus: MonografiStatus,
  catatanVerifikator: string = '',
  targetYear: number = reportingYear(),
  targetSemester: 'Semester I' | 'Semester II' = 'Semester I',
  existingRecord?: MonografiRecord
): Promise<{ success: boolean; updatedRecord?: MonografiRecord; error?: string }> {
  try {
    const cleanName = extractCleanKelurahanName(kelurahanName);
    const base = existingRecord || await fetchKelurahanMonografi(cleanName, targetYear, targetSemester);
    
    const updated: MonografiRecord = {
      ...base,
      nama_kelurahan: cleanName,
      status: newStatus,
      catatan_verifikator: newStatus === 'perlu_revisi' ? catatanVerifikator : (newStatus === 'terverifikasi' ? '' : base.catatan_verifikator),
      tanggal_pengiriman: newStatus === 'menunggu_verifikasi' ? new Date().toISOString() : (base.tanggal_pengiriman || new Date().toISOString()),
      updated_at: new Date().toISOString()
    };

    const res = await saveMonografiToSupabase(updated, targetYear, targetSemester);
    if (!res.success) {
      return { success: false, error: res.error };
    }

    return { success: true, updatedRecord: updated };
  } catch (err: any) {
    console.error('Failed to update monografi status:', err);
    return { success: false, error: err?.message || 'Gagal mengubah status monografi' };
  }
}

// Backward-compatibility helpers
export function getMonografiDatabase(): Record<string, MonografiRecord> {
  return INITIAL_ALL_KELURAHAN_DATA;
}

export function saveMonografiRecord(record: MonografiRecord): void {
  saveMonografiToSupabase(record);
}

// ============================================================
// ============================================================
// EXCEL (.XLSX) MULTI-CATEGORY EXPORT GENERATOR
// ============================================================

export function exportMonografiToExcel(record: MonografiRecord, fullDb?: Record<string, MonografiRecord>): void {
  try {
    const kelurahanName = record?.nama_kelurahan || 'Kota_Bontang';
    const selectedSemester = record?.periode_semester || 'Semester I';
    const selectedYear = record?.tahun_anggaran || reportingYear();
    const dbSource = fullDb || INITIAL_ALL_KELURAHAN_DATA;

    const isCity = kelurahanName === 'Kota Bontang' || kelurahanName === 'KOTA_BONTANG';
    const isKecamatan = kelurahanName.startsWith('Kecamatan') || kelurahanName.startsWith('KEC_');

    let cleanKecamatanName = record.kecamatan || '';
    if (isKecamatan) {
      cleanKecamatanName = kelurahanName.replace(/^KEC_|^Kecamatan\s+/i, '').replace(/_/g, ' ');
      if (cleanKecamatanName.toUpperCase() === 'BONTANG SELATAN') cleanKecamatanName = 'Bontang Selatan';
      if (cleanKecamatanName.toUpperCase() === 'BONTANG UTARA') cleanKecamatanName = 'Bontang Utara';
      if (cleanKecamatanName.toUpperCase() === 'BONTANG BARAT') cleanKecamatanName = 'Bontang Barat';
    }

    const mainFieldLabel = isCity ? 'Nama Kota' : isKecamatan ? 'Nama Kecamatan' : 'Nama Kelurahan';
    const mainFieldValue = isCity ? 'Kota Bontang' : isKecamatan ? `Kecamatan ${cleanKecamatanName}` : `Kelurahan ${kelurahanName}`;
    const docTitle = isCity
      ? 'BUKU MONOGRAFI KOTA BONTANG (HASIL KOMPILASI 15 KELURAHAN)'
      : isKecamatan
      ? `BUKU MONOGRAFI KECAMATAN ${cleanKecamatanName.toUpperCase()} (HASIL KOMPILASI KELURAHAN)`
      : `BUKU MONOGRAFI KELURAHAN ${kelurahanName.toUpperCase()}`;

    const fileName = `Monografi_${mainFieldValue.replace(/\s+/g, '_')}_${selectedSemester.replace(/\s+/g, '_')}_${selectedYear}.xlsx`;

    // ----------------------------------------------------
    // SHEET 1: BUKU MONOGRAFI LENGKAP KELURAHAN / WILAYAH
    // ----------------------------------------------------
    const exportData: any[][] = [
      [docTitle],
      [`Pemerintah Kota Bontang • Provinsi Kalimantan Timur`],
      [`Periode: ${selectedSemester} Tahun Anggaran ${selectedYear} ${isCity || isKecamatan ? '(Data Agregat Hasil Kompilasi Kelurahan)' : ''}`],
      [''],
      ['NO', 'KATEGORI / BIDANG DATA', 'INDIKATOR / URAIAN VARIABEL', 'NILAI / JUMLAH', 'SATUAN', 'KETERANGAN'],
    ];

    let no = 1;

    // 1. IDENTITAS WILAYAH
    exportData.push([no++, '1. Identitas Wilayah', mainFieldLabel, mainFieldValue, '-', isCity || isKecamatan ? 'Cakupan Agregat Kompilasi' : 'Identitas Resmi Wilayah']);
    exportData.push([no++, '1. Identitas Wilayah', 'Tahun Pembentukan', record.tahun_pembentukan || '-', 'Tahun', 'Dasar Pembentukan']);
    exportData.push([no++, '1. Identitas Wilayah', 'Dasar Hukum', record.dasar_hukum || '-', '-', 'Regulasi Pembentukan']);
    exportData.push([no++, '1. Identitas Wilayah', 'Nomor Kode Wilayah', record.kode_wilayah || '-', '-', 'Kemendagri']);
    exportData.push([no++, '1. Identitas Wilayah', 'Nomor Kode Pos', record.kode_pos || '-', '-', 'Kode Pos Wilayah']);
    if (!isCity) {
      exportData.push([no++, '1. Identitas Wilayah', 'Kecamatan', cleanKecamatanName || record.kecamatan, '-', 'Kecamatan Induk']);
    }
    exportData.push([no++, '1. Identitas Wilayah', 'Kota', record.kota || 'Kota Bontang', '-', 'Pemerintah Kota']);
    exportData.push([no++, '1. Identitas Wilayah', 'Provinsi', record.provinsi || 'Provinsi Kalimantan Timur', '-', 'Provinsi']);

    // 2. DATA UMUM & ORBITRASI
    exportData.push([no++, '2. Data Umum', 'Tipologi Wilayah', record.tipologi_kelurahan || '-', '-', 'Karakteristik']);
    exportData.push([no++, '2. Data Umum', 'Luas Wilayah', record.luas_wilayah || 0, 'Ha', isCity || isKecamatan ? 'Total Luas Hasil Kompilasi' : 'Luas Area']);
    exportData.push([no++, '2. Data Umum', 'Batas Wilayah Utara', record.batas_wilayah?.utara || '-', '-', 'Batas Wilayah']);
    exportData.push([no++, '2. Data Umum', 'Batas Wilayah Selatan', record.batas_wilayah?.selatan || '-', '-', 'Batas Wilayah']);
    exportData.push([no++, '2. Data Umum', 'Batas Wilayah Barat', record.batas_wilayah?.barat || '-', '-', 'Batas Wilayah']);
    exportData.push([no++, '2. Data Umum', 'Batas Wilayah Timur', record.batas_wilayah?.timur || '-', '-', 'Batas Wilayah']);
    exportData.push([no++, '2. Data Umum (Orbitrasi)', 'Jarak ke Pusat Kecamatan', record.orbitrasi?.jarak_ke_kecamatan || '-', 'Km / Waktu', 'Orbitrasi Wilayah']);
    exportData.push([no++, '2. Data Umum (Orbitrasi)', 'Jarak ke Pusat Kota Bontang', record.orbitrasi?.jarak_ke_kota || '-', 'Km / Waktu', 'Orbitrasi Wilayah']);
    exportData.push([no++, '2. Data Umum (Orbitrasi)', 'Jarak ke Ibu Kota Kab/Kota Terdekat', record.orbitrasi?.jarak_ke_kabupaten || '-', 'Km / Waktu', 'Orbitrasi Wilayah']);
    exportData.push([no++, '2. Data Umum (Orbitrasi)', 'Jarak ke Ibu Kota Provinsi (Kaltim)', record.orbitrasi?.jarak_ke_provinsi || '-', 'Km / Waktu', 'Orbitrasi Wilayah']);

    // 3. KEPENDUDUKAN & KELOMPOK USIA
    const totalJiwa = (record.jumlah_penduduk?.laki_laki || 0) + (record.jumlah_penduduk?.perempuan || 0);
    exportData.push([no++, '3. Kependudukan', 'Jumlah Penduduk Laki-Laki', record.jumlah_penduduk?.laki_laki || 0, 'Jiwa', 'Kependudukan']);
    exportData.push([no++, '3. Kependudukan', 'Jumlah Penduduk Perempuan', record.jumlah_penduduk?.perempuan || 0, 'Jiwa', 'Kependudukan']);
    exportData.push([no++, '3. Kependudukan', 'Jumlah Kepala Keluarga (KK)', record.jumlah_penduduk?.jumlah_kk || 0, 'KK', 'Kepala Keluarga']);
    exportData.push([no++, '3. Kependudukan', 'Total Jumlah Penduduk', totalJiwa, 'Jiwa', 'Total Penduduk']);
    exportData.push([no++, '3. Kependudukan', 'Kepadatan Penduduk', (totalJiwa / (record.luas_wilayah || 1)).toFixed(2), 'Jiwa/Ha', 'Kepadatan']);
    exportData.push([no++, '3. Kependudukan (Kelompok Usia)', 'Penduduk Usia 0 - 15 Tahun', record.jumlah_penduduk?.usia_0_15 || 0, 'Jiwa', 'Kelompok Anak & Remaja']);
    exportData.push([no++, '3. Kependudukan (Kelompok Usia)', 'Penduduk Usia 15 - 65 Tahun', record.jumlah_penduduk?.usia_15_65 || 0, 'Jiwa', 'Kelompok Produktif']);
    exportData.push([no++, '3. Kependudukan (Kelompok Usia)', 'Penduduk Usia > 66 Tahun', record.jumlah_penduduk?.usia_diatas_66 || 0, 'Jiwa', 'Kelompok Usia Lanjut']);

    // 4. MATA PENCAHARIAN / PEKERJAAN
    exportData.push([no++, '4. Mata Pencaharian', 'Pegawai Negeri Sipil (PNS / ASN)', record.pekerjaan?.pns || 0, 'Jiwa', 'Aparatur Negara']);
    exportData.push([no++, '4. Mata Pencaharian', 'TNI / POLRI', record.pekerjaan?.tni_polri || 0, 'Jiwa', 'Aparat Keamanan']);
    exportData.push([no++, '4. Mata Pencaharian', 'Pegawai / Karyawan Swasta', record.pekerjaan?.swasta || 0, 'Jiwa', 'Sektor Swasta']);
    exportData.push([no++, '4. Mata Pencaharian', 'Wiraswasta / Pedagang', record.pekerjaan?.wiraswasta || 0, 'Jiwa', 'Pekerjaan']);
    exportData.push([no++, '4. Mata Pencaharian', 'Tani', record.pekerjaan?.tani || 0, 'Jiwa', 'Pekerjaan']);
    exportData.push([no++, '4. Mata Pencaharian', 'Pertukangan', record.pekerjaan?.pertukangan || 0, 'Jiwa', 'Pekerjaan']);
    exportData.push([no++, '4. Mata Pencaharian', 'Buruh Tani', record.pekerjaan?.buruh_tani || 0, 'Jiwa', 'Pekerjaan']);
    exportData.push([no++, '4. Mata Pencaharian', 'Pensiunan', record.pekerjaan?.pensiunan || 0, 'Jiwa', 'Pekerjaan']);
    exportData.push([no++, '4. Mata Pencaharian', 'Nelayan', record.pekerjaan?.nelayan || 0, 'Jiwa', 'Pekerjaan']);
    exportData.push([no++, '4. Mata Pencaharian', 'Pemulung', record.pekerjaan?.pemulung || 0, 'Jiwa', 'Pekerjaan']);
    exportData.push([no++, '4. Mata Pencaharian', 'Jasa', record.pekerjaan?.jasa || 0, 'Jiwa', 'Pekerjaan']);

    // 5. TINGKAT PENDIDIKAN
    exportData.push([no++, '5. Tingkat Pendidikan (Umum)', 'Taman Kanak-kanak (TK)', record.tingkat_pendidikan?.umum?.tk || 0, 'Jiwa', 'Pendidikan Umum']);
    exportData.push([no++, '5. Tingkat Pendidikan (Umum)', 'Sekolah Dasar (SD) / Sederajat', record.tingkat_pendidikan?.umum?.sd || 0, 'Jiwa', 'Pendidikan Umum']);
    exportData.push([no++, '5. Tingkat Pendidikan (Umum)', 'SMP / Sederajat', record.tingkat_pendidikan?.umum?.smp || 0, 'Jiwa', 'Pendidikan Umum']);
    exportData.push([no++, '5. Tingkat Pendidikan (Umum)', 'SMA / SMK / Sederajat', record.tingkat_pendidikan?.umum?.sma || 0, 'Jiwa', 'Pendidikan Umum']);
    exportData.push([no++, '5. Tingkat Pendidikan (Umum)', 'Akademi / D1 - D3', record.tingkat_pendidikan?.umum?.d1_d3 || 0, 'Jiwa', 'Pendidikan Umum']);
    exportData.push([no++, '5. Tingkat Pendidikan (Umum)', 'Sarjana (S1)', record.tingkat_pendidikan?.umum?.sarjana || 0, 'Jiwa', 'Pendidikan Umum']);
    exportData.push([no++, '5. Tingkat Pendidikan (Umum)', 'Pascasarjana (S2 / S3)', record.tingkat_pendidikan?.umum?.pascasarjana || 0, 'Jiwa', 'Pendidikan Umum']);
    exportData.push([no++, '5. Tingkat Pendidikan (Khusus)', 'Pondok Pesantren', record.tingkat_pendidikan?.khusus?.pesantren || 0, 'Jiwa', 'Pendidikan Khusus']);
    exportData.push([no++, '5. Tingkat Pendidikan (Khusus)', 'Pendidikan Keagamaan', record.tingkat_pendidikan?.khusus?.keagamaan || 0, 'Jiwa', 'Pendidikan Khusus']);
    exportData.push([no++, '5. Tingkat Pendidikan (Khusus)', 'Sekolah Luar Biasa (SLB)', record.tingkat_pendidikan?.khusus?.slb || 0, 'Jiwa', 'Pendidikan Khusus']);
    exportData.push([no++, '5. Tingkat Pendidikan (Khusus)', 'Kursus Keterampilan', record.tingkat_pendidikan?.khusus?.kursus_keterampilan || 0, 'Jiwa', 'Pendidikan Khusus']);

    // 6. KESEJAHTERAAN & SARANA PRASARANA
    exportData.push([no++, '6. Kesejahteraan Sosial', 'Jumlah Penduduk Miskin', record.jumlah_penduduk_miskin || 0, 'Jiwa', 'Kesejahteraan']);
    exportData.push([no++, '6. Kesejahteraan Sosial', 'UMR / UMK Kota Bontang', `Rp ${(record.umr_kota || 0).toLocaleString('id-ID')}`, 'Rupiah', 'Upah Minimum']);
    
    // Sarana Prasarana
    const sp = record.sarana_prasarana || {};
    exportData.push([no++, '6. Sarana Prasarana (Kesehatan & Pem)', 'Kantor Kelurahan', sp.kesehatan_pemerintahan?.kantor_kelurahan ?? 'Permanen', '-', 'Pemerintahan']);
    exportData.push([no++, '6. Sarana Prasarana (Kesehatan & Pem)', 'Puskesmas / Pustu', sp.kesehatan_pemerintahan?.puskesmas ?? 0, 'Unit', 'Kesehatan']);
    exportData.push([no++, '6. Sarana Prasarana (Kesehatan & Pem)', 'Posyandu', sp.kesehatan_pemerintahan?.posyandu ?? 0, 'Unit', 'Kesehatan']);
    exportData.push([no++, '6. Sarana Prasarana (Kesehatan & Pem)', 'Poliklinik / Balai Pengobatan', sp.kesehatan_pemerintahan?.poliklinik ?? 0, 'Unit', 'Kesehatan']);
    exportData.push([no++, '6. Sarana Prasarana (Pendidikan)', 'PAUD', sp.gedung_sekolah?.paud ?? 0, 'Gedung', 'Pendidikan']);
    exportData.push([no++, '6. Sarana Prasarana (Pendidikan)', 'TK', sp.gedung_sekolah?.tk ?? 0, 'Gedung', 'Pendidikan']);
    exportData.push([no++, '6. Sarana Prasarana (Pendidikan)', 'SD / MI', sp.gedung_sekolah?.sd ?? 0, 'Gedung', 'Pendidikan']);
    exportData.push([no++, '6. Sarana Prasarana (Pendidikan)', 'SMP / MTs', sp.gedung_sekolah?.smp ?? 0, 'Gedung', 'Pendidikan']);
    exportData.push([no++, '6. Sarana Prasarana (Pendidikan)', 'SMA / SMK / MA', sp.gedung_sekolah?.sma ?? 0, 'Gedung', 'Pendidikan']);
    exportData.push([no++, '6. Sarana Prasarana (Pendidikan)', 'Perguruan Tinggi', sp.gedung_sekolah?.perguruan_tinggi ?? 0, 'Gedung', 'Pendidikan']);
    exportData.push([no++, '6. Sarana Prasarana (Ibadah)', 'Masjid', (sp.sarana_ibadah?.masjid ?? record.sarana_ibadah?.masjid) || 0, 'Unit', 'Tempat Ibadah']);
    exportData.push([no++, '6. Sarana Prasarana (Ibadah)', 'Mushola / Langgar', (sp.sarana_ibadah?.mushola ?? record.sarana_ibadah?.mushola) || 0, 'Unit', 'Tempat Ibadah']);
    exportData.push([no++, '6. Sarana Prasarana (Ibadah)', 'Gereja', (sp.sarana_ibadah?.gereja ?? record.sarana_ibadah?.gereja) || 0, 'Unit', 'Tempat Ibadah']);
    exportData.push([no++, '6. Sarana Prasarana (Ibadah)', 'Pura', (sp.sarana_ibadah?.pura ?? record.sarana_ibadah?.pura) || 0, 'Unit', 'Tempat Ibadah']);
    exportData.push([no++, '6. Sarana Prasarana (Ibadah)', 'Vihara', (sp.sarana_ibadah?.vihara ?? record.sarana_ibadah?.vihara) || 0, 'Unit', 'Tempat Ibadah']);
    exportData.push([no++, '6. Sarana Prasarana (Ibadah)', 'Klenteng', (sp.sarana_ibadah?.klenteng ?? record.sarana_ibadah?.klenteng) || 0, 'Unit', 'Tempat Ibadah']);
    exportData.push([no++, '6. Sarana Prasarana (Umum)', 'Lapangan Olahraga', (sp.prasarana_umum?.olahraga ?? record.prasarana_umum?.olahraga) || 0, 'Unit', 'Prasarana Umum']);
    exportData.push([no++, '6. Sarana Prasarana (Umum)', 'Kesenian & Budaya', (sp.prasarana_umum?.kesenian_budaya ?? record.prasarana_umum?.kesenian_budaya) || 0, 'Unit', 'Prasarana Umum']);
    exportData.push([no++, '6. Sarana Prasarana (Umum)', 'Balai Pertemuan Warga', (sp.prasarana_umum?.balai_pertemuan ?? record.prasarana_umum?.balai_pertemuan) || 0, 'Unit', 'Prasarana Umum']);

    // 7. PERSONIL & DIREKTORI WILAYAH
    if (isCity) {
      exportData.push([no++, '7. Pimpinan Wilayah', 'Wali Kota Bontang', record.lurah?.nama || 'Pemerintah Kota Bontang', '-', 'Kepala Daerah']);
      exportData.push([no++, '7. Pimpinan Wilayah', 'Sekretaris Daerah (Sekda)', record.sekretaris_lurah?.nama || '-', '-', 'Sekretaris Daerah']);
      
      // Direktori 3 Camat
      Object.entries(DEFAULT_PEJABAT_BONTANG.KECAMATAN).forEach(([kecKey, kecObj]) => {
        const kecLabel = kecKey === 'KEC_BONTANG_SELATAN' ? 'Camat Bontang Selatan' : kecKey === 'KEC_BONTANG_UTARA' ? 'Camat Bontang Utara' : 'Camat Bontang Barat';
        exportData.push([no++, '7. Direktori Camat', kecLabel, kecObj.camat?.nama || '-', '-', 'Pimpinan Kecamatan']);
      });

      // Direktori 15 Lurah
      ALL_15_KELURAHAN.forEach(kName => {
        const lurahRec = dbSource[kName]?.lurah;
        exportData.push([no++, '7. Direktori Lurah', `Lurah ${kName}`, lurahRec?.nama || '-', '-', `Kelurahan ${kName}`]);
      });
    } else if (isKecamatan) {
      exportData.push([no++, '7. Pimpinan Wilayah', `Camat ${cleanKecamatanName}`, record.lurah?.nama || '-', '-', 'Pimpinan Kecamatan']);
      exportData.push([no++, '7. Pimpinan Wilayah', `Sekretaris Camat (Sekcam)`, record.sekretaris_lurah?.nama || '-', '-', 'Sekretaris Kecamatan']);
      
      // Direktori Lurah Binaan
      const targetKels = KELURAHAN_BY_KECAMATAN[cleanKecamatanName] || [];
      targetKels.forEach(kName => {
        const lurahRec = dbSource[kName]?.lurah;
        exportData.push([no++, '7. Direktori Lurah Binaan', `Lurah ${kName}`, lurahRec?.nama || '-', '-', `Kelurahan Binaan`]);
      });
      // Detail Personil Kelurahan + Komposisi Pegawai Gol I-IV
      const lurahTmtVal = (record.lurah_tmt || record.lurah?.tmt)
        ? (!isNaN(new Date(record.lurah_tmt || record.lurah?.tmt || '').getTime())
            ? new Date(record.lurah_tmt || record.lurah?.tmt || '').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
            : (record.lurah_tmt || record.lurah?.tmt))
        : '-';
      const seklurTmtVal = (record.seklur_tmt || record.sekretaris_lurah?.tmt)
        ? (!isNaN(new Date(record.seklur_tmt || record.sekretaris_lurah?.tmt || '').getTime())
            ? new Date(record.seklur_tmt || record.sekretaris_lurah?.tmt || '').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
            : (record.seklur_tmt || record.sekretaris_lurah?.tmt))
        : '-';

      exportData.push([no++, '7. Personil Aparatur', 'Nama Lurah', record.lurah?.nama || '-', '-', 'Pimpinan Kelurahan']);
      exportData.push([no++, '7. Personil Aparatur', 'NIP Lurah', record.lurah?.nip || '-', '-', 'NIP']);
      exportData.push([no++, '7. Personil Aparatur', 'Pangkat / Golongan Lurah', record.lurah?.pangkat || '-', '-', 'Pangkat / Ruang']);
      exportData.push([no++, '7. Personil Aparatur', 'Pendidikan Terakhir', record.lurah?.pendidikan || '-', '-', 'Pendidikan Formal']);
      exportData.push([no++, '7. Personil Aparatur', 'TMT Jabatan Lurah', lurahTmtVal, '-', 'Mulai Tugas']);
      exportData.push([no++, '7. Personil Aparatur', 'Jenis Kelamin', record.lurah?.jenis_kelamin || '-', '-', 'Gender']);
      exportData.push([no++, '7. Personil Aparatur', 'Riwayat Jabatan', record.lurah?.riwayat_jabatan || '-', '-', 'Karier']);
      if (record.lurah_career_history && record.lurah_career_history.length > 0) {
        record.lurah_career_history.forEach((hist, hIdx) => {
          if (hist.jabatan || hist.tahun) {
            exportData.push([no++, '7. Personil Aparatur (Riwayat Jabatan)', `Riwayat Jabatan #${hIdx + 1}`, `${hist.jabatan}${hist.tahun ? ` (${hist.tahun})` : ''}`, '-', 'Karier Sebelumnya']);
          }
        });
      }
      exportData.push([no++, '7. Personil Aparatur', 'Nama Seklur', record.sekretaris_lurah?.nama || '-', '-', 'Sekretaris Kelurahan']);
      exportData.push([no++, '7. Personil Aparatur', 'NIP Seklur', record.sekretaris_lurah?.nip || '-', '-', 'NIP']);
      exportData.push([no++, '7. Personil Aparatur', 'Pangkat / Golongan Seklur', record.sekretaris_lurah?.pangkat || '-', '-', 'Pangkat / Ruang']);
      exportData.push([no++, '7. Personil Aparatur', 'Pendidikan Seklur', record.sekretaris_lurah?.pendidikan || '-', '-', 'Pendidikan Formal']);
      exportData.push([no++, '7. Personil Aparatur', 'TMT Jabatan Seklur', seklurTmtVal, '-', 'Mulai Tugas']);
      exportData.push([no++, '7. Personil Aparatur', 'Jenis Kelamin Seklur', record.sekretaris_lurah?.jenis_kelamin || '-', '-', 'Gender']);
      exportData.push([no++, '7. Personil Aparatur', 'Riwayat Jabatan Seklur', record.sekretaris_lurah?.riwayat_jabatan || '-', '-', 'Karier Seklur']);
      if (record.sekretaris_career_history && record.sekretaris_career_history.length > 0) {
        record.sekretaris_career_history.forEach((hist, hIdx) => {
          if (hist.jabatan || hist.tahun) {
            exportData.push([no++, '7. Personil Aparatur (Riwayat Jabatan Seklur)', `Riwayat Jabatan Seklur #${hIdx + 1}`, `${hist.jabatan}${hist.tahun ? ` (${hist.tahun})` : ''}`, '-', 'Karier Sebelumnya']);
          }
        });
      }
      exportData.push([no++, '7. Personil Aparatur', 'Pegawai Golongan I', record.jumlah_pegawai?.gol_1 || 0, 'Orang', 'PNS / ASN']);
      exportData.push([no++, '7. Personil Aparatur', 'Pegawai Golongan II', record.jumlah_pegawai?.gol_2 || 0, 'Orang', 'PNS / ASN']);
      exportData.push([no++, '7. Personil Aparatur', 'Pegawai Golongan III', record.jumlah_pegawai?.gol_3 || 0, 'Orang', 'PNS / ASN']);
      exportData.push([no++, '7. Personil Aparatur', 'Pegawai Golongan IV', record.jumlah_pegawai?.gol_4 || 0, 'Orang', 'PNS / ASN']);
      const totalPns = (record.jumlah_pegawai?.gol_1 || 0) + (record.jumlah_pegawai?.gol_2 || 0) + (record.jumlah_pegawai?.gol_3 || 0) + (record.jumlah_pegawai?.gol_4 || 0);
      exportData.push([no++, '7. Personil Aparatur', 'Total Pegawai PNS', totalPns, 'Orang', 'Total Aparatur']);
    }

    // 8. DATA KEWENANGAN (HANYA UNTUK TINGKAT KELURAHAN)
    if (!isCity && !isKecamatan) {
      if (record.urusan_wajib && record.urusan_wajib.length > 0) {
        record.urusan_wajib.forEach((uw, idx) => {
          exportData.push([no++, '8. Kewenangan (Urusan Wajib)', `Urusan Wajib #${idx + 1}: ${uw.bidang || 'Bidang'}`, uw.urusan || '-', '-', 'Kewenangan Daerah']);
        });
      } else {
        exportData.push([no++, '8. Kewenangan (Urusan Wajib)', 'Urusan Pemerintahan Wajib', 'Pelayanan Dasar & Trantibum', '-', 'Kewenangan Standar']);
      }

      if (record.urusan_pilihan && record.urusan_pilihan.length > 0) {
        record.urusan_pilihan.forEach((up, idx) => {
          exportData.push([no++, '8. Kewenangan (Urusan Pilihan)', `Urusan Pilihan #${idx + 1}: ${up.bidang || 'Bidang'}`, up.urusan || '-', '-', 'Kewenangan Daerah']);
        });
      } else {
        exportData.push([no++, '8. Kewenangan (Urusan Pilihan)', 'Urusan Pemerintahan Pilihan', 'Pemberdayaan Masyarakat & UMKM', '-', 'Kewenangan Pilihan']);
      }
    }

    // 9. PROGRAM YANG DITERIMA KELURAHAN (HANYA UNTUK TINGKAT KELURAHAN)
    if (!isCity && !isKecamatan) {
      if (record.program_pusat && record.program_pusat.length > 0) {
        record.program_pusat.forEach((p, idx) => {
          exportData.push([no++, '9. Program Yang Diterima', `Program Pusat #${idx + 1}: ${p.nama_program}`, typeof p.besar_anggaran === 'number' ? `Rp ${p.besar_anggaran.toLocaleString('id-ID')}` : p.besar_anggaran || '-', 'Rupiah', 'Pemerintah Pusat']);
        });
      }
      if (record.program_provinsi && record.program_provinsi.length > 0) {
        record.program_provinsi.forEach((p, idx) => {
          exportData.push([no++, '9. Program Yang Diterima', `Program Provinsi #${idx + 1}: ${p.nama_program}`, typeof p.besar_anggaran === 'number' ? `Rp ${p.besar_anggaran.toLocaleString('id-ID')}` : p.besar_anggaran || '-', 'Rupiah', 'Pemerintah Provinsi']);
        });
      }
      if (record.program_kota && record.program_kota.length > 0) {
        record.program_kota.forEach((p, idx) => {
          exportData.push([no++, '9. Program Yang Diterima', `Program Kota #${idx + 1}: ${p.nama_program}`, typeof p.besar_anggaran === 'number' ? `Rp ${p.besar_anggaran.toLocaleString('id-ID')}` : p.besar_anggaran || '-', 'Rupiah', 'Pemerintah Kota']);
        });
      }
    }

    // 10. DATA KEUANGAN KELURAHAN (HANYA UNTUK TINGKAT KELURAHAN)
    if (!isCity && !isKecamatan) {
      exportData.push([no++, '10. Data Keuangan', 'Anggaran APBD Kota Bontang', `Rp ${(record.anggaran_apbd_kota || 0).toLocaleString('id-ID')}`, 'Rupiah', 'Alokasi APBD']);
      exportData.push([no++, '10. Data Keuangan', 'SKPD / Perangkat Daerah Pengampu', record.skpd || '-', '-', 'Induk Anggaran']);
      exportData.push([no++, '10. Data Keuangan', 'Bantuan Keuangan Pusat (APBN)', `Rp ${(record.bantuan_keuangan?.pusat || 0).toLocaleString('id-ID')}`, 'Rupiah', 'Transfer Pusat']);
      exportData.push([no++, '10. Data Keuangan', 'Bantuan Keuangan Provinsi (Bankeu)', `Rp ${(record.bantuan_keuangan?.provinsi || 0).toLocaleString('id-ID')}`, 'Rupiah', 'Bankeu Provinsi']);
      exportData.push([no++, '10. Data Keuangan', 'Bantuan Keuangan Kota', `Rp ${(record.bantuan_keuangan?.kota || 0).toLocaleString('id-ID')}`, 'Rupiah', 'Bantuan Kota']);
      exportData.push([no++, '10. Data Keuangan', 'Pendapatan Hibah', `Rp ${(record.bantuan_keuangan?.hibah || 0).toLocaleString('id-ID')}`, 'Rupiah', 'Hibah']);
      exportData.push([no++, '10. Data Keuangan', 'Sumbangan / Pihak Ketiga', `Rp ${(record.bantuan_keuangan?.sumbangan || 0).toLocaleString('id-ID')}`, 'Rupiah', 'Sumbangan']);
      exportData.push([no++, '10. Data Keuangan', 'Swadaya Masyarakat', `Rp ${(record.bantuan_keuangan?.swadaya || 0).toLocaleString('id-ID')}`, 'Rupiah', 'Swadaya']);
    }

    // 11. KELEMBAGAAN MASYARAKAT (AGREGASI WILAYAH ATAU KELURAHAN)
    const kelembagaanPrefix = (isCity || isKecamatan) ? 'Agregasi Kelembagaan' : '11. Kelembagaan';
    
    // LPM
    exportData.push([no++, `${kelembagaanPrefix} (LPM)`, isCity || isKecamatan ? 'Total LPM Wilayah' : 'Jumlah LPM Kelurahan', isCity ? 15 : isKecamatan ? (KELURAHAN_BY_KECAMATAN[cleanKecamatanName]?.length || 1) : 1, 'Lembaga', 'LPM']);
    exportData.push([no++, `${kelembagaanPrefix} (LPM)`, 'Total Pengurus LPM', record.lpm?.jumlah_pengurus || 0, 'Orang', 'Struktur LPM']);
    exportData.push([no++, `${kelembagaanPrefix} (LPM)`, 'Total Anggota LPM', record.lpm?.jumlah_anggota || 0, 'Orang', 'Anggota LPM']);
    exportData.push([no++, `${kelembagaanPrefix} (LPM)`, 'Total Kegiatan LPM per Bulan', record.lpm?.jumlah_kegiatan_per_bulan || 0, 'Kegiatan/Bln', 'Aktivitas LPM']);
    exportData.push([no++, `${kelembagaanPrefix} (LPM)`, 'Total Dana yang Dikelola LPM', `Rp ${(record.lpm?.dana_dikelola || 0).toLocaleString('id-ID')}`, 'Rupiah', 'Pengelolaan Dana']);

    // PKK
    exportData.push([no++, `${kelembagaanPrefix} (PKK)`, 'Total Pengurus PKK', record.pkk?.jumlah_pengurus || 0, 'Orang', 'Struktur PKK']);
    exportData.push([no++, `${kelembagaanPrefix} (PKK)`, 'Total Anggota PKK', record.pkk?.jumlah_anggota || 0, 'Orang', 'Anggota PKK']);
    exportData.push([no++, `${kelembagaanPrefix} (PKK)`, 'Total Kegiatan PKK per Bulan', record.pkk?.jumlah_kegiatan_per_bulan || 0, 'Kegiatan/Bln', 'Aktivitas PKK']);
    exportData.push([no++, `${kelembagaanPrefix} (PKK)`, 'Total Buku Administrasi PKK', record.pkk?.jumlah_buku_administrasi || 0, 'Buku', 'Tertib Administrasi']);
    exportData.push([no++, `${kelembagaanPrefix} (PKK)`, 'Total Dana yang Dikelola PKK', `Rp ${(record.pkk?.dana_dikelola || 0).toLocaleString('id-ID')}`, 'Rupiah', 'Pengelolaan Dana']);

    // RT / RW
    exportData.push([no++, `${kelembagaanPrefix} (RT/RW)`, 'Total Rukun Tetangga (RT)', record.rt_rw?.jumlah_rt || 0, 'Unit RT', 'Rukun Tetangga']);
    exportData.push([no++, `${kelembagaanPrefix} (RT/RW)`, 'Total Rukun Warga (RW)', record.rt_rw?.jumlah_rw || 0, 'Unit RW', 'Rukun Warga']);
    exportData.push([no++, `${kelembagaanPrefix} (RT/RW)`, 'Rata-Rata Insentif Ketua RW / Bulan', `Rp ${(record.rt_rw?.penghasilan_ketua_rw_bulan || 0).toLocaleString('id-ID')}`, 'Rupiah/Bln', 'Insentif RW']);
    exportData.push([no++, `${kelembagaanPrefix} (RT/RW)`, 'Rata-Rata Insentif Ketua RT / Bulan', `Rp ${(record.rt_rw?.penghasilan_ketua_rt_bulan || 0).toLocaleString('id-ID')}`, 'Rupiah/Bln', 'Insentif RT']);

    // Karang Taruna
    exportData.push([no++, `${kelembagaanPrefix} (Karang Taruna)`, 'Total Unit Karang Taruna', record.karang_taruna?.jumlah_karang_taruna || 1, 'Unit', 'Karang Taruna']);
    exportData.push([no++, `${kelembagaanPrefix} (Karang Taruna)`, 'Total Anggota Karang Taruna', record.karang_taruna?.jumlah_anggota || 0, 'Orang', 'Anggota Karang Taruna']);

    // Lembaga Lainnya (Kelurahan Only)
    if (!isCity && !isKecamatan && record.lembaga_lainnya && record.lembaga_lainnya.length > 0) {
      record.lembaga_lainnya.forEach((lem, idx) => {
        exportData.push([no++, '11. Kelembagaan Lainnya', `Lembaga #${idx + 1}: ${lem.nama_lembaga}`, lem.jumlah_pengurus || 0, 'Orang Pengurus', 'Lembaga Masyarakat']);
      });
    }

    // 12. KETENTRAMAN, KETERTIBAN & PENANGGULANGAN BENCANA
    const trantibPrefix = (isCity || isKecamatan) ? 'Ketentraman & Ketertiban Wilayah' : '12. Ketentraman & Ketertiban';
    exportData.push([no++, trantibPrefix, 'Total Satuan Perlindungan Masyarakat (Satlinmas)', record.linmas_count || 0, 'Orang', 'Kesiapsiagaan Linmas']);
    exportData.push([no++, trantibPrefix, 'Total Pos Kamling Aktif', record.pos_kamling_count || 0, 'Pos', 'Pos Ronda Siskamling']);
    exportData.push([no++, trantibPrefix, 'Operasi Penertiban Trantibum', record.operasi_penertiban_count || 0, 'Kali', 'Operasi Trantibum']);
    
    // Kriminalitas
    exportData.push([no++, `${trantibPrefix} (Kriminalitas)`, 'Kasus Pencurian', record.kejadian_kriminal?.pencurian || 0, 'Kasus', 'Gangguan Kamtibmas']);
    exportData.push([no++, `${trantibPrefix} (Kriminalitas)`, 'Kasus Pemerkosaan / Asusila', record.kejadian_kriminal?.pemerkosaan || 0, 'Kasus', 'Gangguan Kamtibmas']);
    exportData.push([no++, `${trantibPrefix} (Kriminalitas)`, 'Kasus Kenakalan Remaja', record.kejadian_kriminal?.kenakalan_remaja || 0, 'Kasus', 'Gangguan Kamtibmas']);
    exportData.push([no++, `${trantibPrefix} (Kriminalitas)`, 'Kasus Pembunuhan', record.kejadian_kriminal?.pembunuhan || 0, 'Kasus', 'Gangguan Kamtibmas']);
    exportData.push([no++, `${trantibPrefix} (Kriminalitas)`, 'Kasus Perampokan', record.kejadian_kriminal?.perampokan || 0, 'Kasus', 'Gangguan Kamtibmas']);
    exportData.push([no++, `${trantibPrefix} (Kriminalitas)`, 'Kasus Penipuan', record.kejadian_kriminal?.penipuan || 0, 'Kasus', 'Gangguan Kamtibmas']);
    const totKriminal = (record.kejadian_kriminal?.pencurian || 0) + (record.kejadian_kriminal?.pemerkosaan || 0) + (record.kejadian_kriminal?.kenakalan_remaja || 0) + (record.kejadian_kriminal?.pembunuhan || 0) + (record.kejadian_kriminal?.perampokan || 0) + (record.kejadian_kriminal?.penipuan || 0);
    exportData.push([no++, `${trantibPrefix} (Kriminalitas)`, 'Total Kejadian Kriminalitas', totKriminal, 'Kasus', 'Total Kamtibmas']);

    // Penanggulangan Bencana
    exportData.push([no++, `${trantibPrefix} (Bencana)`, 'Jumlah Kejadian Bencana Alam', record.kejadian_bencana_count || 0, 'Kali', 'Bencana Alam']);
    exportData.push([no++, `${trantibPrefix} (Bencana)`, 'Jumlah Pos Penanggulangan Bencana', record.pos_bencana_count || 0, 'Unit Pos', 'Posko Bencana']);
    if (!isCity && !isKecamatan) {
      exportData.push([no++, `${trantibPrefix} (Kehutanan)`, 'Kejadian Pembalakan Liar / Perambahan', record.pembalakan_liar_count || 0, 'Kasus', 'Lingkungan Hidup']);
      exportData.push([no++, `${trantibPrefix} (Kehutanan)`, 'Pos Pengamanan Hutan Lindung', record.pos_hutan_lindung_count || 0, 'Pos', 'Hutan Lindung']);
    }

    const wsSummary = XLSX.utils.aoa_to_sheet(exportData);
    wsSummary['!cols'] = [{ wch: 6 }, { wch: 32 }, { wch: 45 }, { wch: 28 }, { wch: 18 }, { wch: 32 }];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, wsSummary, isCity || isKecamatan ? 'Monografi Lengkap Kompilasi' : 'Buku Monografi Lengkap');

    // ----------------------------------------------------
    // SHEET 2: RINCIAN TABEL KOMPILASI KELURAHAN (JIKA KOTA / KECAMATAN)
    // ----------------------------------------------------
    if (isCity || isKecamatan) {
      let targetKels: string[] = [];
      if (isCity) {
        targetKels = ALL_15_KELURAHAN;
      } else {
        targetKels = KELURAHAN_BY_KECAMATAN[cleanKecamatanName] || [];
      }

      const breakdownData: any[][] = [
        [isCity ? 'TABEL RINCIAN HASIL KOMPILASI 15 KELURAHAN SE-KOTA BONTANG' : `TABEL RINCIAN HASIL KOMPILASI KELURAHAN BINAAN KECAMATAN ${cleanKecamatanName.toUpperCase()}`],
        [`Periode: ${selectedSemester} Tahun Anggaran ${selectedYear}`],
        [''],
        [
          'NO',
          'NAMA KELURAHAN',
          'KECAMATAN',
          'LUAS WILAYAH (HA)',
          'PENDUDUK LAKI-LAKI (JIWA)',
          'PENDUDUK PEREMPUAN (JIWA)',
          'TOTAL PENDUDUK (JIWA)',
          'JUMLAH RT',
          'JUMLAH RW',
          'SATLINMAS (ORG)',
          'POS KAMLING (UNIT)',
          'NAMA LURAH',
          'NIP LURAH',
          'PANGKAT / GOL',
          'PENDIDIKAN',
          'TMT JABATAN'
        ]
      ];

      let sumLuas = 0;
      let sumLaki = 0;
      let sumPerempuan = 0;
      let sumTotalJiwa = 0;
      let sumRt = 0;
      let sumRw = 0;
      let sumLinmas = 0;
      let sumPosKamling = 0;

      targetKels.forEach((kName, idx) => {
        const kelRec = dbSource[kName] || createDefaultMonografiRecord(
          kName,
          KELURAHAN_BY_KECAMATAN['Bontang Utara'].includes(kName)
            ? 'Bontang Utara'
            : KELURAHAN_BY_KECAMATAN['Bontang Barat'].includes(kName)
            ? 'Bontang Barat'
            : 'Bontang Selatan',
          { periode_semester: selectedSemester, tahun_anggaran: selectedYear }
        );

        const luas = kelRec.luas_wilayah || 0;
        const laki = kelRec.jumlah_penduduk?.laki_laki || 0;
        const perem = kelRec.jumlah_penduduk?.perempuan || 0;
        const total = laki + perem;
        const rt = kelRec.rt_rw?.jumlah_rt || 0;
        const rw = kelRec.rt_rw?.jumlah_rw || 0;
        const linmas = kelRec.linmas_count || 0;
        const pos = kelRec.pos_kamling_count || 0;

        sumLuas += luas;
        sumLaki += laki;
        sumPerempuan += perem;
        sumTotalJiwa += total;
        sumRt += rt;
        sumRw += rw;
        sumLinmas += linmas;
        sumPosKamling += pos;

        let kecInduk = kelRec.kecamatan;
        if (!kecInduk) {
          if (KELURAHAN_BY_KECAMATAN['Bontang Utara'].includes(kName)) kecInduk = 'Bontang Utara';
          else if (KELURAHAN_BY_KECAMATAN['Bontang Barat'].includes(kName)) kecInduk = 'Bontang Barat';
          else kecInduk = 'Bontang Selatan';
        }

        const kelLurahTmt = (kelRec.lurah_tmt || kelRec.lurah?.tmt)
          ? (!isNaN(new Date(kelRec.lurah_tmt || kelRec.lurah?.tmt || '').getTime())
              ? new Date(kelRec.lurah_tmt || kelRec.lurah?.tmt || '').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
              : (kelRec.lurah_tmt || kelRec.lurah?.tmt))
          : '-';

        breakdownData.push([
          idx + 1,
          `Kelurahan ${kName}`,
          kecInduk,
          luas,
          laki,
          perem,
          total,
          rt,
          rw,
          linmas,
          pos,
          kelRec.lurah?.nama || '-',
          kelRec.lurah?.nip || '-',
          kelRec.lurah?.pangkat || '-',
          kelRec.lurah?.pendidikan || '-',
          kelLurahTmt
        ]);
      });

      // Total Row
      breakdownData.push([
        '',
        'TOTAL KOMPILASI',
        `${targetKels.length} Kelurahan`,
        sumLuas,
        sumLaki,
        sumPerempuan,
        sumTotalJiwa,
        sumRt,
        sumRw,
        sumLinmas,
        sumPosKamling,
        '-',
        '-',
        '-',
        '-',
        '-'
      ]);

      const wsBreakdown = XLSX.utils.aoa_to_sheet(breakdownData);
      wsBreakdown['!cols'] = [
        { wch: 6 },
        { wch: 22 },
        { wch: 18 },
        { wch: 18 },
        { wch: 20 },
        { wch: 20 },
        { wch: 20 },
        { wch: 12 },
        { wch: 12 },
        { wch: 15 },
        { wch: 18 },
        { wch: 28 },
        { wch: 22 },
        { wch: 18 },
        { wch: 15 },
        { wch: 18 }
      ];

      XLSX.utils.book_append_sheet(wb, wsBreakdown, isCity ? 'Kompilasi 15 Kelurahan' : 'Kompilasi Kelurahan Binaan');
    }

    XLSX.writeFile(wb, fileName);
  } catch (err) {
    console.error('Gagal mengekspor Excel:', err);
  }
}

// ============================================================
// PDF REPORT PRINT & EXPORT GENERATOR
// ============================================================

export function exportMonografiToPDF(record: MonografiRecord, fullDb?: Record<string, MonografiRecord>): void {
  try {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Harap izinkan pop-up browser untuk mencetak/mengunduh PDF Monografi.');
      return;
    }

    const r: any = record || {};
    const kelurahanName = r.nama_kelurahan || '';
    const selectedSemester = r.periode_semester || r.semester || 'I';
    const semesterStr = selectedSemester === 'Semester II' || selectedSemester === 'II' ? 'II' : 'I';
    const selectedYear = r.tahun_anggaran || r.tahun || new Date().getFullYear();
    const totalLaki = r.penduduk_laki ?? r.jumlah_penduduk?.laki_laki ?? 0;
    const totalPerempuan = r.penduduk_perempuan ?? r.jumlah_penduduk?.perempuan ?? 0;
    const totalPenduduk = r.total_penduduk ?? (totalLaki + totalPerempuan);
    const totalKK = r.total_kk ?? r.jumlah_penduduk?.jumlah_kk ?? 0;
    const luasWilayah = r.luas_wilayah || 0;
    const kepadatan = luasWilayah > 0 ? (totalPenduduk / luasWilayah).toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '-';

    const isCity = kelurahanName === 'Kota Bontang' || kelurahanName === 'KOTA_BONTANG' || (r.scope === 'KOTA_BONTANG');
    const isKecamatan = !isCity && (kelurahanName.startsWith('Kecamatan') || kelurahanName.startsWith('KEC_') || (r.scope && r.scope.startsWith('KEC_')));

    let cleanKecamatanName = r.kecamatan_induk || r.kecamatan || '';
    if (isKecamatan) {
      cleanKecamatanName = kelurahanName.replace(/^KEC_|^Kecamatan\s+/i, '').replace(/_/g, ' ');
    }

    // ============================================================
    // DOKUMEN KOMPILASI WILAYAH (KOTA BONTANG & KECAMATAN)
    // ============================================================
    if (isCity || isKecamatan) {
      const isKota = isCity;
      let namaKecamatan = cleanKecamatanName;
      if (!namaKecamatan) {
        if (kelurahanName.toLowerCase().includes('selatan')) namaKecamatan = 'Bontang Selatan';
        else if (kelurahanName.toLowerCase().includes('barat')) namaKecamatan = 'Bontang Barat';
        else namaKecamatan = 'Bontang Utara';
      }

      const KEL_CONFIG: Record<string, { kecamatan: string; altKeys: string[] }> = {
        'Bontang Baru': { kecamatan: 'Bontang Utara', altKeys: [] },
        'Bontang Kuala': { kecamatan: 'Bontang Utara', altKeys: [] },
        'Loktuan': { kecamatan: 'Bontang Utara', altKeys: [] },
        'Guntung': { kecamatan: 'Bontang Utara', altKeys: [] },
        'Gunung Elai': { kecamatan: 'Bontang Utara', altKeys: [] },
        'Api-Api': { kecamatan: 'Bontang Utara', altKeys: [] },
        'Tanjung Laut': { kecamatan: 'Bontang Selatan', altKeys: [] },
        'Tanjung Laut Indah': { kecamatan: 'Bontang Selatan', altKeys: [] },
        'Berbas Tengah': { kecamatan: 'Bontang Selatan', altKeys: [] },
        'Berbas Pantai': { kecamatan: 'Bontang Selatan', altKeys: [] },
        'Satimpo': { kecamatan: 'Bontang Selatan', altKeys: [] },
        'Bontang Lestari': { kecamatan: 'Bontang Selatan', altKeys: [] },
        'Belimbing': { kecamatan: 'Bontang Barat', altKeys: [] },
        'Kanaan': { kecamatan: 'Bontang Barat', altKeys: [] },
        'Gunung Telihan': { kecamatan: 'Bontang Barat', altKeys: ['Telihan'] },
      };

      let targetNames: string[] = [];
      if (isKota) {
        targetNames = [
          'Bontang Baru', 'Bontang Kuala', 'Loktuan', 'Guntung', 'Gunung Elai', 'Api-Api',
          'Tanjung Laut', 'Tanjung Laut Indah', 'Berbas Tengah', 'Berbas Pantai', 'Satimpo', 'Bontang Lestari',
          'Belimbing', 'Kanaan', 'Gunung Telihan',
        ];
      } else if (namaKecamatan.toLowerCase().includes('utara')) {
        targetNames = ['Bontang Baru', 'Bontang Kuala', 'Loktuan', 'Guntung', 'Gunung Elai', 'Api-Api'];
      } else if (namaKecamatan.toLowerCase().includes('selatan')) {
        targetNames = ['Tanjung Laut', 'Tanjung Laut Indah', 'Berbas Tengah', 'Berbas Pantai', 'Satimpo', 'Bontang Lestari'];
      } else {
        targetNames = ['Belimbing', 'Kanaan', 'Gunung Telihan'];
      }

      const filteredKelurahanList = targetNames.map((name, idx) => {
        const cfg = KEL_CONFIG[name] || { kecamatan: namaKecamatan || 'Bontang Selatan', altKeys: [] };
        let rec: any = fullDb?.[name];
        if (!rec) {
          for (const alt of cfg.altKeys) {
            if (fullDb?.[alt]) {
              rec = fullDb[alt];
              break;
            }
          }
        }
        if (!rec && name === 'Gunung Telihan' && fullDb?.['Telihan']) {
          rec = fullDb['Telihan'];
        }
        if (!rec && name === 'Telihan' && fullDb?.['Gunung Telihan']) {
          rec = fullDb['Gunung Telihan'];
        }
        if (!rec) {
          rec = createDefaultMonografiRecord(name, cfg.kecamatan, {
            periode_semester: (r.periode_semester || r.semester || 'Semester I') as any,
            tahun_anggaran: Number(selectedYear),
          });
        }

        const lk = rec.penduduk_laki ?? rec.jumlah_penduduk?.laki_laki ?? 0;
        const pr = rec.penduduk_perempuan ?? rec.jumlah_penduduk?.perempuan ?? 0;
        const tot = rec.total_penduduk ?? (lk + pr);
        const kk = rec.total_kk ?? rec.jumlah_penduduk?.jumlah_kk ?? 0;
        const anak = rec.usia_anak ?? rec.jumlah_penduduk?.usia_0_15 ?? 0;
        const prod = rec.usia_produktif ?? rec.jumlah_penduduk?.usia_15_65 ?? 0;
        const lansia = rec.usia_lansia ?? rec.jumlah_penduduk?.usia_diatas_66 ?? 0;

        const rt = rec.total_rt ?? rec.rt_rw?.jumlah_rt ?? 0;
        const lpm = rec.lpm_pengurus ?? rec.lpm?.jumlah_pengurus ?? 0;
        const pkk = rec.pkk_pengurus ?? rec.pkk?.jumlah_pengurus ?? 0;
        const kt = rec.karang_taruna_anggota ?? rec.karang_taruna?.jumlah_anggota ?? 0;
        
        const candidates = [
          rec?.lkk_lainnya_count,
          rec?.lembaga_lainnya_count,
          rec?.lembaga_lainnya,
          rec?.lkk_lainnya,
          rec?.lembaga_kemasyarakatan_lainnya,
          rec?.lkk_lainnya_list,
          rec?.other_institutions,
          rec?.details?.lembaga_lainnya,
          rec?.details?.lkk_lainnya,
          rec?.details?.lkk_lainnya_count,
        ];

        let lembagaLainnyaVal = 0;
        for (const item of candidates) {
          if (item === undefined || item === null) continue;
          if (Array.isArray(item)) {
            if (item.length > 0) {
              lembagaLainnyaVal = item.length;
              break;
            }
          } else if (typeof item === 'number' && !isNaN(item)) {
            if (item > 0) {
              lembagaLainnyaVal = item;
              break;
            }
          } else if (typeof item === 'string' && item.trim() !== '') {
            const parsed = Number(item);
            if (!isNaN(parsed) && parsed > 0) {
              lembagaLainnyaVal = parsed;
              break;
            }
          }
        }

        const linmas = rec.linmas_anggota ?? rec.linmas_count ?? 0;
        const kamling = rec.pos_kamling ?? rec.pos_kamling_count ?? 0;
        const krim = rec.total_kriminalitas ?? (
          (rec.kasus_pencurian ?? rec.kejadian_kriminal?.pencurian ?? 0) +
          (rec.kasus_asusila ?? rec.kejadian_kriminal?.pemerkosaan ?? 0) +
          (rec.kasus_remaja ?? rec.kejadian_kriminal?.kenakalan_remaja ?? 0) +
          (rec.kasus_pembunuhan ?? rec.kejadian_kriminal?.pembunuhan ?? 0) +
          (rec.kasus_perampokan ?? rec.kejadian_kriminal?.perampokan ?? 0) +
          (rec.kasus_penipuan ?? rec.kejadian_kriminal?.penipuan ?? 0)
        );
        const benc = rec.kejadian_bencana ?? rec.kejadian_bencana_count ?? 0;
        const posko = rec.posko_bencana ?? rec.pos_bencana_count ?? 0;

        const lurahObj = rec.lurah || {};
        const lurahNama = rec.nama_lurah || lurahObj.nama || '';
        const lurahNip = rec.nip_lurah || lurahObj.nip || '';
        const lurahPangkat = rec.pangkat_lurah || lurahObj.pangkat || '';

        return {
          id: idx + 1,
          nama_kelurahan: name,
          luas_wilayah: rec.luas_wilayah || 0,
          penduduk_laki: lk,
          penduduk_perempuan: pr,
          total_penduduk: tot,
          total_kk: kk,
          usia_anak: anak,
          usia_produktif: prod,
          usia_lansia: lansia,
          total_rt: rt,
          lpm_pengurus: lpm,
          pkk_pengurus: pkk,
          karang_taruna_anggota: kt,
          lkk_lainnya_count: lembagaLainnyaVal,
          lembaga_lainnya_val: lembagaLainnyaVal,
          linmas_anggota: linmas,
          pos_kamling: kamling,
          total_kriminalitas: krim,
          kejadian_bencana: benc,
          posko_bencana: posko,
          nama_lurah: lurahNama,
          nip_lurah: lurahNip,
          pangkat_lurah: lurahPangkat,
        };
      });

      const totalLaki = filteredKelurahanList.reduce((acc, k) => acc + k.penduduk_laki, 0);
      const totalPerempuan = filteredKelurahanList.reduce((acc, k) => acc + k.penduduk_perempuan, 0);
      const totalPenduduk = filteredKelurahanList.reduce((acc, k) => acc + k.total_penduduk, 0);
      const totalKK = filteredKelurahanList.reduce((acc, k) => acc + k.total_kk, 0);
      const totalAnak = filteredKelurahanList.reduce((acc, k) => acc + k.usia_anak, 0);
      const totalProduktif = filteredKelurahanList.reduce((acc, k) => acc + k.usia_produktif, 0);
      const totalLansia = filteredKelurahanList.reduce((acc, k) => acc + k.usia_lansia, 0);

      const totalRT = filteredKelurahanList.reduce((acc, k) => acc + k.total_rt, 0);
      const totalLPM = filteredKelurahanList.reduce((acc, k) => acc + k.lpm_pengurus, 0);
      const totalPKK = filteredKelurahanList.reduce((acc, k) => acc + k.pkk_pengurus, 0);
      const totalKT = filteredKelurahanList.reduce((acc, k) => acc + k.karang_taruna_anggota, 0);
      const totalLainnya = filteredKelurahanList.reduce((acc, k) => acc + (k.lembaga_lainnya_val ?? k.lkk_lainnya_count ?? 0), 0);

      const totalLinmas = filteredKelurahanList.reduce((acc, k) => acc + k.linmas_anggota, 0);
      const totalPosKamling = filteredKelurahanList.reduce((acc, k) => acc + k.pos_kamling, 0);
      const totalKriminal = filteredKelurahanList.reduce((acc, k) => acc + k.total_kriminalitas, 0);
      const totalBencana = filteredKelurahanList.reduce((acc, k) => acc + k.kejadian_bencana, 0);
      const totalPosko = filteredKelurahanList.reduce((acc, k) => acc + k.posko_bencana, 0);

      const totalLuasCalculated = filteredKelurahanList.reduce((acc, k) => acc + (Number(k.luas_wilayah) || 0), 0);
      const luasWilayahVal = (r.luas_wilayah && Number(r.luas_wilayah) > 0)
        ? Number(r.luas_wilayah).toLocaleString('id-ID')
        : (totalLuasCalculated > 0 ? totalLuasCalculated.toLocaleString('id-ID') : '-');

      const dasarHukumVal = r.dasar_hukum || (isKota ? 'Undang-Undang Republik Indonesia Nomor 47 Tahun 1999' : 'Peraturan Daerah Kota Bontang Nomor 15 Tahun 2001');

      const getCamat = (kecKey: 'KEC_BONTANG_SELATAN' | 'KEC_BONTANG_UTARA' | 'KEC_BONTANG_BARAT', titleKec: string) => {
        const scopeRec: any = fullDb?.[kecKey];
        const def = DEFAULT_PEJABAT_BONTANG.KECAMATAN[kecKey]?.camat;
        const isCurrentActiveKec = !isKota && (
          (kecKey === 'KEC_BONTANG_SELATAN' && namaKecamatan.toLowerCase().includes('selatan')) ||
          (kecKey === 'KEC_BONTANG_UTARA' && namaKecamatan.toLowerCase().includes('utara')) ||
          (kecKey === 'KEC_BONTANG_BARAT' && namaKecamatan.toLowerCase().includes('barat'))
        );
        const activeLurah = isCurrentActiveKec ? r.lurah : null;
        return {
          nama_kecamatan: titleKec,
          nama_camat: activeLurah?.nama || scopeRec?.lurah?.nama || scopeRec?.nama_lurah || scopeRec?.camat?.nama || def?.nama || '-',
          nip: activeLurah?.nip || scopeRec?.lurah?.nip || scopeRec?.nip_lurah || scopeRec?.camat?.nip || def?.nip || '-',
          pangkat: activeLurah?.pangkat || scopeRec?.lurah?.pangkat || scopeRec?.pangkat_lurah || scopeRec?.camat?.pangkat || def?.pangkat || '-',
        };
      };

      const camatList = isKota
        ? [
            getCamat('KEC_BONTANG_UTARA', 'Kecamatan Bontang Utara'),
            getCamat('KEC_BONTANG_SELATAN', 'Kecamatan Bontang Selatan'),
            getCamat('KEC_BONTANG_BARAT', 'Kecamatan Bontang Barat'),
          ]
        : [
            getCamat(
              namaKecamatan.toLowerCase().includes('selatan')
                ? 'KEC_BONTANG_SELATAN'
                : namaKecamatan.toLowerCase().includes('barat')
                ? 'KEC_BONTANG_BARAT'
                : 'KEC_BONTANG_UTARA',
              `Kecamatan ${namaKecamatan}`
            ),
          ];

      const signerName = isKota
        ? (r.pejabat_pengesah?.nama || r.lurah?.nama || '...........................................')
        : (camatList[0]?.nama_camat !== '-' ? camatList[0]?.nama_camat : (r.lurah?.nama || '...........................................'));
      const signerPangkat = isKota
        ? (r.pejabat_pengesah?.pangkat || r.lurah?.pangkat || '-')
        : (camatList[0]?.pangkat !== '-' ? camatList[0]?.pangkat : (r.lurah?.pangkat || '-'));
      const signerNip = isKota
        ? (r.pejabat_pengesah?.nip || r.lurah?.nip || '...........................................')
        : (camatList[0]?.nip !== '-' ? camatList[0]?.nip : (r.lurah?.nip || '...........................................'));
      const signerTitleText = isKota
        ? 'Mengetahui,<br/>Asisten Pemerintahan dan Kesejahteraan Rakyat'
        : `Mengetahui,<br/>Camat ${namaKecamatan}`;

      const kompilasiHtml = `
        <!DOCTYPE html>
        <html lang="id">
        <head>
          <meta charset="utf-8" />
          <title>${isKota ? 'Buku Kompilasi Monografi Kota Bontang' : `Buku Kompilasi Monografi Kecamatan ${namaKecamatan}`}</title>
          <style>
            @media print {
              @page {
                size: A4 portrait;
                margin: 15mm 15mm 20mm 20mm !important;
              }
              body {
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
                background: #ffffff !important;
                color: #000000 !important;
              }
              .page-break {
                page-break-before: always;
              }
              .page-break-avoid {
                break-inside: avoid !important;
                page-break-inside: avoid !important;
              }
            }
            body {
              font-family: Arial, Helvetica, sans-serif;
              color: #000000;
              background: #ffffff;
              font-size: 10.5pt;
              line-height: 1.4;
              margin: 0;
              padding: 15px;
            }
            .kop-container {
              text-align: center;
              font-weight: bold;
              text-transform: uppercase;
              margin-bottom: 20px;
              border-bottom: 2px solid #000000;
              padding-bottom: 12px;
            }
            .kop-gov {
              font-size: 11pt;
              margin: 0;
            }
            .kop-title {
              font-size: 12pt;
              letter-spacing: 0.5px;
              margin-top: 4px;
              margin-bottom: 4px;
            }
            .kop-meta {
              font-size: 9pt;
              font-weight: normal;
              text-transform: none;
              margin: 4px 0 0 0;
              color: #334155;
            }
            .section-title {
              font-size: 11.5pt;
              font-weight: bold;
              text-decoration: underline;
              text-transform: uppercase;
              margin: 20px 0 8px 0;
            }
            .identitas-grid {
              display: table;
              width: 100%;
              font-size: 9pt;
              margin-bottom: 16px;
              padding-left: 8px;
            }
            .identitas-row {
              display: table-row;
            }
            .identitas-label {
              display: table-cell;
              width: 180px;
              padding: 2px 0;
            }
            .identitas-sep {
              display: table-cell;
              width: 20px;
              padding: 2px 0;
            }
            .identitas-val {
              display: table-cell;
              padding: 2px 0;
            }
            table.kompilasi-table {
              width: 100%;
              border-collapse: collapse;
              border: 1px solid #94a3b8;
              font-size: 9pt;
              margin-bottom: 16px;
            }
            table.kompilasi-table th, table.kompilasi-table td {
              border: 1px solid #94a3b8;
              padding: 4px;
            }
            table.kompilasi-table th {
              background-color: #f1f5f9;
              font-weight: bold;
              text-align: center;
            }
            table.kompilasi-table tr.total-row {
              background-color: #e2e8f0;
              font-weight: bold;
            }
            .text-center { text-align: center; }
            .text-left { text-align: left; }
            .text-right { text-align: right; }
            .font-semibold { font-weight: 600; }
            .sub-heading {
              font-size: 9pt;
              font-weight: 600;
              margin: 8px 0 4px 0;
            }
            .footer-sign {
              margin-top: 32px;
              float: right;
              width: 280px;
              text-align: center;
              page-break-inside: avoid;
              break-inside: avoid;
            }
            .sign-date {
              font-size: 12px;
              font-weight: 400;
              color: #1e293b;
              margin: 0 0 3px 0;
            }
            .sign-phrase {
              font-size: 12px;
              font-weight: 600;
              color: #0f172a;
              margin: 4px 0 0 0;
            }
            .sign-title {
              font-size: 12px;
              font-weight: 700;
              color: #0f172a;
              margin: 0;
            }
            .sign-space {
              height: 64px;
            }
            .sign-name {
              font-size: 12px;
              font-weight: 700;
              text-decoration: underline;
              text-transform: uppercase;
              letter-spacing: 0.025em;
              color: #0f172a;
              margin: 0 0 2px 0;
            }
            .sign-meta {
              font-size: 11px;
              font-weight: 400;
              color: #1e293b;
              margin: 2px 0 0 0;
            }
          </style>
        </head>
        <body>
          <!-- KOP LAPORAN -->
          <div class="kop-container">
            <h2 class="kop-gov">PEMERINTAH KOTA BONTANG</h2>
            <h1 class="kop-title">
              ${isKota ? 'BUKU KOMPILASI MONOGRAFI WILAYAH SE-KOTA BONTANG' : `BUKU KOMPILASI MONOGRAFI WILAYAH KECAMATAN ${namaKecamatan.toUpperCase()}`}
            </h1>
            <p class="kop-meta">
              Semester ${semesterStr} Tahun Anggaran ${selectedYear} | Sumber Data: Konsolidasi Administrasi Pemerintahan
            </p>
          </div>

          <!-- I. IDENTITAS WILAYAH -->
          <div class="section-title">
            ${isKota ? 'I. IDENTITAS KOTA BONTANG' : `I. IDENTITAS KECAMATAN ${namaKecamatan.toUpperCase()}`}
          </div>
          <div class="identitas-grid">
            <div class="identitas-row">
              <span class="identitas-label">Dasar Hukum Pembentukan</span>
              <span class="identitas-sep">:</span>
              <span class="identitas-val">${dasarHukumVal}</span>
            </div>
            <div class="identitas-row">
              <span class="identitas-label">Luas Wilayah Total</span>
              <span class="identitas-sep">:</span>
              <span class="identitas-val">${luasWilayahVal !== '-' ? `${luasWilayahVal} Ha` : '-'}</span>
            </div>
            <div class="identitas-row">
              <span class="identitas-label">Jumlah Kecamatan</span>
              <span class="identitas-sep">:</span>
              <span class="identitas-val">${isKota ? '3 Kecamatan' : '1 Kecamatan'}</span>
            </div>
            <div class="identitas-row">
              <span class="identitas-label">Jumlah Kelurahan</span>
              <span class="identitas-sep">:</span>
              <span class="identitas-val">${filteredKelurahanList.length} Kelurahan</span>
            </div>
          </div>

          <!-- II. DEMOGRAFI, JUMLAH KK & STRUKTUR USIA -->
          <div class="section-title">
            II. DEMOGRAFI PENDUDUK, JUMLAH KK & STRUKTUR USIA PER KELURAHAN
          </div>
          <table class="kompilasi-table">
            <thead>
              <tr>
                <th style="width: 32px;">No</th>
                <th class="text-left">Kelurahan</th>
                <th>Laki-Laki</th>
                <th>Perempuan</th>
                <th>Total Jiwa</th>
                <th>Jumlah KK</th>
                <th>0-15 Thn</th>
                <th>15-65 Thn</th>
                <th>&gt; 65 Thn</th>
              </tr>
            </thead>
            <tbody>
              ${filteredKelurahanList.map((kel, idx) => `
                <tr>
                  <td class="text-center">${idx + 1}</td>
                  <td class="text-left font-semibold">${kel.nama_kelurahan}</td>
                  <td class="text-right">${kel.penduduk_laki.toLocaleString('id-ID')}</td>
                  <td class="text-right">${kel.penduduk_perempuan.toLocaleString('id-ID')}</td>
                  <td class="text-right font-semibold">${kel.total_penduduk.toLocaleString('id-ID')}</td>
                  <td class="text-right">${kel.total_kk.toLocaleString('id-ID')}</td>
                  <td class="text-right">${kel.usia_anak.toLocaleString('id-ID')}</td>
                  <td class="text-right">${kel.usia_produktif.toLocaleString('id-ID')}</td>
                  <td class="text-right">${kel.usia_lansia.toLocaleString('id-ID')}</td>
                </tr>
              `).join('')}
              <tr class="total-row" style="font-size: 9.5pt;">
                <td colspan="2" class="text-center">TOTAL KESELURUHAN</td>
                <td class="text-right">${totalLaki.toLocaleString('id-ID')}</td>
                <td class="text-right">${totalPerempuan.toLocaleString('id-ID')}</td>
                <td class="text-right">${totalPenduduk.toLocaleString('id-ID')}</td>
                <td class="text-right">${totalKK.toLocaleString('id-ID')}</td>
                <td class="text-right">${totalAnak.toLocaleString('id-ID')}</td>
                <td class="text-right">${totalProduktif.toLocaleString('id-ID')}</td>
                <td class="text-right">${totalLansia.toLocaleString('id-ID')}</td>
              </tr>
            </tbody>
          </table>

          <!-- III. DAFTAR PEJABAT WILAYAH -->
          <div class="section-title">
            III. DAFTAR PEJABAT WILAYAH ${isKota ? '(CAMAT & LURAH)' : '(CAMAT & LURAH SETEMPAT)'}
          </div>
          
          <div class="sub-heading">A. Pimpinan Kecamatan (Camat)</div>
          <table class="kompilasi-table">
            <thead>
              <tr>
                <th style="width: 32px;">No</th>
                <th class="text-left">Kecamatan</th>
                <th class="text-left">Nama Camat</th>
                <th>NIP</th>
                <th>Pangkat / Gol</th>
              </tr>
            </thead>
            <tbody>
              ${camatList.map((c, idx) => `
                <tr>
                  <td class="text-center">${idx + 1}</td>
                  <td class="text-left font-semibold">${c.nama_kecamatan}</td>
                  <td class="text-left">${c.nama_camat}</td>
                  <td class="text-center">${c.nip}</td>
                  <td class="text-center">${c.pangkat}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div class="sub-heading">B. Pimpinan Kelurahan (Lurah)</div>
          <table class="kompilasi-table">
            <thead>
              <tr>
                <th style="width: 32px;">No</th>
                <th class="text-left">Kelurahan</th>
                <th class="text-left">Nama Lurah</th>
                <th>NIP</th>
                <th>Pangkat / Gol</th>
              </tr>
            </thead>
            <tbody>
              ${filteredKelurahanList.map((k, idx) => `
                <tr>
                  <td class="text-center">${idx + 1}</td>
                  <td class="text-left font-semibold">${k.nama_kelurahan}</td>
                  <td class="text-left">${k.nama_lurah || '-'}</td>
                  <td class="text-center">${k.nip_lurah || '-'}</td>
                  <td class="text-center">${k.pangkat_lurah || '-'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <!-- IV. AGREGASI KELEMBAGAAN MASYARAKAT (LKK) -->
          <div class="section-title">
            IV. AGREGASI KELEMBAGAAN MASYARAKAT ${isKota ? 'SE-KOTA BONTANG' : `SE-KECAMATAN ${namaKecamatan.toUpperCase()}`}
          </div>
          <table class="kompilasi-table">
            <thead>
              <tr>
                <th style="width: 32px;">No</th>
                <th class="text-left">Kelurahan</th>
                <th>Jumlah RT</th>
                <th>Pengurus LPM</th>
                <th>Kader PKK</th>
                <th>Karang Taruna</th>
                <th>Lembaga Lainnya</th>
              </tr>
            </thead>
            <tbody>
              ${filteredKelurahanList.map((kel, idx) => `
                <tr>
                  <td class="text-center">${idx + 1}</td>
                  <td class="text-left font-semibold">${kel.nama_kelurahan}</td>
                  <td class="text-center">${kel.total_rt}</td>
                  <td class="text-center">${kel.lpm_pengurus} Org</td>
                  <td class="text-center">${kel.pkk_pengurus} Org</td>
                  <td class="text-center">${kel.karang_taruna_anggota} Org</td>
                  <td class="text-center">${kel.lembaga_lainnya_val ?? kel.lkk_lainnya_count ?? 0} Lembaga</td>
                </tr>
              `).join('')}
              <tr class="total-row">
                <td colspan="2" class="text-center">TOTAL</td>
                <td class="text-center">${totalRT}</td>
                <td class="text-center">${totalLPM} Org</td>
                <td class="text-center">${totalPKK} Org</td>
                <td class="text-center">${totalKT} Org</td>
                <td class="text-center">${totalLainnya} Lembaga</td>
              </tr>
            </tbody>
          </table>

          <!-- V. KETENTRAMAN, KETERTIBAN & KEBENCANAAN -->
          <div class="section-title">
            V. KETENTRAMAN, KETERTIBAN & PENANGGULANGAN BENCANA WILAYAH
          </div>
          <table class="kompilasi-table">
            <thead>
              <tr>
                <th style="width: 32px;">No</th>
                <th class="text-left">Kelurahan</th>
                <th>Anggota Linmas</th>
                <th>Pos Kamling</th>
                <th>Kejadian Kriminal</th>
                <th>Kejadian Bencana</th>
                <th>Posko Bencana</th>
              </tr>
            </thead>
            <tbody>
              ${filteredKelurahanList.map((kel, idx) => `
                <tr>
                  <td class="text-center">${idx + 1}</td>
                  <td class="text-left font-semibold">${kel.nama_kelurahan}</td>
                  <td class="text-center">${kel.linmas_anggota} Org</td>
                  <td class="text-center">${kel.pos_kamling} Unit</td>
                  <td class="text-center">${kel.total_kriminalitas} Kasus</td>
                  <td class="text-center">${kel.kejadian_bencana} Kali</td>
                  <td class="text-center">${kel.posko_bencana} Unit</td>
                </tr>
              `).join('')}
              <tr class="total-row">
                <td colspan="2" class="text-center">TOTAL WILAYAH</td>
                <td class="text-center">${totalLinmas} Org</td>
                <td class="text-center">${totalPosKamling} Unit</td>
                <td class="text-center">${totalKriminal} Kasus</td>
                <td class="text-center">${totalBencana} Kali</td>
                <td class="text-center">${totalPosko} Unit</td>
              </tr>
            </tbody>
          </table>

          <!-- TANDA TANGAN PENGESAHAN -->
          ${isKota ? `
          <div class="footer-sign page-break-avoid">
            <p class="sign-date">Bontang, ${r.tanggal_cetak || new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
            <p class="sign-phrase">Mengetahui,</p>
            <p class="sign-title">Walikota Bontang</p>
            <div class="sign-space"></div>
            <p class="sign-name">${r.pejabat_pengesah?.nama || r.wali_kota?.nama || 'dr. Hj. Neni Moerniaeni, Sp.OG'}</p>
            ${(r.pejabat_pengesah?.nip || r.wali_kota?.nip) ? `
              <p class="sign-meta">${r.pejabat_pengesah?.pangkat || r.wali_kota?.pangkat || '-'}</p>
              <p class="sign-meta">NIP. ${r.pejabat_pengesah?.nip || r.wali_kota?.nip}</p>
            ` : ''}
          </div>
          ` : `
          <div class="footer-sign page-break-avoid">
            <p class="sign-date">Bontang, ${r.tanggal_cetak || new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
            <p class="sign-phrase">Mengetahui,</p>
            <p class="sign-title">Camat ${namaKecamatan}</p>
            <div class="sign-space"></div>
            <p class="sign-name">${camatList[0]?.nama_camat !== '-' ? camatList[0]?.nama_camat : (r.lurah?.nama || '...........................................')}</p>
            <p class="sign-meta">${camatList[0]?.pangkat !== '-' ? camatList[0]?.pangkat : (r.lurah?.pangkat || '-')}</p>
            <p class="sign-meta">NIP. ${camatList[0]?.nip !== '-' ? camatList[0]?.nip : (r.lurah?.nip || '...........................................')}</p>
          </div>
          `}

          <script>
            window.onload = function() {
              setTimeout(function() {
                window.print();
              }, 300);
            }
          </script>
        </body>
        </html>
      `;

      printWindow.document.write(kompilasiHtml);
      printWindow.document.close();
      return;
    }

    // Helper Formatter & Parser
    const formatRupiah = (val: number | string | undefined | null) => {
      if (val === undefined || val === null || val === '') return 'Rp 0,-';
      const num = typeof val === 'number' ? val : Number(String(val).replace(/[^0-9.-]+/g, '')) || 0;
      return `Rp ${num.toLocaleString('id-ID')},-`;
    };

    const formatKm = (val: string | number | undefined | null) => {
      if (!val || val === '-' || val === '0') return '0 Km';
      const str = String(val).trim();
      if (/km/i.test(str)) return str;
      return `${str} Km`;
    };

    const extractUrusan = (rawList?: any[]) => {
      const bidangSet = new Set<string>();
      const urusanList: string[] = [];
      if (rawList && Array.isArray(rawList)) {
        rawList.forEach((item) => {
          if (typeof item === 'string') {
            const clean = item.replace(/^Wajib::|^Pilihan::/i, '').trim();
            if (clean) {
              const parts = clean.split(/;:+|;/g);
              parts.forEach((p) => {
                const sub = p.trim();
                if (sub) {
                  const colonIdx = sub.indexOf(':');
                  if (colonIdx > -1) {
                    const b = sub.substring(0, colonIdx).trim();
                    const u = sub.substring(colonIdx + 1).trim();
                    if (b) bidangSet.add(b);
                    if (u) urusanList.push(u);
                    else urusanList.push(sub);
                  } else {
                    urusanList.push(sub);
                  }
                }
              });
            }
          } else if (item && typeof item === 'object') {
            if (item.bidang && item.bidang.trim()) bidangSet.add(item.bidang.trim());
            if (item.urusan && item.urusan.trim()) urusanList.push(item.urusan.trim());
          }
        });
      }
      return {
        bidangList: Array.from(bidangSet),
        urusanList,
      };
    };

    // Kop Dokumen & Title Header
    let kopHeaderHtml = '';
    let signerTitle = '';
    let signerName = r.nama_lurah || r.lurah?.nama || '';
    let signerNip = r.nip_lurah || r.lurah?.nip || '';
    let signerPangkat = r.pangkat_lurah || r.lurah?.pangkat || '';

    if (isCity) {
      kopHeaderHtml = `
        <h2 class="kop-gov">PEMERINTAH KOTA BONTANG</h2>
        <h1 class="kop-title">BUKU MONOGRAFI KOTA BONTANG</h1>
        <p class="kop-meta">Semester ${semesterStr} Tahun Anggaran ${selectedYear} &nbsp;|&nbsp; Kode Wilayah: ${r.kode_wilayah || '-'} &nbsp;|&nbsp; Kode Pos: ${r.kode_pos || '-'}</p>
      `;
      signerTitle = 'Wali Kota Bontang';
    } else if (isKecamatan) {
      kopHeaderHtml = `
        <h2 class="kop-gov">PEMERINTAH KOTA BONTANG</h2>
        <h3 class="kop-sub">KECAMATAN ${cleanKecamatanName ? cleanKecamatanName.toUpperCase() : '-'}</h3>
        <h1 class="kop-title">BUKU MONOGRAFI KECAMATAN ${cleanKecamatanName ? cleanKecamatanName.toUpperCase() : '-'}</h1>
        <p class="kop-meta">Semester ${semesterStr} Tahun Anggaran ${selectedYear} &nbsp;|&nbsp; Kode Wilayah: ${r.kode_wilayah || '-'} &nbsp;|&nbsp; Kode Pos: ${r.kode_pos || '-'}</p>
      `;
      signerTitle = `Camat ${cleanKecamatanName || '-'}`;
    } else {
      kopHeaderHtml = `
        <h2 class="kop-gov">PEMERINTAH KOTA BONTANG</h2>
        <h3 class="kop-sub">KECAMATAN ${cleanKecamatanName ? cleanKecamatanName.toUpperCase() : '-'}</h3>
        <h1 class="kop-title">BUKU MONOGRAFI ${kelurahanName ? `KELURAHAN ${kelurahanName.toUpperCase()}` : 'KELURAHAN -'}</h1>
        <p class="kop-meta">Semester ${semesterStr} Tahun Anggaran ${selectedYear} &nbsp;|&nbsp; Kode Wilayah: ${r.kode_wilayah || '-'} &nbsp;|&nbsp; Kode Pos: ${r.kode_pos || '-'}</p>
      `;
      signerTitle = `Lurah ${kelurahanName || '-'}`;
    }

    // Urusan Lists
    const { bidangList: urusanWajibBidang, urusanList: urusanWajibList } = extractUrusan(r.urusan_wajib_list?.length ? r.urusan_wajib_list : r.urusan_wajib);
    const { bidangList: urusanPilihanBidang, urusanList: urusanPilihanList } = extractUrusan(r.urusan_pilihan_list?.length ? r.urusan_pilihan_list : r.urusan_pilihan);

    // Programs
    const programPusatList = (r.program_pusat || []).filter((p: any) => p && (p.nama || p.nama_program));
    const programProvinsiList = (r.program_provinsi || []).filter((p: any) => p && (p.nama || p.nama_program));
    const programKotaList = (r.program_kota || []).filter((p: any) => p && (p.nama || p.nama_program));

    // Career History
    const lurahCareerList: RiwayatJabatanItem[] = (
      r.riwayat_jabatan_lurah ||
      r.lurah_career_history ||
      r.lurah?.riwayat_jabatan_list ||
      []
    ).filter((i: any) => i && (i.jabatan || i.tahun));

    const seklurCareerList: RiwayatJabatanItem[] = (
      r.riwayat_jabatan_seklur ||
      r.sekretaris_career_history ||
      r.sekretaris_lurah?.riwayat_jabatan_list ||
      []
    ).filter((i: any) => i && (i.jabatan || i.tahun));

    // ASN Breakdown
    const gol1 = r.golongan_1 ?? r.jumlah_pegawai?.gol_1 ?? 0;
    const gol2 = r.golongan_2 ?? r.jumlah_pegawai?.gol_2 ?? 0;
    const gol3 = r.golongan_3 ?? r.jumlah_pegawai?.gol_3 ?? 0;
    const gol4 = r.golongan_4 ?? r.jumlah_pegawai?.gol_4 ?? 0;
    const totalAsn = r.total_asn ?? (gol1 + gol2 + gol3 + gol4);

    // Kamtibmas & Bencana
    const kasusPencurian = r.kasus_pencurian ?? r.kejadian_kriminal?.pencurian ?? 0;
    const kasusAsusila = r.kasus_asusila ?? r.kejadian_kriminal?.pemerkosaan ?? 0;
    const kasusRemaja = r.kasus_remaja ?? r.kejadian_kriminal?.kenakalan_remaja ?? 0;
    const kasusPembunuhan = r.kasus_pembunuhan ?? r.kejadian_kriminal?.pembunuhan ?? 0;
    const kasusPerampokan = r.kasus_perampokan ?? r.kejadian_kriminal?.perampokan ?? 0;
    const kasusPenipuan = r.kasus_penipuan ?? r.kejadian_kriminal?.penipuan ?? 0;
    const totalKriminal = r.total_kriminalitas ?? (kasusPencurian + kasusAsusila + kasusRemaja + kasusPembunuhan + kasusPerampokan + kasusPenipuan);

    const sp = r.sarana || r.sarana_prasarana || {};
    const tipologiCurrent = (r.tipologi || r.tipologi_kelurahan || '').trim();

    // Normalisasi LKK Lainnya / Lembaga Kemasyarakatan Lainnya
    const rawLkkLainnya = 
      r.lkk_lainnya || 
      r.lkk_lainnya_list || 
      r.lembaga_kemasyarakatan_lainnya || 
      r.lembaga_lainnya || 
      r.other_institutions || 
      (Array.isArray(r.details?.lkk_lainnya) ? r.details.lkk_lainnya : []) || 
      (Array.isArray(r.details?.lembaga_lainnya) ? r.details.lembaga_lainnya : []) || 
      [];

    const listLkkLainnya = Array.isArray(rawLkkLainnya)
      ? rawLkkLainnya
          .map((item: any) => {
            if (!item) return null;
            if (typeof item === 'string') {
              return { nama: item, pengurus: '-' };
            }
            return {
              nama: item.nama || item.nama_lembaga || item.label || item.title || item.name || '',
              pengurus: item.pengurus ?? item.jumlah_pengurus ?? item.jumlah ?? item.anggota ?? item.value ?? 0
            };
          })
          .filter((item: any) => item && item.nama && String(item.nama).trim() !== '')
      : [];

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="id">
      <head>
        <meta charset="utf-8" />
        <title> </title>
        <style>
          @page {
            size: A4 portrait;
            margin: 15mm 15mm 20mm 20mm !important;
          }
          body {
            font-family: Arial, Helvetica, sans-serif;
            color: #000000;
            background: #ffffff;
            font-size: 10pt;
            line-height: 1.4;
            margin: 0;
            padding: 0;
          }
          .kop-container {
            text-align: center;
            border-bottom: 2px solid #000000;
            padding-bottom: 8px;
            margin-bottom: 16px;
          }
          .kop-gov {
            font-size: 12pt;
            font-weight: bold;
            letter-spacing: 0.5px;
            margin: 0 0 2px 0;
            text-transform: uppercase;
          }
          .kop-sub {
            font-size: 11pt;
            font-weight: bold;
            letter-spacing: 0.5px;
            margin: 0 0 4px 0;
            text-transform: uppercase;
          }
          .kop-title {
            font-size: 13pt;
            font-weight: 800;
            letter-spacing: 0.8px;
            margin: 4px 0 3px 0;
            text-transform: uppercase;
          }
          .kop-meta {
            font-size: 8.5pt;
            font-weight: normal;
            margin: 0;
            color: #334155;
          }
          .chapter-header {
            font-size: 11pt;
            font-weight: bold;
            text-decoration: underline;
            text-transform: uppercase;
            margin: 16px 0 8px 0;
            color: #000000;
          }
          table.monografi-row-table {
            width: 100%;
            border-collapse: collapse;
            border: none;
            margin-bottom: 4px;
            font-size: 10pt;
          }
          table.monografi-row-table td {
            vertical-align: top;
            padding: 1.5px 0;
            border: none;
          }
          .col-num {
            width: 28px;
            font-weight: normal;
          }
          .col-label {
            width: 230px;
            font-weight: normal;
            padding-right: 6px !important;
          }
          .col-colon {
            width: 18px;
            text-align: center;
            font-weight: bold;
          }
          .col-val {
            font-weight: normal;
          }
          table.data-table-bordered {
            width: 100%;
            border-collapse: collapse;
            border: 1px solid #94a3b8;
            font-size: 9pt;
            margin-top: 4px;
            margin-bottom: 8px;
          }
          table.data-table-bordered th, table.data-table-bordered td {
            border: 1px solid #94a3b8;
            padding: 4px 6px;
          }
          table.data-table-bordered th {
            background-color: #f1f5f9;
            font-weight: bold;
          }
          .footer-sign {
            margin-top: 32px;
            float: right;
            width: 280px;
            text-align: center;
            page-break-inside: avoid;
            break-inside: avoid;
          }
          .sign-date {
            font-size: 12px;
            font-weight: 400;
            color: #1e293b;
            margin: 0 0 3px 0;
          }
          .sign-phrase {
            font-size: 12px;
            font-weight: 600;
            color: #0f172a;
            margin: 4px 0 0 0;
          }
          .sign-title {
            font-size: 12px;
            font-weight: 700;
            color: #0f172a;
            margin: 0;
          }
          .sign-space {
            height: 64px;
          }
          .sign-name {
            font-size: 12px;
            font-weight: 700;
            text-decoration: underline;
            text-transform: uppercase;
            letter-spacing: 0.025em;
            color: #0f172a;
            margin: 0 0 2px 0;
          }
          .sign-meta {
            font-size: 11px;
            font-weight: 400;
            color: #1e293b;
            margin: 2px 0 0 0;
          }
          .no-break {
            page-break-inside: avoid;
          }
          @media print {
            body {
              background: #ffffff !important;
              color: #000000 !important;
              print-color-adjust: exact !important;
              -webkit-print-color-adjust: exact !important;
            }
            .no-print {
              display: none !important;
            }
            .no-break {
              page-break-inside: avoid;
            }
          }
        </style>
      </head>
      <body>
        <!-- KOP / JUDUL UTAMA -->
        <div class="kop-container">
          ${kopHeaderHtml}
        </div>

        <!-- ==================== I. DATA UMUM ==================== -->
        <div class="chapter-header">I. DATA UMUM</div>
        
        <table class="monografi-row-table">
          <tr>
            <td class="col-num">A.</td>
            <td class="col-label">Tipologi Kelurahan</td>
            <td class="col-colon">:</td>
            <td class="col-val">${tipologiCurrent || '-'}</td>
          </tr>
          <tr>
            <td class="col-num">B.</td>
            <td class="col-label">Luas Wilayah</td>
            <td class="col-colon">:</td>
            <td class="col-val">${luasWilayah ? `${luasWilayah} Ha` : '-'}</td>
          </tr>
          <tr>
            <td class="col-num">C.</td>
            <td class="col-label">Batas Wilayah</td>
            <td class="col-colon">:</td>
            <td class="col-val">
              <div>1. Sebelah Utara (${r.batas_utara || r.batas_wilayah?.utara || '-'})</div>
              <div>2. Sebelah Selatan (${r.batas_selatan || r.batas_wilayah?.selatan || '-'})</div>
              <div>3. Sebelah Timur (${r.batas_timur || r.batas_wilayah?.timur || '-'})</div>
              <div>4. Sebelah Barat (${r.batas_barat || r.batas_wilayah?.barat || '-'})</div>
            </td>
          </tr>
          <tr>
            <td class="col-num">D.</td>
            <td class="col-label">Orbitrasi (Jarak Tempuh)</td>
            <td class="col-colon">:</td>
            <td class="col-val">
              <div>1. Jarak ke Ibu Kota Kecamatan (${formatKm(r.jarak_kecamatan ?? r.orbitrasi?.jarak_ke_kecamatan)})</div>
              <div>2. Jarak ke Pusat Pemerintahan Kota Bontang (${formatKm(r.jarak_kota ?? r.orbitrasi?.jarak_ke_kota)})</div>
              <div>3. Jarak ke Ibu Kota Provinsi (Kaltim) (${formatKm(r.jarak_provinsi ?? r.orbitrasi?.jarak_ke_provinsi)})</div>
              <div>4. Jarak ke Kabupaten / Kota Terdekat (${formatKm(r.jarak_kab ?? r.orbitrasi?.jarak_ke_kabupaten)})</div>
            </td>
          </tr>
          <tr>
            <td class="col-num">E.</td>
            <td class="col-label">Tahun Pembentukan</td>
            <td class="col-colon">:</td>
            <td class="col-val">${r.tahun_pembentukan || '-'}</td>
          </tr>
          <tr>
            <td class="col-num">F.</td>
            <td class="col-label">Dasar Hukum Pembentukan</td>
            <td class="col-colon">:</td>
            <td class="col-val">${r.dasar_hukum || '-'}</td>
          </tr>
        </table>

        <!-- ==================== II. DEMOGRAFI PENDUDUK ==================== -->
        <div class="chapter-header">II. DEMOGRAFI PENDUDUK</div>

        <table class="monografi-row-table">
          <tr>
            <td class="col-num">A.</td>
            <td class="col-label">Jumlah Penduduk Total</td>
            <td class="col-colon">:</td>
            <td class="col-val">${totalPenduduk.toLocaleString('id-ID')} Jiwa</td>
          </tr>
          <tr>
            <td class="col-num"></td>
            <td class="col-label" style="padding-left: 16px;">1. Laki-laki</td>
            <td class="col-colon">:</td>
            <td class="col-val">${totalLaki.toLocaleString('id-ID')} Jiwa</td>
          </tr>
          <tr>
            <td class="col-num"></td>
            <td class="col-label" style="padding-left: 16px;">2. Perempuan</td>
            <td class="col-colon">:</td>
            <td class="col-val">${totalPerempuan.toLocaleString('id-ID')} Jiwa</td>
          </tr>
          <tr>
            <td class="col-num">B.</td>
            <td class="col-label">Jumlah Kepala Keluarga (KK)</td>
            <td class="col-colon">:</td>
            <td class="col-val">${totalKK.toLocaleString('id-ID')} KK</td>
          </tr>
          <tr>
            <td class="col-num">C.</td>
            <td class="col-label">Kepadatan Penduduk</td>
            <td class="col-colon">:</td>
            <td class="col-val">${kepadatan} Jiwa/Ha</td>
          </tr>
          <tr>
            <td class="col-num">D.</td>
            <td class="col-label">Komposisi Kelompok Usia</td>
            <td class="col-colon">:</td>
            <td class="col-val">
              <div>1. Usia 0–15 Tahun (Anak-anak) (${(r.usia_anak ?? r.jumlah_penduduk?.usia_0_15 ?? 0).toLocaleString('id-ID')} Jiwa)</div>
              <div>2. Usia 15–65 Tahun (Usia Produktif) (${(r.usia_produktif ?? r.jumlah_penduduk?.usia_15_65 ?? 0).toLocaleString('id-ID')} Jiwa)</div>
              <div>3. Usia > 65 Tahun (Lansia) (${(r.usia_lansia ?? r.jumlah_penduduk?.usia_diatas_66 ?? 0).toLocaleString('id-ID')} Jiwa)</div>
            </td>
          </tr>
          <tr>
            <td class="col-num">E.</td>
            <td class="col-label">Mata Pencaharian Pokok</td>
            <td class="col-colon">:</td>
            <td class="col-val">
              <div>1. PNS/ASN: ${(r.mata_pencaharian?.pns ?? r.pekerjaan?.pns ?? 0).toLocaleString('id-ID')} Orang</div>
              <div>2. TNI/POLRI: ${(r.mata_pencaharian?.tni_polri ?? r.pekerjaan?.tni_polri ?? 0).toLocaleString('id-ID')} Orang</div>
              <div>3. Pegawai Swasta/BUMN: ${(r.mata_pencaharian?.swasta ?? r.pekerjaan?.swasta ?? 0).toLocaleString('id-ID')} Orang</div>
              <div>4. Wiraswasta/Pedagang: ${(r.mata_pencaharian?.pedagang ?? r.pekerjaan?.wiraswasta ?? 0).toLocaleString('id-ID')} Orang</div>
              <div>5. Petani/Pekebun: ${(r.mata_pencaharian?.petani ?? r.pekerjaan?.tani ?? 0).toLocaleString('id-ID')} Orang</div>
              <div>6. Nelayan: ${(r.mata_pencaharian?.nelayan ?? r.pekerjaan?.nelayan ?? 0).toLocaleString('id-ID')} Orang</div>
              <div>7. Pertukangan: ${(r.mata_pencaharian?.tukang ?? r.pekerjaan?.pertukangan ?? 0).toLocaleString('id-ID')} Orang</div>
              <div>8. Buruh Harian Lepas: ${(r.mata_pencaharian?.buruh ?? r.pekerjaan?.buruh_tani ?? 0).toLocaleString('id-ID')} Orang</div>
              <div>9. Pensiunan: ${(r.mata_pencaharian?.pensiun ?? r.pekerjaan?.pensiunan ?? 0).toLocaleString('id-ID')} Orang</div>
              <div>10. Sektor Jasa/Lainnya: ${(r.mata_pencaharian?.jasa ?? r.pekerjaan?.jasa ?? 0).toLocaleString('id-ID')} Orang</div>
            </td>
          </tr>
          <tr>
            <td class="col-num">F.</td>
            <td class="col-label">Tingkat Pendidikan Masyarakat</td>
            <td class="col-colon">:</td>
            <td class="col-val">
              <div style="font-weight: bold; font-size: 9pt; text-decoration: underline; margin-bottom: 2px;">Pendidikan Formal:</div>
              <div style="padding-left: 8px;">
                <div>- TK: ${(r.pendidikan?.tk ?? r.tingkat_pendidikan?.umum?.tk ?? 0).toLocaleString('id-ID')} Orang</div>
                <div>- SD/MI: ${(r.pendidikan?.sd ?? r.tingkat_pendidikan?.umum?.sd ?? 0).toLocaleString('id-ID')} Orang</div>
                <div>- SMP/MTs: ${(r.pendidikan?.smp ?? r.tingkat_pendidikan?.umum?.smp ?? 0).toLocaleString('id-ID')} Orang</div>
                <div>- SMA/SMK: ${(r.pendidikan?.sma ?? r.tingkat_pendidikan?.umum?.sma ?? 0).toLocaleString('id-ID')} Orang</div>
                <div>- Diploma (D1-D3): ${(r.pendidikan?.diploma ?? r.tingkat_pendidikan?.umum?.d1_d3 ?? 0).toLocaleString('id-ID')} Orang</div>
                <div>- Sarjana (S1): ${(r.pendidikan?.s1 ?? r.tingkat_pendidikan?.umum?.sarjana ?? 0).toLocaleString('id-ID')} Orang</div>
                <div>- Pascasarjana (S2/S3): ${(r.pendidikan?.s2 ?? r.tingkat_pendidikan?.umum?.pascasarjana ?? 0).toLocaleString('id-ID')} Orang</div>
              </div>
              <div style="font-weight: bold; font-size: 9pt; text-decoration: underline; margin: 4px 0 2px 0;">Pendidikan Non-Formal:</div>
              <div style="padding-left: 8px;">
                <div>- Pondok Pesantren: ${(r.pendidikan?.pesantren ?? r.tingkat_pendidikan?.khusus?.pesantren ?? 0).toLocaleString('id-ID')} Orang</div>
                <div>- Keagamaan: ${(r.pendidikan?.keagamaan ?? r.tingkat_pendidikan?.khusus?.keagamaan ?? 0).toLocaleString('id-ID')} Orang</div>
                <div>- SLB: ${(r.pendidikan?.slb ?? r.tingkat_pendidikan?.khusus?.slb ?? 0).toLocaleString('id-ID')} Orang</div>
                <div>- Kursus Vokasi: ${(r.pendidikan?.kursus ?? r.tingkat_pendidikan?.khusus?.kursus_keterampilan ?? 0).toLocaleString('id-ID')} Orang</div>
              </div>
            </td>
          </tr>
          <tr>
            <td class="col-num">G.</td>
            <td class="col-label">Penduduk Pra-Sejahtera / Miskin</td>
            <td class="col-colon">:</td>
            <td class="col-val">${(r.penduduk_miskin ?? r.jumlah_penduduk_miskin ?? 0).toLocaleString('id-ID')} Jiwa</td>
          </tr>
          <tr>
            <td class="col-num">H.</td>
            <td class="col-label">Upah Minimum Kota (UMK Bontang)</td>
            <td class="col-colon">:</td>
            <td class="col-val">${r.umk || (r.umr_kota ? formatRupiah(r.umr_kota) : '-')}</td>
          </tr>
        </table>

        <!-- ==================== III. SARANA DAN PRASARANA ==================== -->
        <div class="chapter-header">III. SARANA DAN PRASARANA</div>

        <table class="monografi-row-table">
          <tr>
            <td class="col-num">A.</td>
            <td class="col-label">Sarana Pelayanan & Kesehatan</td>
            <td class="col-colon">:</td>
            <td class="col-val">
              <div>1. Gedung Kantor Kelurahan (${sp.kantor || sp.kesehatan_pemerintahan?.kantor_kelurahan || '-'})</div>
              <div>2. Puskesmas / Pustu (${sp.puskesmas ?? sp.kesehatan_pemerintahan?.puskesmas ?? 0} Unit)</div>
              <div>3. Posyandu (${sp.posyandu ?? sp.kesehatan_pemerintahan?.posyandu ?? 0} Unit)</div>
              <div>4. Poliklinik / Balai Pengobatan (${sp.poliklinik ?? sp.kesehatan_pemerintahan?.poliklinik ?? 0} Unit)</div>
            </td>
          </tr>
          <tr>
            <td class="col-num">B.</td>
            <td class="col-label">Gedung & Sarana Pendidikan</td>
            <td class="col-colon">:</td>
            <td class="col-val">
              <div>1. PAUD / Playgroup (${sp.paud ?? sp.gedung_sekolah?.paud ?? 0} Unit)</div>
              <div>2. TK (${sp.tk ?? sp.gedung_sekolah?.tk ?? 0} Unit)</div>
              <div>3. SD / MI (${sp.sd ?? sp.gedung_sekolah?.sd ?? 0} Unit)</div>
              <div>4. SMP / MTs (${sp.smp ?? sp.gedung_sekolah?.smp ?? 0} Unit)</div>
              <div>5. SMA / SMK / MA (${sp.sma ?? sp.gedung_sekolah?.sma ?? 0} Unit)</div>
              <div>6. Perguruan Tinggi / Akademi (${sp.pt ?? sp.gedung_sekolah?.perguruan_tinggi ?? 0} Unit)</div>
            </td>
          </tr>
          <tr>
            <td class="col-num">C.</td>
            <td class="col-label">Sarana Peribadatan</td>
            <td class="col-colon">:</td>
            <td class="col-val">
              <div>1. Masjid (${sp.masjid ?? (sp.sarana_ibadah?.masjid ?? r.sarana_ibadah?.masjid) ?? 0} Unit)</div>
              <div>2. Mushola / Langgar (${sp.mushola ?? (sp.sarana_ibadah?.mushola ?? r.sarana_ibadah?.mushola) ?? 0} Unit)</div>
              <div>3. Gereja Kristen/Katolik (${sp.gereja ?? (sp.sarana_ibadah?.gereja ?? r.sarana_ibadah?.gereja) ?? 0} Unit)</div>
              <div>4. Pura (${sp.pura ?? (sp.sarana_ibadah?.pura ?? r.sarana_ibadah?.pura) ?? 0} Unit)</div>
              <div>5. Vihara (${sp.vihara ?? (sp.sarana_ibadah?.vihara ?? r.sarana_ibadah?.vihara) ?? 0} Unit)</div>
              <div>6. Klenteng (${sp.klenteng ?? (sp.sarana_ibadah?.klenteng ?? r.sarana_ibadah?.klenteng) ?? 0} Unit)</div>
            </td>
          </tr>
          <tr>
            <td class="col-num">D.</td>
            <td class="col-label">Prasarana Olahraga & Fasilitas Umum</td>
            <td class="col-colon">:</td>
            <td class="col-val">
              <div>1. Fasilitas Olahraga (${sp.olahraga ?? (sp.prasarana_umum?.olahraga ?? r.prasarana_umum?.olahraga) ?? 0} Unit)</div>
              <div>2. Sanggar Seni & Budaya (${sp.seni ?? (sp.prasarana_umum?.kesenian_budaya ?? r.prasarana_umum?.kesenian_budaya) ?? 0} Unit)</div>
              <div>3. Balai Pertemuan / Gedung Serbaguna (${sp.gedung ?? (sp.prasarana_umum?.balai_pertemuan ?? r.prasarana_umum?.balai_pertemuan) ?? 0} Unit)</div>
            </td>
          </tr>
        </table>

        <!-- ==================== IV. DATA PERSONIL / APARATUR PEMERINTAHAN KELURAHAN ==================== -->
        <div class="chapter-header">IV. DATA PERSONIL / APARATUR PEMERINTAHAN KELURAHAN</div>

        <div style="margin-top: 8px;">
          <!-- A. Lurah -->
          <div style="margin-bottom: 12px;">
            <p style="font-weight: bold; margin: 0 0 2px 0;">A. Lurah</p>
            <div style="font-weight: bold; font-size: 11pt;">${r.nama_lurah || r.lurah?.nama || '-'}</div>
            <div style="font-size: 8.5pt; color: #334155; margin-top: 2px;">
              NIP: ${r.nip_lurah || r.lurah?.nip || '-'} &nbsp;|&nbsp; Pangkat/Gol: ${r.pangkat_lurah || r.lurah?.pangkat || '-'} &nbsp;|&nbsp; Pendidikan: ${r.pendidikan_lurah || r.lurah?.pendidikan || '-'} &nbsp;|&nbsp; TMT Jabatan: ${r.tmt_lurah || r.lurah_tmt || r.lurah?.tmt || '-'}
            </div>
            
            <p style="font-weight: bold; font-size: 9pt; margin: 6px 0 2px 0;">Riwayat Jabatan:</p>
            <table class="data-table-bordered">
              <thead>
                <tr>
                  <th style="width: 40px; text-align: center;">No</th>
                  <th style="text-align: left;">Jabatan</th>
                  <th style="width: 140px; text-align: center;">Tahun</th>
                </tr>
              </thead>
              <tbody>
                ${lurahCareerList.length > 0
                  ? lurahCareerList.map((item, idx) => `
                      <tr>
                        <td style="text-align: center;">${idx + 1}</td>
                        <td>${item.jabatan}</td>
                        <td style="text-align: center;">${item.tahun}</td>
                      </tr>
                    `).join('')
                  : `
                      <tr>
                        <td colspan="3" style="text-align: center; color: #64748b; font-style: italic;">
                          Belum ada riwayat tercatat
                        </td>
                      </tr>
                    `}
              </tbody>
            </table>
          </div>

          <!-- B. Seklur -->
          <div style="margin-bottom: 12px;">
            <p style="font-weight: bold; margin: 0 0 2px 0;">B. Sekretaris Kelurahan</p>
            <div style="font-weight: bold; font-size: 11pt;">${r.nama_seklur || r.sekretaris_lurah?.nama || '-'}</div>
            <div style="font-size: 8.5pt; color: #334155; margin-top: 2px;">
              NIP: ${r.nip_seklur || r.sekretaris_lurah?.nip || '-'} &nbsp;|&nbsp; Pangkat/Gol: ${r.pangkat_seklur || r.sekretaris_lurah?.pangkat || '-'} &nbsp;|&nbsp; Pendidikan: ${r.pendidikan_seklur || r.sekretaris_lurah?.pendidikan || '-'} &nbsp;|&nbsp; TMT Jabatan: ${r.tmt_seklur || r.seklur_tmt || r.sekretaris_lurah?.tmt || '-'}
            </div>
            
            <p style="font-weight: bold; font-size: 9pt; margin: 6px 0 2px 0;">Riwayat Jabatan:</p>
            <table class="data-table-bordered">
              <thead>
                <tr>
                  <th style="width: 40px; text-align: center;">No</th>
                  <th style="text-align: left;">Jabatan</th>
                  <th style="width: 140px; text-align: center;">Tahun</th>
                </tr>
              </thead>
              <tbody>
                ${seklurCareerList.length > 0
                  ? seklurCareerList.map((item, idx) => `
                      <tr>
                        <td style="text-align: center;">${idx + 1}</td>
                        <td>${item.jabatan}</td>
                        <td style="text-align: center;">${item.tahun}</td>
                      </tr>
                    `).join('')
                  : `
                      <tr>
                        <td colspan="3" style="text-align: center; color: #64748b; font-style: italic;">
                          Belum ada riwayat tercatat
                        </td>
                      </tr>
                    `}
              </tbody>
            </table>
          </div>

          <!-- C. Komposisi ASN -->
          <div>
            <p style="font-weight: bold; margin: 0 0 2px 0;">C. Komposisi Pegawai ASN / PNS</p>
            <table class="data-table-bordered">
              <thead>
                <tr style="text-align: center;">
                  <th>Golongan I</th>
                  <th>Golongan II</th>
                  <th>Golongan III</th>
                  <th>Golongan IV</th>
                  <th style="background-color: #e2e8f0;">Total Keseluruhan ASN</th>
                </tr>
              </thead>
              <tbody>
                <tr style="text-align: center; font-weight: 500;">
                  <td>${gol1} Orang</td>
                  <td>${gol2} Orang</td>
                  <td>${gol3} Orang</td>
                  <td>${gol4} Orang</td>
                  <td style="font-weight: bold; background-color: #f1f5f9;">${totalAsn} Orang</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- ==================== V. DATA KEWENANGAN DAN PROGRAM ==================== -->
        <div class="chapter-header">V. DATA KEWENANGAN DAN PROGRAM</div>
        
        <p style="font-weight: bold; margin: 6px 0 2px 0;">A. Urusan yang Dilimpahkan oleh Kabupaten/Kota</p>
        
        <div style="padding-left: 16px;">
          <p style="font-weight: bold; margin: 4px 0 2px 0;">1. Urusan Wajib</p>
          <div style="display: grid; grid-template-columns: 120px 20px 1fr; padding-left: 8px; margin-bottom: 4px;">
            <div>- Bidang</div>
            <div style="text-align: center; font-weight: bold;">:</div>
            <div>${urusanWajibBidang.length > 0 ? urusanWajibBidang.join(', ') : '- (Nihil)'}</div>
          </div>
          <div style="display: grid; grid-template-columns: 120px 20px 1fr; padding-left: 8px; margin-bottom: 4px;">
            <div>- Urusan</div>
            <div style="text-align: center; font-weight: bold;">:</div>
            <div>
              ${urusanWajibList.length > 0
                ? urusanWajibList.map((u, idx) => `<div style="display: flex; gap: 6px;"><span style="width: 18px;">${idx + 1}.</span><span>${u}</span></div>`).join('')
                : '<div style="color: #64748b; font-style: italic;">- (Nihil)</div>'}
            </div>
          </div>
          <div style="display: grid; grid-template-columns: 120px 20px 1fr; padding-left: 8px; margin-bottom: 6px; font-weight: 500;">
            <div>- Jumlah</div>
            <div style="text-align: center; font-weight: bold;">:</div>
            <div>${urusanWajibList.length} Urusan</div>
          </div>

          <p style="font-weight: bold; margin: 8px 0 2px 0;">2. Urusan Pilihan</p>
          <div style="display: grid; grid-template-columns: 120px 20px 1fr; padding-left: 8px; margin-bottom: 4px;">
            <div>- Bidang</div>
            <div style="text-align: center; font-weight: bold;">:</div>
            <div>
              ${urusanPilihanBidang.length > 0
                ? urusanPilihanBidang.map((b, idx) => `<div style="display: flex; gap: 6px;"><span style="width: 18px;">${idx + 1}.</span><span>${b}</span></div>`).join('')
                : '<div style="color: #64748b; font-style: italic;">- (Nihil)</div>'}
            </div>
          </div>
          <div style="display: grid; grid-template-columns: 120px 20px 1fr; padding-left: 8px; margin-bottom: 4px;">
            <div>- Urusan</div>
            <div style="text-align: center; font-weight: bold;">:</div>
            <div>
              ${urusanPilihanList.length > 0
                ? urusanPilihanList.map((u, idx) => `<div style="display: flex; gap: 6px;"><span style="width: 18px;">${idx + 1}.</span><span>${u}</span></div>`).join('')
                : '<div style="color: #64748b; font-style: italic;">- (Nihil)</div>'}
            </div>
          </div>
          <div style="display: grid; grid-template-columns: 120px 20px 1fr; padding-left: 8px; margin-bottom: 6px; font-weight: 500;">
            <div>- Jumlah</div>
            <div style="text-align: center; font-weight: bold;">:</div>
            <div>${urusanPilihanList.length} Urusan</div>
          </div>
        </div>

        <p style="font-weight: bold; margin: 12px 0 4px 0;">B. Jumlah Program yang Diterima Kelurahan</p>
        
        <p style="font-weight: 600; font-size: 8.5pt; margin: 4px 0 2px 8px;">1. Pemerintah Pusat</p>
        <table class="data-table-bordered">
          <thead>
            <tr>
              <th style="width: 35px; text-align: center;">No</th>
              <th style="text-align: left;">Nama Program</th>
              <th style="width: 160px; text-align: right;">Besaran Anggaran (Rp)</th>
            </tr>
          </thead>
          <tbody>
            ${programPusatList.length > 0
              ? programPusatList.map((p: any, idx: number) => `
                  <tr>
                    <td style="text-align: center;">${idx + 1}</td>
                    <td>${p.nama || p.nama_program}</td>
                    <td style="text-align: right;">${formatRupiah(p.anggaran ?? p.besar_anggaran)}</td>
                  </tr>
                `).join('')
              : `
                  <tr><td colspan="3" style="text-align: center; color: #64748b; font-style: italic;">Nihil</td></tr>
                `}
          </tbody>
        </table>

        <p style="font-weight: 600; font-size: 8.5pt; margin: 4px 0 2px 8px;">2. Pemerintah Provinsi (Bantuan Keuangan / Hibah)</p>
        <table class="data-table-bordered">
          <thead>
            <tr>
              <th style="width: 35px; text-align: center;">No</th>
              <th style="text-align: left;">Nama Program / Kegiatan</th>
              <th style="width: 160px; text-align: right;">Besaran Anggaran (Rp)</th>
            </tr>
          </thead>
          <tbody>
            ${programProvinsiList.length > 0
              ? programProvinsiList.map((p: any, idx: number) => `
                  <tr>
                    <td style="text-align: center;">${idx + 1}</td>
                    <td>${p.nama || p.nama_program}</td>
                    <td style="text-align: right;">${formatRupiah(p.anggaran ?? p.besar_anggaran)}</td>
                  </tr>
                `).join('')
              : `
                  <tr><td colspan="3" style="text-align: center; color: #64748b; font-style: italic;">Nihil</td></tr>
                `}
          </tbody>
        </table>

        <p style="font-weight: 600; font-size: 8.5pt; margin: 4px 0 2px 8px;">3. Pemerintah Kota Bontang</p>
        <table class="data-table-bordered">
          <thead>
            <tr>
              <th style="width: 35px; text-align: center;">No</th>
              <th style="text-align: left;">Nama Program / Kegiatan</th>
              <th style="width: 160px; text-align: right;">Besaran Anggaran (Rp)</th>
            </tr>
          </thead>
          <tbody>
            ${programKotaList.length > 0
              ? programKotaList.map((p: any, idx: number) => `
                  <tr>
                    <td style="text-align: center;">${idx + 1}</td>
                    <td>${p.nama || p.nama_program}</td>
                    <td style="text-align: right;">${formatRupiah(p.anggaran ?? p.besar_anggaran)}</td>
                  </tr>
                `).join('')
              : `
                  <tr><td colspan="3" style="text-align: center; color: #64748b; font-style: italic;">Nihil</td></tr>
                `}
          </tbody>
        </table>

        <p style="font-weight: bold; margin: 12px 0 4px 0;">C. Alokasi Keuangan &amp; Anggaran Kelurahan</p>
        <table class="data-table-bordered">
          <thead>
            <tr>
              <th style="width: 35px; text-align: center;">No</th>
              <th style="text-align: left;">Sumber Pendanaan / Anggaran</th>
              <th style="width: 160px; text-align: right;">Jumlah Nominal (Rp)</th>
              <th style="text-align: left;">Keterangan / SKPD Pengampu</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="text-align: center;">1</td>
              <td style="font-weight: 500;">Alokasi APBD Kota Bontang</td>
              <td style="text-align: right;">${r.alokasi_apbd || formatRupiah(r.anggaran_apbd_kota || 0)}</td>
              <td>${r.skpd_pengampu || r.skpd || '-'}</td>
            </tr>
            <tr>
              <td style="text-align: center;">2</td>
              <td style="font-weight: 500;">Bantuan Keuangan Pemerintah Pusat</td>
              <td style="text-align: right;">${r.bankeu_pusat || formatRupiah(r.bantuan_keuangan?.pusat || 0)}</td>
              <td>APBN</td>
            </tr>
            <tr>
              <td style="text-align: center;">3</td>
              <td style="font-weight: 500;">Bantuan Keuangan Pemerintah Provinsi</td>
              <td style="text-align: right;">${r.bankeu_provinsi || formatRupiah(r.bantuan_keuangan?.provinsi || 0)}</td>
              <td>Bankeu Pemprov Kaltim</td>
            </tr>
            <tr>
              <td style="text-align: center;">4</td>
              <td style="font-weight: 500;">Bantuan Hibah / Swadaya Masyarakat</td>
              <td style="text-align: right;">${r.hibah_swadaya || formatRupiah((r.bantuan_keuangan?.hibah || 0) + (r.bantuan_keuangan?.swadaya || 0))}</td>
              <td>Partisipasi Swadaya</td>
            </tr>
          </tbody>
        </table>

        <!-- ==================== VI. KELEMBAGAAN MASYARAKAT KELURAHAN (LKK) ==================== -->
        <div class="chapter-header">VI. KELEMBAGAAN MASYARAKAT KELURAHAN (LKK)</div>
        <div style="margin-left: 8px; font-size: 9.5pt;">
          <div style="margin-bottom: 8px;">
            <p style="font-weight: bold; margin: 0 0 2px 0;">1. Lembaga Pemberdayaan Masyarakat (LPM) atau sebutan lain :</p>
            <div style="display: grid; grid-template-columns: 240px 20px 1fr; padding-left: 16px;">
              <div>- Jumlah Pengurus</div><div style="text-align: center; font-weight: bold;">:</div><div>${r.lpm_pengurus ?? r.lpm?.jumlah_pengurus ?? 0} Orang</div>
              <div>- Jumlah Anggota</div><div style="text-align: center; font-weight: bold;">:</div><div>${r.lpm_anggota ?? r.lpm?.jumlah_anggota ?? 0} Orang</div>
              <div>- Jumlah Kegiatan per bulan</div><div style="text-align: center; font-weight: bold;">:</div><div>${r.lpm_kegiatan ?? r.lpm?.jumlah_kegiatan_per_bulan ?? 0} Kegiatan</div>
              <div>- Jumlah dana yang dikelola</div><div style="text-align: center; font-weight: bold;">:</div><div>${r.lpm_dana || (r.lpm?.dana_dikelola ? formatRupiah(r.lpm.dana_dikelola) : 'Rp 0,-')}</div>
            </div>
          </div>

          <div style="margin-bottom: 8px;">
            <p style="font-weight: bold; margin: 0 0 2px 0;">2. Tim Penggerak PKK Kelurahan :</p>
            <div style="display: grid; grid-template-columns: 240px 20px 1fr; padding-left: 16px;">
              <div>- Jumlah Pengurus</div><div style="text-align: center; font-weight: bold;">:</div><div>${r.pkk_pengurus ?? r.pkk?.jumlah_pengurus ?? 0} Orang</div>
              <div>- Jumlah Anggota</div><div style="text-align: center; font-weight: bold;">:</div><div>${r.pkk_anggota ?? r.pkk?.jumlah_anggota ?? 0} Orang</div>
              <div>- Jumlah Kegiatan per bulan</div><div style="text-align: center; font-weight: bold;">:</div><div>${r.pkk_kegiatan ?? 0} Kegiatan</div>
              <div>- Jumlah buku administrasi yang dikelola</div><div style="text-align: center; font-weight: bold;">:</div><div>${r.pkk_buku ?? r.pkk?.jumlah_buku_administrasi ?? 0} Buku</div>
              <div>- Jumlah dana yang dikelola</div><div style="text-align: center; font-weight: bold;">:</div><div>${r.pkk_dana || (r.pkk?.dana_dikelola ? formatRupiah(r.pkk.dana_dikelola) : 'Rp 0,-')}</div>
            </div>
          </div>

          <div style="margin-bottom: 8px;">
            <p style="font-weight: bold; margin: 0 0 2px 0;">3. Rukun Tetangga (RT) &amp; Rukun Warga (RW) :</p>
            <div style="display: grid; grid-template-columns: 240px 20px 1fr; padding-left: 16px;">
              <div>- Jumlah RW</div><div style="text-align: center; font-weight: bold;">:</div><div>${r.total_rw ?? r.rt_rw?.jumlah_rw ?? 0} Buah</div>
              <div>- Jumlah RT</div><div style="text-align: center; font-weight: bold;">:</div><div>${r.total_rt ?? r.rt_rw?.jumlah_rt ?? 0} Buah</div>
              <div>- Rata-rata insentif Ketua RW / bulan</div><div style="text-align: center; font-weight: bold;">:</div><div>${r.insentif_rw || (r.rt_rw?.penghasilan_ketua_rw_bulan ? formatRupiah(r.rt_rw.penghasilan_ketua_rw_bulan) : 'Rp 0,-')}</div>
              <div>- Rata-rata insentif Ketua RT / bulan</div><div style="text-align: center; font-weight: bold;">:</div><div>${r.insentif_rt || (r.rt_rw?.penghasilan_ketua_rt_bulan ? formatRupiah(r.rt_rw.penghasilan_ketua_rt_bulan) : 'Rp 0,-')}</div>
            </div>
          </div>

          <div style="margin-bottom: 8px;">
            <p style="font-weight: bold; margin: 0 0 2px 0;">4. Karang Taruna :</p>
            <div style="display: grid; grid-template-columns: 240px 20px 1fr; padding-left: 16px;">
              <div>- Jenis Karang Taruna</div><div style="text-align: center; font-weight: bold;">:</div><div>Kepemudaan (Jumlah Pengurus/Anggota: ${r.karang_taruna_anggota ?? r.karang_taruna?.jumlah_anggota ?? 0} Orang)</div>
              <div>- Jumlah Karang Taruna</div><div style="text-align: center; font-weight: bold;">:</div><div>${r.total_karang_taruna ?? r.karang_taruna?.jumlah_karang_taruna ?? 1} Buah</div>
            </div>
          </div>

          <div style="margin-bottom: 8px;">
            <p style="font-weight: bold; margin: 0 0 2px 0;">5. Lembaga Kemasyarakatan Lainnya :</p>
            <div style="padding-left: 16px;">
              ${listLkkLainnya.length > 0
                ? listLkkLainnya.map((l: any, idx: number) => `<div>${idx + 1}. ${l.nama} (Jumlah Pengurus: ${l.pengurus} Orang)</div>`).join('')
                : '<div style="color: #64748b; font-style: italic;">- (Nihil / Belum Ada Data)</div>'}
            </div>
          </div>
        </div>

        <!-- ==================== VII. KETENTRAMAN, KETERTIBAN & PENANGGULANGAN BENCANA ==================== -->
        <div class="chapter-header">VII. KETENTRAMAN, KETERTIBAN &amp; PENANGGULANGAN BENCANA</div>
        <table class="monografi-row-table">
          <tr>
            <td class="col-num">1.</td>
            <td class="col-label">Jumlah Anggota Linmas</td>
            <td class="col-colon">:</td>
            <td class="col-val">${(r.linmas_anggota ?? r.linmas_count ?? 0).toLocaleString('id-ID')} Orang</td>
          </tr>
          <tr>
            <td class="col-num">2.</td>
            <td class="col-label">Jumlah Pos Kamling</td>
            <td class="col-colon">:</td>
            <td class="col-val">${(r.pos_kamling ?? r.pos_kamling_count ?? 0).toLocaleString('id-ID')} Pos</td>
          </tr>
          <tr>
            <td class="col-num">3.</td>
            <td class="col-label">Jumlah Operasi Penertiban</td>
            <td class="col-colon">:</td>
            <td class="col-val">${(r.patroli_kali ?? r.operasi_penertiban_count ?? 0).toLocaleString('id-ID')} Kali</td>
          </tr>
          <tr>
            <td class="col-num">4.</td>
            <td class="col-label">Jumlah Kejadian Kriminal</td>
            <td class="col-colon">:</td>
            <td class="col-val">${totalKriminal} Kasus</td>
          </tr>
          <tr>
            <td class="col-num"></td>
            <td colspan="3" style="padding-left: 20px;">
              <div style="display: grid; grid-template-columns: 20px 220px 20px 1fr; margin-bottom: 2px;">
                <span>a.</span><span>Pencurian</span><span style="text-align: center; font-weight: bold;">:</span><span>${kasusPencurian} Kali</span>
              </div>
              <div style="display: grid; grid-template-columns: 20px 220px 20px 1fr; margin-bottom: 2px;">
                <span>b.</span><span>Perkosaan / Asusila</span><span style="text-align: center; font-weight: bold;">:</span><span>${kasusAsusila} Kali</span>
              </div>
              <div style="display: grid; grid-template-columns: 20px 220px 20px 1fr; margin-bottom: 2px;">
                <span>c.</span><span>Kenakalan Remaja</span><span style="text-align: center; font-weight: bold;">:</span><span>${kasusRemaja} Kali</span>
              </div>
              <div style="display: grid; grid-template-columns: 20px 220px 20px 1fr; margin-bottom: 2px;">
                <span>d.</span><span>Pembunuhan</span><span style="text-align: center; font-weight: bold;">:</span><span>${kasusPembunuhan} Kali</span>
              </div>
              <div style="display: grid; grid-template-columns: 20px 220px 20px 1fr; margin-bottom: 2px;">
                <span>e.</span><span>Perampokan</span><span style="text-align: center; font-weight: bold;">:</span><span>${kasusPerampokan} Kali</span>
              </div>
              <div style="display: grid; grid-template-columns: 20px 220px 20px 1fr; margin-bottom: 2px;">
                <span>f.</span><span>Penipuan</span><span style="text-align: center; font-weight: bold;">:</span><span>${kasusPenipuan} Kali</span>
              </div>
            </td>
          </tr>
          <tr>
            <td class="col-num">5.</td>
            <td class="col-label">Jumlah Kejadian Bencana</td>
            <td class="col-colon">:</td>
            <td class="col-val">${(r.kejadian_bencana ?? r.kejadian_bencana_count ?? 0).toLocaleString('id-ID')} Kali</td>
          </tr>
          <tr>
            <td class="col-num">6.</td>
            <td class="col-label">Jumlah Pos Bencana Alam</td>
            <td class="col-colon">:</td>
            <td class="col-val">${(r.posko_bencana ?? r.pos_bencana_count ?? 0).toLocaleString('id-ID')} Pos</td>
          </tr>
          <tr>
            <td class="col-num">7.</td>
            <td class="col-label">Jumlah Pembalakan Liar</td>
            <td class="col-colon">:</td>
            <td class="col-val">${(r.pembalakan_liar ?? r.pembalakan_liar_count ?? 0).toLocaleString('id-ID')} Kali</td>
          </tr>
          <tr>
            <td class="col-num">8.</td>
            <td class="col-label">Jumlah Pos Pengamanan Hutan Lindung</td>
            <td class="col-colon">:</td>
            <td class="col-val">${(r.pos_hutan ?? r.pos_hutan_lindung_count ?? 0).toLocaleString('id-ID')} Pos</td>
          </tr>
        </table>

        <!-- BLOK TANDA TANGAN RESMI -->
        <div class="footer-sign no-break">
          <p class="sign-date">Bontang, ${r.tanggal_cetak || new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
          <p class="sign-phrase">Mengetahui,</p>
          <p class="sign-title">${signerTitle}</p>
          <div class="sign-space"></div>
          <p class="sign-name">${signerName || '...........................................'}</p>
          <p class="sign-meta">${signerPangkat || '-'}</p>
          <p class="sign-meta">NIP. ${signerNip || '-'}</p>
        </div>

        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
            }, 300);
          }
        </script>
      </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
  } catch (err) {
    console.error('Gagal mencetak PDF Monografi:', err);
  }
}
