// Viec 81 phan B (29/12/2026): khoi "Newest buildings" dau trang /en/buildings. Web that ben canh Admin gia, khong mo anh nao. Chay: node --test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';
import { newestOf, yearRow } from '../src/new-buildings.mjs';

const P = 'https://app.propertyplus.com.vn/back4resi/Photos/';
const REST = 283, OFF = 5950;
const unit = (id, pid, o) => ({ id, pid, order: id, project: `Toa Đẹp ${pid}`, building: '', floor: '3', dslug: 'ba-dinh-district', dname: 'Ba Đình District', price: 900, priceTo: 0, area: 55, beds: 1, baths: 1, type: 1,
  lat: 21.03, lng: 105.81, photo: `${P}can-${id}%20(p701)_800x600.webp`, photoSmall: `${P}can-${id}%20(p701)_400x300.webp`, addr: '', href: `rental-apartment/ha-noi/ba-dinh-district/toa-dep-${pid}/${id}`, ...o });
const items = [
  unit(1, 5901, { price: 1200 }), unit(2, 5901, { price: 700 }), unit(3, 5902, { photo: '', photoSmall: '' }), unit(4, 5902), unit(5, 5903), unit(6, 5904), unit(7, 5905), unit(8, 5906),
  unit(9, 5907, { price: 0 }), unit(10, 5908), unit(11, REST), unit(12, OFF), unit(13, 5909),
];
const YEARS = { 5901: ['2026-10-01', `${P}toa-5901-building-exterior-01.webp`], 5902: ['2025-03-01', ''], 5903: ['2024-03-02', `${P}a.webp`], 5904: ['2024-03-02', `${P}b.webp`], 5905: ['2023-01-01', ''], 5906: ['2022-01-01', ''],
  5907: ['2026-11-01', ''], 5908: ['2099-01-01', ''], [REST]: ['2026-12-01', ''], [OFF]: ['2026-12-02', ''], 5999: ['2026-12-03', ''] };
const live = { 5909: '2015-05-05T00:00:00' }; // ngay hoan thanh Admin gia dang tra
const DAY = Date.parse('2026-12-29T05:00:00Z');

let site;
const admin = (q, s) => {
  const u = new URL(q.url, 'http://x'), id = Number(u.searchParams.get('id'));
  const J = (o) => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
  if (/sitemap/.test(u.pathname)) { s.writeHead(200, { 'Content-Type': 'text/xml' }); return s.end('<urlset></urlset>'); }
  if (/GetLogUrlSite|ServiceType/.test(u.pathname)) return J({ result: [] });
  if (/Project\/Detail/.test(u.pathname)) return J({ result: { projectDetail: { projectId: id, projectName: `Toa Đẹp ${id}`, address: 'So 5 Kim Ma', releaseDate: live[id], photoList: [{ url: `/back4resi/Photos/moi-${id}_800x600.webp` }] }, dataSelected: { id: 1, title: `Toa Đẹp ${id}`, content: `<p>${'Bai viet. '.repeat(40)}</p>` } } });
  return J({ result: {} });
};
before(async () => {
  site = await testSite(admin, { PP_INDEX: '', PP_COPY_MB: '0' });
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: items.length, items, viFallback: {}, jaPath: {}, smPath: { vi: {}, en: {}, ja: {} } }));
  fs.writeFileSync(path.join(site.data, 'project-robots.json'), JSON.stringify({ [`off:${OFF}`]: { n: 1, t: Date.now() } }));
  fs.writeFileSync(path.join(site.data, 'building-years.json'), JSON.stringify({ updated: '2026-12-28', b: YEARS }));
  await site.start();
});
after(() => site?.close());
const block = (b) => /<section class="newb"[\s\S]*?<\/section>/.exec(b)?.[0] || '';
const cards = (s) => [...s.matchAll(/<li><a href="([^"]+)">([\s\S]*?)<\/a><\/li>/g)].map((m) => ({ href: m[1], pid: Number(/-(\d+)$/.exec(m[1])[1]), img: /<img [^>]*>/.exec(m[2])?.[0] || '', text: m[2].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() }));

