import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

// Isolasi pengujian dari database, jaringan, dan rahasia mesin.
const source = readFileSync(new URL('../src/lib/localdb/captcha.ts', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }
});
const api = {};
const env = { NODE_ENV: 'development', NEXT_PUBLIC_DISABLE_CAPTCHA: 'false' };
let success = false;
let hostname;
let calls = 0;
runInNewContext(outputText, {
  exports: api, process: { env }, URL, URLSearchParams, AbortSignal,
  require: () => ({ AuthFault: Error }),
  fetch: async () => { calls++; return { ok: true, json: async () => ({ success, hostname }) }; }
});
const verify = (token = 'XXXX.DUMMY.TOKEN.XXXX') => api.verifyCaptcha(token, 'local');
await assert.rejects(verify(), /Konfigurasi/);
const example = readFileSync(new URL('../.env.development.example', import.meta.url), 'utf8');
for (const line of example.split(/\r?\n/)) {
  if (line.startsWith('NEXT_PUBLIC_') || line.startsWith('TURNSTILE_')) {
    const [key, value] = line.split('=');
    env[key] = value;
  }
}
await assert.rejects(verify(''), /diperlukan/);
await assert.rejects(verify(), /gagal/);
success = true;
await verify();
env.NODE_ENV = 'production';
await assert.rejects(verify(), /Konfigurasi/);
env.TURNSTILE_SECRET_KEY = 'placeholder-secret';
await assert.rejects(verify(), /Konfigurasi/);
env.NEXT_PUBLIC_CLOUDFLARE_TURNSTILE_SITE_KEY = 'placeholder-site';
await assert.rejects(verify(), /APP_URL/);
env.APP_URL = 'http://dev.example.invalid';
await assert.rejects(verify(), /APP_URL/);
env.APP_URL = 'https://dev.example.invalid';
await assert.rejects(verify(), /gagal/);
hostname = 'dev.example.invalid.other.invalid';
await assert.rejects(verify(), /gagal/);
hostname = 'DEV.EXAMPLE.INVALID';
await verify();
env.NEXT_PUBLIC_DISABLE_CAPTCHA = 'true';
await assert.rejects(verify(), /Konfigurasi/);
assert.equal(calls, 5);
console.log('Turnstile checks passed');
