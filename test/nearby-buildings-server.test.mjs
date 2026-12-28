// Viec 70A (28/12/2026): khoi "Toa nha gan day" cuoi trang toa. Web that ben canh Admin gia, khong mo anh nao. Chay: node --test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';
import { restingTowers } from '../src/resting.mjs';

const P = 'https://app.propertyplus.com.vn/back4resi/Photos/', ROOT = { vi: 'cho-thue-can-ho', en: 'rental-apartment', ja: 'rental-apartment' }, KM = 1 / 111.195; // 1 km theo vi do
const REST = 283, OFF = 4950, LAT = 21.03, LNG = 105.81;
const unit = (id, pid, km, o) => ({ id, pid, order: id, project: `Toa Đẹp ${pid}`, building: '', floor: '3', dslug: 'ba-dinh-district', dname: 'Ba Đình District', price: 900, priceTo: 0, area: 55, beds: 1, baths: 1, type: 1,
  lat: LAT + km * KM, lng: LNG, photo: `${P}can-${id}%20(p701)_800x600.webp`, photoSmall: `${P}can-${id}%20(p701)_400x300.webp`, addr: '', href: `rental-apartment/ha-noi/ba-dinh-district/toa-dep-${pid}/${id}`, ...o });
const HUB = 4900, FAR = 4970, LONE = 4980;
const items = [
  unit(1, HUB, 0), unit(2, REST, 0.05), unit(3, OFF, 0.06),
  unit(10, 4901, 0.9), unit(11, 4902, 0.02, { price: 1200 }), unit(12, 4902, 0.02, { price: 700, beds: 2, photo: '', photoSmall: '' }), unit(13, 4903, 0.3, { photo: '', photoSmall: '' }), unit(14, 4904, 0.4, { price: 0 }),
  unit(15, 4905, 0.5), unit(16, 4906, 0.6), unit(17, 4907, 1.2), unit(18, 4908, 1.45), // 4907, 4908: thu 7, 8 -> khong hien o HUB
  unit(20, FAR, -20), unit(21, 4971, -20.4), unit(22, 4972, -22.5), // chi mot toa trong 1,5 km -> noi 3 km
  unit(30, LONE, 20), unit(31, 4981, 21), // trong 3 km cung chi co mot toa -> khong khoi
];
let site;
const admin = (q, s) => {
  const u = new URL(q.url, 'http://x'), id = Number(u.searchParams.get('id'));
  const J = (o) => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
  if (/sitemap/.test(u.pathname)) { s.writeHead(200, { 'Content-Type': 'text/xml' }); return s.end('<urlset></urlset>'); }
  if (/GetLogUrlSite/.test(u.pathname)) return J({ result: [{ alias: '/vi/cu', aliasRedirect: '/vi/moi' }] });
  const it = items.find((x) => x.pid === id);
  if (/Project\/Detail/.test(u.pathname)) return J({ result: { projectDetail: { projectId: id, projectName: `Toa Đẹp ${id}`, lat: it?.lat, lng: it?.lng, address: 'So 5 Kim Ma', photoList: [] }, dataSelected: { id: 1, title: `Toa Đẹp ${id}`, content: `<p>${'Bai viet. '.repeat(40)}</p>` } } });
  return J({ result: {} });
};
before(async () => {
  site = await testSite(admin, { PP_INDEX: '', PP_COPY_MB: '0' });
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: items.length, items, viFallback: {}, jaPath: { 4902: 'rental-apartment/ha-noi/ba-dinh-district/toa-nhat-4902' }, smPath: { vi: {}, en: {}, ja: {} } }));
  fs.writeFileSync(path.join(site.data, 'project-robots.json'), JSON.stringify({ [`off:${OFF}`]: { n: 1, t: Date.now() }, 'en:4906': { n: 1, t: Date.now() } }));
  fs.writeFileSync(path.join(site.data, 'our-units.json'), JSON.stringify({ at: Date.now(), units: {}, pids: [4901] })); // toa 4901: "Du an cua chung toi"
  await site.start();
});
after(() => site?.close());
const page = async (l, pid, q = '') => {
  let u = `/${l}/${ROOT[l]}/ha-noi/ba-dinh-district/toa-dep-${pid}-${pid}${q}`;
  for (let i = 0; i < 4; i++) { const r = await site.get(u); if (r.status === 200) return r.body; assert.ok(r.status >= 300 && r.status < 400, `${u}: ${r.status}`); u = r.h.get('location'); }
  throw new Error('chuyen huong vong');
};
const block = (b) => /<section class="dsec nearb"[\s\S]*?<\/section>/.exec(b)?.[0] || '';
const links = (s) => [...s.matchAll(/<a class="nearb__t" href="([^"]+)">([^<]*)<\/a>/g)].map((m) => ({ href: m[1], text: m[2], pid: Number(/-(\d+)$/.exec(m[1])[1]) }));
const resting = restingTowers(JSON.parse(fs.readFileSync(new URL('../data/blog-homes.json', import.meta.url), 'utf8')).rest).includes(REST); // het han giu nguyen (20/01/2027) thi toa nay nhu moi toa khac

