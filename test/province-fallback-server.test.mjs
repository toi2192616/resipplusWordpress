// Trang tinh khi Admin khong tra ban ghi (viec 28, 23/12/2026): hien ban du phong cua goi web, /healthz van bao thieu, ban du phong khong vao kho ban luu.
// Web that ben canh Admin gia, co ban luu tren dia. Chay: node --test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { testSite } from '../tools/test-site.mjs';
import { adminProvince, provinceFallback } from '../src/province-fallback.mjs';

const FB = JSON.parse(fs.readFileSync(new URL('../data/province-fallback.json', import.meta.url), 'utf8'))['ha-noi'];
const HUB = { vi: '/vi/cho-thue-can-ho/ha-noi', en: '/en/rental-apartment/ha-noi', ja: '/ja/rental-apartment/ha-noi' };
const H1 = { vi: 'Cho thuê căn hộ Hà Nội', en: 'Apartments for rent in Hanoi', ja: 'ハノイの賃貸アパート' }; // mac dinh trong ma
const un = (s) => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');

let mode = 'error', site;
const RECORD = { id: 9, title: 'Tieu de Admin', metaTitle: 'Meta Admin', metaDescription: 'Mo ta Admin dai vua du de dung lam the mo ta cua trang tinh.', content: `<h2>Muc Admin</h2><p>${'Bai Admin. '.repeat(40)}</p>` };
const unit = (id) => ({ id, pid: id, order: id, project: `Toa ${id}`, building: '', floor: '3', dslug: 'ba-dinh-district', dname: 'Ba Đình District', price: 900, priceTo: 0, area: 60, beds: 1, baths: 1, type: 1, lat: 21.03, lng: 105.81, photo: '', photoSmall: '', addr: '', href: `rental-apartment/ha-noi/ba-dinh-district/toa-${id}/${id}` });
const admin = (q, s) => {
  const u = new URL(q.url, 'http://x'), J = (o) => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
  if (/GetIndexProvince/.test(u.pathname)) {
    if (mode === 'ok') return J({ result: { dataSelected: RECORD, filter: null } });
    if (mode === 'empty') return J({ result: { dataSelected: null } });
    if (mode === '500') { s.writeHead(500); s.end('x'); return; }
    s.writeHead(301, { Location: '/Error' }); s.end(); return; // dung nhu Admin that sang 23/12
  }
  return J({ result: /GetLogUrlSite/.test(u.pathname) ? [] : {} });
};
const seed = () => { const items = Array.from({ length: 30 }, (_, i) => unit(i + 1)); fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: 30, items, viFallback: {}, jaPath: {}, smPath: { vi: {}, en: {}, ja: {} } })); };
const restart = async (m) => { await site.stop(); mode = m; seed(); await site.start(); };
before(async () => { site = await testSite(admin, { PP_INDEX: '', PP_COPY_WAIT_MS: '20' }); seed(); await site.start(); });
after(() => site?.close());

const read = async (p) => {
  const r = await site.get(p), one = (re) => un(re.exec(r.body)?.[1] || '');
  return { ...r, title: one(/<title>([^<]*)/), desc: one(/<meta name="description" content="([^"]*)/), h1: one(/<h1[^>]*>([^<]*)/), robots: one(/name="robots" content="([^"]*)/), canonical: one(/rel="canonical" href="([^"]*)/) };
};
// noi dung cac ban luu tren dia, sau khi moi thu da ghi xong
const copies = async () => {
  do await new Promise((r) => setTimeout(r, 60)); while ((await site.health()).diskCopies.pending);
  const d = path.join(site.data, 'api-copy');
  return fs.existsSync(d) ? fs.readdirSync(d).filter((f) => f.endsWith('.gz')).map((f) => zlib.gunzipSync(fs.readFileSync(path.join(d, f))).toString('utf8')) : [];
};

