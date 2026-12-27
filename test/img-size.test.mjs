// Do co anh trong bai Admin (viec 62, 27/12/2026): anh may Admin va anh https://app.propertyplus.com.vn/back4resi/Photos/ duoc do nen,
// anh o cho khac khong bao gio bi goi. May chu anh gia (thay fetch), khong ra mang. Chay: node --test
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

process.env.PP_INDEX = '0';
delete process.env.PP_API; // ten may Admin that (chi de so ten may): moi lan goi deu di vao fetch gia o duoi
const real = fetch, asked = [];
let open = 0, most = 0, reply = () => png(800, 600);
const png = (w, h) => { const b = Buffer.alloc(64); b.writeUInt8(0x89, 0); b.write('PNG', 1, 'ascii'); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20); return b; };
globalThis.fetch = async (url, o = {}) => {
  asked.push({ url: String(url), range: o.headers?.Range, redirect: o.redirect });
  most = Math.max(most, ++open);
  await new Promise((r) => setTimeout(r, 15));
  open--;
  const x = reply(String(url));
  if (x instanceof Error) throw x;
  return new Response(x);
};
// Khong doc / ghi data/img-size.json that
const FILE = /img-size\.json$/, { readFileSync, writeFileSync } = fs;
fs.readFileSync = (f, ...a) => { if (FILE.test(String(f))) throw new Error('chua co'); return readFileSync(f, ...a); };
fs.writeFileSync = (f, ...a) => (FILE.test(String(f)) ? undefined : writeFileSync(f, ...a));
after(() => { globalThis.fetch = real; Object.assign(fs, { readFileSync, writeFileSync }); });

const { knownImgSize } = await import('../src/img-size.mjs');
const { cleanArticle } = await import('../src/html-clean.mjs');
const idle = async () => { do await new Promise((r) => setTimeout(r, 25)); while (open); };
const P = 'https://app.propertyplus.com.vn/back4resi/Photos/';

test('anh back4resi va anh Admin: lan dau chua co co, do xong thi bai co width / height', async () => {
  const src = [`${P}202612/a b.webp`, 'https://admin.propertyplus.com.vn/Files/New/c.jpg'];
  const html = `<p>${src.map((s) => `<img src="${s}" alt="x" width="1" height="1">`).join('</p><p>')}</p>`;
  assert.doesNotMatch(cleanArticle(html), /\s(width|height)=/); // co cu trong bai hay sai -> bo
  await idle();
  assert.deepEqual(asked.map((x) => x.url), [`${P}202612/a%20b.webp`, src[1]]);
  assert.ok(asked.every((x) => x.range === 'bytes=0-65535'));
  assert.deepEqual(asked.map((x) => x.redirect), ['error', 'follow']); // anh back4resi khong duoc dan sang may khac
  assert.equal((cleanArticle(html).match(/ width="800" height="600" loading="lazy"/g) || []).length, 2);
  assert.equal(asked.length, 2); // da biet thi khong hoi lai
});

test('noi khac: khong do, khong goi', async () => {
  asked.length = 0;
  for (const s of [
    'https://app.propertyplus.com.vn/back/Photos/a.jpg', 'https://app.propertyplus.com.vn/back4resi/a.jpg', 'https://app.propertyplus.com.vn/back4resi/PhotosX/a.jpg', 'https://app.propertyplus.com.vn/a.jpg',
    `${P}../../back/a.jpg`, `${P}%2e%2e/%2e%2e/back/a.jpg`, `${P}..\\..\\back\\a.jpg`, `${P}..%2f..%2fback/a.jpg`, `${P}..%5c..%5Cback/a.jpg`,
    P.replace('https', 'http') + 'a.jpg', P.replace('.vn/', '.vn:8443/') + 'a.jpg', P.replace('.vn/', '.vn.la.com/') + 'a.jpg', P.replace('app.', 'app.la@') + 'a.jpg', `https://la.com/back4resi/Photos/a.jpg?u=${P}`,
    'https://la.com/a.jpg', '//la.com/a.jpg', 'back4resi/Photos/a.jpg', '', null, undefined,
  ]) { assert.equal(knownImgSize(s), null, String(s)); }
  await idle();
  assert.deepEqual(asked, []);
});

test('anh loi, khong phai anh: khong gan co, trong ngay khong hoi lai; moi luc nhieu nhat 3 luot', async () => {
  asked.length = 0; most = 0;
  reply = (u) => (/loi/.test(u) ? new Error('mang') : /html/.test(u) ? '<!doctype html>' : png(640, 480));
  const all = [`${P}loi.jpg`, `${P}html.jpg`, ...Array.from({ length: 10 }, (_, i) => `${P}n${i}.jpg`)];
  for (const s of all) knownImgSize(s);
  for (let i = 0; i < 200 && asked.length < all.length; i++) await new Promise((r) => setTimeout(r, 10));
  await idle();
  assert.equal(most, 3);
  assert.deepEqual(all.map(knownImgSize), [null, null, ...Array(10).fill([640, 480])]);
  await idle();
  assert.equal(asked.length, all.length);
});

test('css: anh trong bai giu dung ti le o moi co man hinh', () => {
  const css = fs.readFileSync(new URL('../public/css/site.css', import.meta.url), 'utf8');
  assert.match(css, /\nimg, svg \{[^}]*max-width: 100%/); assert.match(css, /\nimg \{ height: auto; \}/);
  // khong quy tac nao o tep nao dat chieu cao cho anh cua khoi chu ".prose"
  for (const f of fs.readdirSync(new URL('../public/css/', import.meta.url)).filter((x) => x.endsWith('.css'))) {
    const s = fs.readFileSync(new URL(`../public/css/${f}`, import.meta.url), 'utf8');
    for (const m of s.matchAll(/([^{}]*\b(?:prose|art__body|el__desc)\b[^{}]*\bimg\b[^{}]*)\{([^{}]*)\}/g)) assert.doesNotMatch(m[2], /(^|[;\s])(min-|max-)?height:|aspect-ratio/, `${f}: ${m[1].trim()}`);
  }
});
