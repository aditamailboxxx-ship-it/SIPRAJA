-- ==============================================================================
-- SKRIP SKEMA DATABASE SUPABASE - GOVSPHERE BTG
-- Aplikasi: SIMKERDA Kota Bontang, Adpem Monografi, OTDA LPPD
-- Versi: Comprehensive Monografi Data & Direct Supabase CRUD Integration
-- ==============================================================================

-- 1. EXTENSIONS
-- (ekstensi uuid-ossp ditangani oleh 00_compat.sql)

-- ==============================================================================
-- 3. TABEL PROFIL PENGGUNA (public.user_profiles)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.user_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT,
    nip TEXT,
    institution_category TEXT,
    institution_name TEXT,
    instansi_opd TEXT,
    unit_kerja TEXT,
    city_origin TEXT,
    role TEXT NOT NULL DEFAULT 'TAMU' CHECK (role IN ('SUPER_ADMIN', 'TKKSD', 'ADMIN_OPD', 'ADMIN_KECAMATAN', 'ADMIN_KELURAHAN', 'MITRA', 'TAMU')),
    sub_unit TEXT,
    username TEXT UNIQUE,
    status TEXT NOT NULL DEFAULT 'active',
    email_verified BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_profiles_email ON public.user_profiles(email);
CREATE INDEX IF NOT EXISTS idx_user_profiles_username ON public.user_profiles(username);
CREATE INDEX IF NOT EXISTS idx_user_profiles_role ON public.user_profiles(role);

