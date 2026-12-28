// So do trang ban Viet (viec 69, 28/12/2026): Admin ghi dia chi toa theo ten moi, trang giu dia chi co dinh trong data/building-directory.json (tep that).
// Moi dia chi toa ban Viet trong so do phai mo ra 200 va trung canonical cua chinh trang do. Chay: node --test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';

const H = 'https://propertyplus.com.vn', V = '/vi/cho-thue-can-ho/ha-noi/', E = '/en/rental-apartment/ha-noi/', DAY = '2026-12-25T21:00:30+07:00';
// [ma toa, Admin ghi, trang dung, con can khong]. 3088: toa khong co trong danh ba -> theo Admin.
const T = [[1724, 'quan-tay-ho/26285-tu-hoa-apt-1724', 'quan-tay-ho/2628-5-tu-hoa-apt--1724', 1], [1738, 'quan-tay-ho/4252-to-ngoc-van-apt-1738', 'quan-tay-ho/4252-to-ngoc-van-apr-1738', 0],
  [88, 'nam-tu-liem/vinhomes-smart-city-88', 'nam-tu-liem/vinhome-smart-city-88', 1], [746, 'quan-ba-dinh/alaya-serviced-apartment-746', 'quan-ba-dinh/alaya-serviced-apartment-746', 1], [3088, 'quan-ba-dinh/toa-moi-3088', 'quan-ba-dinh/toa-moi-3088', 1]];
let site;
const admin = (q, s) => {
  const u = new URL(q.url, 'http://x'), id = Number(u.searchParams.get('id'));
  const J = (o) => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
  if (/sitemap/.test(u.pathname)) { s.writeHead(200, { 'Content-Type': 'text/xml' }); return s.end(`<urlset>${/products/.test(u.pathname) ? T.map(([pid, a]) => `<url><loc>${H}${V}${a}</loc><lastmod>${DAY}</lastmod></url><url><loc>${H}${E}q/ten-${pid}</loc><lastmod>${DAY}</lastmod></url>`).join('') : ''}</urlset>`); }
  if (/GetLogUrlSite/.test(u.pathname)) return J({ result: [{ alias: '/vi/cu', aliasRedirect: '/vi/moi' }] });
  if (/_GetApartments/.test(u.pathname)) return J({ result: { total_count: 0, listApartments: [] } });
  if (/Project\/Detail/.test(u.pathname)) return J({ result: { projectDetail: { projectId: id, projectName: `Toa ${id}`, lat: 21, lng: 105 }, dataSelected: { id: 1, title: `Toa ${id}`, content: `<p>${'Bai viet. '.repeat(40)}</p>` } } });
  return J({ result: {} });
};
before(async () => {
  site = await testSite(admin, { PP_INDEX: '', PP_COPY_MB: '0' });
  const items = T.filter((x) => x[3]).map(([pid]) => ({ id: pid + 5000, pid, order: pid, project: `Toa ${pid}`, building: '', floor: '3', dslug: 'q', dname: 'Q', price: 900, priceTo: 0, area: 50, beds: 1, baths: 1, type: 1,
    lat: 21.03, lng: 105.81, photo: `${H}/Photos/a.jpg`, photoSmall: '', addr: '', href: `rental-apartment/ha-noi/q/ten/${pid + 5000}` }));
  const smPath = { vi: Object.fromEntries(T.map(([pid, a]) => [pid, (V + a).slice(4)])), en: Object.fromEntries(T.map(([pid]) => [pid, `rental-apartment/ha-noi/q/ten-${pid}`])), ja: {} };
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: items.length, items, jaPath: {}, smPath, viFallback: { 3088: 'cho-thue-can-ho/ha-noi/quan-ba-dinh/toa-moi/8088' } }));
  await site.start();
});
after(() => site?.close());

test('dia chi toa ban Viet trong so do = canonical cua trang; ngay sua giu nguyen; dia chi Admin ghi thi 301 mot buoc', async () => {
  const { body } = await site.get('/sitemaps/sitemap_products.xml');
  const got = [...body.matchAll(/<loc>([^<]*\/vi\/[^<]*)<\/loc>\s*<lastmod>([^<]*)<\/lastmod>/g)].map((m) => [m[1].slice(H.length), m[2]]);
  assert.deepEqual(got.map((x) => x[0]), T.map((x) => V + x[2]));
  assert.ok(got.every((x) => x[1] === DAY), JSON.stringify(got));
  assert.equal((body.match(/\/en\//g) || []).length, T.length); // ban Anh khong bi dong toi
  for (const [pid, admin, own] of T) {
    const r = await site.get(V + own); assert.equal(r.status, 200, own);
    assert.equal(/<link rel="canonical" href="([^"]*)"/.exec(r.body)[1], H + V + own);
    if (admin !== own) { const a = await site.get(V + admin); assert.equal(a.status, 301, String(pid)); assert.equal(a.h.get('location'), V + own); }
  }
});
