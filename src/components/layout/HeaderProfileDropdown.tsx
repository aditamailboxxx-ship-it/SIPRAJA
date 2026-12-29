'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  ChevronDown 
} from 'lucide-react';
import { 
  SimkerdaUser, 
  logoutSimkerda, 
  isSuperAdminRole, 
  isTkksdRole, 
  isAdminOpdRole, 
  isAdminKecamatanRole, 
  isAdminKelurahanRole,
  getSimkerdaSession,
  getCurrentUserFromSupabase
} from '@/lib/simkerdaAuth';
import { logActivity } from '@/lib/auditLogger';

export interface HeaderProfileDropdownProps {
  currentUser?: {
    id?: string;
    email?: string;
    full_name?: string;
    name?: string;
    nip?: string;
    role?: string;
    avatar_url?: string;
    position_title?: string;
    institution_name?: string;
  } | SimkerdaUser | any;
  user?: SimkerdaUser | any;
  profile?: any;
  compact?: boolean;
}

export const HeaderProfileDropdown: React.FC<HeaderProfileDropdownProps> = ({
  currentUser,
  user,
  profile,
  compact = false,
}) => {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const initialUser = currentUser || user || null;
  const [activeUser, setActiveUser] = useState<SimkerdaUser | null>(initialUser);

  // Sync internal user state with auth store
  useEffect(() => {
    const passedUser = currentUser || user;
    if (passedUser) {
      setActiveUser(passedUser);
    } else {
      const session = getSimkerdaSession();
      setActiveUser(session);
      getCurrentUserFromSupabase().then((u) => {
        if (u) setActiveUser(u);
      });
    }

    const handleAuthChange = () => {
      setActiveUser(currentUser || user || getSimkerdaSession());
    };
    window.addEventListener('govsphere_auth_changed', handleAuthChange);
    return () => {
      window.removeEventListener('govsphere_auth_changed', handleAuthChange);
    };
  }, [currentUser, user]);

  // Menutup dropdown saat klik di luar area atau tombol Escape
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const effectiveUser = activeUser || profile;

  if (!effectiveUser) {
    return (
      <Link
        href="/login"
        className="px-4 py-2 bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] hover:from-amber-300 hover:to-amber-400 text-[#0A2540] font-extrabold text-xs rounded-xl shadow-md transition-transform hover:scale-105 active:scale-95 flex items-center gap-1.5"
      >
        <span>Masuk / Login</span>
      </Link>
    );
  }

  const role = effectiveUser.role || 'USER';
  const fullName = effectiveUser.name || effectiveUser.full_name || effectiveUser.nama || 'Pengguna SIPRAJA';
  const avatarUrl = effectiveUser.avatar_url || (typeof effectiveUser.phone === 'string' && effectiveUser.phone.startsWith('http') ? effectiveUser.phone : null);

  const userInitials = fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n: string) => n[0])
    .join('')
    .toUpperCase() || 'GS';

  // Role Badge Styling
  const getRoleBadge = (r: string) => {
    if (isSuperAdminRole(r)) {
      return {
        label: 'SUPER_ADMIN',
        style: 'bg-[#D4AF37] text-[#0A2540] font-black border border-amber-300 shadow-sm',
      };
    }
    if (isTkksdRole(r)) {
      return {
        label: 'TIM TKKSD',
        style: 'bg-amber-400 text-[#0A2540] font-extrabold shadow-sm',
      };
    }
    if (isAdminOpdRole(r)) {
      return {
        label: 'ADMIN_OPD',
        style: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-extrabold',
      };
    }
    if (isAdminKecamatanRole(r)) {
      return {
        label: 'ADMIN_KECAMATAN',
        style: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-extrabold',
      };
    }
    if (isAdminKelurahanRole(r)) {
      return {
        label: 'ADMIN_KELURAHAN',
        style: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-extrabold',
      };
    }
    return {
      label: String(r).toUpperCase(),
      style: 'bg-blue-500/20 text-blue-300 border border-blue-500/40 font-bold',
    };
  };

  const badge = getRoleBadge(role);

  const handleLogout = async () => {
    setIsOpen(false);
    try {
      await logActivity({ action: 'LOGOUT', module: 'AUTH' });
    } catch (err) {
      console.warn('[HeaderProfileDropdown] Log activity error:', err);
    }
    await logoutSimkerda();
  };

  return (
    <>
      <div className="relative z-50 text-left inline-block" ref={dropdownRef}>
        {/* Tombol Trigger Profil */}
        <button
          type="button"
          id="user-profile-header-button"
          aria-expanded={isOpen}
          aria-haspopup="true"
          onClick={() => setIsOpen(!isOpen)}
          className={`flex items-center gap-2.5 px-3 py-1.5 rounded-full border transition-all cursor-pointer shadow-md group focus:outline-none relative z-10 ${
            isOpen
              ? 'bg-slate-900 border-[#D4AF37] ring-2 ring-[#D4AF37]/30'
              : 'bg-slate-900 hover:bg-slate-800 border-slate-700/80 hover:border-slate-600'
          }`}
        >
          {/* Avatar Image / Fallback Initials */}
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-br from-[#D4AF37] via-amber-400 to-amber-600 text-[#0A2540] font-black text-xs flex items-center justify-center border border-amber-300 shadow-sm shrink-0 overflow-hidden group-hover:scale-105 transition-transform">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={fullName}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            ) : (
              <span>{userInitials}</span>
            )}
          </div>

          {/* User Text Info */}
          {!compact && (
            <div className="hidden sm:flex flex-col text-left max-w-[150px] md:max-w-[180px] overflow-hidden">
              <p className="text-xs font-bold text-white uppercase tracking-wider truncate group-hover:text-amber-300 transition-colors">
                {fullName}
              </p>
              <div className="flex items-center gap-1 mt-0.5">
                <span className={`text-[8.5px] px-1.5 py-0.2 rounded-full font-bold tracking-tight truncate ${badge.style}`}>
                  {badge.label}
                </span>
              </div>
            </div>
          )}

          {/* Chevron Indicator */}
          <ChevronDown
            className={`w-4 h-4 text-slate-400 group-hover:text-amber-300 transition-transform duration-200 shrink-0 ${
              isOpen ? 'rotate-180 text-[#D4AF37]' : ''
            }`}
          />
        </button>

        {/* Popover Dropdown Menu */}
        {isOpen && (
          <div className="absolute right-0 top-full mt-2 w-56 rounded-2xl bg-slate-900 border border-slate-700/80 shadow-2xl p-2 z-50 flex flex-col gap-1 backdrop-blur-md">
            {/* Tautan Ubah Profil / Akun */}
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                router.push('/profile');
              }}
              className="flex items-center gap-2 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 rounded-xl transition text-left cursor-pointer w-full"
            >
              <span>Pengaturan Akun &amp; Password</span>
            </button>
            
            {/* Log Aktivitas */}
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                router.push('/admin/settings');
              }}
              className="flex items-center gap-2 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 rounded-xl transition text-left cursor-pointer w-full"
            >
              <span>Log Aktivitas</span>
            </button>
            {isSuperAdminRole(role) && (
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  router.push('/admin/roles');
                }}
                className="flex items-center gap-2 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 rounded-xl transition text-left cursor-pointer w-full"
              >
                <span>Panel Super Admin</span>
              </button>
            )}
            
            <div className="my-1 border-t border-slate-800" />
            
            {/* Tombol Logout */}
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-2 px-3 py-2 text-xs text-rose-400 hover:bg-rose-500/10 rounded-xl transition text-left cursor-pointer w-full"
            >
              <span>Keluar (Logout)</span>
            </button>
          </div>
        )}
      </div>
    </>
  );
};

export default HeaderProfileDropdown;