-- ==============================================================================
-- 4. TABEL PENGAJUAN & DRAF NASKAH KERJA SAMA (public.simkerda_proposals)
-- ==============================================================================
CREATE TABLE public.simkerda_proposals (
    id TEXT PRIMARY KEY,
    nomor_registrasi TEXT,
    applicant_institution TEXT NOT NULL,
    contact_person TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT NOT NULL,
    email_pic TEXT,
    category TEXT NOT NULL,
    doc_type TEXT NOT NULL,
    doc_format TEXT,
    sub_category TEXT,
    document_type TEXT,
    judul_kerja_sama TEXT,
    description TEXT,
    submitted_date TEXT NOT NULL,
    status TEXT NOT NULL,
    admin_notes TEXT,
    tkksd_notes TEXT,
    tkksd_recommendation TEXT,
    tkksd_workflow JSONB DEFAULT '{}'::jsonb,
    internal_meeting JSONB DEFAULT '{}'::jsonb,
    partner_meeting JSONB DEFAULT '{}'::jsonb,
    file_verifications JSONB DEFAULT '{}'::jsonb,
    files JSONB DEFAULT '{}'::jsonb,
    file_urls JSONB DEFAULT '{}'::jsonb,
    final_signed_pdf TEXT,
    final_signed_pdf_url TEXT,
    ksb_parent_id TEXT,
    ksb_parent_title TEXT,
    manual_ksb_file TEXT,
    manual_ksb_expiry_date TEXT,
    is_legacy_arsip BOOLEAN DEFAULT false,
    opd TEXT NOT NULL DEFAULT 'Bagian Pemerintahan SETDA Kota Bontang',
    opd_pengampu TEXT,
    nomor_naskah TEXT,
    tanggal_mulai TEXT,
    tanggal_selesai TEXT,
    signed_date TEXT,
    valid_until TEXT,
    expiry_status TEXT,
    priority_program_category TEXT,
    priority_program_sub TEXT,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_simkerda_proposals_status ON public.simkerda_proposals(status);
CREATE INDEX idx_simkerda_proposals_category ON public.simkerda_proposals(category);
CREATE INDEX idx_simkerda_proposals_expiry ON public.simkerda_proposals(expiry_status);
CREATE INDEX idx_simkerda_proposals_opd ON public.simkerda_proposals(opd);
CREATE INDEX IF NOT EXISTS idx_simkerda_proposals_created_by ON public.simkerda_proposals(created_by);

-- ==============================================================================
-- 5. TABEL MONOGRAFI KELURAHAN (public.monografi_data & public.monografi_records)
-- ==============================================================================
CREATE TABLE public.monografi_data (
    nama TEXT PRIMARY KEY,
    kecamatan TEXT NOT NULL,
    kode_pos TEXT,
    tahun_pembentukan TEXT,
    dasar_hukum TEXT,
    kode_wilayah TEXT,
    kota TEXT DEFAULT 'Kota Bontang',
    provinsi TEXT DEFAULT 'Provinsi Kalimantan Timur',
    tipologi TEXT,
    luas_ha NUMERIC,
    penduduk_jiwa INTEGER,
    total_kk INTEGER,
    kepadatan NUMERIC,
    laki_laki INTEGER,
    perempuan INTEGER,
    rt_count INTEGER,
    alamat_kantor TEXT,
    lurah TEXT,
    seklur TEXT,
    satlinmas_count INTEGER,
    pos_ronda_count INTEGER,
    data_identitas JSONB DEFAULT '{}'::jsonb,
    data_umum JSONB DEFAULT '{}'::jsonb,
    data_personil JSONB DEFAULT '{}'::jsonb,
    data_kewenangan JSONB DEFAULT '{}'::jsonb,
    data_program JSONB DEFAULT '{}'::jsonb,
    data_keuangan JSONB DEFAULT '{}'::jsonb,
    data_kelembagaan JSONB DEFAULT '{}'::jsonb,
    data_trantibum JSONB DEFAULT '{}'::jsonb,
    details JSONB DEFAULT '{}'::jsonb,
    periode_semester TEXT DEFAULT 'Semester I',
    tahun_anggaran INTEGER DEFAULT 2026,
    last_updated TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_monografi_data_kecamatan ON public.monografi_data(kecamatan);

CREATE TABLE public.monografi_records (
    nama TEXT PRIMARY KEY,
    kecamatan TEXT NOT NULL,
    kode_pos TEXT,
    tahun_pembentukan TEXT,
    dasar_hukum TEXT,
    kode_wilayah TEXT,
    kota TEXT DEFAULT 'Kota Bontang',
    provinsi TEXT DEFAULT 'Provinsi Kalimantan Timur',
    tipologi TEXT,
    luas_ha NUMERIC,
    penduduk_jiwa INTEGER,
    total_kk INTEGER,
    kepadatan NUMERIC,
    laki_laki INTEGER,
    perempuan INTEGER,
    rt_count INTEGER,
    alamat_kantor TEXT,
    lurah TEXT,
    seklur TEXT,
    satlinmas_count INTEGER,
    pos_ronda_count INTEGER,
    data_identitas JSONB DEFAULT '{}'::jsonb,
    data_umum JSONB DEFAULT '{}'::jsonb,
    data_personil JSONB DEFAULT '{}'::jsonb,
    data_kewenangan JSONB DEFAULT '{}'::jsonb,
    data_program JSONB DEFAULT '{}'::jsonb,
    data_keuangan JSONB DEFAULT '{}'::jsonb,
    data_kelembagaan JSONB DEFAULT '{}'::jsonb,
    data_trantibum JSONB DEFAULT '{}'::jsonb,
    details JSONB DEFAULT '{}'::jsonb,
    periode_semester TEXT DEFAULT 'Semester I',
    tahun_anggaran INTEGER DEFAULT 2026,
    last_updated TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_monografi_records_kecamatan ON public.monografi_records(kecamatan);

-- ==============================================================================
-- 6. TABEL LPPD & IKK OTDA (public.otda_lppd_records)
-- ==============================================================================
CREATE TABLE public.otda_lppd_records (
    id TEXT PRIMARY KEY,
    record_type TEXT NOT NULL,
    nama TEXT NOT NULL,
    kode TEXT,
    urusan TEXT,
    opd_pengampu TEXT,
    rumus TEXT,
    definisi TEXT,
    capaian_2024 NUMERIC,
    capaian_2025 NUMERIC,
    target_2026 NUMERIC,
    realisasi_2026 NUMERIC,
    satuan TEXT,
    status_validasi TEXT DEFAULT 'Terverifikasi',
    catatan_inspektorat TEXT,
    details JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 7. TABEL PELAYANAN FASILITASI OTDA (public.otda_fasilitasi)
-- ==============================================================================
CREATE TABLE public.otda_fasilitasi (
    id TEXT PRIMARY KEY,
    ticket_number TEXT NOT NULL,
    service_id INTEGER NOT NULL DEFAULT 1,
    service_name TEXT NOT NULL,
    applicant_user_id TEXT,
    created_by_user_id TEXT,
    created_by_username TEXT,
    applicant_name TEXT NOT NULL,
    applicant_nik TEXT,
    applicant_nip TEXT,
    applicant_address TEXT,
    applicant_phone TEXT,
    applicant_email TEXT,
    institution TEXT,
    applicant_role_title TEXT,
    partai_politik TEXT,
    applicant_ktp_file JSONB DEFAULT '{}'::jsonb,
    destination_country TEXT,
    city_destination TEXT,
    start_date TEXT,
    end_date TEXT,
    activity_type TEXT,
    purpose_description TEXT,
    funding_source TEXT,
    documents JSONB DEFAULT '[]'::jsonb,
    status TEXT NOT NULL DEFAULT 'SUBMITTED',
    current_step_label TEXT,
    verification_notes TEXT,
    revision_checklist JSONB DEFAULT '[]'::jsonb,
    document_verifications JSONB DEFAULT '{}'::jsonb,
    final_document JSONB DEFAULT '{}'::jsonb,
    details JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_otda_fasilitasi_status ON public.otda_fasilitasi(status);
CREATE INDEX idx_otda_fasilitasi_service_id ON public.otda_fasilitasi(service_id);
CREATE INDEX idx_otda_fasilitasi_applicant_user ON public.otda_fasilitasi(applicant_user_id);
CREATE INDEX idx_otda_fasilitasi_created_by ON public.otda_fasilitasi(created_by_user_id);

-- ==============================================================================
-- 8. TABEL POTENSI KERJA SAMA SIMKERDA (public.simkerda_potensi)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.simkerda_potensi (
    id TEXT PRIMARY KEY,
    kategori_program TEXT NOT NULL,
    nama_program TEXT NOT NULL,
    opd_pengampu TEXT NOT NULL,
    urusan TEXT NOT NULL,
    potensi_dokumen TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_simkerda_potensi_kategori ON public.simkerda_potensi(kategori_program);
CREATE INDEX IF NOT EXISTS idx_simkerda_potensi_opd ON public.simkerda_potensi(opd_pengampu);

-- ==============================================================================
-- 9. TABEL MATRIKS PERJANJIAN KINERJA (public.kinerja_matriks)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.kinerja_matriks (
    id TEXT PRIMARY KEY,
    kecamatan_nama TEXT NOT NULL,
    kelurahan_nama TEXT NOT NULL,
    indikator_kinerja TEXT NOT NULL,
    target TEXT NOT NULL,
    satuan TEXT NOT NULL,
    angka_pembilang NUMERIC DEFAULT 0,
    angka_penyebut NUMERIC DEFAULT 0,
    realisasi_persen NUMERIC DEFAULT 0,
    realisasi TEXT,
    capaian_persen NUMERIC,
    anggaran NUMERIC,
    penanggung_jawab TEXT NOT NULL,
    catatan_kinerja TEXT,
    nama_dokumen_dukung TEXT,
    link_dokumen_dukung TEXT,
    status_verifikasi TEXT DEFAULT 'MENUNGGU',
    catatan_verifikator TEXT,
    verifikator_nama TEXT,
    tahun INT NOT NULL DEFAULT 2026,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_kinerja_matriks_filter ON public.kinerja_matriks(kecamatan_nama, kelurahan_nama, tahun);

-- ==============================================================================
-- 10. TABEL ARSIP DIGITAL DOKUMEN PERJANJIAN KINERJA (public.kinerja_arsip_pk)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.kinerja_arsip_pk (
    id TEXT PRIMARY KEY,
    tingkat_komitmen TEXT DEFAULT 'Lurah',
    kecamatan_nama TEXT NOT NULL,
    kelurahan_nama TEXT,
    ada_nomor_dokumen TEXT DEFAULT 'Ada',
    nomor_dokumen TEXT,
    judul_dokumen TEXT NOT NULL,
    tahun INT NOT NULL DEFAULT 2026,
    kategori TEXT DEFAULT 'PK Kelurahan',
    file_url TEXT NOT NULL,
    file_size TEXT DEFAULT '2.5 MB',
    uploaded_by TEXT,
    pihak_kesatu_jabatan TEXT,
    pihak_kesatu_nama TEXT,
    pihak_kesatu_nip TEXT,
    pihak_kedua_jabatan TEXT,
    pihak_kedua_nama TEXT,
    pihak_kedua_nip TEXT,
    status_ttd TEXT DEFAULT 'Sudah Ditandatangani',
    catatan TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_kinerja_arsip_pk_filter ON public.kinerja_arsip_pk(kecamatan_nama, kelurahan_nama, tahun);

-- ==============================================================================
-- 11. TABEL REKAM KINERJA TEMATIK WILAYAH (public.kinerja_tematik_records)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.kinerja_tematik_records (
    id TEXT PRIMARY KEY,
    kecamatan TEXT NOT NULL,
    kelurahan TEXT NOT NULL,
    tahun INT NOT NULL DEFAULT 2026,
    periode TEXT NOT NULL DEFAULT 'Semester I',
    is_kecamatan_scope BOOLEAN DEFAULT false,
    items JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_kinerja_tematik_records_wilayah ON public.kinerja_tematik_records(kecamatan, kelurahan, tahun, periode);

-- ==============================================================================
-- 12. TABEL DOKUMEN PERJANJIAN KINERJA FORMAL (public.perjanjian_kinerja_docs)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.perjanjian_kinerja_docs (
    id TEXT PRIMARY KEY,
    tahun INT NOT NULL DEFAULT 2026,
    kecamatan TEXT NOT NULL,
    kelurahan TEXT NOT NULL,
    nomor_dokumen TEXT,
    judul_dokumen TEXT NOT NULL,
    tanggal_penetapan TEXT,
    pihak_pertama JSONB DEFAULT '{}'::jsonb,
    pihak_kedua JSONB DEFAULT '{}'::jsonb,
    file_url TEXT NOT NULL,
    file_name TEXT,
    file_size TEXT,
    status_ttd TEXT DEFAULT 'Sudah Ditandatangani',
    catatan TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_perjanjian_kinerja_docs_wilayah ON public.perjanjian_kinerja_docs(kecamatan, kelurahan, tahun);

-- ==============================================================================
-- 13. TABEL JEJAK AUDIT SISTEM (public.audit_logs)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID,
    nama_pengguna TEXT NOT NULL DEFAULT 'Pengguna',
    user_name TEXT,
    role TEXT NOT NULL DEFAULT 'USER',
    user_role TEXT,
    instansi TEXT DEFAULT 'Bagian Pemerintahan',
    institution_name TEXT,
    modul TEXT NOT NULL DEFAULT 'AUTH',
    module TEXT,
    aksi TEXT NOT NULL DEFAULT 'ACTIVITY',
    action TEXT NOT NULL DEFAULT 'ACTIVITY',
    id_rekord TEXT DEFAULT '-',
    record_id TEXT,
    detail_metadata JSONB DEFAULT '{}'::jsonb,
    details JSONB DEFAULT '{}'::jsonb,
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_modul ON public.audit_logs(modul);
CREATE INDEX IF NOT EXISTS idx_audit_logs_role ON public.audit_logs(role);

-- ==============================================================================
-- 14. SETUP STORAGE BUCKETS UNTUK DOKUMEN & NASKAH (PRIVATE BY DEFAULT)
-- ==============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'simkerda-documents',
    'simkerda-documents',
    false,
    52428800, -- 50MB
    ARRAY['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'image/png', 'image/jpeg']
)
ON CONFLICT (id) DO UPDATE SET public = false;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'otda_documents',
    'otda_documents',
    false,
    52428800, -- 50MB
    ARRAY['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'image/png', 'image/jpeg']
)
ON CONFLICT (id) DO UPDATE SET public = false;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'fasilitasi_documents',
    'fasilitasi_documents',
    false,
    52428800, -- 50MB
    ARRAY['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'image/png', 'image/jpeg']
)
ON CONFLICT (id) DO UPDATE SET public = false;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'otda_lppd_files',
    'otda_lppd_files',
    false,
    52428800, -- 50MB
    ARRAY['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'image/png', 'image/jpeg']
)
ON CONFLICT (id) DO UPDATE SET public = false;

INSERT INTO storage.buckets (id, name, public)
VALUES ('kinerja-docs', 'kinerja-docs', false)
ON CONFLICT (id) DO UPDATE SET public = false;

-- ==============================================================================
-- 16. AKTIVASI ROW LEVEL SECURITY (RLS) PADA SEMUA TABEL
-- ==============================================================================
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.simkerda_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monografi_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monografi_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.otda_lppd_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.otda_fasilitasi ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.simkerda_potensi ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kinerja_matriks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kinerja_arsip_pk ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kinerja_tematik_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.perjanjian_kinerja_docs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- ==============================================================================
-- 17. KEBIJAKAN ROW LEVEL SECURITY (RLS) & STORAGE POLICIES TERBARU
-- ==============================================================================

-- ==============================================================================
-- 1. USER_PROFILES & PROTEKSI ROLE (Anti-Privilege Escalation & PII Protection)
-- ==============================================================================
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own profile" ON public.user_profiles;
DROP POLICY IF EXISTS "Users insert own profile" ON public.user_profiles;
DROP POLICY IF EXISTS "Users update own profile" ON public.user_profiles;
DROP POLICY IF EXISTS "Allow public read user_profiles" ON public.user_profiles;
DROP POLICY IF EXISTS "Allow public insert user_profiles" ON public.user_profiles;
DROP POLICY IF EXISTS "Allow public update user_profiles" ON public.user_profiles;
DROP POLICY IF EXISTS "Allow public delete user_profiles" ON public.user_profiles;
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.user_profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.user_profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.user_profiles;

CREATE POLICY "Users read own profile"
ON public.user_profiles FOR SELECT
TO authenticated
USING (auth.uid() = id OR auth.uid() = auth_user_id);

CREATE POLICY "Users insert own profile"
ON public.user_profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id OR auth.uid() = auth_user_id);

CREATE POLICY "Users update own profile"
ON public.user_profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id OR auth.uid() = auth_user_id)
WITH CHECK (auth.uid() = id OR auth.uid() = auth_user_id);

-- Trigger Proteksi Kolom Role
CREATE OR REPLACE FUNCTION public.enforce_role_immutable()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.role IS NULL OR NEW.role NOT IN ('MITRA', 'TAMU') THEN
      NEW.role := 'MITRA';
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.role IS DISTINCT FROM OLD.role THEN
      IF current_setting('app.allow_role_change', true) IS DISTINCT FROM 'on' THEN
        RAISE EXCEPTION 'Perubahan kolom role tidak diizinkan langsung. Gunakan fungsi admin_update_user_role().';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_user_profiles_role_lock ON public.user_profiles;
CREATE TRIGGER trg_user_profiles_role_lock
BEFORE INSERT OR UPDATE ON public.user_profiles
FOR EACH ROW EXECUTE FUNCTION public.enforce_role_immutable();

-- Fungsi Khusus Admin untuk Mengubah Role
CREATE OR REPLACE FUNCTION public.admin_update_user_role(
  target_profile_id UUID,
  new_role TEXT
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_role TEXT;
BEGIN
  SELECT role INTO caller_role
  FROM public.user_profiles
  WHERE id = auth.uid() OR auth_user_id = auth.uid()
  LIMIT 1;

  IF caller_role IS DISTINCT FROM 'SUPER_ADMIN' THEN
    RAISE EXCEPTION 'Hanya SUPER_ADMIN yang boleh mengubah role pengguna lain.';
  END IF;

  IF new_role NOT IN ('SUPER_ADMIN','TKKSD','ADMIN_OPD','ADMIN_KECAMATAN','ADMIN_KELURAHAN','MITRA','TAMU') THEN
    RAISE EXCEPTION 'Role % tidak valid.', new_role;
  END IF;

  PERFORM set_config('app.allow_role_change', 'on', true);
  UPDATE public.user_profiles
     SET role = new_role, updated_at = NOW()
   WHERE id = target_profile_id;
  PERFORM set_config('app.allow_role_change', 'off', true);
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_update_user_role(UUID, TEXT) TO authenticated;

-- ==============================================================================
-- 2. DATA OPERASIONAL LINTAS PERAN (TO authenticated)
-- ==============================================================================
-- monografi_data
DROP POLICY IF EXISTS "Allow public read monografi_data" ON public.monografi_data;
DROP POLICY IF EXISTS "Allow public insert monografi_data" ON public.monografi_data;
DROP POLICY IF EXISTS "Allow public update monografi_data" ON public.monografi_data;
DROP POLICY IF EXISTS "Allow public delete monografi_data" ON public.monografi_data;
CREATE POLICY "Authenticated read monografi_data" ON public.monografi_data FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated insert monografi_data" ON public.monografi_data FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated update monografi_data" ON public.monografi_data FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated delete monografi_data" ON public.monografi_data FOR DELETE TO authenticated USING (auth.uid() IS NOT NULL);

-- monografi_records
DROP POLICY IF EXISTS "Allow public read monografi" ON public.monografi_records;
DROP POLICY IF EXISTS "Allow public insert monografi" ON public.monografi_records;
DROP POLICY IF EXISTS "Allow public update monografi" ON public.monografi_records;
DROP POLICY IF EXISTS "Allow public delete monografi" ON public.monografi_records;
CREATE POLICY "Authenticated read monografi" ON public.monografi_records FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated insert monografi" ON public.monografi_records FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated update monografi" ON public.monografi_records FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated delete monografi" ON public.monografi_records FOR DELETE TO authenticated USING (auth.uid() IS NOT NULL);

-- otda_lppd_records
DROP POLICY IF EXISTS "Allow public read lppd" ON public.otda_lppd_records;
DROP POLICY IF EXISTS "Allow public insert lppd" ON public.otda_lppd_records;
DROP POLICY IF EXISTS "Allow public update lppd" ON public.otda_lppd_records;
DROP POLICY IF EXISTS "Allow public delete lppd" ON public.otda_lppd_records;
CREATE POLICY "Authenticated read lppd" ON public.otda_lppd_records FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated insert lppd" ON public.otda_lppd_records FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated update lppd" ON public.otda_lppd_records FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated delete lppd" ON public.otda_lppd_records FOR DELETE TO authenticated USING (auth.uid() IS NOT NULL);

-- otda_fasilitasi
DROP POLICY IF EXISTS "Allow public read otda_fasilitasi" ON public.otda_fasilitasi;
DROP POLICY IF EXISTS "Allow public insert otda_fasilitasi" ON public.otda_fasilitasi;
DROP POLICY IF EXISTS "Allow public update otda_fasilitasi" ON public.otda_fasilitasi;
DROP POLICY IF EXISTS "Allow public delete otda_fasilitasi" ON public.otda_fasilitasi;
CREATE POLICY "Authenticated read otda_fasilitasi" ON public.otda_fasilitasi FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated insert otda_fasilitasi" ON public.otda_fasilitasi FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated update otda_fasilitasi" ON public.otda_fasilitasi FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated delete otda_fasilitasi" ON public.otda_fasilitasi FOR DELETE TO authenticated USING (auth.uid() IS NOT NULL);

-- simkerda_potensi
DROP POLICY IF EXISTS "Allow public read simkerda_potensi" ON public.simkerda_potensi;
DROP POLICY IF EXISTS "Allow public insert simkerda_potensi" ON public.simkerda_potensi;
DROP POLICY IF EXISTS "Allow public update simkerda_potensi" ON public.simkerda_potensi;
DROP POLICY IF EXISTS "Allow public delete simkerda_potensi" ON public.simkerda_potensi;
CREATE POLICY "Authenticated read simkerda_potensi" ON public.simkerda_potensi FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated insert simkerda_potensi" ON public.simkerda_potensi FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated update simkerda_potensi" ON public.simkerda_potensi FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated delete simkerda_potensi" ON public.simkerda_potensi FOR DELETE TO authenticated USING (auth.uid() IS NOT NULL);

-- kinerja_matriks
DROP POLICY IF EXISTS "Allow public read kinerja_matriks" ON public.kinerja_matriks;
DROP POLICY IF EXISTS "Allow public insert kinerja_matriks" ON public.kinerja_matriks;
DROP POLICY IF EXISTS "Allow public update kinerja_matriks" ON public.kinerja_matriks;
DROP POLICY IF EXISTS "Allow public delete kinerja_matriks" ON public.kinerja_matriks;
CREATE POLICY "Authenticated read kinerja_matriks" ON public.kinerja_matriks FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated insert kinerja_matriks" ON public.kinerja_matriks FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated update kinerja_matriks" ON public.kinerja_matriks FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated delete kinerja_matriks" ON public.kinerja_matriks FOR DELETE TO authenticated USING (auth.uid() IS NOT NULL);

-- kinerja_arsip_pk
DROP POLICY IF EXISTS "Allow public read kinerja_arsip_pk" ON public.kinerja_arsip_pk;
DROP POLICY IF EXISTS "Allow public insert kinerja_arsip_pk" ON public.kinerja_arsip_pk;
DROP POLICY IF EXISTS "Allow public update kinerja_arsip_pk" ON public.kinerja_arsip_pk;
DROP POLICY IF EXISTS "Allow public delete kinerja_arsip_pk" ON public.kinerja_arsip_pk;
CREATE POLICY "Authenticated read kinerja_arsip_pk" ON public.kinerja_arsip_pk FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated insert kinerja_arsip_pk" ON public.kinerja_arsip_pk FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated update kinerja_arsip_pk" ON public.kinerja_arsip_pk FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated delete kinerja_arsip_pk" ON public.kinerja_arsip_pk FOR DELETE TO authenticated USING (auth.uid() IS NOT NULL);

-- kinerja_tematik_records
DROP POLICY IF EXISTS "Allow public read kinerja_tematik_records" ON public.kinerja_tematik_records;
DROP POLICY IF EXISTS "Allow public insert kinerja_tematik_records" ON public.kinerja_tematik_records;
DROP POLICY IF EXISTS "Allow public update kinerja_tematik_records" ON public.kinerja_tematik_records;
DROP POLICY IF EXISTS "Allow public delete kinerja_tematik_records" ON public.kinerja_tematik_records;
CREATE POLICY "Authenticated read kinerja_tematik_records" ON public.kinerja_tematik_records FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated insert kinerja_tematik_records" ON public.kinerja_tematik_records FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated update kinerja_tematik_records" ON public.kinerja_tematik_records FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated delete kinerja_tematik_records" ON public.kinerja_tematik_records FOR DELETE TO authenticated USING (auth.uid() IS NOT NULL);

-- perjanjian_kinerja_docs
DROP POLICY IF EXISTS "Allow public read perjanjian_kinerja_docs" ON public.perjanjian_kinerja_docs;
DROP POLICY IF EXISTS "Allow public insert perjanjian_kinerja_docs" ON public.perjanjian_kinerja_docs;
DROP POLICY IF EXISTS "Allow public update perjanjian_kinerja_docs" ON public.perjanjian_kinerja_docs;
DROP POLICY IF EXISTS "Allow public delete perjanjian_kinerja_docs" ON public.perjanjian_kinerja_docs;
CREATE POLICY "Authenticated read perjanjian_kinerja_docs" ON public.perjanjian_kinerja_docs FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated insert perjanjian_kinerja_docs" ON public.perjanjian_kinerja_docs FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated update perjanjian_kinerja_docs" ON public.perjanjian_kinerja_docs FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated delete perjanjian_kinerja_docs" ON public.perjanjian_kinerja_docs FOR DELETE TO authenticated USING (auth.uid() IS NOT NULL);

-- ==============================================================================
-- 3. AUDIT_LOGS (Append-Only)
-- ==============================================================================
DROP POLICY IF EXISTS "Allow public read audit_logs" ON public.audit_logs;
DROP POLICY IF EXISTS "Allow public insert audit_logs" ON public.audit_logs;
CREATE POLICY "Authenticated read audit_logs" ON public.audit_logs FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated insert audit_logs" ON public.audit_logs FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);

-- ==============================================================================
-- RLS POLICIES FOR: public.simkerda_proposals
-- ==============================================================================
ALTER TABLE public.simkerda_proposals ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id);
ALTER TABLE public.simkerda_proposals ADD COLUMN IF NOT EXISTS email_pic TEXT;
ALTER TABLE public.simkerda_proposals ADD COLUMN IF NOT EXISTS nomor_registrasi TEXT;
ALTER TABLE public.simkerda_proposals ADD COLUMN IF NOT EXISTS jadwal_internal_tanggal TEXT;
ALTER TABLE public.simkerda_proposals ADD COLUMN IF NOT EXISTS jadwal_internal_jam TEXT;
ALTER TABLE public.simkerda_proposals ADD COLUMN IF NOT EXISTS jadwal_internal_lokasi TEXT;
ALTER TABLE public.simkerda_proposals ADD COLUMN IF NOT EXISTS surat_undangan_internal_url TEXT;
ALTER TABLE public.simkerda_proposals ADD COLUMN IF NOT EXISTS jadwal_mitra_tanggal TEXT;
ALTER TABLE public.simkerda_proposals ADD COLUMN IF NOT EXISTS jadwal_mitra_jam TEXT;
ALTER TABLE public.simkerda_proposals ADD COLUMN IF NOT EXISTS jadwal_mitra_lokasi TEXT;
ALTER TABLE public.simkerda_proposals ADD COLUMN IF NOT EXISTS surat_undangan_mitra_url TEXT;
ALTER TABLE public.simkerda_proposals ENABLE ROW LEVEL SECURITY;

-- 1. Izin INSERT: Publik & User Terautentikasi (Pintu masuk permohonan baru)
DROP POLICY IF EXISTS "simkerda_proposals_insert_policy" ON public.simkerda_proposals;
DROP POLICY IF EXISTS "simkerda_proposals_insert_all" ON public.simkerda_proposals;
DROP POLICY IF EXISTS "Allow authenticated insert on simkerda_proposals" ON public.simkerda_proposals;
DROP POLICY IF EXISTS "Allow public insert proposals" ON public.simkerda_proposals;
CREATE POLICY "simkerda_proposals_insert_all"
ON public.simkerda_proposals FOR INSERT
TO public
WITH CHECK (true);

-- 2. Izin SELECT: Publik & User Terautentikasi (Pelacakan status usulan)
DROP POLICY IF EXISTS "simkerda_proposals_select_policy" ON public.simkerda_proposals;
DROP POLICY IF EXISTS "Allow authenticated read on simkerda_proposals" ON public.simkerda_proposals;
DROP POLICY IF EXISTS "Allow public read proposals" ON public.simkerda_proposals;
DROP POLICY IF EXISTS "Izinkan Staf Terotentikasi Membaca Data" ON public.simkerda_proposals;
DROP POLICY IF EXISTS "Izinkan Tamu Tracking Mandiri" ON public.simkerda_proposals;
CREATE POLICY "simkerda_proposals_select_policy"
ON public.simkerda_proposals FOR SELECT
TO public
USING (true);

-- 3. Izin UPDATE: Staf Verifikator Internal & Pemohon Sah (Kirim Revisi)
DROP POLICY IF EXISTS "Strict pemohon and staff update simkerda_proposals" ON public.simkerda_proposals;
DROP POLICY IF EXISTS "Allow upsert for new simkerda_proposals" ON public.simkerda_proposals;
DROP POLICY IF EXISTS "simkerda_proposals_update_policy" ON public.simkerda_proposals;
DROP POLICY IF EXISTS "Staff update simkerda_proposals" ON public.simkerda_proposals;
DROP POLICY IF EXISTS "Pemohon dan Staff update simkerda_proposals" ON public.simkerda_proposals;
DROP POLICY IF EXISTS "Allow public update proposals" ON public.simkerda_proposals;
DROP POLICY IF EXISTS "Allow authenticated update on simkerda_proposals" ON public.simkerda_proposals;

CREATE POLICY "simkerda_proposals_update_policy"
ON public.simkerda_proposals FOR UPDATE
TO authenticated
USING (
  -- Staf internal / Super Admin berhak verifikasi & ubah status
  EXISTS (
    SELECT 1 FROM public.user_profiles p
    WHERE (p.id = auth.uid() OR p.auth_user_id = auth.uid())
      AND p.role IN ('SUPER_ADMIN', 'TKKSD', 'ADMIN_OPD', 'ADMIN_KECAMATAN', 'ADMIN_KELURAHAN')
  )
  OR
  -- Pemohon sah boleh update usulan miliknya sendiri
  created_by = auth.uid()
  OR
  LOWER(TRIM(email_pic)) = LOWER(TRIM(auth.jwt() ->> 'email'))
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_profiles p
    WHERE (p.id = auth.uid() OR p.auth_user_id = auth.uid())
      AND p.role IN ('SUPER_ADMIN', 'TKKSD', 'ADMIN_OPD', 'ADMIN_KECAMATAN', 'ADMIN_KELURAHAN')
  )
  OR
  created_by = auth.uid()
  OR
  LOWER(TRIM(email_pic)) = LOWER(TRIM(auth.jwt() ->> 'email'))
);

-- 4. Izin DELETE: Hanya Staf Verifikator Internal
DROP POLICY IF EXISTS "Staff delete simkerda_proposals" ON public.simkerda_proposals;
DROP POLICY IF EXISTS "Allow public delete proposals" ON public.simkerda_proposals;
DROP POLICY IF EXISTS "Allow authenticated delete on simkerda_proposals" ON public.simkerda_proposals;
CREATE POLICY "Staff delete simkerda_proposals"
ON public.simkerda_proposals FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_profiles p
    WHERE (p.id = auth.uid() OR p.auth_user_id = auth.uid())
      AND p.role IN ('SUPER_ADMIN', 'TKKSD', 'ADMIN_OPD', 'ADMIN_KECAMATAN', 'ADMIN_KELURAHAN')
  )
);

-- ==============================================================================
-- 5. STORAGE BUCKET POLICIES (Private Bucket & Authenticated Only)
-- ==============================================================================
UPDATE storage.buckets SET public = false WHERE id IN (
  'simkerda-documents',
  'otda_documents',
  'fasilitasi_documents',
  'otda_lppd_files',
  'kinerja-docs'
);

-- simkerda-documents
DROP POLICY IF EXISTS "Public Read Access simkerda-documents" ON storage.objects;
DROP POLICY IF EXISTS "Public Insert Access simkerda-documents" ON storage.objects;
DROP POLICY IF EXISTS "Public Update Access simkerda-documents" ON storage.objects;
DROP POLICY IF EXISTS "Public Delete Access simkerda-documents" ON storage.objects;
DROP POLICY IF EXISTS "Auth Select simkerda-documents" ON storage.objects;
DROP POLICY IF EXISTS "Auth Insert simkerda-documents" ON storage.objects;
DROP POLICY IF EXISTS "Auth Update simkerda-documents" ON storage.objects;
DROP POLICY IF EXISTS "Auth Delete simkerda-documents" ON storage.objects;
CREATE POLICY "Auth Select simkerda-documents" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'simkerda-documents' AND auth.uid() IS NOT NULL);
CREATE POLICY "Auth Insert simkerda-documents" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'simkerda-documents' AND auth.uid() IS NOT NULL);
CREATE POLICY "Auth Update simkerda-documents" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'simkerda-documents' AND auth.uid() IS NOT NULL);
CREATE POLICY "Auth Delete simkerda-documents" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'simkerda-documents' AND auth.uid() IS NOT NULL);

-- otda_documents
DROP POLICY IF EXISTS "Public Read Access otda_documents" ON storage.objects;
DROP POLICY IF EXISTS "Public Insert Access otda_documents" ON storage.objects;
DROP POLICY IF EXISTS "Public Update Access otda_documents" ON storage.objects;
DROP POLICY IF EXISTS "Public Delete Access otda_documents" ON storage.objects;
DROP POLICY IF EXISTS "Auth Select otda_documents" ON storage.objects;
DROP POLICY IF EXISTS "Auth Insert otda_documents" ON storage.objects;
DROP POLICY IF EXISTS "Auth Update otda_documents" ON storage.objects;
DROP POLICY IF EXISTS "Auth Delete otda_documents" ON storage.objects;
CREATE POLICY "Auth Select otda_documents" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'otda_documents' AND auth.uid() IS NOT NULL);
CREATE POLICY "Auth Insert otda_documents" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'otda_documents' AND auth.uid() IS NOT NULL);
CREATE POLICY "Auth Update otda_documents" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'otda_documents' AND auth.uid() IS NOT NULL);
CREATE POLICY "Auth Delete otda_documents" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'otda_documents' AND auth.uid() IS NOT NULL);

