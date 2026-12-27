// Khoi "can dang trong o khu nay" trong bai blog (viec 49). Phan cuoi chay web that ben canh Admin gia. Chay: node --test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';

process.env.PP_INDEX = '0'; // tien trinh thu khong doc chi muc that, khong quet Admin that
const { pickHomes, sectionEnd, linkedTowers, restingTowers, blockPlace, readTable, LIVE } = await import('../src/blog-homes.mjs');
const PAGES = JSON.parse(fs.readFileSync(new URL('../data/area-pages.json', import.meta.url), 'utf8')).pages;

const u = (id, pid, beds, o = {}) => ({ id, pid, beds, order: id, photo: 'x.jpg', price: 900, area: 60, ...o });
const ids = (list) => list.map((x) => x.id);

test('chon can: moi co mot can, moi toa mot can; toa co link trong bai truoc, roi can moi nhat; thieu co thi bu; khong du 3 -> khong hien', () => {
  const list = [u(5, 50, 3), u(1, 10, 1), u(2, 20, 2), u(3, 10, 2), u(4, 40, 3), u(6, 60, 1)];
  assert.deepEqual(ids(pickHomes(list)), [1, 2, 4]);
  assert.deepEqual(ids(pickHomes(list, { linked: new Set([60, 50]) })), [6, 2, 5]);
  assert.deepEqual(ids(pickHomes(list, { skip: [40, 10] })), [6, 2, 5]);
  assert.deepEqual(ids(pickHomes([u(1, 10, 1), u(2, 20, 1), u(3, 30, 1), u(4, 10, 2)])), [1, 2, 3]);
  assert.deepEqual(pickHomes([u(1, 10, 1), u(2, 20, 2), u(3, 20, 3)]), []); // chi hai toa
  assert.deepEqual(pickHomes([u(1, 10, 1), u(2, 20, 2), u(3, 30, 3, { photo: '' })]), []);
  assert.deepEqual(pickHomes([u(1, 10, 1), u(2, 20, 2), u(3, 30, 3, { price: 0 })]), []);
  assert.deepEqual(pickHomes([]), []);
});

test('cho chen cua cach A: sau muc dau tien co link sang hai toa khac nhau, theo cap tieu de cao nhat; khong co -> -1', () => {
  const a = (l, n) => `<a href="/${l}/rental-apartment/ha-noi/ba-dinh-district/toa-${n}">x</a>`;
  const s = `<p>mo dau ${a('en', 1)}${a('en', 2)}</p><h2 id="a">A</h2>${a('en', 3)}${a('en', 3)}<h2>B</h2><h3>B1</h3>${a('en', 4)}<h3>B2</h3>${a('en', 5)}<h2>C</h2>${a('en', 6)}${a('en', 7)}`;
  assert.equal(s.slice(sectionEnd(s)).startsWith('<h2>C'), true); // muc A chi co mot toa (link hai lan); B gom ca B1, B2
  const last = `<h3>A</h3>${a('ja', 1)}${a('ja', 2)}`; assert.equal(sectionEnd(last), last.length);
  assert.equal(sectionEnd(`<h2>A</h2>${a('vi', 1)}`), -1); assert.equal(sectionEnd('<p>khong co tieu de</p>'), -1); assert.equal(sectionEnd(''), -1);
  assert.deepEqual([...linkedTowers('<a href="/vi/cho-thue-can-ho/ha-noi/quan-ba-dinh/toa-a-12">a</a><a href="/vi/cho-thue-can-ho/ha-noi/quan-ba-dinh/toa-a/99">can</a><a href="/vi/blog/bai-7">b</a>')], [12]);
});

test('9 toa tam khong lay can: het ngay 20/01/2027 gio Ha Noi thi thoi', () => {
  const { rest } = readTable();
  assert.deepEqual(rest.pids, [1, 3, 32, 35, 80, 280, 283, 742, 927]);
  assert.equal(restingTowers(rest, Date.parse('2027-01-20T23:59:00+07:00')).length, 9);
  assert.equal(restingTowers(rest, Date.parse('2027-01-21T00:00:00+07:00')).length, 0);
  assert.deepEqual(restingTowers(null), []);
});

