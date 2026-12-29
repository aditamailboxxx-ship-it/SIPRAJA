'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/db';
import { getRememberMePreference, clearSimkerdaSession } from '@/lib/simkerdaAuth';
import {
  getOrCreateTabId,
  hasOtherActiveTabs,
  registerTab,
  heartbeatTab,
  unregisterTab,
} from '@/lib/tabPresence';

const FRESH_LOGIN_FLAG = 'govsphere_fresh_login';
const HEARTBEAT_MS = 2000;

/**
 * Dipasang SEKALI di root layout (src/app/layout.tsx), bukan di AuthGuard.
 * AuthGuard mount ulang setiap kali pengguna pindah antar-modul (mis. /portal
 * -> /adpem), padahal itu masih tab fisik yang sama - kalau logika deteksi
 * "tab terakhir tertutup" ditaruh di sana, navigasi biasa akan salah terdeteksi
 * sebagai "tab baru" dan memaksa logout tanpa alasan. Root layout hanya benar-benar
 * mount sekali per tab fisik (tidak remount saat navigasi SPA antar-section).
 *
 * Alur:
 * 1. Kalau "Ingat Saya" aktif -> lewati semua pengecekan, cukup daftarkan tab.
 * 2. Kalau tidak aktif -> cek apakah tab ini baru saja login (flag sessionStorage
 *    dari login/page.tsx). Jika ya, lewati (jangan langsung logout diri sendiri).
 * 3. Kalau bukan tab baru login DAN tidak ada tab GovSphere lain yang masih
 *    aktif (heartbeat registry kosong) -> berarti semua tab sebelumnya sudah
 *    benar-benar tertutup. Paksa signOut walau cookie sesi masih teknisnya hidup.
 */
export default function TabSessionGuard() {
  const router = useRouter();
  const checked = useRef(false);

  useEffect(() => {
    let cancelled = false;
    let heartbeatInterval: ReturnType<typeof setInterval> | null = null;

    async function init() {
      // React dapat memasang ulang efek sebelum pekerjaan asinkron dimulai.
      // Hanya efek yang masih aktif boleh mengambil penanda login satu kali.
      await Promise.resolve();
      if (cancelled) return;
      const tabId = getOrCreateTabId();
      const remember = getRememberMePreference();

      if (!checked.current) {
        let justLoggedInHere = false;
        try {
          justLoggedInHere = sessionStorage.getItem(FRESH_LOGIN_FLAG) === '1';
          sessionStorage.removeItem(FRESH_LOGIN_FLAG);
        } catch {}

        const otherTabsAlive = hasOtherActiveTabs(tabId);

        if (!remember && !justLoggedInHere && !otherTabsAlive) {
          try {
            const { data: { session } } = await supabase.auth.getSession();
            if (cancelled) return;
            if (session) {
              // Putuskan sesi Supabase Auth yang sesungguhnya. Sebelumnya di
              // sini hanya clearSimkerdaSession() (menghapus salinan lokal),
              // sehingga token Supabase tetap valid dan pengguna otomatis
              // "login lagi" begitu tab/halaman dibuka kembali.
              if (typeof window !== 'undefined') {
                try {
                  localStorage.removeItem('govsphere_last_activity');
                } catch {}
              }
              await supabase.auth.signOut();
              await clearSimkerdaSession();
              router.replace('/login');
              return;
            }
          } catch (err) {
            console.warn('[TabSessionGuard] Gagal memeriksa sesi:', err);
          }
        }

        checked.current = true;
      }

      if (!cancelled) {
        registerTab(tabId);
        heartbeatInterval = setInterval(() => {
          heartbeatTab(tabId);
        }, HEARTBEAT_MS);
      }
    }

    init();

    const handleUnload = () => {
      unregisterTab(getOrCreateTabId());
    };
    window.addEventListener('beforeunload', handleUnload);
    window.addEventListener('pagehide', handleUnload);

    return () => {
      cancelled = true;
      if (heartbeatInterval) clearInterval(heartbeatInterval);
      window.removeEventListener('beforeunload', handleUnload);
      window.removeEventListener('pagehide', handleUnload);
    };
  }, [router]);

  return null;
}
