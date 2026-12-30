// Viec 85 (30/12/2026): H1 trang can co chu "can ho ... cho thue", ba thu tieng. Chu loai can theo title; title, JSON-LD, breadcrumb giu nguyen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { unitRentParts, apartmentTitle } from '../src/seo-auto.mjs';
import { rentH1Html, rentH1Long } from '../src/detail-parts.mjs';

const ONE = { bedRoomQty: 1, area: 55 }, STUDIO = { bedRoomQty: 0, area: 30 }, BIG0 = { bedRoomQty: 0, area: 180 }, TWO = { bedRoomQty: 2, area: 80 };
const text = (p) => p.map(([s]) => s).join('');
const h1 = (s, d, lang, fb) => text(unitRentParts(s, d, lang, fb));

test('cau dung nhu giao viec (can 7371)', () => {
  assert.equal(h1('LeHome Apartment - Tầng 3 (ID: 7371)', ONE, 'vi'), 'Căn hộ 1 phòng ngủ cho thuê tại LeHome Apartment, tầng 3 (ID: 7371)');
  assert.equal(h1('LeHome Apartment - Floor 3 (ID: 7371)', ONE, 'en'), '1-bedroom apartment for rent at LeHome Apartment, floor 3 (ID: 7371)');
  assert.equal(h1('LeHome Apartment - 3 階 (ID: 7371)', ONE, 'ja'), 'LeHome Apartment 1ベッドルーム 賃貸 3階 (ID: 7371)');
});
test('studio: chu Studio nhu title, khong ghi 0 phong ngu', () => {
  assert.equal(h1('Dao House - Tầng 4 (ID: 12)', STUDIO, 'vi'), 'Căn hộ Studio cho thuê tại Dao House, tầng 4 (ID: 12)');
  assert.equal(h1('Dao House - Floor 4 (ID: 12)', STUDIO, 'en'), 'Studio apartment for rent at Dao House, floor 4 (ID: 12)');
  assert.equal(h1('Dao House - 4 階 (ID: 12)', STUDIO, 'ja'), 'Dao House スタジオ 賃貸 4階 (ID: 12)');
  for (const lang of ['vi', 'en', 'ja']) assert.match(apartmentTitle({ ...STUDIO, projectName: 'Dao House', apartmentId: 12 }, lang), /Studio|スタジオ/);
});
test('0 phong ngu nhung rong (chua ro loai): chi ghi can ho cho thue, nhu title', () => {
  assert.equal(h1('273 Apt - Tầng 1 (ID: 5078)', BIG0, 'vi'), 'Căn hộ cho thuê tại 273 Apt, tầng 1 (ID: 5078)');
  assert.equal(h1('273 Apt - Floor 1 (ID: 5078)', BIG0, 'en'), 'Apartment for rent at 273 Apt, floor 1 (ID: 5078)');
  assert.equal(h1('273 Apt - 1 階 (ID: 5078)', BIG0, 'ja'), '273 Apt 賃貸アパート 1階 (ID: 5078)');
});
test('tang trong: bo phan tang (ca khi Admin de chu tang khong co so)', () => {
  for (const s of ['PentStudio (ID: 1917)', 'PentStudio - Tầng  (ID: 1917)']) assert.equal(h1(s, ONE, 'vi'), 'Căn hộ 1 phòng ngủ cho thuê tại PentStudio (ID: 1917)');
  for (const s of ['PentStudio (ID: 1917)', 'PentStudio - Floor  (ID: 1917)']) assert.equal(h1(s, ONE, 'en'), '1-bedroom apartment for rent at PentStudio (ID: 1917)');
  for (const s of ['PentStudio (ID: 1917)', 'PentStudio -  階 (ID: 1917)']) assert.equal(h1(s, ONE, 'ja'), 'PentStudio 1ベッドルーム 賃貸 (ID: 1917)');
});
test('ten thap giu lai; ban Viet bo chu "Toa" bi lap; ten du an co dau gach giu nguyen', () => {
  assert.equal(h1('Mandarin Garden - Tòa Tòa B - Tầng 14-15 (ID: 4750)', TWO, 'vi'), 'Căn hộ 2 phòng ngủ cho thuê tại Mandarin Garden, tòa B, tầng 14-15 (ID: 4750)');
  assert.equal(h1('Kosmo-Tây Hồ - Tòa Tháp Centro - Tầng 33 (ID: 4776)', TWO, 'vi'), 'Căn hộ 2 phòng ngủ cho thuê tại Kosmo-Tây Hồ, tháp Centro, tầng 33 (ID: 4776)');
  assert.equal(h1('6th Element - Tòa D2 - Tầng 12 (ID: 1)', TWO, 'vi'), 'Căn hộ 2 phòng ngủ cho thuê tại 6th Element, tòa D2, tầng 12 (ID: 1)');
  assert.equal(h1('Kosmo-Tay Ho - Building Centro - Floor 33 (ID: 4776)', TWO, 'en'), '2-bedroom apartment for rent at Kosmo-Tay Ho, Building Centro, floor 33 (ID: 4776)');
  assert.equal(h1('Mandarin Garden - B ビル - 14-15 階 (ID: 4750)', TWO, 'ja'), 'Mandarin Garden B ビル 2ベッドルーム 賃貸 14-15階 (ID: 4750)');
  assert.equal(h1('FLC - Twin Towers - Floor 5 (ID: 9)', ONE, 'en'), '1-bedroom apartment for rent at FLC - Twin Towers, floor 5 (ID: 9)');
});
test('cau Admin kieu khac (khong co ID o cuoi): dung ten du an, tang, ma cua can; khong co gi thi giu H1 cu', () => {
  const fb = { name: 'Dao House', floor: '6', id: 33 };
  assert.equal(h1('Can goc nhin ho', ONE, 'en', fb), '1-bedroom apartment for rent at Dao House, floor 6 (ID: 33)');
  assert.equal(h1('', ONE, 'vi', { name: 'Dao House', id: 33 }), 'Căn hộ 1 phòng ngủ cho thuê tại Dao House (ID: 33)');
  assert.equal(unitRentParts('', ONE, 'en', {}), null);
});
test('HTML: cum ngan khong bi cat doi, "(ID)" co lop rieng, cau dai moi co lop xuong dong; chu duoc escape', () => {
  const short = unitRentParts('LeHome - 3 階 (ID: 7371)', ONE, 'ja'), html = rentH1Html(short);
  for (const k of ['1ベッドルーム', '賃貸', '3階']) assert.ok(html.includes(`<span class="keep">${k}</span>`), k);
  assert.ok(html.includes('<span class="keep dhead__id">(ID: 7371)</span>'));
  assert.equal(html.replace(/<[^>]+>/g, ''), text(short));
  assert.equal(rentH1Long(short, 'ja'), false);
  assert.ok(rentH1Html(unitRentParts('A<b> - Floor 1 (ID: 1)', ONE, 'en')).includes('A&lt;b&gt;'));
});
test('"(ID)" xuong dong nho chi khi ca cau qua ba dong o 375px (so dong do bang Chrome)', () => {
  const studio = { bedRoomQty: 0, area: 30 }, TWO = { bedRoomQty: 2, area: 80 };
  for (const [head, d, l, long] of [
    ['LeHome Apartment - Tầng 3 (ID: 7371)', ONE, 'vi', true], ['LeHome Apartment - Floor 3 (ID: 7371)', ONE, 'en', true], ['LeHome Apartment - 3 階 (ID: 7371)', ONE, 'ja', false],
    ['Dao House - Tầng 4 (ID: 9001)', studio, 'vi', false], ['Dao House - Floor 4 (ID: 9001)', studio, 'en', false], ['Dao House - 4 階 (ID: 9001)', studio, 'ja', false],
    ['Happy House-Serviced Apartment Ha Noi - Tầng 12 (ID: 9002)', TWO, 'vi', true], ['Happy House-Serviced Apartment Ha Noi - 12 階 (ID: 9002)', TWO, 'ja', true],
  ]) assert.equal(rentH1Long(unitRentParts(head, d, l), l), long, `${l} ${head}`);
});
