// Trang dia diem /{lang}/easy-living/{id} (23/12/2026): khoi can ho gan dia diem, nhan loai hinh, bo trung, tieu de. Phan cuoi chay web that ben canh
// Admin gia voi chi muc gia. Chay: node --test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';

process.env.PP_INDEX = '0'; // tien trinh thu khong doc chi muc that, khong quet Admin that
const { placeType, placeHours, streetOf, placeTitle, relatedPlaces, samePlace, buildingsNear, inHanoi } = await import('../src/place-parts.mjs');

const TYPES = ['Bệnh viện', 'Phòng khám', 'Nhà hàng', 'Nhà hàng + Bar', 'Shop nhỏ', 'Quán mỳ', 'Nha khoa', 'Quán cafe', 'Tiệm cắt tóc', 'Tiệm móng', 'Tiệm giặt là', 'Siêu thị lớn', 'Chợ', 'Khách sạn', 'Phòng gym', 'Trường học', 'Cơm văn phòng', 'Karaoke', 'Massage Sauna'];
const VN = /[À-ÃÈ-ÊÌÍÒ-ÕÙÚÝà-ãè-êìíò-õùúýĂ-ưẠ-ỹ]/;

test('nhan loai hinh: du 21 loai cua backend, trang Anh / Nhat khong lot tieng Viet, trang Viet giu ten Admin', () => {
  const all = [...TYPES.map((n, i) => [i + 1, n]), [50, 'Khu vực nổi tiếng'], [51, 'Khu vực gợi ý']];
  for (const [type, n] of all) {
    const d = { type, typeDisp: `${type}.${n}` };
    assert.equal(placeType(d, 'vi'), n);
    assert.ok(placeType(d, 'en') && placeType(d, 'ja'), n);
    assert.doesNotMatch(placeType(d, 'en').replace('Café', 'Cafe'), VN, n);
    assert.doesNotMatch(placeType(d, 'ja'), VN, n);
    assert.equal(placeType({ typeDisp: d.typeDisp }, 'en'), placeType(d, 'en')); // thieu type: doc so trong typeDisp
  }
  assert.equal(placeType({ type: 7, typeDisp: '7.Nha khoa' }, 'en'), 'Dental clinic');
  assert.equal(placeType({ type: 12, typeDisp: '12.Siêu thị lớn' }, 'en'), 'Supermarket');
  assert.equal(placeType({ type: 77, typeDisp: '77.Loại mới' }, 'en'), ''); // loai la: khong hien tieng Viet
  assert.equal(placeType({ type: 77, typeDisp: '77.Loại mới' }, 'vi'), 'Loại mới');
});

test('gio mo cua: bo giay, dich "cả ngày", trong thi rong', () => {
  assert.equal(placeHours({ openTime: '09:00', closeTime: '18:00:00' }, 'en'), '09:00 – 18:00');
  assert.equal(placeHours({ openTime: '08:30', closeTime: 'cả ngày' }, 'en'), '08:30 – all day');
  assert.equal(placeHours({ openTime: '08:30', closeTime: 'cả ngày' }, 'ja'), '08:30 – 終日');
  assert.equal(placeHours({ openTime: '08:30', closeTime: 'cả ngày' }, 'vi'), '08:30 – cả ngày');
  assert.equal(placeHours({ openTime: null, closeTime: ' ' }, 'en'), '');
});

test('so nha + pho trong dia chi Admin', () => {
  for (const [a, b] of [['117 Láng Hạ', '117 Láng Hạ'], ['3rd floor, Syrena building, 51 Xuan Dieu', '51 Xuan Dieu'], ['8th floor Lotte Center, 54 Lieu Giai, Hanoi', '54 Lieu Giai'],
    ['2D Van Phuc Diplomatic Area, 46 Van Bao, Ba Dinh', '46 Van Bao'], ['Tầng 1 & 2, Toà nhà HDI Tower, 55 Lê Đại Hành', '55 Lê Đại Hành'], ['54, Lieu Giai', '54 Lieu Giai'], ['4, Tay Ho street', '4 Tay Ho street'],
    ['27, Lane 12, Dao Tan, Ba Dinh', ''], ['Số 1, ngách 9, ngõ 295 Thụy Khuê, Tây Hồ', ''], ['Aeon Mall Ha Dong', ''], ['4th Floor, D2 Building', ''], ['no 2 street', ''], ['Phố Trần Văn Lai', 'Phố Trần Văn Lai'], ['', ''], [null, '']]) assert.equal(streetOf(a), b, a);
});

