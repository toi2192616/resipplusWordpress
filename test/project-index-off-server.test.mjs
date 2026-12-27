// Viec 60 (27/12/2026): o "Index" cua bai toa nha trong Admin (dataSelected.isIndex) -> trang noindex va roi sitemap_products.
// Chay web that ben canh Admin gia. Chay: node --test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';

const H = 'https://propertyplus.com.vn', LANGS = ['vi', 'en', 'ja'];
const base = (l) => (l === 'vi' ? 'cho-thue-can-ho/ha-noi/quan-long-bien' : 'rental-apartment/ha-noi/long-bien-district');
const toa = (l, pid) => `/${l}/${base(l)}/toa-${pid}`;
// ma toa -> [o Index trong Admin, so can, so ky tu bai]. 'bo' = API khong tra truong; 'khong' = khong co ban ghi bai viet
const TOA = {
  77: [false, 0, 400], 78: [false, 2, 400],                                                    // tat: chua co can, dang co can
  81: [true, 0, 400], 82: [null, 0, 400], 83: ['bo', 0, 400], 84: [0, 0, 400], 85: ['', 0, 400], // khong phai false
  91: [true, 1, 0], 92: [null, 1, 0], 93: ['bo', 1, 0], 94: ['khong', 1, 0],                    // dang co can, bai trong
  95: [null, 0, 0],                                                                             // vo: chua co can, chua co bai
};
const OFF = [77, 78], SHELL = [95], ON = Object.keys(TOA).map(Number).filter((p) => !OFF.includes(p) && !SHELL.includes(p));
const flag = Object.fromEntries(Object.entries(TOA).map(([p, [v]]) => [p, v]));
let asked = [], site;
const items = Object.entries(TOA).flatMap(([pid, [, n]]) => [...Array(n).keys()].map((i) => ({ id: pid * 10 + i, pid: Number(pid), order: 1, project: `Toa ${pid}`, building: `Toa ${pid}`, floor: `${i + 2}`, dslug: 'long-bien-district',
  dname: 'Long Bien District', price: 1000, priceTo: 0, area: 60, beds: 1, baths: 1, type: 1, lat: 21.03, lng: 105.9, photo: `${H}/a.jpg`, photoSmall: '', addr: 'So 1', href: `${base('en')}/toa-${pid}/${pid * 10 + i}` })));
const admin = (q, s) => {
  const u = new URL(q.url, 'http://x'), id = Number(u.searchParams.get('id')), l = (/^\/(vi|en|ja)\//.exec(u.pathname) || [])[1];
  const J = (o) => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
  const sm = /sitemap_(\w+)\.xml/.exec(u.pathname);
  if (sm) {
    s.writeHead(200, { 'Content-Type': 'text/xml' });
    return s.end(`<?xml version="1.0" encoding="utf-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${LANGS.flatMap((x) => Object.keys(TOA).map((p) => `<url><loc>${H}${toa(x, p)}-${p}</loc></url>`)).join('')}</urlset>`);
  }
  if (/Project\/Detail/.test(u.pathname)) {
    asked.push(`${l}:${id}`);
    const v = flag[id], ds = { id: 1, loai: '4', title: `Toa ${id}`, content: `<p>${'x'.repeat(TOA[id]?.[2] || 0)}</p>`, ...(v === 'bo' ? {} : { isIndex: v }) };
    return J({ result: { projectDetail: { projectId: id, projectName: `Toa ${id}`, lat: 21, lng: 105 }, ...(v === 'khong' ? {} : { dataSelected: ds }) } });
  }
  return J({ result: /GetLogUrlSite/.test(u.pathname) ? [] : {} });
};
const NOTES = 'project-robots.json';
const seed = (notes = {}) => {
  const sm = Object.fromEntries(LANGS.map((l) => [l, Object.fromEntries(Object.keys(TOA).map((p) => [p, `${toa(l, p).slice(4)}-${p}`]))]));
  fs.writeFileSync(path.join(site.data, 'building-directory.json'), JSON.stringify({ vi: [], en: [], ja: [] }));
  fs.writeFileSync(path.join(site.data, NOTES), JSON.stringify(notes));
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: items.length, items, jaPath: {}, smPath: sm,
    viFallback: Object.fromEntries(Object.keys(TOA).map((p) => [p, `${toa('vi', p).slice(4)}/1`])) }));
  asked = [];
};
const inMap = async () => { const r = await site.get('/sitemaps/sitemap_products.xml'); assert.equal(r.status, 200); return [...r.body.matchAll(/<loc>[^<]*\/(vi|en|ja)\/[^<]*-(\d+)<\/loc>/g)].map((m) => `${m[1]}:${m[2]}`).sort(); };
const all = (pids) => LANGS.flatMap((l) => pids.map((p) => `${l}:${p}`)).sort();
const settle = async (want) => { let got; for (let i = 0; i < 80; i++) { got = await inMap(); if (got.length === want.length) break; await new Promise((r) => setTimeout(r, 50)); } return got; };
// sitemap sach xong thi may chu van con dang hoi not cac toa khong tat: doi du so cau hoi roi them 150 ms xem co hoi thua khong
const askedAll = async (n) => { for (let i = 0; i < 100 && asked.length < n; i++) await new Promise((r) => setTimeout(r, 50)); await new Promise((r) => setTimeout(r, 150)); return asked.slice().sort(); };
const robots = async (l, pid) => { const r = await site.get(`${toa(l, pid)}-${pid}`); assert.equal(r.status, 200, `${l} ${pid} ${r.h.get('location')}`); return /name="robots" content="([^",]*)/.exec(r.body)[1]; };
before(async () => { site = await testSite(admin, { PP_INDEX: '', PP_COPY_MB: '0' }); });
after(() => site?.close());

