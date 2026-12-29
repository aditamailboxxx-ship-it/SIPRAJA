// Util kecil untuk script: baca .env.local / .env tanpa dependensi tambahan.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function parseEnv(text) {
  const out = {};
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    let v = m[2];
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    out[m[1]] = v;
  }
  return out;
}

export function loadEnv() {
  for (const f of ['.env.local', '.env']) {
    const p = path.join(ROOT, f);
    if (fs.existsSync(p)) {
      const parsed = parseEnv(fs.readFileSync(p, 'utf8'));
      for (const [k, v] of Object.entries(parsed)) if (process.env[k] === undefined) process.env[k] = v;
    }
  }
}

export function fail(msg) {
  console.error('\n✖ ' + msg + '\n');
  process.exit(1);
}
