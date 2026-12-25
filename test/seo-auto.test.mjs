// 16/12/2026: tieu de tu sinh trang toa nha (src/seo-auto.mjs projectTitle) - VI theo loai du an + so nha duong; EN khong lap "Apartments".
// 22/12/2026: rong hon 60 (chu Nhat tinh 2) -> bo dan tung phan, dung ngay khi vua; ten toa va ma ID luon con nguyen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { projectTitle, apartmentTitle, apartmentDescription, projectDescription, latinName, titleWidth } from '../src/seo-auto.mjs';

const pd = (o) => ({ provinceName: 'Hà Nội', districtNameEn: 'Tay Ho District', districtName: 'Quận Tây Hồ', ...o });
const ja = (o) => ({ provinceName: 'ハノイ', districtNameEn: 'Tay Ho District', districtName: 'タイホ区', ...o });

test('vi: <= 60 giu nguyen (loai du an + so nha duong + quan)', () => {
  assert.equal(projectTitle(pd({ projectName: 'Sun Plaza', projectResiType: 2, address: 'Số 69B Thụy Khuê, Tây Hồ, Hà Nội' }), 'vi'),
    'Cho Thuê Căn Hộ Chung Cư Sun Plaza - 69B Thụy Khuê, Tây Hồ');
});

test('vi: > 60 -> can ho dich vu bo "Dịch Vụ", chung cu bo "Căn Hộ"', () => {
  assert.equal(projectTitle(pd({ projectName: 'Rad Apartment & Hotel', projectResiType: 1, address: 'Số 141 Yên Phụ, Tây Hồ, Hà Nội' }), 'vi'),
    'Cho Thuê Căn Hộ Rad Apartment & Hotel - 141 Yên Phụ, Tây Hồ');
  assert.equal(projectTitle(pd({ projectName: 'Sun Grand City', projectResiType: 2, address: 'Số 69B Thụy Khuê, Tây Hồ, Hà Nội' }), 'vi'),
    'Cho Thuê Chung Cư Sun Grand City - 69B Thụy Khuê, Tây Hồ');
});

// 25/12/2026 (viec 45): khach tim "chung cư" nhieu hon "căn hộ" -> chung cu ten dai giu "Chung Cư"
test('vi, chung cu: rut gon giu "Chung Cư", roi "Thuê"; ten co san "Chung cư" / "Căn hộ" / "CC" va loai khac nhu cu', () => {
  const at = (projectName, address, districtName, projectResiType = 2) => projectTitle(pd({ projectName, address, districtName, projectResiType }), 'vi');
  assert.equal(at('Mipec Riverside Long Biên', 'Số 2 Long Biên, Long Biên, Hà Nội', 'Quận Long Biên'), 'Cho Thuê Chung Cư Mipec Riverside Long Biên - 2 Long Biên');
  assert.equal(at('D El Dorado II', 'Số 298 Võ Chí Công, Tây Hồ, Hà Nội', 'Quận Tây Hồ'), 'Cho Thuê Chung Cư D El Dorado II - 298 Võ Chí Công, Tây Hồ');
  assert.equal(at('Vinhomes Metropolis', 'Số 29 Liễu Giai, Ba Đình, Hà Nội', 'Quận Ba Đình'), 'Thuê Chung Cư Vinhomes Metropolis - 29 Liễu Giai, Ba Đình');
  assert.equal(at('Vinhomes Metropolis Tower', 'Số 129 Liễu Giai, Ba Đình, Hà Nội', 'Quận Ba Đình'), 'Cho Thuê Chung Cư Vinhomes Metropolis Tower - 129 Liễu Giai');
  for (const name of ['Chung cư Mipec Riverside Long Biên', 'Căn hộ Mipec Riverside Long Biên', 'CC Mipec Riverside Long Biên 2 Tower']) assert.equal(at(name, 'Số 2 Long Biên, Long Biên, Hà Nội', 'Quận Long Biên'), `Thuê Căn Hộ ${name} - 2 Long Biên`);
  assert.equal(at('D El Dorado II Residence', 'Số 298 Võ Chí Công, Tây Hồ, Hà Nội', 'Quận Tây Hồ', 0), 'Thuê Căn Hộ D El Dorado II Residence - 298 Võ Chí Công');
  const same = { projectName: 'Sun Grand City Ancora Residence', address: 'Số 3 Lương Yên', projectResiType: 2 };
  assert.equal(projectTitle(pd(same), 'en'), 'Sun Grand City Ancora Residence for Rent - Tay Ho District'); assert.equal(projectTitle(ja(same), 'ja'), 'Sun Grand City Ancora Residence 賃貸アパート - タイホー区');
});

test('vi: van > 60 -> "Cho Thuê" thanh "Thuê", roi moi bo ten quan (giu so nha + pho)', () => {
  assert.equal(projectTitle(pd({ projectName: 'Westlake Residence 8', projectResiType: 1, address: 'Số 25 Quảng Khánh, Tây Hồ, Hà Nội' }), 'vi'),
    'Thuê Căn Hộ Westlake Residence 8 - 25 Quảng Khánh, Tây Hồ');
  assert.equal(projectTitle(pd({ projectName: 'Westlake Residence Tower', projectResiType: 0, address: 'Số 125 Quảng Khánh, Tây Hồ, Hà Nội' }), 'vi'),
    'Thuê Căn Hộ Westlake Residence Tower - 125 Quảng Khánh');
});