test('?khoi= chi co tac dung tren may local: production hoac dia chi khac -> theo LIVE', () => {
  const at = (host, q, o) => blockPlace({ headers: { host } }, new URL('http://x/en/blog/a-1' + q), o);
  assert.equal(LIVE, 'a'); // Loi chon 26/12/2026
  assert.equal(at('localhost:3201', '?khoi=a', { prod: false }), 'a'); assert.equal(at('127.0.0.1:3201', '?khoi=b', { prod: false }), 'b');
  assert.equal(at('localhost:3201', '?khoi=0', { prod: false }), '');
  for (const q of ['', '?khoi=', '?khoi=c', '?khoi=B']) assert.equal(at('localhost:3201', q, { prod: false }), 'a', q);
  for (const q of ['?khoi=b', '?khoi=0']) {
    assert.equal(at('localhost:3201', q, { prod: true }), 'a'); assert.equal(at('propertyplus.com.vn', q, { prod: true }), 'a');
    assert.equal(at('propertyplus.com.vn', q, { prod: false }), 'a'); assert.equal(at('localhost.example.com', q, { prod: false }), 'a');
  }
  assert.equal(at('propertyplus.com.vn', '?khoi=a', { prod: true, live: '' }), '');
});

test('bang bai -> khu: moi khu nho co trong area-pages.json; tep hong -> bang rong', () => {
  const { posts } = readTable();
  assert.equal(Object.keys(posts).length, 19); // 11 bai cua viec 49, 8 bai cua viec 50
  for (const [id, x] of Object.entries(posts)) {
    assert.equal(Object.keys(x).length, 1, id); // moi bai dung mot kieu khu
    assert.ok(x.area ? PAGES.some((p) => p.id === x.area && p.kind === 'area') : x.type ? PAGES.some((p) => p.id === x.type && p.kind === 'type') : x.province ? x.province === 'ha-noi' : /-district$/.test(x.district), id);
  }
  assert.deepEqual(readTable('khong-co.json'), { posts: {}, rest: null });
});

// ---- Web that ----
const AT = { daotan: [21.032, 105.81, 'ba-dinh-district', 'Ba Đình District'], ntl: [21.02, 105.76, 'nam-tu-liem-district', 'Nam Từ Liêm District'], tayho: [21.065, 105.825, 'tay-ho-district', 'Tây Hồ District'] };
let nextId = 5000; const items = [];
const add = (pid, at, beds, o = {}) => { const [lat, lng, dslug, dname] = AT[at], id = nextId++; items.push({ id, pid, order: id, project: `Tòa ${pid}`, building: 'B9', floor: '27', dslug, dname, price: 900, priceTo: 0, area: 60, beds, baths: 1, type: 1, lat, lng, photo: `https://back4resi.propertyplus.com.vn/Files/${id}.jpg`, photoSmall: '', addr: '', href: `rental-apartment/ha-noi/${dslug}/toa-${pid}-${id}`, ...o }); return id; };
add(1, 'daotan', 1); add(3, 'daotan', 2); // hai toa tam khong lay
const D = [add(11, 'daotan', 1), add(12, 'daotan', 2), add(13, 'daotan', 3)], near = add(14, 'daotan', 2);
add(21, 'ntl', 1); add(22, 'ntl', 2); // Nam Tu Liem chi hai toa -> khong du 3
const T = [add(41, 'tayho', 1), add(42, 'tayho', 2), add(43, 'tayho', 3, { type: 2, order: 0 })]; // can chung cu, moi nhat ca Ha Noi
add(51, 'ntl', 1, { dslug: '', dname: '' }); // chua ghi quan: khong co link nen khong lay, nhung trang Ha Noi van dem
const ROOT = { vi: 'cho-thue-can-ho', en: 'rental-apartment', ja: 'rental-apartment' }, DS = { vi: 'quan-ba-dinh', en: 'ba-dinh-district', ja: 'ba-dinh-district' };
const tower = (l, n) => `<a href="/${l}/${ROOT[l]}/ha-noi/${DS[l]}/toa-${n}-${n}">toa ${n}</a>`;
const article = (l, id) => (id === 229 ? `<h2>Mot</h2><p>khong co link toa nha</p><h2>Hai</h2><p>chu</p>`
  : `<p>Mo dau</p><h2>Mot</h2><p>chu</p><h2>Hai</h2><p>${tower(l, 14)} ${tower(l, 99)}</p><h2>Ba</h2><p>cuoi</p>`);
