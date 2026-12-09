// Khung trang chung: <head> (the SEO), header (menu khu vuc/toa nha tu API), footer (lien he, chinh sach, quan).
// Menu/footer in thang ra HTML tu server -> Google doc duoc toan bo lien ket noi bo nhu site goc.
import { esc, img } from './util.mjs';
import { tFor, paths, LANGS } from './i18n.mjs';
import { getFooter } from './api.mjs';
import { getNav } from './menu.mjs';
import { seoHead } from './seo.mjs';
import { icon } from './page-parts.mjs';
import { svcMenu, L as svcL } from './svc-data.mjs';
import { consultants, conciergeHtml, chatIcon, telHref, fmtTel, ZALO_URL, MESSENGER_URL } from './concierge.mjs';
import { asset, cssBundle } from './assets.mjs';

export const LEAFLET_CSS = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
export const LEAFLET_JS = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';
// Tieu de tieng Nhat: Shippori Mincho tu Google (bo chu Nhat chia ~120 lat, chi tai lat can dung), chi nap tren trang /ja.
const JA_FONT = 'https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@600&display=swap';
const LANG_NAME = { ja: '日本語', en: 'EN', vi: 'VI' };
const LANG_FULL = { ja: '日本語', en: 'English', vi: 'Tiếng Việt' };


function langSwitch(lang, alts, cls) {
  const t = tFor(lang);
  return `<div class="${cls}" role="group" aria-label="${t('Ngôn ngữ', 'Language', '言語')}">${['ja', 'en', 'vi'].map((l) => {
    const href = alts?.[l] || paths(l).home;
    return l === lang
      ? `<a href="${esc(href)}" aria-current="true" lang="${l}">${LANG_NAME[l]}</a>`
      : `<a href="${esc(href)}" hreflang="${l}" lang="${l}" title="${LANG_FULL[l]}">${LANG_NAME[l]}</a>`;
  }).join('')}</div>`;
}

// Mega "Can ho tai Ha Noi": giong menu web chinh (quan, loai/vung can ho, so phong ngu, toa nha pho bien, toa nha cao cap) - moi link in ra HTML.
function megaAreas(lang, nav) {
  const t = tFor(lang), p = paths(lang);
  const col = (h, items, extra = '', cls = '') => items.length ? `<div class="mega__col${cls}"><p class="mega__h">${h}</p><ul>${items.map((x) => `<li><a href="${esc(x.href)}">${esc(x.label)}</a></li>`).join('')}</ul>${extra}</div>` : '';
  return `<div class="mega" id="mega-areas" role="region" aria-label="${t('Căn hộ tại Hà Nội', 'Apartments in Hanoi', 'ハノイのアパートメント')}">
    <div class="mega__in">
      ${col(t('Theo quận', 'By district', '区から探す'), nav.districts, `<a class="mega__all" href="${p.province('ha-noi')}">${t('Xem tất cả', 'See all', 'すべてを見る')} ${icon.arrow}</a>`)}
      ${col(t('Loại căn hộ & khu vực', 'Type & neighbourhood', 'タイプ・エリア'), nav.kinds)}
      ${col(t('Số phòng ngủ', 'Bedrooms', '間取り'), nav.rooms, `<a class="mega__all mega__all--map" href="${p.list}">${icon.map} ${t('Tìm trên bản đồ', 'Map search', '地図で探す')}</a>`)}
      ${col(t('Khu đô thị & tòa nhà phổ biến', 'Popular developments', '人気の物件'), nav.buildings)}
      ${col(t('Tòa nhà cao cấp', 'Luxury residences', '高級レジデンス'), nav.luxury, `<a class="mega__all" href="${p.buildings}">${t('Xem tất cả tòa nhà', 'View all buildings', 'すべての建物を見る')} ${icon.arrow}</a>`)}
    </div>
  </div>`;
}

// Menu nho (Dich vu / Chu nha) - cung co che mo/dong voi mega (site.js: .has-mega).
function dropMenu(id, label, items) {
  return `<div class="mega mega--drop" id="${id}" role="region" aria-label="${esc(label)}"><ul class="drop">${items.map((x) => `<li><a href="${esc(x.href)}">${esc(x.label)}</a></li>`).join('')}</ul></div>`;
}

