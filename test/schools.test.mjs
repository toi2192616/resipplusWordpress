// Viec 54 (27/12/2026): khoi "Quanh toa nha" khong goi shop nho (loai 5) la truong hoc; nhom Truong hoc lay tu data/schools.json, toi da 4 truong trong 5 km (viec 80: khoi chi hien 3, test/near-places.test.mjs).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { testSite } from '../tools/test-site.mjs';
import { FACILITY, PLACE_TYPES } from '../src/place-types.mjs';
import { withSchools, SCHOOL_KM, SCHOOL_MAX } from '../src/schools.mjs';
import { nearby } from '../src/models.mjs';
import { nearbyHtml } from '../src/detail-parts.mjs';
import { placeType } from '../src/place-parts.mjs';
import { haversine } from '../src/util.mjs';

test('ten va dia chi quanh toa nha: ban Anh, Nhat bo dau tieng Viet, bo khoang trang thua; ban Viet giu dau', () => {
  const list = [{ type: 9, name: 'ELITE FITNESS  Nguyễn Chí Thanh', address: '54A Nguyễn Chí Thanh,  Đống Đa', lat: 21.03, lng: 105.81 }, { type: 9, name: 'Azumaya Hotel  Kim Ma 1', address: '', lat: 21.03, lng: 105.811 }];
  const names = (l) => nearby(list, 21.03, 105.812, l).map((x) => x.name).sort();
  for (const l of ['en', 'ja']) assert.deepEqual(names(l), ['Azumaya Hotel Kim Ma 1', 'ELITE FITNESS Nguyen Chi Thanh'], l);
  assert.deepEqual(names('vi'), ['Azumaya Hotel Kim Ma 1', 'ELITE FITNESS Nguyễn Chí Thanh']);
  assert.equal(nearby(list, 21.03, 105.812, 'en').find((x) => /ELITE/.test(x.name)).address, '54A Nguyen Chi Thanh, Dong Da');
});

test('mot ma dia diem chi hien mot lan: ban Anh, Nhat lay dong ten khong dau tieng Viet, bang nhau lay dong dau; ma khac, dong khong co ma giu nguyen', () => {
  const row = (id, name, address = '') => ({ id, type: 3, name, address, lat: 21.03, lng: 105.81 });
  const VN = row(439, 'Nhà hàng Nhật Bản Washoku IKEDA', 'dong Viet'), EN = row(439, 'Washoku IKEDA Japanese restaurant', 'dong Anh'), other = row(440, 'Pho Thin');
  const of = (l, ...list) => nearby(list, 21.03, 105.812, l).map((x) => x.name);
  for (const l of ['en', 'ja']) for (const list of [[VN, other, EN], [EN, other, VN]]) assert.deepEqual(of(l, ...list), [EN.name, other.name], l);
  assert.equal(nearby([VN, EN], 21.03, 105.812, 'en')[0].address, 'dong Anh'); // lay ca dong, khong tron hai dong
  assert.deepEqual(of('vi', VN, EN), [VN.name]); assert.deepEqual(of('ja', row(439, '和食 池田'), row(439, '和食 池田')), ['和食 池田']);
  assert.deepEqual(of('en', VN, row(439, 'Quán Nhật IKEDA')), ['Nha hang Nhat Ban Washoku IKEDA']); assert.deepEqual(of('vi', row(439, ' '), VN), [VN.name]);
  assert.equal(of('en', row(0, 'A'), row(undefined, 'A')).length, 2);
});

const LANGS = ['vi', 'en', 'ja'], WORD = ['Trường học', 'School', '学校'];
const ME = { lat: 21.0322, lng: 105.8142 }; // Lieu Giai, Ba Dinh
const spot = (id, type, name, d = 0.001) => ({ id, type, name, address: 'Số 1 Vạn Phúc', locationLat: ME.lat + d, locationLng: ME.lng });
const ADMIN = [spot(1, 5, 'Van Phuc Piano Plus'), spot(2, 10, 'Nail Phố'), spot(3, 12, 'Lotte Mart', 0.002), spot(4, 50, 'Khu Ba Đình')];
const data = JSON.parse(fs.readFileSync(new URL('../data/schools.json', import.meta.url), 'utf8')).schools;

