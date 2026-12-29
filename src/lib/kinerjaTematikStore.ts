import { supabase } from './db';
import { reportingYear, getAvailableYearsUntilCurrent } from './dateUtils';

export interface KinerjaTematikItem {
  id: string;
  sasaran: 'Penurunan Prevalensi Stunting' | 'Pengelolaan Sampah';
  opd_penanggung_jawab: 'Dinas Kesehatan' | 'Dinas Lingkungan Hidup';
  kegiatan: string;
  indikator: string;
  target: number;
  satuan: string;
  scope_type: 'KELURAHAN' | 'KECAMATAN' | 'KOTA';
  pembilang: number;
  penyebut: number;
  realisasi: number;
  catatan_kinerja?: string;
  data_dukung_nama?: string;
  data_dukung_url?: string;
  status_verifikasi: 'Terverifikasi' | 'Menunggu';
  catatan_verifikasi?: string;
  verifikator_name?: string;
  verified_at?: string;
  updated_at?: string;
}

export interface KinerjaTematikRecord {
  id?: string;
  tahun: number;
  periode: 'Semester I' | 'Semester II';
  kecamatan: string;
  kelurahan: string;
  is_kecamatan_scope?: boolean;
  items: KinerjaTematikItem[];
  updated_at?: string;
}

export interface KinerjaMatriksItem {
  id: string;
  indikator_kinerja: string;
  target: string | number;
  satuan: string;
  realisasi?: string | number | null;
  capaian_persen?: number | null;
  anggaran?: number | null;
  penanggung_jawab: string;
  tahun: number;
  created_at?: string;
  updated_at?: string;
}

export interface KinerjaArsipPK {
  id: string;
  judul_dokumen: string;
  nomor_dokumen: string;
  tahun: number;
  kategori: string; // 'PK Eselon II' | 'PK Eselon III' | 'PK Kelurahan' | 'PK Kecamatan' | string
  file_url: string;
  file_size?: string;
  uploaded_by?: string;
  created_at?: string;
  updated_at?: string;
}

export interface DokumenPerjanjianKinerja {
  id: string;
  tahun: number;
  kecamatan: string;
  kelurahan: string;
  nomor_dokumen: string;
  judul_dokumen: string;
  tanggal_penetapan: string;
  pihak_pertama: {
    nama: string;
    jabatan: string;
    nip: string;
  };
  pihak_kedua: {
    nama: string;
    jabatan: string;
    nip: string;
  };
  file_url: string;
  file_name: string;
  file_size?: string;
  status_ttd: 'Sudah Ditandatangani' | 'Draft Menunggu TTD' | string;
  catatan?: string;
  uploaded_at?: string;
}

export const KECAMATAN_KELURAHAN_MAP: Record<string, string[]> = {
  'Kecamatan Bontang Utara': [
    'Api-Api',
    'Bontang Baru',
    'Bontang Kuala',
    'Guntung',
    'Gunung Elai',
    'Loktuan'
  ],
  'Kecamatan Bontang Selatan': [
    'Berbas Pantai',
    'Berbas Tengah',
    'Bontang Lestari',
    'Satimpo',
    'Tanjung Laut',
    'Tanjung Laut Indah'
  ],
  'Kecamatan Bontang Barat': [
    'Belimbing',
    'Kanaan',
    'Telihan'
  ]
};

export const ALL_15_KELURAHAN_TEMATIK = [
  'Api-Api',
  'Bontang Baru',
  'Bontang Kuala',
  'Guntung',
  'Gunung Elai',
  'Loktuan',
  'Berbas Pantai',
  'Berbas Tengah',
  'Bontang Lestari',
  'Satimpo',
  'Tanjung Laut',
  'Tanjung Laut Indah',
  'Belimbing',
  'Kanaan',
  'Telihan'
];

export function getKecamatanOfKelurahan(kelurahan: string): string {
  for (const [kec, kels] of Object.entries(KECAMATAN_KELURAHAN_MAP)) {
    if (kels.includes(kelurahan)) return kec;
  }
  return 'Kecamatan Bontang Utara';
}

