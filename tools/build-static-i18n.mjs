// Sinh data/i18n-static.json: ban dich en/ja cho cac chuoi tinh cua trang Dich vu / Chu nha (port tu theme WP Resi).
// Nguon giong het pplus_localize() cua theme: tu dien Admin {lang}/Home/GetLangApi -> bang bo sung inc/i18n-extra.php -> khoa goc.
// Chay: node tools/build-static-i18n.mjs "<thu muc theme propertyplus-resi>" [duong-dan-php.exe]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { apiGet } from '../src/api.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const theme = process.argv[2];
const php = process.argv[3] || 'php';
if (!theme) { console.error('Thieu duong dan theme'); process.exit(1); }

const FILES = ['parts/service-the-management.php', 'parts/service-housekeeping.php', 'parts/service-techical.php', 'parts/service-register.php',
  'parts/owner-benefit.php', 'parts/owner-register-leasing.php', 'inc/service-route.php', 'inc/owner-route.php', 'page-service.php', 'page-owner.php'];
const keys = new Set();
for (const f of FILES) {
  const src = fs.readFileSync(path.join(theme, f), 'utf8');
  for (const m of src.matchAll(/pplus_localize\('((?:[^'\\]|\\.)*)'\)/g)) keys.add(m[1].replace(/\\'/g, "'"));
  // Mang tieu de / alias goc trong *-route.php: "N => 'chuoi'"
  if (/route\.php$/.test(f)) for (const m of src.matchAll(/\d+\s*=>\s*'((?:[^'\\]|\\.)*)'/g)) keys.add(m[1].replace(/\\'/g, "'"));
}
// Them chuoi dung chung tren 2 trang moi
for (const k of ['Dịch vụ', 'Chủ nhà', 'Trang chủ']) keys.add(k);

// Bang bo sung cua theme: chay PHP voi ABSPATH gia de lay mang tra ve.
// Kem bang "sua dich may" (pplus_dictionary_corrections): chi thay khi tu dien API van con chuoi cu.
let extra = { en: {}, ja: {} }, fix = { en: {}, ja: {} };
try {
  const code = `define('ABSPATH', '/'); require ${JSON.stringify(path.join(theme, 'inc/i18n-extra.php'))}; echo json_encode(['extra' => ['en' => pplus_extra_dictionary('en'), 'ja' => pplus_extra_dictionary('ja')], 'fix' => ['en' => (object) pplus_dictionary_corrections('en'), 'ja' => (object) pplus_dictionary_corrections('ja')]], JSON_UNESCAPED_UNICODE);`;
  ({ extra, fix } = JSON.parse(execFileSync(php, ['-r', code], { encoding: 'utf8' })));
} catch (e) { console.warn('Khong doc duoc i18n-extra.php:', e.message); }

// 22/12/2026: sua loi chinh ta / dich sai cua tu dien Admin (en); 24/12/2026: ban ja tu goi cong ty la 当社 nhu cac trang khac. [chuoi cu, chuoi dung]: chi thay khi nguon con dung chuoi cu -> Admin sua roi thi lay theo Admin.
const FIX_TEXT = {
  en: {
    'Đại diện khách hàng làm việc với chính quyền sở tại về việc lưu trú và các thủ tục hành chính': ['Representing customer to work with local authorities on residence permit registration, to perform administrative produres', 'Representing customer to work with local authorities on residence permit registration, to handle administrative procedures'],
    'Xử lý rác và các vật dụng không sử dụng trong căn hộ': ['Disposing of garbare and unused items in the apartment', 'Removing rubbish and unwanted items from the apartment'],
    'Hút bụi': ['Vacuum cleaner', 'Vacuuming'],
    'Hút bụi sàn và lau sạch các bề mặt trong nhà, ban công và lô gia': ['Cleaning and vaccuming floors and indoor surfaces, balcony and loggia', 'Vacuuming floors and wiping indoor surfaces, balcony and loggia'],
    'Tường, rèm, cửa, két, đồng hồ, điều khiển': ['Wall, curtain, door, safety boxe, clock, and remote control', 'Wall, curtain, door, safe, clock, and remote control'],
  },
  ja: {
    // buoc da co so 01, 02 tren trang
    'Tiếp nhận thông tin': ['1.ホットラインへ連絡', 'ホットラインへ連絡'],
    'Kiểm tra và đưa phương án xử lý': ['2.問題確認と解決', '問題確認と解決'],
    'Các vấn đề hành chính sẽ không còn là mối bận tâm, vì Property Plus sẽ hỗ trợ': ['弊社は下記のことをサポートしますので、手続きや税金などは問題になりません。', '当社は下記のことをサポートしますので、手続きや税金などは問題になりません。'],
  },
};

