// Viec 80 (Loi 29/12/2026): khoi "Quanh toa nha" hien toi da 10 noi (mua sam 3, an uong 3, giai tri 2, toc mong 2, trong 1 km), them toi da 3 y te
// va 3 truong. Danh sach, ban do, ba dong "gan nhat", cau hoi thuong gap dung chung mot danh sach. 9 toa doi chung giu nhu cu. Khong goi Admin.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { nearby } from '../src/models.mjs';
import { nearbyHtml } from '../src/detail-parts.mjs';
import { buildingFaq } from '../src/faq.mjs';
import { FACILITY, OLD_LABEL, VET, nearPlaces } from '../src/place-types.mjs';
import { isResting } from '../src/resting.mjs';
import { testSite } from '../tools/test-site.mjs';

const LANGS = ['vi', 'en', 'ja'], ME = { lat: 21.03, lng: 105.82, name: 'Toa' };
let id = 0;
/** m: cach toa bao nhieu met. */
const spot = (type, m, name = `N${type}-${m}`) => ({ id: ++id, type, name, address: '', locationLat: ME.lat + m / 111195, locationLng: ME.lng });
const list = (l, spots) => nearby(spots, ME.lat, ME.lng, l), pick = (spots, rest) => nearPlaces(list('en', spots), rest).map((x) => x.name);
const many = (type) => [900, 300, 100, 700, 500].map((m) => spot(type, m));

test('moi nhom lay noi gan nhat, dung so toi da; tong khong qua 10, y te va truong tinh rieng', () => {
  assert.deepEqual(pick([...many(12), spot(13, 200)]), ['N12-100', 'N12-300', 'N13-200']);
  assert.deepEqual(pick([...many(3), spot(6, 50), spot(8, 200), spot(4, 400)]), ['N3-100', 'N6-50', 'N8-200']);
  assert.deepEqual(pick([...many(19), spot(15, 600), spot(18, 200)]), ['N19-100', 'N18-200']);
  assert.deepEqual(pick([...many(2), spot(7, 200), spot(1, 400)]), ['N2-100', 'N2-300', 'N7-200']);
  assert.deepEqual(pick(many(16)), ['N16-100', 'N16-300', 'N16-500']);
  const all = nearPlaces(list('en', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 50, 51].flatMap(many)));
  assert.equal(all.filter((x) => ![1, 2, 7, 16].includes(x.type)).length, 10); assert.equal(all.length, 16);
});

test('toc va mong: co ca hai loai thi moi loai mot noi; mot loai thi hai noi gan nhat', () => {
  assert.deepEqual(pick([...many(9), spot(10, 950)]), ['N9-100', 'N10-950']);
  assert.deepEqual(pick([...many(10), spot(9, 950)]), ['N9-950', 'N10-100']);
  assert.deepEqual(pick(many(9)), ['N9-100', 'N9-300']);
  assert.deepEqual(pick([spot(9, 100), spot(9, 200), spot(10, 1100)]), ['N9-100', 'N9-200']); // tiem mong ngoai 1 km khong tinh
});

test('ngoai 1 km khong lay cho du so; y te va truong khong gioi han 1 km; shop nho, giat la, khach san, thu y khong hien', () => {
  assert.deepEqual(pick([12, 3, 15, 9, 10, 18].map((t) => spot(t, 1100))), []);
  assert.deepEqual(pick([spot(12, 990), spot(12, 1100)]), ['N12-990']);
  assert.deepEqual(pick([spot(1, 1500), spot(16, 4000)]), ['N1-1500', 'N16-4000']);
  assert.deepEqual(pick([spot(5, 100), spot(11, 100), spot(14, 100), spot(1, 100, 'Happy Pet Clinic')]), []);
});

test('toa doi chung: giu nguyen danh sach cu', () => {
  const spots = [5, 11, 14, 12, 3, 1].flatMap(many), old = list('en', spots);
  assert.deepEqual(nearPlaces(old, true), old);
  assert.deepEqual(pick([...spots, spot(18, 100)], true), old.map((x) => x.name)); // truoc viec 80 khoi khong co karaoke
});

test('khoi va cau hoi thuong gap: cung mot danh sach; chu giai theo nhom con lai; trong han thi khong co khoi', () => {
  const spots = [...many(12), ...many(2), ...many(8), spot(9, 100), spot(10, 200), spot(15, 100), spot(18, 300), spot(5, 50), spot(14, 60)];
  for (const [i, l] of LANGS.entries()) {
    const near = nearPlaces(list(l, spots)), h = nearbyHtml(l, near, ME), map = JSON.parse(/id="near-data">([\s\S]*?)<\/script>/.exec(h)[1]).near.map((x) => x.n);
    const rows = [...h.matchAll(/<li><button type="button" data-near="(\d+)"><span>(.*?)<\/span>/g)].map(([, k, n]) => { assert.equal(map[k], n); return n; });
    assert.equal(rows.length, 13); assert.deepEqual([...rows].sort(), [...map].sort()); // 3 + 3 y te + 3 + 2 + 2
    for (const [, k, n] of h.matchAll(/class="near__kn" data-near="(\d+)">(.*?)<\/button>/g)) assert.equal(map[k], n);
    const legend = /<ul class="near__leg"[\s\S]*?<\/ul>/.exec(h)[0];
    for (const w of [['Giải trí, thư giãn', 'Leisure &amp; wellness', 'レジャー・リラクゼーション'], ['Tóc, móng', 'Hair &amp; nails', 'ヘア・ネイル']]) assert.ok(legend.includes(w[i]), w[i]);
    assert.ok(!/Khách sạn|Hotel|ホテル|Dịch vụ khác|Other services|その他/.test(legend)); assert.ok(h.includes(`</span>${FACILITY[18][i]}</h3>`));
    const faq = buildingFaq(l, { name: 'Toa', near })[0].text; assert.ok(faq.includes('N12-100') && faq.includes('N2-100'), faq);
    assert.equal(nearbyHtml(l, nearPlaces(list(l, [spot(5, 10), spot(14, 10)])), ME), '');
  }
  assert.equal(FACILITY[VET][1], 'Veterinary clinic');
});

