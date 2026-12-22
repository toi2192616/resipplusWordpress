// 23/12/2026: H1 trang toa nha (src/seo-auto.mjs projectHeading). Admin tu tao ban ghi bai toa nha thi Title = ten toa nhung sai dau
// (ban Viet mat dau, ban Anh / Nhat giu dau) -> H1 dung ten toa da chuan theo ngon ngu. Tieu de rieng that su giu nguyen. Chay: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { projectHeading, ownTitle, normTitle } from '../src/seo-auto.mjs';

test('vi: Title mat dau chi lap lai ten toa -> H1 la ten toa co dau', () => {
  assert.equal(projectHeading('11 Ton That Thiep', '11 Tôn Thất Thiệp', 'vi'), '11 Tôn Thất Thiệp');
  assert.equal(projectHeading('  11 ton that thiep ', '11 Tôn Thất Thiệp', 'vi'), '11 Tôn Thất Thiệp');
});

test('en / ja: Title giu dau chi lap lai ten toa -> H1 la ten toa khong dau', () => {
  assert.equal(projectHeading('68 Xuân Diệu Apt', '68 Xuân Diệu Apt', 'en'), '68 Xuan Dieu Apt');
  assert.equal(projectHeading('68 Xuân Diệu Apt', '68 Xuân Diệu Apt', 'ja'), '68 Xuan Dieu Apt');
  assert.equal(projectHeading('68 Xuan Dieu Apt', '68 Xuân Diệu Apt', 'en'), '68 Xuan Dieu Apt');
});

test('khac dau cau / khoang trang / chu hoa van la lap ten', () => {
  assert.equal(projectHeading('1/19 LIEU GIAI - APT', '1/19 Liễu Giai Apt', 'vi'), '1/19 Liễu Giai Apt');
  assert.equal(projectHeading('Đ2 Giảng Võ', 'D2 Giang Vo', 'vi'), 'D2 Giang Vo');
});

test('tieu de rieng that su giu nguyen (ca 3 ngon ngu)', () => {
  const vi = 'Cho Thuê Căn Hộ Lancaster Hà Nội - 20 Núi Trúc, Ba Đình';
  assert.equal(projectHeading(vi, 'Lancaster Hà Nội', 'vi'), vi);
  const en = 'Apartment For Rent In Lotte The Residence Hanoi - 54 Lieu Giai, Ba Dinh';
  assert.equal(projectHeading(en, 'Lotte The Residence Hanoi', 'en'), en);
  const ja = 'ロッテ・ザ・レジデンス ハノイの賃貸';
  assert.equal(projectHeading(ja, 'Lotte The Residence Hanoi', 'ja'), ja);
});

test('Title trong -> ten toa nhu cu (vi giu dau, en / ja khong dau)', () => {
  assert.equal(projectHeading('', '11 Tôn Thất Thiệp', 'vi'), '11 Tôn Thất Thiệp');
  assert.equal(projectHeading(null, '11 Tôn Thất Thiệp', 'en'), '11 Ton That Thiep');
  assert.equal(projectHeading(undefined, 'Vinhomes Metropolis', 'ja'), 'Vinhomes Metropolis');
  assert.equal(projectHeading('   ', 'Vinhomes Metropolis', 'vi'), 'Vinhomes Metropolis');
});

test('ten toa co chu Nhat: Title lap ten -> giu ten; so khong lam mat chu Nhat', () => {
  assert.equal(projectHeading('サマセット ウェストポイント', 'サマセット ウェストポイント', 'ja'), 'サマセット ウェストポイント');
  assert.notEqual(normTitle('サマセット'), '');
  assert.equal(ownTitle('サマセット ハノイ', 'サマセット ウェストポイント'), 'サマセット ハノイ');
});