test('tieu de: co / khong co gio mo cua, qua 60 ky tu bo pho, ten Viet tren trang Anh khong dau', () => {
  const T = (l, name, address, hours) => placeTitle(l, { name, address, hours });
  assert.equal(T('en', 'Fresh n Clean laundry', '2 Tạ Hiện', '7:00 – 19:00'), 'Fresh n Clean laundry, 2 Ta Hien: Address & Opening Hours');
  assert.equal(T('en', 'Hanoi Japanese School', '1 Ham Nghi', ''), 'Hanoi Japanese School, 1 Ham Nghi: Address');
  assert.equal(T('en', 'Tokyo International Clinic', '18 Ly Thuong Kiet', '08:00 – 17:00'), 'Tokyo International Clinic: Address & Opening Hours'); // 70 ky tu -> bo pho
  assert.equal(T('en', 'National Hospital of Odonto-Stomatology', '117 Lang Ha', '08:00 – 19:00'), 'National Hospital of Odonto-Stomatology: Address & Hours');
  assert.equal(T('vi', 'Trung Tâm Răng Hà Nội', '117 Láng Hạ', '08:00 – 19:00'), 'Trung Tâm Răng Hà Nội, 117 Láng Hạ: địa chỉ, giờ mở cửa');
  assert.equal(T('vi', 'Trường Nhật Bản Hà Nội', '1 Hàm Nghi', ''), 'Trường Nhật Bản Hà Nội, 1 Hàm Nghi: địa chỉ');
  assert.equal(T('ja', 'さくらクリニック', '65 Trinh Cong Son', '08:30 – 18:00'), 'さくらクリニック｜住所・営業時間');
  assert.equal(T('ja', 'ハノイ日本学校', '1 Ham Nghi', ''), 'ハノイ日本学校｜住所');
  assert.equal(T('en', 'Giặt Sấy Worldwash', '', '7:00'), 'Giat Say Worldwash: Address & Opening Hours');
});

const pl = (id, name, lat, lng, o = {}) => ({ id, name, type: 16, typeDisp: '16.Trường học', locationLat: lat, locationLng: lng, address: '1 Test', photoList: [], ...o });
const ME = pl(44, 'Hanoi Japanese School', 21.0347655, 105.7686238);
// Ban ghi that cua /en/easy-living/44 va 74 (toa do, trang web, so may lay tu API 23/12/2026)
const HIS1 = pl(326, 'Trường học quốc tế Hà Nội (HIS)', 21.0337642, 105.8135667, { tel: '3832-8140', website: 'https://www.hisvietnam.com/' });
const HIS2 = pl(48, 'Hanoi International School (HIS)　', 21.033754, 105.8137357, { tel: '02438327379', website: 'https://www.hisvietnam.com/', photoList: ['a.jpg'] });
const SIS1 = pl(331, 'Singapore International School', 21.0319492, 105.8170793, { tel: '7304-2777 (Trường Vạn Phúc)', website: 'http://sis.edu.vn', photoList: ['a.jpg'] });
const SIS2 = pl(57, 'Van Phucシンガポール　インターナショナルス　スクール', 21.0319492, 105.8170793, { tel: '02473042777', website: 'http://vanphuc.sis.edu.vn/', photoList: ['a.jpg'] });
const STAR = pl(55, 'Morning Star International Kingdergarten', 21.0317803, 105.8173276, { tel: '02437261587', website: 'http://msis.edu.vn/' });
const LOT1 = pl(75, 'LOTUS CLINIC Hanoi', 21.0260632, 105.8221296, { type: 2 }), LOT2 = pl(314, 'Lotus Clinic', 21.0259359, 105.8219701, { type: 2 });

