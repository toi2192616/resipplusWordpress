// Sitemap trang tung can ho (viec 40, 24/12/2026), chay web that ben canh Admin gia. Chay: node --test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';

process.env.PP_INDEX = '0'; // tien trinh thu khong doc chi muc that (web chay thu bat lai voi chi muc gia)
const { withUnitFiles, asIndex } = await import('../src/sitemap.mjs');

const H = 'https://propertyplus.com.vn', LANGS = ['vi', 'en', 'ja'], OLD = ['products', 'posts', 'pages', 'quan', 'type', 'villa'];
const base = (l) => (l === 'vi' ? 'cho-thue-can-ho/ha-noi/quan-ba-dinh' : 'rental-apartment/ha-noi/ba-dinh-district');
const can = (l, pid, id) => `/${l}/${base(l)}/toa-${pid}/${id}`;
const unit = (id, pid, o = {}) => ({ id, pid, order: id, project: `Toa ${pid}`, building: `Toa ${pid}`, floor: '3', dslug: 'ba-dinh-district', dname: 'Ba Dinh District', price: 1000 + id, priceTo: 0, area: 60, beds: 1, baths: 1, type: 1,
  lat: 21.03, lng: 105.81, photo: `${H}/Photos/Phong%20P${id}-1204.jpg`, photoSmall: '', addr: 'So 1 pho Thu', href: `${base('en')}/toa-${pid}/${id}`, ...o });
const TWIN = { price: 700, floor: '5' };
const items = [
  unit(101, 11), unit(305, 11), unit(202, 12),                                                  // binh thuong, thu tu trong chi muc khac thu tu ma
  unit(111, 13, { photo: '' }), unit(112, 13, { price: 0 }),                                    // khong anh, khong gia
  unit(121, 14, TWIN), unit(129, 14, TWIN), unit(125, 14, TWIN),                                // giong het nhau -> 129
  unit(127, 14, { ...TWIN, building: 'Thap B' }), unit(128, 14, { ...TWIN, area: 61 }),         // khac thap, khac dien tich
  unit(131, 14, { ...TWIN, photo: '' }),                                                        // ma lon hon 129 nhung khong anh
  unit(141, 15), unit(142, 15),                                                                 // toa noindex that
  unit(151, 16),                                                                                // toa bi ghi noindex luc chua co can, nay da mo
  unit(161, 17, { href: 'rental-apartment/ha-noi//toa-17/161' }),                               // Admin chua ghi quan
  unit(171, 18),                                                                                // chua co duong dan tieng Viet
  unit(181, 19),                                                                                // ban tieng Anh co dong chuyen huong
];
let hang = false, live = true, site;
const admin = (q, s) => {
  if (hang) return; // Admin treo
  const u = new URL(q.url, 'http://x'), id = Number(u.searchParams.get('id')), l = (/^\/(vi|en|ja)\//.exec(u.pathname) || [])[1];
  const J = (o) => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
  const X = (locs) => { s.writeHead(200, { 'Content-Type': 'text/xml' }); s.end(`<?xml version="1.0" encoding="utf-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${locs.map((p) => `<url><loc>${H}${p}</loc><lastmod>2026-12-20</lastmod></url>`).join('')}</urlset>`); };
  if (u.pathname === '/sitemap.xml') return X(OLD.map((n) => `/sitemaps/sitemap_${n}.xml`));
  const sm = /sitemap_(\w+)\.xml/.exec(u.pathname); if (sm) return X([`/vi/thu-${sm[1]}`]);
  if (/GetLogUrlSite/.test(u.pathname)) return J({ result: [{ alias: can('en', 19, 181), aliasRedirect: '/en/buildings' }] });
  if (/_GetApartments/.test(u.pathname)) return J({ result: { total_count: 0, listApartments: [] } });
  if (/_GetDetail/.test(u.pathname)) { const x = items.find((y) => y.id === id); return J({ result: x ? { apartmentDetail: { apartmentId: id, projectId: x.pid, projectName: x.project, title: `Can ${id}`, apartmentType: 1, status: 1, webStatus: 1, price: x.price, bedRoomQty: 1, area: x.area, lat: 21, lng: 105, photoList: [] } } : null }); }
  if (/Project\/Detail/.test(u.pathname)) return J({ result: { projectDetail: { projectId: id, projectName: `Toa ${id}`, lat: 21, lng: 105 }, dataSelected: { id: 1, title: `Toa ${id}`, content: `<p>${'Bai viet. '.repeat(40)}</p>`, seoNoIndex: id === 15 && l !== 'ja' } } });
  return J({ result: {} });
};
const seed = () => {
  fs.writeFileSync(path.join(site.data, 'building-directory.json'), JSON.stringify({ vi: [], en: [], ja: [] }));
  const off = (pid, langs = LANGS) => langs.map((l) => [`${l}:${pid}`, { n: 1, t: Date.now() - 7200_000 }]);
  fs.writeFileSync(path.join(site.data, 'project-robots.json'), JSON.stringify(Object.fromEntries([...off(15, ['vi', 'en']), ...off(16)])));
  if (live) fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: items.length, items, jaPath: { 1: 'x' }, smPath: { vi: {}, en: {}, ja: {} },
    viFallback: Object.fromEntries([11, 12, 13, 14, 15, 16, 17, 19].map((p) => [p, p === 17 ? 'cho-thue-can-ho/ha-noi//toa-17/161' : `${base('vi')}/toa-${p}/1`])) }));
  else fs.rmSync(path.join(site.data, 'apt-index.json'), { force: true });
};
before(async () => { site = await testSite(admin, { PP_INDEX: '', PP_COPY_MB: '0' }); seed(); await site.start(); });
after(() => site?.close());