test('du lieu du phong: du 3 ngon ngu, du truong, khong co title (H1 giu mac dinh); tinh / ngon ngu la -> null', () => {
  for (const l of ['vi', 'en', 'ja']) { const x = provinceFallback('ha-noi', l); assert.deepEqual(x, FB[l]); assert.ok(x.metaTitle && x.metaDescription && x.subTitle && x.content.length > 3000); assert.equal('title' in x, false); }
  for (const [p, l] of [['da-nang', 'vi'], ['ha-noi', 'zh'], ['constructor', 'vi'], ['', 'vi']]) assert.equal(provinceFallback(p, l), null);
  assert.equal(adminProvince(null), false); assert.equal(adminProvince({ id: 1, title: ' ', content: null }), false);
  assert.equal(adminProvince({ title: 'x' }), true); assert.equal(adminProvince({ isIndex: false }), true); // Admin co y tat index: ton trong
});

for (const m of ['error', 'empty', '500']) test(`Admin ${m}, chua co ban luu: ba trang co tieu de, mo ta, bai viet du phong; /healthz van bao thieu`, async () => {
  await restart(m);
  for (const l of ['vi', 'en', 'ja']) {
    const r = await read(HUB[l]);
    assert.equal(r.status, 200, l); assert.equal(r.title, FB[l].metaTitle); assert.equal(r.h1, H1[l]); assert.match(r.robots, /^index, follow/); assert.ok(r.canonical.endsWith(HUB[l]));
    assert.ok(r.desc.startsWith(FB[l].metaDescription.slice(0, 60)), r.desc);
    const first = /<h2[^>]*>([^<]*)<\/h2>/.exec(FB[l].content)[1]; assert.ok(r.body.includes(`>${first}</h3>`), `${l}: bai viet`); assert.match(r.body, /class="toc/);
  }
  const h = (await site.health()).provinceTitle; assert.deepEqual(h, { default: ['vi', 'en', 'ja'], fallback: ['vi', 'en', 'ja'], unseen: [] });
  assert.deepEqual(await copies(), []); // ban du phong khong vao kho ban luu
});

test('/page/N va trang co bo loc theo quy tac cu', async () => {
  const p2 = await read(`${HUB.vi}/page/2`), f = await read(`${HUB.vi}?bedroom_qty=1`);
  assert.equal(p2.status, 200); assert.equal(p2.title, `${FB.vi.metaTitle} – Trang 2`); assert.match(p2.desc, /[Tt]rang 2/); assert.ok(p2.canonical.endsWith('/page/2'));
  assert.equal(f.status, 200); assert.match(f.robots, /noindex/);
});

test('tinh khac khong dung ban du phong Ha Noi', async () => {
  const r = await read('/vi/cho-thue-can-ho/da-nang'); assert.ok(!r.body.includes(FB.vi.metaTitle));
});

test('Admin tra du lieu lai: dung ban ghi Admin, khong con chu nao cua ban du phong, /healthz sach', async () => {
  await restart('error'); await read(HUB.vi); mode = 'ok'; await site.jump(31 * 60_000);
  for (const l of ['vi', 'en', 'ja']) {
    let r; for (let i = 0; i < 2; i++) r = await read(HUB[l]);
    assert.equal(r.title, 'Meta Admin'); assert.equal(r.h1, 'Tieu de Admin'); assert.match(r.body, /Muc Admin/);
    assert.ok(!r.body.includes(FB[l].metaDescription) && !r.body.includes(/<h2[^>]*>([^<]*)<\/h2>/.exec(FB[l].content)[1]));
  }
  assert.deepEqual((await site.health()).provinceTitle, { default: [], fallback: [], unseen: [] });
  const saved = await copies(); assert.equal(saved.length, 3); assert.ok(saved.every((x) => x.includes('Meta Admin'))); // chi ban ghi Admin
});

test('Admin loi lai sau khi da co ban luu: dung ban luu cua Admin, khong dung ban du phong', async () => {
  await restart('error');
  const r = await read(HUB.vi); assert.equal(r.title, 'Meta Admin'); assert.match(r.body, /Muc Admin/);
  const h = await site.health(); assert.deepEqual(h.provinceTitle, { default: [], fallback: [], unseen: ['en', 'ja'] }); assert.ok(h.diskCopies.used > 0);
});