test('bang loai: 5 = shop nho, 10 = tiem mong, 16 = truong hoc; khong loai nao khac mang nhan truong hoc; hai noi dung chung bang', () => {
  for (const [i, l] of LANGS.entries()) {
    assert.equal(FACILITY[16][i], WORD[i]); assert.equal(FACILITY[5][i], ['Cửa hàng nhỏ', 'Small shop', '小さなお店'][i]); assert.equal(FACILITY[10][i], ['Tiệm móng', 'Nail salon', 'ネイルサロン'][i]);
    for (const T of [FACILITY, PLACE_TYPES]) for (const [k, v] of Object.entries(T)) if (k !== '16') assert.ok(!/trường học|school|学校/i.test(v[i]), `${k} ${v[i]}`);
    if (l !== 'vi') assert.equal(placeType({ type: 5, typeDisp: '5.Shop nhỏ' }, l), FACILITY[5][i]);
  }
  // chu dang hien o cac loai khac; loai 9 hai noi cung mot nhan (Web Resi 29/12/2026)
  assert.deepEqual([4, 9, 15, 19].map((k) => FACILITY[k][1] + FACILITY[k][2]), ['Restaurant & barレストラン・バー', 'Hair salonヘアサロン', 'Gymジム', 'Massage & saunaマッサージ＆サウナ']);
  assert.deepEqual([4, 9, 15, 19].map((k) => placeType({ type: k }, 'en') + placeType({ type: k }, 'ja')), ['Restaurant & barレストラン・バー', 'Hair salonヘアサロン', 'Gymフィットネスジム', 'Massage & saunaマッサージ・サウナ']);
});

test('tep du lieu: 29 truong, du ten ba thu tieng, toa do o Ha Noi; ban Nhat khong con ten tieng Viet chua dich', () => {
  assert.equal(data.length, 29); assert.equal(new Set(data.map((s) => s.id)).size, 29);
  for (const s of data) {
    assert.ok(s.lat > 20.9 && s.lat < 21.2 && s.lng > 105.7 && s.lng < 105.99, String(s.id)); assert.equal(s.name.filter(Boolean).length, 3); assert.equal(s.address.length, 3);
    assert.doesNotMatch(s.name[2], /Trường/, String(s.id)); for (const n of s.name) assert.equal(n, n.trim());
  }
});

test('tools/schools.mjs: ten sua tay de len ban Admin, goi Admin tung luot mot, Admin loi thi dung som va khong ghi', async () => {
  const run = async (reply) => { // Admin gia; chi che do so sanh, khong ghi tep
    let n = 0, now = 0, most = 0;
    const api = http.createServer((q, s) => { n++; most = Math.max(most, ++now); const u = new URL(q.url, 'http://x'), l = LANGS.indexOf(u.pathname.split('/')[1]), x = data.find((y) => y.id === Number(u.searchParams.get('id')));
      setTimeout(() => { now--; const d = reply(x, l); s.writeHead(d ? 200 : 500, { 'Content-Type': 'application/json' }); s.end(d ? JSON.stringify({ result: { detail: { type: 16, locationLat: x.lat, locationLng: x.lng, ...d } } }) : ''); }, 3); });
    await new Promise((r) => api.listen(0, '127.0.0.1', r));
    const kid = spawn(process.execPath, [fileURLToPath(new URL('../tools/schools.mjs', import.meta.url))], { env: { ...process.env, PP_API: `http://127.0.0.1:${api.address().port}` } }); let out = '';
    kid.stdout.on('data', (d) => (out += d)); await new Promise((r) => kid.on('close', r)); api.close();
    return { out, n, most };
  };
  const old = { 46: ['', '', '英国ベトナム語ハノイインターナショナルスクール'], 55: Array(3).fill('Morning Star International Kingdergarten'), 329: ['Trường quốc tế Việt Nam (ISV)', 'International School of Vietnam (ISV)', ''] }; // ten Admin dang tra
  let r = await run((x, l) => ({ name: old[x.id]?.[l] || x.name[l], address: x.id === 353 ? x.address[l].replace('Ciputra', 'Ciputral') : x.address[l] }));
  assert.equal(r.n, 87); assert.equal(r.most, 1);
  assert.deepEqual(r.out.match(/^(DOI|MOI|MAT|BO|LOI).*$/gm), ['DOI   ' + JSON.stringify({ ...data.find((x) => x.id === 353), address: data.find((x) => x.id === 353).address.map((a, i) => (i === 2 ? a.replace('Ciputra', 'Ciputral') : a)) })]); // chi o khong co trong FIXES moi doi theo Admin
  r = await run(() => null); assert.match(r.out, /29 truong, truoc 29, loi 29/); assert.doesNotMatch(r.out, /DOI|MAT|da ghi/); assert.ok(r.n < 20, `goi ${r.n} lan`);
  const by = Object.fromEntries(data.map((x) => [x.id, x]));
  assert.deepEqual([by[329].name[1], by[354].name[0], by[226].name[2], by[49].address[0]], ['Reigate Grammar School Vietnam (formerly ISV)', 'Trường mầm non quốc tế Sky (trước là Systems Little House)', 'インターナショナルスクール・パークシティ・ハノイ(ISPH)', '275 Âu Cơ, Tây Hồ']);
  assert.doesNotMatch(JSON.stringify(data), /Ciputral|Kingdergarten|ナルス[ 幼]|Kuala Lumpur/);
});