const file = (l) => `/sitemaps/sitemap_units_${l}.xml`;
const locs = (xml) => [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
const ids = (xml) => locs(xml).map((u) => Number(u.split('/').pop()));
const read = async (l) => { const r = await site.get(file(l)); assert.equal(r.status, 200, l); return r; };

test('moi tep: dung dia chi, dung ngon ngu, ma moi nhat truoc; loai can khong anh, khong gia, trung, toa noindex, thieu quan, da chuyen huong', async () => {
  const COMMON = [305, 202, 129, 128, 127, 101]; // 16 (toa tung bi ghi noindex) vao tu lan lay sau
  assert.deepEqual(ids((await read('vi')).body), [305, 202, 181, 129, 128, 127, 101]);   // 171 chua co duong dan Viet
  assert.deepEqual(ids((await read('en')).body), [305, 202, 171, 129, 128, 127, 101]);   // 181 da chuyen huong
  assert.deepEqual(ids((await read('ja')).body), [305, 202, 181, 171, 142, 141, 129, 128, 127, 101]); // toa 15 chi noindex ban vi, en
  for (const l of LANGS) {
    const all = locs((await read(l)).body);
    assert.ok(COMMON.every((id) => all.includes(H + can(l, items.find((x) => x.id === id).pid, id))), l);
    assert.ok(all.every((u) => u.startsWith(`${H}/${l}/${base(l)}/`)), l);
    assert.equal(new Set(all).size, all.length);
  }
});

test('XML dung chuan: chi co url / loc, khong lastmod, khong so phong, ten anh, dia chi nha', async () => {
  for (const l of LANGS) {
    const r = await read(l);
    assert.match(r.h.get('content-type'), /application\/xml/);
    assert.match(r.body, /^<\?xml version="1\.0" encoding="utf-8"\?>\n<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">\n(?:<url><loc>https:\/\/[^<>&\s"']+<\/loc><\/url>\n)+<\/urlset>\n$/);
    assert.doesNotMatch(r.body, /lastmod|Phong|1204|Photos|pho Thu/i);
  }
});

test('toa bi ghi noindex tu luc chua co can: web hoi lai o nen, lan lay sau co can do; toa noindex that van khong co', async () => {
  for (const l of LANGS) {
    let got = [];
    for (let i = 0; i < 60 && !got.includes(151); i++) { got = ids((await read(l)).body); await new Promise((r) => setTimeout(r, 50)); }
    assert.ok(got.includes(151), l);
    assert.equal(got.includes(141), l === 'ja', l);
  }
});

test('/sitemap.xml: du sau tep cu va ba tep moi, tep moi khong co lastmod; tep cu nguyen noi dung', async () => {
  const r = await site.get('/sitemap.xml'); assert.equal(r.status, 200);
  assert.match(r.body, /<sitemapindex /);
  assert.deepEqual(locs(r.body), [...OLD.map((n) => `${H}/sitemaps/sitemap_${n}.xml`), ...LANGS.map((l) => H + file(l))]);
  for (const l of LANGS) assert.ok(r.body.includes(`<sitemap><loc>${H}${file(l)}</loc></sitemap>`), l);
  for (const n of ['products', 'posts', 'type', 'villa']) assert.deepEqual(locs((await site.get(`/sitemaps/sitemap_${n}.xml`)).body), [`${H}/vi/thu-${n}`]);
  assert.equal((await site.get('/sitemaps/sitemap_units_ko.xml')).status, 404);
});

test('moi dia chi trong ba tep: mo ra 200, canonical tro ve chinh no, index', async () => {
  for (const l of LANGS) for (const u of locs((await read(l)).body)) {
    const r = await site.get(u.slice(H.length)); assert.equal(r.status, 200, u);
    assert.equal(/<link rel="canonical" href="([^"]*)"/.exec(r.body)[1], u);
    assert.match(/name="robots" content="([^"]*)/.exec(r.body)[1], /^index, follow/, u);
  }
});

