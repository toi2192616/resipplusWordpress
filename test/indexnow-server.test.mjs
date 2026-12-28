// Tu bao Bing (viec 67, 28/12/2026): chay web that ben canh Admin gia va may nhan gia (chi 127.0.0.1, khong bao gio goi api.indexnow.org).
// Luat chi tiet: indexnow.test.mjs. Chay: node --test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';

const H = 'https://propertyplus.com.vn', KEY = 'a1b2c3d4e5f60718293a4b5c6d7e8f90', HOUR = 3600_000;
const ROOT = { vi: 'cho-thue-can-ho/ha-noi/quan-ba-dinh', en: 'rental-apartment/ha-noi/ba-dinh-district' };
const toa = (id) => `/vi/${ROOT.vi}/toa-${id}-${id}`, can = (id) => `/vi/${ROOT.vi}/toa-11/${id}`;
const unit = (id) => ({ id, pid: 11, order: id, project: 'Toa 11', building: 'Toa 11', floor: '3', dslug: 'ba-dinh-district', dname: 'Ba Dinh District', price: 1000, priceTo: 0, area: id, beds: 1, baths: 1, type: 1,
  lat: 21.03, lng: 105.81, photo: `${H}/Photos/a.jpg`, photoSmall: '', addr: '', href: `${ROOT.en}/toa-11/${id}` });
const day = { 11: '2026-12-20', 12: '2026-12-20', 13: '2026-12-20' };
let units = [101, 102], down = false, noindex = [], code = 200, site;
const got = [], calls = [];
const admin = (q, s) => {
  const u = new URL(q.url, 'http://x'), id = Number(u.searchParams.get('id'));
  if (down) { s.writeHead(500); return s.end('loi'); }
  const J = (o) => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
  const X = (rows) => { s.writeHead(200, { 'Content-Type': 'text/xml' }); s.end(`<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${rows.map(([p, d]) => `<url><loc>${H}${p}</loc><lastmod>${d}</lastmod></url>`).join('')}</urlset>`); };
  const sm = /sitemap_(\w+)\.xml/.exec(u.pathname);
  if (sm) return X(sm[1] === 'products' ? Object.entries(day).map(([i, d]) => [toa(i), d]) : [[`/vi/thu-${sm[1]}`, '2026-12-20']]);
  if (/GetLogUrlSite/.test(u.pathname)) return J({ result: [{ alias: '/vi/cu', aliasRedirect: '/vi/moi' }] });
  if (/_GetApartments/.test(u.pathname)) return J({ result: { total_count: 0, listApartments: [] } });
  if (/_GetDetail/.test(u.pathname)) return J({ result: units.includes(id) ? { apartmentDetail: { apartmentId: id, projectId: 11, projectName: 'Toa 11', title: `Can ${id}`, apartmentType: 1, status: 1, webStatus: 1, price: 1000, bedRoomQty: 1, area: 60, lat: 21, lng: 105, photoList: [] } } : {} });
  if (/Project\/Detail/.test(u.pathname)) return J({ result: day[id] ? { projectDetail: { projectId: id, projectName: `Toa ${id}`, lat: 21, lng: 105 }, dataSelected: { id: 1, title: `Toa ${id}`, content: `<p>${'Bai viet. '.repeat(40)}</p>`, seoNoIndex: noindex.includes(id) } } : {} });
  return J({ result: {} });
};
const receiver = http.createServer((q, s) => {
  let b = ''; q.on('data', (x) => { b += x; }).on('end', () => { calls.push(1); got.push(...JSON.parse(b).urlList.map((x) => x.slice(H.length))); s.writeHead(code); s.end(); });
});
const seed = () => {
  fs.writeFileSync(path.join(site.data, 'building-directory.json'), JSON.stringify({ vi: [], en: [], ja: [] }));
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now() + ahead, total: units.length, items: units.map(unit), jaPath: { 1: 'x' }, smPath: { vi: {}, en: {}, ja: {} }, viFallback: { 11: `${ROOT.vi}/toa-11/1` } }));
};
let ahead = 0; // dong ho web di truoc bao nhieu: khoi dong lai thi nhay lai cho dung, nhu mot may chu chay lien tuc
const restart = async (env = {}) => { await site.stop(); seed(); await site.start(env); await site.jump(ahead); };
const now = async () => (await site.health()).indexNow;
/** Nhay dong ho mot gio (qua han ban luu so do 30 phut), doi luot do chay xong. Tra cac duong dan may nhan gia nhan duoc. */
async function hour(ms = HOUR + 60_000) {
  const n = got.length, was = (await now()).lastRunAt; await site.jump(ms); ahead += ms;
  for (let i = 0; i < 200; i++) { const x = (await now()).lastRunAt; if (x && x !== was) return got.slice(n).sort(); await new Promise((r) => setTimeout(r, 50)); }
  throw new Error('luot khong chay');
}
before(async () => {
  await new Promise((r) => receiver.listen(0, '127.0.0.1', r));
  site = await testSite(admin, { PP_INDEX: '', PP_COPY_MB: '0', NODE_ENV: 'production', PP_NOINDEX: '', PP_ORIGIN: '', PP_INDEXNOW: '1', PP_INDEXNOW_KEY: KEY, PP_INDEXNOW_URL: `http://127.0.0.1:${receiver.address().port}/indexnow` });
  seed(); await site.start();
});
after(async () => { await site?.close(); receiver.closeAllConnections(); receiver.close(); });

