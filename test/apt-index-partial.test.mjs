// Admin loi giua luc dung chi muc can ho (src/apt-index.mjs, 23/12/2026) -> giu chi muc cu, khong luu chi muc thieu can.
// Chay: node --test   (khong goi mang; ban chep src o thu muc tam nen khong dung vao data/apt-index.json that)
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'resi-index-'));
fs.mkdirSync(path.join(TMP, 'src')); fs.mkdirSync(path.join(TMP, 'data'));
fs.writeFileSync(path.join(TMP, 'package.json'), '{"type":"module"}');
for (const f of fs.readdirSync(path.join(ROOT, 'src'))) if (f.endsWith('.mjs')) fs.writeFileSync(path.join(TMP, 'src', f), fs.readFileSync(path.join(ROOT, 'src', f)));
fs.writeFileSync(path.join(TMP, 'data', 'building-directory.json'), '{}');
after(() => fs.rmSync(TMP, { recursive: true, force: true }));

const HOUR = 3600_000, FILE = path.join(TMP, 'data', 'apt-index.json');
const TOTAL = 60; // 5 trang x 12 can
const row = (i) => ({ apartmentId: i, projectId: 1, apartmentType: 1, urlHerf: `rental-apartment/ha-noi/ba-dinh-district/toa/${i}`, price: 1000, projectName: 'Toa' });
let broken = new Set(), calls = 0;
globalThis.fetch = async (url, init) => {
  if (String(url).includes('sitemap')) return new Response('', { status: 503 });
  calls++;
  const { skip } = JSON.parse(init.body);
  if (broken.has(skip)) return new Response('x', { status: 504 });
  return Response.json({ result: { total_count: TOTAL, listApartments: Array.from({ length: 12 }, (_, k) => row(skip + k + 1)) } });
};
const st = globalThis.setTimeout; globalThis.setTimeout = (f, ms, ...a) => st(f, ms === 800 ? 1 : ms, ...a); // khong cho 0,8 giay giua cac lan thu lai
console.log = () => {}; console.warn = () => {};

/** Nap module moi voi chi muc cu `age` gio tuoi (null = chua co), dung lai 1 lan, tra so can sau do. */
let v = 0;
async function rebuild(age, bad) {
  broken = new Set(bad);
  if (age === null) fs.rmSync(FILE, { force: true });
  else fs.writeFileSync(FILE, JSON.stringify({ built: Date.now() - age * HOUR, total: 99, items: Array.from({ length: 99 }, (_, i) => ({ id: i + 1, pid: 1, dslug: 'x' })), jaPath: {}, smPath: {} }));
  const m = await import(pathToFileURL(path.join(TMP, 'src', 'apt-index.mjs')).href + '?v=' + ++v);
  m.index(); calls = 0;
  for (let i = 0; i < 40; i++) await new Promise((r) => st(r, 5));
  return { m, n: m.index()?.items.length ?? null, saved: fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')).items.length : null };
}

test('Admin khoe -> chi muc moi', async () => {
  const r = await rebuild(2, []);
  assert.equal(r.n, 60); assert.equal(r.saved, 60);
});
test('mot trang loi, chi muc cu con moi -> giu nguyen chi muc cu, khong luu ban thieu, khong quet lai ngay', async () => {
  const r = await rebuild(2, [24]);
  assert.equal(r.n, 99); assert.equal(r.saved, 99);
  calls = 0; r.m.index(); r.m.index(); await new Promise((x) => st(x, 20));
  assert.equal(calls, 0);
});
test('chi muc cu qua 1 ngay: chap nhan thieu toi da 2 trang; loi nhieu hon van giu ban cu', async () => {
  assert.equal((await rebuild(30, [24])).n, 48);
  assert.equal((await rebuild(30, [12, 24, 36])).n, 99);
});
test('chua co chi muc, Admin loi nhieu -> van la chua co (trang tim can hoi API), khong tao chi muc thieu', async () => {
  const r = await rebuild(null, [12, 24, 36]);
  assert.equal(r.n, null); assert.equal(r.saved, null);
});
