import { createServerClient } from '@/lib/localdb/server-client';

/** Klien database untuk sisi server (route handler). Identitas dari cookie sesi. */
export async function createClient() {
  return createServerClient();
}