function header({ lang, nav, alts, menu }) {
  const t = tFor(lang), p = paths(lang);
  const cur = (...k) => (k.includes(nav) ? ' aria-current="page"' : '');
  const caret = (id, label) => `<button class="nav__caret" type="button" aria-expanded="false" aria-controls="${id}"><span class="sr">${label}</span>${icon.chev}</button>`;
  const svc = svcMenu(lang, 'service'), own = svcMenu(lang, 'owner');
  const L = svcL(lang);
  return `<header class="hdr">
  <div class="hdr__in">
    <a class="brand" href="${p.home}"><img src="/assets/img/logo-pin.png" alt="" width="30" height="36"><span>Property Plus</span></a>
    <nav class="hdr__nav" id="hdr-nav" aria-label="${t('Điều hướng chính', 'Main', 'メイン')}">
      <ul class="nav">
        <li class="has-mega"><a class="nav__a" href="${p.province('ha-noi')}"${cur('areas', 'finder')}>${t('Căn hộ tại Hà Nội', 'Apartments in Hanoi', 'ハノイのアパートメント')}</a>${caret('mega-areas', t('Mở danh mục căn hộ', 'Open apartments menu', 'アパートメニューを開く'))}${megaAreas(lang, menu)}</li>
        <li class="nav__opt"><a class="nav__a" href="${p.buildings}"${cur('buildings')}>${t('Tòa nhà', 'Buildings', '建物一覧')}</a></li>
        <li><a class="nav__a" href="${p.ours}"${cur('ours')}>${t('Dự án của chúng tôi', 'Our residences', '自社運営物件')}</a></li>
        <li class="has-mega has-drop"><a class="nav__a" href="${esc(svc[0].href)}"${cur('service')}>${esc(L('Dịch vụ'))}</a>${caret('drop-svc', t('Mở menu dịch vụ', 'Open services menu', 'サービスメニューを開く'))}${dropMenu('drop-svc', L('Dịch vụ'), svc)}</li>
        <li class="has-mega has-drop"><a class="nav__a" href="${esc(own[0].href)}"${cur('owner')}>${esc(L('Chủ nhà'))}</a>${caret('drop-own', t('Mở menu chủ nhà', 'Open owners menu', 'オーナーメニューを開く'))}${dropMenu('drop-own', L('Chủ nhà'), own)}</li>
        <li><a class="nav__a" href="${p.blogs}"${cur('blogs')}>${t('Blog', 'Blog', 'ブログ')}</a></li>
        <li><a class="nav__a" href="${p.about}"${cur('about')}>${t('Về chúng tôi', 'About us', '企業情報')}</a></li>
        <li><a class="nav__a" href="${p.contact}"${cur('contact')}>${t('Liên hệ', 'Contact', 'お問い合わせ')}</a></li>
      </ul>
      ${langSwitch(lang, alts, 'langs langs--menu')}
    </nav>
    <div class="hdr__end">
      <a class="hdr__fav" href="${p.favourite}" aria-label="${t('Danh sách đã lưu', 'Saved residences', '保存した物件')}">${icon.heart}<span class="hdr__n" data-fav-n hidden>0</span></a>
      ${langSwitch(lang, alts, 'langs')}
      <button class="hdr__burger" type="button" aria-expanded="false" aria-controls="hdr-nav" aria-label="${t('Mở menu', 'Open menu', 'メニューを開く')}">${icon.menu}</button>
    </div>
  </div>
</header>`;
}

const SOCIAL = [
  ['Facebook', 'facebook', '<path d="M14 8h3V4h-3a4 4 0 0 0-4 4v2H7v4h3v6h4v-6h3l1-4h-4V8Z"/>'],
  ['YouTube', 'youtube', '<path d="M21 8.2a2.7 2.7 0 0 0-1.9-1.9C17.4 6 12 6 12 6s-5.4 0-7.1.3A2.7 2.7 0 0 0 3 8.2 28 28 0 0 0 2.7 12c0 1.3.1 2.5.3 3.8a2.7 2.7 0 0 0 1.9 1.9C6.6 18 12 18 12 18s5.4 0 7.1-.3a2.7 2.7 0 0 0 1.9-1.9c.2-1.3.3-2.5.3-3.8s-.1-2.5-.3-3.8Z"/><path d="m10 15 5-3-5-3v6Z"/>'],
  ['Instagram', 'instagram', '<rect x="4" y="4" width="16" height="16" rx="4.5"/><circle cx="12" cy="12" r="3.6"/><circle cx="17" cy="7" r=".6" fill="currentColor"/>'],
];
const LINE_URL = 'https://line.me/ti/p/TAkfiXNubz';