test('dia diem khac: bo trung, gan nhat truoc, toi da 8, giu ban dung ngon ngu', () => {
  const none = pl(304, 'Sakura School soroban', 0, 0);
  assert.deepEqual(relatedPlaces(ME, [none, SIS1, HIS1, HIS2, STAR, SIS2, ME], 'en').map((x) => x.id), [48, 331, 55, 304]); // HIS 1 lan (ban tieng Anh), Singapore 1 lan, thieu toa do xep cuoi
  assert.deepEqual(relatedPlaces(ME, [HIS1, HIS2], 'vi').map((x) => x.id), [326]);
  assert.deepEqual(relatedPlaces(ME, [SIS1, SIS2], 'ja').map((x) => x.id), [57]); // trang Nhat: giu ban co ten Nhat
  assert.deepEqual(relatedPlaces(pl(78, 'Tokyo', 21.02, 105.85, { type: 2 }), [LOT1, LOT2], 'en').length, 1);
  assert.deepEqual(relatedPlaces(LOT1, [LOT2], 'en'), []); // khong goi y lai chinh no duoi ban ghi khac
  assert.equal(relatedPlaces(ME, Array.from({ length: 20 }, (_, i) => pl(500 + i, `Place ${String.fromCharCode(65 + i)}lpha`, 21.03 + i / 1000, 105.8)), 'en').length, 8);
  assert.deepEqual(relatedPlaces({ ...ME, locationLat: 22.87 }, [HIS2, STAR], 'en').map((x) => x.id), [48, 55]); // toa do sai: giu thu tu API
  assert.deepEqual(relatedPlaces(ME, null, 'en'), []);
});

test('cung toa do chua chac la mot noi: hai nha hang trong cung toa nha duoc giu ca hai', () => {
  const a = pl(1, 'Sushi Hokkaido Sachi', 21.032, 105.812, { type: 3, tel: '0901111111' }), b = pl(2, 'Pepper Lunch', 21.032, 105.812, { type: 3, tel: '0902222222' });
  assert.equal(samePlace(a, b), false);
  assert.equal(samePlace(a, { ...b, tel: '090-111-1111' }), true); // cung so may
  assert.equal(samePlace(HIS1, STAR), false);
  assert.equal(samePlace(SIS1, STAR), false); // cach 32 m, hai truong khac nhau
});

const unit = (id, pid, lat, lng, o = {}) => ({ id, pid, order: id, project: `Toa ${pid}`, building: '', floor: '3', dslug: 'ba-dinh-district', dname: 'Ba Đình District', price: 900, priceTo: 0, area: 60, beds: 1, baths: 1, type: 1, lat, lng, photo: `https://x/${pid}.jpg`, photoSmall: `https://x/${pid}.jpg`, addr: '', href: `rental-apartment/ha-noi/ba-dinh-district/toa-${pid}/${id}`, ...o });
// 1 do vi do ~ 111 km. Dia diem o 21.03, 105.81
const UNITS = [
  unit(1, 1, 21.0390, 105.81, { price: 1500, priceTo: 1800 }), unit(2, 1, 21.0390, 105.81, { price: 700 }), // 1,0 km, 2 can
  unit(3, 2, 21.0309, 105.81, { project: 'Ngõ Yết Kiêu Apt' }), // 100 m, 1 can
  unit(4, 3, 21.0439, 105.81), // 1,55 km: ngoai
  ...[4, 5, 6, 7, 8].map((p, i) => unit(10 + p, p, 21.032 + i / 1000, 105.81, { price: p === 8 ? 0 : 800 })),
  unit(30, 9, 21.0305, 105.81, { href: '' }), // khong co duong dan
];
test('toa nha gan dia diem: trong 1,5 km, gan nhat truoc, toi da 6; ngoai Ha Noi / thieu toa do -> rong', () => {
  const href = (u) => u.href && `/en/${u.pid}`;
  const r = buildingsNear(UNITS, 21.03, 105.81, href);
  assert.deepEqual(r.map((b) => b.pid), [2, 4, 5, 6, 7, 8]);
  assert.equal(r[0].n, 1); assert.ok(Math.abs(r[0].km - 0.1) < 0.005);
  const one = buildingsNear(UNITS, 21.03, 105.81, href, { max: 20 }).find((b) => b.pid === 1);
  assert.deepEqual([one.n, one.min, one.max], [2, 700, 1800]);
  assert.ok(!buildingsNear(UNITS, 21.03, 105.81, href, { max: 20 }).some((b) => b.pid === 3 || b.pid === 9));
  assert.deepEqual(buildingsNear(UNITS, 20.99, 105.95, href), []); // khong toa nao trong 1,5 km
  for (const [a, b] of [[0, 0], [NaN, NaN], [22.8744735, 105.5619881]]) assert.deepEqual(buildingsNear(UNITS, a, b, href), []);
  assert.deepEqual(buildingsNear(undefined, 21.03, 105.81, href), []); // chua co chi muc
  assert.ok(inHanoi(21.0278, 105.8342) && !inHanoi(10.77, 106.7));
});