export function createDefaultKinerjaItems(isKecamatan: boolean = false): KinerjaTematikItem[] {
  return [
    // 1. STUNTING - KEGIATAN 1
    {
      id: 'stunting_balita_ditimbang',
      sasaran: 'Penurunan Prevalensi Stunting',
      opd_penanggung_jawab: 'Dinas Kesehatan',
      kegiatan: 'Peningkatan Jumlah Balita Yang Ditimbang',
      indikator: 'Jumlah balita yang ditimbang',
      target: 90,
      satuan: '%',
      scope_type: isKecamatan ? 'KECAMATAN' : 'KELURAHAN',
      pembilang: 0,
      penyebut: 0,
      realisasi: 0,
      catatan_kinerja: '',
      data_dukung_nama: '',
      data_dukung_url: '',
      status_verifikasi: 'Menunggu',
      catatan_verifikasi: '',
      verifikator_name: '',
      verified_at: ''
    },
    // 1. STUNTING - KEGIATAN 2
    {
      id: 'stunting_inovasi',
      sasaran: 'Penurunan Prevalensi Stunting',
      opd_penanggung_jawab: 'Dinas Kesehatan',
      kegiatan: 'Mendorong Percepatan Penurunan Stunting berbasis inovasi',
      indikator: 'Inovasi penurunan stunting',
      target: 1,
      satuan: 'Inovasi',
      scope_type: isKecamatan ? 'KECAMATAN' : 'KELURAHAN',
      pembilang: 0,
      penyebut: 0,
      realisasi: 0,
      catatan_kinerja: '',
      data_dukung_nama: '',
      data_dukung_url: '',
      status_verifikasi: 'Menunggu',
      catatan_verifikasi: '',
      verifikator_name: '',
      verified_at: ''
    },
    // 1. STUNTING - KEGIATAN 3
    {
      id: 'stunting_pendampingan_krs',
      sasaran: 'Penurunan Prevalensi Stunting',
      opd_penanggung_jawab: 'Dinas Kesehatan',
      kegiatan: 'Penggerakan kader dan masyarakat dalam melakukan pendampingan terhadap keluarga beresiko stunting',
      indikator: 'Persentase keluarga resiko stunting yang mendapatkan pendampingan',
      target: 100,
      satuan: '%',
      scope_type: isKecamatan ? 'KECAMATAN' : 'KELURAHAN',
      pembilang: 0,
      penyebut: 0,
      realisasi: 0,
      catatan_kinerja: '',
      data_dukung_nama: '',
      data_dukung_url: '',
      status_verifikasi: 'Menunggu',
      catatan_verifikasi: '',
      verifikator_name: '',
      verified_at: ''
    },
    // 2. SAMPAH - KEGIATAN 1
    {
      id: 'sampah_edukasi_pemilahan',
      sasaran: 'Pengelolaan Sampah',
      opd_penanggung_jawab: 'Dinas Lingkungan Hidup',
      kegiatan: 'Edukasi peningkatan peran serta masyarakat dalam pemilahan sampah dari sumber dan pemanfaatan kembali sampah',
      indikator: 'Persentase masyarakat di wilayahnya yang sudah teredukasi',
      target: 20,
      satuan: '%',
      scope_type: isKecamatan ? 'KECAMATAN' : 'KELURAHAN',
      pembilang: 0,
      penyebut: 0,
      realisasi: 0,
      catatan_kinerja: '',
      data_dukung_nama: '',
      data_dukung_url: '',
      status_verifikasi: 'Menunggu',
      catatan_verifikasi: '',
      verifikator_name: '',
      verified_at: ''
    },
    // 2. SAMPAH - KEGIATAN 2 (Beda target utk Kelurahan vs Kecamatan)
    isKecamatan
      ? {
          id: 'sampah_kurvei_kecamatan',
          sasaran: 'Pengelolaan Sampah',
          opd_penanggung_jawab: 'Dinas Lingkungan Hidup',
          kegiatan: 'Pelaksanaan kurvei atau kerja bakti',
          indikator: 'Minimal Jumlah Unsur di Luar Perangkat Daerah yang terlibat dalam pelaksanaan kurvei',
          target: 5,
          satuan: 'unsur/lembaga',
          scope_type: 'KECAMATAN',
          pembilang: 0,
          penyebut: 0,
          realisasi: 0,
          catatan_kinerja: '',
          data_dukung_nama: '',
          data_dukung_url: '',
          status_verifikasi: 'Menunggu',
          catatan_verifikasi: '',
          verifikator_name: '',
          verified_at: ''
        }
      : {
          id: 'sampah_kurvei_kelurahan',
          sasaran: 'Pengelolaan Sampah',
          opd_penanggung_jawab: 'Dinas Lingkungan Hidup',
          kegiatan: 'Pelaksanaan kurvei atau kerja bakti',
          indikator: 'Jumlah kegiatan kurvei',
          target: 14,
          satuan: 'Kegiatan (2 kali/bulan)',
          scope_type: 'KELURAHAN',
          pembilang: 0,
          penyebut: 0,
          realisasi: 0,
          catatan_kinerja: '',
          data_dukung_nama: '',
          data_dukung_url: '',
          status_verifikasi: 'Menunggu',
          catatan_verifikasi: '',
          verifikator_name: '',
          verified_at: ''
        }
  ];
}

export function getKinerjaRecordKey(kecamatan: string, kelurahan: string, tahun: number, periode: string): string {
  return `${kecamatan}__${kelurahan}__${tahun}__${periode}`;
}

export function getInitialKinerjaTematikDb(): Record<string, KinerjaTematikRecord> {
  const db: Record<string, KinerjaTematikRecord> = {};
  const years = getAvailableYearsUntilCurrent(2024);
  const periodes: ('Semester I' | 'Semester II')[] = ['Semester I', 'Semester II'];

  for (const tahun of years) {
    for (const periode of periodes) {
      // 3 Kecamatans
      for (const kec of Object.keys(KECAMATAN_KELURAHAN_MAP)) {
        const key = getKinerjaRecordKey(kec, 'Kecamatan (Seluruh Kelurahan)', tahun, periode);
        db[key] = {
          tahun,
          periode,
          kecamatan: kec,
          kelurahan: 'Kecamatan (Seluruh Kelurahan)',
          is_kecamatan_scope: true,
          items: createDefaultKinerjaItems(true),
          updated_at: new Date().toISOString()
        };
      }

      // 15 Kelurahans
      for (const [kec, kels] of Object.entries(KECAMATAN_KELURAHAN_MAP)) {
        for (const kel of kels) {
          const key = getKinerjaRecordKey(kec, kel, tahun, periode);
          db[key] = {
            tahun,
            periode,
            kecamatan: kec,
            kelurahan: kel,
            is_kecamatan_scope: false,
            items: createDefaultKinerjaItems(false),
            updated_at: new Date().toISOString()
          };
        }
      }
    }
  }

  return db;
}

