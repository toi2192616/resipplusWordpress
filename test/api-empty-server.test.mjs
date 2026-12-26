// Admin tra 200 nhung RONG (back4resi dung, 24/12/2026 00:30: projectId 0 -> trang toa nha va trang can 404 hang loat). Web that ben canh Admin gia.
// Yeu cau (viec 37): dang tot -> rong 10 phut -> tot lai; khong trang nao cua toa con can duoc tra 404 / 301 trong luc do. Chay: node --test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';

const MIN = 60_000, TEXT = 'Bai viet ve toa nha. '.repeat(30), H = 'https://propertyplus.com.vn';
const toa = (l, i) => `/${l}/${l === 'vi' ? 'cho-thue-can-ho/ha-noi/quan-ba-dinh' : 'rental-apartment/ha-noi/ba-dinh-district'}/toa-${i}-${i}`;
const can = (l, id) => toa(l, pidOf(id)).replace(/-\d+$/, `/${id}`);
const pidOf = (id) => Math.floor(id / 100);
// Toa 11 - 15 moi toa 3 can; toa 20 chua co can (chi co trong sitemap Admin); toa 30 da go (chi muc khong co); 9999 = ma rac
const items = [11, 12, 13, 14, 15].flatMap((pid) => [1, 2, 3].map((k) => ({ id: pid * 100 + k, pid, order: pid * 100 + k, project: `Toa ${pid}`, building: '', floor: '3', dslug: 'ba-dinh-district', dname: 'Ba Dinh District', price: 1000, priceTo: 0, area: 60, beds: k, baths: 1, type: 1, lat: 21.03, lng: 105.81, photo: '', photoSmall: '', addr: '', href: `rental-apartment/ha-noi/ba-dinh-district/toa-${pid}/${pid * 100 + k}` })));
const KNOWN = [11, 12, 13, 14, 15, 20], LANGS = ['vi', 'en', 'ja'];

// mode: ok | empty (200 rong) | error (can: 301 /Error, toa: 302 dang nhap). only: chi cac ma nay bi rong. nameless: toa co ma, ban Nhat chua co ten.
// OURS: can tich "Can cua chung toi", khong nam trong chi muc.
const OURS = 1199;
const PAGE = '/vi/du-an-cua-chung-toi';
let off = false; // Admin bo tich can OURS
let mode = 'ok', gen = 1, only = null, nameless = null, shape = 0, scans = 0, ticks = 0, site;
const admin = (q, s) => {
  const u = new URL(q.url, 'http://x'), id = Number(u.searchParams.get('id')), l = (/^\/(vi|en|ja)\//.exec(u.pathname) || [])[1];
  const J = (o) => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
  const go = (c, to) => { s.writeHead(c, { Location: to }); s.end(); };
  const empty = mode === 'empty' || !!only?.has(id);
  if (/sitemap_products/.test(u.pathname)) { if (empty) { s.writeHead(503); s.end(); return; } s.writeHead(200, { 'Content-Type': 'text/xml' }); s.end(`<urlset>${KNOWN.flatMap((i) => LANGS.map((x) => `<url><loc>${H}${toa(x, i)}</loc></url>`)).join('')}</urlset>`); return; }
  if (/Project\/Detail/.test(u.pathname)) {
    if (empty) return J({ result: [{ projectDetail: { projectId: 0, projectName: null }, dataSelected: null }, { projectDetail: null }, null][shape++ % 3] });
    if (mode === 'error' || !KNOWN.includes(id)) return go(302, '/admin/Login/Index');
    return J({ result: { projectDetail: { projectId: id, projectName: l === 'ja' && nameless?.has(id) ? null : `Toa ${id}`, lat: 21, lng: 105 }, dataSelected: { id: 1, title: `Toa ${id} doi ${gen}`, content: `<p>${TEXT} doi ${gen}</p>` } } });
  }
  if (/Project\/_Project/.test(u.pathname)) return empty ? J({ result: { projectId: 0 } }) : J({ result: { projectId: id, address: 'Ha Noi' } });
  if (/_GetApartmentInputDto/.test(u.pathname)) {
    ticks++; const ids = u.searchParams.get('inputstring').split(',').map(Number);
    const row = (i, more) => ({ apartmentId: i, projectId: pidOf(i), projectName: `Toa ${pidOf(i)}`, apartmentType: 1, price: 1000, bedRoomQty: 1, area: 60, lat: 21.03, lng: 105.81, districtNameEn: 'Ba Dinh District', urlHerf: `rental-apartment/ha-noi/ba-dinh-district/toa-${pidOf(i)}/${i}`, ...more });
    return J({ result: { listApartments: empty ? [] : ids.filter((i) => i === OURS || items.some((x) => x.id === i)).map((i) => row(i, i === OURS ? { isOurApartment: !off } : {})) } });
  }
  if (/_GetDetail/.test(u.pathname)) {
    if (empty) return J({ result: shape++ % 2 ? { apartmentDetail: { apartmentId: 0 } } : null });
    if (mode === 'error' || !items.some((x) => x.id === id)) return go(301, '/Error');
    return J({ result: { apartmentDetail: { apartmentId: id, projectId: pidOf(id), projectName: `Toa ${pidOf(id)}`, title: `Can ${id} doi ${gen}`, apartmentType: 1, status: 1, webStatus: 1, price: 1000, bedRoomQty: 1, area: 60, lat: 21, lng: 105 } } });
  }
  if (/_GetApartments/.test(u.pathname)) { scans++; return J({ result: empty ? { total_count: 0, listApartments: [] } : { total_count: 0 } }); }
  return J({ result: /GetLogUrlSite/.test(u.pathname) ? [] : {} });
};
const seed = () => {
  const sm = (l) => Object.fromEntries(KNOWN.map((i) => [i, toa(l, i).slice(l.length + 2)]));
  fs.writeFileSync(path.join(site.data, 'building-directory.json'), JSON.stringify({ vi: [], en: [], ja: [] }));
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: items.length, items, viFallback: Object.fromEntries([11, 12, 13, 14, 15].map((p) => [p, `cho-thue-can-ho/ha-noi/quan-ba-dinh/toa-${p}/${p}01`])), jaPath: { 1: 'x' }, smPath: { vi: sm('vi'), en: sm('en'), ja: sm('ja') } }));
};
before(async () => { site = await testSite(admin, { PP_INDEX: '', PP_COPY_WAIT_MS: '20' }); seed(); await site.start(); });
after(() => site?.close());

