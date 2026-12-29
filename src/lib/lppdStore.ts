import { supabase } from './db';

export interface IkkRecord {
  id: string;
  tahun: number;
  kategoriUrusan: string;
  urusan: string;
  triwulan: 'Triwulan I' | 'Triwulan II' | 'Triwulan III' | 'Triwulan IV';
  noIkk: string;
  namaIkk: string;
  param1Nama: string;
  param1Nilai: number;
  param2Nama: string;
  param2Nilai: number;
  capaianPercent: number;
  satuan: string;
  dataDukung: string;
  dataDukungUrl?: string;
  permasalahan: string;
  diperbarui: string;
  statusApip: 'DISETUJUI' | 'DALAM REVIEW' | 'DIAJUKAN REVIEW' | 'DIKEMBALIKAN' | 'DRAFT' | 'BELUM ISI DATA';
  opdPengampu?: string;
  opdId?: string;
  orderIndex?: number;
  hasExplicitTw?: boolean;
}

export interface PerformanceDoc {
  id: string;
  nama: string;
  status: string;
  dokumen: string;
  deskripsi: string;
  fileUrl?: string;
  fileSize?: string;
  fileType?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export const INITIAL_PERFORMANCE_DOC_STRUCTURE: PerformanceDoc[] = [
  { id: 'doc-1', nama: 'SURAT PERNYATAAN APIP', status: 'Belum Diunggah', dokumen: '', deskripsi: 'Surat Pernyataan Reviu APIP atas Laporan Penyelenggaraan Pemerintahan Daerah Kota Bontang' },
  { id: 'doc-2', nama: 'COVER', status: 'Belum Diunggah', dokumen: '', deskripsi: 'Sampul Resmi Dokumen LPPD Sekretariat Daerah Kota Bontang' },
  { id: 'doc-3', nama: 'DAFTAR ISI', status: 'Belum Diunggah', dokumen: '', deskripsi: 'Sistematika Penulisan & Daftar Tabel Bab I s.d Bab V LPPD' },
  { id: 'doc-4', nama: 'KATA PENGANTAR', status: 'Belum Diunggah', dokumen: '', deskripsi: 'Kata Pengantar Resmi Wali Kota Bontang' },
  { id: 'doc-5', nama: 'BAB I PENDAHULUAN', status: 'Belum Diunggah', dokumen: '', deskripsi: 'Gambaran Umum Wilayah, Demografi, Visi Misi, dan Strategi Pembangunan' },
  { id: 'doc-6', nama: 'BAB II CAPAIAN KINERJA PENYELENGGARAAN PEMERINTAHAN DAERAH', status: 'Belum Diunggah', dokumen: '', deskripsi: 'Evaluasi Capaian Indikator Kinerja Kunci (IKK) Makro & Mikro Per OPD' },
  { id: 'doc-7', nama: 'BAB III CAPAIAN KINERJA PELAKSANAAN TUGAS PEMBANTUAN', status: 'Belum Diunggah', dokumen: '', deskripsi: 'Capaian Penyelenggaraan Tugas Pembantuan Pemerintah Pusat & Provinsi' },
  { id: 'doc-8', nama: 'BAB IV PENERAPAN DAN PENCAPAIAN STANDAR PELAYANAN MINIMAL', status: 'Belum Diunggah', dokumen: '', deskripsi: 'Capaian Standard Pelayanan Minimum (SPM) 6 Bidang Pelayanan Dasar' },
  { id: 'doc-9', nama: 'BAB V PENUTUP', status: 'Belum Diunggah', dokumen: '', deskripsi: 'Kesimpulan, Evaluasi Dini, & Rekomendasi Tindak Lanjut Tahun Mendatang' },
  { id: 'doc-10', nama: 'LAMPIRAN-LAMPIRAN', status: 'Belum Diunggah', dokumen: '', deskripsi: 'Lampiran Matriks IKK, Data Statistik Sektoral, dan SK Wali Kota' }
];

export interface MacroIndicatorItem {
  id: string;
  key: 'ipm' | 'miskin' | 'tpt' | 'ekonomi' | 'pdrb' | 'gini';
  title: string;
  unit: string;
  trend: string;
  data: { year: string; val: number }[];
}

export const INITIAL_MACRO_INDICATORS: Record<string, MacroIndicatorItem> = {
  ipm: {
    id: 'ipm',
    key: 'ipm',
    title: '1. IPM (Indeks Pembangunan Manusia)',
    unit: 'Indeks',
    trend: '',
    data: []
  },
  miskin: {
    id: 'miskin',
    key: 'miskin',
    title: '2. Persentase Penduduk Miskin',
    unit: '%',
    trend: '',
    data: []
  },
  tpt: {
    id: 'tpt',
    key: 'tpt',
    title: '3. Pengangguran Terbuka (TPT)',
    unit: '%',
    trend: '',
    data: []
  },
  ekonomi: {
    id: 'ekonomi',
    key: 'ekonomi',
    title: '4. Pertumbuhan Ekonomi',
    unit: '%',
    trend: '',
    data: []
  },
  pdrb: {
    id: 'pdrb',
    key: 'pdrb',
    title: '5. PDRB per Kapita ADHB',
    unit: 'Rp Juta',
    trend: '',
    data: []
  },
  gini: {
    id: 'gini',
    key: 'gini',
    title: '6. Gini Ratio (Rasio Ketimpangan)',
    unit: 'Indeks',
    trend: '',
    data: []
  }
};

/**
 * Normalizes and heals IKK record OPD mapping.
 * Strictly guarantees that No. 1.d.1 - 1.d.4 and Urusan "Perumahan Rakyat dan Kawasan Permukiman"
 * are bound to DPKPP ('dpkpp'), NEVER DPKP ('dpkp').
 */
export function normalizeIkkOpd(item: IkkRecord): IkkRecord {
  if (!item) return item;
  const noIkk = (item.noIkk || '').trim().toLowerCase();
  const urusan = (item.urusan || '').trim().toLowerCase();
  const currentOpd = (item.opdPengampu || '').trim();
  const currentOpdLower = currentOpd.toLowerCase();
  const currentOpdId = (item.opdId || '').trim().toLowerCase();

  // Rule 1: Urusan Perumahan Rakyat & Kawasan Permukiman (No. 1.d.1 - 1.d.4) -> DPKPP
  const isPerumahan = 
    urusan.includes('perumahan') || 
    urusan.includes('permukiman') || 
    noIkk.startsWith('1.d.') || 
    noIkk === '1.d' ||
    noIkk.startsWith('1.d') ||
    noIkk.startsWith('1.04');

  if (isPerumahan) {
    return {
      ...item,
      opdId: 'dpkpp',
      opdPengampu: 'Dinas Perumahan, Kawasan Permukiman dan Pertanahan (DPKPP)'
    };
  }

  // Rule 2: Urusan Perpustakaan atau Kearsipan -> DPKP
  const isPerpustakaan = urusan.includes('perpustakaan') || urusan.includes('kearsipan');
  if (isPerpustakaan) {
    return {
      ...item,
      opdId: 'dpkp',
      opdPengampu: 'Dinas Perpustakaan dan Kearsipan (DPKP)'
    };
  }

  // Preserve existing opdId if present
  let resolvedId = currentOpdId;
  if (!resolvedId) {
    if (currentOpdLower.includes('(dpkpp)') || currentOpdLower.endsWith('dpkpp') || currentOpdLower === 'dpkpp') {
      resolvedId = 'dpkpp';
    } else if (
      (currentOpdLower.includes('(dpkp)') || currentOpdLower.endsWith('dpkp') || currentOpdLower === 'dpkp') &&
      !currentOpdLower.includes('dpkpp')
    ) {
      resolvedId = 'dpkp';
    }
  }

  return {
    ...item,
    opdId: resolvedId || undefined
  };
}

/**
 * Strict exact match helper for checking if an IKK belongs to an OPD.
 * PREVENTS substring collisions (e.g., 'DPKPP' contains 'DPKP').
 * 
 * Rules:
 * 1. Strict equality on opdId ('dpkpp' !== 'dpkp')
 * 2. Special guard: Urusan Perumahan / No 1.d.* ONLY matches 'dpkpp', NEVER 'dpkp'.
 * 3. Strict equality on exact nomenclature name
 * 4. Strict equality on acronym / code extracted inside parentheses (e.g. '(DPKP)' !== '(DPKPP)')
 * 5. Word-boundary exact token match on code (\bDPKP\b does NOT match 'DPKPP')
 */
export function isIkkMatchingOpd(
  item: IkkRecord, 
  targetOpd: { id: string; code: string; name: string }
): boolean {
  if (!item || !targetOpd) return false;

  const targetId = targetOpd.id.toLowerCase().trim();
  const targetCode = targetOpd.code.toUpperCase().trim();
  const targetName = targetOpd.name.toLowerCase().trim();

  // Normalize item first to resolve any ambiguities
  const normItem = normalizeIkkOpd(item);

  // 1. Direct opdId exact match
  if (normItem.opdId) {
    return normItem.opdId.toLowerCase().trim() === targetId;
  }

  // 2. Special guard for DPKP vs DPKPP
  const itemNoIkk = (normItem.noIkk || '').trim().toLowerCase();
  const itemUrusan = (normItem.urusan || '').trim().toLowerCase();
  const isPerumahan = itemUrusan.includes('perumahan') || itemUrusan.includes('permukiman') || itemNoIkk.startsWith('1.d.') || itemNoIkk.startsWith('1.d');

  if (targetId === 'dpkp' && isPerumahan) {
    return false; // Perumahan NEVER belongs to DPKP
  }
  if (targetId === 'dpkpp' && isPerumahan) {
    return true; // Perumahan ALWAYS belongs to DPKPP
  }

  const rawOpd = (normItem.opdPengampu || '').trim();
  if (!rawOpd) return false;
  const rawOpdLower = rawOpd.toLowerCase();

  // 3. Exact full name match
  if (rawOpdLower === targetName) {
    return true;
  }

  // 4. Exact code match (e.g., item.opdPengampu === 'DPKP' or 'DPKPP')
  if (rawOpd.toUpperCase() === targetCode) {
    return true;
  }

  // 5. Extract acronym from parentheses, e.g. "Dinas Perpustakaan dan Kearsipan (DPKP)" -> "DPKP"
  const matchParen = rawOpd.match(/\(([^)]+)\)/);
  if (matchParen && matchParen[1]) {
    const extractedCode = matchParen[1].trim().toUpperCase();
    if (extractedCode === targetCode) {
      return true;
    }
    // If the record has an explicit acronym in parentheses that does NOT match targetCode, do not cross-match
    if (extractedCode === 'DPKPP' && targetCode === 'DPKP') return false;
    if (extractedCode === 'DPKP' && targetCode === 'DPKPP') return false;
  }