// Chu rieng cua web moi, khong co trong theme / tu dien Admin (viec 59, 27/12/2026, Loi duyet chu). [khoa cu cua theme thay the, vi, en, ja]:
// khoa cu bi bo khoi tu dien, khoa moi lay dung ban dich o day.
const OWN = [
  ["Ứng dụng công nghệ", "Dùng được ở mọi tòa nhà", "Open to any building", "どの建物でもご利用可能"],
  ["Sử dụng App Property Plus (Android và iOS) để nhanh chóng chuyển giao thông tin và theo dõi quá trình", "Khách đang ở tòa nhà không do Property Plus vận hành cũng dùng được dịch vụ quản lý.", "You can use our management service even if you live in a building we do not operate.", "当社が運営していない建物にお住まいのお客様も、管理サービスをご利用いただけます。"],
  ["Đưa giải pháp và phương án xử lý chỉ trong 02 tiếng", "Đưa giải pháp và phương án xử lý trong 2 giờ, tính trong giờ làm việc", "We reply with a solution or a result within 2 hours during office hours", "営業時間内は、2時間以内に解決方法または結果をお伝えいたします。"],
  [null, "Bạn có thể đặt riêng dịch vụ dọn phòng, không cần dùng kèm dịch vụ khác.", "You can book housekeeping on its own, without any other service.", "ハウスキーピングのみのお申込みも承っております。"],
  ["Tiếp nhận các vấn đề phát sinh tại căn hộ qua ứng dụng mobile app của Property Plus.", "Tiếp nhận các vấn đề phát sinh tại căn hộ qua hotline.", "Call our hotline to report any problem in the apartment.", "お部屋で問題が生じた際は、ホットラインにてご連絡を承ります。"],
  ["Nhân viên kỹ thuật đến căn hộ kiểm tra và đưa ra các phương án xử lý trong vòng hai giờ (ngoại trừ trường hợp đặc biệt).", "Nhân viên kỹ thuật đến căn hộ kiểm tra và đưa ra phương án xử lý trong vòng 2 giờ, tính trong giờ làm việc.", "A technician comes to the apartment, checks the problem and proposes a solution within 2 hours during office hours.", "技術スタッフがお部屋にお伺いして状況を確認し、営業時間内は2時間以内に対応方法をご提案いたします。"],
  // viec 61 (27/12/2026, Loi tra loi cau 67): ban dem co hotline va co nguoi den khi khan cap, sua thuong trong gio lam viec
  [null, "Sự cố khẩn cấp ban đêm", "Urgent problems at night", "夜間の緊急対応"],
  [null, "Hotline nghe máy 24/7. Việc không thể đợi đến sáng, như vỡ ống nước trên trần hay nước ngập vào nhà, chúng tôi sắp xếp nhân viên đến trong đêm. Các việc sửa chữa khác làm trong giờ làm việc.", "Our hotline answers 24/7. If it cannot wait until morning, such as a burst pipe in the ceiling or water flooding your home, we arrange for staff to come that night. Other repairs are done during office hours.", "ホットラインは24時間承っております。天井の水道管の破裂や室内への浸水など、朝までお待ちいただけない緊急時には、夜間でもスタッフの訪問を手配いたします。その他の修理は営業時間内に対応いたします。"],
  ["Chuyên viên sẽ liên hệ ngay với bạn khi nhận thông tin", "Trong giờ làm việc, chuyên viên thường gọi lại trong vòng 2 giờ.", "During office hours, a consultant usually calls back within 2 hours.", "営業時間内は、通常2時間以内に担当者よりお電話を差し上げます。"],
  // viec 79 (29/12/2026): ten muc owner-1 noi ro la quan ly can ho; duong dan (loi-ich-chu-nha) giu nguyen
  ["Lợi ích của chủ nhà", "Quản lý căn hộ cho chủ nhà", "Property Management", "賃貸管理"],
];
for (const [old] of OWN) keys.delete(old);

const out = { _note: 'Sinh boi tools/build-static-i18n.mjs - khong sua tay; chay lai khi theme/Admin doi ban dich.', en: {}, ja: {} };
for (const lang of ['en', 'ja']) {
  const r = await apiGet(`${lang}/Home/GetLangApi`, {}, 0, 30000);
  const rows = r?.result || [];
  const dict = new Map(rows.map((x) => [String(x.name), String(x.value ?? x.name)]));
  for (const [k, [old, neu]] of Object.entries(fix[lang] || {})) if (String(dict.get(k) || '').trim() === old) dict.set(k, neu);
  let miss = 0;
  for (const k of keys) {
    const v = dict.get(k) ?? extra[lang]?.[k];
    const f = FIX_TEXT[lang]?.[k];
    if (v && v !== k) out[lang][k] = f && v.trim() === f[0] ? f[1] : v; else miss++;
  }
  for (const [, vi, en, ja] of OWN) out[lang][vi] = lang === 'ja' ? ja : en;
  console.log(lang, 'keys', keys.size, 'translated', Object.keys(out[lang]).length, 'missing', miss);
}
fs.writeFileSync(path.join(ROOT, 'data', 'i18n-static.json'), JSON.stringify(out, null, 1));
console.log('-> data/i18n-static.json');
