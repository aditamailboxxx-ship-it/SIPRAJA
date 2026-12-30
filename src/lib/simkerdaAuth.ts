import { supabase } from '@/lib/db';
import { profileError } from '@/lib/registration';

export type AppRole =
  | 'SUPER_ADMIN'
  | 'TKKSD'
  | 'ADMIN_OPD'
  | 'ADMIN_KECAMATAN'
  | 'ADMIN_KELURAHAN'
  | 'MITRA'
  | 'TAMU';

export interface SimkerdaUser {
  needsProfile?: boolean;
  id: string;
  auth_user_id?: string;
  name: string;
  email: string;
  username?: string;
  role: AppRole;
  nip?: string;
  phone?: string;
  avatar_url?: string;
  instansi_opd?: string;
  subUnit?: string;
  unit_kerja?: string;
  institution?: string;
  institutionCategory?: string;
  institution_category?: string;
  isVerified?: boolean;
}

export interface AuthResponse {
  retryAfter?: number;
  success: boolean;
  error?: string;
  user?: SimkerdaUser;
}

export interface RegisterPayload {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
  nip?: string;
  institution?: string;
  institutionName?: string;
  institutionCategory?: string;
  institution_category?: string;
  cityOrigin?: string;
  city_origin?: string;
  captchaToken?: string;
  role?: 'MITRA' | 'TAMU';
  [key: string]: any;
}

const SESSION_KEY = 'simkerda_user_session';
const REMEMBER_ME_KEY = 'simkerda_remember_me';

// ==========================================
// 1. SESSION & STORAGE HELPERS
// ==========================================

export function getSimkerdaSession(): SimkerdaUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setSimkerdaSession(user: SimkerdaUser, remember: boolean = true): void {
  if (typeof window === 'undefined') return;
  const data = JSON.stringify(user);
  if (remember) {
    localStorage.setItem(SESSION_KEY, data);
    sessionStorage.removeItem(SESSION_KEY);
  } else {
    sessionStorage.setItem(SESSION_KEY, data);
    localStorage.removeItem(SESSION_KEY);
  }
}

export function clearSimkerdaSession(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
  try {
    localStorage.removeItem('govsphere_last_activity');
  } catch {}
}

export function getRememberMePreference(): boolean {
  if (typeof window === 'undefined') return true;
  return localStorage.getItem(REMEMBER_ME_KEY) !== 'false';
}

export function applyRememberMePreference(remember: boolean): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(REMEMBER_ME_KEY, remember ? 'true' : 'false');
}

// ==========================================
// 2. ROLE CHECK & NORMALIZATION HELPERS
// ==========================================

export const normalizeUserRole = (rawRole: string | null | undefined): AppRole => {
  if (!rawRole) return 'TAMU';
  const roleUpper = rawRole.trim().toUpperCase().replace(/[\s-]+/g, '_');

  if (roleUpper === 'SUPER_ADMIN' || roleUpper.includes('SUPER') || roleUpper === 'ADMIN' || roleUpper.includes('PEMERINTAHAN')) {
    return 'SUPER_ADMIN';
  }
  if (roleUpper === 'ADMIN_OPD' || roleUpper === 'OPD' || roleUpper.includes('PERANGKAT_DAERAH') || roleUpper.includes('DINAS') || roleUpper.includes('BADAN')) {
    return 'ADMIN_OPD';
  }
  if (roleUpper === 'ADMIN_KECAMATAN' || roleUpper === 'KECAMATAN') {
    return 'ADMIN_KECAMATAN';
  }
  if (roleUpper === 'ADMIN_KELURAHAN' || roleUpper.includes('KELURAHAN')) {
    return 'ADMIN_KELURAHAN';
  }
  if (roleUpper === 'TKKSD' || roleUpper.includes('TKKSD')) {
    return 'TKKSD';
  }
  if (roleUpper === 'MITRA' || roleUpper.includes('PERUSAHAAN') || roleUpper.includes('UNIVERSITAS') || roleUpper.includes('SWASTA')) {
    return 'MITRA';
  }
  
  return 'TAMU';
};

export function isSuperAdminRole(userOrRole?: SimkerdaUser | AppRole | string | null): boolean {
  if (!userOrRole) return false;
  const role = typeof userOrRole === 'string' ? userOrRole : userOrRole.role;
  return normalizeUserRole(role) === 'SUPER_ADMIN';
}

export function isTkksdRole(userOrRole?: SimkerdaUser | AppRole | string | null): boolean {
  if (!userOrRole) return false;
  const role = typeof userOrRole === 'string' ? userOrRole : userOrRole.role;
  return normalizeUserRole(role) === 'TKKSD';
}

