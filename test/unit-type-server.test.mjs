// Loai can tren trang can (viec 64, 28/12/2026). _GetDetail that tra apartmentType = 1 cho moi can, ke ca chung cu -> loai lay tu chi muc can,
// khong co can do thi theo can cung toa, khong co ca toa thi bo dong "Loai". Admin gia o day cung luon tra 1. Chay: node --test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';

const LANGS = ['vi', 'en', 'ja'], RESTING = 35;
const PAGES = JSON.parse(fs.readFileSync(new URL('../data/area-pages.json', import.meta.url), 'utf8')).pages;
const page = (l, id) => `${root(l)}/${PAGES.find((x) => x.id === id).alias[l]}`, root = (l) => (l === 'vi' ? '/vi/cho-thue-can-ho/ha-noi' : `/${l}/rental-apartment/ha-noi`);
const SERVICED = 1347, CONDO = 1200, CIPUTRA = 1202;
const NAME = { 1: { vi: 'Căn hộ dịch vụ', en: 'Serviced apartment', ja: 'サービスアパート' }, 2: { vi: 'Chung cư', en: 'Condominium', ja: 'コンドミニアム' } };
const LABEL = { vi: 'Loại', en: 'Type', ja: 'タイプ' };
// Toa 21 chung cu, 22 dich vu, 35 chung cu (doi chung), 23 chung cu nam trong khu Ciputra. Khu Ciputra chi gom chung cu.
const AT = { 21: [21.04, 105.89], 22: [21.04, 105.89], [RESTING]: [21.04, 105.89], 23: [21.08, 105.80] };
const items = [[21, 2, 3], [22, 1, 3], [RESTING, 2, 3], [23, 2, 3]].flatMap(([pid, type, n]) => Array.from({ length: n }, (_, i) => ({ id: pid * 100 + i, pid, order: pid * 100 + i, project: `Toa ${pid}`, building: '', floor: '3', dslug: 'tay-ho-district',
  dname: 'Tây Hồ District', price: 900 + i, priceTo: 0, area: 80, beds: 2, baths: 1, type, lat: AT[pid][0], lng: AT[pid][1], photo: '/x.webp', photoSmall: '/x-s.webp', href: `rental-apartment/ha-noi/tay-ho-district/toa-${pid}/${pid * 100 + i}`, addr: 'x' })));
let site, calls = [];
before(async () => {
  site = await testSite((q, s) => {
    const u = new URL(q.url, 'http://x'), id = Number(u.searchParams.get('id')), pid = Math.floor(id / 100); let result = {}; calls.push(u.pathname);
    const base = (p) => ({ projectId: p, projectName: `Toa ${p}`, districtName: 'Quận Tây Hồ', districtNameEn: 'Tay Ho District', provinceName: 'Hanoi', lat: (AT[p] || [21.04])[0], lng: (AT[p] || [0, 105.89])[1], serviceNotIncludedList: [{ serviceId: 4, serviceName: 'Housekeeping', value: '3 times/week' }] });
    if (/GetLogUrlSite/.test(u.pathname)) result = [];
    else if (/_GetDetail/.test(u.pathname)) result = { apartmentDetail: { ...base(pid), apartmentId: id, apartmentType: 1, status: 1, webStatus: 1, price: 900, bedRoomQty: 2, bathRoomQty: 1, area: 80, floorNo: '3', photoList: [{ url: '/a.webp' }] } };
    else if (/Project\/Detail/.test(u.pathname)) result = { projectDetail: { ...base(id), projectResiType: 1 }, dataSelected: {} };
    else if (/HeaderInvokeAsync/.test(u.pathname)) result = { dataLists: [{ id: 8, alias: u.pathname.startsWith('/vi/') ? 'quan-tay-ho' : 'tay-ho-district', subTitle: 'Tay Ho' }] };
    s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify({ result }));
  }, { PP_INDEX: '' });
  const viFallback = Object.fromEntries(Object.keys(AT).map((p) => [p, `cho-thue-can-ho/ha-noi/quan-tay-ho/toa-${p}/x`]));
  fs.writeFileSync(path.join(site.data, 'building-directory.json'), JSON.stringify({ vi: [], en: [], ja: [] }));
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: items.length, items, viFallback, jaPath: { 1: 'x' }, smPath: { vi: {}, en: {}, ja: {} } }));
  // Hai can da tich (khong nam trong chi muc), lan quet that cung ghi type 1: toa 21 khong doi chung, toa 35 doi chung
  const mine = (id, pid) => ({ ...items.find((x) => x.pid === pid), id, type: 1, our: true, href: `rental-apartment/ha-noi/tay-ho-district/toa-${pid}/${id}` });
  fs.writeFileSync(path.join(site.data, 'our-units.json'), JSON.stringify({ at: Date.now(), pids: [], units: { 2190: mine(2190, 21), [RESTING * 100 + 90]: mine(RESTING * 100 + 90, RESTING) } }));
  await site.start();
});
after(() => site?.close());