test('Admin treo: ba tep van tra ngay tu chi muc dang co', async () => {
  hang = true;
  try { for (const l of LANGS) { const r = await read(l); assert.ok(r.s < 2, `${l} ${r.s}`); } } finally { hang = false; }
});

test('Admin treo ngay tu luc khoi dong (chua co bang chuyen huong): ca tep chi cho Admin mot lan, khong cho o tung dia chi', async () => {
  await site.stop(); seed(); hang = true; await site.start();
  // han cho Admin khi chua co ban luu nao: 15 giay (src/api.mjs call). Truoc khi tai bang mot lan cho ca tep: qua 20 giay voi 7 dia chi.
  try { for (const l of LANGS) { const r = await read(l); assert.ok(r.s < (l === 'vi' ? 17 : 2), `${l} ${r.s}`); assert.ok(ids(r.body).includes(305)); } } finally { hang = false; }
});

test('chi muc chua co: ba tep 503 kem Retry-After, tep cu va /sitemap.xml van 200', async () => {
  await site.stop(); live = false; seed(); await site.start();
  for (const l of LANGS) { const r = await site.get(file(l)); assert.equal(r.status, 503, l); assert.ok(Number(r.h.get('retry-after')) > 0); assert.doesNotMatch(r.body, /<urlset/); }
  const root = await site.get('/sitemap.xml'); assert.equal(root.status, 200); assert.equal(locs(root.body).length, 9);
  for (const n of OLD) assert.equal((await site.get(`/sitemaps/sitemap_${n}.xml`)).status, 200, n);
});

test('withUnitFiles: Admin tra sitemapindex, hoac da co san mot tep, van dung mot dong moi tep', () => {
  const idx = `<sitemapindex><sitemap><loc>${H}/sitemaps/sitemap_posts.xml</loc></sitemap></sitemapindex>\n`;
  const out = withUnitFiles(idx);
  assert.deepEqual(locs(out), [`${H}/sitemaps/sitemap_posts.xml`, ...LANGS.map((l) => H + file(l))]);
  assert.match(out, /<sitemap><loc>[^<]*units_ja\.xml<\/loc><\/sitemap><\/sitemapindex>\s*$/);
  assert.equal(withUnitFiles(out), out);
  assert.equal(locs(asIndex('index', withUnitFiles(`<urlset><url><loc>${H}${file('vi')}</loc></url></urlset>`))).length, 3);
});