export function getInitialDokumenPerjanjianKinerjaList(): DokumenPerjanjianKinerja[] {
  return [];
}

const DOCS_CACHE_KEY = 'simkerda_kinerja_tematik_docs_cache_v2';
const RECORDS_CACHE_KEY = 'simkerda_kinerja_tematik_records_cache_v2';

function getLocalDocsCache(): DokumenPerjanjianKinerja[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(DOCS_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    // Ignore error
  }
  return [];
}

function setLocalDocsCache(docs: DokumenPerjanjianKinerja[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(DOCS_CACHE_KEY, JSON.stringify(docs));
  } catch (e) {
    // Ignore error
  }
}

function getLocalRecordsCache(): Record<string, KinerjaTematikRecord> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(RECORDS_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch (e) {
    // Ignore error
  }
  return {};
}

function setLocalRecordsCache(db: Record<string, KinerjaTematikRecord>) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(RECORDS_CACHE_KEY, JSON.stringify(db));
  } catch (e) {
    // Ignore error
  }
}

/**
 * Ambil seluruh data Kinerja Tematik (Supabase-first dengan sync cache lokal)
 */
export async function fetchKinerjaTematikDb(): Promise<Record<string, KinerjaTematikRecord>> {
  const db = getInitialKinerjaTematikDb();
  const cached = getLocalRecordsCache();
  Object.assign(db, cached);

  // 1. Fetch from `kinerja_tematik_records`
  try {
    const { data, error } = await supabase
      .from('kinerja_tematik_records')
      .select('*');

    if (!error && data && data.length > 0) {
      data.forEach((row: any) => {
        const tahun = Number(row.tahun) || 2026;
        const periode = row.periode === 'Semester II' ? 'Semester II' : 'Semester I';
        const key = getKinerjaRecordKey(row.kecamatan, row.kelurahan, tahun, periode);
        
        db[key] = {
          id: row.id,
          tahun,
          periode,
          kecamatan: row.kecamatan,
          kelurahan: row.kelurahan,
          is_kecamatan_scope: Boolean(row.is_kecamatan_scope),
          items: Array.isArray(row.items) ? row.items : createDefaultKinerjaItems(row.is_kecamatan_scope),
          updated_at: row.updated_at || new Date().toISOString()
        };
      });
      setLocalRecordsCache(db);
    }
  } catch (err) {
    console.warn('[KinerjaTematik] records fetch notice:', err);
  }

  // 2. Fetch from `kinerja_matriks` and merge row-level values
  try {
    const { data: matriksData, error: mError } = await supabase
      .from('kinerja_matriks')
      .select('*');

    if (!mError && matriksData && matriksData.length > 0) {
      matriksData.forEach((row: any) => {
        const tahun = Number(row.tahun) || 2026;
        const kec = row.kecamatan_nama || row.kecamatan || '';
        const kel = row.kelurahan_nama || row.kelurahan || '';
        if (!kec || !kel) return;

        ['Semester I', 'Semester II'].forEach((per) => {
          const key = getKinerjaRecordKey(kec, kel, tahun, per);
          if (db[key] && Array.isArray(db[key].items)) {
            const matchedItem = db[key].items.find(
              (i) => i.indikator === row.indikator_kinerja || (row.id && row.id.includes(i.id))
            );
            if (matchedItem) {
              if (row.angka_pembilang !== undefined && row.angka_pembilang !== null) {
                matchedItem.pembilang = Number(row.angka_pembilang);
              }
              if (row.angka_penyebut !== undefined && row.angka_penyebut !== null) {
                matchedItem.penyebut = Number(row.angka_penyebut);
              }
              if (row.realisasi_persen !== undefined && row.realisasi_persen !== null) {
                matchedItem.realisasi = Number(row.realisasi_persen);
              } else if (row.capaian_persen !== undefined && row.capaian_persen !== null) {
                matchedItem.realisasi = Number(row.capaian_persen);
              }
              if (row.catatan_kinerja) matchedItem.catatan_kinerja = row.catatan_kinerja;
              if (row.nama_dokumen_dukung) matchedItem.data_dukung_nama = row.nama_dokumen_dukung;
              if (row.link_dokumen_dukung) matchedItem.data_dukung_url = row.link_dokumen_dukung;
              if (row.status_verifikasi) {
                matchedItem.status_verifikasi =
                  row.status_verifikasi.toUpperCase().includes('VERIFIKASI') ? 'Terverifikasi' : 'Menunggu';
              }
              if (row.catatan_verifikator) matchedItem.catatan_verifikasi = row.catatan_verifikator;
              if (row.verifikator_nama) matchedItem.verifikator_name = row.verifikator_nama;
            }
          }
        });
      });
      setLocalRecordsCache(db);
    }
  } catch (err) {
    console.warn('[KinerjaTematik] matriks fetch notice:', err);
  }

  return db;
}