export function isAdminOpdRole(userOrRole?: SimkerdaUser | AppRole | string | null): boolean {
  if (!userOrRole) return false;
  const role = typeof userOrRole === 'string' ? userOrRole : userOrRole.role;
  return normalizeUserRole(role) === 'ADMIN_OPD';
}

export function isAdminKecamatanRole(userOrRole?: SimkerdaUser | AppRole | string | null): boolean {
  if (!userOrRole) return false;
  const role = typeof userOrRole === 'string' ? userOrRole : userOrRole.role;
  return normalizeUserRole(role) === 'ADMIN_KECAMATAN';
}

export function isAdminKelurahanRole(userOrRole?: SimkerdaUser | AppRole | string | null): boolean {
  if (!userOrRole) return false;
  const role = typeof userOrRole === 'string' ? userOrRole : userOrRole.role;
  return normalizeUserRole(role) === 'ADMIN_KELURAHAN';
}

export function isInternalRole(userOrRole?: SimkerdaUser | AppRole | string | null): boolean {
  if (!userOrRole) return false;
  const role = typeof userOrRole === 'string' ? userOrRole : userOrRole.role;
  const normalized = normalizeUserRole(role);
  return ['SUPER_ADMIN', 'TKKSD', 'ADMIN_OPD', 'ADMIN_KECAMATAN', 'ADMIN_KELURAHAN'].includes(normalized);
}

// ==========================================
// 3. FETCH CURRENT USER
// ==========================================

export async function getCurrentUserFromSupabase(): Promise<SimkerdaUser | null> {
  try {
    const { data: authData } = await supabase.auth.getUser();
    const authUser = authData?.user;

    if (!authUser) {
      return getSimkerdaSession();
    }

    const { data: profile } = await supabase
      .from('user_profiles')
      .select('*')
      .or(`auth_user_id.eq.${authUser.id},email.eq.${authUser.email}`)
      .maybeSingle();

    const fallbackName = authUser.user_metadata?.full_name || authUser.email?.split('@')[0] || 'Pengguna SIPRAJA';
    const fallbackUsername = authUser.email?.split('@')[0] || '';

    const sessionObj: SimkerdaUser = {
      needsProfile: !!authUser.app_metadata?.require_profile && !!profileError(profile),
      id: profile?.id || authUser.id,
      auth_user_id: authUser.id,
      name: profile?.full_name || profile?.nama || fallbackName,
      email: authUser.email || profile?.email || '',
      username: profile?.nip || fallbackUsername,
      role: normalizeUserRole(profile?.role || authUser.user_metadata?.role),
      nip: profile?.nip || '',
      phone: profile?.phone_number || profile?.phone || '',
      avatar_url: profile?.avatar_url || '',
      instansi_opd: profile?.instansi_opd || profile?.institution_name || 'Pemerintah Kota Bontang',
      subUnit: profile?.position_title || profile?.unit_kerja || '',
      unit_kerja: profile?.unit_kerja || profile?.position_title || '',
      institution: profile?.institution_name || profile?.instansi_opd || '',
      institutionCategory: profile?.institution_category || '',
      isVerified: true,
    };

    setSimkerdaSession(sessionObj);
    return sessionObj;
  } catch (err) {
    console.warn('[simkerdaAuth] getCurrentUserFromSupabase fallback:', err);
    return getSimkerdaSession();
  }
}

// ==========================================
// 4. LOGIN FUNCTION (DENGAN CAPTCHA TOKEN)
// ==========================================

