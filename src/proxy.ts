import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE } from '@/lib/localdb/config';
import { executeQuery } from '@/lib/localdb/query';
import { profileError, type ProfileFields } from '@/lib/registration';
import { claimsFromPayload, verifySessionToken } from '@/lib/localdb/session';

// Next.js 16: file ini adalah "proxy" (pengganti middleware) dan berjalan di runtime Node.js,
// sehingga bisa membaca role pengguna langsung dari PostgreSQL.

// 7 Official System Roles
export type SystemRole =
  | 'SUPER_ADMIN'
  | 'TKKSD'
  | 'ADMIN_OPD'
  | 'ADMIN_KECAMATAN'
  | 'ADMIN_KELURAHAN'
  | 'MITRA'
  | 'TAMU';

function normalizeSystemRole(roleStr?: string | null): SystemRole {
  if (!roleStr) return 'TAMU';
  const r = roleStr.toUpperCase().trim().replace(/[\s-]+/g, '_');

  if (r === 'SUPER_ADMIN' || r === 'SUPERADMIN' || r === 'ADMIN' || r.includes('PEMERINTAHAN')) {
    return 'SUPER_ADMIN';
  }
  if (r === 'TKKSD' || r.includes('TKKSD')) {
    return 'TKKSD';
  }
  if (r === 'ADMIN_KECAMATAN' || r === 'KECAMATAN') {
    return 'ADMIN_KECAMATAN';
  }
  if (r === 'ADMIN_KELURAHAN' || r === 'KELURAHAN') {
    return 'ADMIN_KELURAHAN';
  }
  if (r === 'ADMIN_OPD' || r === 'OPD' || r.includes('PERANGKAT_DAERAH')) {
    return 'ADMIN_OPD';
  }
  if (r === 'MITRA' || r.includes('PERUSAHAAN') || r.includes('UNIVERSITAS') || r.includes('SWASTA')) {
    return 'MITRA';
  }
  return 'TAMU';
}

// RBAC Route Rules Configuration
interface RbacRule {
  name: string;
  routes: string[];
  allowedRoles: SystemRole[];
}

const RBAC_RULES: RbacRule[] = [
  // 1. Super Admin Only
  {
    name: 'Super Admin Only',
    routes: ['/admin', '/simkerda/admin', '/otda/fasilitasi/admin'],
    allowedRoles: ['SUPER_ADMIN'],
  },
  // 2. TKKSD Evaluation Module
  {
    name: 'TKKSD Evaluation Module',
    routes: ['/simkerda/pembahasan-tkksd'],
    allowedRoles: ['SUPER_ADMIN', 'TKKSD'],
  },
  // 3. ADPEM Kinerja Tematik (Checked before broader /adpem)
  {
    name: 'ADPEM Kinerja Tematik',
    routes: ['/adpem/kinerja-tematik'],
    allowedRoles: ['SUPER_ADMIN', 'ADMIN_KECAMATAN', 'ADMIN_KELURAHAN'],
  },
  // 4. ADPEM Monografi
  {
    name: 'ADPEM Monografi',
    routes: ['/adpem/monografi'],
    allowedRoles: ['SUPER_ADMIN', 'ADMIN_OPD', 'ADMIN_KECAMATAN', 'ADMIN_KELURAHAN'],
  },
  // 5. OTDA (Fasilitasi)
  {
    name: 'OTDA (Fasilitasi)',
    routes: ['/otda/fasilitasi'],
    allowedRoles: ['SUPER_ADMIN', 'ADMIN_OPD', 'ADMIN_KECAMATAN', 'ADMIN_KELURAHAN'],
  },
  // 6. OTDA (LPPD)
  {
    name: 'OTDA (LPPD)',
    routes: ['/otda/lppd'],
    allowedRoles: ['SUPER_ADMIN', 'ADMIN_OPD'],
  },
  // 7. SIMKERDA Kemitraan (Usulan & Mitra)
  {
    name: 'SIMKERDA Kemitraan (Usulan & Mitra)',
    routes: ['/simkerda/tamu'],
    allowedRoles: ['SUPER_ADMIN', 'TKKSD', 'ADMIN_OPD', 'MITRA', 'TAMU', 'ADMIN_KECAMATAN', 'ADMIN_KELURAHAN',],
  }
];