-- fasilitasi_documents
DROP POLICY IF EXISTS "Public Read Access fasilitasi_documents" ON storage.objects;
DROP POLICY IF EXISTS "Public Insert Access fasilitasi_documents" ON storage.objects;
DROP POLICY IF EXISTS "Public Update Access fasilitasi_documents" ON storage.objects;
DROP POLICY IF EXISTS "Public Delete Access fasilitasi_documents" ON storage.objects;
DROP POLICY IF EXISTS "Auth Select fasilitasi_documents" ON storage.objects;
DROP POLICY IF EXISTS "Auth Insert fasilitasi_documents" ON storage.objects;
DROP POLICY IF EXISTS "Auth Update fasilitasi_documents" ON storage.objects;
DROP POLICY IF EXISTS "Auth Delete fasilitasi_documents" ON storage.objects;
CREATE POLICY "Auth Select fasilitasi_documents" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'fasilitasi_documents' AND auth.uid() IS NOT NULL);
CREATE POLICY "Auth Insert fasilitasi_documents" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'fasilitasi_documents' AND auth.uid() IS NOT NULL);
CREATE POLICY "Auth Update fasilitasi_documents" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'fasilitasi_documents' AND auth.uid() IS NOT NULL);
CREATE POLICY "Auth Delete fasilitasi_documents" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'fasilitasi_documents' AND auth.uid() IS NOT NULL);