  // 6. Word-boundary exact token match on code
  const codeRegex = new RegExp(`\\b${targetCode}\\b`, 'i');
  if (codeRegex.test(rawOpd)) {
    // If target is DPKP, make sure it's not actually DPKPP
    if (targetCode === 'DPKP' && /\bDPKPP\b/i.test(rawOpd)) {
      return false;
    }
    return true;
  }

  // 7. Word-boundary exact token match on id / slug
  const idRegex = new RegExp(`\\b${targetId}\\b`, 'i');
  if (idRegex.test(rawOpdLower)) {
    if (targetId === 'dpkp' && /\bdpkpp\b/i.test(rawOpdLower)) {
      return false;
    }
    return true;
  }

  return false;
}

export function normalizeTriwulan(raw?: any): 'Triwulan I' | 'Triwulan II' | 'Triwulan III' | 'Triwulan IV' {
  if (!raw) return 'Triwulan I';
  const s = String(raw).trim().toUpperCase();
  if (s.includes('IV') || s.includes('TW4') || s.includes('TW 4') || s.includes('TRIWULAN 4') || s.includes('TRIWULAN IV') || s.endsWith('4')) {
    return 'Triwulan IV';
  }
  if (s.includes('III') || s.includes('TW3') || s.includes('TW 3') || s.includes('TRIWULAN 3') || s.includes('TRIWULAN III') || s.endsWith('3')) {
    return 'Triwulan III';
  }
  if (s.includes('II') || s.includes('TW2') || s.includes('TW 2') || s.includes('TRIWULAN 2') || s.includes('TRIWULAN II') || s.endsWith('2')) {
    return 'Triwulan II';
  }
  if (s.includes('I') || s.includes('TW1') || s.includes('TW 1') || s.includes('TRIWULAN 1') || s.includes('TRIWULAN I') || s.endsWith('1')) {
    return 'Triwulan I';
  }
  return 'Triwulan I';
}