const OPENED = LANGS.flatMap((l) => [toa(l, 11), toa(l, 12), toa(l, 20), can(l, 1101), can(l, 1202)]); // khach da mo luc Admin tot
const NEW = LANGS.flatMap((l) => [toa(l, 13), can(l, 1301), can(l, 1403)]);                          // chua ai mo
const code = async (p) => (await site.get(p)).status;
const quiet = async () => { for (let i = 0; i < 200 && (await site.health()).api.inflight; i++) await new Promise((r) => setTimeout(r, 20)); }; // luot hoi Admin o nen da xong (viec 44: luot dau ra ban luu ngay)
const robots = async () => { await new Promise((r) => setTimeout(r, 5200)); try { return JSON.parse(fs.readFileSync(path.join(site.data, 'project-robots.json'), 'utf8')); } catch { return {}; } };
const flush = async () => { do await new Promise((r) => setTimeout(r, 30)); while ((await site.health()).diskCopies.pending); };

test('Admin tot: trang cua toa va can 200; toa da go va ma rac 404', async () => {
  for (const p of OPENED) assert.equal(await code(p), 200, p);
  for (const p of [toa('vi', 30), toa('en', 9999), can('vi', 999901)]) assert.equal(await code(p), 404, p);
  assert.equal((await site.health()).api.state, 'ok');
  await flush();
});

test('Admin tra rong 10 phut: trang da mo 200 voi noi dung cu, trang chua mo 503 + Retry-After, khong 404 / 301; ma rac van 404', async () => {
  mode = 'empty'; await site.jump(16 * MIN); // ban luu 15 phut da het han
  for (let m = 0; m <= 10; m += 5) {
    for (const p of OPENED) { const r = await site.get(p); assert.equal(r.status, 200, `phut ${m}: ${p}`); assert.match(r.body, /doi 1/, p); }
    for (const p of NEW) { const r = await site.get(p); assert.equal(r.status, 503, `phut ${m}: ${p}`); assert.ok(r.h.get('retry-after'), p); }
    for (const p of [toa('vi', 30), toa('en', 9999), can('vi', 999901)]) assert.equal(await code(p), 404, `phut ${m}: ${p}`);
    await site.jump(5 * MIN);
  }
  const h = await site.health();
  assert.equal(h.api.state, 'refused'); assert.ok(h.api.refused.kinds.includes('Project/Detail') && h.api.refused.kinds.includes('Apartment/_GetDetail'), JSON.stringify(h.api.refused));
});

