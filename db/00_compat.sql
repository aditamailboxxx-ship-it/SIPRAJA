-- ==============================================================================
-- 00_compat.sql — Lapisan kompatibilitas PostgreSQL lokal (pengganti Supabase)
-- ------------------------------------------------------------------------------
-- Membuat hal-hal yang sebelumnya disediakan Supabase agar skema & kebijakan RLS
-- di 01_schema.sql bisa dipakai apa adanya di PostgreSQL biasa:
--   * role anon / authenticated / service_role
--   * schema auth  (auth.users, auth.uid(), auth.jwt(), auth.role(), auth.email())
--   * schema storage (storage.buckets, storage.objects)
-- Aman dijalankan berulang kali (idempotent).
-- ==============================================================================

-- 1. ROLE ---------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    CREATE ROLE anon NOLOGIN NOINHERIT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    CREATE ROLE authenticated NOLOGIN NOINHERIT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    CREATE ROLE service_role NOLOGIN NOINHERIT NOBYPASSRLS;
  END IF;
END
$$;

-- User database aplikasi harus boleh "SET ROLE" ke anon dan authenticated.
DO $$
BEGIN
  EXECUTE format('GRANT anon, authenticated TO %I', current_user);
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'Lewati GRANT role ke % (%).', current_user, SQLERRM;
END
$$;

-- 2. EKSTENSI -----------------------------------------------------------------
-- uuid_generate_v4() dipakai oleh skema. Jika contrib "uuid-ossp" tidak
-- terpasang, sediakan fungsi pengganti berbasis gen_random_uuid() (PG13+).
DO $$
BEGIN
  BEGIN
    CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Ekstensi uuid-ossp tidak tersedia, memakai fungsi pengganti.';
  END;
  IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'uuid_generate_v4') THEN
    CREATE FUNCTION public.uuid_generate_v4() RETURNS uuid
      LANGUAGE sql VOLATILE AS 'SELECT gen_random_uuid()';
  END IF;
END
$$;

-- 3. SCHEMA AUTH --------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS auth;

CREATE TABLE IF NOT EXISTS auth.users (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email               TEXT NOT NULL,
  encrypted_password  TEXT,
  email_confirmed_at  TIMESTAMPTZ DEFAULT NOW(),
  raw_app_meta_data   JSONB NOT NULL DEFAULT '{}'::jsonb,
  raw_user_meta_data  JSONB NOT NULL DEFAULT '{}'::jsonb,
  role                TEXT DEFAULT 'authenticated',
  banned_until        TIMESTAMPTZ,
  last_sign_in_at     TIMESTAMPTZ,
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_key ON auth.users (lower(email));

-- Claims JWT dipasang oleh aplikasi per-transaksi lewat set_config():
--   request.jwt.claims  (JSON penuh)  — sama seperti PostgREST.
CREATE OR REPLACE FUNCTION auth.jwt() RETURNS jsonb
LANGUAGE sql STABLE AS $$
  SELECT COALESCE(NULLIF(current_setting('request.jwt.claims', true), ''), '{}')::jsonb
$$;

CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid
LANGUAGE sql STABLE AS $$
  SELECT NULLIF(auth.jwt() ->> 'sub', '')::uuid
$$;

CREATE OR REPLACE FUNCTION auth.role() RETURNS text
LANGUAGE sql STABLE AS $$
  SELECT NULLIF(auth.jwt() ->> 'role', '')
$$;

CREATE OR REPLACE FUNCTION auth.email() RETURNS text
LANGUAGE sql STABLE AS $$
  SELECT NULLIF(auth.jwt() ->> 'email', '')
$$;

GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION auth.jwt(), auth.uid(), auth.role(), auth.email()
  TO anon, authenticated, service_role;
-- auth.users sengaja TIDAK diberi hak akses ke anon/authenticated
-- (hanya diakses lewat kode server yang tepercaya).

-- 4. SCHEMA STORAGE -----------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS storage;

CREATE TABLE IF NOT EXISTS storage.buckets (
  id                 TEXT PRIMARY KEY,
  name               TEXT NOT NULL UNIQUE,
  owner              UUID,
  public             BOOLEAN DEFAULT FALSE,
  file_size_limit    BIGINT,
  allowed_mime_types TEXT[],
  created_at         TIMESTAMPTZ DEFAULT NOW(),
  updated_at         TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS storage.objects (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bucket_id        TEXT REFERENCES storage.buckets(id) ON DELETE CASCADE,
  name             TEXT NOT NULL,
  owner            UUID,
  metadata         JSONB DEFAULT '{}'::jsonb,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW(),
  last_accessed_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (bucket_id, name)
);
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA storage TO anon, authenticated, service_role;
GRANT SELECT ON storage.buckets TO anon, authenticated, service_role;
GRANT SELECT ON storage.objects TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON storage.objects TO authenticated;

-- 5. HAK AKSES DEFAULT SCHEMA PUBLIC (perilaku standar Supabase) ---------------
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE ON SEQUENCES TO authenticated;
-- Fungsi di schema public TIDAK otomatis bisa dieksekusi publik; skema
-- memberi GRANT EXECUTE eksplisit untuk RPC yang memang disediakan.
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
