// Viec 71 (28/12/2026): toa chua co anh rieng thi khung anh dau trang lay anh cac can dang trong (moi can mot anh, toi da 8). Toa co anh rieng va 9 toa doi chung
// (data/blog-homes.json "rest") khong doi. Web that ben canh Admin gia, khong mo anh nao. Chay: node --test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';
import { unitPhotos } from '../src/detail-parts.mjs';
import { restingTowers } from '../src/resting.mjs';
import { paths } from '../src/i18n.mjs';
import { ORIGIN, LOGO } from '../src/seo.mjs';

const P = 'https://app.propertyplus.com.vn/back4resi/Photos/', ROOT = { vi: 'cho-thue-can-ho', en: 'rental-apartment', ja: 'rental-apartment' };
const ALONE = 4901, OWN = 4902, ONE = 4903, NONE = 4904, SMALL = 4905, TWO = 4906, REST = 283; // REST: toa doi chung
const unit = (id, pid, o) => ({ id, pid, order: id, project: `Toa Đẹp ${pid}`, building: '', floor: '3', dslug: 'ba-dinh-district', dname: 'Ba Đình District', price: 900 + id, priceTo: 0, area: 55, beds: 1, baths: 1, type: 1,
  lat: 21.03, lng: 105.81, photo: `${P}can-${id}%20(p701)_800x600.webp`, photoSmall: `${P}can-${id}%20(p701)_400x300.webp`, addr: '', href: `rental-apartment/ha-noi/ba-dinh-district/toa-dep-${pid}/${id}`, ...o });
const items = [
  ...Array.from({ length: 10 }, (_, i) => unit(70 + i, ALONE, { floor: String(i + 2) })), // 10 can: chi lay 8
  unit(80, ALONE, { price: 100, photo: '', photoSmall: '' }), // re nhat nhung khong co anh
  unit(81, ALONE, { price: 101, photo: `${P}can-70%20(p701)_800x600.webp`, photoSmall: `${P}can-70%20(p701)_400x300.webp`, floor: '20' }), // trung anh voi can 70: anh do chi hien mot lan
  unit(90, OWN), unit(91, ONE, { beds: 0, area: 32.5, floor: '' }), unit(92, NONE, { photo: '', photoSmall: '' }), unit(93, REST),
  ...[[94, SMALL], [95, TWO], [96, TWO]].map(([id, pid]) => unit(id, pid, { photo: `${P}can%20${id}.jpg`, photoSmall: `${P}can%20${id}.jpg` })), // anh cu, khong co ban 800x600
];
let site;
const admin = (q, s) => {
  const u = new URL(q.url, 'http://x'), id = Number(u.searchParams.get('id'));
  const J = (o) => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
  if (/sitemap/.test(u.pathname)) { s.writeHead(200, { 'Content-Type': 'text/xml' }); return s.end('<urlset></urlset>'); }
  if (/GetLogUrlSite/.test(u.pathname)) return J({ result: [{ alias: '/vi/cu', aliasRedirect: '/vi/moi' }] });
  if (/Project\/Detail/.test(u.pathname)) return J({ result: { projectDetail: { projectId: id, projectName: `Toa Đẹp ${id}`, lat: 21.03, lng: 105.81, address: 'So 5 Kim Ma', photoList: id === OWN ? [{ url: `${P}mat-ngoai_800x600.webp`, alt: 'Front of the building' }] : [] },
    dataSelected: { id: 1, title: `Toa Đẹp ${id}`, content: `<p>${'Bai viet. '.repeat(40)}</p>` } } });
  if (/Blogs\/GetDetail/.test(u.pathname)) return J({ result: { data: { id, title: 'Bai thu', alias: 'bai', aliasVi: 'bai', aliasEn: 'bai', aliasJa: 'bai', content: `<p>${'Noi dung bai. '.repeat(20)}</p>`, dateCreate: '2026-12-20T09:00:00' } } });
  return J({ result: {} });
};
before(async () => {
  site = await testSite(admin, { PP_INDEX: '', PP_COPY_MB: '0' });
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: items.length, items, viFallback: {}, jaPath: {}, smPath: { vi: {}, en: {}, ja: {} } }));
  await site.start();
});
after(() => site?.close());
const page = async (l, pid) => {
  let u = `/${l}/${ROOT[l]}/ha-noi/ba-dinh-district/toa-dep-${pid}-${pid}`;
  for (let i = 0; i < 4; i++) { const r = await site.get(u); if (r.status === 200) return r.body; assert.ok(r.status >= 300 && r.status < 400, `${u}: ${r.status}`); u = r.h.get('location'); }
  throw new Error('chuyen huong vong');
};
const gal = (b) => /<section class="gal"[\s\S]*?<\/section>/.exec(b)?.[0] || '';
const imgs = (g) => [...g.matchAll(/<img src="([^"]+)" alt="([^"]*)"[^>]*>/g)].map((m) => ({ src: m[1], alt: m[2], tag: m[0] }));
const list = (g) => JSON.parse(/data-gal-data>([\s\S]*?)<\/script>/.exec(g)[1]);

