// Ho so dia diem trung da tat (data/place-merged.json, 27/12/2026): /{vi|en|ja}/easy-living/{ma tat} -> 301 sang ma giu, cung ngon ngu. Admin gia. Chay: node --test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { testSite } from '../tools/test-site.mjs';

const read = (f) => JSON.parse(fs.readFileSync(new URL(`../data/${f}`, import.meta.url), 'utf8'));
const M = Object.entries(read('place-merged.json')).map(([a, b]) => [Number(a), b]), off = new Set(M.map((x) => x[0])), LANGS = ['vi', 'en', 'ja'];
let site, table = 'ok'; const asked = [];
const admin = (q, s) => {
  const u = new URL(q.url, 'http://x'), id = Number(u.searchParams.get('id'));
  if (/GetLogUrlSite/.test(q.url) && table === 'loi') { s.writeHead(500); return s.end(); }
  if (/EasyLiving/.test(q.url)) asked.push(id);
  s.writeHead(200, { 'Content-Type': 'application/json' });
  s.end(JSON.stringify({ result: /GetLogUrlSite/.test(q.url) ? [{ id: 1, isActive: true, alias: '/vi/tien-ich-cu', aliasRedirect: '/vi/easy-living/270' }] : /EasyLiving/.test(q.url) && !off.has(id) ? { detail: { id, type: 16, name: `Dia diem ${id}`, address: 'Tay Ho' }, anotherLocationList: [] } : {} }));
};
before(async () => { site = await testSite(admin, { PP_INDEX: '0' }); await site.start(); });
after(() => site?.close());

test('bang: 100 cap, ma giu khong nam trong nhom bi tat, khong tep nao con dung ma bi tat', () => {
  assert.equal(M.length, 100); assert.equal(off.size, 100);
  for (const [a, b] of M) { assert.ok(Number.isInteger(a) && Number.isInteger(b) && a > 0 && b > 0, `${a}`); assert.ok(!off.has(b), `${a} > ${b}`); }
  const posts = read('place-posts.json'); for (const [post, ids] of Object.entries(posts)) for (const i of ids) assert.ok(!off.has(i), `place-posts ${post}: ${i}`);
  assert.ok(posts[229].includes(255)); for (const i of [49, 50, 51, 56, 347]) assert.ok(posts[298].includes(i), `${i}`); // ma giu van dan toi bai cu
  for (const s of read('schools.json').schools) assert.ok(!off.has(s.id), `schools ${s.id}`);
});

test('ma bi tat -> mot buoc 301 sang ma giu, du ba ngon ngu, khong hoi Admin ho so da tat', async () => {
  for (const l of LANGS) for (const [a, b] of M) { const r = await site.get(`/${l}/easy-living/${a}`); assert.deepEqual([r.status, r.h.get('location')], [301, `/${l}/easy-living/${b}`], `${l} ${a}`); }
  assert.deepEqual(asked, []);
  for (const [p, to] of [['/ja/easy-living/270/', '/ja/easy-living/183'], ['/en/easy-living/331?utm_source=x', '/en/easy-living/57?utm_source=x'], ['/vi/tien-ich-cu', '/vi/easy-living/183']]) { const r = await site.get(p); assert.deepEqual([r.status, r.h.get('location')], [301, to], p); }
});

test('ma giu mo binh thuong; bang chuyen huong cua Admin loi thi van 301', async () => {
  for (const l of LANGS) for (const id of [183, 57]) { const r = await site.get(`/${l}/easy-living/${id}`); assert.equal(r.status, 200, `${l} ${id}`); assert.ok(r.body.includes(`rel="canonical" href="https://propertyplus.com.vn/${l}/easy-living/${id}"`)); }
  await site.stop(); table = 'loi'; await site.start();
  const r = await site.get('/vi/easy-living/135'); assert.deepEqual([r.status, r.h.get('location')], [301, '/vi/easy-living/255']);
});