/**
 * Simpan data Kinerja Tematik ke Supabase & sync ke cache
 */
export async function saveKinerjaTematikRecord(record: KinerjaTematikRecord): Promise<{ success: boolean; error?: string }> {
  const recordId = `KT_${record.kecamatan.replace(/\s+/g, '_')}_${record.kelurahan.replace(/\s+/g, '_')}_${record.tahun}_${record.periode.replace(/\s+/g, '_')}`;

  const payload = {
    id: recordId,
    kecamatan: record.kecamatan,
    kelurahan: record.kelurahan,
    tahun: record.tahun,
    periode: record.periode,
    is_kecamatan_scope: record.is_kecamatan_scope || false,
    items: record.items,
    updated_at: new Date().toISOString()
  };

  // Sync to local cache immediately
  const localDb = getLocalRecordsCache();
  const key = getKinerjaRecordKey(record.kecamatan, record.kelurahan, record.tahun, record.periode);
  localDb[key] = { ...record, id: recordId, updated_at: payload.updated_at };
  setLocalRecordsCache(localDb);

  // 1. Save to `kinerja_tematik_records`
  try {
    await supabase
      .from('kinerja_tematik_records')
      .upsert(payload, { onConflict: 'id' });
  } catch (err: any) {
    console.warn('[KinerjaTematik] Save to records exception:', err);
  }

  // 2. Save individual items to `kinerja_matriks`
  try {
    for (const it of record.items) {
      const { data: existing } = await supabase
        .from('kinerja_matriks')
        .select('id')
        .eq('kecamatan_nama', record.kecamatan)
        .eq('kelurahan_nama', record.kelurahan)
        .eq('tahun', record.tahun)
        .eq('indikator_kinerja', it.indikator)
        .maybeSingle();

      const itemPayload = {
        kecamatan_nama: record.kecamatan,
        kelurahan_nama: record.kelurahan,
        sasaran_strategis: it.sasaran || 'Penurunan Prevalensi Stunting',
        kegiatan: it.kegiatan || it.indikator,
        indikator_kinerja: it.indikator,
        target: Number(it.target) || 0,
        satuan: it.satuan,
        opd_pengampu: it.opd_penanggung_jawab || 'Dinas Kesehatan',
        angka_pembilang: Number(it.pembilang) || 0,
        angka_penyebut: Number(it.penyebut) || 0,
        realisasi_persen: Number(it.realisasi) || 0,
        catatan_kinerja: it.catatan_kinerja || '',
        nama_dokumen_dukung: it.data_dukung_nama || '',
        link_dokumen_dukung: it.data_dukung_url || '',
        status_verifikasi: it.status_verifikasi === 'Terverifikasi' ? 'TERVERIFIKASI' : 'MENUNGGU',
        catatan_verifikator: it.catatan_verifikasi || '',
        tahun: record.tahun,
        updated_at: new Date().toISOString()
      };

      if (existing && existing.id) {
        await supabase
          .from('kinerja_matriks')
          .update(itemPayload)
          .eq('id', existing.id);
      } else {
        await supabase
          .from('kinerja_matriks')
          .insert([itemPayload]);
      }
    }
  } catch (err: any) {
    console.warn('[KinerjaTematik] Save to matriks exception:', err);
  }

  return { success: true };
}

/**
 * Ambil seluruh arsip Dokumen PK dari Supabase & sync ke cache lokal
 */
export async function fetchDokumenPKList(): Promise<DokumenPerjanjianKinerja[]> {
  const localDocs = getLocalDocsCache();
  const mergedMap = new Map<string, DokumenPerjanjianKinerja>();
  localDocs.forEach((d) => mergedMap.set(d.id, d));

  // 1. Fetch from `kinerja_arsip_pk`
  try {
    const { data: arsipData, error: aError } = await supabase
      .from('kinerja_arsip_pk')
      .select('*')
      .order('created_at', { ascending: false });

    if (!aError && arsipData && Array.isArray(arsipData) && arsipData.length > 0) {
      arsipData.forEach((d: any) => {
        const item: DokumenPerjanjianKinerja = {
          id: d.id,
          tahun: Number(d.tahun) || 2026,
          kecamatan: d.kecamatan_nama || 'Kecamatan Bontang Utara',
          kelurahan: d.kelurahan_nama || '-',
          nomor_dokumen: d.nomor_dokumen || '-',
          judul_dokumen: `Perjanjian Kinerja Tahun ${d.tahun || 2026} ${d.tingkat_komitmen === 'Camat' ? d.kecamatan_nama : 'Kelurahan ' + d.kelurahan_nama}`,
          tanggal_penetapan: d.created_at
            ? new Date(d.created_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })
            : '-',
          pihak_pertama: {
            nama: d.pihak_kesatu_nama || '-',
            jabatan: d.pihak_kesatu_jabatan || (d.tingkat_komitmen === 'Camat' ? `Camat ${d.kecamatan_nama}` : `Lurah ${d.kelurahan_nama}`),
            nip: d.pihak_kesatu_nip || '-'
          },
          pihak_kedua: {
            nama: d.pihak_kedua_nama || '-',
            jabatan: d.pihak_kedua_jabatan || (d.tingkat_komitmen === 'Camat' ? 'Wali Kota Bontang' : `Camat ${d.kecamatan_nama}`),
            nip: d.pihak_kedua_nip || '-'
          },
          file_url: d.file_url || '',
          file_name: `PK_${d.kelurahan_nama || d.kecamatan_nama || 'Bontang'}_${d.tahun || 2026}.pdf`,
          file_size: '2.5 MB',
          status_ttd: 'Sudah Ditandatangani',
          catatan: '',
          uploaded_at: d.created_at || d.updated_at
        };
        mergedMap.set(d.id, item);
      });
    }
  } catch (e) {
    console.warn('[DokumenPK] Fetch from kinerja_arsip_pk notice:', e);
  }

  const mergedList = Array.from(mergedMap.values());
  setLocalDocsCache(mergedList);
  return mergedList;
}