export async function fetchLppdDataFromSupabase(): Promise<{
  ikk: IkkRecord[];
  macro: Record<string, MacroIndicatorItem>;
}> {
  try {
    const { data, error } = await supabase
      .from('otda_lppd_records')
      .select('*');

    if (error) {
      console.warn('Supabase fetch otda_lppd_records notice:', error.message);
      return { ikk: [], macro: INITIAL_MACRO_INDICATORS };
    }

    if (data && Array.isArray(data)) {
      const ikkRows: IkkRecord[] = [];
      let loadedMacro: Record<string, MacroIndicatorItem> = { ...INITIAL_MACRO_INDICATORS };

      data.forEach((row: any) => {
        if (row.record_type === 'MACRO' && row.details?.macroData) {
          loadedMacro = { ...loadedMacro, ...row.details.macroData };
        } else if (row.record_type === 'IKK' || !row.record_type) {
          const det = row.details || {};
          let parsedTw: 'Triwulan I' | 'Triwulan II' | 'Triwulan III' | 'Triwulan IV' = 'Triwulan I';

          if (det.triwulan) {
            parsedTw = normalizeTriwulan(det.triwulan);
          } else if (row.triwulan) {
            parsedTw = normalizeTriwulan(row.triwulan);
          } else if (row.id) {
            if (row.id.includes('TriwulanIV') || row.id.includes('TW4')) parsedTw = 'Triwulan IV';
            else if (row.id.includes('TriwulanIII') || row.id.includes('TW3')) parsedTw = 'Triwulan III';
            else if (row.id.includes('TriwulanII') || row.id.includes('TW2')) parsedTw = 'Triwulan II';
            else if (row.id.includes('TriwulanI') || row.id.includes('TW1')) parsedTw = 'Triwulan I';
          }

          const rawRecord: IkkRecord = {
            id: row.id,
            tahun: det.tahun || (row.tahun ? Number(row.tahun) : 2026),
            kategoriUrusan: det.kategoriUrusan || row.kategori_urusan || 'Urusan Pemerintahan Wajib Berkaitan Pelayanan Dasar',
            urusan: row.urusan || det.urusan || '',
            triwulan: parsedTw,
            noIkk: row.kode || det.noIkk || row.nama,
            namaIkk: row.nama || det.namaIkk || '',
            param1Nama: det.param1Nama || '',
            param1Nilai: det.param1Nilai ?? 0,
            param2Nama: det.param2Nama || '',
            param2Nilai: det.param2Nilai ?? 1,
            capaianPercent: row.realisasi_2026 ?? det.capaianPercent ?? 0,
            satuan: row.satuan || det.satuan || '%',
            dataDukung: det.dataDukung || '',
            dataDukungUrl: det.dataDukungUrl || '',
            permasalahan: det.permasalahan || '',
            diperbarui: det.diperbarui || new Date().toISOString().split('T')[0],
            statusApip: det.statusApip || 'DRAFT',
            opdPengampu: row.opd_pengampu || det.opdPengampu || '',
            opdId: det.opdId || row.opd_id || undefined,
            orderIndex: det.orderIndex
          };

          ikkRows.push(normalizeIkkOpd(rawRecord));
        }
      });

      return { 
        ikk: ikkRows, 
        macro: loadedMacro 
      };
    }
    return { ikk: [], macro: INITIAL_MACRO_INDICATORS };
  } catch (err) {
    console.error('Error fetching LPPD records from Supabase:', err);
    return { ikk: [], macro: INITIAL_MACRO_INDICATORS };
  }
}

