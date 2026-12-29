BEGIN;
CREATE TABLE IF NOT EXISTS auth.lppd_locks (
 tahun integer PRIMARY KEY, locked_at timestamptz NOT NULL DEFAULT now(), locked_by uuid NOT NULL
);
REVOKE ALL ON auth.lppd_locks FROM PUBLIC,anon,authenticated,service_role;

ALTER TABLE public.otda_lppd_records
 ADD COLUMN IF NOT EXISTS tahun integer,
 ADD COLUMN IF NOT EXISTS triwulan text,
 ADD COLUMN IF NOT EXISTS opd_id text,
 ADD COLUMN IF NOT EXISTS kode_ikk text,
 ADD COLUMN IF NOT EXISTS pembilang numeric,
 ADD COLUMN IF NOT EXISTS penyebut numeric,
 ADD COLUMN IF NOT EXISTS capaian numeric;

-- Data sebelum migrasi menyimpan tahun di JSON. Jangan menebak tahun dari tanggal migrasi.
UPDATE public.otda_lppd_records SET
 tahun=coalesce((details->>'tahun')::integer,substring(id from '^ikk-([0-9]{4})-')::integer,2026),
 triwulan=coalesce(details->>'triwulan',case
   when id ~ 'TriwulanIV|TW4' then 'Triwulan IV'
   when id ~ 'TriwulanIII|TW3' then 'Triwulan III'
   when id ~ 'TriwulanII|TW2' then 'Triwulan II' else 'Triwulan I' end),
 opd_id=lower(coalesce(nullif(trim(details->>'opdId'),''),nullif(trim(opd_pengampu),''))),
 kode_ikk=lower(trim(coalesce(nullif(kode,''),details->>'noIkk',nama))),
 pembilang=(details->>'param1Nilai')::numeric,
 penyebut=coalesce((details->>'param2Nilai')::numeric,target_2026),
 capaian=coalesce((details->>'capaianPercent')::numeric,realisasi_2026)
WHERE record_type='IKK' AND tahun IS NULL;
UPDATE public.otda_lppd_records SET tahun=(details->>'year')::int
WHERE record_type='DOCUMENT' AND tahun IS NULL;
-- Bila ada duplikat, batalkan migrasi tanpa membuang baris lama.
CREATE UNIQUE INDEX IF NOT EXISTS lppd_unique_period
 ON public.otda_lppd_records(tahun,triwulan,kode_ikk,opd_id);

CREATE OR REPLACE FUNCTION auth.lppd_fields() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='UPDATE' AND (OLD.record_type<>NEW.record_type OR OLD.id<>NEW.id) THEN
   RAISE EXCEPTION 'Identitas rekaman tidak dapat diganti';
 END IF;
 IF NEW.record_type='IKK' THEN
   NEW.tahun:=(NEW.details->>'tahun')::integer;
   NEW.triwulan:=NEW.details->>'triwulan';
   NEW.kode_ikk:=lower(trim(NEW.kode));
   NEW.opd_id:=lower(coalesce(nullif(trim(NEW.details->>'opdId'),''),nullif(trim(NEW.opd_pengampu),'')));
   IF TG_OP='UPDATE' AND current_user IN ('authenticated','anon') AND NOT auth.staff_for(NULL)
     AND (NEW.triwulan,NEW.kode_ikk,NEW.opd_id,NEW.opd_pengampu)
       IS DISTINCT FROM (OLD.triwulan,OLD.kode_ikk,OLD.opd_id,OLD.opd_pengampu)
   THEN RAISE EXCEPTION 'Hanya Super Admin dapat mengubah identitas IKK'; END IF;
   NEW.pembilang:=(NEW.details->>'param1Nilai')::numeric;
   NEW.penyebut:=(NEW.details->>'param2Nilai')::numeric;
   NEW.capaian:=(NEW.details->>'capaianPercent')::numeric;
   IF NEW.triwulan IS NULL OR NEW.triwulan NOT IN ('Triwulan I','Triwulan II','Triwulan III','Triwulan IV')
     OR NEW.opd_id IS NULL OR nullif(NEW.kode_ikk,'') IS NULL THEN RAISE EXCEPTION 'Identitas IKK belum lengkap'; END IF;
 ELSIF NEW.record_type='DOCUMENT' THEN
   NEW.tahun:=(NEW.details->>'year')::integer;
   IF NEW.id IS DISTINCT FROM 'otda_performance_docs_'||NEW.tahun THEN RAISE EXCEPTION 'Tahun dokumen tidak cocok'; END IF;
 ELSIF NEW.record_type='MACRO' AND NEW.id='otda_macro_summary' THEN
   NEW.tahun:=NULL;
   RETURN NEW;
 ELSE RAISE EXCEPTION 'Jenis rekaman LPPD tidak valid';
 END IF;
 IF NEW.tahun IS NULL OR NEW.tahun NOT BETWEEN 2020 AND extract(year from now() at time zone 'Asia/Makassar')
   OR (TG_OP='UPDATE' AND OLD.tahun IS DISTINCT FROM NEW.tahun)
 THEN RAISE EXCEPTION 'Tahun tidak valid atau berubah. Gunakan Salin Struktur IKK.'; END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS lppd_fields ON public.otda_lppd_records;
CREATE TRIGGER lppd_fields BEFORE INSERT OR UPDATE ON public.otda_lppd_records
 FOR EACH ROW EXECUTE FUNCTION auth.lppd_fields();

