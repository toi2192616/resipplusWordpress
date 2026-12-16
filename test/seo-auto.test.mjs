// 16/12/2026: tieu de tu sinh trang toa nha (src/seo-auto.mjs projectTitle) - VI theo loai du an + so nha duong; EN khong lap "Apartments".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { projectTitle } from '../src/seo-auto.mjs';

const pd = (o) => ({ provinceName: 'Hà Nội', districtNameEn: 'Tay Ho District', districtName: 'Quận Tây Hồ', ...o });

test('vi: chung cu + so nha duong', () => {
  assert.equal(projectTitle(pd({ projectName: 'Sun Grand City', projectResiType: 2, address: 'Số 69B Thụy Khuê, Tây Hồ, Hà Nội' }), 'vi'),
    'Cho Thuê Căn Hộ Chung Cư Sun Grand City - 69B Thụy Khuê, Tây Hồ');
});

test('vi: can ho dich vu, ten la dia chi -> khong lap dia chi', () => {
  assert.equal(projectTitle(pd({ projectName: '11 Tôn Thất Thiệp', projectResiType: 1, address: 'Số 11 Tôn Thất Thiệp, Hoàn Kiếm, Hà Nội ', districtName: 'Quận Hoàn Kiếm' }), 'vi'),
    'Cho Thuê Căn Hộ Dịch Vụ 11 Tôn Thất Thiệp - Hoàn Kiếm, Hà Nội');
});

test('vi: khong co dia chi -> quan, tinh', () => {
  assert.equal(projectTitle(pd({ projectName: 'Amanda Home', projectResiType: 1, address: '' }), 'vi'),
    'Cho Thuê Căn Hộ Dịch Vụ Amanda Home - Tây Hồ, Hà Nội | Property Plus');
});

test('vi: toi da 70 ky tu', () => {
  for (const name of ['Mipec Riverside Long Biên', 'Vinhomes Ocean Park Gia Lâm Phân Khu The Zenpark']) {
    const t = projectTitle(pd({ projectName: name, projectResiType: 2, address: 'Số 2 Long Biên, Long Biên, Hà Nội' }), 'vi');
    assert.ok([...t].length <= 70 || t === `Cho Thuê Căn Hộ Chung Cư ${name}`, t);
  }
});

test('en: ten da co Apt -> khong ghep "Apartments"; bo dau', () => {
  assert.equal(projectTitle(pd({ projectName: '68 Xuân Diệu Apt', projectResiType: 1 }), 'en'), '68 Xuan Dieu Apt for Rent - Tay Ho District, Hanoi | Property Plus');
});