-- otda_lppd_files
DROP POLICY IF EXISTS "Izinkan User Upload Data Dukung LPPD" ON storage.objects;
DROP POLICY IF EXISTS "Izinkan Publik Membaca Data Dukung LPPD" ON storage.objects;
DROP POLICY IF EXISTS "Auth Insert otda_lppd_files" ON storage.objects;
DROP POLICY IF EXISTS "Auth Select otda_lppd_files" ON storage.objects;
DROP POLICY IF EXISTS "Auth Update otda_lppd_files" ON storage.objects;
DROP POLICY IF EXISTS "Auth Delete otda_lppd_files" ON storage.objects;
CREATE POLICY "Auth Select otda_lppd_files" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'otda_lppd_files' AND auth.uid() IS NOT NULL);
CREATE POLICY "Auth Insert otda_lppd_files" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'otda_lppd_files' AND auth.uid() IS NOT NULL);
CREATE POLICY "Auth Update otda_lppd_files" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'otda_lppd_files' AND auth.uid() IS NOT NULL);
CREATE POLICY "Auth Delete otda_lppd_files" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'otda_lppd_files' AND auth.uid() IS NOT NULL);

-- kinerja-docs
DROP POLICY IF EXISTS "Allow public read kinerja-docs" ON storage.objects;
DROP POLICY IF EXISTS "Allow public upload kinerja-docs" ON storage.objects;
DROP POLICY IF EXISTS "Allow public update kinerja-docs" ON storage.objects;
DROP POLICY IF EXISTS "Allow public delete kinerja-docs" ON storage.objects;
DROP POLICY IF EXISTS "Auth Select kinerja-docs" ON storage.objects;
DROP POLICY IF EXISTS "Auth Insert kinerja-docs" ON storage.objects;
DROP POLICY IF EXISTS "Auth Update kinerja-docs" ON storage.objects;
DROP POLICY IF EXISTS "Auth Delete kinerja-docs" ON storage.objects;
CREATE POLICY "Auth Select kinerja-docs" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'kinerja-docs' AND auth.uid() IS NOT NULL);
CREATE POLICY "Auth Insert kinerja-docs" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'kinerja-docs' AND auth.uid() IS NOT NULL);
CREATE POLICY "Auth Update kinerja-docs" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'kinerja-docs' AND auth.uid() IS NOT NULL);
CREATE POLICY "Auth Delete kinerja-docs" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'kinerja-docs' AND auth.uid() IS NOT NULL);