// ---------- Trang that ----------
const DET = {
  83: { ...pl(83, 'Hanoi Dental Center', 21.03, 105.81), type: 7, typeDisp: '7.Nha khoa', address: '117 Láng Hạ', openTime: '08:00', closeTime: '19:00', provinceName: '01 - Hà Nội', photoList: ['https://x/a.jpg'] },
  90: { ...pl(90, 'Far Away Clinic', 20.99, 105.95), type: 2, typeDisp: '2.Phòng khám', provinceName: '01 - Hà Nội' },
  211: { ...pl(211, 'Fresh n Clean laundry', 22.8744735, 105.5619881), type: 11, typeDisp: '11.Tiệm giặt là', address: '2 Tạ Hiện', provinceName: '01 - Hà Nội' },
};
const admin = (q, s) => {
  const u = new URL(q.url, 'http://x'), J = (o) => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
  const d = /EasyLiving\/_Detail/.test(u.pathname) && DET[u.searchParams.get('id')];
  if (d) return J({ result: { detail: d, anotherLocationList: [pl(85, 'MIKUNI', 21.0325, 105.8126, { type: 7, typeDisp: '7.Nha khoa', address: '54 Lieu Giai' }), pl(86, ' Giặt Sấy Việt ', 21.05, 105.82, { type: 7, typeDisp: '7.Nha khoa', photoList: ['https://x/g.jpg'] })], detailMarker: { title: 'Dentistry' } } });
  return J({ result: /GetLogUrlSite/.test(u.pathname) ? [] : {} });
};
let site;
before(async () => {
  site = await testSite(admin, { PP_COPY_MB: '0', PP_INDEX: '' });
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: UNITS.length, items: UNITS, viFallback: Object.fromEntries(UNITS.map((x) => [x.pid, x.href.replace('rental-apartment', 'cho-thue-can-ho').replace('ba-dinh-district', 'quan-ba-dinh')])), jaPath: {}, smPath: { vi: {}, en: {}, ja: {} } }));
  await site.start();
});
after(() => site?.close());
const near = (h) => /<section class="el__more el__near"[\s\S]*?<\/section>/.exec(h)?.[0] || '';

test('trang dia diem: khoi can ho gan nam sau thong tin, truoc dia diem khac; link, so can, gia, anh tai luoi', async () => {
  const { status, body } = await site.get('/en/easy-living/83');
  assert.equal(status, 200);
  const s = near(body);
  assert.match(s, /<h2[^>]*>Homes near Hanoi Dental Center<\/h2>/);
  assert.equal((s.match(/<li>/g) || []).length, 6);
  assert.match(s, /href="\/en\/rental-apartment\/ha-noi\/ba-dinh-district\/toa-2-2"[\s\S]*?Ngo Yet Kieu Apt<\/span>\s*<span[^>]*>100 m · 1 home available<\/span>\s*<span[^>]*>\$900\/month/); // ten khong dau tren trang Anh
  assert.match(s, /Price on request/); // toa chua co gia
  assert.equal((s.match(/<img /g) || []).length, (s.match(/loading="lazy"/g) || []).length);
  assert.ok(body.indexOf('el__info') < body.indexOf('el__near') && body.indexOf('el__near') < body.indexOf('id="el-more"'));
  assert.match(body, /<title>Hanoi Dental Center, 117 Lang Ha: Address &amp; Opening Hours<\/title>/);
  assert.match(body, /<h1 class="art__h1">Hanoi Dental Center<\/h1>/);
  assert.match(body, /Dental clinic · 54 Lieu Giai/);
  assert.match(body, /<span class="el__lt">Giat Say Viet<\/span>/); // ten Viet trong danh sach: khong dau, bo khoang trang thua
  assert.doesNotMatch(body, /Nha khoa/);
});

