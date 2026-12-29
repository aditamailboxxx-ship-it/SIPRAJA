'use client';

import React, { useRef } from 'react';
import { Printer, X, FileText, CheckCircle2 } from 'lucide-react';
import {
  MonografiRecord,
  RiwayatJabatanItem,
  DEFAULT_PEJABAT_BONTANG,
  createDefaultMonografiRecord
} from '@/lib/monografiStore';

// Helper to normalize data with ZERO hardcoded/dummy values
export const normalizeMonografiData = (rec?: MonografiRecord | any) => {
  if (!rec) return {} as any;

  const totalLaki = rec.penduduk_laki ?? rec.jumlah_penduduk?.laki_laki ?? 0;
  const totalPerem = rec.penduduk_perempuan ?? rec.jumlah_penduduk?.perempuan ?? 0;
  const totalPend = rec.total_penduduk ?? (totalLaki + totalPerem);
  const luas = rec.luas_wilayah ?? 0;
  const totalKK = rec.total_kk ?? rec.jumlah_penduduk?.jumlah_kk ?? 0;

  const lurahObj = rec.lurah || {};
  const seklurObj = rec.sekretaris_lurah || {};

  const pns = rec.mata_pencaharian?.pns ?? rec.pekerjaan?.pns ?? 0;
  const tni_polri = rec.mata_pencaharian?.tni_polri ?? rec.pekerjaan?.tni_polri ?? 0;
  const swasta = rec.mata_pencaharian?.swasta ?? rec.pekerjaan?.swasta ?? 0;
  const pedagang = rec.mata_pencaharian?.pedagang ?? rec.pekerjaan?.wiraswasta ?? 0;
  const petani = rec.mata_pencaharian?.petani ?? rec.pekerjaan?.tani ?? 0;
  const nelayan = rec.mata_pencaharian?.nelayan ?? rec.pekerjaan?.nelayan ?? 0;
  const tukang = rec.mata_pencaharian?.tukang ?? rec.pekerjaan?.pertukangan ?? 0;
  const buruh = rec.mata_pencaharian?.buruh ?? rec.pekerjaan?.buruh_tani ?? 0;
  const pensiun = rec.mata_pencaharian?.pensiun ?? rec.pekerjaan?.pensiunan ?? 0;
  const jasa = rec.mata_pencaharian?.jasa ?? rec.pekerjaan?.jasa ?? 0;

  const tk = rec.pendidikan?.tk ?? rec.tingkat_pendidikan?.umum?.tk ?? 0;
  const sd = rec.pendidikan?.sd ?? rec.tingkat_pendidikan?.umum?.sd ?? 0;
  const smp = rec.pendidikan?.smp ?? rec.tingkat_pendidikan?.umum?.smp ?? 0;
  const sma = rec.pendidikan?.sma ?? rec.tingkat_pendidikan?.umum?.sma ?? 0;
  const diploma = rec.pendidikan?.diploma ?? rec.tingkat_pendidikan?.umum?.d1_d3 ?? 0;
  const s1 = rec.pendidikan?.s1 ?? rec.tingkat_pendidikan?.umum?.sarjana ?? 0;
  const s2 = rec.pendidikan?.s2 ?? rec.tingkat_pendidikan?.umum?.pascasarjana ?? 0;

  const pesantren = rec.pendidikan?.pesantren ?? rec.tingkat_pendidikan?.khusus?.pesantren ?? 0;
  const keagamaan = rec.pendidikan?.keagamaan ?? rec.tingkat_pendidikan?.khusus?.keagamaan ?? 0;
  const slb = rec.pendidikan?.slb ?? rec.tingkat_pendidikan?.khusus?.slb ?? 0;
  const kursus = rec.pendidikan?.kursus ?? rec.tingkat_pendidikan?.khusus?.kursus_keterampilan ?? 0;

  const sp = rec.sarana_prasarana || {};
  const saranaKantor = rec.sarana?.kantor || sp.kesehatan_pemerintahan?.kantor_kelurahan || '';
  const saranaPuskesmas = rec.sarana?.puskesmas ?? sp.kesehatan_pemerintahan?.puskesmas ?? 0;
  const saranaPosyandu = rec.sarana?.posyandu ?? sp.kesehatan_pemerintahan?.posyandu ?? 0;
  const saranaPoliklinik = rec.sarana?.poliklinik ?? sp.kesehatan_pemerintahan?.poliklinik ?? 0;

  const saranaPaud = rec.sarana?.paud ?? sp.gedung_sekolah?.paud ?? 0;
  const saranaTk = rec.sarana?.tk ?? sp.gedung_sekolah?.tk ?? 0;
  const saranaSd = rec.sarana?.sd ?? sp.gedung_sekolah?.sd ?? 0;
  const saranaSmp = rec.sarana?.smp ?? sp.gedung_sekolah?.smp ?? 0;
  const saranaSma = rec.sarana?.sma ?? sp.gedung_sekolah?.sma ?? 0;
  const saranaPt = rec.sarana?.pt ?? sp.gedung_sekolah?.perguruan_tinggi ?? 0;

  const saranaMasjid = rec.sarana?.masjid ?? sp.sarana_ibadah?.masjid ?? rec.sarana_ibadah?.masjid ?? 0;
  const saranaMushola = rec.sarana?.mushola ?? sp.sarana_ibadah?.mushola ?? rec.sarana_ibadah?.mushola ?? 0;
  const saranaGereja = rec.sarana?.gereja ?? sp.sarana_ibadah?.gereja ?? rec.sarana_ibadah?.gereja ?? 0;
  const saranaPura = rec.sarana?.pura ?? sp.sarana_ibadah?.pura ?? rec.sarana_ibadah?.pura ?? 0;
  const saranaVihara = rec.sarana?.vihara ?? sp.sarana_ibadah?.vihara ?? rec.sarana_ibadah?.vihara ?? 0;
  const saranaKlenteng = rec.sarana?.klenteng ?? sp.sarana_ibadah?.klenteng ?? rec.sarana_ibadah?.klenteng ?? 0;

  const saranaOlahraga = rec.sarana?.olahraga ?? sp.prasarana_umum?.olahraga ?? rec.prasarana_umum?.olahraga ?? 0;
  const saranaSeni = rec.sarana?.seni ?? sp.prasarana_umum?.kesenian_budaya ?? rec.prasarana_umum?.kesenian_budaya ?? 0;
  const saranaGedung = rec.sarana?.gedung ?? sp.prasarana_umum?.balai_pertemuan ?? rec.prasarana_umum?.balai_pertemuan ?? 0;

  const gol1 = rec.golongan_1 ?? rec.jumlah_pegawai?.gol_1 ?? 0;
  const gol2 = rec.golongan_2 ?? rec.jumlah_pegawai?.gol_2 ?? 0;
  const gol3 = rec.golongan_3 ?? rec.jumlah_pegawai?.gol_3 ?? 0;
  const gol4 = rec.golongan_4 ?? rec.jumlah_pegawai?.gol_4 ?? 0;
  const totalAsn = rec.total_asn ?? (gol1 + gol2 + gol3 + gol4);

  const kasusPencurian = rec.kasus_pencurian ?? rec.kejadian_kriminal?.pencurian ?? 0;
  const kasusAsusila = rec.kasus_asusila ?? rec.kejadian_kriminal?.pemerkosaan ?? 0;
  const kasusRemaja = rec.kasus_remaja ?? rec.kejadian_kriminal?.kenakalan_remaja ?? 0;
  const kasusPembunuhan = rec.kasus_pembunuhan ?? rec.kejadian_kriminal?.pembunuhan ?? 0;
  const kasusPerampokan = rec.kasus_perampokan ?? rec.kejadian_kriminal?.perampokan ?? 0;
  const kasusPenipuan = rec.kasus_penipuan ?? rec.kejadian_kriminal?.penipuan ?? 0;
  const totalKriminal = rec.total_kriminalitas ?? (kasusPencurian + kasusAsusila + kasusRemaja + kasusPembunuhan + kasusPerampokan + kasusPenipuan);

  // Parsing Urusan
  let urusanWajibBidang = rec.urusan_wajib_bidang || [];
  let urusanWajibList = rec.urusan_wajib_list || [];
  if (urusanWajibList.length === 0 && rec.urusan_wajib && Array.isArray(rec.urusan_wajib)) {
    const bSet = new Set<string>();
    rec.urusan_wajib.forEach((item: any) => {
      if (typeof item === 'string') {
        const clean = item.replace(/^Wajib::/i, '').trim();
        if (clean) {
          const parts = clean.split(/;:+|;/g);
          parts.forEach((p) => {
            const sub = p.trim();
            if (sub) {
              const colonIdx = sub.indexOf(':');
              if (colonIdx > -1) {
                const b = sub.substring(0, colonIdx).trim();
                const u = sub.substring(colonIdx + 1).trim();
                if (b) bSet.add(b);
                if (u) urusanWajibList.push(u);
                else urusanWajibList.push(sub);
              } else {
                urusanWajibList.push(sub);
              }
            }
          });
        }
      } else if (item && typeof item === 'object') {
        if (item.bidang) bSet.add(item.bidang.trim());
        if (item.urusan) urusanWajibList.push(item.urusan.trim());
      }
    });
    urusanWajibBidang = Array.from(bSet);
  }

  let urusanPilihanBidang = rec.urusan_pilihan_bidang || [];
  let urusanPilihanList = rec.urusan_pilihan_list || [];
  if (urusanPilihanList.length === 0 && rec.urusan_pilihan && Array.isArray(rec.urusan_pilihan)) {
    const bSet = new Set<string>();
    rec.urusan_pilihan.forEach((item: any) => {
      if (typeof item === 'string') {
        const clean = item.replace(/^Pilihan::/i, '').trim();
        if (clean) {
          const parts = clean.split(/;:+|;/g);
          parts.forEach((p) => {
            const sub = p.trim();
            if (sub) {
              const colonIdx = sub.indexOf(':');
              if (colonIdx > -1) {
                const b = sub.substring(0, colonIdx).trim();
                const u = sub.substring(colonIdx + 1).trim();
                if (b) bSet.add(b);
                if (u) urusanPilihanList.push(u);
                else urusanPilihanList.push(sub);
              } else {
                urusanPilihanList.push(sub);
              }
            }
          });
        }
      } else if (item && typeof item === 'object') {
        if (item.bidang) bSet.add(item.bidang.trim());
        if (item.urusan) urusanPilihanList.push(item.urusan.trim());
      }
    });
    urusanPilihanBidang = Array.from(bSet);
  }

  const mapProg = (p: any) => ({
    nama: p?.nama || p?.nama_program || '',
    anggaran: typeof (p?.anggaran ?? p?.besar_anggaran) === 'number'
      ? `Rp ${(p?.anggaran ?? p?.besar_anggaran).toLocaleString('id-ID')},-`
      : (p?.anggaran ?? p?.besar_anggaran) || 'Rp 0,-'
  });

  const progPusat = (rec.program_pusat || []).map(mapProg).filter((p: any) => p.nama);
  const progProvinsi = (rec.program_provinsi || []).map(mapProg).filter((p: any) => p.nama);
  const progKota = (rec.program_kota || []).map(mapProg).filter((p: any) => p.nama);

    // Parsing LKK Lainnya / Lembaga Kemasyarakatan Lainnya
    const rawLkkLainnya = 
      rec.lkk_lainnya || 
      rec.lkk_lainnya_list || 
      rec.lembaga_kemasyarakatan_lainnya || 
      rec.lembaga_lainnya || 
      rec.other_institutions || 
      (Array.isArray(rec.details?.lkk_lainnya) ? rec.details.lkk_lainnya : []) || 
      (Array.isArray(rec.details?.lembaga_lainnya) ? rec.details.lembaga_lainnya : []) || 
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

    return {
      ...rec,
      kecamatan_induk: rec.kecamatan_induk || rec.kecamatan || '',
      nama_kelurahan: rec.nama_kelurahan || '',
      semester: rec.semester || rec.periode_semester || 'I',
      tahun: rec.tahun || rec.tahun_anggaran || new Date().getFullYear(),
      kode_wilayah: rec.kode_wilayah || '',
      kode_pos: rec.kode_pos || '',
      tipologi: rec.tipologi || rec.tipologi_kelurahan || '',
      luas_wilayah: luas,
      batas_utara: rec.batas_utara || rec.batas_wilayah?.utara || '',
      batas_selatan: rec.batas_selatan || rec.batas_wilayah?.selatan || '',
      batas_timur: rec.batas_timur || rec.batas_wilayah?.timur || '',
      batas_barat: rec.batas_barat || rec.batas_wilayah?.barat || '',
      jarak_kecamatan: rec.jarak_kecamatan ?? rec.orbitrasi?.jarak_ke_kecamatan ?? 0,
      jarak_kota: rec.jarak_kota ?? rec.orbitrasi?.jarak_ke_kota ?? 0,
      jarak_provinsi: rec.jarak_provinsi ?? rec.orbitrasi?.jarak_ke_provinsi ?? 0,
      jarak_kab: rec.jarak_kab ?? rec.orbitrasi?.jarak_ke_kabupaten ?? 0,
      tahun_pembentukan: rec.tahun_pembentukan || '',
      dasar_hukum: rec.dasar_hukum || '',
      total_penduduk: totalPend,
      penduduk_laki: totalLaki,
      penduduk_perempuan: totalPerem,
      total_kk: totalKK,
      kepadatan: rec.kepadatan || (luas && totalPend ? `${(totalPend / luas).toFixed(2)} Jiwa/Ha` : '-'),
      usia_anak: rec.usia_anak ?? rec.jumlah_penduduk?.usia_0_15 ?? 0,
      usia_produktif: rec.usia_produktif ?? rec.jumlah_penduduk?.usia_15_65 ?? 0,
      usia_lansia: rec.usia_lansia ?? rec.jumlah_penduduk?.usia_diatas_66 ?? 0,
      mata_pencaharian: {
        pns, tni_polri, swasta, pedagang, petani, nelayan, tukang, buruh, pensiun, jasa
      },
      pendidikan: {
        tk, sd, smp, sma, diploma, s1, s2, pesantren, keagamaan, slb, kursus
      },
      penduduk_miskin: rec.penduduk_miskin ?? rec.jumlah_penduduk_miskin ?? 0,
      umk: rec.umk || (rec.umr_kota ? `Rp ${Number(rec.umr_kota).toLocaleString('id-ID')},-` : ''),
      sarana: {
        kantor: saranaKantor,
        puskesmas: saranaPuskesmas,
        posyandu: saranaPosyandu,
        poliklinik: saranaPoliklinik,
        paud: saranaPaud,
        tk: saranaTk,
        sd: saranaSd,
        smp: saranaSmp,
        sma: saranaSma,
        pt: saranaPt,
        masjid: saranaMasjid,
        mushola: saranaMushola,
        gereja: saranaGereja,
        pura: saranaPura,
        vihara: saranaVihara,
        klenteng: saranaKlenteng,
        olahraga: saranaOlahraga,
        seni: saranaSeni,
        gedung: saranaGedung
      },
      nama_lurah: rec.nama_lurah || lurahObj.nama || '',
      nip_lurah: rec.nip_lurah || lurahObj.nip || '',
      pangkat_lurah: rec.pangkat_lurah || lurahObj.pangkat || '',
      pendidikan_lurah: rec.pendidikan_lurah || lurahObj.pendidikan || '',
      tmt_lurah: rec.tmt_lurah || rec.lurah_tmt || lurahObj.tmt || '',
      riwayat_jabatan_lurah: rec.riwayat_jabatan_lurah || rec.lurah_career_history || lurahObj.riwayat_jabatan_list || [],
      nama_seklur: rec.nama_seklur || seklurObj.nama || '',
      nip_seklur: rec.nip_seklur || seklurObj.nip || '',
      pangkat_seklur: rec.pangkat_seklur || seklurObj.pangkat || '',
      pendidikan_seklur: rec.pendidikan_seklur || seklurObj.pendidikan || '',
      tmt_seklur: rec.tmt_seklur || rec.seklur_tmt || seklurObj.tmt || '',
      riwayat_jabatan_seklur: rec.riwayat_jabatan_seklur || rec.sekretaris_career_history || seklurObj.riwayat_jabatan_list || [],
      golongan_1: gol1,
      golongan_2: gol2,
      golongan_3: gol3,
      golongan_4: gol4,
      total_asn: totalAsn,
      urusan_wajib_bidang: urusanWajibBidang,
      urusan_wajib_list: urusanWajibList,
      urusan_pilihan_bidang: urusanPilihanBidang,
      urusan_pilihan_list: urusanPilihanList,
      program_pusat: progPusat,
      program_provinsi: progProvinsi,
      program_kota: progKota,
      alokasi_apbd: rec.alokasi_apbd || (rec.anggaran_apbd_kota ? `Rp ${Number(rec.anggaran_apbd_kota).toLocaleString('id-ID')},-` : 'Rp 0,-'),
      skpd_pengampu: rec.skpd_pengampu || rec.skpd || '',
      bankeu_pusat: rec.bankeu_pusat || (rec.bantuan_keuangan?.pusat ? `Rp ${Number(rec.bantuan_keuangan.pusat).toLocaleString('id-ID')},-` : 'Rp 0,-'),
      bankeu_provinsi: rec.bankeu_provinsi || (rec.bantuan_keuangan?.provinsi ? `Rp ${Number(rec.bantuan_keuangan.provinsi).toLocaleString('id-ID')},-` : 'Rp 0,-'),
      hibah_swadaya: rec.hibah_swadaya || ((rec.bantuan_keuangan?.hibah || rec.bantuan_keuangan?.swadaya) ? `Rp ${(Number(rec.bantuan_keuangan?.hibah || 0) + Number(rec.bantuan_keuangan?.swadaya || 0)).toLocaleString('id-ID')},-` : 'Rp 0,-'),
      lpm_pengurus: rec.lpm_pengurus ?? rec.lpm?.jumlah_pengurus ?? 0,
      lpm_anggota: rec.lpm_anggota ?? rec.lpm?.jumlah_anggota ?? 0,
      lpm_kegiatan: rec.lpm_kegiatan ?? rec.lpm?.jumlah_kegiatan_per_bulan ?? 0,
      lpm_dana: rec.lpm_dana || (rec.lpm?.dana_dikelola ? `Rp ${Number(rec.lpm.dana_dikelola).toLocaleString('id-ID')},-` : 'Rp 0,-'),
      pkk_pengurus: rec.pkk_pengurus ?? rec.pkk?.jumlah_pengurus ?? 0,
      pkk_anggota: rec.pkk_anggota ?? rec.pkk?.jumlah_anggota ?? 0,
      pkk_kegiatan: rec.pkk_kegiatan ?? 0,
      pkk_buku: rec.pkk_buku ?? rec.pkk?.jumlah_buku_administrasi ?? 0,
      pkk_dana: rec.pkk_dana || (rec.pkk?.dana_dikelola ? `Rp ${Number(rec.pkk.dana_dikelola).toLocaleString('id-ID')},-` : 'Rp 0,-'),
      total_rw: rec.total_rw ?? rec.rt_rw?.jumlah_rw ?? 0,
      total_rt: rec.total_rt ?? rec.rt_rw?.jumlah_rt ?? 0,
      insentif_rw: rec.insentif_rw || (rec.rt_rw?.penghasilan_ketua_rw_bulan ? `Rp ${Number(rec.rt_rw.penghasilan_ketua_rw_bulan).toLocaleString('id-ID')},-` : 'Rp 0,-'),
      insentif_rt: rec.insentif_rt || (rec.rt_rw?.penghasilan_ketua_rt_bulan ? `Rp ${Number(rec.rt_rw.penghasilan_ketua_rt_bulan).toLocaleString('id-ID')},-` : 'Rp 0,-'),
      total_karang_taruna: rec.total_karang_taruna ?? rec.karang_taruna?.jumlah_karang_taruna ?? 0,
      karang_taruna_anggota: rec.karang_taruna_anggota ?? rec.karang_taruna?.jumlah_anggota ?? 0,
      lkk_lainnya: listLkkLainnya,
      linmas_anggota: rec.linmas_anggota ?? rec.linmas_count ?? 0,
      pos_kamling: rec.pos_kamling ?? rec.pos_kamling_count ?? 0,
      patroli_kali: rec.patroli_kali ?? rec.operasi_penertiban_count ?? 0,
      total_kriminalitas: totalKriminal,
      kasus_pencurian: kasusPencurian,
      kasus_asusila: kasusAsusila,
      kasus_remaja: kasusRemaja,
      kasus_pembunuhan: kasusPembunuhan,
      kasus_perampokan: kasusPerampokan,
      kasus_penipuan: kasusPenipuan,
      kejadian_bencana: rec.kejadian_bencana ?? rec.kejadian_bencana_count ?? 0,
      posko_bencana: rec.posko_bencana ?? rec.pos_bencana_count ?? 0,
      pembalakan_liar: rec.pembalakan_liar ?? rec.pembalakan_liar_count ?? 0,
      pos_hutan: rec.pos_hutan ?? rec.pos_hutan_lindung_count ?? 0,
      tanggal_cetak: rec.tanggal_cetak || ''
    };
};