/**
 * Simpan arsip Dokumen PK langsung ke Supabase & sync cache
 */
export async function saveDokumenPK(doc: DokumenPerjanjianKinerja): Promise<{ success: boolean; error?: string }> {
  // 1. Immediately persist to local cache for 0ms UI latency
  const currentDocs = getLocalDocsCache();
  const updatedDocs = [doc, ...currentDocs.filter((d) => d.id !== doc.id)];
  setLocalDocsCache(updatedDocs);

  // 2. Persist to `kinerja_arsip_pk`
  const isCamat = doc.pihak_pertama?.jabatan?.toLowerCase().includes('camat') || doc.kelurahan === '-';
  const hasNomor = Boolean(doc.nomor_dokumen && doc.nomor_dokumen !== '-' && doc.nomor_dokumen !== 'Tidak Ada');
  try {
    const payload = {
      tingkat_komitmen: isCamat ? 'Camat' : 'Lurah',
      kecamatan_nama: doc.kecamatan,
      kelurahan_nama: isCamat ? null : doc.kelurahan,
      ada_nomor_dokumen: hasNomor,
      nomor_dokumen: hasNomor ? doc.nomor_dokumen : null,
      tahun: Number(doc.tahun) || reportingYear(),
      file_url: doc.file_url,
      pihak_kesatu_jabatan: doc.pihak_pertama?.jabatan || (isCamat ? `Camat ${doc.kecamatan}` : `Lurah ${doc.kelurahan}`),
      pihak_kesatu_nama: doc.pihak_pertama?.nama || '-',
      pihak_kesatu_nip: doc.pihak_pertama?.nip || null,
      pihak_kedua_jabatan: doc.pihak_kedua?.jabatan || (isCamat ? 'Wali Kota Bontang' : `Camat ${doc.kecamatan}`),
      pihak_kedua_nama: doc.pihak_kedua?.nama || '-',
      pihak_kedua_nip: doc.pihak_kedua?.nip || null,
      updated_at: new Date().toISOString()
    };

    // If doc.id looks like a valid UUID, update, otherwise insert
    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(doc.id);
    if (isUUID) {
      await supabase.from('kinerja_arsip_pk').update(payload).eq('id', doc.id);
    } else {
      const { data } = await supabase.from('kinerja_arsip_pk').insert([payload]).select('id');
      if (data && data[0] && data[0].id) {
        doc.id = data[0].id;
      }
    }
    return { success: true };
  } catch (err: any) {
    console.warn('[DokumenPK] Save to kinerja_arsip_pk exception:', err);
    return { success: false, error: err?.message };
  }
}

/**
 * Hapus arsip Dokumen PK dari Supabase & cache lokal
 */
export async function deleteDokumenPK(id: string): Promise<{ success: boolean; error?: string }> {
  // 1. Remove from local cache
  const currentDocs = getLocalDocsCache();
  const updatedDocs = currentDocs.filter((d) => d.id !== id);
  setLocalDocsCache(updatedDocs);

  // 2. Remove from `kinerja_arsip_pk`
  try {
    await supabase
      .from('kinerja_arsip_pk')
      .delete()
      .eq('id', id);
  } catch (err: any) {
    console.warn('[DokumenPK] Delete from kinerja_arsip_pk exception:', err);
  }

  // 3. Remove from `perjanjian_kinerja_docs`
  try {
    await supabase
      .from('perjanjian_kinerja_docs')
      .delete()
      .eq('id', id);
  } catch (err: any) {
    console.warn('[DokumenPK] Delete from perjanjian_kinerja_docs exception:', err);
  }

  return { success: true };
}

// ==============================================================================
// 📋 SUPABASE CRUD: TABEL MATRIKS PERJANJIAN KINERJA (`kinerja_matriks`)
// ==============================================================================

const MATRIKS_CACHE_KEY = 'govsphere_kinerja_matriks_cache_v1';

export const DEFAULT_KINERJA_MATRIKS: KinerjaMatriksItem[] = [];