// Catatan: bucket 'otda_lppd_files' dan 'otda_documents' sudah tidak public,
// jadi fungsi ini sekarang async dan memakai signed URL (bukan getPublicUrl,
// yang tidak lagi memberi akses nyata pada bucket privat).
export const getValidFileUrl = async (rawUrlOrPath: string): Promise<string> => {
  if (!rawUrlOrPath) return '';
  if (
    rawUrlOrPath.startsWith('http://') || 
    rawUrlOrPath.startsWith('https://') || 
    rawUrlOrPath.startsWith('blob:') || 
    rawUrlOrPath.startsWith('data:')
  ) {
    return rawUrlOrPath;
  }
  const SIGNED_URL_TTL = 900; // 15 menit

  // Jika path bucket disimpan relatif
  const { data } = await supabase.storage
    .from('otda_lppd_files')
    .createSignedUrl(rawUrlOrPath, SIGNED_URL_TTL);
  if (data?.signedUrl) return data.signedUrl;

  const { data: otdaData } = await supabase.storage
    .from('otda_documents')
    .createSignedUrl(rawUrlOrPath, SIGNED_URL_TTL);
  return otdaData?.signedUrl || rawUrlOrPath;
};

export async function saveIkkRecordToSupabase(rec: IkkRecord): Promise<{ success: boolean; error?: string }> {
  try {
    const normalized = normalizeIkkOpd(rec);
    const payload = {
      id: normalized.id,
      record_type: 'IKK',
      nama: normalized.namaIkk,
      kode: normalized.noIkk,
      urusan: normalized.urusan,
      opd_pengampu: normalized.opdPengampu,
      rumus: `${normalized.param1Nama} / ${normalized.param2Nama}`,
      definisi: normalized.namaIkk,
      target_2026: normalized.param2Nilai,
      realisasi_2026: normalized.capaianPercent,
      satuan: normalized.satuan,
      status_validasi: normalized.statusApip === 'DISETUJUI' ? 'Terverifikasi' : 'Proses Verifikasi',
      details: {
        ...normalized,
        opdId: normalized.opdId
      },
      updated_at: new Date().toISOString()
    };

    const { error } = await supabase
      .from('otda_lppd_records')
      .upsert(payload, { onConflict: 'id' });

    if (error) {
      console.error('[LPPD Supabase Upsert IKK Error]:', error.message, error);
      const isRlsError = error.message?.toLowerCase().includes('row-level security') || error.message?.toLowerCase().includes('permission denied');
      const userMessage = isRlsError
        ? 'Anda tidak memiliki hak akses (RLS) untuk memodifikasi capaian IKK ini.'
        : error.message;
      return { success: false, error: userMessage };
    }
    return { success: true };
  } catch (err: any) {
    console.error('[LPPD Supabase Save IKK Exception]:', err);
    return { success: false, error: err?.message || 'Gagal menyimpan ke Supabase' };
  }
}