test('toi da 6 toa gan nhat, link co san trong HTML, dung ngon ngu, mo thang 200; bo toa dang xem, toa noindex, toa doi chung', async () => {
  const want = { en: [4902, 4903, 4904, 4905, 4901, 4907], ja: [4902, 4903, 4904, 4905, 4906, 4901] };
  for (const l of ['en', 'ja']) {
    const s = block(await page(l, HUB)), a = links(s);
    if (resting) assert.deepEqual(a.map((x) => x.pid), want[l], l);
    assert.equal(a.length, 6); assert.ok(a.every((x) => x.pid !== HUB && x.pid !== OFF && x.href.startsWith(`/${l}/`)), l);
    for (const x of a) { assert.match(x.text, /^Toa Dep \d+$/); const r = await site.get(x.href); assert.equal(r.status, 200, x.href); } // khong link nao bi chuyen huong; chu cua link = ten toa
  }
  assert.match(links(block(await page('ja', HUB))).find((x) => x.pid === 4902).href, /\/toa-nhat-4902$/); // ban Nhat: dia chi rieng cua ban Nhat
});
test('chu tren the: khoang cach, so can, gia tu; toa khong gia, toa khong anh; anh tai cham; khong so phong', async () => {
  const s = block(await page('en', HUB)), li = Object.fromEntries([...s.matchAll(/<li>[\s\S]*?<\/li>/g)].map((m) => [/-(\d+)">/.exec(m[0])[1], m[0]]));
  assert.match(s, /<h2[^>]*>Nearby buildings with homes available<\/h2>/); assert.match(s, /Buildings within 1\.5 km, measured in a straight line\./);
  assert.match(li[4902], /20 m · 2 homes available/); assert.match(li[4902], /from \$700<small>\/month/); assert.match(li[4902], /<img [^>]*loading="lazy"/);
  assert.match(li[4905], /1 home available/); assert.match(li[4905], />\$900<small>/);
  assert.match(li[4904], /Price on request/); assert.ok(!li[4903].includes('<img'));
  assert.ok([...s.matchAll(/<img [^>]*>/g)].every((m) => /loading="lazy"/.test(m[0]))); assert.doesNotMatch(s.replace(/(src|href)="[^"]*"/g, ''), /701/);
  const ja = block(await page('ja', HUB)); assert.match(ja, /空室のある近隣の建物/); assert.match(ja, /空室2件/); assert.match(ja, /\$700〜<small>\/月/); assert.match(ja, /1\.5km以内の建物です。/);
});
test('vi tri: sau bai viet, truoc cau hoi va form', async () => {
  const b = await page('en', HUB), at = (x) => b.indexOf(x);
  assert.ok(at('id="s-art"') > 0 && at('id="s-art"') < at('id="s-nearb"')); assert.ok(at('id="s-nearb"') < at('dsec--view'));
});
test('it hon 2 toa trong 1,5 km thi noi toi 3 km; van khong du, toa doi chung, che do ?pp=1 thi khong co khoi', async () => {
  const s = block(await page('en', FAR)); assert.deepEqual(links(s).map((x) => x.pid), [4971, 4972]); assert.match(s, /Buildings within 3 km/); assert.match(block(await page('ja', FAR)), /3km以内の建物です。/);
  assert.equal(block(await page('en', LONE)), ''); 
  const own = await page('en', 4901, '?pp=1'); assert.match(own, /Property Plus homes/); assert.equal(block(own), ''); assert.notEqual(block(await page('en', 4901)), '');
  if (resting) assert.equal(block(await page('en', REST)), '');
});