function getLocalMatriksCache(): KinerjaMatriksItem[] {
  if (typeof window === 'undefined') return DEFAULT_KINERJA_MATRIKS;
  try {
    const raw = localStorage.getItem(MATRIKS_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return DEFAULT_KINERJA_MATRIKS;
}

function setLocalMatriksCache(items: KinerjaMatriksItem[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(MATRIKS_CACHE_KEY, JSON.stringify(items));
  } catch {}
}

/**
 * Fetch all Matriks Perjanjian Kinerja from Supabase `kinerja_matriks`
 */
export async function fetchKinerjaMatriksList(tahun?: number): Promise<KinerjaMatriksItem[]> {
  const localItems = getLocalMatriksCache();

  try {
    let query = supabase
      .from('kinerja_matriks')
      .select('*')
      .order('created_at', { ascending: false });

    if (tahun) {
      query = query.eq('tahun', tahun);
    }

    const { data, error } = await query;

    if (!error && data && Array.isArray(data) && data.length > 0) {
      const mapped: KinerjaMatriksItem[] = data.map((d: any) => ({
        id: d.id,
        indikator_kinerja: d.indikator_kinerja,
        target: d.target,
        satuan: d.satuan,
        realisasi: d.realisasi,
        capaian_persen: d.capaian_persen !== null && d.capaian_persen !== undefined ? Number(d.capaian_persen) : null,
        anggaran: d.anggaran !== null && d.anggaran !== undefined ? Number(d.anggaran) : null,
        penanggung_jawab: d.penanggung_jawab,
        tahun: Number(d.tahun) || 2026,
        created_at: d.created_at || new Date().toISOString(),
        updated_at: d.updated_at,
      }));

      // Cache locally
      setLocalMatriksCache(mapped);
      return mapped;
    }
  } catch (err) {
    console.warn('[KinerjaMatriks] Supabase query notice, using local cache:', err);
  }

  if (tahun) {
    return localItems.filter(i => i.tahun === tahun);
  }
  return localItems;
}

/**
 * Create new Matriks Perjanjian Kinerja in Supabase `kinerja_matriks`
 */
export async function createKinerjaMatriks(
  item: Omit<KinerjaMatriksItem, 'id' | 'created_at' | 'updated_at'>
): Promise<{ success: boolean; data?: KinerjaMatriksItem; error?: string }> {
  const newItem: KinerjaMatriksItem = {
    ...item,
    id: `km-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  // 1. Optimistic Local Save
  const current = getLocalMatriksCache();
  const updated = [newItem, ...current];
  setLocalMatriksCache(updated);

  // 2. Supabase Insert
  try {
    const { data, error } = await supabase
      .from('kinerja_matriks')
      .insert({
        indikator_kinerja: newItem.indikator_kinerja,
        target: String(newItem.target),
        satuan: newItem.satuan,
        realisasi: newItem.realisasi !== undefined && newItem.realisasi !== null ? String(newItem.realisasi) : null,
        capaian_persen: newItem.capaian_persen ?? null,
        anggaran: newItem.anggaran ?? null,
        penanggung_jawab: newItem.penanggung_jawab,
        tahun: newItem.tahun,
      })
      .select()
      .single();

    if (error) {
      console.warn('[KinerjaMatriks] Supabase insert warning:', error.message);
      return { success: true, data: newItem };
    }

    if (data) {
      const serverItem: KinerjaMatriksItem = {
        id: data.id,
        indikator_kinerja: data.indikator_kinerja,
        target: data.target,
        satuan: data.satuan,
        realisasi: data.realisasi,
        capaian_persen: data.capaian_persen,
        anggaran: data.anggaran,
        penanggung_jawab: data.penanggung_jawab,
        tahun: data.tahun,
        created_at: data.created_at,
        updated_at: data.updated_at,
      };
      setLocalMatriksCache([serverItem, ...current.filter(i => i.id !== newItem.id)]);
      return { success: true, data: serverItem };
    }
  } catch (err: any) {
    console.warn('[KinerjaMatriks] Supabase insert exception:', err);
  }

  return { success: true, data: newItem };
}

/**
 * Update existing Matriks Perjanjian Kinerja in Supabase `kinerja_matriks`
 */
export async function updateKinerjaMatriks(
  id: string,
  updates: Partial<KinerjaMatriksItem>
): Promise<{ success: boolean; data?: KinerjaMatriksItem; error?: string }> {
  // 1. Optimistic Local Update
  const current = getLocalMatriksCache();
  let updatedItem: KinerjaMatriksItem | null = null;
  const updatedList = current.map(i => {
    if (i.id === id) {
      updatedItem = { ...i, ...updates, updated_at: new Date().toISOString() };
      return updatedItem;
    }
    return i;
  });
  setLocalMatriksCache(updatedList);

  // 2. Supabase Update
  try {
    const { data, error } = await supabase
      .from('kinerja_matriks')
      .update({
        ...(updates.indikator_kinerja ? { indikator_kinerja: updates.indikator_kinerja } : {}),
        ...(updates.target !== undefined ? { target: String(updates.target) } : {}),
        ...(updates.satuan ? { satuan: updates.satuan } : {}),
        ...(updates.realisasi !== undefined ? { realisasi: updates.realisasi !== null ? String(updates.realisasi) : null } : {}),
        ...(updates.capaian_persen !== undefined ? { capaian_persen: updates.capaian_persen } : {}),
        ...(updates.anggaran !== undefined ? { anggaran: updates.anggaran } : {}),
        ...(updates.penanggung_jawab ? { penanggung_jawab: updates.penanggung_jawab } : {}),
        ...(updates.tahun ? { tahun: updates.tahun } : {}),
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.warn('[KinerjaMatriks] Supabase update warning:', error.message);
    }
  } catch (err: any) {
    console.warn('[KinerjaMatriks] Supabase update exception:', err);
  }

  return { success: true, data: updatedItem || undefined };
}

/**
 * Delete Matriks Perjanjian Kinerja from Supabase `kinerja_matriks`
 */
export async function deleteKinerjaMatriks(id: string): Promise<{ success: boolean; error?: string }> {
  // 1. Local removal
  const current = getLocalMatriksCache();
  const filtered = current.filter(i => i.id !== id);
  setLocalMatriksCache(filtered);

  // 2. Supabase Delete
  try {
    const { error } = await supabase
      .from('kinerja_matriks')
      .delete()
      .eq('id', id);

    if (error) {
      console.warn('[KinerjaMatriks] Supabase delete warning:', error.message);
    }
  } catch (err: any) {
    console.warn('[KinerjaMatriks] Supabase delete exception:', err);
  }

  return { success: true };
}


// ==============================================================================
// 📂 SUPABASE CRUD & STORAGE: ARSIP DIGITAL DOKUMEN PK (`kinerja_arsip_pk` & `kinerja-docs`)
// ==============================================================================

const ARSIP_PK_CACHE_KEY = 'govsphere_kinerja_arsip_pk_cache_v1';

export const DEFAULT_KINERJA_ARSIP_PK: KinerjaArsipPK[] = [];

function getLocalArsipCache(): KinerjaArsipPK[] {
  if (typeof window === 'undefined') return DEFAULT_KINERJA_ARSIP_PK;
  try {
    const raw = localStorage.getItem(ARSIP_PK_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return DEFAULT_KINERJA_ARSIP_PK;
}

function setLocalArsipCache(items: KinerjaArsipPK[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ARSIP_PK_CACHE_KEY, JSON.stringify(items));
  } catch {}
}

/**
 * Upload file to Supabase Storage bucket `kinerja-docs`
 */
export async function uploadKinerjaDocFile(
  file: File
): Promise<{ url?: string; sizeText?: string; error?: string }> {
  try {
    // Format human-readable size
    const sizeInMb = (file.size / (1024 * 1024)).toFixed(1);
    const sizeText = `${sizeInMb} MB`;

    // Generate safe storage path
    const sanitizedFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `pk_docs/${Date.now()}_${sanitizedFileName}`;

    // Try Supabase Storage upload
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('kinerja-docs')
      .upload(storagePath, file, {
        cacheControl: '3600',
        upsert: true,
      });

    if (uploadError) {
      console.warn('[Storage] Supabase bucket kinerja-docs upload notice:', uploadError.message);
    }

    // Bucket 'kinerja-docs' sudah tidak public — gunakan signed URL.
    const { data: pubUrlData } = await supabase.storage
      .from('kinerja-docs')
      .createSignedUrl(storagePath, 900); // 15 menit

    let finalUrl = pubUrlData?.signedUrl;

    // Fallback: If upload failed or URL is invalid, create object URL & store blob locally
    if (!finalUrl || uploadError) {
      try {
        const { saveFileBlob } = await import('./simkerdaFileStore');
        await saveFileBlob(`kinerja_doc_${file.name}`, file);
      } catch {}
      finalUrl = URL.createObjectURL(file);
    }

    return {
      url: finalUrl,
      sizeText,
    };
  } catch (err: any) {
    console.error('[Storage] Upload error:', err);
    return {
      error: err?.message || 'Gagal mengunggah berkas ke Supabase Storage.',
    };
  }
}

/**
 * Fetch all digital PK document archives from Supabase `kinerja_arsip_pk`
 */
export async function fetchKinerjaArsipList(tahun?: number): Promise<KinerjaArsipPK[]> {
  const localItems = getLocalArsipCache();

  try {
    let query = supabase
      .from('kinerja_arsip_pk')
      .select('*')
      .order('created_at', { ascending: false });

    if (tahun) {
      query = query.eq('tahun', tahun);
    }

    const { data, error } = await query;

    if (!error && data && Array.isArray(data) && data.length > 0) {
      const mapped: KinerjaArsipPK[] = data.map((d: any) => ({
        id: d.id,
        judul_dokumen: d.judul_dokumen,
        nomor_dokumen: d.nomor_dokumen || '-',
        tahun: Number(d.tahun) || 2026,
        kategori: d.kategori || 'PK Kelurahan',
        file_url: d.file_url,
        file_size: d.file_size || '2.0 MB',
        uploaded_by: d.uploaded_by || 'Admin',
        created_at: d.created_at || new Date().toISOString(),
        updated_at: d.updated_at,
      }));

      setLocalArsipCache(mapped);
      return mapped;
    }
  } catch (err) {
    console.warn('[KinerjaArsip] Supabase fetch notice, using local cache:', err);
  }

  if (tahun) {
    return localItems.filter(i => i.tahun === tahun);
  }
  return localItems;
}

/**
 * Create new PK document archive in Supabase `kinerja_arsip_pk`
 */
export async function createKinerjaArsipPK(
  item: Omit<KinerjaArsipPK, 'id' | 'created_at' | 'updated_at'>
): Promise<{ success: boolean; data?: KinerjaArsipPK; error?: string }> {
  const newItem: KinerjaArsipPK = {
    ...item,
    id: `arsip-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  // 1. Local Optimistic Update
  const current = getLocalArsipCache();
  const updated = [newItem, ...current];
  setLocalArsipCache(updated);

  // 2. Supabase Insert
  try {
    const { data, error } = await supabase
      .from('kinerja_arsip_pk')
      .insert({
        judul_dokumen: newItem.judul_dokumen,
        nomor_dokumen: newItem.nomor_dokumen,
        tahun: newItem.tahun,
        kategori: newItem.kategori,
        file_url: newItem.file_url,
        file_size: newItem.file_size,
        uploaded_by: newItem.uploaded_by,
      })
      .select()
      .single();

    if (error) {
      console.warn('[KinerjaArsip] Supabase insert warning:', error.message);
      return { success: true, data: newItem };
    }

    if (data) {
      const serverItem: KinerjaArsipPK = {
        id: data.id,
        judul_dokumen: data.judul_dokumen,
        nomor_dokumen: data.nomor_dokumen,
        tahun: data.tahun,
        kategori: data.kategori,
        file_url: data.file_url,
        file_size: data.file_size,
        uploaded_by: data.uploaded_by,
        created_at: data.created_at,
        updated_at: data.updated_at,
      };
      setLocalArsipCache([serverItem, ...current.filter(i => i.id !== newItem.id)]);
      return { success: true, data: serverItem };
    }
  } catch (err: any) {
    console.warn('[KinerjaArsip] Supabase insert exception:', err);
  }

  return { success: true, data: newItem };
}

/**
 * Update existing PK document archive in Supabase `kinerja_arsip_pk`
 */
export async function updateKinerjaArsipPK(
  id: string,
  updates: Partial<KinerjaArsipPK>
): Promise<{ success: boolean; data?: KinerjaArsipPK; error?: string }> {
  // 1. Local update
  const current = getLocalArsipCache();
  let updatedItem: KinerjaArsipPK | null = null;
  const updatedList = current.map(i => {
    if (i.id === id) {
      updatedItem = { ...i, ...updates, updated_at: new Date().toISOString() };
      return updatedItem;
    }
    return i;
  });
  setLocalArsipCache(updatedList);

  // 2. Supabase update
  try {
    const { error } = await supabase
      .from('kinerja_arsip_pk')
      .update({
        ...(updates.judul_dokumen ? { judul_dokumen: updates.judul_dokumen } : {}),
        ...(updates.nomor_dokumen !== undefined ? { nomor_dokumen: updates.nomor_dokumen } : {}),
        ...(updates.tahun ? { tahun: updates.tahun } : {}),
        ...(updates.kategori ? { kategori: updates.kategori } : {}),
        ...(updates.file_url ? { file_url: updates.file_url } : {}),
        ...(updates.file_size ? { file_size: updates.file_size } : {}),
        ...(updates.uploaded_by ? { uploaded_by: updates.uploaded_by } : {}),
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (error) {
      console.warn('[KinerjaArsip] Supabase update warning:', error.message);
    }
  } catch (err: any) {
    console.warn('[KinerjaArsip] Supabase update exception:', err);
  }

  return { success: true, data: updatedItem || undefined };
}

/**
 * Delete PK document archive from Supabase `kinerja_arsip_pk` AND remove file from Storage bucket `kinerja-docs`
 */
export async function deleteKinerjaArsipPK(
  id: string,
  fileUrl?: string
): Promise<{ success: boolean; error?: string }> {
  // 1. Remove from local cache
  const current = getLocalArsipCache();
  setLocalArsipCache(current.filter(i => i.id !== id));

  // 2. Remove file from Supabase Storage bucket `kinerja-docs` if applicable
  if (fileUrl && fileUrl.includes('kinerja-docs/')) {
    try {
      const match = fileUrl.match(/kinerja-docs\/(.+)$/);
      if (match && match[1]) {
        const storagePath = decodeURIComponent(match[1].split('?')[0]);
        await supabase.storage.from('kinerja-docs').remove([storagePath]);
      }
    } catch (storageErr) {
      console.warn('[Storage] Could not remove file from bucket kinerja-docs:', storageErr);
    }
  }

  // 3. Delete row from Supabase table `kinerja_arsip_pk`
  try {
    const { error } = await supabase
      .from('kinerja_arsip_pk')
      .delete()
      .eq('id', id);

    if (error) {
      console.warn('[KinerjaArsip] Supabase delete warning:', error.message);
    }
  } catch (err: any) {
    console.warn('[KinerjaArsip] Supabase delete exception:', err);
  }

  return { success: true };
}

