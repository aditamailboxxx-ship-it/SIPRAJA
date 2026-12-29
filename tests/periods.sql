-- Jalankan pada klaster uji setelah migrasi. Transaksi dibatalkan di akhir.
BEGIN;
INSERT INTO public.otda_lppd_records(nama,record_type,opd_pengampu,kode,details)
 VALUES ('Indikator','IKK','Unit A','K.1','{"tahun":2024,"triwulan":"Triwulan I","opdId":"a","param1Nama":"Siswa","param1Nilai":15,"param2Nilai":20,"capaianPercent":75,"dataDukungUrl":"private","permasalahan":"lama","statusApip":"DISETUJUI"}');
INSERT INTO public.otda_lppd_records(id,nama,record_type,details) VALUES
 ('otda_macro_summary','Makro','MACRO','{"macroData":{"ipm":{"data":[{"year":"2024","val":10}]}}}'),
 ('otda_performance_docs_2024','Dokumen','DOCUMENT','{"year":2024}');
INSERT INTO auth.lppd_locks(tahun,locked_by) VALUES(2024,gen_random_uuid());
DO $$
BEGIN
 IF auth.copy_ikk(2025)<>1 THEN RAISE EXCEPTION 'copy count'; END IF;
 IF NOT EXISTS (SELECT FROM public.otda_lppd_records WHERE tahun=2025 AND
  penyebut IS NULL AND capaian IS NULL AND pembilang IS NULL AND details->>'param1Nama'='Siswa'
  AND details->>'statusApip'='BELUM ISI DATA' AND NOT details ?| array['dataDukungUrl','permasalahan'])
 THEN RAISE EXCEPTION 'copy'; END IF;
 IF auth.copy_ikk(2025)<>0 THEN RAISE EXCEPTION 'duplicate'; END IF;
 BEGIN
  UPDATE public.otda_lppd_records SET nama='ganti' WHERE tahun=2024 AND record_type='IKK';
  RAISE EXCEPTION USING ERRCODE='XX000',MESSAGE='locked update';
 EXCEPTION WHEN raise_exception THEN NULL; END;
 BEGIN
  INSERT INTO storage.objects(bucket_id,name) VALUES ('otda_lppd_files','data-dukung/2024/test.pdf');
  RAISE EXCEPTION USING ERRCODE='XX000',MESSAGE='locked upload';
 EXCEPTION WHEN raise_exception THEN NULL; END;
 BEGIN
  DELETE FROM public.otda_lppd_records WHERE record_type='DOCUMENT';
  RAISE EXCEPTION USING ERRCODE='XX000',MESSAGE='locked document';
 EXCEPTION WHEN raise_exception THEN NULL; END;
 BEGIN
  UPDATE public.otda_lppd_records SET details='{}' WHERE record_type='MACRO';
  RAISE EXCEPTION USING ERRCODE='XX000',MESSAGE='locked macro';
 EXCEPTION WHEN raise_exception THEN NULL; END;
 UPDATE public.otda_lppd_records SET details='{"macroData":{"ipm":{"data":[{"year":"2024","val":10},{"year":"2025","val":20}]}}}' WHERE record_type='MACRO';
 INSERT INTO public.otda_lppd_records(nama,record_type,opd_pengampu,kode,details)
 VALUES ('Indikator','IKK','Unit A','k.1','{"tahun":2025,"triwulan":"Triwulan I","opdId":"a","capaianPercent":35}')
 ON CONFLICT(tahun,triwulan,kode_ikk,opd_id) DO UPDATE SET details=excluded.details;
 IF NOT EXISTS(SELECT FROM public.otda_lppd_records WHERE tahun=2025 AND capaian=35)
   OR NOT EXISTS(SELECT FROM public.otda_lppd_records WHERE tahun=2024 AND capaian=75)
 THEN RAISE EXCEPTION 'annual import'; END IF;
 DELETE FROM auth.lppd_locks WHERE tahun=2024;
 UPDATE public.otda_lppd_records SET nama='Dibuka' WHERE tahun=2024;
END $$;
ROLLBACK;
SELECT 'period checks passed';
