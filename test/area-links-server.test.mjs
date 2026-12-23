// Dong link chu sang trang khu vuc / so phong ngu / loai hinh (viec 29). Web that ben canh Admin gia, danh sach trang that (data/area-pages.json).
// Chay: node --test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';

const PAGES = JSON.parse(fs.readFileSync(new URL('../data/area-pages.json', import.meta.url), 'utf8')).pages;
const byId = (id) => PAGES.find((x) => x.id === id);
// Vi tri: trong khu Dao Tan (va pho nguoi Nhat trum ngoai), trong Ciputra, Long Bien khong thuoc khu nao.
const AT = { daotan: [21.032, 105.81, 'ba-dinh-district', 'Ba Đình District'], ciputra: [21.08, 105.80, 'tay-ho-district', 'Tây Hồ District'], longbien: [21.04, 105.89, 'long-bien-district', 'Long Biên District'] };
let nextId = 100; const items = [];
const add = (pid, at, list) => { const [lat, lng, dslug, dname] = AT[at]; for (const [beds, area, type] of list) { const id = nextId++; items.push({ id, pid, order: id, project: `Toa ${pid}`, building: '', floor: '3', dslug, dname, price: 900, priceTo: 0, area, beds, baths: 1, type, lat, lng, photo: '', photoSmall: '', addr: '', href: `rental-apartment/ha-noi/${dslug}/toa-${pid}/${id}` }); } };
add(11, 'daotan', [[2, 80, 1], [2, 82, 1], [2, 85, 1], [1, 40, 1], [1, 45, 1], [3, 120, 1]]); // 6 can: 2PN nhieu nhat, roi studio (1PN duoi 50 m2)
add(12, 'daotan', [[1, 60, 1], [1, 62, 1], [1, 64, 1], [2, 75, 1], [3, 110, 1], [3, 115, 1]]); // quan Ba Dinh: 2PN nhieu nhat (4 can)
add(13, 'ciputra', [[3, 150, 2], [3, 152, 2], [2, 90, 2], [4, 200, 2]]); // ca web chi 1 can 4PN -> trang 4PN duoi 3 can
add(14, 'longbien', [[1, 35, 1], [2, 70, 1]]);
const unitOf = (pid, f = () => true) => items.find((x) => x.pid === pid && f(x));

let off = 0, article = '', gone = false, site;
const admin = (q, s) => {
  const u = new URL(q.url, 'http://x'), id = Number(u.searchParams.get('id')), l = (/^\/(vi|en|ja)\//.exec(u.pathname) || [])[1];
  const J = (o) => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
  if (/Project\/Detail/.test(u.pathname)) { const x = unitOf(id); return J({ result: { projectDetail: { projectId: id, projectName: `Toa ${id}`, lat: x.lat, lng: x.lng }, dataSelected: { id: 1, content: article } } }); }
  if (/_GetDetail/.test(u.pathname)) { const x = items.find((y) => y.id === id); return J({ result: { apartmentDetail: { apartmentId: id, projectId: x.pid, projectName: `Toa ${x.pid}`, apartmentType: x.type, status: 1, webStatus: 1, price: 900, bedRoomQty: x.beds, area: x.area, lat: x.lat, lng: x.lng } } }); }
  if (/Reference\/GetIndex$/.test(u.pathname)) {
    const a = u.searchParams.get('alias'), p = PAGES.find((x) => x.alias[l] === a), b = p?.scope.box;
    if (p) return gone ? J({ result: { dataSelected: null } }) : J({ result: { dataSelected: { id: p.id, loai: p.kind === 'beds' ? '9' : '3', title: p.label[l], subTitle: p.label[l], isIndex: p.id !== off, aliasVi: p.alias.vi, aliasEn: p.alias.en, aliasJa: p.alias.ja, content: '' },
      filter: { ...(b ? { zone_stringify: JSON.stringify({ BlLocationLat: b.sw_lat, BlLocationLng: b.sw_lng, TrLocationLat: b.ne_lat, TrLocationLng: b.ne_lng }) } : {}), bedroom_qty: p.scope.beds, area_from: p.scope.areaFrom, area_to: p.scope.areaTo, apartment_type: p.scope.type } } });
    if (/ba-dinh/.test(a)) return J({ result: { dataSelected: { id: 7, loai: '1', title: 'Quan', subTitle: 'Quận Ba Đình', aliasVi: 'quan-ba-dinh', aliasEn: 'ba-dinh-district', aliasJa: 'ba-dinh-district' }, filter: { district: 'Ba Đình' } } });
    return J({ result: { dataSelected: null } });
  }
  if (/HeaderInvokeAsync/.test(u.pathname)) return J({ result: { dataLists: [{ id: 7, alias: l === 'vi' ? 'quan-ba-dinh' : 'ba-dinh-district', subTitle: 'Ba Dinh' }, { id: 8, alias: l === 'vi' ? 'quan-tay-ho' : 'tay-ho-district', subTitle: 'Tay Ho' }] } });
  return J({ result: /GetLogUrlSite/.test(u.pathname) ? [] : {} });
};
before(async () => {
  site = await testSite(admin, { PP_INDEX: '' });
  const viFallback = Object.fromEntries([11, 12, 13, 14].map((p) => { const x = unitOf(p); return [p, `cho-thue-can-ho/ha-noi/${{ 'ba-dinh-district': 'quan-ba-dinh', 'tay-ho-district': 'quan-tay-ho' }[x.dslug] || 'quan-long-bien'}/toa-${p}/${x.id}`]; }));
  fs.writeFileSync(path.join(site.data, 'building-directory.json'), JSON.stringify({ vi: [], en: [], ja: [] }));
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: items.length, items, viFallback, jaPath: { 1: 'x' }, smPath: { vi: {}, en: {}, ja: {} } }));
  await site.start();
});
after(() => site?.close());

