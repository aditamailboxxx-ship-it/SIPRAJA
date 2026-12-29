'use client';

import React, { createContext, useContext, useEffect, useState, useMemo, useCallback } from 'react';
import { supabase } from '@/lib/db';
import {
  SimkerdaUser,
  AppRole,
  normalizeUserRole,
  getSimkerdaSession,
  setSimkerdaSession,
  clearSimkerdaSession,
  getCurrentUserFromSupabase,
  logoutSimkerda,
  isSuperAdminRole,
  isTkksdRole,
  isAdminOpdRole,
  isAdminKecamatanRole,
  isAdminKelurahanRole,
  isInternalRole,
} from '@/lib/simkerdaAuth';

export interface AuthContextType {
  user: SimkerdaUser | null;
  role: AppRole;
  isAuthenticated: boolean;
  isLoading: boolean;
  isSuperAdmin: boolean;
  isTkksd: boolean;
  isAdminOpd: boolean;
  isAdminKecamatan: boolean;
  isAdminKelurahan: boolean;
  isKecKel: boolean;
  isInternal: boolean;
  refreshUser: () => Promise<SimkerdaUser | null>;
  logout: () => Promise<void>;
  setUser: (user: SimkerdaUser | null) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export { normalizeUserRole };

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUserState] = useState<SimkerdaUser | null>(() => getSimkerdaSession());
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const setUser = useCallback((newUser: SimkerdaUser | null) => {
    setUserState(newUser);
    if (newUser) {
      setSimkerdaSession(newUser);
    } else {
      clearSimkerdaSession();
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const fresh = await getCurrentUserFromSupabase();
      setUserState(fresh);
      return fresh;
    } catch (err) {
      console.warn('[AuthContext] Error refreshing user:', err);
      return null;
    }
  }, []);

  const logout = useCallback(async () => {
    setUserState(null);
    await logoutSimkerda();
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function initAuth() {
      try {
        const local = getSimkerdaSession();
        if (local && isMounted) {
          setUserState(local);
        }
        const fresh = await getCurrentUserFromSupabase();
        if (isMounted) {
          if (fresh) {
            setUserState(fresh);
          }
          setIsLoading(false);
        }
      } catch (err) {
        if (isMounted) setIsLoading(false);
      }
    }

    initAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!isMounted) return;
      if (!session) {
        setUserState(null);
        clearSimkerdaSession();
      } else {
        const fresh = await getCurrentUserFromSupabase();
        if (isMounted && fresh) {
          setUserState(fresh);
        }
      }
    });

    const handleStorageChange = () => {
      if (isMounted) {
        setUserState(getSimkerdaSession());
      }
    };
    window.addEventListener('govsphere_auth_changed', handleStorageChange);
    window.addEventListener('storage', handleStorageChange);

    return () => {
      isMounted = false;
      subscription?.unsubscribe();
      window.removeEventListener('govsphere_auth_changed', handleStorageChange);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  const role = useMemo(() => normalizeUserRole(user?.role), [user?.role]);
  const isSuperAdmin = useMemo(() => isSuperAdminRole(role), [role]);
  const isTkksd = useMemo(() => isTkksdRole(role), [role]);
  const isAdminOpd = useMemo(() => isAdminOpdRole(role), [role]);
  const isAdminKecamatan = useMemo(() => isAdminKecamatanRole(role), [role]);
  const isAdminKelurahan = useMemo(() => isAdminKelurahanRole(role), [role]);
  const isKecKel = useMemo(() => isAdminKecamatan || isAdminKelurahan, [isAdminKecamatan, isAdminKelurahan]);
  const isInternal = useMemo(() => isInternalRole(role), [role]);
  const isAuthenticated = useMemo(() => !!user && role !== 'TAMU', [user, role]);

  const value = useMemo(
    () => ({
      user,
      role,
      isAuthenticated,
      isLoading,
      isSuperAdmin,
      isTkksd,
      isAdminOpd,
      isAdminKecamatan,
      isAdminKelurahan,
      isKecKel,
      isInternal,
      refreshUser,
      logout,
      setUser,
    }),
    [
      user,
      role,
      isAuthenticated,
      isLoading,
      isSuperAdmin,
      isTkksd,
      isAdminOpd,
      isAdminKecamatan,
      isAdminKelurahan,
      isKecKel,
      isInternal,
      refreshUser,
      logout,
      setUser,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    // Fallback if component is outside provider
    const session = getSimkerdaSession();
    const role = normalizeUserRole(session?.role);
    return {
      user: session,
      role,
      isAuthenticated: !!session && role !== 'TAMU',
      isLoading: false,
      isSuperAdmin: isSuperAdminRole(role),
      isTkksd: isTkksdRole(role),
      isAdminOpd: isAdminOpdRole(role),
      isAdminKecamatan: isAdminKecamatanRole(role),
      isAdminKelurahan: isAdminKelurahanRole(role),
      isKecKel: isAdminKecamatanRole(role) || isAdminKelurahanRole(role),
      isInternal: isInternalRole(role),
      refreshUser: getCurrentUserFromSupabase,
      logout: logoutSimkerda,
      setUser: () => {},
    };
  }
  return context;
};

export default AuthContext;
