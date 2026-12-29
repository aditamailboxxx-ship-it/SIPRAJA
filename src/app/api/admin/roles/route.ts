import bcrypt from 'bcryptjs';
import { CompactEncrypt, compactDecrypt } from 'jose';
import { Secret, TOTP } from 'otpauth';
import QRCode from 'qrcode';
import { withOwnerContext } from '@/lib/localdb/pool';
import { isSameOrigin, sessionFromRequest } from '@/lib/localdb/request';
import { roles } from '@/lib/systemRoles';

function reply(data: object, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

function error(message: string, status = 400) {
  return reply({ error: message }, status);
}

async function handle(req: Request) {
  const session = await sessionFromRequest(req);
  if (!session) return error('Silakan masuk kembali.', 401);
  const write = req.method === 'POST';
  if (write && (!isSameOrigin(req) || req.headers.get('content-type') !== 'application/json')) {
    return error('Permintaan ditolak.', 403);
  }
  const body = write ? await req.json().catch(() => null) : {};
  if (!body || typeof body !== 'object') return error('Permintaan tidak valid.');

  return withOwnerContext(async db => {
    // Serialize changes, including simultaneous changes between two administrators.
    if (write) await db.query('SELECT pg_advisory_xact_lock(73920481)');
    const { rows: [admin] } = await db.query(`
      SELECT p.id, p.full_name, u.email, u.encrypted_password
      FROM public.user_profiles p JOIN auth.users u ON u.id=p.auth_user_id
      WHERE u.id=$1 AND p.role='SUPER_ADMIN' AND p.is_active IS TRUE AND p.status='active'
      ${write ? 'FOR UPDATE OF p,u' : ''}`, [session.sub]);
    if (!admin) return error('Akses khusus Super Admin aktif.', 403);
    const uid = session.sub;
    const factor = (await db.query('SELECT * FROM auth.admin_factors WHERE user_id=$1', [uid])).rows[0];
    if (!write) {
      const users = await db.query(`
        SELECT p.id, p.full_name AS name, u.email, p.role, p.id=$1 AS self,
               coalesce(nullif(p.instansi_opd,''),p.institution_name,'') AS institution
        FROM public.user_profiles p JOIN auth.users u ON u.id=p.auth_user_id
        ORDER BY p.full_name, p.id`, [admin.id]);
      return reply({ users: users.rows, active: !!factor?.activated_at });
    }

    if (factor?.blocked_until > new Date()) return error('Terlalu banyak percobaan. Tunggu 5 menit.', 429);
    async function failed(message: string) {
      const failures = (factor?.failures || 0) + 1;
      const locked = failures >= 5;
      await db.query(`INSERT INTO auth.admin_factors(user_id,failures,blocked_until)
        VALUES ($1,$2,$3) ON CONFLICT(user_id) DO UPDATE SET
        failures=excluded.failures, blocked_until=excluded.blocked_until`,
        [uid, locked ? 0 : failures, locked ? new Date(Date.now()+300000) : null]);
      return locked ? error('Lima percobaan gagal. Tunggu 5 menit.',429) : error(message);
    }

    const key = Buffer.from(process.env.ADMIN_TOTP_KEY || '', 'hex');
    if (key.length !== 32) return error('Kunci Authenticator belum siap. Hubungi pengelola server.', 503);
    if (body.action === 'enroll') {
      if (factor?.activated_at) return error('Authenticator sudah aktif.',409);
      if (typeof body.password !== 'string' || !body.password ||
          !(await bcrypt.compare(body.password, admin.encrypted_password))) {
        return failed('Password SIPRAJA salah.');
      }
      const secret = new Secret({ size: 20 });
      const totp = new TOTP({ issuer: 'SIPRAJA', label: admin.email, secret });
      const sealed = await new CompactEncrypt(secret.bytes)
        .setProtectedHeader({ alg:'dir', enc:'A256GCM', sub:uid }).encrypt(key);
      await db.query(`INSERT INTO auth.admin_factors(user_id,sealed_secret,pending_until)
        VALUES ($1,$2,now()+interval '10 minutes') ON CONFLICT(user_id) DO UPDATE SET
        sealed_secret=excluded.sealed_secret,pending_until=excluded.pending_until`, [uid,sealed]);
      return reply({ qr: await QRCode.toDataURL(totp.toString(), { width: 248 }), manual: secret.base32 });
    }

    const activating = body.action === 'activate';
    if (!activating && body.action !== 'change') return error('Aksi tidak dikenal.');
    if (activating && factor?.activated_at) return error('Authenticator sudah aktif.',409);
    if (!factor?.sealed_secret || (!factor.activated_at && (!activating || factor.pending_until <= new Date()))) {
      return error('Aktifkan Authenticator dengan QR baru.',409);
    }
    if (typeof body.code !== 'string' || !/^\d{6}$/.test(body.code)) return error('Masukkan enam angka.');
    const { plaintext, protectedHeader } = await compactDecrypt(factor.sealed_secret, key, {
      keyManagementAlgorithms: ['dir'], contentEncryptionAlgorithms: ['A256GCM'],
    });
    if (protectedHeader.sub !== uid) throw new Error('Factor mismatch');
    const totp = new TOTP({ secret: new Secret({ buffer: Uint8Array.from(plaintext).buffer }) });
    const timestamp = Date.now();
    const delta = totp.validate({ token: body.code, timestamp, window: 1 });
    if (delta === null) return failed('Kode salah atau kedaluwarsa. Periksa jam HP dan coba lagi.');
    const step = Math.floor(timestamp/30000) + delta;
    if (step <= Number(factor.last_step)) return error('Kode sudah digunakan. Tunggu kode berikutnya.',409);

    let target = admin.id;
    let details = {};
    if (!activating) {
      if (typeof body.role !== 'string' || !Object.hasOwn(roles,body.role) ||
          typeof body.id !== 'string' || !/^[a-f0-9-]{36}$/.test(body.id) || body.id === admin.id) {
        return error('Pilih pengguna lain dan role yang valid.');
      }
      const user = (await db.query(`SELECT id,auth_user_id,role FROM public.user_profiles
        WHERE id::text=$1 AND auth_user_id IS NOT NULL FOR UPDATE`, [body.id])).rows[0];
      if (!user || user.role !== body.previous || user.role === body.role) {
        return error('Data pengguna berubah. Muat ulang daftar.',409);
      }
      target = user.id;
      details = { previous: user.role, role: body.role };
      await db.query("SELECT set_config('app.allow_role_change','on',true)");
      await db.query('UPDATE public.user_profiles SET role=$1,updated_at=now() WHERE id=$2',[body.role,target]);
      if (user.role === 'SUPER_ADMIN') {
        await db.query('DELETE FROM auth.admin_factors WHERE user_id=$1',[user.auth_user_id]);
      }
    }
    await db.query(`UPDATE auth.admin_factors SET activated_at=coalesce(activated_at,now()),
      pending_until=NULL,last_step=$2,failures=0,blocked_until=NULL WHERE user_id=$1`,[uid,step]);
    await db.query(`INSERT INTO public.audit_logs(user_id,nama_pengguna,user_name,role,user_role,
      modul,module,aksi,action,id_rekord,record_id,details,detail_metadata)
      VALUES ($1,$2,$2,'SUPER_ADMIN','SUPER_ADMIN','ADMIN','ADMIN',$3,$3,$4,$4,$5,$5)`,
      [uid,admin.full_name,activating ? 'AUTHENTICATOR_ACTIVE' : 'ROLE_CHANGE',target,details]);
    return reply({ success:true });
  });
}

async function endpoint(req: Request) {
  try { return await handle(req); }
  catch { return error('Operasi gagal. Periksa konfigurasi server dan database.',500); }
}

export { endpoint as GET, endpoint as POST };
