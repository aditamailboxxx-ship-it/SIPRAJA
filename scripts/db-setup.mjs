#!/usr/bin/env node
// Menyiapkan database PostgreSQL lokal untuk SIPRAJA.
//   npm run db:setup              -> buat database (jika belum ada) + pasang skema (aman dijalankan ulang)
// Rilis server tidak menyediakan reset data.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import pg from 'pg';
import { ROOT, loadEnv, fail } from './_env.mjs';

const args = new Set(process.argv.slice(2));
if (args.has('--reset')) fail('Reset tidak tersedia pada rilis server.');

// --- siapkan .env.local bila belum ada -------------------------------------------
const envPath = path.join(ROOT, '.env.local');
if (!fs.existsSync(envPath)) {
  const example = fs.readFileSync(path.join(ROOT, '.env.example'), 'utf8');
  const secret = crypto.randomBytes(48).toString('base64url');
  fs.writeFileSync(envPath, example.replace(/^AUTH_JWT_SECRET=.*$/m, `AUTH_JWT_SECRET=${secret}`));
  console.log('✔ File .env.local dibuat dari .env.example (AUTH_JWT_SECRET sudah diisi otomatis).');
  console.log('  Buka .env.local, sesuaikan DATABASE_URL (user & password PostgreSQL Anda), lalu jalankan lagi:');
  console.log('    npm run db:setup\n');
  process.exit(0);
}
loadEnv();

// pastikan AUTH_JWT_SECRET terisi
if (!process.env.AUTH_JWT_SECRET || process.env.AUTH_JWT_SECRET.length < 32 || /GANTI/i.test(process.env.AUTH_JWT_SECRET)) {
  const secret = crypto.randomBytes(48).toString('base64url');
  let txt = fs.readFileSync(envPath, 'utf8');
  txt = /^AUTH_JWT_SECRET=.*$/m.test(txt)
    ? txt.replace(/^AUTH_JWT_SECRET=.*$/m, `AUTH_JWT_SECRET=${secret}`)
    : txt + `\nAUTH_JWT_SECRET=${secret}\n`;
  fs.writeFileSync(envPath, txt);
  process.env.AUTH_JWT_SECRET = secret;
  console.log('✔ AUTH_JWT_SECRET baru dibuat otomatis di .env.local');
}

if (!process.env.ADMIN_TOTP_KEY) {
  const key = crypto.randomBytes(32).toString('hex');
  const env = fs.readFileSync(envPath, 'utf8');
  const entry = 'ADMIN_TOTP_KEY=' + key;
  fs.writeFileSync(envPath, /^ADMIN_TOTP_KEY=.*$/m.test(env)
    ? env.replace(/^ADMIN_TOTP_KEY=.*$/m, entry) : env + '\n' + entry + '\n');
}
const url = process.env.DATABASE_URL;
if (!url || /USER:PASSWORD/.test(url)) fail('DATABASE_URL belum diisi di .env.local (ganti USER dan PASSWORD dengan akun PostgreSQL Anda).');

const dbName = decodeURIComponent(new URL(url).pathname.replace(/^\//, '')) || 'postgres';

async function connect() {
  const client = new pg.Client({ connectionString: url });
  try {
    await client.connect();
    return client;
  } catch (e) {
    if (e.code === '3D000') {
      // database belum ada -> buat lewat database "postgres"
      const adminUrl = new URL(url);
      adminUrl.pathname = '/postgres';
      const admin = new pg.Client({ connectionString: adminUrl.toString() });
      await admin.connect();
      await admin.query(`CREATE DATABASE "${dbName.replace(/"/g, '""')}" ENCODING 'UTF8'`);
      await admin.end();
      console.log(`✔ Database "${dbName}" dibuat.`);
      const c2 = new pg.Client({ connectionString: url });
      await c2.connect();
      return c2;
    }
    throw e;
  }
}

const sql = (f) => fs.readFileSync(path.join(ROOT, 'db', f), 'utf8');

let client;
try {
  client = await connect();
} catch (e) {
  fail(
    `Tidak bisa terhubung ke PostgreSQL: ${e.message}\n` +
      '  - Pastikan layanan PostgreSQL berjalan.\n' +
      '  - Periksa host, port, user, dan password pada DATABASE_URL di .env.local.'
  );
}

try {
  console.log('… Menjalankan 00_compat.sql (role, auth, storage)');
  await client.query(sql('00_compat.sql'));

  const has = (await client.query("SELECT to_regclass('public.user_profiles') AS t")).rows[0].t;
  if (!has) {
    console.log('… Menjalankan 01_schema.sql (tabel, RLS, fungsi, bucket)');
    await client.query(sql('01_schema.sql'));
  } else {
    console.log('… 01_schema.sql dilewati (tabel sudah ada, data aman)');
  }

  console.log('… Menjalankan 02_extras.sql (kolom tambahan & perbaikan)');
  await client.query(sql('02_extras.sql'));
  await client.query(sql('03_admin_roles.sql'));
  await client.query(sql('04_google.sql'));
  await client.query(sql('05_security.sql'));
  await client.query(sql('06_periods.sql'));

  const storageDir = path.resolve(ROOT, process.env.STORAGE_DIR || './storage-data');
  fs.mkdirSync(storageDir, { recursive: true });

  const t = (await client.query("SELECT count(*)::int AS n FROM information_schema.tables WHERE table_schema = 'public'")).rows[0].n;
  const u = (await client.query('SELECT count(*)::int AS n FROM auth.users')).rows[0].n;
  console.log(`\n✔ Selesai. ${t} tabel di schema public, ${u} akun pengguna.`);
  console.log(`  Folder file upload: ${storageDir}`);
  if (u === 0) {
    console.log('\nLangkah berikut — buat akun Super Admin pertama:');
    console.log('    npm run db:create-admin\n');
  }
} catch (e) {
  fail(`Setup database gagal: ${e.message}${e.position ? ` (posisi ${e.position})` : ''}`);
} finally {
  await client.end();
}