export async function batchUpsertIkkRecordsToSupabase(records: IkkRecord[]): Promise<{ success: boolean; error?: string }> {
  try {
    if (!records || records.length === 0) return { success: true };

    const payloads = records.map(r => normalizeIkkOpd(r)).map(rec => ({
      id: rec.id,
      record_type: 'IKK',
      nama: rec.namaIkk,
      kode: rec.noIkk,
      urusan: rec.urusan,
      opd_pengampu: rec.opdPengampu,
      rumus: `${rec.param1Nama} / ${rec.param2Nama}`,
      definisi: rec.namaIkk,
      target_2026: rec.param2Nilai,
      realisasi_2026: rec.capaianPercent,
      satuan: rec.satuan,
      status_validasi: rec.statusApip === 'DISETUJUI' ? 'Terverifikasi' : 'Proses Verifikasi',
      details: {
        ...rec,
        opdId: rec.opdId
      },
      updated_at: new Date().toISOString()
    }));

    const errors: string[] = [];

    for (let i = 0; i < payloads.length; i += 30) {
      const chunk = payloads.slice(i, i + 30);
      const { error } = await supabase
        .from('otda_lppd_records')
        .upsert(chunk, { onConflict: 'id' });

      if (error) {
        console.error('[Batch Upsert IKK Chunk Error]:', error.message, error);
        const isRlsError = error.message?.toLowerCase().includes('row-level security') || error.message?.toLowerCase().includes('permission denied');
        const userMessage = isRlsError
          ? 'Anda tidak memiliki hak akses (RLS) untuk memodifikasi capaian IKK ini.'
          : error.message;
        errors.push(userMessage);
      }
    }

    if (errors.length > 0) {
      const uniqueErrors = Array.from(new Set(errors));
      return { 
        success: false, 
        error: uniqueErrors.join('; ') 
      };
    }

    return { success: true };
  } catch (err: any) {
    console.error('[Batch Upsert IKK Exception]:', err);
    return { success: false, error: err?.message || 'Gagal menyimpan batch ke Supabase' };
  }
}