test('sitemap_products: toa tat Index roi khoi tep ca ba ngon ngu du chua ai mo trang, ke ca toa dang co can; null, thieu truong, true van con', async () => {
  seed(); await site.start();
  assert.deepEqual(await inMap(), all(Object.keys(TOA).map(Number)), 'lan dau chua biet gi: giu nguyen');
  assert.deepEqual(await settle(all(ON)), all(ON));
  // toa dang co can: chi hoi ban vi, moi toa mot lan; toa chua co can: hoi tung ngon ngu nhu truoc
  await askedAll(Object.values(TOA).reduce((t, [, n]) => t + (n ? 1 : 3), 0));
  for (const [p, [, n]] of Object.entries(TOA)) assert.deepEqual(asked.filter((x) => x.endsWith(`:${p}`)).sort(), n ? [`vi:${p}`] : all([p]), p);
  const n = asked.length; await inMap(); await new Promise((r) => setTimeout(r, 200)); assert.equal(asked.length, n, 'da biet het: khong hoi lai');
});

test('trang toa: chi isIndex === false la noindex, ca ba ngon ngu', async () => {
  for (const l of LANGS) {
    for (const p of OFF) assert.equal(await robots(l, p), 'noindex', `${l} ${p}`);
    for (const p of ON) assert.equal(await robots(l, p), 'index', `${l} ${p} ${flag[p]}`);
    assert.equal(await robots(l, 95), 'noindex', l); // vo: quy tac cu
  }
});

test('ghi chu cu (truoc viec 60) noi toa dang index: van hoi lai o Index, khong cho het 7 ngay', async () => {
  await site.stop();
  const t = Date.now() - 86400_000;
  seed(Object.fromEntries(LANGS.flatMap((l) => [...ON, ...OFF].map((p) => [`${l}:${p}`, { n: 0, t }]).concat(SHELL.map((p) => [`${l}:${p}`, { n: 1, t }])))));
  await site.start();
  assert.deepEqual(await inMap(), all([...ON, ...OFF]));
  assert.deepEqual(await settle(all(ON)), all(ON));
  assert.deepEqual(await askedAll(ON.length + OFF.length), [...ON, ...OFF].map((p) => `vi:${p}`).sort()); // toa vo da bi loai san: khong ton luot hoi
});

test('khach mo trang la ghi nho ngay: bat Index lai trong Admin thi toa vao lai tep o ca ba ngon ngu, tat thi roi ra', async () => {
  await site.stop();
  const t = Date.now() - 7200_000, notes = {};
  for (const p of Object.keys(TOA)) { notes[`off:${p}`] = { n: OFF.includes(Number(p)) ? 1 : 0, t }; for (const l of LANGS) notes[`${l}:${p}`] = { n: Number(p) === 95 ? 1 : 0, t }; }
  seed(notes); flag[77] = true; flag[91] = false;
  try {
    await site.start();
    assert.deepEqual(await inMap(), all(ON));
    assert.equal(await robots('en', 77), 'index'); assert.equal(await robots('ja', 91), 'noindex');
    const want = all([...ON.filter((p) => p !== 91), 77]);
    assert.deepEqual(await inMap(), want);
    assert.deepEqual(asked.sort(), ['en:77', 'ja:91']); // chi hai trang khach mo
  } finally { flag[77] = false; flag[91] = true; }
});
