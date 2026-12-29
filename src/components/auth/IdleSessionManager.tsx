'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { 
  ShieldAlert, 
  Clock, 
  LogOut, 
  CheckCircle2 
} from 'lucide-react';
import { 
  getSimkerdaSession, 
  clearSimkerdaSession, 
  isSuperAdminRole, 
  SimkerdaUser 
} from '@/lib/simkerdaAuth';
import { supabase } from '@/lib/db';

// Timeout configurations in milliseconds
const SUPER_ADMIN_TIMEOUT_MS = 10 * 60 * 1000; // 10 Minutes
const DEFAULT_USER_TIMEOUT_MS = 15 * 60 * 1000; // 15 Minutes
const WARNING_COUNTDOWN_SECONDS = 60; // 60 Seconds modal countdown

export default function IdleSessionManager() {
  const router = useRouter();
  const pathname = usePathname();

  const [currentUser, setCurrentUser] = useState<SimkerdaUser | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isWarningOpen, setIsWarningOpen] = useState<boolean>(false);
  const [countdown, setCountdown] = useState<number>(WARNING_COUNTDOWN_SECONDS);
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);

  // References for tracking state across render cycles, background timers, and visibility changes
  const lastActivityRef = useRef<number>(Date.now());
  const isWarningOpenRef = useRef<boolean>(false);
  const isLoggingOutRef = useRef<boolean>(false);
  const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const prevAuthRef = useRef<boolean>(isAuthenticated);

  // Keep ref synchronized with state
  useEffect(() => {
    isWarningOpenRef.current = isWarningOpen;
  }, [isWarningOpen]);

  // Check and sync user authentication status
  const checkAuthStatus = useCallback(() => {
    if (typeof window === 'undefined') return;

    // Public auth pages shouldn't trigger idle monitor
    const isPublicAuthPage = pathname === '/login' || pathname === '/register' || pathname === '/simkerda/login';
    if (isPublicAuthPage) {
      setIsAuthenticated(false);
      setCurrentUser(null);
      return;
    }

    const stored = localStorage.getItem('govsphere_user_session') || localStorage.getItem('simkerda_user_session');
    if (stored) {
      try {
        const user = JSON.parse(stored);
        if (user && user.role) {
          setCurrentUser(user);
          setIsAuthenticated(true);
          return;
        }
      } catch {}
    }

    // Fallback: check Supabase session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        const user = getSimkerdaSession();
        setCurrentUser(user);
        setIsAuthenticated(true);
      } else {
        // If not on an authenticated session, check if there's active session
        const session = getSimkerdaSession();
        if (session && stored) {
          setCurrentUser(session);
          setIsAuthenticated(true);
        } else {
          setIsAuthenticated(false);
          setCurrentUser(null);
        }
      }
    });
  }, [pathname]);

  // Listen to auth changes and initial load
  useEffect(() => {
    checkAuthStatus();

    const handleAuthChange = () => {
      checkAuthStatus();
    };

    window.addEventListener('govsphere_auth_changed', handleAuthChange);
    const { data: authListener } = supabase.auth.onAuthStateChange(() => {
      checkAuthStatus();
    });

    return () => {
      window.removeEventListener('govsphere_auth_changed', handleAuthChange);
      authListener.subscription.unsubscribe();
    };
  }, [checkAuthStatus]);

  // Determine timeout duration based on user role
  const isSuperAdmin = isSuperAdminRole(currentUser?.role);
  const idleTimeoutMs = isSuperAdmin ? SUPER_ADMIN_TIMEOUT_MS : DEFAULT_USER_TIMEOUT_MS;
  const timeoutMinutes = isSuperAdmin ? 10 : 15;

  // Initialize last activity from storage on mount (abaikan jika timestamp basi melampaui timeout)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const now = Date.now();
      const storedActivity = Number(localStorage.getItem('govsphere_last_activity') || 0);
      const isStaleOrInvalid =
        !storedActivity ||
        isNaN(storedActivity) ||
        storedActivity <= 0 ||
        (now - storedActivity >= idleTimeoutMs) ||
        storedActivity > now;

      if (!isStaleOrInvalid) {
        lastActivityRef.current = storedActivity;
      } else {
        lastActivityRef.current = now;
        try {
          localStorage.setItem('govsphere_last_activity', String(now));
        } catch {}
      }
    }
  }, [idleTimeoutMs]);

  // Deteksi transisi login baru: saat user baru saja sukses login (!prevAuthRef.current && isAuthenticated),
  // langsung reset lastActivityRef.current dan perbarui govsphere_last_activity di localStorage
  useEffect(() => {
    if (!prevAuthRef.current && isAuthenticated) {
      const now = Date.now();
      lastActivityRef.current = now;
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('govsphere_last_activity', String(now));
        } catch {}
      }
      if (isWarningOpenRef.current) {
        setIsWarningOpen(false);
        setCountdown(WARNING_COUNTDOWN_SECONDS);
        if (countdownIntervalRef.current) {
          clearInterval(countdownIntervalRef.current);
          countdownIntervalRef.current = null;
        }
      }
    }
    prevAuthRef.current = isAuthenticated;
  }, [isAuthenticated]);

  // Handle immediate logout execution
  const executeLogout = useCallback(async (reason: 'idle_timeout' | 'user_action' = 'idle_timeout') => {
    if (isLoggingOutRef.current) return;
    isLoggingOutRef.current = true;
    setIsLoggingOut(true);
    setIsWarningOpen(false);

    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }

    try {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('govsphere_last_activity');
      }
      // Putuskan sesi Supabase Auth yang sesungguhnya (JWT/cookie), bukan
      // cuma salinan lokalnya. Tanpa ini, sesi Supabase tetap hidup dan
      // AuthContext/AuthGuard akan membangun ulang login secara otomatis
      // pada kunjungan berikutnya walau pengguna "sudah di-logout".
      await supabase.auth.signOut();
      await clearSimkerdaSession();
    } catch (err) {
      console.error('[IdleSessionManager] Error during clearSimkerdaSession:', err);
    } finally {
      setIsLoggingOut(false);
      setIsAuthenticated(false);
      isLoggingOutRef.current = false;
      if (reason === 'idle_timeout') {
        router.push('/login?reason=idle_timeout');
      } else {
        router.push('/login');
      }
    }
  }, [router]);

  // Reset idle timer when user interacts or clicks "Tetap Masuk"
  const resetTimer = useCallback(() => {
    const now = Date.now();
    lastActivityRef.current = now;
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('govsphere_last_activity', String(now));
      } catch {}
    }
    if (isWarningOpenRef.current) {
      setIsWarningOpen(false);
      setCountdown(WARNING_COUNTDOWN_SECONDS);
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = null;
      }
    }
  }, []);

  // Check inactivity state using absolute timestamp calculation
  const checkInactivityState = useCallback(() => {
    if (!isAuthenticated || isLoggingOutRef.current) return;

    const now = Date.now();
    if (typeof window !== 'undefined') {
      const storedActivity = Number(localStorage.getItem('govsphere_last_activity') || 0);
      if (storedActivity > lastActivityRef.current) {
        lastActivityRef.current = storedActivity;
      }
    }

    const idleTime = now - lastActivityRef.current;
    const maxAllowedTime = idleTimeoutMs;
    const warningDuration = WARNING_COUNTDOWN_SECONDS * 1000;

    // 1. Jika waktu idle sudah melampaui batas maksimum (misal tab di background melewati timeout), langsung logout seketika
    if (idleTime >= maxAllowedTime) {
      executeLogout('idle_timeout');
      return;
    }

    // 2. Jika waktu idle memasuki jendela peringatan (60 detik terakhir)
    if (idleTime >= maxAllowedTime - warningDuration) {
      const remainingSeconds = Math.max(0, Math.ceil((maxAllowedTime - idleTime) / 1000));
      setCountdown(remainingSeconds);
      if (!isWarningOpenRef.current) {
        setIsWarningOpen(true);
      }
    } else {
      // Jika waktu idle belum mencapai peringatan (misal ada interaksi di tab lain)
      if (isWarningOpenRef.current) {
        setIsWarningOpen(false);
        setCountdown(WARNING_COUNTDOWN_SECONDS);
      }
    }
  }, [isAuthenticated, idleTimeoutMs, executeLogout]);

  // Register global activity event listeners (mousemove, keydown, click, scroll, touchstart)
  useEffect(() => {
    if (!isAuthenticated) return;

    let lastThrottle = 0;
    const handleUserActivity = () => {
      const now = Date.now();
      // Throttle event handling to once every 1000ms for optimal performance
      if (now - lastThrottle < 1000) return;
      lastThrottle = now;

      // Only update timestamp if warning modal is not active
      if (!isWarningOpenRef.current) {
        lastActivityRef.current = now;
        try {
          localStorage.setItem('govsphere_last_activity', String(now));
        } catch {}
      }
    };

    const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];
    events.forEach((evt) => {
      window.addEventListener(evt, handleUserActivity, { passive: true });
    });

    // Synchronize activity across multiple open tabs via localStorage event
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'govsphere_last_activity' && e.newValue) {
        const foreignTime = Number(e.newValue);
        if (!isNaN(foreignTime) && foreignTime > lastActivityRef.current) {
          lastActivityRef.current = foreignTime;
          if (isWarningOpenRef.current) {
            setIsWarningOpen(false);
            setCountdown(WARNING_COUNTDOWN_SECONDS);
          }
        }
      }
    };
    window.addEventListener('storage', handleStorageChange);

    return () => {
      events.forEach((evt) => {
        window.removeEventListener(evt, handleUserActivity);
      });
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [isAuthenticated]);

  // Tab visibility and window focus detection (Immediate sync when returning to tab)
  useEffect(() => {
    if (!isAuthenticated) return;

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible' || document.hasFocus()) {
        checkInactivityState();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
    };
  }, [isAuthenticated, checkInactivityState]);

  // Background monitor interval (runs continuously every 1 second)
  useEffect(() => {
    if (!isAuthenticated) {
      if (isWarningOpen) setIsWarningOpen(false);
      return;
    }

    const checkTimer = setInterval(() => {
      checkInactivityState();
    }, 1000);

    return () => clearInterval(checkTimer);
  }, [isAuthenticated, checkInactivityState, isWarningOpen]);

  // Modal warning countdown timer using absolute timestamp calculation (resilient to tab switching)
  useEffect(() => {
    if (isWarningOpen && isAuthenticated) {
      const updateModalCountdown = () => {
        const now = Date.now();
        if (typeof window !== 'undefined') {
          const storedActivity = Number(localStorage.getItem('govsphere_last_activity') || 0);
          if (storedActivity > lastActivityRef.current) {
            lastActivityRef.current = storedActivity;
          }
        }

        const idleTime = now - lastActivityRef.current;
        const maxAllowedTime = idleTimeoutMs;
        const remainingSeconds = Math.max(0, Math.ceil((maxAllowedTime - idleTime) / 1000));

        if (idleTime >= maxAllowedTime || remainingSeconds <= 0) {
          if (countdownIntervalRef.current) {
            clearInterval(countdownIntervalRef.current);
            countdownIntervalRef.current = null;
          }
          setCountdown(0);
          executeLogout('idle_timeout');
        } else if (idleTime < maxAllowedTime - WARNING_COUNTDOWN_SECONDS * 1000) {
          // User was active in another tab, dismiss warning
          setIsWarningOpen(false);
          setCountdown(WARNING_COUNTDOWN_SECONDS);
          if (countdownIntervalRef.current) {
            clearInterval(countdownIntervalRef.current);
            countdownIntervalRef.current = null;
          }
        } else {
          setCountdown(remainingSeconds);
        }
      };

      // Immediate calculation on modal open
      updateModalCountdown();

      // Frequent tick (every 500ms) to ensure accurate second decrement
      countdownIntervalRef.current = setInterval(updateModalCountdown, 500);
    } else {
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = null;
      }
    }

    return () => {
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = null;
      }
    };
  }, [isWarningOpen, isAuthenticated, idleTimeoutMs, executeLogout]);

  // If user is not authenticated or modal is not active, do not render modal UI
  if (!isAuthenticated || !isWarningOpen) {
    return null;
  }

  // Calculate countdown percentage for progress visual
  const progressPercent = ((WARNING_COUNTDOWN_SECONDS - countdown) / WARNING_COUNTDOWN_SECONDS) * 100;

  return (
    <div 
      className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="idle-modal-title"
    >
      <div className="relative w-full max-w-md bg-[#0A2540] border border-[#D4AF37]/40 shadow-2xl shadow-amber-500/10 rounded-2xl p-6 sm:p-7 text-white overflow-hidden transform transition-all animate-scale-up">
        {/* Ambient Top Glow */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-64 h-64 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />

        {/* Header with Warning Icon */}
        <div className="relative flex flex-col items-center text-center space-y-3">
          <div className="w-16 h-16 rounded-full bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 animate-pulse shadow-lg shadow-amber-500/20">
            <Clock className="w-8 h-8 text-[#D4AF37]" />
          </div>

          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold tracking-wider uppercase bg-amber-400/10 text-amber-300 border border-amber-400/30 mb-2">
              <ShieldAlert className="w-3.5 h-3.5" />
              Peringatan Inaktivitas Sesi
            </span>
            <h3 id="idle-modal-title" className="text-xl font-extrabold text-white tracking-tight">
              Sesi Anda Akan Segera Berakhir
            </h3>
          </div>

          <p className="text-sm text-slate-300 leading-relaxed max-w-sm">
            Sesi Anda akan segera berakhir karena tidak ada aktivitas. Sistem akan mengeluarkan akun Anda secara otomatis demi keamanan.
          </p>
        </div>

        {/* Countdown Box & Progress Bar */}
        <div className="my-6 bg-[#071526] border border-white/10 rounded-xl p-4 flex flex-col items-center justify-center relative overflow-hidden">
          <div className="flex items-baseline gap-2 mb-2">
            <span className="text-4xl font-black text-amber-400 tracking-tight font-mono">
              {countdown}
            </span>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Detik Tersisa
            </span>
          </div>

          {/* Progress bar */}
          <div className="w-full bg-slate-800/80 rounded-full h-2 overflow-hidden border border-white/5">
            <div 
              className="h-full bg-gradient-to-r from-[#D4AF37] to-amber-500 transition-all duration-500 ease-linear rounded-full"
              style={{ width: `${Math.max(0, 100 - progressPercent)}%` }}
            />
          </div>

          <div className="w-full flex justify-between items-center text-[10px] text-slate-400 mt-2.5 pt-2 border-t border-white/5">
            <span>Role: <strong className="text-amber-300">{currentUser?.role || 'USER'}</strong></span>
            <span>Batas Inaktif: <strong className="text-slate-200">{timeoutMinutes} Menit</strong></span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
          {/* Keluar Sekarang */}
          <button
            type="button"
            disabled={isLoggingOut}
            onClick={() => executeLogout('user_action')}
            className="flex-1 py-3 px-4 rounded-xl border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-300 hover:text-red-200 font-bold text-xs transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar Sekarang</span>
          </button>

          {/* Tetap Masuk */}
          <button
            type="button"
            disabled={isLoggingOut}
            onClick={resetTimer}
            className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] hover:from-amber-300 hover:to-amber-400 text-[#0A2540] font-extrabold text-xs shadow-lg shadow-amber-500/20 hover:shadow-amber-500/40 transition-all flex items-center justify-center gap-2 active:scale-95 hover:scale-[1.02]"
          >
            <CheckCircle2 className="w-4 h-4 text-[#0A2540]" />
            <span>Tetap Masuk</span>
          </button>
        </div>
      </div>
    </div>
  );
}
