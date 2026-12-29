-- ==============================================================================
-- 02_extras.sql — Penyesuaian agar skema cocok dengan kode aplikasi
-- ------------------------------------------------------------------------------
-- Kode aplikasi (src/lib/*Store.ts, halaman profil, registrasi, dsb.) membaca /
-- menulis beberapa kolom yang TIDAK ada di supabase_schema.sql (di server
-- Supabase lama kolom-kolom ini kemungkinan ditambahkan manual lewat dashboard).
-- File ini menambahkannya supaya semua fitur tersimpan benar di database lokal.
-- Aman dijalankan berulang kali (idempotent).
-- ==============================================================================

-- 1. user_profiles ------------------------------------------------------------
ALTER TABLE public.user_profiles ADD COLUMN IF NOT EXISTS nama           TEXT;
ALTER TABLE public.user_profiles ADD COLUMN IF NOT EXISTS phone_number   TEXT;
ALTER TABLE public.user_profiles ADD COLUMN IF NOT EXISTS position_title TEXT;
ALTER TABLE public.user_profiles ADD COLUMN IF NOT EXISTS avatar_url     TEXT;
ALTER TABLE public.user_profiles ADD COLUMN IF NOT EXISTS is_active      BOOLEAN DEFAULT TRUE;

-- 2. simkerda_proposals -------------------------------------------------------
ALTER TABLE public.simkerda_proposals ADD COLUMN IF NOT EXISTS opd_terkait        JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.simkerda_proposals ADD COLUMN IF NOT EXISTS urusan_list        JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.simkerda_proposals ADD COLUMN IF NOT EXISTS dokumen_monev      JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.simkerda_proposals ADD COLUMN IF NOT EXISTS created_by_user_id TEXT;
ALTER TABLE public.simkerda_proposals ADD COLUMN IF NOT EXISTS user_id            TEXT;

-- 3. otda_fasilitasi ----------------------------------------------------------
ALTER TABLE public.otda_fasilitasi ADD COLUMN IF NOT EXISTS service_type    TEXT;
ALTER TABLE public.otda_fasilitasi ADD COLUMN IF NOT EXISTS user_id         TEXT;
ALTER TABLE public.otda_fasilitasi ADD COLUMN IF NOT EXISTS application_opd TEXT;
ALTER TABLE public.otda_fasilitasi ADD COLUMN IF NOT EXISTS applicant_opd   TEXT;

-- 4. kinerja_* ----------------------------------------------------------------
ALTER TABLE public.kinerja_matriks ADD COLUMN IF NOT EXISTS sasaran_strategis TEXT;
ALTER TABLE public.kinerja_matriks ADD COLUMN IF NOT EXISTS kegiatan          TEXT;
ALTER TABLE public.kinerja_matriks ADD COLUMN IF NOT EXISTS opd_pengampu      TEXT;
ALTER TABLE public.kinerja_matriks ALTER COLUMN penanggung_jawab DROP NOT NULL;
ALTER TABLE public.kinerja_arsip_pk ALTER COLUMN judul_dokumen DROP NOT NULL;

-- 5. monografi_records --------------------------------------------------------
ALTER TABLE public.monografi_records ADD COLUMN IF NOT EXISTS lpm_count            INTEGER;
ALTER TABLE public.monografi_records ADD COLUMN IF NOT EXISTS pkk_count            INTEGER;
ALTER TABLE public.monografi_records ADD COLUMN IF NOT EXISTS karang_taruna_count  INTEGER;

-- 6. audit_logs ---------------------------------------------------------------
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS user_email TEXT;
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS entity     TEXT;
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS entity_id  TEXT;
-- user_id kadang berisi ID non-UUID (mis. username) -> jadikan TEXT.
DO $$
BEGIN
  IF (SELECT data_type FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'audit_logs' AND column_name = 'user_id') = 'uuid' THEN
    ALTER TABLE public.audit_logs ALTER COLUMN user_id TYPE TEXT USING user_id::text;
  END IF;
END
$$;

-- 7. Primary key TEXT yang tidak diisi oleh aplikasi -> beri default UUID --------
ALTER TABLE public.otda_fasilitasi         ALTER COLUMN id SET DEFAULT gen_random_uuid()::text;
ALTER TABLE public.kinerja_matriks         ALTER COLUMN id SET DEFAULT gen_random_uuid()::text;
ALTER TABLE public.kinerja_arsip_pk        ALTER COLUMN id SET DEFAULT gen_random_uuid()::text;
ALTER TABLE public.kinerja_tematik_records ALTER COLUMN id SET DEFAULT gen_random_uuid()::text;
ALTER TABLE public.perjanjian_kinerja_docs ALTER COLUMN id SET DEFAULT gen_random_uuid()::text;
ALTER TABLE public.simkerda_potensi        ALTER COLUMN id SET DEFAULT gen_random_uuid()::text;
ALTER TABLE public.otda_lppd_records       ALTER COLUMN id SET DEFAULT gen_random_uuid()::text;
ALTER TABLE public.simkerda_proposals      ALTER COLUMN id SET DEFAULT gen_random_uuid()::text;

-- 8. RPC resolve_login_email(identity) ----------------------------------------
-- Dipanggil halaman login bila pengguna memasukkan NIP/username, bukan email.
-- (Fungsi ini tidak ada di file SQL lama; dibuat ulang di sini.)
CREATE OR REPLACE FUNCTION public.resolve_login_email(identity TEXT)
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(u.email, p.email)
  FROM public.user_profiles p
  LEFT JOIN auth.users u ON u.id = p.auth_user_id
  WHERE (NULLIF(TRIM(identity), '') IS NOT NULL)
    AND (p.nip = TRIM(identity) OR LOWER(p.username) = LOWER(TRIM(identity)))
  ORDER BY p.created_at
  LIMIT 1
$$;
GRANT EXECUTE ON FUNCTION public.resolve_login_email(TEXT) TO anon, authenticated, service_role;

-- 9. Bucket "avatars" (foto profil) -------------------------------------------
CREATE OR REPLACE FUNCTION storage.foldername(name TEXT) RETURNS TEXT[]
LANGUAGE sql IMMUTABLE AS $$
  SELECT (string_to_array(name, '/'))[1:GREATEST(array_length(string_to_array(name, '/'), 1) - 1, 0)]
$$;
GRANT EXECUTE ON FUNCTION storage.foldername(TEXT) TO anon, authenticated, service_role;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('avatars', 'avatars', true, 5242880,
        ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Avatars select" ON storage.objects;
DROP POLICY IF EXISTS "Avatars insert own" ON storage.objects;
DROP POLICY IF EXISTS "Avatars update own" ON storage.objects;
DROP POLICY IF EXISTS "Avatars delete own" ON storage.objects;
CREATE POLICY "Avatars select" ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'avatars');
CREATE POLICY "Avatars insert own" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Avatars update own" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Avatars delete own" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
