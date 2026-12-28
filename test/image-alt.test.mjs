// Mo ta anh theo ngon ngu (viec 47, 25/12/2026): ghep cau, doc loai anh tu ten tep, khong lo so phong / ma can.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { unitAlt, unitAlts, buildingAlts } from '../src/image-alt.mjs';
import { unitRows } from '../src/detail-parts.mjs';
import { isResting } from '../src/resting.mjs';

const U = { vi: { beds: 2, project: '31/92 Đào  Tấn Apt', district: 'Quận Ba Đình' }, en: { beds: 2, project: '31/92 Đào  Tấn Apt', district: 'Ba Dinh' }, ja: { beds: 2, project: '31/92 Đào  Tấn Apt', district: 'バーディン区' } };
const L = ['vi', 'en', 'ja'];

test('anh the can: so phong ngu, studio, thieu quan; ten gop dau cach, EN / JA khong dau', () => {
  assert.deepEqual(L.map((l) => unitAlt(l, U[l])), ['Căn hộ 2 phòng ngủ tại 31/92 Đào Tấn Apt, Quận Ba Đình', '2-bedroom apartment at 31/92 Dao Tan Apt, Ba Dinh', '31/92 Dao Tan Apt 2ベッドルームのお部屋（バーディン区）']);
  assert.deepEqual(L.map((l) => unitAlt(l, { ...U[l], beds: 0 })), ['Căn hộ studio tại 31/92 Đào Tấn Apt, Quận Ba Đình', 'Studio apartment at 31/92 Dao Tan Apt, Ba Dinh', '31/92 Dao Tan Apt スタジオのお部屋（バーディン区）']);
  assert.deepEqual(L.map((l) => unitAlt(l, { beds: 1, project: 'Hibiki' })), ['Căn hộ 1 phòng ngủ tại Hibiki', '1-bedroom apartment at Hibiki', 'Hibiki 1ベッドルームのお部屋']);
});

test('danh sach can trong trang toa: them dien tich, tang; thieu so nao bo so do, thieu ca hai giu cau cu', () => {
  const S = { vi: { m2: '112,4', floor: '4' }, en: { m2: '112.4', floor: '4' }, ja: { m2: '112.4', floor: '4' } };
  assert.deepEqual(L.map((l) => unitAlt(l, U[l], null, S[l])), ['Căn hộ 2 phòng ngủ, 112,4 m², tầng 4, tại 31/92 Đào Tấn Apt, Quận Ba Đình', '2-bedroom apartment, 112.4 m², floor 4, at 31/92 Dao Tan Apt, Ba Dinh', '31/92 Dao Tan Apt 4階、112.4 m²の2ベッドルームのお部屋（バーディン区）']);
  assert.deepEqual(L.map((l) => unitAlt(l, { ...U[l], beds: 0 }, null, { m2: '35' })), ['Căn hộ studio, 35 m², tại 31/92 Đào Tấn Apt, Quận Ba Đình', 'Studio apartment, 35 m², at 31/92 Dao Tan Apt, Ba Dinh', '31/92 Dao Tan Apt 35 m²のスタジオのお部屋（バーディン区）']);
  assert.deepEqual(L.map((l) => unitAlt(l, { ...U[l], beds: 0, area: 180 }, null, { floor: '1' })), ['Căn hộ, tầng 1, tại 31/92 Đào Tấn Apt, Quận Ba Đình', 'Apartment, floor 1, at 31/92 Dao Tan Apt, Ba Dinh', '31/92 Dao Tan Apt 1階のお部屋（バーディン区）']);
  for (const l of L) assert.equal(unitAlt(l, U[l], null, { m2: '', floor: '' }), unitAlt(l, U[l]));
});

