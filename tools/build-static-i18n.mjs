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
    'Đưa giải pháp và phương án xử lý chỉ trong 02 tiếng': ['Responding solution or result to customer within 02 hours', 'We reply with a solution or a result within 2 hours'],
    'Xử lý rác và các vật dụng không sử dụng trong căn hộ': ['Disposing of garbare and unused items in the apartment', 'Removing rubbish and unwanted items from the apartment'],
    'Hút bụi': ['Vacuum cleaner', 'Vacuuming'],
    'Hút bụi sàn và lau sạch các bề mặt trong nhà, ban công và lô gia': ['Cleaning and vaccuming floors and indoor surfaces, balcony and loggia', 'Vacuuming floors and wiping indoor surfaces, balcony and loggia'],
    'Tường, rèm, cửa, két, đồng hồ, điều khiển': ['Wall, curtain, door, safety boxe, clock, and remote control', 'Wall, curtain, door, safe, clock, and remote control'],
    'Chuyên viên sẽ liên hệ ngay với bạn khi nhận thông tin': ['Consultant will contact you as soon as you receive the information', 'A consultant will contact you as soon as we receive your information'],
  },
  ja: {
    'Các vấn đề hành chính sẽ không còn là mối bận tâm, vì Property Plus sẽ hỗ trợ': ['弊社は下記のことをサポートしますので、手続きや税金などは問題になりません。', '当社は下記のことをサポートしますので、手続きや税金などは問題になりません。'],
  },
};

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
  console.log(lang, 'keys', keys.size, 'translated', Object.keys(out[lang]).length, 'missing', miss);
}
fs.writeFileSync(path.join(ROOT, 'data', 'i18n-static.json'), JSON.stringify(out, null, 1));
console.log('-> data/i18n-static.json');
