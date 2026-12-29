'use client';

/**
 * ============================================================================
 * GOVSPHERE TAB PRESENCE TRACKER
 * ============================================================================
 * Mekanisme ringan untuk mendeteksi apakah masih ada tab GovSphere lain yang
 * aktif di browser yang sama. Dipakai untuk memutuskan sesi (logout paksa)
 * saat tab TERAKHIR ditutup, meski cookie sesi Supabase secara teknis masih
 * hidup (cookie session baru mati saat SELURUH proses browser quit, bukan
 * per-tab).
 *
 * Cara kerja:
 * - Setiap tab menulis heartbeat timestamp ke registry di localStorage setiap
 *   beberapa detik selama tab itu terbuka.
 * - Entry dianggap basi (stale) jika tidak diperbarui lebih dari STALE_MS,
 *   menandakan tab tsb sudah tertutup/crash tanpa sempat unregister.
 * - ID tab disimpan di sessionStorage: bertahan selama tab itu hidup (termasuk
 *   lintas navigasi SPA & refresh), tapi TIDAK ikut terbawa ke tab baru.
 */

const REGISTRY_KEY = 'govsphere_active_tabs';
const TAB_ID_KEY = 'govsphere_tab_id';
const STALE_MS = 6000;

function readRegistry(): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(REGISTRY_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeRegistry(reg: Record<string, number>): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(REGISTRY_KEY, JSON.stringify(reg));
  } catch {}
}

function pruneStale(reg: Record<string, number>): Record<string, number> {
  const now = Date.now();
  const next: Record<string, number> = {};
  Object.entries(reg).forEach(([id, ts]) => {
    if (now - ts < STALE_MS) next[id] = ts;
  });
  return next;
}

function generateTabId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/**
 * ID unik untuk tab fisik ini. Disimpan di sessionStorage sehingga tetap sama
 * selama tab ini hidup (navigasi SPA, refresh), tapi tab baru selalu dapat ID baru.
 */
export function getOrCreateTabId(): string {
  if (typeof window === 'undefined') return 'ssr';
  try {
    let id = sessionStorage.getItem(TAB_ID_KEY);
    if (!id) {
      id = generateTabId();
      sessionStorage.setItem(TAB_ID_KEY, id);
    }
    return id;
  } catch {
    return generateTabId();
  }
}

/** Apakah ada tab GovSphere LAIN (selain currentTabId) yang masih aktif? */
export function hasOtherActiveTabs(currentTabId: string): boolean {
  const reg = pruneStale(readRegistry());
  return Object.keys(reg).some((id) => id !== currentTabId);
}

export function registerTab(tabId: string): void {
  const reg = pruneStale(readRegistry());
  reg[tabId] = Date.now();
  writeRegistry(reg);
}

export function heartbeatTab(tabId: string): void {
  const reg = pruneStale(readRegistry());
  reg[tabId] = Date.now();
  writeRegistry(reg);
}

export function unregisterTab(tabId: string): void {
  const reg = readRegistry();
  delete reg[tabId];
  writeRegistry(reg);
}