test('chon toa: moi nhat truoc, cung ngay thi ma lon truoc; bo toa chua xong, khong gia, het can, dang an; doi chung tro lai sau 20/01/2027', () => {
  const rows = { 11: ['2020-01-01', ''], 12: ['2021-01-01', 'p'], 13: ['2021-01-01', ''], 14: ['2026-12-30', ''], 15: ['', ''], 16: ['2019-01-01', ''], [REST]: ['2025-01-01', ''] };
  const list = [11, 12, 13, 14, 15, 16, 17, REST].map((pid) => ({ pid, n: 1, min: 500, path: `/en/x-${pid}` }));
  const pids = (o, l = list) => newestOf(l, rows, { now: DAY, ...o }).map((b) => b.pid);
  assert.deepEqual(pids(), [13, 12, 11, 16]);
  assert.deepEqual(pids({ now: Date.parse('2026-12-29T17:00:00Z') }), [14, 13, 12, 11, 16]); // 0 gio 30/12 o Ha Noi
  assert.deepEqual(pids({ now: Date.parse('2027-01-20T16:59:00Z') }), [14, 13, 12, 11, 16]);
  assert.deepEqual(pids({ now: Date.parse('2027-01-20T17:00:00Z') }), [14, REST, 13, 12, 11]); // toi da 5
  assert.deepEqual(pids({ hidden: (p) => p === 13 }), [12, 11, 16]);
  const less = (o) => list.map((b) => (b.pid === 13 ? { ...b, ...o } : b));
  for (const o of [{ n: 0 }, { min: 0 }, { path: '' }]) assert.deepEqual(pids({}, less(o)), [12, 11, 16]);
  assert.deepEqual(pids({}, list.filter((b) => b.pid < 13)), []); // chi 2 toa: khong co khoi
  assert.deepEqual(newestOf(list, rows, { now: DAY })[1], { pid: 12, n: 1, min: 500, path: '/en/x-12', pic: 'p', year: '2021' });
});
test('ngay hoan thanh: chi nhan ngay hop le, anh lay ban nho', () => {
  assert.deepEqual(yearRow({ releaseDate: '2025-01-06T00:00:00', photoList: [{ url: `${P}x_800x600.webp` }] }), ['2025-01-06', `${P}x_400x300.webp`]);
  for (const d of [null, undefined, '', '0001-01-01T00:00:00', 'abc']) assert.deepEqual(yearRow({ releaseDate: d, photoList: [{ url: 'x.webp' }] }), ['', ''], String(d));
  assert.deepEqual(yearRow({ releaseDate: '2025-01-06T00:00:00' }), ['2025-01-06', '']);
});

test('ban Anh: 5 toa moi nhat, ngay tren o tim kiem; ten, quan, nam, gia tu, so can; khong thang, khong so phong', async () => {
  const b = (await site.get('/en/buildings')).body, s = block(b), c = cards(s);
  assert.deepEqual(c.map((x) => x.pid), [5901, 5902, 5904, 5903, 5905]);
  assert.match(s, /<h2[^>]*>Newest buildings<\/h2>/); assert.ok(b.indexOf('</header>') < b.indexOf('class="newb"') && b.indexOf('class="newb"') < b.indexOf('class="bdir__tools"'));
  assert.equal(c[0].text, 'Toa Dep 5901 Ba Dinh · Built 2026 from $700/month 2 homes available'); assert.match(c[2].text, /1 home available$/);
  assert.equal(c[0].img.replace(/src="data:[^"]*" data-pp-/, ''), `<img src="${P}toa-5901-building-exterior-01.webp" alt="Exterior of Toa Dep 5901, Ba Dinh" width="400" height="300" loading="lazy" decoding="async">`);
  assert.match(c[1].img, /can-4%20\(p701\)_400x300\.webp/); // toa chua co anh rieng: anh can dau tien co anh
  assert.ok(c.every((x) => /loading="lazy"/.test(x.img))); assert.doesNotMatch(s.replace(/src="[^"]*"/g, ''), /701|2026-|Oct/); // anh tai cham: server.mjs doi src sang data-pp-src
  const rows = new Map([...b.matchAll(/<li data-name="[^"]*"><a href="([^"]*)"><span class="bdir__n">[^<]*<\/span><span class="bdir__m num">([^<]*)/g)].map((m) => [m[1], m[2]]));
  assert.equal(rows.get(c[0].href), '2 homes · from $700'); assert.ok(c.every((x) => rows.has(x.href))); // cung duong dan, cung so voi danh sach ben duoi
});
test('ban Viet, ban Nhat, trang ket qua tim: khong co khoi', async () => {
  for (const p of ['/vi/buildings', '/ja/buildings', '/en/buildings?q=toa']) { const r = await site.get(p); assert.equal(r.status, 200, p); assert.equal(block(r.body), '', p); }
});
test('trang toa duoc mo thi khoi tu cap nhat: toa vua ghi ngay thi vao, toa vua xoa ngay thi ra; nho lai qua lan khoi dong sau', async () => {
  const open = async (pid) => { let u = `/en/rental-apartment/ha-noi/ba-dinh-district/toa-dep-${pid}-${pid}`; for (let i = 0; i < 4; i++) { const r = await site.get(u); if (r.status === 200) return; u = r.h.get('location'); } throw new Error('khong mo duoc ' + pid); };
  const now = async () => cards(block((await site.get('/en/buildings')).body));
  live[5908] = '2026-12-05T00:00:00'; live[5901] = null; await open(5908); await open(5901);
  const want = [5908, 5902, 5904, 5903, 5905], a = await now(); // 5908 truoc do ghi nam 2099
  assert.deepEqual(a.map((x) => x.pid), want); assert.match(a[0].img, /back4resi\/Photos\/moi-5908_400x300\.webp/);
  const file = path.join(site.data, 'building-years.local.json');
  for (let i = 0; i < 80 && !fs.existsSync(file); i++) await new Promise((r) => setTimeout(r, 100));
  assert.deepEqual(Object.keys(JSON.parse(fs.readFileSync(file, 'utf8')).b), ['5901', '5908']);
  await site.stop(); await site.start();
  assert.deepEqual((await now()).map((x) => x.pid), want);
});
