'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { supabase } from '@/lib/db';
import { getSimkerdaSession, getCurrentUserFromSupabase, setSimkerdaSession } from '@/lib/simkerdaAuth';
import { RefreshCw, Shield } from 'lucide-react';

interface AuthGuardProps {
  children: React.ReactNode;
}

export const AuthGuard: React.FC<AuthGuardProps> = ({ children }) => {
  const router = useRouter();
  const pathname = usePathname();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let isMounted = true;
    let settled = false;

    // Safety fallback: jika pengecekan sesi menggantung (mis. network lambat/hang),
    // paksa redirect ke /login setelah 4 detik alih-alih stuck selamanya di layar
    // "MEMVERIFIKASI SESI KEAMANAN...".
    const timeoutId = setTimeout(() => {
      if (!settled && isMounted) {
        settled = true;
        setIsAuthenticated(false);
        setIsLoading(false);
        const redirectUrl = `/login?redirectTo=${encodeURIComponent(pathname || '/portal')}&callbackUrl=${encodeURIComponent(pathname || '/portal')}`;
        router.replace(redirectUrl);
      }
    }, 4000);

    async function checkAuth() {
      try {
        // 1. Fast local check
        const localUser = getSimkerdaSession();
        
        // 2. Validate session with Supabase Auth
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error || !session) {
          if (isMounted && !settled) {
            settled = true;
            clearTimeout(timeoutId);
            setIsAuthenticated(false);
            setIsLoading(false);
            const redirectUrl = `/login?redirectTo=${encodeURIComponent(pathname || '/portal')}&callbackUrl=${encodeURIComponent(pathname || '/portal')}`;
            router.replace(redirectUrl);
          }
          return;
        }

        // Sync local session if needed
        if (!localUser) {
          const freshUser = await getCurrentUserFromSupabase();
          if (freshUser) {
            setSimkerdaSession(freshUser);
          }
        }

        if (isMounted && !settled) {
          settled = true;
          clearTimeout(timeoutId);
          setIsAuthenticated(true);
          setIsLoading(false);
        }
      } catch (err) {
        console.error('[AuthGuard] Auth check error:', err);
        if (isMounted && !settled) {
          settled = true;
          clearTimeout(timeoutId);
          setIsAuthenticated(false);
          setIsLoading(false);
          router.replace(`/login?redirectTo=${encodeURIComponent(pathname || '/portal')}`);
        }
      }
    }

    checkAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session && isMounted) {
        setIsAuthenticated(false);
        router.replace(`/login?redirectTo=${encodeURIComponent(pathname || '/portal')}`);
      }
    });

    return () => {
      isMounted = false;
      clearTimeout(timeoutId);
      subscription?.unsubscribe();
    };
  }, [router, pathname]);

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#071526] text-white flex flex-col items-center justify-center font-sans relative overflow-hidden bg-pattern-grid">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-[#D4AF37]/10 rounded-full blur-[140px] pointer-events-none" />
        
        <div className="relative z-10 flex flex-col items-center text-center space-y-4 p-6">
          <div className="w-16 h-16 rounded-2xl bg-[#0A2540] border border-[#D4AF37]/40 flex items-center justify-center shadow-xl">
            <img 
              src="/logo-bontang.png" 
              alt="Logo Pemkot Bontang" 
              className="h-10 w-auto object-contain drop-shadow" 
            />
          </div>

          <div className="flex items-center gap-2 text-[#D4AF37]">
            <RefreshCw className="w-4 h-4 animate-spin" />
            <span className="text-xs font-bold tracking-wider uppercase">Memverifikasi Sesi Keamanan...</span>
          </div>

          <p className="text-[11px] text-slate-400 max-w-xs">
            SIPRAJA &bull; Sistem Informasi Pemerintahan dan Kerja Sama | Setda Kota Bontang
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};

export default AuthGuard;
