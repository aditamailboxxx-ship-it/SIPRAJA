/**
 * Menghasilkan daftar tahun dari tahun awal hingga tahun berjalan saat ini.
 * Pilihan tahun baru (misal 2027) hanya akan otomatis muncul jika kalender sudah berganti tahun.
 * 
 * @param startYear Tahun awal arsip data (default: 2020)
 * @returns Array tahun terurut descending [2026, 2025, 2024, ...]
 */
export const getAvailableYearsUntilCurrent = (startYear = 2020): number[] => {
  const currentYear = reportingYear();
  const years: number[] = [];
  
  for (let y = currentYear; y >= startYear; y--) {
    years.push(y);
  }
  return years;
};

export function reportingYear(date = new Date()): number {
  return Number(new Intl.DateTimeFormat('en-US',{year:'numeric',timeZone:'Asia/Makassar'}).format(date));
}
export function macroWindow(end = reportingYear()) {
  return Array.from({length:5}, (_,i)=>String(end-4+i));
}
