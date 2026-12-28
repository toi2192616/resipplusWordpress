// Viec 72 (28/12/2026): trang danh sach goc /{lang}/{goc} trung trang Ha Noi -> canonical va hreflang la trang Ha Noi cung ngon ngu, so do trang thoi liet ke.
// Co bo loc hoac tu trang 2: nhu cu. Web that ben canh Admin gia. Chay: node --test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';

const H = 'https://propertyplus.com.vn', ROOTS = { vi: '/vi/cho-thue-can-ho', en: '/en/rental-apartment', ja: '/ja/rental-apartment' };
let site;
const admin = (q, s) => {
  const u = new URL(q.url, 'http://x'), J = (o) => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
  if (/sitemap/.test(u.pathname)) { s.writeHead(200, { 'Content-Type': 'text/xml' }); return s.end(`<urlset>${/pages/.test(u.pathname) ? Object.values(ROOTS).map((r) => `<url><loc>${H}${r}/ha-noi</loc></url>`).join('') : ''}</urlset>`); }
  if (/GetLogUrlSite/.test(u.pathname)) return J({ result: [{ alias: '/vi/cu', aliasRedirect: '/vi/moi' }] });
  if (/GetIndexProvince/.test(u.pathname)) return J({ result: { dataSelected: { id: 3, title: 'Ha Noi', metaTitle: 'Ha Noi META', content: `<p>${'Bai viet. '.repeat(40)}</p>`, description: '<p>Gioi thieu.</p>', isIndex: true, dateUpdate: '2026-12-20T10:00:00' } } });
  return J({ result: {} });
};
before(async () => {
  site = await testSite(admin, { PP_INDEX: '', PP_COPY_MB: '0' });
  const items = Array.from({ length: 80 }, (_, i) => ({ id: i + 4001, pid: i + 4001, order: i, project: `Toa ${i}`, building: '', floor: '3', dslug: 'tay-ho-district', dname: 'Tay Ho', price: 900, priceTo: 0, area: 60, beds: 1 + (i % 2), baths: 1, type: 1,
    lat: 21.05, lng: 105.82, photo: `${H}/Photos/a.jpg`, photoSmall: '', addr: '', href: `rental-apartment/ha-noi/tay-ho-district/toa/${i + 4001}` }));
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: 80, items, viFallback: {}, jaPath: {}, smPath: { vi: {}, en: {}, ja: {} } }));
  await site.start();
});
after(() => site?.close());

const one = (b, re) => re.exec(b)?.[1];
const canon = (b) => one(b, /<link rel="canonical" href="([^"]*)"/), robots = (b) => one(b, /<meta name="robots" content="([^"]*)"/);
const langs = (b) => Object.fromEntries([...b.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => [m[1], m[2]]));
const HUB = { vi: `${H}${ROOTS.vi}/ha-noi`, en: `${H}${ROOTS.en}/ha-noi`, ja: `${H}${ROOTS.ja}/ha-noi`, 'x-default': `${H}${ROOTS.en}/ha-noi` };

test('trang goc: 200, index, canonical + hreflang giong het trang Ha Noi cung ngon ngu; danh sach va duong dan dau trang con nguyen', async () => {
  for (const [l, r] of Object.entries(ROOTS)) {
    const root = await site.get(r), hub = await site.get(`${r}/ha-noi`);
    for (const x of [root, hub]) { assert.equal(x.status, 200, l); assert.equal(canon(x.body), HUB[l]); assert.deepEqual(langs(x.body), HUB); assert.match(robots(x.body), /^index, follow/); }
    assert.equal(one(root.body, /<meta property="og:url" content="([^"]*)"/), HUB[l]);
    assert.ok(root.body.includes(`data-base="${r}"`) && root.body.includes('class="plates"') && root.body.includes(`href="${r}/page/2"`), l); // van la trang tim kiem cua chinh no
    assert.ok(root.body.includes(`"item":"${H}${r}"`), l); // duong dan dau trang khong doi
  }
});
test('trang goc co bo loc hoac tu trang 2: canonical, robots nhu cu; dia chi goc co tham so quang cao van ve trang Ha Noi', async () => {
  for (const [l, r] of Object.entries(ROOTS)) {
    const f = (await site.get(`${r}?bedroom_qty=2`)).body, p2 = (await site.get(`${r}/page/2`)).body, ad = (await site.get(`${r}?utm_source=x`)).body;
    assert.equal(canon(f), H + r); assert.match(robots(f), /^noindex/); assert.deepEqual(Object.keys(langs(f)).sort(), l === 'en' ? ['en', 'x-default'] : [l]);
    assert.equal(canon(p2), `${H}${r}/page/2`); assert.match(robots(p2), /^noindex/); assert.deepEqual(langs(p2), {});
    assert.equal(canon(ad), HUB[l]);
  }
});
test('so do trang: con trang Ha Noi, het ba trang goc, cac trang them khac giu nguyen', async () => {
  const locs = [...(await site.get('/sitemaps/sitemap_pages.xml')).body.matchAll(/<loc>([^<]+)</g)].map((m) => m[1]);
  for (const [l, r] of Object.entries(ROOTS)) { assert.ok(locs.includes(HUB[l])); assert.ok(!locs.includes(H + r), l); }
  for (const p of ['/vi', '/ja', '/en/contact', '/en/our-residences', '/vi/buildings', '/vi/cho-thue-can-ho/ha-noi/ho-tay', '/en/about-us/privacy-policy-41']) assert.ok(locs.includes(H + p), p);
  assert.equal(new Set(locs).size, locs.length);
});