test('toi da 4 truong gan nhat, trong 5 km, xep tu gan den xa; khong co truong / khong co toa do thi thoi', () => {
  for (const l of LANGS) {
    const out = nearby(withSchools(ADMIN, ME.lat, ME.lng, l), ME.lat, ME.lng, l), sch = out.filter((x) => x.type === 16);
    assert.equal(sch.length, SCHOOL_MAX); assert.ok(sch.every((x) => x.km <= SCHOOL_KM && x.label === WORD[LANGS.indexOf(l)]));
    assert.deepEqual(sch.map((x) => x.km), sch.map((x) => x.km).sort((a, b) => a - b));
    const nearest = data.map((s) => [haversine(ME.lat, ME.lng, s.lat, s.lng), s.id]).sort((a, b) => a[0] - b[0]).slice(0, 4).map((x) => x[1]);
    assert.deepEqual(sch.map((x) => x.id), nearest); // dung 4 truong gan nhat trong ca danh sach
    if (l !== 'vi') assert.ok(sch.every((x) => !/[\u1EA0-\u1EF9ăâđêôơư]/i.test(x.name + x.address)), 'EN / JA khong dau');
    assert.equal(out.find((x) => x.id === 1).label, FACILITY[5][LANGS.indexOf(l)]);
  }
  const at = (km, id) => ({ id, lat: ME.lat + km / 111.2, lng: ME.lng, name: ['A', 'A', 'A'], address: ['', '', ''] });
  assert.deepEqual(withSchools([], ME.lat, ME.lng, 'en', [at(5.2, 1), at(4.8, 2), at(0.5, 3)]).map((x) => x.id), [3, 2]);
  assert.deepEqual(withSchools(null, ME.lat, ME.lng, 'en', [at(9, 1)]), []); assert.deepEqual(withSchools(ADMIN, 0, 0, 'en'), ADMIN); assert.deepEqual(withSchools(undefined, undefined, undefined, 'ja'), []);
  assert.equal(withSchools([spot(326, 16, 'HIS ban trung')], ME.lat, ME.lng, 'en', []).length, 0); // Admin tra truong thi khong hien trung
});

test('khoi Quanh toa nha: nhom, mau, chu giai; truong xa ghi km va khong keo ban do thu nho', () => {
  const far = [{ id: 9, lat: ME.lat + 0.036, lng: ME.lng, name: ['Trường Xa', 'Far School', '遠い学校'], address: ['', '', ''] }, { id: 8, lat: ME.lat + 0.003, lng: ME.lng, name: ['Trường Gần', 'Near School', '近い学校'], address: ['', '', ''] }];
  for (const [i, l] of LANGS.entries()) {
    const html = nearbyHtml(l, nearby(withSchools(ADMIN, ME.lat, ME.lng, l, far), ME.lat, ME.lng, l), { ...ME, name: 'Toa' });
    const group = (label) => new RegExp(`<h3><span class="near__dot near__dot--(\\w+)"></span>${label}</h3><ul>(.*?)</ul>`).exec(html);
    const g = group(WORD[i]); assert.equal(g[1], 'edu'); assert.ok(!g[2].includes('Piano')); assert.match(g[2], /4(,0|\.0)? km/); assert.match(g[2], /4 phút đi bộ|4 min walk|徒歩4分|5 phút đi bộ|5 min walk|徒歩5分/);
    assert.equal(group(FACILITY[5][i])[1], 'svc'); assert.equal(group(FACILITY[10][i])[1], 'svc'); assert.ok(html.includes(['Tóc, móng', 'Hair & nails', 'ヘア・ネイル'][i].replace('&', '&amp;')));
    const near = JSON.parse(/id="near-data">(.*?)<\/script>/.exec(html)[1]).near; assert.deepEqual(near.filter((x) => x.far).map((x) => x.n), [far[0].name[i]]);
    const none = nearbyHtml(l, nearby(withSchools(ADMIN, ME.lat, ME.lng, l, []), ME.lat, ME.lng, l), { ...ME, name: 'Toa' }); assert.ok(!none.includes('dot--edu'));
  }
});