test('web khoi dong lai giua luc Admin tra rong: trang toa nha lay ban tren dia, trang can 503', async () => {
  await site.stop(); await site.start();
  for (const l of LANGS) for (const i of [11, 12]) { const r = await site.get(toa(l, i)); assert.equal(r.status, 200, toa(l, i)); assert.match(r.body, /doi 1/); }
  for (const p of [can('vi', 1101), ...NEW]) assert.equal(await code(p), 503, p);
});

test('den han dung lai chi muc ma Admin van rong: giu chi muc cu, trang van khong 404', async () => {
  scans = 0; await site.jump(61 * MIN); await site.get(toa('vi', 11));
  for (let i = 0; i < 100 && !scans; i++) await new Promise((r) => setTimeout(r, 20));
  assert.ok(scans > 0, 'co dung lai chi muc');
  await new Promise((r) => setTimeout(r, 100));
  assert.equal((await site.health()).units, items.length);
  assert.equal(await code(toa('vi', 12)), 200); assert.equal(await code(toa('ja', 13)), 503);
});

test('Admin tot lai: noi dung moi NGAY, khong doi het 15 phut; khong toa nao bi ghi nham la 404 trong bo nho sitemap', async () => {
  mode = 'ok'; gen = 2;
  for (const p of [...OPENED, ...NEW]) { await site.get(p); await quiet(); const r = await site.get(p); assert.equal(r.status, 200, p); assert.match(r.body, /doi 2/, p); }
  assert.equal((await site.health()).api.state, 'ok');
  assert.deepEqual(Object.entries(await robots()).filter(([, v]) => v.n === 1), []);
});

test('chi mot toa tra rong: toa do dung ban luu hoac 503, toa khac binh thuong, khong bao dong hang loat du mo ca ba ngon ngu', async () => {
  only = new Set([11, 14]); await site.jump(16 * MIN); await site.get(toa('vi', 12));
  for (const l of LANGS) { assert.equal(await code(toa(l, 11)), 200); assert.equal(await code(toa(l, 14)), 503); }
  assert.equal((await site.health()).api.state, 'ok'); assert.equal(await code(toa('vi', 15)), 200);
  only = null; for (const l of LANGS) assert.equal(await code(toa(l, 14)), 200);
});

test('can dang co trong chi muc ma Admin tra /Error: 503 hoac ban luu, khong 404', async () => {
  mode = 'error'; await site.jump(16 * MIN);
  assert.equal(await code(can('vi', 1101)), 200); assert.equal(await code(can('vi', 1502)), 503); assert.equal(await code(can('vi', 999901)), 404);
  mode = 'ok'; assert.equal(await code(can('vi', 1502)), 200);
});

test('toa co ma ma thieu ten o mot ngon ngu (chua dich): du lieu that, van 200, khong bat co loi hang loat', async () => {
  nameless = new Set([11, 12, 13, 14, 15]); gen = 3; await site.jump(16 * MIN); // toa 15 ban Nhat chua ai mo; cac toa kia da co ban luu doi truoc
  for (const i of nameless) { await site.get(toa('ja', i)); await quiet(); const r = await site.get(toa('ja', i)); assert.equal(r.status, 200, `toa ${i}`); assert.match(r.body, /doi 3/, `toa ${i}: phai la noi dung moi, khong phai ban luu`); }
  assert.equal((await site.health()).api.state, 'ok');
  nameless = null;
});

test('can tich "cua chung toi": Admin tra khoi rong -> giu can cu; Admin tot thi bo tich van mat', async () => {
  const kept = () => { try { return Object.keys(JSON.parse(fs.readFileSync(path.join(site.data, 'our-units.json'), 'utf8')).units).map(Number); } catch { return null; } };
  const quiet = async (need) => { for (let n = -1, i = 0; i < 40 && (n !== ticks || (need && !ticks)); i++) { n = ticks; await new Promise((r) => setTimeout(r, 150)); } };
  const scan = async () => { await quiet(false); await site.jump(11 * MIN); ticks = 0; await site.get(PAGE); await quiet(true); assert.ok(ticks > 0, 'co quet lai'); }; // quiet truoc: luot quet do trang khac goi da xong
  await scan(); assert.deepEqual(kept(), [OURS]);
  mode = 'empty'; await scan(); assert.deepEqual(kept(), [OURS]);
  mode = 'ok'; off = true; await scan(); assert.deepEqual(kept(), []);
});
