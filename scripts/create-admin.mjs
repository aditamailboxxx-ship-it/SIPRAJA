#!/usr/bin/env node
// Membuat / memperbarui akun SUPER_ADMIN.
//   npm run db:create-admin -- --email admin@bontangkota.go.id --password "RahasiaKuat123" --name "Administrator"
// Tanpa argumen, script akan menanyakan satu per satu.
import readline from 'node:readline/promises';
import pg from 'pg';
import bcrypt from 'bcryptjs';
import { loadEnv, fail } from './_env.mjs';

loadEnv();
if (!process.env.DATABASE_URL) fail('DATABASE_URL belum diatur di .env.local');

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}

let email = arg('email');
let password = arg('password');
let name = arg('name');
const nip = arg('nip') || null;

if (!email || !password || !name) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  email ||= (await rl.question('Email admin      : ')).trim();
  name ||= (await rl.question('Nama lengkap     : ')).trim();
  password ||= (await rl.question('Kata sandi (min 8): ')).trim();
  rl.close();
}
email = (email || '').trim().toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('Email tidak valid.');
if (!password || password.length < 8) fail('Kata sandi minimal 8 karakter.');
if (Buffer.byteLength(password) > 72) fail('Kata sandi maksimal 72 byte.');
if (!name) fail('Nama wajib diisi.');

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
try {
  await client.connect();
  const hash = await bcrypt.hash(password, 10);
  await client.query('BEGIN');

  const ex = await client.query('SELECT id FROM auth.users WHERE lower(email) = $1', [email]);
  let id;
  if (ex.rowCount) {
    id = ex.rows[0].id;
    await client.query('UPDATE auth.users SET encrypted_password = $2, updated_at = NOW() WHERE id = $1', [id, hash]);
  } else {
    const r = await client.query(
      `INSERT INTO auth.users (email, encrypted_password, raw_user_meta_data)
       VALUES ($1, $2, $3::jsonb) RETURNING id`,
      [email, hash, JSON.stringify({ full_name: name, role: 'MITRA' })]
    );
    id = r.rows[0].id;
  }

  // Trigger proteksi role mengizinkan perubahan hanya bila flag ini aktif (satu transaksi).
  await client.query("SELECT set_config('app.allow_role_change', 'on', true)");
  const prof = await client.query('SELECT id FROM public.user_profiles WHERE auth_user_id = $1 OR email = $2', [id, email]);
  if (prof.rowCount) {
    await client.query(
      `UPDATE public.user_profiles
          SET auth_user_id = $1, role = 'SUPER_ADMIN', full_name = $3, status = 'active', is_active = true, updated_at = NOW()
        WHERE id = $2`,
      [id, prof.rows[0].id, name]
    );
  } else {
    await client.query(
      `INSERT INTO public.user_profiles (id, auth_user_id, full_name, nama, email, nip, role, instansi_opd, institution_name, status, email_verified, is_active)
       VALUES ($1, $1, $2, $2, $3, $4, 'MITRA', 'Bagian Pemerintahan SETDA Kota Bontang', 'Bagian Pemerintahan SETDA Kota Bontang', 'active', true, true)`,
      [id, name, email, nip]
    );
    await client.query("UPDATE public.user_profiles SET role = 'SUPER_ADMIN' WHERE id = $1", [id]);
  }
  await client.query('COMMIT');
  console.log(`\n✔ Akun SUPER_ADMIN siap: ${email}\n  Silakan login di http://localhost:3000/login\n`);
} catch (e) {
  await client.query('ROLLBACK').catch(() => {});
  fail(`Gagal membuat admin: ${e.message}`);
} finally {
  await client.end();
}
