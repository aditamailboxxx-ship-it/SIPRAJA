BEGIN;
CREATE TABLE IF NOT EXISTS auth.login_limits (
 id text PRIMARY KEY, tries int NOT NULL, until_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS login_limits_expiry ON auth.login_limits(until_at);
REVOKE ALL ON auth.login_limits FROM PUBLIC,anon,authenticated,service_role;

-- Klaim peran dan unit hanya dari profil aktif di database.
CREATE OR REPLACE FUNCTION auth.staff_for(unit_name text, allow_team boolean DEFAULT false)
RETURNS boolean LANGUAGE sql STABLE SECURITY INVOKER SET search_path=pg_catalog AS $$
 SELECT EXISTS(SELECT FROM public.user_profiles p WHERE p.auth_user_id=auth.uid()
 AND p.is_active AND p.status='active' AND (
 p.role='SUPER_ADMIN' OR (allow_team AND p.role='TKKSD') OR
 (p.role IN ('ADMIN_OPD','ADMIN_KECAMATAN','ADMIN_KELURAHAN')
 AND lower(nullif(trim(unit_name),''))=lower(trim(coalesce(nullif(p.instansi_opd,''),p.institution_name))))));
$$;
CREATE OR REPLACE FUNCTION auth.lock_profile_scope() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF current_user IN ('authenticated','anon') AND (
   NEW.status IS DISTINCT FROM OLD.status OR NEW.is_active IS DISTINCT FROM OLD.is_active
   OR NEW.email_verified IS DISTINCT FROM OLD.email_verified
   OR (OLD.role NOT IN ('MITRA','TAMU') AND
   (NEW.instansi_opd, NEW.institution_name,NEW.unit_kerja,NEW.sub_unit) IS DISTINCT FROM
   (OLD.instansi_opd, OLD.institution_name,OLD.unit_kerja,OLD.sub_unit))
 ) THEN RAISE EXCEPTION 'Perubahan akses profil perlu persetujuan admin'; END IF;
 RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS lock_profile_scope ON public.user_profiles;
CREATE TRIGGER lock_profile_scope BEFORE UPDATE ON public.user_profiles
 FOR EACH ROW EXECUTE FUNCTION auth.lock_profile_scope();

REVOKE EXECUTE ON FUNCTION public.resolve_login_email(text) FROM PUBLIC,anon,authenticated,service_role;
DROP POLICY IF EXISTS audit_read_scope ON public.audit_logs;
CREATE POLICY audit_read_scope ON public.audit_logs AS RESTRICTIVE FOR SELECT
 USING (user_id=auth.uid()::text OR auth.staff_for(NULL));
DROP POLICY IF EXISTS audit_insert_scope ON public.audit_logs;
CREATE POLICY audit_insert_scope ON public.audit_logs AS RESTRICTIVE FOR INSERT
 WITH CHECK (user_id=auth.uid()::text);
DROP POLICY IF EXISTS fasilitasi_scope ON public.otda_fasilitasi;
CREATE POLICY fasilitasi_scope ON public.otda_fasilitasi AS RESTRICTIVE FOR ALL
 USING (applicant_user_id=auth.uid()::text OR auth.staff_for(NULL))
 WITH CHECK ((applicant_user_id=auth.uid()::text AND status='SUBMITTED') OR auth.staff_for(NULL));
DROP POLICY IF EXISTS fasilitasi_delete_scope ON public.otda_fasilitasi;
CREATE POLICY fasilitasi_delete_scope ON public.otda_fasilitasi AS RESTRICTIVE FOR DELETE USING (auth.staff_for(NULL));
ALTER FUNCTION public.track_simkerda_proposal(text) SECURITY INVOKER;
DROP POLICY IF EXISTS simkerda_proposals_select_policy ON public.simkerda_proposals;
DROP POLICY IF EXISTS simkerda_proposals_insert_all ON public.simkerda_proposals;
DROP POLICY IF EXISTS simkerda_proposals_update_policy ON public.simkerda_proposals;
DROP POLICY IF EXISTS "Staff delete simkerda_proposals" ON public.simkerda_proposals;
CREATE POLICY simkerda_proposals_select_policy ON public.simkerda_proposals FOR SELECT TO authenticated
 USING (created_by=auth.uid() OR auth.staff_for(coalesce(opd_pengampu,opd),true));
CREATE POLICY simkerda_proposals_insert_all ON public.simkerda_proposals FOR INSERT TO authenticated
 WITH CHECK (auth.staff_for(coalesce(opd_pengampu,opd),true) OR
 (created_by=auth.uid() AND status IN ('SUBMITTED','Menunggu Verifikasi Administrasi (Admin)')
 AND NOT is_legacy_arsip AND final_signed_pdf_url IS NULL AND nomor_naskah IS NULL));
CREATE POLICY simkerda_proposals_update_policy ON public.simkerda_proposals FOR UPDATE TO authenticated
 USING (auth.staff_for(coalesce(opd_pengampu,opd),true) OR
 (created_by=auth.uid() AND status ILIKE '%revisi%'))
 WITH CHECK (auth.staff_for(coalesce(opd_pengampu,opd),true) OR
 (created_by=auth.uid() AND status='Menunggu Verifikasi Administrasi (Admin)'
 AND NOT is_legacy_arsip AND final_signed_pdf_url IS NULL AND nomor_naskah IS NULL));
CREATE POLICY "Staff delete simkerda_proposals" ON public.simkerda_proposals FOR DELETE TO authenticated
 USING (auth.staff_for(NULL));
DROP POLICY IF EXISTS lppd_scope ON public.otda_lppd_records;
CREATE POLICY lppd_scope ON public.otda_lppd_records AS RESTRICTIVE FOR ALL
 USING (auth.staff_for(opd_pengampu)) WITH CHECK (auth.staff_for(opd_pengampu));

-- Dokumen hanya untuk pemilik, pemeriksa, atau unit yang ditugaskan.
DROP POLICY IF EXISTS object_read_scope ON storage.objects;
CREATE POLICY object_read_scope ON storage.objects AS RESTRICTIVE FOR SELECT USING (
 bucket_id='avatars' OR owner=auth.uid() OR auth.staff_for(NULL,bucket_id='simkerda-documents')
 OR (bucket_id='simkerda-documents' AND EXISTS(
 SELECT FROM public.simkerda_proposals p
 WHERE (auth.staff_for(coalesce(p.opd_pengampu,p.opd),true) AND
 starts_with(storage.objects.name,'proposals/'||p.created_by::text||'/'||replace(p.id,'/','_')||'_') AND
 position('/'||storage.objects.name||'"' in p.file_urls::text)>0)
 OR (p.created_by=auth.uid() AND
 (starts_with(storage.objects.name,'tkksd_docs/'||p.id||'_') OR starts_with(storage.objects.name,'signed_naskah/'||p.id||'_'))
 AND position('/'||storage.objects.name||'"' in jsonb_build_array(p.partner_meeting,p.final_signed_pdf_url,p.tkksd_workflow)::text)>0
 AND p.status NOT ILIKE '%revisi%' AND p.status NOT IN ('SUBMITTED','Menunggu Verifikasi Administrasi (Admin)'))
 ))

);
DROP POLICY IF EXISTS object_insert_scope ON storage.objects;
CREATE POLICY object_insert_scope ON storage.objects AS RESTRICTIVE FOR INSERT WITH CHECK (owner=auth.uid());
DROP POLICY IF EXISTS object_update_scope ON storage.objects;
CREATE POLICY object_update_scope ON storage.objects AS RESTRICTIVE FOR UPDATE USING (owner=auth.uid()) WITH CHECK (owner=auth.uid());
DROP POLICY IF EXISTS object_delete_scope ON storage.objects;
CREATE POLICY object_delete_scope ON storage.objects AS RESTRICTIVE FOR DELETE USING (owner=auth.uid() OR auth.staff_for(NULL));
COMMIT;
