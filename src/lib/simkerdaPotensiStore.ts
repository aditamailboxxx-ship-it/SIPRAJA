import { supabase } from '@/lib/db';

export interface SimkerdaPotensi {
  id: string;
  kategoriProgram: string;
  namaProgram: string;
  opdPengampu: string;
  urusan: string;
  potensiDokumen: string;
  created_at?: string;
  updated_at?: string;
}

export const INITIAL_SIMKERDA_POTENSI: SimkerdaPotensi[] = [];

const LOCAL_STORAGE_KEY = 'simkerda_potensi_db';

// Get local data
export function getSimkerdaPotensi(): SimkerdaPotensi[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

// Fetch real data directly from Supabase
export async function fetchSimkerdaPotensiFromSupabase(): Promise<SimkerdaPotensi[]> {
  try {
    const { data, error } = await supabase
      .from('simkerda_potensi')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.warn('Could not fetch simkerda_potensi from Supabase, using local fallback:', error.message);
      return getSimkerdaPotensi();
    }

    if (data && Array.isArray(data)) {
      const mapped: SimkerdaPotensi[] = data.map((row: any) => ({
        id: row.id,
        kategoriProgram: row.kategori_program,
        namaProgram: row.nama_program,
        opdPengampu: row.opd_pengampu,
        urusan: row.urusan,
        potensiDokumen: row.potensi_dokumen,
        created_at: row.created_at,
        updated_at: row.updated_at,
      }));

      if (typeof window !== 'undefined') {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(mapped));
      }
      return mapped;
    }

    if (typeof window !== 'undefined') {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify([]));
    }
    return [];
  } catch (err) {
    console.error('Error fetching simkerda_potensi:', err);
    return getSimkerdaPotensi();
  }
}

// Save or Update Potensi Item in Supabase & Local Cache
export async function saveSimkerdaPotensi(
  item: SimkerdaPotensi
): Promise<{ success: boolean; data?: SimkerdaPotensi; error?: string }> {
  try {
    const list = getSimkerdaPotensi();
    const existingIndex = list.findIndex((p) => p.id === item.id);
    const updatedItem: SimkerdaPotensi = {
      ...item,
      updated_at: new Date().toISOString(),
      created_at: item.created_at || new Date().toISOString(),
    };

    let updatedList: SimkerdaPotensi[];
    if (existingIndex >= 0) {
      updatedList = [...list];
      updatedList[existingIndex] = updatedItem;
    } else {
      updatedList = [updatedItem, ...list];
    }

    if (typeof window !== 'undefined') {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updatedList));
      window.dispatchEvent(new Event('simkerda_potensi_updated'));
      window.dispatchEvent(new Event('storage'));
    }

    // Upsert to Supabase
    try {
      await supabase.from('simkerda_potensi').upsert({
        id: updatedItem.id,
        kategori_program: updatedItem.kategoriProgram,
        nama_program: updatedItem.namaProgram,
        opd_pengampu: updatedItem.opdPengampu,
        urusan: updatedItem.urusan,
        potensi_dokumen: updatedItem.potensiDokumen,
        created_at: updatedItem.created_at,
        updated_at: updatedItem.updated_at,
      });
    } catch (e) {
      console.warn('Supabase upsert warning for simkerda_potensi:', e);
    }

    return { success: true, data: updatedItem };
  } catch (err: any) {
    console.error('Error saving simkerda_potensi:', err);
    return { success: false, error: err.message || 'Gagal menyimpan data potensi' };
  }
}

// Delete Potensi Item from Supabase & Local Cache
export async function deleteSimkerdaPotensi(
  id: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const list = getSimkerdaPotensi();
    const filtered = list.filter((p) => p.id !== id);

    if (typeof window !== 'undefined') {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(filtered));
      window.dispatchEvent(new Event('simkerda_potensi_updated'));
      window.dispatchEvent(new Event('storage'));
    }

    // Delete from Supabase
    try {
      await supabase.from('simkerda_potensi').delete().eq('id', id);
    } catch (e) {
      console.warn('Supabase delete warning for simkerda_potensi:', e);
    }

    return { success: true };
  } catch (err: any) {
    console.error('Error deleting simkerda_potensi:', err);
    return { success: false, error: err.message || 'Gagal menghapus data potensi' };
  }
}