-- ==============================================================================
-- 18. DATABASE RPC: get_public_simkerda_stats()
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.get_public_simkerda_stats()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_total INT := 0;
    v_pending_admin INT := 0;
    v_in_tkksd INT := 0;
    v_signed INT := 0;
    v_ksdd_count INT := 0;
    v_ksdpk_count INT := 0;
    v_sinergi_count INT := 0;
    v_status_distribution JSONB;
    v_top_urusan JSONB := '[]'::jsonb;
    v_category_breakdown JSONB;
    v_opd_breakdown JSONB := '[]'::jsonb;
    v_published_ksb JSONB := '[]'::jsonb;
    v_result JSONB;
BEGIN
    -- 1. Total Permohonan Masuk
    SELECT COUNT(*) INTO v_total FROM public.simkerda_proposals;

    -- 2. Menunggu Verifikasi Administrasi / Revisi Berkas
    SELECT COUNT(*) INTO v_pending_admin 
    FROM public.simkerda_proposals
    WHERE status = 'Menunggu Verifikasi Administrasi (Admin)'
       OR status = 'Perlu Revisi Administrasi'
       OR status ILIKE '%Verifikasi%'
       OR status ILIKE '%Revisi%'
       OR UPPER(status) IN ('SUBMITTED', 'PENDING ADMIN', 'MENUNGGU');

    -- 3. Terbit Resmi / Naskah TTD Aktif / Disetujui
    SELECT COUNT(*) INTO v_signed
    FROM public.simkerda_proposals
    WHERE status = 'Disetujui / Terbit Resmi'
       OR status = 'Disetujui / Siap Ttd'
       OR status ILIKE '%Terbit%'
       OR status ILIKE '%Selesai%'
       OR status ILIKE '%Disetujui%'
       OR (final_signed_pdf IS NOT NULL AND final_signed_pdf <> '')
       OR (final_signed_pdf_url IS NOT NULL AND final_signed_pdf_url <> '')
       OR (nomor_naskah IS NOT NULL AND nomor_naskah <> '');

    -- 4. Pembahasan TKKSD & Harmonisasi (Tahap Pembahasan Aktif)
    SELECT COUNT(*) INTO v_in_tkksd
    FROM public.simkerda_proposals
    WHERE (status ILIKE '%TKKSD%' OR status ILIKE '%Mitra%' OR status ILIKE '%Penandatanganan%' OR status ILIKE '%Harmonisasi%' OR status ILIKE '%Pembahasan%')
      AND status NOT ILIKE '%Terbit%'
      AND status NOT ILIKE '%Disetujui%'
      AND status NOT ILIKE '%Selesai%'
      AND status NOT ILIKE '%Verifikasi%'
      AND status NOT ILIKE '%Revisi%'
      AND UPPER(status) NOT IN ('SUBMITTED', 'PENDING ADMIN', 'MENUNGGU');

    -- Normalisasi jika terdapat status varian khusus
    IF v_total > 0 AND (v_pending_admin + v_in_tkksd + v_signed) < v_total THEN
        v_in_tkksd := v_total - v_pending_admin - v_signed;
        IF v_in_tkksd < 0 THEN v_in_tkksd := 0; END IF;
    END IF;

    -- 5. Format Distribusi Status (Donut Chart & Legend)
    v_status_distribution := jsonb_build_array(
        jsonb_build_object(
            'name', 'Menunggu Verifikasi Administrasi',
            'count', v_pending_admin,
            'color', 'bg-amber-400 text-slate-900',
            'stroke', '#F59E0B',
            'percentage', CASE WHEN v_total > 0 THEN ROUND((v_pending_admin::numeric / v_total::numeric) * 100) ELSE 0 END
        ),
        jsonb_build_object(
            'name', 'Dalam Pembahasan TKKSD & Harmonisasi',
            'count', v_in_tkksd,
            'color', 'bg-blue-400 text-slate-900',
            'stroke', '#3B82F6',
            'percentage', CASE WHEN v_total > 0 THEN ROUND((v_in_tkksd::numeric / v_total::numeric) * 100) ELSE 0 END
        ),
        jsonb_build_object(
            'name', 'Terbit Resmi / Naskah TTD Aktif',
            'count', v_signed,
            'color', 'bg-emerald-400 text-slate-900',
            'stroke', '#10B981',
            'percentage', CASE WHEN v_total > 0 THEN ROUND((v_signed::numeric / v_total::numeric) * 100) ELSE 0 END
        )
    );

    -- 6. Statistik Top Urusan Pemerintahan (Permendagri 22/2020)
    BEGIN
        WITH raw_proposals AS (
            SELECT 
                id,
                opd,
                opd_pengampu,
                judul_kerja_sama,
                description,
                priority_program_category,
                priority_program_sub,
                CASE 
                    WHEN urusan_list IS NOT NULL AND jsonb_typeof(to_jsonb(urusan_list)) = 'array' THEN to_jsonb(urusan_list)
                    ELSE '[]'::jsonb
                END AS json_urusan
            FROM public.simkerda_proposals
        ),
        extracted_urusan AS (
            SELECT 
                TRIM(jsonb_array_elements_text(json_urusan)) AS urusan_name
            FROM raw_proposals
            WHERE jsonb_array_length(json_urusan) > 0

            UNION ALL

            SELECT 
                CASE 
                    WHEN LOWER(COALESCE(opd_pengampu, opd, '')) ILIKE '%kesehatan%' OR LOWER(COALESCE(judul_kerja_sama, description, '')) ILIKE '%kesehatan%' THEN 'Kesehatan'
                    WHEN LOWER(COALESCE(opd_pengampu, opd, '')) ILIKE '%pendidikan%' OR LOWER(COALESCE(judul_kerja_sama, description, '')) ILIKE '%sekolah%' THEN 'Pendidikan'
                    WHEN LOWER(COALESCE(opd_pengampu, opd, '')) ILIKE '%lingkungan%' OR LOWER(COALESCE(judul_kerja_sama, description, '')) ILIKE '%sampah%' THEN 'Lingkungan Hidup'
                    WHEN LOWER(COALESCE(opd_pengampu, opd, '')) ILIKE '%pupr%' OR LOWER(COALESCE(judul_kerja_sama, description, '')) ILIKE '%infrastruktur%' THEN 'Pekerjaan Umum dan Penataan Ruang'
                    WHEN LOWER(COALESCE(opd_pengampu, opd, '')) ILIKE '%sosial%' OR LOWER(COALESCE(judul_kerja_sama, description, '')) ILIKE '%sosial%' THEN 'Sosial'
                    WHEN LOWER(COALESCE(opd_pengampu, opd, '')) ILIKE '%kominfo%' OR LOWER(COALESCE(judul_kerja_sama, description, '')) ILIKE '%digital%' THEN 'Komunikasi dan Informatika'
                    WHEN LOWER(COALESCE(opd_pengampu, opd, '')) ILIKE '%koperasi%' OR LOWER(COALESCE(opd_pengampu, opd, '')) ILIKE '%umkm%' THEN 'Koperasi, Usaha Kecil dan Menengah'
                    WHEN LOWER(COALESCE(opd_pengampu, opd, '')) ILIKE '%perhubungan%' OR LOWER(COALESCE(opd_pengampu, opd, '')) ILIKE '%dishub%' THEN 'Perhubungan'
                    WHEN LOWER(COALESCE(opd_pengampu, opd, '')) ILIKE '%pemuda%' OR LOWER(COALESCE(opd_pengampu, opd, '')) ILIKE '%olahraga%' OR LOWER(COALESCE(opd_pengampu, opd, '')) ILIKE '%pariwisata%' THEN 'Kepemudaan dan Olahraga'
                    ELSE 'Perencanaan Pembangunan'
                END AS urusan_name
            FROM raw_proposals
            WHERE jsonb_array_length(json_urusan) = 0
        ),
        aggregated_urusan AS (
            SELECT 
                urusan_name,
                COUNT(*) AS urusan_count
            FROM extracted_urusan
            WHERE urusan_name IS NOT NULL AND TRIM(urusan_name) <> ''
            GROUP BY urusan_name
            ORDER BY urusan_count DESC
            LIMIT 5
        ),
        total_agg AS (
            SELECT COALESCE(SUM(urusan_count), 1) AS total_count FROM aggregated_urusan
        )
        SELECT 
            COALESCE(
                jsonb_agg(
                    jsonb_build_object(
                        'name', a.urusan_name,
                        'count', a.urusan_count,
                        'percentage', GREATEST(8, ROUND((a.urusan_count::numeric / t.total_count::numeric) * 100))
                    )
                ),
                '[]'::jsonb
            ) INTO v_top_urusan
        FROM aggregated_urusan a
        CROSS JOIN total_agg t;
    EXCEPTION WHEN OTHERS THEN
        v_top_urusan := '[]'::jsonb;
    END;

    -- Standar default 5 urusan Permendagri 22/2020 jika database masih kosong
    IF v_top_urusan IS NULL OR jsonb_array_length(v_top_urusan) = 0 THEN
        v_top_urusan := jsonb_build_array(
            jsonb_build_object('name', 'Kesehatan & Pelayanan Medis', 'count', 0, 'percentage', 35),
            jsonb_build_object('name', 'Pekerjaan Umum & Tata Ruang', 'count', 0, 'percentage', 25),
            jsonb_build_object('name', 'Pendidikan & Beasiswa Daerah', 'count', 0, 'percentage', 20),
            jsonb_build_object('name', 'Lingkungan Hidup & Kebersihan', 'count', 0, 'percentage', 12),
            jsonb_build_object('name', 'Koperasi, UKM & Perdagangan', 'count', 0, 'percentage', 8)
        );
    END IF;

    -- 7. Komposisi Kategori Pemohon / Mitra Breakdown
    SELECT COUNT(*) INTO v_ksdd_count FROM public.simkerda_proposals WHERE UPPER(category) = 'KSDD';
    SELECT COUNT(*) INTO v_ksdpk_count FROM public.simkerda_proposals WHERE UPPER(category) = 'KSDPK' OR category IS NULL OR category = '';
    SELECT COUNT(*) INTO v_sinergi_count FROM public.simkerda_proposals WHERE UPPER(category) = 'SINERGI' OR doc_type ILIKE '%Sinergi%';

    v_category_breakdown := jsonb_build_array(
        jsonb_build_object(
            'name', 'KSDD (Kerja Sama Antar Pemda)',
            'count', v_ksdd_count,
            'percentage', CASE WHEN v_total > 0 THEN ROUND((v_ksdd_count::numeric / v_total::numeric) * 100) ELSE 0 END,
            'badge', 'KSDD',
            'style', 'border-blue-500/40 bg-blue-500/10 text-blue-300'
        ),
        jsonb_build_object(
            'name', 'KSDPK (Kerja Sama Pihak Ketiga)',
            'count', v_ksdpk_count,
            'percentage', CASE WHEN v_total > 0 THEN ROUND((v_ksdpk_count::numeric / v_total::numeric) * 100) ELSE 0 END,
            'badge', 'KSDPK',
            'style', 'border-amber-500/40 bg-amber-500/10 text-amber-300'
        ),
        jsonb_build_object(
            'name', 'Sinergi Perencanaan & CSR',
            'count', v_sinergi_count,
            'percentage', CASE WHEN v_total > 0 THEN ROUND((v_sinergi_count::numeric / v_total::numeric) * 100) ELSE 0 END,
            'badge', 'SINERGI',
            'style', 'border-purple-500/40 bg-purple-500/10 text-purple-300'
        )
    );

    -- 8. Distribusi OPD Pengampu
    BEGIN
        WITH raw_opd AS (
            SELECT 
                COALESCE(NULLIF(TRIM(opd_pengampu), ''), NULLIF(TRIM(opd), ''), 'Bagian Pemerintahan SETDA Kota Bontang') AS opd_name,
                COUNT(*) AS opd_count
            FROM public.simkerda_proposals
            GROUP BY opd_name
            ORDER BY opd_count DESC
            LIMIT 5
        )
        SELECT 
            COALESCE(
                jsonb_agg(
                    jsonb_build_object(
                        'name', opd_name,
                        'count', opd_count,
                        'percentage', CASE WHEN v_total > 0 THEN ROUND((opd_count::numeric / v_total::numeric) * 100) ELSE 0 END
                    )
                ),
                '[]'::jsonb
            ) INTO v_opd_breakdown
        FROM raw_opd;
    EXCEPTION WHEN OTHERS THEN
        v_opd_breakdown := '[]'::jsonb;
    END;

    -- 9. Daftar Dokumen KSB Induk Terbit (Metadata Publik Aman untuk Induk PKS)
    BEGIN
        SELECT 
            COALESCE(
                jsonb_agg(
                    jsonb_build_object(
                        'id', id,
                        'nomorNaskah', COALESCE(nomor_naskah, id),
                        'judulKerjaSama', COALESCE(judul_kerja_sama, description, 'Kesepakatan Bersama'),
                        'applicantInstitution', COALESCE(applicant_institution, ''),
                        'docType', COALESCE(doc_type, 'Kesepakatan Bersama (KSB)'),
                        'status', COALESCE(status, 'Disetujui / Terbit Resmi')
                    )
                ),
                '[]'::jsonb
            ) INTO v_published_ksb
        FROM public.simkerda_proposals
        WHERE (doc_type ILIKE '%Kesepakatan Bersama%' OR doc_type ILIKE '%KSB%' OR doc_type ILIKE '%MoU%' OR doc_format ILIKE '%Kesepakatan Bersama%' OR doc_format ILIKE '%KSB%')
          AND (
              status = 'Disetujui / Terbit Resmi' 
              OR status = 'Disetujui / Siap Ttd'
              OR status ILIKE '%Terbit%'
              OR status ILIKE '%Disetujui%' 
              OR status ILIKE '%Selesai%'
              OR (final_signed_pdf IS NOT NULL AND final_signed_pdf <> '')
              OR (nomor_naskah IS NOT NULL AND nomor_naskah <> '')
          );
    EXCEPTION WHEN OTHERS THEN
        v_published_ksb := '[]'::jsonb;
    END;

    -- Kembalikan Struktur Agregasi Lengkap
    v_result := jsonb_build_object(
        'total', v_total,
        'pendingAdmin', v_pending_admin,
        'inTkksd', v_in_tkksd,
        'signed', v_signed,
        'statusDistribution', v_status_distribution,
        'topUrusan', v_top_urusan,
        'categoryBreakdown', v_category_breakdown,
        'opdBreakdown', v_opd_breakdown,
        'publishedKsbOptions', v_published_ksb
    );

    RETURN v_result;