test('trang Viet / Nhat: tieu de khoi, so can, gia', async () => {
  const vi = near((await site.get('/vi/easy-living/83')).body), ja = near((await site.get('/ja/easy-living/83')).body);
  assert.match(vi, /Căn hộ cho thuê gần Hanoi Dental Center<\/h2>/); assert.match(vi, /Ngõ Yết Kiêu Apt[\s\S]*?100 m · 1 căn trống[\s\S]*?\$900\/tháng/);
  assert.match(ja, /近くの賃貸アパート<\/h2>/); assert.match(ja, /100 m · 空室1件/);
});

test('alt anh toa gan dia diem va dia diem khac: dung ngon ngu, an voi trinh doc man hinh vi ten da co trong link (viec 47)', async () => {
  const want = { vi: ['Căn hộ 1 phòng ngủ tại Ngõ Yết Kiêu Apt, Quận Ba Đình', 'Giặt Sấy Việt'], en: ['1-bedroom apartment at Ngo Yet Kieu Apt, Ba Dinh', 'Giat Say Viet'], ja: ['Ngo Yet Kieu Apt 1ベッドルームのお部屋（バーディン区）', 'Giat Say Viet'] };
  for (const l of ['vi', 'en', 'ja']) {
    const { body } = await site.get(`/${l}/easy-living/83`), more = body.slice(body.indexOf('id="el-more"')), alts = (h) => [...h.replace(/<noscript>.*?<\/noscript>/g, '').matchAll(/<img [^>]*alt="([^"]*)" aria-hidden="true"/g)].map((m) => m[1]);
    assert.equal(alts(near(body)).length, 6); assert.equal(alts(near(body))[0], want[l][0]);
    assert.deepEqual(alts(more.slice(0, more.indexOf('</section>'))), [want[l][1]]);
  }
});

test('khong co toa nao trong 1,5 km, hoac toa do ngoai Ha Noi: an khoi; toa do sai thi khong ve ban do, chi duong theo dia chi', async () => {
  const far = (await site.get('/en/easy-living/90')).body, bad = (await site.get('/en/easy-living/211')).body;
  assert.equal(near(far), ''); assert.match(far, /class="el__map" data-gmap="/);
  assert.equal(near(bad), ''); assert.doesNotMatch(bad, /class="el__map"|22\.87/); assert.match(bad, /maps\/search\/\?api=1&amp;query=Fresh/);
});

test('trang chu nha 1: mot link toi bai 286 dung ngon ngu; ten Vinhomes tieng Nhat mot cach viet', async () => {
  for (const [u, href] of [['/en/owner/owner-benefit', '/en/blog/renting-out-your-apartment-in-hanoi-as-a-foreign-owner-286'], ['/ja/owner/owner-benefit', '/ja/blog/renting-out-your-apartment-in-hanoi-as-a-foreign-owner-286'],
    ['/vi/owner/loi-ich-chu-nha', '/vi/blog/cho-nguoi-nuoc-ngoai-thue-can-ho-tai-ha-noi-chu-nha-can-lam-gi-286']]) {
    const { status, body } = await site.get(u); assert.equal(status, 200, u);
    assert.equal(body.split(`href="${href}"`).length - 1, 1, u);
  }
  const src = new URL('../src/', import.meta.url), walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(new URL(f.name + '/', d)) : [new URL(f.name, d)]));
  for (const f of walk(src)) assert.doesNotMatch(fs.readFileSync(f, 'utf8'), /ヴィンホーム/, f.pathname);
});