test('trang toa, trang can: da loc; toa doi chung nhu cu toi het ngay giu; nguon OpenStreetMap ghi mot lan, o ban do', async () => {
  const at = (l, pid) => `${l === 'vi' ? 'cho-thue-can-ho/ha-noi/quan-ba-dinh' : 'rental-apartment/ha-noi/ba-dinh-district'}/toa-${pid}`, spots = [...[5, 14, 12, 3, 9].flatMap(many), spot(12, 50, 'Trang Tien Plaza')];
  const site = await testSite((q, s) => {
    const u = new URL(q.url, 'http://x'), l = /^\/(vi|en|ja)\//.exec(q.url)?.[1] || 'en', pid = /_GetDetail/.test(q.url) ? Number(u.searchParams.get('id')) - 5000 : Number(u.searchParams.get('id'));
    const base = { projectId: pid, projectName: `Toa ${pid}`, address: 'Ba Dinh, Ha Noi', districtName: 'Ba Dinh District', districtNameEn: 'Ba Dinh District', provinceName: 'Hanoi', ...ME, specialLocationList: spots, photoList: [{ url: '/a.webp' }] };
    const r = /GetLogUrlSite/.test(q.url) ? [] : /Project\/Detail/i.test(q.url) ? { projectDetail: { ...base, projectResiType: 1, urlHerf: at(l, pid) }, dataSelected: {} } : /_GetDetail/.test(q.url) ? { apartmentDetail: { ...base, apartmentId: 5000 + pid, apartmentType: 1, price: 1200, area: 80, bedRoomQty: 2, bathRoomQty: 1 } } : {};
    s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify({ result: r }));
  }, { PP_INDEX: '' });
  try {
    const item = (pid) => ({ id: 5000 + pid, pid, order: 1, project: `Toa ${pid}`, building: '', floor: '3', dslug: 'ba-dinh-district', dname: 'Ba Dinh District', price: 1200, priceTo: 0, area: 80, beds: 2, baths: 1, type: 1, ...ME, photo: '/x.webp', photoSmall: '/x-s.webp', href: `rental-apartment/ha-noi/ba-dinh-district/toa/${5000 + pid}`, addr: 'Ba Dinh', ourP: false });
    fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: 2, items: [item(1022), item(3)], viFallback: { 1022: `${at('vi', 1022)}/x`, 3: `${at('vi', 3)}/x` }, jaPath: {}, smPath: { vi: {}, en: {}, ja: {} } }));
    await site.start();
    for (const l of LANGS) for (const pid of [1022, 3]) for (const p of [`/${l}/${at(l, pid)}`, `/${l}/${at(l, pid).replace(`toa-${pid}`, 'toa')}/${5000 + pid}`]) {
      let r = await site.get(p); if (r.status === 301) r = await site.get(new URL(r.h.get('location'), 'http://x').pathname);
      assert.equal(r.status, 200, p);
      const types = JSON.parse(/id="near-data">([\s\S]*?)<\/script>/.exec(r.body)[1]).near.map((x) => /^N(\d+)-/.exec(x.n)?.[1]).filter(Boolean), n = (t) => types.filter((x) => x === t).length;
      assert.deepEqual([n('12'), n('3'), n('5'), n('14')], isResting(pid) ? [5, 5, 5, 5] : [2, 3, 0, 0], p); // toa thuong: Trang Tien Plaza + 2 sieu thi
      const i = LANGS.indexOf(l), h3 = (x) => r.body.includes(`</span>${x[i]}</h3>`), box = /class="near__kn"[^>]*>(.*?)<\/button>/.exec(r.body)[1];
      assert.deepEqual([h3(OLD_LABEL[9]), h3(OLD_LABEL[12]), h3([0, 1, 2].map((k) => FACILITY[12][k].replace('&', '&amp;'))), box], isResting(pid) ? [true, true, false, 'Trang Tien Plaza'] : [i === 0, false, true, 'N12-100'], p); // nhan loai 9 ban Viet khong doi
      assert.ok(!r.body.includes('OpenStreetMap'), p); // ban do da ghi (map-core.js), khong ghi lan nua o dong ghi chu
    }
    for (const pid of [1022, 3]) { const { market } = JSON.parse((await site.get(`/api/near?lang=en&pid=${pid}`)).body); assert.equal(market.name, isResting(pid) ? 'Trang Tien Plaza' : 'N12-100'); assert.equal(market.type, 12); } // the noi tren ban do
  } finally { await site.close(); }
  assert.match(fs.readFileSync(new URL('../public/js/map-core.js', import.meta.url), 'utf8'), /<a href="https:\/\/www\.openstreetmap\.org\/copyright"[^>]*>&copy; OpenStreetMap contributors<\/a>/);
});
