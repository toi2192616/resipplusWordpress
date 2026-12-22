// Bang gia theo so phong ngu (src/price-table.mjs). Chay: node --test   (khong goi API, du lieu gia lap)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groupStats, bedRows, districtRows, priceTableHtml, median, round50, dayText, MIN_TYPICAL } from '../src/price-table.mjs';
import { _setFx } from '../src/fx.mjs';

_setFx({ rate: 26170, date: '2026-12-01' });
const u = (beds, price, area, more = {}) => ({ beds, price, area, ...more });
const UPDATED = Date.UTC(2026, 11, 22, 3, 0, 0); // 10:00 ngay 22/12/2026 gio Ha Noi

test('trang toa: gia thap nhat - cao nhat (tinh ca gia den), dien tich bo so duoi 15 m²', () => {
  const s = groupStats([u(2, 1600, 8), u(2, 1400, 79), u(2, 1500, 84, { priceTo: 1700 }), u(2, 0, 80)]);
  assert.deepEqual(s, { n: 4, priced: 3, area: [79, 84], lo: 1400, hi: 1700, med: 0, typical: false });
  assert.deepEqual(groupStats([u(1, 0, 50)]), { n: 1, priced: 0, area: [50, 50], lo: 0, hi: 0, med: 0, typical: false });
});

test('trang khu vuc: tu 5 can co gia -> gia pho bien (tron 50) + khoang giua bo 10% moi dau; duoi 5 can -> chi khoang gia', () => {
  // 20 can: gia 500, 600, ... 2400 -> bo 2 can re nhat va 2 can dat nhat -> 700 - 2200; trung vi (phan tu giua) 1500
  const many = Array.from({ length: 20 }, (_, i) => u(1, 500 + i * 100, 40 + i));
  const s = groupStats(many, { typical: true });
  assert.equal(s.typical, true);
  assert.deepEqual([s.lo, s.hi, s.med], [700, 2200, 1500]);
  assert.deepEqual(s.area, [42, 57]); // dien tich cung bo 10% moi dau
  // 5-9 can: chua du de bo 10% -> khoang la tu thap nhat den cao nhat; van co gia pho bien
  const five = groupStats([u(1, 510, 30), u(1, 520, 31), u(1, 580, 32), u(1, 620, 33), u(1, 900, 34)], { typical: true });
  assert.deepEqual([five.typical, five.lo, five.hi, five.med], [true, 510, 900, 600]);
  // 4 can: khong ghi gia pho bien
  const few = groupStats([u(3, 2000, 100), u(3, 2600, 120, { priceTo: 3000 }), u(3, 0, 110), u(3, 2200, 105)], { typical: true });
  assert.deepEqual([few.typical, few.med, few.lo, few.hi, few.n, few.priced], [false, 0, 2000, 3000, 4, 3]);
  assert.equal(MIN_TYPICAL, 5);
});

test('gia pho bien tron 50 khong ra ngoai khoang giua; so nhap lech khong keo dan khoang', () => {
  const same = groupStats(Array.from({ length: 6 }, () => u(1, 1120, 50)), { typical: true });
  assert.deepEqual([same.lo, same.hi, same.med], [1120, 1120, 1120]);
  const odd = [...Array.from({ length: 18 }, (_, i) => u(1, 600 + i * 10, 45 + i)), u(1, 20, 501), u(1, 99000, 15)];
  const s = groupStats(odd, { typical: true });
  assert.deepEqual([s.lo, s.hi], [610, 760]);
  assert.deepEqual(s.area, [46, 61]);
  assert.equal(median([3, 1, 2, 10]), 3);
  assert.equal(round50(1374), 1350);
});

test('dong theo so phong ngu va theo quan', () => {
  const units = [u(2, 1400, 80, { dslug: 'tay-ho-district' }), u(0, 500, 30, { dslug: 'ba-dinh-district' }), u(2, 1700, 90, { dslug: 'tay-ho-district' }), u(1, 900, 50, { dslug: '' })];
  assert.deepEqual(bedRows(units).map((r) => [r.beds, r.n, r.lo, r.hi]), [[0, 1, 500, 500], [1, 1, 900, 900], [2, 2, 1400, 1700]]);
  const d = districtRows(units, { nameOf: (s) => ({ 'tay-ho-district': 'Tây Hồ', 'ba-dinh-district': 'Ba Đình' }[s]), hrefOf: (s) => `/vi/x/${s}` });
  assert.deepEqual(d.map((r) => [r.name, r.n, r.href]), [['Tây Hồ', 2, '/vi/x/tay-ho-district'], ['Ba Đình', 1, '/vi/x/ba-dinh-district']]);
});

