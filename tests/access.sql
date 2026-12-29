-- Hanya untuk database uji kosong. Semua perubahan dibatalkan.
BEGIN;
INSERT INTO auth.users(id,email) SELECT gen_random_uuid(),'test'||i||'@example.invalid' FROM generate_series(1,3) i;
INSERT INTO public.user_profiles(id,auth_user_id,email,full_name,instansi_opd)
 SELECT id,id,email,'Uji','Unit A' FROM auth.users;
SET LOCAL app.allow_role_change='on';
UPDATE public.user_profiles SET role='ADMIN_OPD' WHERE email='test3@example.invalid';
SET LOCAL app.allow_role_change='off';
INSERT INTO public.otda_lppd_records(id,nama,record_type,opd_pengampu)
 VALUES ('a','A','IKK','Unit A'),('b','B','IKK','Unit B');
SELECT set_config('request.jwt.claims',json_build_object('sub',id)::text,true) FROM auth.users WHERE email='test1@example.invalid';
SET LOCAL ROLE authenticated;
INSERT INTO public.simkerda_proposals(id,created_by,applicant_institution,contact_person,phone,email,category,doc_type,submitted_date,status,opd_pengampu)
 VALUES ('uji',auth.uid(),'A','X','0','test1@example.invalid','KSDPK','KSB','2026','Menunggu Verifikasi Administrasi (Admin)','Unit A');
INSERT INTO storage.objects(bucket_id,name,owner) VALUES ('simkerda-documents','uji.pdf',auth.uid());
DO $$ BEGIN
 IF (SELECT count(*) FROM public.simkerda_proposals)<>1 OR (SELECT count(*) FROM storage.objects)<>1 OR EXISTS(TABLE public.otda_lppd_records) THEN RAISE EXCEPTION 'owner'; END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims',json_build_object('sub',id)::text,true) FROM auth.users WHERE email='test2@example.invalid';
SET LOCAL ROLE authenticated;
DO $$ BEGIN
 IF EXISTS(TABLE public.simkerda_proposals) OR EXISTS(TABLE storage.objects) OR public.track_simkerda_proposal('uji') IS NOT NULL THEN RAISE EXCEPTION 'unrelated'; END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims',json_build_object('sub',id)::text,true) FROM auth.users WHERE email='test3@example.invalid';
SET LOCAL ROLE authenticated;
DO $$ BEGIN
 IF (SELECT count(*) FROM public.otda_lppd_records)<>1 OR (SELECT count(*) FROM public.simkerda_proposals)<>1 THEN RAISE EXCEPTION 'unit'; END IF;
END $$;
RESET ROLE;
UPDATE public.simkerda_proposals SET status='Perlu Revisi Administrasi';
SELECT set_config('request.jwt.claims',json_build_object('sub',id)::text,true) FROM auth.users WHERE email='test1@example.invalid';
SET LOCAL ROLE authenticated;
DO $$ BEGIN
 UPDATE public.simkerda_proposals SET status='Menunggu Verifikasi Administrasi (Admin)' WHERE id='uji';
 IF NOT FOUND THEN RAISE EXCEPTION 'revision'; END IF;
END $$;
RESET ROLE;
SET LOCAL request.jwt.claims='{}';
SET LOCAL ROLE anon;
DO $$ BEGIN
 IF EXISTS(TABLE public.simkerda_proposals) OR EXISTS(TABLE storage.objects) OR (public.get_public_simkerda_stats()->>'total')::int<>1 THEN RAISE EXCEPTION 'public'; END IF;
END $$;
ROLLBACK;
SELECT 'access checks passed';