export async function loginWithSupabase(
  identity: string,
  password: string,
  rememberMeOrRoleOrCaptcha?: boolean | string,
  captchaTokenParam?: string
): Promise<AuthResponse> {
  try {
    const loginIdentity = identity.trim();
    const rememberMe = typeof rememberMeOrRoleOrCaptcha === 'boolean' ? rememberMeOrRoleOrCaptcha : true;

    const captchaToken = typeof rememberMeOrRoleOrCaptcha === 'string' && rememberMeOrRoleOrCaptcha.length > 20
      ? rememberMeOrRoleOrCaptcha
      : captchaTokenParam;

    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: loginIdentity,
      password,
      options: {
        ...(captchaToken ? { captchaToken } : {}),
      },
    });

    if (authError || !authData.user) {
      return { success: false, retryAfter: authError?.retryAfter, error: authError?.message || 'Email/NIP atau kata sandi tidak valid.' };
    }

    const authUser = authData.user;
    const targetEmail = authUser.email || '';

    const { data: profile } = await supabase
      .from('user_profiles')
      .select('*')
      .or(`auth_user_id.eq.${authUser.id},email.eq.${targetEmail}`)
      .maybeSingle();

    const fallbackName = authUser.user_metadata?.full_name || targetEmail.split('@')[0];
    const userSession: SimkerdaUser = {
      id: profile?.id || authUser.id,
      auth_user_id: authUser.id,
      name: profile?.full_name || profile?.nama || fallbackName,
      email: targetEmail,
      username: profile?.nip || targetEmail.split('@')[0],
      role: normalizeUserRole(profile?.role || authUser.user_metadata?.role),
      nip: profile?.nip || '',
      phone: profile?.phone_number || profile?.phone || '',
      avatar_url: profile?.avatar_url || '',
      instansi_opd: profile?.instansi_opd || profile?.institution_name || 'Pemerintah Kota Bontang',
      subUnit: profile?.position_title || profile?.unit_kerja || '',
      unit_kerja: profile?.unit_kerja || profile?.position_title || '',
      institution: profile?.institution_name || profile?.instansi_opd || '',
      institutionCategory: profile?.institution_category || '',
      isVerified: true,
    };

    applyRememberMePreference(rememberMe);
    setSimkerdaSession(userSession, rememberMe);

    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('govsphere_last_activity', Date.now().toString());
      } catch {}
    }

    return { success: true, user: userSession };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Terjadi kesalahan sistem saat proses autentikasi.' };
  }
}

// ==========================================
// 5. REGISTER FUNCTION
// ==========================================

export async function registerWithSupabase(payload: RegisterPayload): Promise<AuthResponse> {
  try {
    const role: AppRole = payload.role || 'MITRA';
    const cleanFullName = payload.fullName.trim();
    const cleanEmail = payload.email.trim();
    const cleanPhone = payload.phone?.trim() || '';
    const cleanNip = payload.nip?.trim() || '';
    const cleanInstitution = (payload.institutionName || payload.institution || '').trim();
    const cleanCategory = (payload.institutionCategory || payload.institution_category || '').trim();
    const cleanCity = (payload.cityOrigin || payload.city_origin || '').trim();

    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: cleanEmail,
      password: payload.password,
      options: {
        data: {
          full_name: cleanFullName,
          role: role,
        },
        ...(payload.captchaToken ? { captchaToken: payload.captchaToken } : {}),
      },
    });

    if (authError || !authData.user) {
      return { success: false, retryAfter: authError?.retryAfter, error: authError?.message || 'Gagal mendaftarkan akun.' };
    }

    const uid = authData.user.id;

    const profileRecord = {
      id: uid,
      auth_user_id: uid,
      nama: cleanFullName,
      full_name: cleanFullName,
      email: cleanEmail,
      nip: cleanNip,
      phone: cleanPhone,
      phone_number: cleanPhone,
      instansi_opd: cleanInstitution,
      institution_name: cleanInstitution,
      institution_category: cleanCategory,
      city_origin: cleanCity,
      role: role,
      is_active: true,
    };

    const { error: profileError } = await supabase.from('user_profiles').insert(profileRecord);

    if (profileError) {
      console.warn('[simkerdaAuth] Profile insertion notice:', profileError.message);
    }

    const userSession: SimkerdaUser = {
      id: uid,
      auth_user_id: uid,
      name: cleanFullName,
      email: cleanEmail,
      username: cleanNip || cleanEmail.split('@')[0],
      role: role,
      nip: cleanNip,
      phone: cleanPhone,
      instansi_opd: cleanInstitution,
      institution: cleanInstitution,
      institutionCategory: cleanCategory,
      isVerified: false,
    };

    setSimkerdaSession(userSession, true);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('govsphere_last_activity', Date.now().toString());
      } catch {}
    }
    return { success: true, user: userSession };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Terjadi kesalahan saat registrasi akun.' };
  }
}

// ==========================================
// 6. LOGOUT FUNCTION (HARD REDIRECT & CLEANUP)
// ==========================================

export async function logoutSimkerda(): Promise<void> {
  try {
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem('govsphere_last_activity');
      } catch {}
    }
    await supabase.auth.signOut();
  } catch (err) {
    console.warn('[simkerdaAuth] SignOut notice:', err);
  } finally {
    clearSimkerdaSession();

    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem('govsphere_last_activity');
        Object.keys(localStorage).forEach((key) => {
          if (key.startsWith('sb-') || key.includes('simkerda') || key.includes('auth')) {
            localStorage.removeItem(key);
          }
        });
        sessionStorage.clear();
      } catch (e) {
        console.warn('[simkerdaAuth] Storage clear error:', e);
      }

      window.location.href = '/login';
    }
  }
}