test('khung anh trang can: ten tep theo mau thi noi ro phong; ten kieu cu chi noi ve can; tam dau khong danh so', () => {
  const list = ['01-hibiki-580bf5-living-room-id7362_800x600.webp', '02-hibiki-85a3d4-living-room-id7362.webp', '03-hibiki-6b6335-bedroom-id7362.webp', '04-hibiki-6db735-building-exterior-id7362.webp', 'QUẬN BA ĐÌNHĐÀO TẤN31_92 Apt201 601 2 bedroom - 02 (10).jpg', '06-hibiki-7f83bb-entrance-lobby-id7362.webp']
    .map((name) => ({ name, url: `https://x/Photos\\202612\\${name}`, alt: 'Living room at Hibiki with a sofa' }));
  assert.deepEqual(unitAlts('vi', U.vi, list), ['Phòng khách căn hộ 2 phòng ngủ tại 31/92 Đào Tấn Apt, Quận Ba Đình', 'Phòng khách căn hộ 2 phòng ngủ tại 31/92 Đào Tấn Apt, Quận Ba Đình, ảnh 2', 'Phòng ngủ căn hộ 2 phòng ngủ tại 31/92 Đào Tấn Apt, Quận Ba Đình',
    'Mặt ngoài 31/92 Đào Tấn Apt, Quận Ba Đình', 'Căn hộ 2 phòng ngủ tại 31/92 Đào Tấn Apt, Quận Ba Đình, ảnh 5', 'Căn hộ 2 phòng ngủ tại 31/92 Đào Tấn Apt, Quận Ba Đình, ảnh 6']);
  assert.deepEqual(unitAlts('ja', U.ja, list).slice(0, 3), ['31/92 Dao Tan Apt 2ベッドルームのお部屋のリビング（バーディン区）', '31/92 Dao Tan Apt 2ベッドルームのお部屋のリビング（バーディン区） 写真2', '31/92 Dao Tan Apt 2ベッドルームのお部屋の寝室（バーディン区）']);
  assert.ok(unitAlts('en', U.en, list).every((x) => x === 'Living room at Hibiki with a sofa')); // EN: alt cua Admin
  assert.deepEqual(unitAlts('en', U.en, [{ url: '/a.jpg' }, { url: '/b.jpg' }]), ['2-bedroom apartment at 31/92 Dao Tan Apt, Ba Dinh', '2-bedroom apartment at 31/92 Dao Tan Apt, Ba Dinh, photo 2']);
  assert.deepEqual(unitAlts('vi', U.vi, undefined), []);
});

test('khung anh trang toa: loai anh theo ten tep; "facilities" doc them dau cau tieng Anh cua Admin; khong ro thi khong doan', () => {
  const f = (name, alt = 'English text') => ({ name, url: name, alt }), b = { name: 'Lotte Đẹp', district: 'Quận Ba Đình' };
  const list = [f('lotte-building-exterior-01.webp'), f('lotte-building-exterior-02.webp'), f('lotte-lobby-entrance-03.webp'), f('lotte-facilities-04.webp', 'Indoor pool at Lotte with loungers'), f('lotte-facilities-05.webp', 'Exercise wheels at Lotte with the swimming pool behind'),
    f('lotte-facilities-06.webp', 'Elevated view of the Lotte pool and playground'), f('lotte-corridor-lift-07.webp'), f('lotte-project-08.webp', 'Lotte collage showing a pool'), f('Pool RSH (1).webp', null), f('Legacy tiện ích (1).webp', null), f('z2579683788372_4db707.jpg', null)];
  assert.deepEqual(buildingAlts('vi', b, list), ['Mặt ngoài Lotte Đẹp, Quận Ba Đình', 'Mặt ngoài Lotte Đẹp, Quận Ba Đình, ảnh 2', 'Sảnh và lối vào Lotte Đẹp', 'Bể bơi Lotte Đẹp', 'Tiện ích Lotte Đẹp', 'Tiện ích Lotte Đẹp, ảnh 6', 'Hành lang và thang máy Lotte Đẹp',
    'Tòa nhà Lotte Đẹp, Quận Ba Đình, ảnh 8', 'Bể bơi Lotte Đẹp, ảnh 9', 'Tiện ích Lotte Đẹp, ảnh 10', 'Tòa nhà Lotte Đẹp, Quận Ba Đình, ảnh 11']);
  const ja = buildingAlts('ja', { name: 'Lotte Đẹp', district: 'バーディン区' }, list);
  assert.deepEqual([ja[0], ja[3], ja[7]], ['Lotte Depの外観（バーディン区）', 'Lotte Depのプール', 'Lotte Dep（バーディン区） 写真8']);
  const en = buildingAlts('en', { name: 'Lotte Đẹp', district: 'Ba Dinh' }, list);
  assert.deepEqual([en[0], en[8], en[10]], ['English text', 'Swimming pool at Lotte Dep', 'Lotte Dep, Ba Dinh, photo 11']);
});

test('dong can trong trang toa: moi dong mot cau rieng; can cua toa doi chung giu cau cu toi het ngay hen', () => {
  const u = (pid, area, floor) => ({ id: 1, pid, beds: 1, baths: 1, area, floor, price: 900, project: 'Hibiki', district: 'Ba Dinh', path: '/en/x', photo: '/a.jpg' });
  const at = (list) => [...unitRows('en', list).matchAll(/ alt="([^"]*)"/g)].map((m) => m[1]);
  assert.deepEqual(at([u(11, 50, '4'), u(11, 55.5, '5'), u(11, 0, '')]), ['1-bedroom apartment, 50 m², floor 4, at Hibiki, Ba Dinh', '1-bedroom apartment, 55.5 m², floor 5, at Hibiki, Ba Dinh', '1-bedroom apartment at Hibiki, Ba Dinh']);
  assert.deepEqual(at([u(1, 50, '4')]), [isResting(1) ? '1-bedroom apartment at Hibiki, Ba Dinh' : '1-bedroom apartment, 50 m², floor 4, at Hibiki, Ba Dinh']);
});