/** Footer: lien he (2 duong day: Viet-Anh va tieng Nhat), quan, cong ty, chinh sach, mang xa hoi. */
export async function siteFooter(lang) {
  const t = tFor(lang), p = paths(lang);
  const [f, fvi, nav, cc] = await Promise.all([getFooter(lang), lang === 'vi' ? null : getFooter('vi'), getNav(lang), consultants(lang)]);
  const c = f?.company || {};
  const viAlias = new Map((fvi?.myHistories || []).map((h) => [h.id, h.alias]));
  const policies = (f?.myHistories || []).map((h) => ({ title: String(h.title || '').trim(), alias: String(h.alias || viAlias.get(h.id) || '').trim(), id: h.id })).filter((h) => h.title && h.alias);
  const social = SOCIAL.map(([n, k, d]) => [n, c[k], d]).filter(([, u]) => /^https?:/.test(String(u || '')));
  const L = svcL(lang);
  return `<footer class="ftr">
  <div class="ftr__in">
    <div class="ftr__brand">
      <a class="brand brand--ftr" href="${p.home}"><img src="/assets/img/logo-pin.png" alt="" width="30" height="36" loading="lazy"><span>Property Plus</span></a>
      <p class="ftr__co">${esc(String(c.companyName || '').trim())}</p>
      <p class="ftr__addr">${esc(String(c.address || '').trim())}</p>
      <ul class="ftr__social" aria-label="${t('Mạng xã hội và nhắn tin', 'Social media and chat', 'SNS・チャット')}">
        ${social.map(([n, u, d]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener" aria-label="${n}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg></a></li>`).join('')}
        <li><a href="${LINE_URL}" target="_blank" rel="noopener" aria-label="LINE">${chatIcon.line}</a></li>
        <li><a href="${ZALO_URL}" target="_blank" rel="noopener" aria-label="Zalo">${chatIcon.zalo}</a></li>
        <li><a href="${MESSENGER_URL}" target="_blank" rel="noopener" aria-label="Messenger">${chatIcon.messenger}</a></li>
      </ul>
    </div>
    <div class="ftr__col ftr__col--contact">
      <p class="ftr__h">${t('Chuyên viên tư vấn', 'Your consultants', '担当コンサルタント')}</p>
      ${cc.people.length ? `<ul class="ftr__people">${cc.people.map((x) => `<li><img src="${esc(x.photo)}" alt="" width="48" height="48" loading="lazy" decoding="async"><span><span class="ftr__pn">${esc(x.name)}</span><span class="ftr__pr">${esc(x.role)}</span></span></li>`).join('')}</ul>` : ''}
      <ul class="ftr__list">
        ${cc.phones.map((x) => `<li><span>${esc(x.label)}</span><a href="${telHref(x.v)}">${esc(fmtTel(x.v))}</a></li>`).join('')}
        ${cc.care.phones.length ? `<li><span>${t('Chăm sóc khách hàng', 'Customer care', 'カスタマーサポート')}</span>${cc.care.phones.map((n) => `<a href="${telHref(n)}">${esc(fmtTel(n))}</a>`).join(' · ')}</li>` : ''}
        ${cc.emails.map((x) => `<li><span>${esc(x.label)}</span><a href="mailto:${esc(x.v)}">${esc(x.v)}</a></li>`).join('')}
        <li><span>${t('Giờ làm việc', 'Office hours', '営業時間')}</span>${t('Thứ 2 – Thứ 6, 8:30–17:30', 'Mon – Fri, 8:30–17:30', '月〜金 8:30〜17:30')}</li>
      </ul>
    </div>
    <div class="ftr__col">
      <p class="ftr__h">${t('Tìm căn hộ', 'Find an apartment', 'お部屋を探す')}</p>
      <ul class="ftr__links ftr__links--2">${nav.districts.map((d) => `<li><a href="${esc(d.href)}">${esc(d.label)}</a></li>`).join('')}</ul>
    </div>
    <div class="ftr__col">
      <p class="ftr__h">${esc(L('Dịch vụ'))}</p>
      <ul class="ftr__links">
        ${svcMenu(lang, 'service').map((x) => `<li><a href="${esc(x.href)}">${esc(x.label)}</a></li>`).join('')}
      </ul>
      <p class="ftr__h ftr__h--2">${esc(L('Chủ nhà'))}</p>
      <ul class="ftr__links">
        ${svcMenu(lang, 'owner').map((x) => `<li><a href="${esc(x.href)}">${esc(x.label)}</a></li>`).join('')}
      </ul>
    </div>
    <div class="ftr__col">
      <p class="ftr__h">Property Plus</p>
      <ul class="ftr__links">
        <li><a href="${p.about}">${t('Về chúng tôi', 'About us', '企業情報')}</a></li>
        <li><a href="${p.ours}">${t('Dự án của chúng tôi', 'Our residences', '自社運営物件')}</a></li>
        <li><a href="${p.buildings}">${t('Tất cả tòa nhà', 'All buildings', 'すべての建物')}</a></li>
        <li><a href="${p.blogs}">Blog</a></li>
        <li><a href="${p.contact}">${t('Liên hệ', 'Contact', 'お問い合わせ')}</a></li>
        <li><a href="${p.favourite}">${t('Trang yêu thích', 'Favourite page', 'お気に入り')}</a></li>
        ${policies.map((h) => `<li><a href="${esc(p.aboutSub(h.alias, h.id))}">${esc(h.title)}</a></li>`).join('')}
      </ul>
    </div>
  </div>
  <p class="ftr__legal">© ${new Date().getFullYear()} Property Plus. ${t('Giá và tình trạng căn hộ cập nhật trực tiếp từ hệ thống quản lý.', 'Prices and availability come live from our management system.', '賃料と空室状況は管理システムから随時更新しております。')} <span class="ftr__map">${t('Bản đồ', 'Map tiles', '地図')} © Esri</span></p>
