export const categories = [
  'Pemerintah Provinsi/Kabupaten/Kota',
  'Kementerian / Lembaga',
  'Swasta / Perusahaan',
  'Perguruan Tinggi / Kampus',
  'Organisasi / NGO',
  'Lainnya',
];

export function needsNip(category: string) {
  return category === categories[0] || category === categories[1] || category === 'Pemda Lain (KSDD)';
}

export type ProfileFields = {
  full_name: string;
  institution_name: string;
  institution_category: string;
  city_origin: string;
  phone_number: string;
  nip: string;
  position_title: string;
};

export function profileError(profile?: Partial<ProfileFields> | null) {
  if (!profile?.full_name?.trim()) return 'Isi nama lengkap penanggung jawab.';
  const category = profile.institution_category || '';
  if (!categories.includes(category)) return 'Pilih kategori instansi.';
  if (!profile.institution_name?.trim() || !profile.city_origin?.trim()) return 'Isi nama instansi dan kota asal.';
  if (needsNip(category) && !/^\d{18}$/.test(profile.nip || '')) return 'NIP wajib terdiri dari 18 angka.';
  if (!/^(08|62)\d{8,13}$/.test((profile.phone_number || '').replace(/[\s+\-]/g,''))) {
    return 'Masukkan nomor WhatsApp aktif yang diawali 08 atau 62.';
  }
  if (!profile.position_title?.trim()) return 'Isi jabatan atau unit kerja.';
  return '';
}