// ============================================================================
// TEMPLATE CETAK DOKUMEN KOMPILASI MONOGRAFI WILAYAH (KOTA BONTANG & KECAMATAN)
// ============================================================================

export interface MonografiKompilasiPdfTemplateProps {
  isKota: boolean;
  namaKecamatan: string;
  data: any;
  fullDb?: Record<string, MonografiRecord>;
  tanggalCetak?: string;
}

export const MonografiKompilasiPdfTemplate: React.FC<MonografiKompilasiPdfTemplateProps> = ({
  isKota,
  namaKecamatan,
  data,
  fullDb,
  tanggalCetak,
}) => {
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
      // Bontang Utara (6)
      'Bontang Baru', 'Bontang Kuala', 'Loktuan', 'Guntung', 'Gunung Elai', 'Api-Api',
      // Bontang Selatan (6)
      'Tanjung Laut', 'Tanjung Laut Indah', 'Berbas Tengah', 'Berbas Pantai', 'Satimpo', 'Bontang Lestari',
      // Bontang Barat (3)
      'Belimbing', 'Kanaan', 'Gunung Telihan',
    ];
  } else if (namaKecamatan.toLowerCase().includes('utara')) {
    targetNames = ['Bontang Baru', 'Bontang Kuala', 'Loktuan', 'Guntung', 'Gunung Elai', 'Api-Api'];
  } else if (namaKecamatan.toLowerCase().includes('selatan')) {
    targetNames = ['Tanjung Laut', 'Tanjung Laut Indah', 'Berbas Tengah', 'Berbas Pantai', 'Satimpo', 'Bontang Lestari'];
  } else {
    targetNames = ['Belimbing', 'Kanaan', 'Gunung Telihan'];
  }

  const rawSemester = data.semester || data.periode_semester || 'I';
  const semester = String(rawSemester).replace(/^Semester\s+/i, '');
  const tahun = data.tahun || data.tahun_anggaran || new Date().getFullYear();

  const filteredKelurahanList = targetNames.map((name, idx) => {
    const cfg = KEL_CONFIG[name] || { kecamatan: namaKecamatan || 'Bontang Selatan', altKeys: [] };
    let rec = fullDb?.[name];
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
        periode_semester: (data.semester || data.periode_semester || 'I') as any,
        tahun_anggaran: Number(tahun),
      });
    }

    const norm = normalizeMonografiData(rec);
    const rawRec = rec as any;
    const candidates = [
      rawRec?.lkk_lainnya_count,
      rawRec?.lembaga_lainnya_count,
      rawRec?.lembaga_lainnya,
      rawRec?.lkk_lainnya,
      rawRec?.lembaga_kemasyarakatan_lainnya,
      rawRec?.lkk_lainnya_list,
      rawRec?.other_institutions,
      rawRec?.details?.lembaga_lainnya,
      rawRec?.details?.lkk_lainnya,
      rawRec?.details?.lkk_lainnya_count,
      norm?.lkk_lainnya,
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

    return {
      ...norm,
      id: norm.id || idx + 1,
      nama_kelurahan: name,
      lkk_lainnya_count: lembagaLainnyaVal,
      lembaga_lainnya_val: lembagaLainnyaVal,
    };
  });

  const totalLuasCalculated = filteredKelurahanList.reduce((acc, k) => acc + (Number(k.luas_wilayah) || 0), 0);
  const luasWilayahVal = (data.luas_wilayah && Number(data.luas_wilayah) > 0)
    ? Number(data.luas_wilayah).toLocaleString('id-ID')
    : (totalLuasCalculated > 0 ? totalLuasCalculated.toLocaleString('id-ID') : '');

  const identitas = {
    dasar_hukum: data.dasar_hukum || (isKota ? 'Undang-Undang Republik Indonesia Nomor 47 Tahun 1999' : 'Peraturan Daerah Kota Bontang Nomor 15 Tahun 2001'),
    luas_wilayah: luasWilayahVal,
  };

  const totalLaki = filteredKelurahanList.reduce((acc, k) => acc + (k.penduduk_laki || 0), 0);
  const totalPerempuan = filteredKelurahanList.reduce((acc, k) => acc + (k.penduduk_perempuan || 0), 0);
  const totalPenduduk = filteredKelurahanList.reduce((acc, k) => acc + (k.total_penduduk || 0), 0);
  const totalKK = filteredKelurahanList.reduce((acc, k) => acc + (k.total_kk || 0), 0);
  const totalAnak = filteredKelurahanList.reduce((acc, k) => acc + (k.usia_anak || 0), 0);
  const totalProduktif = filteredKelurahanList.reduce((acc, k) => acc + (k.usia_produktif || 0), 0);
  const totalLansia = filteredKelurahanList.reduce((acc, k) => acc + (k.usia_lansia || 0), 0);

  const getCamatData = (kecKey: 'KEC_BONTANG_SELATAN' | 'KEC_BONTANG_UTARA' | 'KEC_BONTANG_BARAT', titleKec: string) => {
    const scopeRec: any = fullDb?.[kecKey];
    const def = DEFAULT_PEJABAT_BONTANG.KECAMATAN[kecKey]?.camat;
    const isCurrentActiveKec = !isKota && (
      (kecKey === 'KEC_BONTANG_SELATAN' && namaKecamatan.toLowerCase().includes('selatan')) ||
      (kecKey === 'KEC_BONTANG_UTARA' && namaKecamatan.toLowerCase().includes('utara')) ||
      (kecKey === 'KEC_BONTANG_BARAT' && namaKecamatan.toLowerCase().includes('barat'))
    );
    
    // In active scope, data.lurah holds the active Camat
    const activeLurah = isCurrentActiveKec ? data.lurah : null;

    const nama = activeLurah?.nama || scopeRec?.lurah?.nama || scopeRec?.nama_lurah || scopeRec?.camat?.nama || def?.nama || '';
    const nip = activeLurah?.nip || scopeRec?.lurah?.nip || scopeRec?.nip_lurah || scopeRec?.camat?.nip || def?.nip || '';
    const pangkat = activeLurah?.pangkat || scopeRec?.lurah?.pangkat || scopeRec?.pangkat_lurah || scopeRec?.camat?.pangkat || def?.pangkat || '';
    return {
      nama_kecamatan: titleKec,
      nama_camat: nama,
      nip: nip,
      pangkat: pangkat,
    };
  };

  const camatList = isKota
    ? [
        getCamatData('KEC_BONTANG_UTARA', 'Kecamatan Bontang Utara'),
        getCamatData('KEC_BONTANG_SELATAN', 'Kecamatan Bontang Selatan'),
        getCamatData('KEC_BONTANG_BARAT', 'Kecamatan Bontang Barat'),
      ]
    : [
        getCamatData(
          namaKecamatan.toLowerCase().includes('selatan')
            ? 'KEC_BONTANG_SELATAN'
            : namaKecamatan.toLowerCase().includes('barat')
            ? 'KEC_BONTANG_BARAT'
            : 'KEC_BONTANG_UTARA',
          `Kecamatan ${namaKecamatan}`
        ),
      ];

  const totalRT = filteredKelurahanList.reduce((acc, k) => acc + (k.total_rt || 0), 0);
  const totalLPM = filteredKelurahanList.reduce((acc, k) => acc + (k.lpm_pengurus || 0), 0);
  const totalPKK = filteredKelurahanList.reduce((acc, k) => acc + (k.pkk_pengurus || 0), 0);
  const totalKT = filteredKelurahanList.reduce((acc, k) => acc + (k.karang_taruna_anggota || 0), 0);
  const totalLainnya = filteredKelurahanList.reduce((acc, k) => acc + ((k.lembaga_lainnya_val ?? k.lkk_lainnya_count ?? (Array.isArray(k.lkk_lainnya) ? k.lkk_lainnya.length : Number(k.lkk_lainnya))) || 0), 0);

  const totalLinmas = filteredKelurahanList.reduce((acc, k) => acc + (k.linmas_anggota || 0), 0);
  const totalPosKamling = filteredKelurahanList.reduce((acc, k) => acc + (k.pos_kamling || 0), 0);
  const totalKriminal = filteredKelurahanList.reduce((acc, k) => acc + (k.total_kriminalitas || 0), 0);
  const totalBencana = filteredKelurahanList.reduce((acc, k) => acc + (k.kejadian_bencana || 0), 0);
  const totalPosko = filteredKelurahanList.reduce((acc, k) => acc + (k.posko_bencana || 0), 0);

  const camatNama = camatList[0]?.nama_camat || data.lurah?.nama || '';
  const camatPangkat = camatList[0]?.pangkat || data.lurah?.pangkat || '';
  const camatNip = camatList[0]?.nip || data.lurah?.nip || '';

  return (
    <div className="w-full bg-white text-black p-8 font-sans text-[10.5pt] leading-normal print:p-0">
      {/* Clean Print CSS Margin & Page Rules */}
      <style dangerouslySetInnerHTML={{
        __html: `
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
              margin: 0 !important;
              padding: 0 !important;
            }
            .page-break {
              page-break-before: always;
            }
            .page-break-avoid, .sign-container {
              break-inside: avoid !important;
              page-break-inside: avoid !important;
            }
            .sign-date {
              font-size: 12px !important;
              font-weight: 400 !important;
              color: #1e293b !important;
            }
            .sign-phrase {
              font-size: 12px !important;
              font-weight: 600 !important;
              color: #0f172a !important;
              margin-top: 4px !important;
            }
            .sign-title {
              font-size: 12px !important;
              font-weight: 700 !important;
              color: #0f172a !important;
            }
            .sign-space {
              height: 64px !important;
            }
            .sign-name {
              font-size: 12px !important;
              font-weight: 700 !important;
              text-decoration: underline !important;
              color: #0f172a !important;
              text-transform: uppercase !important;
              letter-spacing: 0.025em !important;
            }
            .sign-meta {
              font-size: 11px !important;
              font-weight: 400 !important;
              color: #1e293b !important;
              margin-top: 2px !important;
            }
          }
        `
      }} />

      {/* KOP LAPORAN */}
      <div className="text-center font-bold uppercase mb-6 border-b-2 border-black pb-3">
        <h2 className="text-sm">PEMERINTAH KOTA BONTANG</h2>
        <h1 className="text-base tracking-wide mt-1">
          {isKota 
            ? "BUKU KOMPILASI MONOGRAFI WILAYAH SE-KOTA BONTANG" 
            : `BUKU KOMPILASI MONOGRAFI WILAYAH KECAMATAN ${namaKecamatan.toUpperCase()}`}
        </h1>
        <p className="text-xs font-normal normal-case mt-1 text-slate-700">
          Semester {semester || 'I'} Tahun Anggaran {tahun || new Date().getFullYear()} | Sumber Data: Konsolidasi Administrasi Pemerintahan
        </p>
      </div>

      {/* ==================== I. IDENTITAS WILAYAH ==================== */}
      <div className="mb-6">
        <h4 className="font-bold text-[11.5pt] underline uppercase mb-2">
          {isKota ? "I. IDENTITAS KOTA BONTANG" : `I. IDENTITAS KECAMATAN ${namaKecamatan.toUpperCase()}`}
        </h4>
        <div className="space-y-1 pl-2 text-xs">
          <div className="grid grid-cols-[180px_20px_1fr]">
            <span>Dasar Hukum Pembentukan</span><span>:</span><span>{identitas.dasar_hukum || '-'}</span>
          </div>
          <div className="grid grid-cols-[180px_20px_1fr]">
            <span>Luas Wilayah Total</span><span>:</span><span>{identitas.luas_wilayah ? `${identitas.luas_wilayah} Ha` : '-'}</span>
          </div>
          <div className="grid grid-cols-[180px_20px_1fr]">
            <span>Jumlah Kecamatan</span><span>:</span><span>{isKota ? '3 Kecamatan' : '1 Kecamatan'}</span>
          </div>
          <div className="grid grid-cols-[180px_20px_1fr]">
            <span>Jumlah Kelurahan</span><span>:</span><span>{filteredKelurahanList.length} Kelurahan</span>
          </div>
        </div>
      </div>

      {/* ==================== II. DEMOGRAFI, JUMLAH KK & STRUKTUR USIA ==================== */}
      <div className="mb-6">
        <h4 className="font-bold text-[11.5pt] underline uppercase mb-2">
          II. DEMOGRAFI PENDUDUK, JUMLAH KK & STRUKTUR USIA PER KELURAHAN
        </h4>
        <table className="w-full border-collapse border border-slate-400 text-[9pt]">
          <thead>
            <tr className="bg-slate-100 font-bold text-center">
              <th className="border border-slate-400 p-1 w-8">No</th>
              <th className="border border-slate-400 p-1 text-left">Kelurahan</th>
              <th className="border border-slate-400 p-1">Laki-Laki</th>
              <th className="border border-slate-400 p-1">Perempuan</th>
              <th className="border border-slate-400 p-1">Total Jiwa</th>
              <th className="border border-slate-400 p-1">Jumlah KK</th>
              <th className="border border-slate-400 p-1">0-15 Thn</th>
              <th className="border border-slate-400 p-1">15-65 Thn</th>
              <th className="border border-slate-400 p-1">&gt; 65 Thn</th>
            </tr>
          </thead>
          <tbody>
            {filteredKelurahanList.map((kel, idx) => (
              <tr key={kel.id || idx}>
                <td className="border border-slate-400 p-1 text-center">{idx + 1}</td>
                <td className="border border-slate-400 p-1 font-medium">{kel.nama_kelurahan}</td>
                <td className="border border-slate-400 p-1 text-right">{kel.penduduk_laki?.toLocaleString('id-ID') ?? 0}</td>
                <td className="border border-slate-400 p-1 text-right">{kel.penduduk_perempuan?.toLocaleString('id-ID') ?? 0}</td>
                <td className="border border-slate-400 p-1 text-right font-semibold">{kel.total_penduduk?.toLocaleString('id-ID') ?? 0}</td>
                <td className="border border-slate-400 p-1 text-right">{kel.total_kk?.toLocaleString('id-ID') ?? 0}</td>
                <td className="border border-slate-400 p-1 text-right">{kel.usia_anak?.toLocaleString('id-ID') ?? 0}</td>
                <td className="border border-slate-400 p-1 text-right">{kel.usia_produktif?.toLocaleString('id-ID') ?? 0}</td>
                <td className="border border-slate-400 p-1 text-right">{kel.usia_lansia?.toLocaleString('id-ID') ?? 0}</td>
              </tr>
            ))}
            {/* BARIS TOTAL / AGREGAT */}
            <tr className="bg-slate-200 font-bold text-[9.5pt]">
              <td colSpan={2} className="border border-slate-400 p-1.5 text-center">TOTAL KESELURUHAN</td>
              <td className="border border-slate-400 p-1.5 text-right">{totalLaki.toLocaleString('id-ID')}</td>
              <td className="border border-slate-400 p-1.5 text-right">{totalPerempuan.toLocaleString('id-ID')}</td>
              <td className="border border-slate-400 p-1.5 text-right">{totalPenduduk.toLocaleString('id-ID')}</td>
              <td className="border border-slate-400 p-1.5 text-right">{totalKK.toLocaleString('id-ID')}</td>
              <td className="border border-slate-400 p-1.5 text-right">{totalAnak.toLocaleString('id-ID')}</td>
              <td className="border border-slate-400 p-1.5 text-right">{totalProduktif.toLocaleString('id-ID')}</td>
              <td className="border border-slate-400 p-1.5 text-right">{totalLansia.toLocaleString('id-ID')}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* ==================== III. DAFTAR PEJABAT WILAYAH ==================== */}
      <div className="mb-6">
        <h4 className="font-bold text-[11.5pt] underline uppercase mb-2">
          III. DAFTAR PEJABAT WILAYAH {isKota ? "(CAMAT & LURAH)" : "(CAMAT & LURAH SETEMPAT)"}
        </h4>
        
        {/* DAFTAR CAMAT (Hanya tampil penuh di level Kota, atau 1 camat di level Kecamatan) */}
        <div className="mb-3">
          <p className="font-semibold text-xs mb-1">A. Pimpinan Kecamatan (Camat)</p>
          <table className="w-full border-collapse border border-slate-400 text-xs">
            <thead>
              <tr className="bg-slate-100 font-bold text-center">
                <th className="border border-slate-400 p-1 w-8">No</th>
                <th className="border border-slate-400 p-1 text-left">Kecamatan</th>
                <th className="border border-slate-400 p-1 text-left">Nama Camat</th>
                <th className="border border-slate-400 p-1">NIP</th>
                <th className="border border-slate-400 p-1">Pangkat / Gol</th>
              </tr>
            </thead>
            <tbody>
              {camatList.map((c, idx) => (
                <tr key={idx}>
                  <td className="border border-slate-400 p-1 text-center">{idx + 1}</td>
                  <td className="border border-slate-400 p-1 font-medium">{c.nama_kecamatan}</td>
                  <td className="border border-slate-400 p-1">{c.nama_camat || '-'}</td>
                  <td className="border border-slate-400 p-1 text-center">{c.nip || '-'}</td>
                  <td className="border border-slate-400 p-1 text-center">{c.pangkat || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* DAFTAR LURAH */}
        <div>
          <p className="font-semibold text-xs mb-1">B. Pimpinan Kelurahan (Lurah)</p>
          <table className="w-full border-collapse border border-slate-400 text-xs">
            <thead>
              <tr className="bg-slate-100 font-bold text-center">
                <th className="border border-slate-400 p-1 w-8">No</th>
                <th className="border border-slate-400 p-1 text-left">Kelurahan</th>
                <th className="border border-slate-400 p-1 text-left">Nama Lurah</th>
                <th className="border border-slate-400 p-1">NIP</th>
                <th className="border border-slate-400 p-1">Pangkat / Gol</th>
              </tr>
            </thead>
            <tbody>
              {filteredKelurahanList.map((k, idx) => (
                <tr key={idx}>
                  <td className="border border-slate-400 p-1 text-center">{idx + 1}</td>
                  <td className="border border-slate-400 p-1 font-medium">{k.nama_kelurahan}</td>
                  <td className="border border-slate-400 p-1">{k.nama_lurah || '-'}</td>
                  <td className="border border-slate-400 p-1 text-center">{k.nip_lurah || '-'}</td>
                  <td className="border border-slate-400 p-1 text-center">{k.pangkat_lurah || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ==================== IV. AGREGASI KELEMBAGAAN MASYARAKAT (LKK) ==================== */}
      <div className="mb-6">
        <h4 className="font-bold text-[11.5pt] underline uppercase mb-2">
          IV. AGREGASI KELEMBAGAAN MASYARAKAT {isKota ? "SE-KOTA BONTANG" : `SE-KECAMATAN ${namaKecamatan.toUpperCase()}`}
        </h4>
        <table className="w-full border-collapse border border-slate-400 text-xs">
          <thead>
            <tr className="bg-slate-100 font-bold text-center">
              <th className="border border-slate-400 p-1 w-8">No</th>
              <th className="border border-slate-400 p-1 text-left">Kelurahan</th>
              <th className="border border-slate-400 p-1">Jumlah RT</th>
              <th className="border border-slate-400 p-1">Pengurus LPM</th>
              <th className="border border-slate-400 p-1">Kader PKK</th>
              <th className="border border-slate-400 p-1">Karang Taruna</th>
              <th className="border border-slate-400 p-1">Lembaga Lainnya</th>
            </tr>
          </thead>
          <tbody>
            {filteredKelurahanList.map((kel, idx) => (
              <tr key={idx}>
                <td className="border border-slate-400 p-1 text-center">{idx + 1}</td>
                <td className="border border-slate-400 p-1 font-medium">{kel.nama_kelurahan}</td>
                <td className="border border-slate-400 p-1 text-center">{kel.total_rt ?? 0}</td>
                <td className="border border-slate-400 p-1 text-center">{kel.lpm_pengurus ?? 0} Org</td>
                <td className="border border-slate-400 p-1 text-center">{kel.pkk_pengurus ?? 0} Org</td>
                <td className="border border-slate-400 p-1 text-center">{kel.karang_taruna_anggota ?? 0} Org</td>
                <td className="border border-slate-400 p-1 text-center">{kel.lembaga_lainnya_val ?? kel.lkk_lainnya_count ?? (Array.isArray(kel.lkk_lainnya) ? kel.lkk_lainnya.length : Number(kel.lkk_lainnya)) ?? 0} Lembaga</td>
              </tr>
            ))}
            <tr className="bg-slate-200 font-bold">
              <td colSpan={2} className="border border-slate-400 p-1 text-center">TOTAL</td>
              <td className="border border-slate-400 p-1 text-center">{totalRT}</td>
              <td className="border border-slate-400 p-1 text-center">{totalLPM} Org</td>
              <td className="border border-slate-400 p-1 text-center">{totalPKK} Org</td>
              <td className="border border-slate-400 p-1 text-center">{totalKT} Org</td>
              <td className="border border-slate-400 p-1 text-center">{totalLainnya} Lembaga</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* ==================== V. KETENTRAMAN, KETERTIBAN & KEBENCANAAN ==================== */}
      <div className="mb-6">
        <h4 className="font-bold text-[11.5pt] underline uppercase mb-2">
          V. KETENTRAMAN, KETERTIBAN & PENANGGULANGAN BENCANA WILAYAH
        </h4>
        <table className="w-full border-collapse border border-slate-400 text-xs">
          <thead>
            <tr className="bg-slate-100 font-bold text-center">
              <th className="border border-slate-400 p-1 w-8">No</th>
              <th className="border border-slate-400 p-1 text-left">Kelurahan</th>
              <th className="border border-slate-400 p-1">Anggota Linmas</th>
              <th className="border border-slate-400 p-1">Pos Kamling</th>
              <th className="border border-slate-400 p-1">Kejadian Kriminal</th>
              <th className="border border-slate-400 p-1">Kejadian Bencana</th>
              <th className="border border-slate-400 p-1">Posko Bencana</th>
            </tr>
          </thead>
          <tbody>
            {filteredKelurahanList.map((kel, idx) => (
              <tr key={idx}>
                <td className="border border-slate-400 p-1 text-center">{idx + 1}</td>
                <td className="border border-slate-400 p-1 font-medium">{kel.nama_kelurahan}</td>
                <td className="border border-slate-400 p-1 text-center">{kel.linmas_anggota ?? 0} Org</td>
                <td className="border border-slate-400 p-1 text-center">{kel.pos_kamling ?? 0} Unit</td>
                <td className="border border-slate-400 p-1 text-center">{kel.total_kriminalitas ?? 0} Kasus</td>
                <td className="border border-slate-400 p-1 text-center">{kel.kejadian_bencana ?? 0} Kali</td>
                <td className="border border-slate-400 p-1 text-center">{kel.posko_bencana ?? 0} Unit</td>
              </tr>
            ))}
            <tr className="bg-slate-200 font-bold">
              <td colSpan={2} className="border border-slate-400 p-1 text-center">TOTAL WILAYAH</td>
              <td className="border border-slate-400 p-1 text-center">{totalLinmas} Org</td>
              <td className="border border-slate-400 p-1 text-center">{totalPosKamling} Unit</td>
              <td className="border border-slate-400 p-1 text-center">{totalKriminal} Kasus</td>
              <td className="border border-slate-400 p-1 text-center">{totalBencana} Kali</td>
              <td className="border border-slate-400 p-1 text-center">{totalPosko} Unit</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* TANDA TANGAN PENGESAHAN */}
      {isKota ? (
        /* FORMAT KHUSUS WALI KOTA BONTANG */
        <div className="sign-container mt-8 flex justify-end page-break-avoid">
          <div className="text-center w-72">
            <p className="sign-date text-xs font-normal text-slate-800">
              Bontang, {tanggalCetak || new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
            <p className="sign-phrase text-xs font-semibold text-slate-900 mt-1">
              Mengetahui,
            </p>
            <p className="sign-title text-xs font-bold text-slate-900">
              Walikota Bontang
            </p>
            
            {/* Ruang Tanda Tangan */}
            <div className="sign-space h-16 my-2" />
            
            <p className="sign-name text-xs font-bold underline text-slate-900 uppercase tracking-wide">
              {data.pejabat_pengesah?.nama || data.wali_kota?.nama || 'dr. Hj. Neni Moerniaeni, Sp.OG'}
            </p>
            {(data.pejabat_pengesah?.nip || data.wali_kota?.nip) && (
              <>
                <p className="sign-meta text-[11px] font-normal text-slate-800 mt-0.5">
                  {data.pejabat_pengesah?.pangkat || data.wali_kota?.pangkat || '-'}
                </p>
                <p className="sign-meta text-[11px] font-normal text-slate-800">
                  NIP. {data.pejabat_pengesah?.nip || data.wali_kota?.nip}
                </p>
              </>
            )}
          </div>
        </div>
      ) : (
        /* FORMAT KECAMATAN / KELURAHAN (TETAP PAKAI NIP & CAMAT/LURAH) */
        <div className="sign-container mt-8 flex justify-end page-break-avoid">
          <div className="text-center w-72">
            <p className="sign-date text-xs font-normal text-slate-800">
              Bontang, {tanggalCetak || new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
            <p className="sign-phrase text-xs font-semibold text-slate-900 mt-1">
              Mengetahui,
            </p>
            <p className="sign-title text-xs font-bold text-slate-900">
              Camat {namaKecamatan}
            </p>
            <div className="sign-space h-16 my-2" />
            <p className="sign-name text-xs font-bold underline text-slate-900 uppercase tracking-wide">
              {camatNama || '...........................................'}
            </p>
            <p className="sign-meta text-[11px] font-normal text-slate-800 mt-0.5">
              {camatPangkat || '-'}
            </p>
            <p className="sign-meta text-[11px] font-normal text-slate-800">
              NIP. {camatNip || '...........................................'}
            </p>
          </div>
        </div>
      )}

    </div>
  );
};

// ============================================================================
// TEMPLATE CETAK DOKUMEN MONOGRAFI KELURAHAN (STANDAR ROMAWI I - VII)
// ============================================================================

export interface MonografiPdfTemplateProps {
  data: MonografiRecord | any;
  fullDb?: Record<string, MonografiRecord>;
  tanggalCetak?: string;
  scope?: string;
}

export const MonografiPdfTemplate: React.FC<MonografiPdfTemplateProps> = ({
  data: rawData,
  fullDb,
  tanggalCetak,
  scope,
}) => {
  const rawNama = (rawData?.nama_kelurahan || '').trim();
  const currentScope = scope || rawData?.scope || '';

  const isKota = 
    currentScope === 'KOTA_BONTANG' ||
    rawNama === 'Kota Bontang' ||
    rawNama === 'KOTA_BONTANG' ||
    rawNama.toLowerCase() === 'se-kota bontang' ||
    rawData?.kode_wilayah === '64.74';

  const isKecamatan = 
    !isKota && (
      currentScope.startsWith('KEC_') ||
      rawNama.toLowerCase().startsWith('kecamatan') ||
      rawData?.kode_wilayah?.startsWith('64.74.0')
    );

  let namaKecamatan = '';
  if (isKecamatan) {
    if (currentScope === 'KEC_BONTANG_SELATAN' || rawNama.toLowerCase().includes('selatan')) {
      namaKecamatan = 'Bontang Selatan';
    } else if (currentScope === 'KEC_BONTANG_BARAT' || rawNama.toLowerCase().includes('barat')) {
      namaKecamatan = 'Bontang Barat';
    } else {
      namaKecamatan = 'Bontang Utara';
    }
  }

  if (isKota || isKecamatan) {
    return (
      <MonografiKompilasiPdfTemplate
        isKota={isKota}
        namaKecamatan={namaKecamatan}
        data={rawData}
        fullDb={fullDb}
        tanggalCetak={tanggalCetak}
      />
    );
  }

  const data = normalizeMonografiData(rawData);

  return (
    <div className="w-full bg-white text-black p-4 sm:p-8 font-sans text-[11pt] leading-relaxed print:p-0 print:text-[10pt]">
      {/* Clean Print CSS Margin & Anti Browser Header/Footer */}
      <style dangerouslySetInnerHTML={{
        __html: `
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
              margin: 0 !important;
              padding: 0 !important;
            }
            .no-print {
              display: none !important;
            }
            .page-break-avoid, .sign-container {
              break-inside: avoid !important;
              page-break-inside: avoid !important;
            }
            .sign-date {
              font-size: 12px !important;
              font-weight: 400 !important;
              color: #1e293b !important;
            }
            .sign-phrase {
              font-size: 12px !important;
              font-weight: 600 !important;
              color: #0f172a !important;
              margin-top: 4px !important;
            }
            .sign-title {
              font-size: 12px !important;
              font-weight: 700 !important;
              color: #0f172a !important;
            }
            .sign-space {
              height: 64px !important;
            }
            .sign-name {
              font-size: 12px !important;
              font-weight: 700 !important;
              text-decoration: underline !important;
              color: #0f172a !important;
              text-transform: uppercase !important;
              letter-spacing: 0.025em !important;
            }
            .sign-meta {
              font-size: 11px !important;
              font-weight: 400 !important;
              color: #1e293b !important;
              margin-top: 2px !important;
            }
          }
        `
      }} />

      {/* ==================== KOP / JUDUL UTAMA ==================== */}
      <div className="text-center font-bold uppercase mb-6 border-b-2 border-black pb-3">
        <h2 className="text-base">Pemerintah Kota Bontang</h2>
        <h3 className="text-base">Kecamatan {data.kecamatan_induk || data.kecamatan || '-'}</h3>
        <h1 className="text-lg mt-1 tracking-wide">
          BUKU MONOGRAFI {data.nama_kelurahan ? `KELURAHAN ${data.nama_kelurahan.toUpperCase()}` : 'KELURAHAN -'}
        </h1>
        <p className="text-xs font-normal normal-case mt-1 text-slate-700">
          Semester {data.semester || 'I'} Tahun Anggaran {data.tahun || new Date().getFullYear()} | Kode Wilayah: {data.kode_wilayah || '-'} | Kode Pos: {data.kode_pos || '-'}
        </p>
      </div>

      {/* ==================== I. DATA UMUM ==================== */}
      <div className="mb-6">
        <h4 className="font-bold text-[12pt] underline uppercase mb-3">I. DATA UMUM</h4>
        <div className="space-y-1 pl-2">
          <div className="grid grid-cols-[30px_230px_20px_1fr]">
            <span>A.</span><span>Tipologi Kelurahan</span><span>:</span><span>{data.tipologi || '-'}</span>
          </div>
          <div className="grid grid-cols-[30px_230px_20px_1fr]">
            <span>B.</span><span>Luas Wilayah</span><span>:</span><span>{data.luas_wilayah ? `${data.luas_wilayah} Ha` : '-'}</span>
          </div>
          <div className="grid grid-cols-[30px_230px_20px_1fr]">
            <span>C.</span><span>Batas Wilayah</span><span>:</span>
            <div className="space-y-0.5">
              <div>1. Sebelah Utara ({data.batas_utara || '-'})</div>
              <div>2. Sebelah Selatan ({data.batas_selatan || '-'})</div>
              <div>3. Sebelah Timur ({data.batas_timur || '-'})</div>
              <div>4. Sebelah Barat ({data.batas_barat || '-'})</div>
            </div>
          </div>
          <div className="grid grid-cols-[30px_230px_20px_1fr] mt-1">
            <span>D.</span><span>Orbitrasi (Jarak Tempuh)</span><span>:</span>
            <div className="space-y-0.5">
              <div>1. Jarak ke Ibu Kota Kecamatan ({data.jarak_kecamatan ?? 0} Km)</div>
              <div>2. Jarak ke Pusat Pemerintahan Kota Bontang ({data.jarak_kota ?? 0} Km)</div>
              <div>3. Jarak ke Ibu Kota Provinsi (Kaltim) ({data.jarak_provinsi ?? 0} Km)</div>
              <div>4. Jarak ke Kabupaten / Kota Terdekat ({data.jarak_kab ?? 0} Km)</div>
            </div>
          </div>
          <div className="grid grid-cols-[30px_230px_20px_1fr] mt-1">
            <span>E.</span><span>Tahun Pembentukan</span><span>:</span><span>{data.tahun_pembentukan || '-'}</span>
          </div>
          <div className="grid grid-cols-[30px_230px_20px_1fr]">
            <span>F.</span><span>Dasar Hukum Pembentukan</span><span>:</span><span>{data.dasar_hukum || '-'}</span>
          </div>
        </div>
      </div>

      {/* ==================== II. DEMOGRAFI PENDUDUK ==================== */}
      <div className="mb-6">
        <h4 className="font-bold text-[12pt] underline uppercase mb-3">II. DEMOGRAFI PENDUDUK</h4>
        <div className="space-y-1 pl-2">
          <div className="grid grid-cols-[30px_230px_20px_1fr]">
            <span>A.</span><span>Jumlah Penduduk Total</span><span>:</span><span>{data.total_penduduk ?? 0} Jiwa</span>
          </div>
          <div className="grid grid-cols-[30px_230px_20px_1fr] pl-6 text-slate-800">
            <span></span><span>1. Laki-laki</span><span>:</span><span>{data.penduduk_laki ?? 0} Jiwa</span>
          </div>
          <div className="grid grid-cols-[30px_230px_20px_1fr] pl-6 text-slate-800">
            <span></span><span>2. Perempuan</span><span>:</span><span>{data.penduduk_perempuan ?? 0} Jiwa</span>
          </div>
          <div className="grid grid-cols-[30px_230px_20px_1fr]">
            <span>B.</span><span>Jumlah Kepala Keluarga (KK)</span><span>:</span><span>{data.total_kk ?? 0} KK</span>
          </div>
          <div className="grid grid-cols-[30px_230px_20px_1fr]">
            <span>C.</span><span>Kepadatan Penduduk</span><span>:</span><span>{data.kepadatan || (data.luas_wilayah && data.total_penduduk ? `${(data.total_penduduk / data.luas_wilayah).toFixed(2)} Jiwa/Ha` : '-')}</span>
          </div>
          <div className="grid grid-cols-[30px_230px_20px_1fr] mt-1">
            <span>D.</span><span>Komposisi Kelompok Usia</span><span>:</span>
            <div className="space-y-0.5">
              <div>1. Usia 0–15 Tahun (Anak-anak) ({data.usia_anak ?? 0} Jiwa)</div>
              <div>2. Usia 15–65 Tahun (Usia Produktif) ({data.usia_produktif ?? 0} Jiwa)</div>
              <div>3. Usia &gt; 65 Tahun (Lansia) ({data.usia_lansia ?? 0} Jiwa)</div>
            </div>
          </div>
          
          {/* Mata Pencaharian Lurus ke Bawah */}
          <div className="grid grid-cols-[30px_230px_20px_1fr] mt-1">
            <span>E.</span><span>Mata Pencaharian Pokok</span><span>:</span>
            <div className="space-y-0.5">
              <div>1. PNS/ASN: {data.mata_pencaharian?.pns ?? 0} Orang</div>
              <div>2. TNI/POLRI: {data.mata_pencaharian?.tni_polri ?? 0} Orang</div>
              <div>3. Pegawai Swasta/BUMN: {data.mata_pencaharian?.swasta ?? 0} Orang</div>
              <div>4. Wiraswasta/Pedagang: {data.mata_pencaharian?.pedagang ?? 0} Orang</div>
              <div>5. Petani/Pekebun: {data.mata_pencaharian?.petani ?? 0} Orang</div>
              <div>6. Nelayan: {data.mata_pencaharian?.nelayan ?? 0} Orang</div>
              <div>7. Pertukangan: {data.mata_pencaharian?.tukang ?? 0} Orang</div>
              <div>8. Buruh Harian Lepas: {data.mata_pencaharian?.buruh ?? 0} Orang</div>
              <div>9. Pensiunan: {data.mata_pencaharian?.pensiun ?? 0} Orang</div>
              <div>10. Sektor Jasa/Lainnya: {data.mata_pencaharian?.jasa ?? 0} Orang</div>
            </div>
          </div>

          {/* Tingkat Pendidikan Lurus ke Bawah */}
          <div className="grid grid-cols-[30px_230px_20px_1fr] mt-1">
            <span>F.</span><span>Tingkat Pendidikan Masyarakat</span><span>:</span>
            <div className="space-y-1">
              <div>
                <p className="font-semibold underline text-xs">Pendidikan Formal:</p>
                <div className="space-y-0.5 pl-2">
                  <div>- TK: {data.pendidikan?.tk ?? 0} Orang</div>
                  <div>- SD/MI: {data.pendidikan?.sd ?? 0} Orang</div>
                  <div>- SMP/MTs: {data.pendidikan?.smp ?? 0} Orang</div>
                  <div>- SMA/SMK: {data.pendidikan?.sma ?? 0} Orang</div>
                  <div>- Diploma (D1-D3): {data.pendidikan?.diploma ?? 0} Orang</div>
                  <div>- Sarjana (S1): {data.pendidikan?.s1 ?? 0} Orang</div>
                  <div>- Pascasarjana (S2/S3): {data.pendidikan?.s2 ?? 0} Orang</div>
                </div>
              </div>
              <div className="mt-1">
                <p className="font-semibold underline text-xs">Pendidikan Non-Formal:</p>
                <div className="space-y-0.5 pl-2">
                  <div>- Pondok Pesantren: {data.pendidikan?.pesantren ?? 0} Orang</div>
                  <div>- Keagamaan: {data.pendidikan?.keagamaan ?? 0} Orang</div>
                  <div>- SLB: {data.pendidikan?.slb ?? 0} Orang</div>
                  <div>- Kursus Vokasi: {data.pendidikan?.kursus ?? 0} Orang</div>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-[30px_230px_20px_1fr] mt-1">
            <span>G.</span><span>Penduduk Pra-Sejahtera / Miskin</span><span>:</span><span>{data.penduduk_miskin ?? 0} Jiwa</span>
          </div>
          <div className="grid grid-cols-[30px_230px_20px_1fr]">
            <span>H.</span><span>Upah Minimum Kota (UMK Bontang)</span><span>:</span><span>{data.umk || '-'}</span>
          </div>
        </div>
      </div>

      {/* ==================== III. SARANA DAN PRASARANA ==================== */}
      <div className="mb-6">
        <h4 className="font-bold text-[12pt] underline uppercase mb-3">III. SARANA DAN PRASARANA</h4>
        <div className="space-y-2 pl-2">
          <div className="grid grid-cols-[30px_230px_20px_1fr]">
            <span>A.</span><span>Sarana Pelayanan & Kesehatan</span><span>:</span>
            <div className="space-y-0.5">
              <div>1. Gedung Kantor Kelurahan ({data.sarana?.kantor || '-'})</div>
              <div>2. Puskesmas / Pustu ({data.sarana?.puskesmas ?? 0} Unit)</div>
              <div>3. Posyandu ({data.sarana?.posyandu ?? 0} Unit)</div>
              <div>4. Poliklinik / Balai Pengobatan ({data.sarana?.poliklinik ?? 0} Unit)</div>
            </div>
          </div>
          <div className="grid grid-cols-[30px_230px_20px_1fr]">
            <span>B.</span><span>Gedung & Sarana Pendidikan</span><span>:</span>
            <div className="space-y-0.5">
              <div>1. PAUD / Playgroup ({data.sarana?.paud ?? 0} Unit)</div>
              <div>2. TK ({data.sarana?.tk ?? 0} Unit)</div>
              <div>3. SD / MI ({data.sarana?.sd ?? 0} Unit)</div>
              <div>4. SMP / MTs ({data.sarana?.smp ?? 0} Unit)</div>
              <div>5. SMA / SMK / MA ({data.sarana?.sma ?? 0} Unit)</div>
              <div>6. Perguruan Tinggi / Akademi ({data.sarana?.pt ?? 0} Unit)</div>
            </div>
          </div>
          <div className="grid grid-cols-[30px_230px_20px_1fr]">
            <span>C.</span><span>Sarana Peribadatan</span><span>:</span>
            <div className="space-y-0.5">
              <div>1. Masjid ({data.sarana?.masjid ?? 0} Unit)</div>
              <div>2. Mushola / Langgar ({data.sarana?.mushola ?? 0} Unit)</div>
              <div>3. Gereja Kristen/Katolik ({data.sarana?.gereja ?? 0} Unit)</div>
              <div>4. Pura ({data.sarana?.pura ?? 0} Unit)</div>
              <div>5. Vihara ({data.sarana?.vihara ?? 0} Unit)</div>
              <div>6. Klenteng ({data.sarana?.klenteng ?? 0} Unit)</div>
            </div>
          </div>
          <div className="grid grid-cols-[30px_230px_20px_1fr]">
            <span>D.</span><span>Prasarana Olahraga & Fasilitas Umum</span><span>:</span>
            <div className="space-y-0.5">
              <div>1. Fasilitas Olahraga ({data.sarana?.olahraga ?? 0} Unit)</div>
              <div>2. Sanggar Seni & Budaya ({data.sarana?.seni ?? 0} Unit)</div>
              <div>3. Balai Pertemuan / Gedung Serbaguna ({data.sarana?.gedung ?? 0} Unit)</div>
            </div>
          </div>
        </div>
      </div>

      {/* ==================== IV. DATA PERSONIL / APARATUR PEMERINTAHAN ==================== */}
      <div className="mb-6">
        <h4 className="font-bold text-[12pt] underline uppercase mb-3">IV. DATA PERSONIL / APARATUR PEMERINTAHAN KELURAHAN</h4>
        
        {/* A. Lurah */}
        <div className="mb-4 pl-2">
          <p className="font-bold">A. Lurah</p>
          <p className="font-semibold text-base mt-1">{data.nama_lurah || '-'}</p>
          <p className="text-xs text-slate-700">
            NIP: {data.nip_lurah || '-'} &nbsp;|&nbsp; Pangkat/Gol: {data.pangkat_lurah || '-'} &nbsp;|&nbsp; Pendidikan: {data.pendidikan_lurah || '-'} &nbsp;|&nbsp; TMT Jabatan: {data.tmt_lurah || '-'}
          </p>
          <p className="font-semibold text-xs mt-2 mb-1">Riwayat Jabatan:</p>
          <table className="w-full border-collapse border border-slate-400 text-xs">
            <thead>
              <tr className="bg-slate-100 font-bold">
                <th className="border border-slate-400 px-2 py-1 w-12 text-center">No</th>
                <th className="border border-slate-400 px-3 py-1 text-left">Jabatan</th>
                <th className="border border-slate-400 px-3 py-1 w-40 text-center">Tahun</th>
              </tr>
            </thead>
            <tbody>
              {data.riwayat_jabatan_lurah?.length > 0 ? (
                data.riwayat_jabatan_lurah.map((item: any, idx: number) => (
                  <tr key={idx}>
                    <td className="border border-slate-400 px-2 py-1 text-center">{idx + 1}</td>
                    <td className="border border-slate-400 px-3 py-1">{item.jabatan}</td>
                    <td className="border border-slate-400 px-3 py-1 text-center">{item.tahun}</td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={3} className="border border-slate-400 px-3 py-1 text-center italic text-slate-500">Belum ada riwayat tercatat</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* B. Sekretaris Kelurahan */}
        <div className="mb-4 pl-2">
          <p className="font-bold">B. Sekretaris Kelurahan</p>
          <p className="font-semibold text-base mt-1">{data.nama_seklur || '-'}</p>
          <p className="text-xs text-slate-700">
            NIP: {data.nip_seklur || '-'} &nbsp;|&nbsp; Pangkat/Gol: {data.pangkat_seklur || '-'} &nbsp;|&nbsp; Pendidikan: {data.pendidikan_seklur || '-'} &nbsp;|&nbsp; TMT Jabatan: {data.tmt_seklur || '-'}
          </p>
          <p className="font-semibold text-xs mt-2 mb-1">Riwayat Jabatan:</p>
          <table className="w-full border-collapse border border-slate-400 text-xs">
            <thead>
              <tr className="bg-slate-100 font-bold">
                <th className="border border-slate-400 px-2 py-1 w-12 text-center">No</th>
                <th className="border border-slate-400 px-3 py-1 text-left">Jabatan</th>
                <th className="border border-slate-400 px-3 py-1 w-40 text-center">Tahun</th>
              </tr>
            </thead>
            <tbody>
              {data.riwayat_jabatan_seklur?.length > 0 ? (
                data.riwayat_jabatan_seklur.map((item: any, idx: number) => (
                  <tr key={idx}>
                    <td className="border border-slate-400 px-2 py-1 text-center">{idx + 1}</td>
                    <td className="border border-slate-400 px-3 py-1">{item.jabatan}</td>
                    <td className="border border-slate-400 px-3 py-1 text-center">{item.tahun}</td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={3} className="border border-slate-400 px-3 py-1 text-center italic text-slate-500">Belum ada riwayat tercatat</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* C. Tabel Komposisi Pegawai */}
        <div className="pl-2">
          <p className="font-bold mb-1">C. Komposisi Pegawai ASN / PNS</p>
          <table className="w-full border-collapse border border-slate-400 text-xs">
            <thead>
              <tr className="bg-slate-100 font-bold text-center">
                <th className="border border-slate-400 px-2 py-1.5">Golongan I</th>
                <th className="border border-slate-400 px-2 py-1.5">Golongan II</th>
                <th className="border border-slate-400 px-2 py-1.5">Golongan III</th>
                <th className="border border-slate-400 px-2 py-1.5">Golongan IV</th>
                <th className="border border-slate-400 px-2 py-1.5 bg-slate-200">Total Keseluruhan ASN</th>
              </tr>
            </thead>
            <tbody>
              <tr className="text-center font-medium">
                <td className="border border-slate-400 px-2 py-1.5">{data.golongan_1 ?? 0} Orang</td>
                <td className="border border-slate-400 px-2 py-1.5">{data.golongan_2 ?? 0} Orang</td>
                <td className="border border-slate-400 px-2 py-1.5">{data.golongan_3 ?? 0} Orang</td>
                <td className="border border-slate-400 px-2 py-1.5">{data.golongan_4 ?? 0} Orang</td>
                <td className="border border-slate-400 px-2 py-1.5 font-bold bg-slate-100">{data.total_asn ?? 0} Orang</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* ==================== V. DATA KEWENANGAN DAN PROGRAM ==================== */}
      <div className="mb-6">
        <h4 className="font-bold text-[12pt] underline uppercase mb-3">V. DATA KEWENANGAN DAN PROGRAM</h4>
        
        {/* A. Urusan yang Dilimpahkan */}
        <div className="pl-2 mb-4">
          <p className="font-bold">A. Urusan yang Dilimpahkan oleh Kabupaten/Kota</p>
          
          {/* 1. Urusan Wajib */}
          <div className="pl-4 mt-2 space-y-1">
            <p className="font-semibold">1. Urusan Wajib</p>
            <div className="grid grid-cols-[120px_20px_1fr] pl-2">
              <span>- Bidang</span><span>:</span>
              <div>{data.urusan_wajib_bidang?.length > 0 ? data.urusan_wajib_bidang.join(', ') : '- (Nihil)'}</div>
            </div>
            <div className="grid grid-cols-[120px_20px_1fr] pl-2">
              <span>- Urusan</span><span>:</span>
              <div className="space-y-0.5">
                {data.urusan_wajib_list?.length > 0 ? (
                  data.urusan_wajib_list.map((u: string, idx: number) => (
                    <div key={idx} className="flex gap-2">
                      <span className="w-4">{idx + 1}.</span>
                      <span>{u}</span>
                    </div>
                  ))
                ) : (
                  <div>- (Nihil)</div>
                )}
              </div>
            </div>
            <div className="grid grid-cols-[120px_20px_1fr] pl-2 font-medium">
              <span>- Jumlah</span><span>:</span>
              <span>{data.urusan_wajib_list?.length ?? 0} Urusan</span>
            </div>
          </div>

          {/* 2. Urusan Pilihan */}
          <div className="pl-4 mt-3 space-y-1">
            <p className="font-semibold">2. Urusan Pilihan</p>
            <div className="grid grid-cols-[120px_20px_1fr] pl-2">
              <span>- Bidang</span><span>:</span>
              <div className="space-y-0.5">
                {data.urusan_pilihan_bidang?.length > 0 ? (
                  data.urusan_pilihan_bidang.map((b: string, idx: number) => (
                    <div key={idx} className="flex gap-2">
                      <span className="w-4">{idx + 1}.</span>
                      <span>{b}</span>
                    </div>
                  ))
                ) : (
                  <div>- (Nihil)</div>
                )}
              </div>
            </div>
            <div className="grid grid-cols-[120px_20px_1fr] pl-2 mt-1">
              <span>- Urusan</span><span>:</span>
              <div className="space-y-0.5">
                {data.urusan_pilihan_list?.length > 0 ? (
                  data.urusan_pilihan_list.map((u: string, idx: number) => (
                    <div key={idx} className="flex gap-2">
                      <span className="w-4">{idx + 1}.</span>
                      <span>{u}</span>
                    </div>
                  ))
                ) : (
                  <div>- (Nihil)</div>
                )}
              </div>
            </div>
            <div className="grid grid-cols-[120px_20px_1fr] pl-2 font-medium">
              <span>- Jumlah</span><span>:</span>
              <span>{data.urusan_pilihan_list?.length ?? 0} Urusan</span>
            </div>
          </div>
        </div>

        {/* B. Jumlah Program yang Diterima (Pusat, Provinsi, Kota) */}
        <div className="pl-2 mb-4">
          <p className="font-bold mb-2">B. Jumlah Program yang Diterima Kelurahan</p>
          
          {/* Pusat */}
          <p className="text-xs font-semibold pl-2 mb-1">1. Pemerintah Pusat</p>
          <table className="w-full border-collapse border border-slate-400 text-xs mb-3">
            <thead>
              <tr className="bg-slate-100 font-bold text-center">
                <th className="border border-slate-400 px-2 py-1 w-10">No</th>
                <th className="border border-slate-400 px-3 py-1 text-left">Nama Program</th>
                <th className="border border-slate-400 px-3 py-1 w-44 text-right">Besaran Anggaran (Rp)</th>
              </tr>
            </thead>
            <tbody>
              {data.program_pusat?.length > 0 ? (
                data.program_pusat.map((p: any, idx: number) => (
                  <tr key={idx}>
                    <td className="border border-slate-400 px-2 py-1 text-center">{idx + 1}</td>
                    <td className="border border-slate-400 px-3 py-1">{p.nama}</td>
                    <td className="border border-slate-400 px-3 py-1 text-right">{p.anggaran}</td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={3} className="border border-slate-400 px-3 py-1 text-center italic text-slate-500">Nihil</td></tr>
              )}
            </tbody>
          </table>

          {/* Provinsi */}
          <p className="text-xs font-semibold pl-2 mb-1">2. Pemerintah Provinsi (Bantuan Keuangan / Hibah)</p>
          <table className="w-full border-collapse border border-slate-400 text-xs mb-3">
            <thead>
              <tr className="bg-slate-100 font-bold text-center">
                <th className="border border-slate-400 px-2 py-1 w-10">No</th>
                <th className="border border-slate-400 px-3 py-1 text-left">Nama Program / Kegiatan</th>
                <th className="border border-slate-400 px-3 py-1 w-44 text-right">Besaran Anggaran (Rp)</th>
              </tr>
            </thead>
            <tbody>
              {data.program_provinsi?.length > 0 ? (
                data.program_provinsi.map((p: any, idx: number) => (
                  <tr key={idx}>
                    <td className="border border-slate-400 px-2 py-1 text-center">{idx + 1}</td>
                    <td className="border border-slate-400 px-3 py-1">{p.nama}</td>
                    <td className="border border-slate-400 px-3 py-1 text-right">{p.anggaran}</td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={3} className="border border-slate-400 px-3 py-1 text-center italic text-slate-500">Nihil</td></tr>
              )}
            </tbody>
          </table>

          {/* Kota */}
          <p className="text-xs font-semibold pl-2 mb-1">3. Pemerintah Kota Bontang</p>
          <table className="w-full border-collapse border border-slate-400 text-xs mb-3">
            <thead>
              <tr className="bg-slate-100 font-bold text-center">
                <th className="border border-slate-400 px-2 py-1 w-10">No</th>
                <th className="border border-slate-400 px-3 py-1 text-left">Nama Program / Kegiatan</th>
                <th className="border border-slate-400 px-3 py-1 w-44 text-right">Besaran Anggaran (Rp)</th>
              </tr>
            </thead>
            <tbody>
              {data.program_kota?.length > 0 ? (
                data.program_kota.map((p: any, idx: number) => (
                  <tr key={idx}>
                    <td className="border border-slate-400 px-2 py-1 text-center">{idx + 1}</td>
                    <td className="border border-slate-400 px-3 py-1">{p.nama}</td>
                    <td className="border border-slate-400 px-3 py-1 text-right">{p.anggaran}</td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={3} className="border border-slate-400 px-3 py-1 text-center italic text-slate-500">Nihil</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* C. Alokasi Keuangan & Anggaran APBD */}
        <div className="pl-2">
          <p className="font-bold mb-2">C. Alokasi Keuangan & Anggaran Kelurahan</p>
          <table className="w-full border-collapse border border-slate-400 text-xs">
            <thead>
              <tr className="bg-slate-100 font-bold">
                <th className="border border-slate-400 px-2 py-1 w-10 text-center">No</th>
                <th className="border border-slate-400 px-3 py-1 text-left">Sumber Pendanaan / Anggaran</th>
                <th className="border border-slate-400 px-3 py-1 w-44 text-right">Jumlah Nominal (Rp)</th>
                <th className="border border-slate-400 px-3 py-1 text-left">Keterangan / SKPD Pengampu</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-slate-400 px-2 py-1 text-center">1</td>
                <td className="border border-slate-400 px-3 py-1 font-medium">Alokasi APBD Kota Bontang</td>
                <td className="border border-slate-400 px-3 py-1 text-right">{data.alokasi_apbd || 'Rp 0,-'}</td>
                <td className="border border-slate-400 px-3 py-1">{data.skpd_pengampu || '-'}</td>
              </tr>
              <tr>
                <td className="border border-slate-400 px-2 py-1 text-center">2</td>
                <td className="border border-slate-400 px-3 py-1 font-medium">Bantuan Keuangan Pemerintah Pusat</td>
                <td className="border border-slate-400 px-3 py-1 text-right">{data.bankeu_pusat || 'Rp 0,-'}</td>
                <td className="border border-slate-400 px-3 py-1">APBN</td>
              </tr>
              <tr>
                <td className="border border-slate-400 px-2 py-1 text-center">3</td>
                <td className="border border-slate-400 px-3 py-1 font-medium">Bantuan Keuangan Pemerintah Provinsi</td>
                <td className="border border-slate-400 px-3 py-1 text-right">{data.bankeu_provinsi || 'Rp 0,-'}</td>
                <td className="border border-slate-400 px-3 py-1">Bankeu Pemprov Kaltim</td>
              </tr>
              <tr>
                <td className="border border-slate-400 px-2 py-1 text-center">4</td>
                <td className="border border-slate-400 px-3 py-1 font-medium">Bantuan Hibah / Swadaya Masyarakat</td>
                <td className="border border-slate-400 px-3 py-1 text-right">{data.hibah_swadaya || 'Rp 0,-'}</td>
                <td className="border border-slate-400 px-3 py-1">Partisipasi Swadaya</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* ==================== VI. KELEMBAGAAN MASYARAKAT KELURAHAN (LKK) ==================== */}
      <div className="mb-6">
        <h4 className="font-bold text-[12pt] underline uppercase mb-3">VI. KELEMBAGAAN MASYARAKAT KELURAHAN (LKK)</h4>
        <div className="space-y-4 pl-2">
          
          {/* 1. LPM */}
          <div>
            <p className="font-bold">1. Lembaga Pemberdayaan Masyarakat (LPM) atau sebutan lain :</p>
            <div className="grid grid-cols-[260px_20px_1fr] pl-4 mt-1">
              <span>- Jumlah Pengurus</span><span>:</span><span>{data.lpm_pengurus ?? 0} Orang</span>
              <span>- Jumlah Anggota</span><span>:</span><span>{data.lpm_anggota ?? 0} Orang</span>
              <span>- Jumlah Kegiatan per bulan</span><span>:</span><span>{data.lpm_kegiatan ?? 0} Kegiatan</span>
              <span>- Jumlah dana yang dikelola</span><span>:</span><span>{data.lpm_dana || 'Rp 0,-'}</span>
            </div>
          </div>

          {/* 2. PKK */}
          <div>
            <p className="font-bold">2. Tim Penggerak PKK Kelurahan :</p>
            <div className="grid grid-cols-[260px_20px_1fr] pl-4 mt-1">
              <span>- Jumlah Pengurus</span><span>:</span><span>{data.pkk_pengurus ?? 0} Orang</span>
              <span>- Jumlah Anggota</span><span>:</span><span>{data.pkk_anggota ?? 0} Orang</span>
              <span>- Jumlah Kegiatan per bulan</span><span>:</span><span>{data.pkk_kegiatan ?? 0} Kegiatan</span>
              <span>- Jumlah buku administrasi yang dikelola</span><span>:</span><span>{data.pkk_buku ?? 0} Buku</span>
              <span>- Jumlah dana yang dikelola</span><span>:</span><span>{data.pkk_dana || 'Rp 0,-'}</span>
            </div>
          </div>

          {/* 3. RT / RW */}
          <div>
            <p className="font-bold">3. Rukun Tetangga (RT) & Rukun Warga (RW) :</p>
            <div className="grid grid-cols-[260px_20px_1fr] pl-4 mt-1">
              <span>- Jumlah RW</span><span>:</span><span>{data.total_rw ?? 0} Buah</span>
              <span>- Jumlah RT</span><span>:</span><span>{data.total_rt ?? 0} Buah</span>
              <span>- Rata-rata insentif Ketua RW / bulan</span><span>:</span><span>{data.insentif_rw || 'Rp 0,-'}</span>
              <span>- Rata-rata insentif Ketua RT / bulan</span><span>:</span><span>{data.insentif_rt || 'Rp 0,-'}</span>
            </div>
          </div>

          {/* 4. Karang Taruna */}
          <div>
            <p className="font-bold">4. Karang Taruna :</p>
            <div className="grid grid-cols-[260px_20px_1fr] pl-4 mt-1">
              <span>- Jenis Karang Taruna</span><span>:</span><span>Kepemudaan (Jumlah Pengurus/Anggota: {data.karang_taruna_anggota ?? 0} Orang)</span>
              <span>- Jumlah Karang Taruna</span><span>:</span><span>{data.total_karang_taruna ?? 1} Buah</span>
            </div>
          </div>

          {/* 5. Lembaga Lainnya */}
          <div>
            <p className="font-bold">5. Lembaga Kemasyarakatan Lainnya :</p>
            <div className="pl-4 mt-1 space-y-1">
              {data.lkk_lainnya?.length > 0 ? (
                data.lkk_lainnya.map((l: any, idx: number) => (
                  <div key={idx} className="flex gap-2">
                    <span className="w-5">{idx + 1}.</span>
                    <span>{l.nama} (Jumlah Pengurus: {l.pengurus ?? 0} Orang)</span>
                  </div>
                ))
              ) : (
                <div className="italic text-slate-500">- (Nihil / Belum Ada Data)</div>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* ==================== VII. KETENTRAMAN, KETERTIBAN & PENANGGULANGAN BENCANA ==================== */}
      <div className="mb-6">
        <h4 className="font-bold text-[12pt] underline uppercase mb-3">VII. KETENTRAMAN, KETERTIBAN & PENANGGULANGAN BENCANA</h4>
        <div className="space-y-1 pl-2">
          <div className="grid grid-cols-[30px_260px_20px_1fr]">
            <span>1.</span><span>Jumlah Anggota Linmas</span><span>:</span><span>{data.linmas_anggota ?? 0} Orang</span>
          </div>
          <div className="grid grid-cols-[30px_260px_20px_1fr]">
            <span>2.</span><span>Jumlah Pos Kamling</span><span>:</span><span>{data.pos_kamling ?? 0} Pos</span>
          </div>
          <div className="grid grid-cols-[30px_260px_20px_1fr]">
            <span>3.</span><span>Jumlah Operasi Penertiban</span><span>:</span><span>{data.patroli_kali ?? 0} Kali</span>
          </div>
          
          {/* 4. Rincian Kasus Kriminal Memanjang ke Bawah */}
          <div className="grid grid-cols-[30px_260px_20px_1fr]">
            <span>4.</span><span>Jumlah Kejadian Kriminal</span><span>:</span><span>{data.total_kriminalitas ?? 0} Kasus</span>
          </div>
          <div className="pl-8 space-y-0.5 text-slate-800">
            <div className="grid grid-cols-[20px_240px_20px_1fr]">
              <span>a.</span><span>Pencurian</span><span>:</span><span>{data.kasus_pencurian ?? 0} Kali</span>
            </div>
            <div className="grid grid-cols-[20px_240px_20px_1fr]">
              <span>b.</span><span>Perkosaan / Asusila</span><span>:</span><span>{data.kasus_asusila ?? 0} Kali</span>
            </div>
            <div className="grid grid-cols-[20px_240px_20px_1fr]">
              <span>c.</span><span>Kenakalan Remaja</span><span>:</span><span>{data.kasus_remaja ?? 0} Kali</span>
            </div>
            <div className="grid grid-cols-[20px_240px_20px_1fr]">
              <span>d.</span><span>Pembunuhan</span><span>:</span><span>{data.kasus_pembunuhan ?? 0} Kali</span>
            </div>
            <div className="grid grid-cols-[20px_240px_20px_1fr]">
              <span>e.</span><span>Perampokan</span><span>:</span><span>{data.kasus_perampokan ?? 0} Kali</span>
            </div>
            <div className="grid grid-cols-[20px_240px_20px_1fr]">
              <span>f.</span><span>Penipuan</span><span>:</span><span>{data.kasus_penipuan ?? 0} Kali</span>
            </div>
          </div>

          <div className="grid grid-cols-[30px_260px_20px_1fr] mt-1">
            <span>5.</span><span>Jumlah Kejadian Bencana</span><span>:</span><span>{data.kejadian_bencana ?? 0} Kali</span>
          </div>
          <div className="grid grid-cols-[30px_260px_20px_1fr]">
            <span>6.</span><span>Jumlah Pos Bencana Alam</span><span>:</span><span>{data.posko_bencana ?? 0} Pos</span>
          </div>
          <div className="grid grid-cols-[30px_260px_20px_1fr]">
            <span>7.</span><span>Jumlah Pembalakan Liar</span><span>:</span><span>{data.pembalakan_liar ?? 0} Kali</span>
          </div>
          <div className="grid grid-cols-[30px_260px_20px_1fr]">
            <span>8.</span><span>Jumlah Pos Pengamanan Hutan Lindung</span><span>:</span><span>{data.pos_hutan ?? 0} Pos</span>
          </div>
        </div>
      </div>

      {/* ==================== TANDA TANGAN LURAH ==================== */}
      <div className="sign-container mt-10 flex justify-end page-break-avoid">
        <div className="text-center w-72">
          <p className="sign-date text-xs font-normal text-slate-800">
            Bontang, {data.tanggal_cetak || new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
          <p className="sign-phrase text-xs font-semibold text-slate-900 mt-1">
            Mengetahui,
          </p>
          <p className="sign-title text-xs font-bold text-slate-900">
            Lurah {data.nama_kelurahan || '-'}
          </p>
          <div className="sign-space h-16 my-2" />
          <p className="sign-name text-xs font-bold underline text-slate-900 uppercase tracking-wide">
            {data.nama_lurah || '-'}
          </p>
          <p className="sign-meta text-[11px] font-normal text-slate-800 mt-0.5">
            {data.pangkat_lurah || '-'}
          </p>
          <p className="sign-meta text-[11px] font-normal text-slate-800">
            NIP. {data.nip_lurah || '-'}
          </p>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// LIVE PDF PREVIEW MODAL COMPONENT
// ============================================================================

export interface MonografiPdfPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: MonografiRecord;
  fullDb?: Record<string, MonografiRecord>;
  scope?: string;
  tanggalCetak?: string;
}

export const MonografiPdfPreviewModal: React.FC<MonografiPdfPreviewModalProps> = ({
  isOpen,
  onClose,
  data,
  fullDb,
  scope,
  tanggalCetak,
}) => {
  const printAreaRef = useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  const rawNama = (data?.nama_kelurahan || '').trim();
  const currentScope = scope || (data as any)?.scope || '';

  const isKota = 
    currentScope === 'KOTA_BONTANG' ||
    rawNama === 'Kota Bontang' ||
    rawNama === 'KOTA_BONTANG' ||
    rawNama.toLowerCase() === 'se-kota bontang' ||
    data?.kode_wilayah === '64.74';

  const isKecamatan = 
    !isKota && (
      currentScope.startsWith('KEC_') ||
      rawNama.toLowerCase().startsWith('kecamatan') ||
      data?.kode_wilayah?.startsWith('64.74.0')
    );

  let cleanKecamatanName = '';
  if (isKecamatan) {
    if (currentScope === 'KEC_BONTANG_SELATAN' || rawNama.toLowerCase().includes('selatan')) {
      cleanKecamatanName = 'Bontang Selatan';
    } else if (currentScope === 'KEC_BONTANG_BARAT' || rawNama.toLowerCase().includes('barat')) {
      cleanKecamatanName = 'Bontang Barat';
    } else {
      cleanKecamatanName = 'Bontang Utara';
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md overflow-y-auto print:p-0 print:bg-white print:static">
      {/* Modal Card */}
      <div className="relative w-full max-w-5xl bg-white rounded-3xl shadow-2xl border border-[#D4AF37]/50 flex flex-col max-h-[92vh] overflow-hidden animate-fadeIn print:border-none print:shadow-none print:max-h-none print:rounded-none print:w-full">
        {/* Modal Top Bar (Hidden in Print) */}
        <div className="no-print p-4 bg-[#0A2540] border-b border-[#D4AF37]/30 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#D4AF37] to-amber-600 text-[#0A2540] flex items-center justify-center font-black shadow-md">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white tracking-wide">
                Pratinjau Cetak: {isKota ? 'Buku Kompilasi Monografi Wilayah se-Kota Bontang' : isKecamatan ? `Buku Kompilasi Monografi Wilayah Kecamatan ${cleanKecamatanName}` : `Buku Monografi Kelurahan ${data?.nama_kelurahan || ''}`}
              </h3>
              <p className="text-[11px] text-[#D4AF37] font-medium">
                {isKota || isKecamatan ? 'Kompilasi Data Monografi Wilayah - Format Resmi Administrasi Pemerintahan' : 'Struktur Hierarki Baku Romawi (I s.d. VII) - 1 Kolom Lurus ke Bawah (Data Riil Form)'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs rounded-xl shadow-lg flex items-center gap-2 cursor-pointer transition-all hover:scale-105 active:scale-95"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak Sekarang / Simpan PDF</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="Tutup Pratinjau"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Printable Document Container */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 bg-slate-100 print:bg-white print:p-0 print:overflow-visible">
          <div
            ref={printAreaRef}
            className="bg-white rounded-2xl shadow-xl border border-slate-200 print:border-none print:shadow-none print:rounded-none"
          >
            <MonografiPdfTemplate data={data} fullDb={fullDb} scope={scope} tanggalCetak={tanggalCetak} />
          </div>
        </div>

        {/* Modal Footer (Hidden in Print) */}
        <div className="no-print px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600 shrink-0">
          <div className="flex items-center gap-2 text-emerald-700 font-semibold">
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {isKota || isKecamatan
                ? 'Format Resmi Pemkot Bontang (Buku Kompilasi Monografi Wilayah)'
                : 'Format Resmi Pemkot Bontang (Romawi I - VII, 1 Kolom Lurus, Zero Dummy Data)'}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-200 font-medium text-slate-700 transition-colors cursor-pointer"
            >
              Tutup
            </button>
            <button
              onClick={handlePrint}
              className="px-4 py-1.5 bg-[#0A2540] hover:bg-[#12385f] text-[#D4AF37] font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak (A4)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
