// Hanya untuk klaster PostgreSQL sementara. Tidak memuat .env atau membuka koneksi HTTP.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import ts from 'typescript';

const port = Number(process.env.SIPRAJA_TEST_PORT);
assert.ok(Number.isInteger(port) && port >= 49152 && port <= 65535);
const pool = new pg.Pool({ host: '127.0.0.1', port, user: 'postgres', database: 'sipraja_limits_test' });
const require = createRequire(import.meta.url);
const env = {};
function load(name, imports) {
  const api = {};
  const tsCode = readFileSync(new URL('../src/' + name + '.ts', import.meta.url), 'utf8');
  const {outputText} = ts.transpileModule(tsCode, {
    compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true}
  });
  runInNewContext(outputText, {
    exports: api, process: {env}, URL, Buffer, console,
    require: key => {
      if (key.startsWith('node:') || key === 'next/server') return require(key);
      assert.ok(Object.hasOwn(imports,key), key);
      return imports[key];
    }
  });
  return api;
}
const session = { signSessionToken: async () => ({token: 'unit-test', expiresAt: 123}) };
const config = { getSessionTtlSeconds: () => 60, isCookieSecure: () => true, SESSION_COOKIE: 'test' };
const request = load('lib/localdb/request', {'./session': session, './config':config});
let valid = false;
const auth = load('lib/localdb/auth', {
  './session':session, './config':config,
  bcryptjs: {compare: async () => valid, hashSync: () => 'mock'},
  './pool': {withOwnerContext: async fn => {
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      const result = await fn(c);
      await c.query('COMMIT');
      return result;
    } catch (e) {
      await c.query('ROLLBACK');
      throw e;
    } finally { c.release(); }
  }}
});
const {POST} = load('app/api/auth/[action]/route', {
  '@/lib/localdb/auth':auth, '@/lib/localdb/config':config, '@/lib/localdb/session':session,
  '@/lib/localdb/request':request, '@/lib/localdb/captcha':{verifyCaptcha:async () => {}}
});
const ip = '192.0.2.1';
function input(addr, email) {
  return new Request('https://example.invalid/', {method:'POST',
    headers:{'content-type':'application/json','x-forwarded-for':addr},
    body:JSON.stringify({email,password:'mock'})});
}
try {
  assert.equal(request.clientKey(input(ip)), 'local');
  env.TRUST_PROXY_IP = 'true';
  assert.equal(request.clientKey(input(ip)), ip);
  assert.equal(request.clientKey(input('2001:0db8::1')), '2001:db8::1');
  assert.equal(request.clientKey(input(ip + ', 192.0.2.2')), 'invalid');
  const email = randomUUID() + '@example.invalid';
  const username = randomUUID();
  const nip = '000000000000000000';
  // Hanya klaster uji kosong yang sudah dipasangi skema.
  assert.equal((await pool.query('SELECT count(*)::int n FROM auth.users')).rows[0].n, 0);
  const {rows:[{id}]} = await pool.query(
    "INSERT INTO auth.users(email,encrypted_password) VALUES ($1,'mock') RETURNING id",[email]);
  await pool.query(`INSERT INTO public.user_profiles(id,auth_user_id,email,full_name,nip,username)
    VALUES ($1,$1,$2,'Unit test',$3,$4)`,[id,email,nip,username]);
  const signin = (identity, addr) => POST(input(addr,identity),{params:Promise.resolve({action:'signin'})});
  const aliases = [email.toUpperCase(),username,nip];
  const results = await Promise.all(Array.from({length:10},(_,i)=>signin(aliases[i%3],'192.0.2.'+(i+1))));
  assert.equal(results.filter(r=>r.status===401).length,8);
  assert.equal(results.filter(r=>r.status===429).length,2);
  const limited = results.find(r=>r.status===429);
  const seconds = Number(limited.headers.get('retry-after'));
  assert.ok(seconds > 0 && seconds <= 600);
  assert.equal((await limited.json()).error.retryAfter,seconds);
  await pool.query("UPDATE auth.login_limits SET until_at=now()-interval '1 second' WHERE tries>8");
  assert.equal((await signin(nip,ip)).status,401);
  valid = true;
  assert.equal((await signin(email,ip)).status,200);
  assert.equal((await pool.query('SELECT count(*)::int n FROM auth.login_limits')).rows[0].n,10);
  const requests = await Promise.allSettled(Array.from({length:31},()=>auth.limitAuthRequests('192.0.2.50','signin')));
  assert.equal(requests.filter(r=>r.status==='fulfilled').length,30);
  assert.equal(requests.find(r=>r.status==='rejected').reason.status,429);
  await auth.limitAuthRequests('192.0.2.50','signup');
  console.log('PASS proxy, concurrent account and IP limits, aliases, HTTP 429, expiry and reset');
} finally {
  await pool.end();
}