</footer>`;
}

/**
 * layout({ lang, title, desc, canonical, alts, robots, image, ogType, jsonld[], nav, body, css[], js[], map, app, head, bodyClass })
 *  - alts: { vi, en, ja } duong dan cung trang o cac ngon ngu (hreflang + nut doi ngon ngu). Thieu -> nut tro ve trang chu ngon ngu do.
 *  - app: trang ban do toan man hinh (footer khong in o cuoi, trang tu chen vao cot danh sach).
 */
export async function layout(o) {
  const { lang = 'en', title, desc = '', alts = {}, nav = '', body, css = [], js = [], map = false, app = false, head = '', bodyClass = '' } = o;
  const t = tFor(lang);
  const [menu, ft, cc] = await Promise.all([getNav(lang), app ? '' : siteFooter(lang), conciergeHtml(lang).catch(() => '')]);
  const seo = seoHead({ lang, canonical: o.canonical, alts, robots: o.robots, title, desc, image: o.image, type: o.ogType, jsonld: o.jsonld || [] });
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
${desc ? `<meta name="description" content="${esc(desc)}">` : ''}
${seo}
<meta name="theme-color" content="#0D1C27">
<link rel="icon" href="/assets/img/favicon.png">
<link rel="preload" href="/assets/fonts/be-vietnam-pro-400-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/prata-400-latin.woff2" as="font" type="font/woff2" crossorigin>
${map ? `<link rel="preconnect" href="https://app.propertyplus.com.vn"><link rel="preconnect" href="https://server.arcgisonline.com">` : ''}
${lang === 'ja' ? `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="${JA_FONT}" media="print" data-async-css><noscript><link rel="stylesheet" href="${JA_FONT}"></noscript>` : ''}
${map ? `<link rel="stylesheet" href="${LEAFLET_CSS}" crossorigin>` : ''}
<link rel="stylesheet" href="${cssBundle(['fonts', 'site', ...css])}">
${head}
</head>
<body class="lang-${lang}${bodyClass ? ' ' + bodyClass : ''}${app ? ' is-app' : ''}" data-lang="${lang}">
<a class="skip" href="#main">${t('Bỏ qua điều hướng', 'Skip to content', '本文へ移動')}</a>
${header({ lang, nav, alts, menu })}
<main id="main">${body}</main>
${ft}
${cc}
${map ? `<script src="${LEAFLET_JS}" crossorigin></script><script src="${asset('js/map-core.js')}"></script>` : ''}
<script src="${asset('js/site.js')}" defer></script>
${js.map((j) => `<script src="${asset(`js/${j}`)}" defer></script>`).join('\n')}
</body>
</html>`;
}

export { LANGS, img };
