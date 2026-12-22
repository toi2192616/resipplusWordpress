// Mo ta meta: cat o cuoi cau khi qua dai (util.fitDesc) + mo ta rieng cho trang phan trang (finder-view.pageDescription). Chay: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fitDesc } from '../src/util.mjs';
import { pageDescription } from '../src/finder-view.mjs';

test('mo ta vua gioi han thi giu nguyen (chi gom khoang trang)', () => {
  assert.equal(fitDesc('Căn hộ cho thuê ở Hà Nội.  Giá thật,\nảnh thật. '), 'Căn hộ cho thuê ở Hà Nội. Giá thật, ảnh thật.');
  assert.equal(fitDesc('a'.repeat(160)), 'a'.repeat(160));
  assert.equal(fitDesc(''), '');
  assert.equal(fitDesc(null), '');
});

test('qua dai -> cat o cuoi cau cuoi cung con vua, khong them dau ba cham', () => {
  const s = 'Condominiums and serviced apartments for rent in Tay Ho, Ba Dinh, Hoan Kiem and Hai Ba Trung, updated 12/2026. No brokerage fee for tenants. Japanese, English and Vietnamese-speaking consultants take you to every viewing.';
  const out = fitDesc(s);
  assert.equal(out, 'Condominiums and serviced apartments for rent in Tay Ho, Ba Dinh, Hoan Kiem and Hai Ba Trung, updated 12/2026. No brokerage fee for tenants.');
  assert.ok(out.length <= 160);
  // tieng Nhat: gioi han 130, cat o 。
  const ja = 'ハノイの賃貸アパートをご紹介しております。' + 'タイホー区とバーディン区を中心に、サービスアパートとコンドミニアムを多数掲載しております。'.repeat(3);
  const j = fitDesc(ja, 130);
  assert.ok(j.length <= 130 && j.endsWith('。'), j);
  assert.ok(j.length >= 78);
});

test('khong cat sau chu viet tat, so thap phan; cau dau qua ngan hoac khong co dau cau -> cat o ranh gioi tu + "…"', () => {
  const addr = 'Apartments for rent at 46 Ngo Yet Kieu Apt, a quiet serviced building for long stays in the Old Quarter with weekly housekeeping, at No. 46 Alley Yet Kieu, Hoan Kiem District, Hanoi, close to the lake and the station';
  const a = fitDesc(addr);
  assert.ok(a.length <= 160 && a.endsWith('…') && !/No\.$/.test(a.replace(/…$/, '').trim()), a);
  const price = 'Cho thuê căn hộ 3 phòng ngủ tại Vinhomes Ocean Park Gia Lâm Phân Khu The Zenpark với giá từ $1.150 đến $2.250 mỗi tháng tùy tầng và hướng nhìn ra hồ điều hòa trung tâm, chưa gồm phí quản lý và điện nước hằng tháng';
  const p = fitDesc(price);
  assert.ok(p.endsWith('…') && !/\$1\.$/.test(p), p);
  // cau dau chi 20 ky tu: cat o do thi mo ta con qua ngan -> cat theo tu
  const short = 'Hello there, reader. ' + 'word '.repeat(60);
  assert.ok(fitDesc(short).endsWith('…') && fitDesc(short).length > 100);
});

test('trang phan trang: mo ta co ten cua chinh trang + so trang, khong trung giua cac trang khu vuc va giua cac so trang', () => {
  const root = pageDescription('en', { name: 'Find an apartment for rent in Hanoi', page: 2, pages: 39, total: 2211, buildings: 573 });
  const land = pageDescription('en', { name: "Apartment for rent in D'. Le Roi Soleil Hanoi", page: 2, pages: 39, total: 2211, buildings: 573 });
  assert.equal(root, 'Find an apartment for rent in Hanoi, page 2 of 39: 2,211 homes for rent in 573 buildings, with real prices, photos and a map.');
  assert.notEqual(root, land);
  assert.notEqual(root, pageDescription('en', { name: 'Find an apartment for rent in Hanoi', page: 3, pages: 39, total: 2211, buildings: 573 }));
  assert.equal(pageDescription('vi', { name: 'Cho Thuê Căn Hộ Quận Tây Hồ', page: 2, pages: 13, total: 712, buildings: 193 }),
    'Cho Thuê Căn Hộ Quận Tây Hồ, trang 2/13: 712 căn đang cho thuê trong 193 tòa nhà, có giá, ảnh thật và bản đồ.');
  const ja = pageDescription('ja', { name: 'タイホー区の賃貸アパート', page: 2, pages: 13, total: 712, buildings: 193 });
  assert.match(ja, /^タイホー区の賃貸アパート（2\/13ページ目）：193棟・712件の賃貸物件を、.*ご覧いただけます。$/);
  assert.ok(ja.length <= 130);
});