-- Lindungi juga jalur API umum. Serialisasi dengan perubahan kunci dan penyalinan.
CREATE OR REPLACE FUNCTION auth.lppd_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE y int; old_data jsonb; new_data jsonb;
BEGIN
 PERFORM pg_advisory_xact_lock_shared(72641032);
 IF TG_TABLE_SCHEMA='storage' THEN
   y:=substring(coalesce(OLD.name,NEW.name) from '^data-dukung/([0-9]{4})/')::int;
 ELSIF coalesce(NEW.record_type,OLD.record_type)='MACRO' THEN
   old_data:=OLD.details->'macroData';
   new_data:=NEW.details->'macroData';
   IF EXISTS (
    WITH changes AS (
     SELECT side,k.key AS indicator,v->>'year' AS yr,v->'val' AS val
     FROM (VALUES (1,old_data),(2,new_data)) s(side,d)
     CROSS JOIN LATERAL jsonb_each(d) k
     CROSS JOIN LATERAL jsonb_array_elements(k.value->'data') v
    )
    SELECT FROM changes c JOIN auth.lppd_locks l ON l.tahun=c.yr::int
    GROUP BY indicator,yr,val HAVING count(*) FILTER(WHERE side=1)<>count(*) FILTER(WHERE side=2)
   ) THEN RAISE EXCEPTION 'Nilai makro tahun terkunci tidak dapat diubah'; END IF;
   RETURN NULL;
 ELSE
   y:=coalesce(OLD.tahun,NEW.tahun);
 END IF;
 IF EXISTS(SELECT FROM auth.lppd_locks WHERE tahun=y) THEN RAISE EXCEPTION 'Tahun % dikunci',y; END IF;
 RETURN NULL;
END $$;
DROP TRIGGER IF EXISTS lppd_lock ON public.otda_lppd_records;
CREATE TRIGGER lppd_lock AFTER INSERT OR UPDATE OR DELETE ON public.otda_lppd_records
 FOR EACH ROW EXECUTE FUNCTION auth.lppd_guard();
DROP TRIGGER IF EXISTS lppd_file_lock ON storage.objects;
CREATE TRIGGER lppd_file_lock AFTER UPDATE OR DELETE ON storage.objects
 FOR EACH ROW WHEN (OLD.bucket_id='otda_lppd_files') EXECUTE FUNCTION auth.lppd_guard();

DROP TRIGGER IF EXISTS lppd_upload_lock ON storage.objects;
CREATE TRIGGER lppd_upload_lock AFTER INSERT ON storage.objects
 FOR EACH ROW WHEN (NEW.bucket_id='otda_lppd_files') EXECUTE FUNCTION auth.lppd_guard();

DROP POLICY IF EXISTS lppd_admin_new ON public.otda_lppd_records;
CREATE POLICY lppd_admin_new ON public.otda_lppd_records AS RESTRICTIVE FOR INSERT WITH CHECK(auth.staff_for(NULL));
DROP POLICY IF EXISTS lppd_admin_remove ON public.otda_lppd_records;
CREATE POLICY lppd_admin_remove ON public.otda_lppd_records AS RESTRICTIVE FOR DELETE USING(auth.staff_for(NULL));
DROP POLICY IF EXISTS lppd_admin_change ON public.otda_lppd_records;
CREATE POLICY lppd_admin_change ON public.otda_lppd_records AS RESTRICTIVE FOR UPDATE
 USING(record_type='IKK' OR auth.staff_for(NULL)) WITH CHECK(record_type='IKK' OR auth.staff_for(NULL));

CREATE OR REPLACE FUNCTION auth.copy_ikk(dest integer) RETURNS integer
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $$
DECLARE n int;
BEGIN
 PERFORM pg_advisory_xact_lock(72641032);
 INSERT INTO public.otda_lppd_records(record_type,nama,kode,urusan,opd_pengampu,rumus,definisi,satuan,status_validasi,details)
 SELECT 'IKK',nama,coalesce(nullif(kode,''),details->>'noIkk',nama),urusan,opd_pengampu,rumus,definisi,satuan,'Belum Diisi',
 jsonb_build_object('tahun',dest,'triwulan',triwulan,'opdId',opd_id,'kategoriUrusan',details->>'kategoriUrusan',
   'param1Nama',details->>'param1Nama','param2Nama',details->>'param2Nama','orderIndex',details->'orderIndex',
   'statusApip','BELUM ISI DATA','diperbarui','')
 FROM public.otda_lppd_records WHERE record_type='IKK' AND tahun=dest-1
 ON CONFLICT (tahun,triwulan,kode_ikk,opd_id) DO NOTHING;
 GET DIAGNOSTICS n=ROW_COUNT;
 RETURN n;
END $$;
REVOKE ALL ON FUNCTION auth.copy_ikk(integer) FROM PUBLIC,anon,authenticated,service_role;

ALTER TABLE public.monografi_data ALTER COLUMN tahun_anggaran SET DEFAULT extract(year from now() at time zone 'Asia/Makassar')::integer;
ALTER TABLE public.monografi_records ALTER COLUMN tahun_anggaran SET DEFAULT extract(year from now() at time zone 'Asia/Makassar')::integer;
ALTER TABLE public.kinerja_matriks ALTER COLUMN tahun SET DEFAULT extract(year from now() at time zone 'Asia/Makassar')::integer;
ALTER TABLE public.kinerja_arsip_pk ALTER COLUMN tahun SET DEFAULT extract(year from now() at time zone 'Asia/Makassar')::integer;
ALTER TABLE public.kinerja_tematik_records ALTER COLUMN tahun SET DEFAULT extract(year from now() at time zone 'Asia/Makassar')::integer;
ALTER TABLE public.perjanjian_kinerja_docs ALTER COLUMN tahun SET DEFAULT extract(year from now() at time zone 'Asia/Makassar')::integer;
COMMIT;