const root = (l) => (l === 'vi' ? '/vi/cho-thue-can-ho/ha-noi' : `/${l}/rental-apartment/ha-noi`);
const url = (l, id) => `${root(l)}/${byId(id).alias[l]}`;
const home = (l, pid, unit) => { const x = unitOf(pid), d = l === 'vi' ? { 'ba-dinh-district': 'quan-ba-dinh', 'tay-ho-district': 'quan-tay-ho', 'long-bien-district': 'quan-long-bien' }[x.dslug] : x.dslug; return `${root(l)}/${d}/toa-${pid}${unit ? `/${unit}` : `-${pid}`}`; };
const rel = async (p) => {
  const r = await site.get(p); assert.equal(r.status, 200, p);
  const m = /<nav class="rel"[\s\S]*?<\/nav>/.exec(r.body)?.[0] || '';
  return { body: r.body, lead: /rel__lead">([^<]*)/.exec(m)?.[1] || '', links: [...m.matchAll(/<a href="([^"]*)">([^<]*)/g)].map((x) => x[1]), html: m };
};

test('trang toa nha: khu nho truoc, toi da 2 khu, 2 trang so phong ngu nhieu can nhat, 1 trang loai hinh; ba ngon ngu', async () => {
  for (const l of ['vi', 'en', 'ja']) {
    const r = await rel(home(l, 11));
    assert.deepEqual(r.links, [url(l, 1198), url(l, 1191), url(l, 1276), url(l, 1186), url(l, 1347)], l);
    assert.ok(r.html.includes(byId(1198).label[l])); assert.doesNotMatch(r.html, /<h\d|<img|<script/);
  }
});

test('trang can: dung so phong ngu cua can, toi da 3 link', async () => {
  const small = unitOf(11, (x) => x.beds === 1).id, big = unitOf(12, (x) => x.beds === 1).id;
  assert.deepEqual((await rel(home('vi', 11, small))).links, [url('vi', 1198), url('vi', 1191), url('vi', 1186)]); // 1 phong ngu 40 m2: trang "Studio" cua Admin dang liet ke can nay
  assert.deepEqual((await rel(home('ja', 12, big))).links, [url('ja', 1198), url('ja', 1191), url('ja', 1275)]);
});

test('khu khac loai hinh khong duoc dan; trang duoi 3 can trong bi bo; toa ngoai moi khu van co link', async () => {
  const c = await rel(home('en', 13)); assert.deepEqual(c.links, [url('en', 1202), url('en', 1277), url('en', 1276), url('en', 1200)]);
  const four = await rel(home('en', 13, unitOf(13, (x) => x.beds === 4).id)); assert.ok(!four.links.includes(url('en', 1278))); assert.ok(four.links.includes(url('en', 1202)));
  const lb = await rel(home('vi', 14)); assert.equal(lb.lead, 'Tìm thêm căn hộ cùng loại'); assert.deepEqual(lb.links, [url('vi', 1186), url('vi', 1276), url('vi', 1347)]);
});

test('trang quan va trang khu vuc; khong tu dan toi chinh minh; trang co bo loc va trang so khong co dong link', async () => {
  const d = await rel(`${root('vi')}/quan-ba-dinh`); assert.deepEqual(d.links.slice().sort(), [url('vi', 1191), url('vi', 1198), url('vi', 1276)].sort());
  const a = await rel(url('en', 1191)); assert.ok(!a.links.includes(url('en', 1191))); assert.deepEqual(a.links, [url('en', 1198), url('en', 1202), `${root('en')}/ba-dinh-district`]);
  const b = await rel(url('ja', 1276)); assert.ok(b.links.includes(url('ja', 1191)) && b.links.length <= 6);
  assert.equal((await rel(`${url('en', 1191)}?bedroom_qty=2`)).links.length, 0);
});

test('link da co trong bai viet cung trang khong lap lai', async () => {
  article = `<h2>Vi tri</h2><p>Xem <a href="${url('vi', 1191)}">khu nay</a>. ${'Bai viet. '.repeat(40)}</p>`;
  const r = await rel(home('vi', 12)); assert.ok(!r.links.includes(url('vi', 1191))); assert.ok(r.links.includes(url('vi', 1198)));
});

test('trang dich bi tat index hoac bi go: thoi dan toi, mo lai thi dan lai', async () => {
  const has = async () => (await rel(home('ja', 11))).links.includes(url('ja', 1198));
  assert.equal(await has(), true);
  off = 1198; await site.jump(2 * 3600_000); await site.get(url('ja', 1198)); await new Promise((r) => setTimeout(r, 100)); await site.get(url('ja', 1198)); assert.equal(await has(), false);
  assert.ok((await rel(home('en', 11))).links.includes(url('en', 1198))); // ngon ngu khac tinh rieng
  off = 0; await site.jump(2 * 3600_000); await site.get(url('ja', 1198)); await new Promise((r) => setTimeout(r, 100)); await site.get(url('ja', 1198)); assert.equal(await has(), true);
});