export async function deleteIkkRecordFromSupabase(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from('otda_lppd_records')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('[LPPD Supabase Delete IKK Error]:', error.message, error);
      const isRlsError = error.message?.toLowerCase().includes('row-level security') || error.message?.toLowerCase().includes('permission denied');
      const userMessage = isRlsError
        ? 'Anda tidak memiliki hak akses (RLS) untuk menghapus capaian IKK ini.'
        : error.message;
      return { success: false, error: userMessage };
    }
    return { success: true };
  } catch (err: any) {
    console.error('[LPPD Supabase Delete IKK Exception]:', err);
    return { success: false, error: err?.message || 'Gagal menghapus dari Supabase' };
  }
}

export async function savePerformanceDocsToSupabase(year: number, docs: PerformanceDoc[]): Promise<{ success: boolean; error?: string }> {
  try {
    const payload = {
      id: `otda_performance_docs_${year}`,
      record_type: 'DOCUMENT',
      nama: `Dokumen Muatan Kinerja LPPD ${year}`,
      kode: `DOC-${year}`,
      urusan: 'Dokumen Kinerja',
      opd_pengampu: 'Sekretariat Daerah Kota Bontang',
      details: {
        year,
        documents: docs
      },
      updated_at: new Date().toISOString()
    };

    const { error } = await supabase
      .from('otda_lppd_records')
      .upsert(payload, { onConflict: 'id' });

    if (error) {
      console.error('[LPPD Supabase Upsert Docs Error]:', error.message, error);
      return { success: false, error: error.message };
    }
    return { success: true };
  } catch (err: any) {
    console.error('[LPPD Supabase Save Docs Exception]:', err);
    return { success: false, error: err?.message || 'Gagal menyimpan dokumen ke Supabase' };
  }
}

export async function fetchPerformanceDocsFromSupabase(year: number): Promise<PerformanceDoc[] | null> {
  try {
    const { data, error } = await supabase
      .from('otda_lppd_records')
      .select('*')
      .eq('id', `otda_performance_docs_${year}`)
      .single();

    if (error || !data) return null;
    if (data.details && Array.isArray(data.details.documents)) {
      return data.details.documents as PerformanceDoc[];
    }
    return null;
  } catch {
    return null;
  }
}

export async function saveMacroIndicatorsToSupabase(macros: Record<string, MacroIndicatorItem>): Promise<{ success: boolean; error?: string }> {
  try {
    const payload = {
      id: 'otda_macro_summary',
      record_type: 'MACRO',
      nama: 'Indikator Makro LPPD Kota Bontang',
      kode: 'MACRO-01',
      urusan: 'Makro',
      opd_pengampu: 'SETDA Kota Bontang',
      details: {
        macroData: macros
      },
      updated_at: new Date().toISOString()
    };

    const { error } = await supabase
      .from('otda_lppd_records')
      .upsert(payload, { onConflict: 'id' });

    if (error) {
      console.error('[LPPD Supabase Upsert Macro Error]:', error.message, error);
      const isRlsError = error.message?.toLowerCase().includes('row-level security') || error.message?.toLowerCase().includes('permission denied');
      const userMessage = isRlsError
        ? 'Anda tidak memiliki hak akses (RLS) untuk memodifikasi indikator makro ini.'
        : error.message;
      return { success: false, error: userMessage };
    }
    return { success: true };
  } catch (err: any) {
    console.error('[LPPD Supabase Save Macro Exception]:', err);
    return { success: false, error: err?.message || 'Gagal menyimpan ke Supabase' };
  }
}