let site;
const admin = (q, s) => {
  const x = new URL(q.url, 'http://x'), id = Number(x.searchParams.get('id')), l = (/^\/(vi|en|ja)\//.exec(x.pathname) || [])[1];
  const J = (o) => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
  if (/Blogs\/GetDetail/.test(x.pathname)) return J({ result: { data: { id, title: `Bai ${id}`, aliasVi: `bai-${id}`, aliasEn: `bai-${id}`, aliasJa: `bai-${id}`, content: article(l, id), isIndex: true }, listLQ: [] } });
  if (/HeaderInvokeAsync/.test(x.pathname)) return J({ result: { dataLists: [{ id: 7, alias: DS[l], subTitle: 'Ba Dinh' }, { id: 8, alias: l === 'vi' ? 'quan-nam-tu-liem' : 'nam-tu-liem-district', subTitle: 'Nam Tu Liem' }, { id: 9, alias: l === 'vi' ? 'quan-tay-ho' : 'tay-ho-district', subTitle: 'Tay Ho' }] } });
  return J({ result: /GetLogUrlSite/.test(x.pathname) ? [] : {} });
};
// Danh ba nhu that: ten quan ba thu tieng.
const NAMES = [[11, 'Quận Ba Đình', 'Ba Dinh District', 'バーディン区', 'quan-ba-dinh', 'ba-dinh-district'], [41, 'Quận Tây Hồ', 'Tay Ho District', 'タイホー区', 'quan-tay-ho', 'tay-ho-district']];
const DIRECTORY = { vi: NAMES.map(([id, v, , , s]) => [id, `Tòa ${id}`, v, `${ROOT.vi}/ha-noi/${s}/toa-${id}`]), en: NAMES.map(([id, , e, , , s]) => [id, `Tòa ${id}`, e, `${ROOT.en}/ha-noi/${s}/toa-${id}`]), ja: NAMES.map(([id, , , j, , s]) => [id, `Tòa ${id}`, j, `${ROOT.ja}/ha-noi/${s}/toa-${id}`]) };
const BUILT = Date.parse('2026-12-25T18:30:00Z'); // 26/12 gio Ha Noi
before(async () => {
  site = await testSite(admin, { PP_INDEX: '', PP_INDEX_TTL: '9999999', NODE_ENV: '' });
  const viFallback = Object.fromEntries(items.map((x) => [x.pid, `cho-thue-can-ho/ha-noi/quan-ba-dinh/toa-${x.pid}/${x.id}`]));
  fs.writeFileSync(path.join(site.data, 'building-directory.json'), JSON.stringify(DIRECTORY));
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: BUILT, total: items.length, items, viFallback, jaPath: { 1: 'x' }, smPath: { vi: {}, en: {}, ja: {} } }));
  await site.start();
});
after(() => site?.close());

const blockOf = (h) => /<section class="bhome[\s\S]*?<\/section>/.exec(h)?.[0] || '';
const page = async (l, id, q = '') => { const r = await site.get(`/${l}/blog/bai-${id}-${id}${q}`); assert.equal(r.status, 200, `${l} ${id} ${q}`); return r.body; };