END;
$$;

-- Berikan izin akses eksekusi fungsi ke role anon dan authenticated
GRANT EXECUTE ON FUNCTION public.get_public_simkerda_stats() TO anon, authenticated, service_role;

-- ==============================================================================
-- 19. DATABASE RPC: track_simkerda_proposal(p_search_term TEXT)
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.track_simkerda_proposal(p_search_term TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_proposal JSONB;
BEGIN
    IF p_search_term IS NULL OR TRIM(p_search_term) = '' THEN
        RETURN NULL;
    END IF;

    SELECT to_jsonb(p) INTO v_proposal
    FROM public.simkerda_proposals p
    WHERE LOWER(p.id) = LOWER(TRIM(p_search_term))
       OR (p.nomor_naskah IS NOT NULL AND LOWER(p.nomor_naskah) = LOWER(TRIM(p_search_term)))
       OR (p.applicant_institution IS NOT NULL AND LOWER(p.applicant_institution) ILIKE '%' || LOWER(TRIM(p_search_term)) || '%')
       OR (p.judul_kerja_sama IS NOT NULL AND LOWER(p.judul_kerja_sama) ILIKE '%' || LOWER(TRIM(p_search_term)) || '%')
    LIMIT 1;

    RETURN v_proposal;
END;
$$;

-- Berikan izin akses eksekusi fungsi pencarian tracking ke anon dan authenticated
GRANT EXECUTE ON FUNCTION public.track_simkerda_proposal(TEXT) TO anon, authenticated, service_role;

-- Migrasi kolom document_verifications pada otda_fasilitasi (Item-Level Document Checklist & Selective Revision)
ALTER TABLE public.otda_fasilitasi ADD COLUMN IF NOT EXISTS document_verifications JSONB DEFAULT '{}'::jsonb;

-- ==============================================================================
-- 20. DATABASE RPC: get_otda_fasilitasi_stats()
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.get_otda_fasilitasi_stats()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_total INT := 0;
    v_verifikasi INT := 0;
    v_diproses INT := 0;
    v_revisi INT := 0;
    v_selesai INT := 0;
    v_result JSONB;
BEGIN
    SELECT COUNT(*) INTO v_total FROM public.otda_fasilitasi;

    SELECT COUNT(*) INTO v_verifikasi 
    FROM public.otda_fasilitasi 
    WHERE status IN ('SUBMITTED', 'VERIFIKASI') 
       OR status ILIKE '%Menunggu Verifikasi%' 
       OR status ILIKE '%Sedang Diverifikasi%';

    SELECT COUNT(*) INTO v_diproses 
    FROM public.otda_fasilitasi 
    WHERE status = 'DIPROSES' 
       OR status ILIKE '%Diproses%';

    SELECT COUNT(*) INTO v_revisi 
    FROM public.otda_fasilitasi 
    WHERE status = 'REVISI' 
       OR status ILIKE '%Perlu Perbaikan%' 
       OR status ILIKE '%Perlu Revisi%';

    SELECT COUNT(*) INTO v_selesai 
    FROM public.otda_fasilitasi 
    WHERE status = 'SELESAI' 
       OR status ILIKE '%Selesai%' 
       OR status ILIKE '%Terbit%';

    v_result := jsonb_build_object(
        'total', v_total,
        'verifikasi', v_verifikasi,
        'diproses', v_diproses,
        'revisi', v_revisi,
        'selesai', v_selesai
    );

    RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_otda_fasilitasi_stats() TO anon, authenticated, service_role;

