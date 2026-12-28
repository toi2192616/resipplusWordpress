// Toa 746 doi ten "Alaya Seviced" -> "Alaya Serviced Apartment" (viec 68, 28/12/2026). Ban Viet lay dia chi tu data/building-directory.json (tep that),
// ban Anh, Nhat lay theo ten trong Admin. Dia chi cu phai 301 MOT buoc sang dia chi moi. Chay: node --test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';

const H = 'https://propertyplus.com.vn', NEW = 'alaya-serviced-apartment', OLD = 'alaya-seviced-apartment', UNITS = [2602, 6073], LANGS = ['vi', 'en', 'ja'];
const base = (l) => (l === 'vi' ? 'cho-thue-can-ho/ha-noi/quan-ba-dinh' : 'rental-apartment/ha-noi/ba-dinh-district');
const toa = (l, s) => `/${l}/${base(l)}/${s}-746`, can = (l, s, id) => `/${l}/${base(l)}/${s}/${id}`;
let site;
const admin = (q, s) => {
  const u = new URL(q.url, 'http://x'), id = Number(u.searchParams.get('id'));
  const J = (o) => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
  if (/sitemap/.test(u.pathname)) { s.writeHead(200, { 'Content-Type': 'text/xml' }); return s.end(`<urlset>${/products/.test(u.pathname) ? LANGS.map((l) => `<url><loc>${H}${toa(l, NEW)}</loc><lastmod>2026-12-28</lastmod></url>`).join('') : ''}</urlset>`); }
  if (/GetLogUrlSite/.test(u.pathname)) return J({ result: [{ alias: '/vi/cu', aliasRedirect: '/vi/moi' }] });
  if (/_GetApartments/.test(u.pathname)) return J({ result: { total_count: 0, listApartments: [] } });
  if (/_GetDetail/.test(u.pathname)) return J({ result: UNITS.includes(id) ? { apartmentDetail: { apartmentId: id, projectId: 746, projectName: 'Alaya Serviced Apartment', title: `Can ${id}`, apartmentType: 1, status: 1, webStatus: 1, price: 900, bedRoomQty: 1, area: 60, lat: 21, lng: 105, photoList: [] } } : {} });
  if (/Project\/Detail/.test(u.pathname)) return J({ result: { projectDetail: { projectId: 746, projectName: 'Alaya Serviced Apartment', lat: 21, lng: 105 }, dataSelected: { id: 1, title: 'Alaya Serviced Apartment', content: `<p>${'Bai viet. '.repeat(40)}</p>` } } });
  return J({ result: {} });
};
before(async () => {
  site = await testSite(admin, { PP_INDEX: '', PP_COPY_MB: '0' });
  const items = UNITS.map((id) => ({ id, pid: 746, order: id, project: 'Alaya Serviced Apartment', building: 'Alaya Serviced Apartment', floor: '3', dslug: 'ba-dinh-district', dname: 'Ba Dinh District', price: 900, priceTo: 0, area: id / 100, beds: 1, baths: 1, type: 1,
    lat: 21.03, lng: 105.81, photo: `${H}/Photos/a.jpg`, photoSmall: '', addr: '', href: `${base('en')}/${NEW}/${id}` }));
  const paths = Object.fromEntries(LANGS.map((l) => [l, { 746: toa(l, NEW).slice(4) }]));
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: 2, items, jaPath: paths.ja, smPath: paths, viFallback: {} }));
  await site.start();
});
after(() => site?.close());

test('dia chi cu cua toa va cua hai can: 301 mot buoc sang dia chi moi, ca ba thu tieng', async () => {
  for (const l of LANGS) for (const [from, to] of [[toa(l, OLD), toa(l, NEW)], ...UNITS.map((id) => [can(l, OLD, id), can(l, NEW, id)])]) {
    const a = await site.get(from); assert.equal(a.status, 301, from); assert.equal(a.h.get('location'), to);
    assert.equal((await site.get(to)).status, 200, to);
  }
});

test('trang moi: canonical, hreflang, link trong trang khong con dia chi cu', async () => {
  for (const l of LANGS) for (const p of [toa(l, NEW), can(l, NEW, 2602)]) {
    const { body } = await site.get(p);
    assert.equal(/<link rel="canonical" href="([^"]*)"/.exec(body)[1], H + p);
    for (const x of LANGS) assert.ok(body.includes(`hreflang="${x}" href="${H}${p === toa(l, NEW) ? toa(x, NEW) : can(x, NEW, 2602)}"`), `${p} ${x}`);
    assert.doesNotMatch(body, /seviced/i, p);
  }
});

test('so do trang va danh ba toa nha chi con dia chi moi', async () => {
  for (const l of LANGS) {
    const { body } = await site.get(`/sitemaps/sitemap_units_${l}.xml`);
    for (const id of UNITS) assert.ok(body.includes(`<loc>${H}${can(l, NEW, id)}</loc>`), `${l} ${id}`);
    assert.doesNotMatch(body, /seviced/i);
  }
  assert.doesNotMatch((await site.get('/sitemaps/sitemap_products.xml')).body, /seviced/i);
  const dir = JSON.parse(fs.readFileSync(new URL('../data/building-directory.json', import.meta.url), 'utf8'));
  for (const l of LANGS) assert.deepEqual(dir[l].filter((r) => r[0] === 746).map((r) => [r[1], r[3]]), [['Alaya Serviced Apartment', toa(l, NEW).slice(4)]]);
});
