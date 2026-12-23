// The fonts come from our own address: a Google Fonts link sends every visitor's IP address to Google (German courts have ruled against it).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });

test('no source file loads fonts from Google', () => {
  const hits = [...walk(join(root, 'src')), ...walk(join(root, 'public'))].filter((p) => /\.(astro|css|html|mjs|js|ts)$/.test(p) && /fonts\.(googleapis|gstatic)\.com/.test(readFileSync(p, 'utf8')));
  assert.deepEqual(hits, []);
});

test('every font file named in fonts.css exists and is a woff2 file', () => {
  const urls = [...readFileSync(join(root, 'public/fonts/fonts.css'), 'utf8').matchAll(/url\((\/fonts\/[^)]+)\)/g)].map((m) => m[1]);
  assert.ok(urls.length >= 6);
  for (const u of urls) { assert.ok(existsSync(join(root, 'public', u)), u); assert.equal(readFileSync(join(root, 'public', u)).subarray(0, 4).toString(), 'wOF2'); }
});