// General Protected Base Routes (Requires active session with any of the 7 system roles)
const GENERAL_PROTECTED_ROUTES = [
  '/portal',
  '/portal-hub',
  '/profile',
  '/simkerda',
  '/otda',
  '/adpem',
  '/admin',
  '/dashboard',
];

async function lookupProfile(userId: string, claims: ReturnType<typeof claimsFromPayload>) {
  const res = await executeQuery(
    {
      table: 'user_profiles',
      action: 'select',
      columns: 'role,full_name,institution_name,institution_category,city_origin,phone_number,nip,position_title',
      filters: [{ kind: 'logic', logic: 'or', raw: `auth_user_id.eq.${userId},id.eq.${userId}` }],
      order: [],
      single: 'maybeSingle',
    },
    claims
  );
  return res.data as (ProfileFields & {role:string}) | null;
}

export async function proxy(request: NextRequest) {
  const response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  // Verifikasi kriptografis token sesi (cookie httpOnly).
  const payload = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);
  const claims = claimsFromPayload(payload);
  const user = payload
    ? {
        id: payload.sub,
        email: payload.email,
        user_metadata: (payload.user_metadata || {}) as Record<string, any>,
        app_metadata: (payload.app_metadata || {}) as Record<string, any>,
      }
    : null;
  const pathname = request.nextUrl.pathname;

  // Check if target is a protected route
  const isGeneralProtected = GENERAL_PROTECTED_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );

  // 1. Unauthenticated user trying to access protected route -> Redirect to /login
  if (isGeneralProtected && !user) {
    const redirectUrl = new URL('/login', request.url);
    redirectUrl.searchParams.set('redirectTo', pathname);
    redirectUrl.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(redirectUrl);
  }

  // 2. Authenticated user opening public auth pages -> Redirect to /portal
  if ((pathname === '/login' || pathname === '/register') && user) {
    return NextResponse.redirect(new URL('/portal', request.url));
  }

  // 3. Server-side RBAC Enforcement for Authenticated Users
  if (user && isGeneralProtected) {
    // Resolve user role: first check user_metadata / app_metadata, then query user_profiles table
    let rawRole = (user.user_metadata?.role as string) || (user.app_metadata?.role as string) || '';

    let profile = null;
    try {
      profile = await lookupProfile(user.id, claims);
      if (profile?.role) rawRole = profile.role;
    } catch (err) {
      console.warn('[Proxy] Error fetching user profile for RBAC:', err);
    }

    if (user.app_metadata.require_profile && pathname !== '/portal' && pathname !== '/profile' && profileError(profile)) {
      return NextResponse.redirect(new URL('/portal', request.url));
    }
    const userRole = normalizeSystemRole(rawRole);

    // Evaluate against specific RBAC route rules (ordered by specificity)
    for (const rule of RBAC_RULES) {
      const isMatch = rule.routes.some(
        (route) => pathname === route || pathname.startsWith(`${route}/`)
      );

      if (isMatch) {
        const isAllowed = rule.allowedRoles.includes(userRole);
        if (!isAllowed) {
          // Prevent redirect loops: if unauthorized, redirect gracefully to /portal?error=unauthorized
          const portalUrl = new URL('/portal', request.url);
          portalUrl.searchParams.set('error', 'unauthorized');
          portalUrl.searchParams.set('from', pathname);
          return NextResponse.redirect(portalUrl);
        }
        break;
      }
    }
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - api/ dan storage/ (route handler punya pemeriksaan sesi sendiri; juga menghindari
     *   batas ukuran body saat upload berkas)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, favicon.png, logo-bontang.png (public assets)
     * - public files with extensions (.svg, .png, .jpg, .jpeg, .gif, .webp)
     */
    '/((?!api/|storage/|_next/static|_next/image|favicon.ico|favicon.png|icon.png|logo-bontang.png|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