test('vi: ten la dia chi -> khong lap dia chi', () => {
  assert.equal(projectTitle(pd({ projectName: '11 Tôn Thất Thiệp', projectResiType: 1, address: 'Số 11 Tôn Thất Thiệp, Hoàn Kiếm, Hà Nội ', districtName: 'Quận Hoàn Kiếm' }), 'vi'),
    'Cho Thuê Căn Hộ 11 Tôn Thất Thiệp - Hoàn Kiếm, Hà Nội');
});

test('vi: khong co dia chi -> quan, tinh; bo "Property Plus" truoc tien', () => {
  assert.equal(projectTitle(pd({ projectName: 'Amanda Home', projectResiType: 1, address: '' }), 'vi'),
    'Cho Thuê Căn Hộ Dịch Vụ Amanda Home - Tây Hồ, Hà Nội');
});

test('en: ten da co Apt / Apartment -> khong ghep "Apartments"; bo dau', () => {
  assert.equal(projectTitle(pd({ projectName: '68 Xuân Diệu Apt', projectResiType: 1 }), 'en'), '68 Xuan Dieu Apt for Rent - Tay Ho District, Hanoi');
  assert.equal(projectTitle(pd({ projectName: 'Himawari Apartment', districtNameEn: 'Ba Dinh District' }), 'en'), 'Himawari Apartment for Rent - Ba Dinh District, Hanoi');
});

test('en: "Apartments for Rent" -> "for Rent" -> bo "District"', () => {
  assert.equal(projectTitle(pd({ projectName: 'MIH Serviced Apartment Hanoi', districtNameEn: 'Ba Dinh District' }), 'en'), 'MIH Serviced Apartment Hanoi for Rent - Ba Dinh District');
  assert.equal(projectTitle(pd({ projectName: 'Vinhomes Skylake Serviced Apartment', districtNameEn: 'Nam Tu Liem District' }), 'en'), 'Vinhomes Skylake Serviced Apartment for Rent - Nam Tu Liem');
});

test('ja: ten quan theo danh ba; bo "Property Plus" -> "ハノイ" -> "アパート"', () => {
  assert.equal(projectTitle(ja({ projectName: 'WaterFront Apartment' }), 'ja'), 'WaterFront Apartment 賃貸アパート - ハノイ タイホー区');
  assert.equal(projectTitle(ja({ projectName: 'Dragon Residence Building', districtName: 'ハイバーチュン区' }), 'ja'), 'Dragon Residence Building 賃貸アパート - ハイバーチュン区');
  assert.equal(projectTitle(ja({ projectName: 'Hanoi Central Hotel & Residences', districtName: 'ホアンキエム区' }), 'ja'), 'Hanoi Central Hotel & Residences 賃貸 - ホアンキエム区');
  assert.match(projectTitle(ja({ projectName: 'Sakamoto 2 Building', districtName: 'バディン区' }), 'ja'), /バーディン区/);
});

test('can ho: rut gon theo thu tu, giu ma ID', () => {
  const a = { apartmentId: 4702, bedRoomQty: 3, price: 1500, projectName: 'Imperia Garden', districtName: 'Quận Thanh Xuân', districtNameEn: 'Thanh Xuan District' };
  assert.equal(apartmentTitle(a, 'vi'), 'Cho Thuê Căn Hộ 3PN Imperia Garden - $1.500/Tháng (ID 4702)');
  assert.equal(apartmentTitle({ ...a, projectName: 'Fraser Suites', price: 4180, apartmentId: 4916 }, 'en'), '3BR Apartment for Rent at Fraser Suites - $4,180 (ID 4916)');
  assert.equal(apartmentTitle({ ...a, projectName: 'New Square Apt', bedRoomQty: 2, price: 1800, apartmentId: 2570, districtName: 'バディン区' }, 'ja'), 'New Square Apt 2ベッドルーム 賃貸 - 月額$1,800 (ID 2570)');
  assert.equal(apartmentTitle({ ...a, projectName: 'Lily', bedRoomQty: 0, price: 500, apartmentId: 12 }, 'vi'), 'Thuê Căn Hộ Studio Lily - $500/Tháng (ID 12)');
  assert.equal(apartmentTitle({ ...a, projectName: 'Lily', bedRoomQty: 0, price: 0, apartmentId: 12 }, 'vi'), 'Cho Thuê Căn Hộ Studio Tại Lily (ID 12)');
});