test('tep xac nhan "/{ma}.txt": dung noi dung; ma khac 404; /healthz khong lo ma', async () => {
  const r = await site.get(`/${KEY}.txt`); assert.equal(r.status, 200); assert.equal(r.body, KEY); assert.match(r.h.get('content-type'), /text\/plain/); assert.match(r.h.get('x-robots-tag'), /noindex/);
  assert.equal((await site.get(`/${'0'.repeat(32)}.txt`)).status, 404);
  const h = await site.get('/healthz'); assert.ok(!h.body.includes(KEY));
  assert.deepEqual(JSON.parse(h.body).indexNow, { state: 'on', sentToday: 0, waiting: 0, lastCode: null, lastSentAt: null, lastRunAt: null });
});

test('lan dau khong gui gi; khong doi gi cung khong gui; doi mot lastmod gui dung mot dia chi', async () => {
  assert.deepEqual(await hour(), []); assert.deepEqual(await hour(), []); assert.equal(calls.length, 0);
  const s = JSON.parse(fs.readFileSync(path.join(site.data, 'indexnow.json'), 'utf8'));
  assert.deepEqual(Object.keys(s.files).sort(), ['pages', 'posts', 'products', 'quan', 'type', 'units_en', 'units_ja', 'units_vi']); assert.ok(!JSON.stringify(s).includes(KEY));
  day[12] = '2026-12-28T09:00:00+07:00';
  assert.deepEqual(await hour(), [toa(12)]); assert.deepEqual(await hour(), []);
  const h = await now(); assert.equal(h.sentToday, 1); assert.equal(h.lastCode, 200); assert.equal(h.state, 'on');
});

test('trang moi gui ngay; trang vua chuyen noindex chi gui mot lan, sau khi roi so do; can ho them va het gui, ke ca qua lan khoi dong lai', async () => {
  noindex = [13]; day[13] = '2026-12-28T10:00:00+07:00'; day[14] = '2026-12-28T10:00:00+07:00';
  assert.deepEqual(await hour(), [toa(14)]);
  await new Promise((r) => setTimeout(r, 5500));                    // web ghi so trang noindex ra dia sau 5 giay (src/project-robots.mjs)
  let gone = []; for (let i = 0; i < 3; i++) gone = gone.concat(await hour());
  assert.deepEqual(gone, [toa(13)]); assert.doesNotMatch((await site.get('/sitemaps/sitemap_products.xml')).body, /toa-13-13</);
  units = [102, 103]; await restart();
  assert.deepEqual((await hour()).filter((p) => p.startsWith('/vi/')), [can(101), can(103)]);
  assert.equal((await site.get(can(103))).status, 200); assert.notEqual((await site.get(can(101))).status, 200);
});

test('Admin loi: khong gui, trang khach van mo; het loi thi gui tiep', async () => {
  day[11] = '2026-12-28T11:00:00+07:00'; down = true;
  assert.deepEqual(await hour(), []); assert.equal((await site.get('/healthz')).status, 200);
  down = false; let all = []; for (let i = 0; i < 3 && !all.length; i++) all = await hour();
  assert.deepEqual(all, [toa(11)]);
});

test('cong tac tat, ban thu, ten mien khac, may lam viec: khong gui, khong ghi trang thai; tep xac nhan mo duoc ca khi chua bat', async () => {
  const f = path.join(site.data, 'indexnow.json'), n = calls.length;
  for (const [env, page] of [[{ PP_INDEXNOW: '' }, 200], [{ PP_NOINDEX: '1' }, 404], [{ PP_ORIGIN: 'https://loikaka.propertyplus.com.vn' }, 404], [{ NODE_ENV: '' }, 200], [{ PP_INDEXNOW_URL: 'https://vi-du.invalid/indexnow' }, 200]]) {
    fs.rmSync(f, { force: true }); await restart(env); await site.jump(3 * HOUR); await new Promise((r) => setTimeout(r, 400));
    const h = await now(); assert.equal(h.state, 'off'); assert.ok(h.why); assert.ok(!fs.existsSync(f), JSON.stringify(env)); assert.equal((await site.get(`/${KEY}.txt`)).status, page, JSON.stringify(env));
  }
  assert.equal(calls.length, n);
});

test('may nhan tra 403: tu tat, /healthz ghi stopped', async () => {
  await restart(); await hour(); day[12] = '2026-12-29'; code = 403;
  assert.deepEqual(await hour(), [toa(12)]); const h = await now(); assert.equal(h.state, 'stopped'); assert.equal(h.lastCode, 403); assert.equal(h.sentToday, 0);
  const n = calls.length; code = 200; await site.jump(30 * HOUR); await new Promise((r) => setTimeout(r, 400)); assert.equal(calls.length, n);
  assert.equal((await site.get(toa(12))).status, 200);
});