const get = async (p) => { let r = await site.get(p); if (r.status === 301) r = await site.get(new URL(r.h.get('location'), 'http://x').pathname + new URL(r.h.get('location'), 'http://x').search); assert.equal(r.status, 200, p); return r.body; };
const open = async (l, id) => {
  const body = await get(`${root(l)}/${l === 'vi' ? 'quan-tay-ho' : 'tay-ho-district'}/toa-${Math.floor(id / 100)}/${id}`), main = /<main[\s\S]*<\/main>/.exec(body)[0];
  return { type: new RegExp(`<dt>${LABEL[l]}</dt><dd>([^<]*)</dd>`).exec(main)?.[1] ?? null, links: [...(/<nav class="rel"[\s\S]*?<\/nav>/.exec(main)?.[0] || '').matchAll(/<a href="([^"]*)"/g)].map((x) => x[1]), main };
};
const wants = (r, l, type) => {
  assert.equal(r.type, NAME[type][l]); assert.ok(r.links.includes(page(l, type === 2 ? CONDO : SERVICED)), r.links.join()); assert.ok(!r.links.includes(page(l, type === 2 ? SERVICED : CONDO)), r.links.join());
};

test('can chung cu: dong "Loai" va link cuoi trang theo chi muc, khong theo _GetDetail; can dich vu giu nguyen', async () => {
  for (const l of LANGS) { wants(await open(l, 2100), l, 2); wants(await open(l, 2200), l, 1); assert.ok(!(await open(l, 2100)).main.includes(NAME[1][l])); }
});

test('can khong con trong chi muc: theo can cung toa', async () => {
  for (const l of LANGS) { wants(await open(l, 2150), l, 2); wants(await open(l, 2250), l, 1); wants(await open(l, 2190), l, 2); }
});

test('ca toa khong co trong chi muc: khong ghi loai, khong dan sang trang loai nao', async () => {
  for (const l of LANGS) {
    const r = await open(l, 7700);
    assert.equal(r.type, null); assert.match(r.main, /<dl class="facts/); for (const id of [CONDO, SERVICED]) assert.ok(!r.links.includes(page(l, id)), l);
    for (const k of [1, 2]) assert.ok(!r.main.includes(`<dd>${NAME[k][l]}</dd>`), l);
  }
});

test('can chung cu trong khu chi gom chung cu (Ciputra): co link sang khu do', async () => {
  for (const l of LANGS) assert.ok((await open(l, 2300)).links.includes(page(l, CIPUTRA)), l);
});

test('mo trang can khong goi them API nao', async () => {
  calls = []; await open('en', 2101);
  assert.deepEqual(calls.filter((x) => /_GetApartments|_GetApartmentInputDto/.test(x)), []);
  assert.equal(calls.filter((x) => /_GetDetail/.test(x)).length, 1);
});

test('trang can va trang toa truyen dung ma toa cho muc dich vu (viec 66): toa doi chung giu ten cu', async () => {
  const head = (b) => [...b.matchAll(/<h3 class="dsec__h3">(Not included[^<]*)<\/h3>/g)].map((x) => x[1]), towers = Date.now() < Date.parse('2027-01-21T00:00:00+07:00') ? 'Not included' : 'Not included, available as extras';
  for (const [pid, want] of [[21, 'Not included, available as extras'], [RESTING, towers]]) {
    assert.deepEqual(head((await open('en', pid * 100)).main), [want], `can cua toa ${pid}`);
    assert.deepEqual(head(await get(`/en/rental-apartment/ha-noi/tay-ho-district/toa-${pid}?pp=1`)), [want], `toa ${pid}`);
  }
});

// De cuoi tep: bai nay nhay dong ho cua web toi 21/01/2027
test('toa doi chung giu nguyen toi het 20/01/2027, tu 21/01/2027 theo chi muc; trang can cua chung toi cung vay', async () => {
  const rel = async (pid) => [...(/<nav class="rel"[\s\S]*?<\/nav>/.exec(await get(`/en/rental-apartment/ha-noi/tay-ho-district/toa-${pid}?pp=1`))?.[0] || '').matchAll(/<a href="([^"]*)"/g)].map((x) => x[1]);
  const end = Date.parse('2027-01-21T00:00:00+07:00'), left = end - Date.now();
  assert.ok((await rel(21)).includes(page('en', CONDO)));
  if (left > 60_000) {
    for (const l of LANGS) for (const id of [RESTING * 100, RESTING * 100 + 50]) wants(await open(l, id), l, 1);
    assert.ok((await rel(RESTING)).includes(page('en', SERVICED)));
    await site.jump(left + 60_000);
  }
  for (const l of LANGS) wants(await open(l, RESTING * 100), l, 2);
  assert.ok((await rel(RESTING)).includes(page('en', CONDO)));
});