test('ten toa khong bao gio bi cat, ke ca khi van > 60', () => {
  for (const name of ['Mipec Riverside Long Biên', 'Vinhomes Ocean Park Gia Lâm Phân Khu The Zenpark', 'Tòa Nhà Có Tên Rất Dài District Street Apartments For Rent Của Khu Đô Thị Mới']) {
    const p = pd({ projectName: name, projectResiType: 2, address: 'Số 2 Long Biên, Long Biên, Hà Nội' });
    const t = projectTitle(p, 'vi');
    assert.ok(t.includes(name), t);
    assert.ok(titleWidth(t) <= 60 || t.startsWith('Thuê Chung Cư '), t); // van > 60 thi da rut het cac phan khac
    assert.match(apartmentTitle({ ...p, apartmentId: 99, bedRoomQty: 2, price: 1000 }, 'vi'), new RegExp(`${name}.*\\(ID 99\\)$`));
  }
});

// 23/12/2026: trang CAN ban EN / JA con dau tieng Viet trong title va mo ta ("2BR Apartment for Rent at 46 Ngõ Yết Kiêu Apt (ID 5014)").
test('ten rieng tieng Viet: EN / JA khong dau, VI giu nguyen, ten co chu Nhat giu nguyen', () => {
  assert.equal(latinName('46 Ngõ Yết Kiêu Apt', 'en'), '46 Ngo Yet Kieu Apt');
  assert.equal(latinName(' PentStudio Tây Hồ ', 'ja'), 'PentStudio Tay Ho');
  assert.equal(latinName('46 Ngõ Yết Kiêu Apt', 'vi'), '46 Ngõ Yết Kiêu Apt');
  assert.equal(latinName('メトロ ポリス ハノイ', 'ja'), 'メトロ ポリス ハノイ');
  assert.equal(latinName('Đống Đa Tower', 'en'), 'Dong Da Tower');
  assert.equal(latinName('Lancaster Hanoi', 'en'), 'Lancaster Hanoi');
  assert.equal(latinName(null, 'en'), '');
  // H1 trang can ban JA: ten Latin co dau + chu Nhat -> chi bo dau phan Latin, chu Nhat (ke ca chu co dau nhay ガ, ド, プ) giu nguyen tung ky tu
  assert.equal(latinName('Vinhomes Nguyễn Chí Thanh - 7 階 (ID: 5423)', 'ja'), 'Vinhomes Nguyen Chi Thanh - 7 階 (ID: 5423)');
  assert.equal(latinName('Tây Hồ ガーデン ドンダー プラザ', 'ja'), 'Tay Ho ガーデン ドンダー プラザ');
  assert.equal(latinName('ガーデン ドンダー プラザ', 'ja'), 'ガーデン ドンダー プラザ');
  assert.equal(latinName('Kosmo – Tay Ho', 'en'), 'Kosmo – Tay Ho'); // gach dai khong phai dau tieng Viet
});

test('trang can EN / JA: title va mo ta tu sinh khong con dau tieng Viet; ban VI van co dau', () => {
  const a = { apartmentId: 5014, bedRoomQty: 2, bathRoomQty: 2, area: 90, price: 850, projectName: '46 Ngõ Yết Kiêu Apt', districtNameEn: 'Hoan Kiem District', districtName: 'Quận Hoàn Kiếm' };
  assert.equal(apartmentTitle(a, 'en'), '2BR Apartment for Rent at 46 Ngo Yet Kieu Apt (ID 5014)'); // dang co gia dai hon 72 ky tu nen khong chon
  assert.match(apartmentDescription(a, 'en', 'No. 46 Alley Yet Kieu, Hoan Kiem, Hanoi'), /^2-Bedroom apartment for rent at 46 Ngo Yet Kieu Apt, Hoan Kiem District, \$850\/month\./);
  const ja = { ...a, districtName: 'ホアンキエム区' };
  assert.match(apartmentTitle(ja, 'ja'), /^46 Ngo Yet Kieu Apt 2ベッドルーム/);
  assert.match(apartmentDescription(ja, 'ja'), /^46 Ngo Yet Kieu Aptの2ベッドルーム賃貸アパートです/);
  assert.match(apartmentTitle(a, 'vi'), /46 Ngõ Yết Kiêu Apt/);
  assert.match(apartmentDescription(a, 'vi'), /tại 46 Ngõ Yết Kiêu Apt/);
  for (const l of ['en', 'ja']) assert.doesNotMatch(apartmentTitle(l === 'ja' ? ja : a, l) + apartmentDescription(l === 'ja' ? ja : a, l), /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i, l);
});

test('trang toa EN / JA: mo ta tu sinh cung khong dau', () => {
  const pd = { projectName: '46 Ngõ Yết Kiêu Apt', beedRoom: '2 phòng ngủ' };
  assert.match(projectDescription(pd, 'en', { total: 2, min: 800, max: 900 }, 'No. 46 Alley Yet Kieu'), /^Apartments for rent at 46 Ngo Yet Kieu Apt, No\. 46 Alley Yet Kieu\./);
  assert.match(projectDescription(pd, 'ja', { total: 2, min: 800, max: 900 }), /^46 Ngo Yet Kieu Aptの賃貸アパート情報です。/);
  assert.match(projectDescription(pd, 'vi', { total: 2, min: 800, max: 900 }), /tại 46 Ngõ Yết Kiêu Apt/);
});