test('bang trang toa: bang that, 4 cot, gia USD + so tien dong, link xuong nhom can, ngay cap nhat', () => {
  const rows = bedRows([u(1, 1150, 50), u(1, 1300, 56), u(2, 1400, 79), u(2, 1700, 8)]);
  const h = priceTableHtml('vi', { id: 'rent-by-bedroom', heading: 'Giá thuê Vinhomes Metropolis theo số phòng ngủ', rows, updated: UPDATED, bedHref: (b) => `#beds-${b}`, after: '<p class="fxnote">x</p>' });
  assert.match(h, /<h2 id="rent-by-bedroom-h" class="dsec__h">Giá thuê Vinhomes Metropolis theo số phòng ngủ<\/h2>/);
  assert.equal((h.match(/<th scope="col">/g) || []).length, 4);
  assert.equal((h.match(/<tr>/g) || []).length, 3); // 1 dong tieu de + 2 loai can
  assert.match(h, /<th scope="row"><a href="#beds-1">1 phòng ngủ<\/a><\/th><td data-l="Số căn"><span class="num">2<\/span><\/td><td data-l="Diện tích">50–56 m²<\/td><td data-l="Giá thuê \/ tháng" class="ptable__m"><span class="ptable__usd num">\$1,150 – \$1,300<\/span><span class="ptable__vnd num">khoảng 30 – 34 triệu đồng<\/span><\/td>/);
  assert.match(h, /<td data-l="Diện tích">79 m²<\/td>/); // can ghi 8 m² khong vao khoang dien tich
  assert.match(h, /Cập nhật 22\/12\/2026 theo 4 căn đang trống\./);
  assert.match(h, /<p class="fxnote">x<\/p>\s*<\/section>$/);
  assert.doesNotMatch(h, /tfoot/);
});

test('bang trang khu vuc: 5 cot, dong duoi 5 can khong co gia pho bien, dong tong, 3 ngon ngu', () => {
  const units = [...Array.from({ length: 10 }, (_, i) => u(1, 600 + i * 50, 40 + i)), u(3, 2000, 120), u(3, 2500, 130)];
  const rows = bedRows(units, { typical: true }), total = groupStats(units, { typical: true });
  const vi = priceTableHtml('vi', { id: 'rent-table', heading: 'Giá thuê căn hộ quận Tây Hồ theo số phòng ngủ', rows, total, typical: true, updated: UPDATED, hClass: 'finder__article-h' });
  assert.equal((vi.match(/<th scope="col">/g) || []).length, 5);
  assert.match(vi, /<th scope="row">1 phòng ngủ<\/th>.*?<td data-l="Giá phổ biến \/ tháng" class="ptable__m"><span class="ptable__usd num">\$850<\/span><span class="ptable__vnd num">khoảng 22 triệu đồng<\/span><\/td><td data-l="Khoảng giá" class="ptable__m"><span class="ptable__usd num">\$650 – \$1,000<\/span>/);
  assert.match(vi, /<th scope="row">3 phòng ngủ<\/th>.*?<td data-l="Giá phổ biến \/ tháng" class="ptable__m"><span class="ptable__na">—<\/span><\/td><td data-l="Khoảng giá" class="ptable__m"><span class="ptable__usd num">\$2,000 – \$2,500<\/span><span class="ptable__vnd num">khoảng 52 – 65 triệu đồng<\/span>/);
  assert.match(vi, /<tfoot><tr class="ptable__total"><th scope="row">Tất cả<\/th><td data-l="Số căn"><span class="num">12<\/span>/);
  assert.match(vi, /dòng có dưới 5 căn ghi đủ từ thấp nhất đến cao nhất\. Cập nhật 22\/12\/2026 theo 12 căn đang cho thuê\./);
  const en = priceTableHtml('en', { id: 't', heading: 'Apartment rents in Tay Ho by number of bedrooms', rows, total, typical: true, updated: UPDATED });
  assert.match(en, /<th scope="row">1 bedroom<\/th>/);
  assert.match(en, /about VND 22 million/);
  assert.match(en, /Updated 22 December 2026, from 12 homes for rent now\./);
  const ja = priceTableHtml('ja', { id: 't', heading: 'タイホー区の間取り別賃料相場', rows, total, typical: true, updated: UPDATED });
  assert.match(ja, /<th scope="row">1LDK<\/th>/);
  assert.match(ja, /約2,200万ドン/);
  assert.match(ja, /2026年12月22日更新（募集中の12室をもとにしております）。/);
  assert.match(ja, /(ございます|おります)。/);
});

test('bang trang khu vuc can it nhat 2 dong; bang theo quan co link trang quan; ten duoc escape', () => {
  const one = bedRows([u(2, 1400, 80), u(2, 1500, 85)], { typical: true });
  assert.equal(priceTableHtml('vi', { id: 't', heading: 'x', rows: one, typical: true, updated: UPDATED }), '');
  assert.equal(priceTableHtml('vi', { id: 't', heading: 'x', rows: [], updated: UPDATED }), '');
  const rows = districtRows([u(2, 1400, 80, { dslug: 'a' }), u(2, 1500, 85, { dslug: 'b' })], { typical: true, nameOf: (s) => (s === 'a' ? 'Tây Hồ' : 'A & B <i>'), hrefOf: (s) => (s === 'a' ? '/vi/quan-a' : '') });
  const h = priceTableHtml('vi', { id: 't', heading: '02 Phòng Ngủ: giá thuê theo quận', rows, by: 'district', typical: true, updated: UPDATED });
  assert.match(h, /<th scope="col">Quận<\/th>/);
  assert.match(h, /<th scope="row"><a href="\/vi\/quan-a">Tây Hồ<\/a><\/th>/);
  assert.match(h, /<th scope="row">A &amp; B &lt;i&gt;<\/th>/);
});

test('ngay cap nhat tinh theo gio Ha Noi', () => {
  assert.equal(dayText('vi', Date.UTC(2026, 11, 21, 17, 30)), '22/12/2026'); // 00:30 ngay 22 gio Ha Noi
  assert.equal(dayText('en', Date.UTC(2026, 11, 21, 16, 30)), '21 December 2026');
  assert.equal(dayText('ja', UPDATED), '2026年12月22日');
});
