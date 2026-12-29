import { getBrowserClient } from '@/lib/localdb/browser';

/** Klien database (PostgreSQL lokal lewat API route) untuk dipakai di komponen browser. */
export const supabase = getBrowserClient();
