import { withOwnerContext } from '@/lib/localdb/pool';
import { sessionFromRequest, isSameOrigin } from '@/lib/localdb/request';
import { reportingYear } from '@/lib/dateUtils';

const reply = (data: object, status=200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

async function periods(req: Request) {
  const session = await sessionFromRequest(req);
  if (!session) return reply({error:'Silakan masuk kembali.'},401);
  const write = req.method === 'POST';
  if (write && (!isSameOrigin(req) || !req.headers.get('content-type')?.startsWith('application/json'))) {
    return reply({error:'Permintaan ditolak.'},403);
  }
  const {year, action} = write ? (await req.json().catch(()=>null) ?? {}) : {};
  if (write && (!Number.isInteger(year) || year < 2020 || year > reportingYear() ||
    !['lock','unlock','copy'].includes(action) || (year===2020 && action==='copy'))) {
    return reply({error:'Periode atau tindakan tidak valid.'},400);
  }
  try {
    return await withOwnerContext(async db => {
      if (write) await db.query('SELECT pg_advisory_xact_lock(72641032)');
      const {rows:[profile]} = await db.query(`
        SELECT p.role,p.full_name FROM public.user_profiles p JOIN auth.users u ON p.auth_user_id=u.id
        WHERE u.id=$1 AND p.is_active AND p.status='active' AND (u.banned_until IS NULL OR u.banned_until<=now())
        ${write?'FOR UPDATE OF p,u':''}`,[session.sub]);
      if (!profile || (write && profile.role!=='SUPER_ADMIN')) return reply({error:'Akses ditolak.'},403);
      let copied=0;
      if (write) {
        if (action==='lock') {
          await db.query('INSERT INTO auth.lppd_locks(tahun,locked_by) VALUES($1,$2) ON CONFLICT DO NOTHING',[year,session.sub]);
        } else if (action==='unlock') {
          await db.query('DELETE FROM auth.lppd_locks WHERE tahun=$1',[year]);
        } else {
          if ((await db.query('SELECT FROM auth.lppd_locks WHERE tahun=$1',[year])).rowCount)
            return reply({error:'Buka kunci tahun tujuan terlebih dahulu.'},409);
          copied=(await db.query('SELECT auth.copy_ikk($1) AS n',[year])).rows[0].n;
        }
        await db.query(`INSERT INTO public.audit_logs(user_id,nama_pengguna,role,modul,aksi,details)
          VALUES($1,$2,'SUPER_ADMIN','LPPD',$3,$4)`,
          [session.sub,profile.full_name,'LPPD_'+action.toUpperCase(),{year,copied}]);
      }
      const locks = await db.query('SELECT tahun FROM auth.lppd_locks ORDER BY tahun');
      return reply({locked:locks.rows.map(r=>r.tahun),copied});
    });
  } catch {
    return reply({error:'Gagal memproses periode LPPD. Periksa koneksi dan migrasi database.'},500);
  }
}
export { periods as GET, periods as POST };