test('toa khong co anh rieng: 5 o + hop xem 8 anh, moi can mot anh, khong trung; tam dau ban lon va uu tien, cac tam sau tai cham', async () => {
  for (const l of ['vi', 'en', 'ja']) {
    const g = gal(await page(l, ALONE)), im = imgs(g), all = list(g);
    assert.equal(im.length, 5, l); assert.equal(all.length, 8, l); assert.equal(new Set(all.map((x) => x.s)).size, 8, l);
    assert.match(im[0].src, /_800x600\.webp$/); assert.match(im[0].tag, /fetchpriority="high"/); assert.doesNotMatch(im[0].tag, /loading="lazy"/);
    for (const x of im.slice(1)) { assert.match(x.src, /_400x300\.webp$/); assert.match(x.tag, /loading="lazy"/); }
    assert.ok(all.every((x) => x.a === x.c && x.a)); assert.equal(new Set(all.map((x) => x.a)).size, 8, l); // moi anh mot cau rieng
    assert.doesNotMatch(all.map((x) => x.a).join(' ') + im.map((x) => x.alt).join(' '), /70[1-9]|p\d{3}|Tòa nhà|building|外観/i, l); // khong so phong, khong goi la anh toa nha
  }
  assert.match(list(gal(await page('vi', ALONE)))[0].a, /^Căn hộ 1 phòng ngủ, 55 m², tầng \d+, tại /);
  assert.match(list(gal(await page('en', ALONE)))[0].a, /^1-bedroom apartment, 55 m², floor \d+, at /);
  assert.match(list(gal(await page('ja', ALONE)))[0].a, /\d+階、55 m²の1ベッドルームのお部屋/);
});
test('mot anh thi mot o, khong nut xem them; khong anh nao thi khong co khung anh', async () => {
  const g = gal(await page('en', ONE)); assert.equal(imgs(g).length, 1); assert.ok(g.includes('gal__grid--1') && !g.includes('data-gal-open')); assert.match(imgs(g)[0].alt, /^Studio apartment, 32\.5 m², at /);
  assert.equal(gal(await page('en', NONE)), '');
});
test('mot anh can co nho: khung anh nam trong cot noi dung (gal--one); hai anh, mot anh 800 thi nhu cu', async () => {
  for (const l of ['vi', 'en', 'ja']) { const b = await page(l, SMALL); assert.match(b, /<div class="dmain">\s*<section class="gal gal--one"/); assert.equal(b.match(/data-gallery/g).length, 1); assert.match(b, /fetchpriority="high"/); }
  for (const pid of [TWO, ONE, OWN]) { const b = await page('en', pid); assert.ok(!b.includes('gal--one') && b.indexOf('<section class="gal"') < b.indexOf('class="dmain"') && b.includes('<section class="gal"'), String(pid)); }
});
test('toa co anh rieng va toa doi chung: khong lay anh can', async () => {
  const g = gal(await page('en', OWN)); assert.deepEqual(imgs(g).map((x) => [x.src, x.alt]), [[`${P}mat-ngoai_800x600.webp`, 'Front of the building']]);
  const { rest } = JSON.parse(fs.readFileSync(new URL('../data/blog-homes.json', import.meta.url), 'utf8'));
  if (restingTowers(rest).includes(REST)) assert.equal(gal(await page('en', REST)), ''); // het han giu nguyen (20/01/2027) thi toa nay nhu moi toa khac
});
test('unitPhotos: hai can cung loai, dien tich, tang van khac cau; thieu ban nho thi dung ban lon', () => {
  const u = (n) => ({ id: n, photo: `a${n}.jpg`, photoSmall: '', beds: 2, area: 80, floor: '5', project: 'X', district: 'Ba Dinh' });
  const r = unitPhotos('en', [u(1), u(2)]); assert.equal(r[0].small, 'a1.jpg'); assert.notEqual(r[0].alt, r[1].alt); assert.match(r[1].alt, /, photo 2$/);
  assert.deepEqual(unitPhotos('ja', []), []);
});
// Viec 69 muc 5: du lieu co cau truc cua trang toa.
test('JSON-LD trang toa: thieu anh rieng thi lay toi da 6 anh can dang hien; ten thanh pho theo ngon ngu; toa doi chung giu nhu cu', async () => {
  const ld = async (l, pid) => [...(await page(l, pid)).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])).find((o) => o['@type'] === 'ApartmentComplex');
  for (const [l, city] of [['vi', 'Hà Nội'], ['en', 'Hanoi'], ['ja', 'ハノイ']]) {
    const o = await ld(l, ALONE); assert.equal(o.address.addressLocality, city);
    assert.equal(o.image.length, 6); assert.ok(o.image.every((u) => /can-\d+.*_800x600\.webp$/.test(u)));
  }
  assert.deepEqual((await ld('en', OWN)).image, [`${P}mat-ngoai_800x600.webp`]);
  const { rest } = JSON.parse(fs.readFileSync(new URL('../data/blog-homes.json', import.meta.url), 'utf8'));
  if (restingTowers(rest).includes(REST)) { const o = await ld('en', REST); assert.equal(o.address.addressLocality, 'Hà Nội'); assert.deepEqual(o.image, []); }
});
test('JSON-LD bai viet: tac gia va nha xuat ban ghi du ten, link, logo', async () => {
  for (const l of ['vi', 'en', 'ja']) {
    const b = (await site.get(`/${l}/blog/bai-5`)).body, o = [...b.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])).find((x) => x['@type'] === 'BlogPosting');
    for (const k of ['author', 'publisher']) { assert.equal(o[k]['@type'], 'Organization'); assert.match(o[k]['@id'], /\/#organization$/); assert.equal(o[k].name, 'Property Plus'); assert.match(o[k].url, /^https:.*\/$/); }
    assert.equal(o.publisher.logo.url, LOGO); assert.equal(o.author.logo, undefined);
  }
});
// Viec 84: logo.png tung duoc khai ma khong co tep (404). Moi anh cua chinh web trong JSON-LD phai mo duoc; logo du co cho Google (112 x 112).
test('JSON-LD: moi dia chi anh cua chinh web (logo, image) deu co tep trong public', async () => {
  const KEYS = ['logo', 'image', 'photo', 'thumbnailUrl', 'contentUrl'], seen = new Map();
  const urls = (x) => (typeof x === 'string' ? [x] : Array.isArray(x) ? x.flatMap(urls) : x ? urls(x.url || x.contentUrl) : []);
  const walk = (o, at) => { if (!o || typeof o !== 'object') return; for (const [k, v] of Object.entries(o)) { if (KEYS.includes(k)) for (const u of urls(v)) if (!/^https?:/.test(u) || u.startsWith(ORIGIN + '/')) seen.set(u, [...(seen.get(u) || []), `${k} ${at}`]); walk(v, at); } };
  const read = (b, at) => { const l = [...b.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]; assert.ok(l.length, at); for (const m of l) walk(JSON.parse(m[1]), at); };
  for (const l of ['vi', 'en', 'ja']) {
    const p = paths(l);
    for (const u of [p.home, p.about, p.contact, p.ours, p.list, p.blogs, `/${l}/blog/bai-5`]) { const r = await site.get(u); assert.equal(r.status, 200, u); read(r.body, u); }
    for (const pid of [ALONE, OWN]) read(await page(l, pid), `${l} ${pid}`);
  }
  for (const [u, at] of seen) {
    assert.ok(u.startsWith(ORIGIN + '/assets/'), `${u}: ${at}`); const rel = u.slice(ORIGIN.length).split('?')[0];
    assert.ok(fs.existsSync(new URL(`../public/${rel.slice('/assets/'.length)}`, import.meta.url)), `khong co tep ${u}: ${at}`);
    const r = await site.get(rel); assert.equal(r.status, 200, u); assert.match(r.h.get('content-type'), /^image\//);
  }
  assert.equal(seen.get(LOGO).length, 15); // 4 trang co nut cong ty + bai viet, ba thu tieng
  const png = fs.readFileSync(new URL('../public' + LOGO.slice((ORIGIN + '/assets').length), import.meta.url)); assert.ok(png.readUInt32BE(16) >= 112 && png.readUInt32BE(20) >= 112);
});
