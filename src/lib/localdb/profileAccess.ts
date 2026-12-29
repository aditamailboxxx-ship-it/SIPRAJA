import type { PoolClient } from 'pg';
import { profileError } from '@/lib/registration';
import type { DbClaims } from './pool';
import { DbFault } from './errors';

export async function requireModuleProfile(client: PoolClient, claims: DbClaims | null) {
  if (!claims?.app_metadata?.require_profile) return;
  const { rows } = await client.query(
    `SELECT full_name, institution_name, institution_category, city_origin, phone_number, nip, position_title
       FROM public.user_profiles WHERE auth_user_id = $1`, [claims.sub]
  );
  if (profileError(rows[0])) {
    throw new DbFault('Lengkapi profil sebelum membuka modul.', '42501', 403);
  }
}
