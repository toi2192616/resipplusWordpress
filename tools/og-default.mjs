// Anh chia se mac dinh (og:image) cho trang KHONG co anh noi dung (lien he, danh ba toa nha, chinh sach...), 11/12/2026.
// public/img/og-{vi,en,ja}.png 1200x630 - layout.mjs dung khi trang khong truyen anh va noi dung khong co anh.
// Chi dung logo + chu (khong anh ban do/anh ben ngoai). Chay lai khi doi logo, khau hieu hoac so dien thoai:
//   node tools/og-default.mjs
// Chup bang Chrome headless rieng (ho so tam), KHONG dong Chrome cua nguoi dung.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const f = (p) => pathToFileURL(path.join(ROOT, 'public', p)).href;

// Chi su that da co tren site (ldOrganization / llms.txt). JA kinh ngu.
const TEXT = {
  vi: { h: 'Căn hộ cho thuê tại Hà Nội', s: 'Căn hộ dịch vụ 5 sao, chung cư cao cấp và các căn do Property Plus vận hành. Người thuê không mất phí môi giới.', since: 'Từ 2011' },
  en: { h: 'Apartments for rent in Hanoi', s: 'Five-star serviced apartments, premium condominiums and homes run by Property Plus. No brokerage fee for tenants.', since: 'Since 2011' },
  ja: { h: 'ハノイの賃貸アパート', s: '五つ星サービスアパート、高級コンドミニアム、当社運営のお部屋をご紹介しております。<br>仲介手数料は無料です。', since: '2011年創業' },
};

const page = (lang, x) => `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><style>
@font-face { font-family: Prata; src: url(${f('fonts/prata-400-latin.woff2')}) format('woff2'); unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F; }
@font-face { font-family: Prata; src: url(${f('fonts/prata-400-vietnamese.woff2')}) format('woff2'); unicode-range: U+0102-0103, U+0110-0111, U+0128-0129, U+0168-0169, U+01A0-01A1, U+01AF-01B0, U+0300-0301, U+0303-0304, U+0308-0309, U+0323, U+0329, U+1EA0-1EF9, U+20AB; }
@font-face { font-family: BVP; src: url(${f('fonts/be-vietnam-pro-400-latin.woff2')}) format('woff2'); unicode-range: U+0000-00FF, U+2000-206F; }
@font-face { font-family: BVP; src: url(${f('fonts/be-vietnam-pro-400-vietnamese.woff2')}) format('woff2'); unicode-range: U+0102-0103, U+0110-0111, U+0128-0129, U+0168-0169, U+01A0-01A1, U+01AF-01B0, U+0300-0301, U+0303-0304, U+0308-0309, U+0323, U+0329, U+1EA0-1EF9, U+20AB; }
@font-face { font-family: BVP; font-weight: 600; src: url(${f('fonts/be-vietnam-pro-600-latin.woff2')}) format('woff2'); unicode-range: U+0000-00FF, U+2000-206F; }
html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; }
body { background: radial-gradient(120% 140% at 100% 0%, #1B2A38 0%, #0A1219 60%); color: #F3F5F7; font-family: BVP, 'Yu Gothic UI', 'Yu Gothic', Meiryo, sans-serif; position: relative; }
.wrap { position: absolute; inset: 72px 88px 64px; display: flex; flex-direction: column; }
.logo { width: 118px; height: auto; }
h1 { margin: auto 0 22px; font: 400 76px/1.12 Prata, 'Yu Mincho', serif; letter-spacing: -.005em; max-width: 980px; }
:lang(ja) h1 { font-family: 'Yu Mincho', 'MS Mincho', serif; font-weight: 600; font-size: 72px; }
p { margin: 0; font-size: 27px; line-height: 1.5; color: #C9D3DC; max-width: 960px; }
.foot { margin-top: 40px; padding-top: 22px; border-top: 1px solid #33475A; display: flex; gap: 28px; font-size: 24px; color: #E4B866; font-weight: 600; letter-spacing: .02em; }
.foot span + span::before { content: '·'; margin-right: 28px; color: #7F95A8; }
</style></head><body><div class="wrap">
<img class="logo" src="${f('img/logo-gold-text.png')}" alt="">
<h1>${x.h}</h1><p>${x.s}</p>
<div class="foot"><span>propertyplus.com.vn</span><span>08 5666 2566</span><span>${x.since}</span></div>
</div></body></html>`;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pp-og-'));
for (const [lang, x] of Object.entries(TEXT)) {
  const html = path.join(tmp, `og-${lang}.html`);
  fs.writeFileSync(html, page(lang, x));
  const out = path.join(ROOT, 'public', 'img', `og-${lang}.png`);
  const r = spawnSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--allow-file-access-from-files',
    `--user-data-dir=${path.join(tmp, 'profile')}`, '--window-size=1200,630', '--virtual-time-budget=3000', `--screenshot=${out}`, pathToFileURL(html).href], { encoding: 'utf8', timeout: 60000 });
  if (!fs.existsSync(out)) { console.error(lang, 'FAILED', r.stderr?.slice(-400)); process.exitCode = 1; continue; }
  console.log(`${path.relative(ROOT, out)}  ${Math.round(fs.statSync(out).size / 1024)} KB`);
}
fs.rmSync(tmp, { recursive: true, force: true });
