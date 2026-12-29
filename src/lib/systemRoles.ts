export const roles = {
  SUPER_ADMIN: 'Super Admin',
  TKKSD: 'TKKSD',
  ADMIN_OPD: 'Admin OPD',
  ADMIN_KECAMATAN: 'Admin Kecamatan',
  ADMIN_KELURAHAN: 'Admin Kelurahan',
  MITRA: 'Mitra',
  TAMU: 'Tamu',
} as const;

export type SystemRole = keyof typeof roles;
export type RoleUser = {
  id: string;
  name: string;
  email: string;
  institution: string;
  role: SystemRole;
  self: boolean;
};