test('hai vi tri, ba ngon ngu: A nam giua hai muc, B truoc danh sach khu; ba can dung thu tu, bo toa tam nghi, uu tien toa co link trong bai', async () => {
  for (const l of ['vi', 'en', 'ja']) {
    const a = await page(l, 109, '?khoi=a'), b = await page(l, 109, '?khoi=b'), A = blockOf(a), B = blockOf(b);
    assert.match(A, /bhome--in/); assert.match(B, /bhome--end/); assert.equal(A.replace('bhome--in', 'bhome--end'), B);
    assert.match(a.slice(a.indexOf(A) + A.length), /^\s*<h2[^>]*>Ba</); assert.ok(b.indexOf(B) > b.indexOf('cuoi</p>'));
    assert.equal((a.match(/class="bhome /g) || []).length, 1);
    const unit = [...A.matchAll(/<li><a href="([^"]+)"/g)].map((m) => Number(/(\d+)$/.exec(m[1])[1]));
    assert.deepEqual(unit, [D[0], near, D[2]], l);
    assert.ok(A.includes(PAGES.find((x) => x.id === 1198).alias[l]), l); assert.ok(A.includes({ vi: '26/12/2026', en: '26 December 2026', ja: '2026年12月26日' }[l]), l);
    assert.match(A, l === 'ja' ? /id="bh-line" href="https:\/\/(?:line\.me|lin\.ee|page\.line\.me)/ : new RegExp(`id="bh-contact" href="/${l}/`)); assert.match(A, /id="bh-tel" href="tel:\+84\d+"/);
    assert.doesNotMatch(A, /<script|<h\d/); assert.doesNotMatch(A.replace(/<noscript>.*?<\/noscript>|\ssrc="data:[^"]*"/g, ''), /B9|\b27\b/); // khong so tang, ten khoi, khong them tieu de vao muc luc
    assert.equal(/Tòa/.test(A), l === 'vi'); // EN / JA: ten toa bo dau
  }
});

test('mac dinh la cach A; bai ngoai bang giu nguyen; bai khong co muc hop -> cuoi bai; khu khong du 3 can -> khong hien', async () => {
  const plain = await page('en', 109, '?khoi=0');
  assert.equal(plain.includes('bhome'), false); assert.equal(await page('en', 109), await page('en', 109, '?khoi=a'));
  // Bo khoi ra thi trang (ca the head: tieu de, mo ta, canonical, anh chia se) y nhu luc khong co khoi; chi them dong CSS cho anh tai cham khi tat JS.
  const bare = (h) => h.replace(blockOf(h) || '\0', '').replace(/<noscript><style>img\[data-pp-src\][^<]*<\/style><\/noscript>/, '').replace(/\s+/g, ' ');
  for (const k of ['a', 'b']) assert.equal(bare(await page('en', 109, '?khoi=' + k)), bare(plain), k);
  assert.match(blockOf(await page('en', 229, '?khoi=a')), /bhome--end/);
  assert.equal(blockOf(await page('en', 106, '?khoi=a')), ''); assert.equal(blockOf(await page('en', 555, '?khoi=a')), '');
});

// Viec 50: hai kieu khu moi, ca Ha Noi (99, 107, 111, 236) va loai can (217); 66, 226, 283 dung kieu cu.
test('ca Ha Noi va loai can: tieu de, so can, link ve dung trang; ghi them quan sau ten toa; loai can khong lan can chung cu', async () => {
  const text = (h) => h.replace(/<noscript>[\s\S]*?<\/noscript>|<[^>]+>/g, '').replace(/&nbsp;|\u00a0/g, ' '), all = items.length, serviced = items.filter((x) => x.type === 1).length;
  const want = {
    99: { vi: ['Căn đang trống ở Hà Nội', `Xem cả ${all} căn ở Hà Nội`], en: ['Homes available now in Hanoi', `See all ${all} homes in Hanoi`], ja: ['ハノイの空室', `ハノイの空室をすべて見る（${all}件）`] },
    217: { vi: ['Căn hộ dịch vụ đang trống ở Hà Nội', `Xem cả ${serviced} căn hộ dịch vụ ở Hà Nội`], en: ['Serviced apartments available now in Hanoi', `See all ${serviced} serviced apartments in Hanoi`], ja: ['ハノイのサービスアパートの空室', `ハノイのサービスアパートの空室をすべて見る（${serviced}件）`] },
  };
  for (const [id, by] of Object.entries(want)) for (const l of ['vi', 'en', 'ja']) {
    const b = blockOf(await page(l, Number(id))), at = `${l} ${id}`, [title, more] = by[l];
    assert.equal(text(/<p class="bhome__h"[^>]*>([\s\S]*?)<\/p>/.exec(b)[1]), title, at);
    const [, href, label] = /<p class="bhome__all"><a href="([^"]+)">([\s\S]*?)<\/a>/.exec(b);
    assert.equal(text(label).trim(), more, at);
    assert.equal(href, `/${l}/${ROOT[l]}/ha-noi${id === '217' ? '/' + PAGES.find((x) => x.id === 1347).alias[l] : ''}`, at);
    const unit = [...b.matchAll(/<li><a href="([^"]+)"/g)].map((m) => Number(/(\d+)$/.exec(m[1])[1]));
    assert.deepEqual(unit, [D[0], near, id === '217' ? D[2] : T[2]], at);
    assert.ok(text(b).includes({ vi: 'Tòa 11, quận Ba Đình', en: 'Toa 11, Ba Dinh', ja: 'Toa 11（バーディン区）' }[l]), at);
    assert.doesNotMatch(b, /このエリア|undefined|null/, at);
  }
  assert.doesNotMatch(text(blockOf(await page('en', 109))), /Toa 11, /); // khu nho: khong ghi quan
});

test('8 bai cua viec 50 co khoi o ca ba thu tieng, khong lay 9 toa tam nghi, link can deu co trong chi muc', async () => {
  const known = new Map(items.map((x) => [x.id, x]));
  for (const id of [66, 99, 107, 111, 217, 226, 236, 283]) for (const l of ['vi', 'en', 'ja']) {
    const unit = [...blockOf(await page(l, id)).matchAll(/<li><a href="([^"]+)"/g)].map((m) => known.get(Number(/(\d+)$/.exec(m[1])[1])));
    assert.equal(unit.filter(Boolean).length, 3, `${l} ${id}`);
    assert.ok(unit.every((x) => ![1, 3].includes(x.pid)), `${l} ${id}`);
    if (id === 66) assert.deepEqual(unit.map((x) => x.id), T, l);
  }
});

// Viec 51: khoi quan cuoi moi bai co them nut ca Ha Noi dung dau, so can bang ca chi muc; bai khong co khoi can trong cung co.
test('khoi quan cuoi bai: nut ca Ha Noi dung dau, dung ngon ngu, dung so can, chi mot nut', async () => {
  const want = { vi: ['Căn hộ cho thuê Hà Nội', `${items.length} căn`], en: ['Apartments for rent in Hanoi', `${items.length} homes`], ja: ['ハノイの賃貸物件', `${items.length}件`] };
  for (const l of ['vi', 'en', 'ja']) for (const id of [109, 555]) {
    const ul = /<ul class="art__areas-l">([\s\S]*?)<\/ul>/.exec(await page(l, id))?.[1] || '';
    assert.ok(ul.startsWith(`<li class="is-all"><a href="/${l}/${ROOT[l]}/ha-noi">${want[l][0]}<small>${want[l][1]}</small></a></li><li><a href="/${l}/${ROOT[l]}/ha-noi/`), `${l} ${id}: ${ul}`);
    assert.equal(ul.split('is-all').length, 2, `${l} ${id}`);
  }
});

test('production: luon la cach A, ?khoi= khong co tac dung', async () => {
  await site.stop(); await site.start({ NODE_ENV: 'production', PP_NOINDEX: '1' });
  for (const q of ['', '?khoi=b', '?khoi=0']) assert.match(blockOf(await page('ja', 109, q)), /bhome--in/, q);
  assert.equal(blockOf(await page('en', 555)), '');
});