// Web that + Admin gia: API dia diem loi 500 thi trang van ra du, va khong trang nao goi toi no.
let site; const asked = [];
const at = (l) => `${l === 'vi' ? 'cho-thue-can-ho/ha-noi/quan-ba-dinh' : 'rental-apartment/ha-noi/ba-dinh-district'}/toa-1022`;
const admin = (q, s) => {
  if (/EasyLiving/i.test(q.url)) { asked.push(q.url); s.writeHead(500); return s.end('loi'); }
  const l = /^\/(vi|en|ja)\//.exec(q.url)?.[1] || 'en', base = { projectId: 1022, projectName: 'Hannari Apartment', address: 'Vạn Phúc, Ba Đình, Hà Nội', districtName: 'Ba Dinh District', districtNameEn: 'Ba Dinh District', provinceName: 'Hanoi', ...ME };
  const r = /GetLogUrlSite/.test(q.url) ? [] : /Project\/Detail/i.test(q.url) ? { projectDetail: { ...base, projectResiType: 1, urlHerf: at(l), specialLocationList: ADMIN, photoList: [{ url: '/a.webp' }] }, specialLocationList: ADMIN, dataSelected: {} }
    : /_GetDetail/.test(q.url) ? { apartmentDetail: { ...base, apartmentId: 5001, apartmentType: 1, price: 1200, area: 80, bedRoomQty: 2, bathRoomQty: 1, specialLocationList: ADMIN, photoList: [{ url: '/a.webp' }] } } : {};
  s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify({ result: r }));
};
before(async () => {
  site = await testSite(admin, { PP_INDEX: '' });
  const item = { id: 5001, pid: 1022, order: 1, project: 'Hannari Apartment', building: '', floor: '3', dslug: 'ba-dinh-district', dname: 'Ba Dinh District', price: 1200, priceTo: 0, area: 80, beds: 2, baths: 1, type: 1, ...ME, photo: '/x.webp', photoSmall: '/x-s.webp', href: 'rental-apartment/ha-noi/ba-dinh-district/toa/5001', addr: 'Ba Đình', ourP: false };
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: 1, items: [item], viFallback: { 1022: `${at('vi')}/x` }, jaPath: {}, smPath: { vi: {}, en: {}, ja: {} } }));
  await site.start();
});
after(() => site?.close());

test('trang toa va trang can: nhom Truong hoc la truong that, khong goi API dia diem, API loi van ra trang', async () => {
  for (const [i, l] of LANGS.entries()) for (const p of [`/${l}/${at(l)}`, `/${l}/${at(l).replace('toa-1022', 'toa')}/5001`]) {
    let r = await site.get(p); if (r.status === 301) r = await site.get(new URL(r.h.get('location'), 'http://x').pathname);
    assert.equal(r.status, 200, `${p} ${r.h.get('location')}`);
    const g = new RegExp(`near__dot--edu"></span>${WORD[i]}</h3><ul>(.*?)</ul>`).exec(r.body);
    assert.ok(g, p); assert.equal(g[1].match(/<li>/g).length, 3); assert.ok(!g[1].includes('Piano')); assert.match(g[1], /Singapore|シンガポール/);
    assert.ok(r.body.includes(`</span>${FACILITY[10][i]}</h3>`) && !r.body.includes(`</span>${FACILITY[5][i]}</h3>`), p); // shop nho khong con hien (viec 80)
  }
  assert.deepEqual(asked, []);
});
