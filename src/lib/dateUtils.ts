/**
 * Menghasilkan daftar tahun dari tahun awal hingga tahun berjalan saat ini.
 * Pilihan tahun baru (misal 2027) hanya akan otomatis muncul jika kalender sudah berganti tahun.
 * 
 * @param startYear Tahun awal arsip data (default: 2020)
 * @returns Array tahun terurut descending [2026, 2025, 2024, ...]
 */
export const getAvailableYearsUntilCurrent = (startYear = 2020): number[] => {
  const currentYear = new Date().getFullYear();
  const years: number[] = [];
  
  for (let y = currentYear; y >= startYear; y--) {
    years.push(y);
  }
  return years;
};
