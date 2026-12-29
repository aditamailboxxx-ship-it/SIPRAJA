import { getBrowserClient } from '@/lib/localdb/browser';

/** Klien database untuk browser. Implementasi: src/lib/localdb/. */
export const createClient = () => getBrowserClient();
export const supabase = getBrowserClient();
export default createClient;
