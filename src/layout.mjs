// Khung trang chung: <head> (the SEO), header (menu khu vuc/toa nha tu API), footer (lien he, chinh sach, quan).
// Menu/footer in thang ra HTML tu server -> Google doc duoc toan bo lien ket noi bo nhu site goc.
import { esc, img, decodeEntities, fitDesc } from './util.mjs';
import { tFor, paths, LANGS } from './i18n.mjs';
import { getFooter } from './api.mjs';
import { getNav } from './menu.mjs';
import { liveAlts, relink } from './redirects.mjs';
import { seoHead, business } from './seo.mjs';
import { wrongLang } from './detail-parts.mjs';
import { icon } from './page-parts.mjs';
import { svcMenu, L as svcL } from './svc-data.mjs';
import { consultants, conciergeHtml, chatIcon, telHref, fmtTel, ZALO_URL, MESSENGER_URL } from './concierge.mjs';
import { asset, cssBundle } from './assets.mjs';
import { LIGHT } from './theme.mjs';
import { fx, vndOn } from './fx.mjs';
import { gtmHead, gtmBody, GTM_ID, GSC_VERIFY, CONVERSION_PATH } from './tracking.mjs';
import { visitAttrs } from './visit-log.mjs';

// Leaflet 1.9.4 tu phuc vu (9/12/2026, truoc la cdnjs): bo 1 ket noi ra ngoai chan hien thi (~0,5-0,9 s tren dien thoai).
// CSS nam trong file CSS gop cua trang (ten 'leaflet', xem src/assets.mjs); file goc + giay phep o public/vendor/leaflet-1.9.4/.
export const LEAFLET_JS = 'vendor/leaflet-1.9.4/leaflet.min.js';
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

// Mega "Cho thue can ho Ha Noi" (chu doi o viec 77, 28/12/2026: link o moi trang phai co "for rent" / 賃貸): giong menu web chinh (quan, loai/vung can ho, so phong ngu, toa nha pho bien, toa nha cao cap) - moi link in ra HTML.
function megaAreas(lang, nav) {
  const t = tFor(lang), p = paths(lang);
  const col = (h, items, extra = '', cls = '') => items.length ? `<div class="mega__col${cls}"><p class="mega__h">${h}</p><ul>${items.map((x) => `<li><a href="${esc(x.href)}">${esc(x.label)}</a></li>`).join('')}</ul>${extra}</div>` : '';
  return `<div class="mega" id="mega-areas" role="region" aria-label="${t('Cho thuê căn hộ Hà Nội', 'Apartments for rent in Hanoi', 'ハノイの賃貸アパート')}">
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

// 12/12: Admin tra dia chi cong ty bang tieng Viet cho ca 3 ngon ngu -> chan trang EN/JA (moi trang) hien dia chi tieng Viet.
// Admin chua dich thi dung ban dich co dinh (giong trang lien he, seo.mjs business()). Ten phap ly cong ty giu nguyen (ten dang ky).
export const OFFICE_JA = 'ハノイ市ドンダー区タイソン通り292番地 キンドービル4階';
function officeAddr(lang, addr) {
  const a = String(addr || '').trim();
  if (lang === 'vi' || (a && !wrongLang(lang, a))) return a;
  return lang === 'ja' ? OFFICE_JA : business(lang).street;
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
        <li class="has-mega"><a class="nav__a" href="${p.province('ha-noi')}"${cur('areas', 'finder')}>${t('Cho thuê căn hộ Hà Nội', 'Apartments for rent in Hanoi', 'ハノイの賃貸アパート')}</a>${caret('mega-areas', t('Mở danh mục căn hộ', 'Open apartments menu', 'アパートメニューを開く'))}${megaAreas(lang, menu)}</li>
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
// Ten phap nhan: VI lay tu Admin (Thong tin doanh nghiep); EN/JA dung ten tieng Anh nhu footer web WP (pplus_localize), 13/12/2026.
// 13/12: tat cot "Chuyen vien tu van" o chan trang (nguoi + so + email + gio lam viec) theo yeu cau - da co o nut tu van noi,
// hop gia trang chi tiet va trang Lien he (so cham soc khach hang chuyen sang trang Lien he). Bat lai: true.
const FOOTER_CONSULTANTS = false;
const CO_NAME = { en: 'DAI LOI ESTATE CONSULTANT AND TRADING JSC', ja: 'DAI LOI ESTATE CONSULTANT AND TRADING JOINT STOCK COMPANY' };
// Ban do Google van phong o chan trang (13/12/2026, giong footer web WP: pplus_resi_map_embed_url / pplus_resi_map_link).
// Khung nhung nang ~500 KB / 16-32 request -> chi gan iframe khi chan trang toi gan man hinh va sau "load" (site.js [data-gmap]).
const gmapEmbed = (lang) => `https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d14898.552851937988!2d105.8228791!3d21.0071347!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3135ac83d7aaa7c9%3A0xee4412aece650f2e!2sPropertyPlus%20Viet%20Nam_Apartment%20for%20rent%20in%20Ha%20Noi!5e0!3m2!1s${lang}!2s!4v1696585344584!5m2!1s${lang}!2s`;
const gmapLink = (lang) => `https://www.google.com/maps?ftid=0x3135ac83d7aaa7c9:0xee4412aece650f2e&hl=${lang}`;

/** Footer: lien he (2 duong day: Viet-Anh va tieng Nhat), quan, cong ty, chinh sach, mang xa hoi. */
export async function siteFooter(lang) {
  const t = tFor(lang), p = paths(lang);
  const [f, fvi, nav, cc] = await Promise.all([getFooter(lang), lang === 'vi' ? null : getFooter('vi'), getNav(lang), FOOTER_CONSULTANTS ? consultants(lang) : null]);
  const c = f?.company || {};
  const viAlias = new Map((fvi?.myHistories || []).map((h) => [h.id, h.alias]));
  const policies = (f?.myHistories || []).map((h) => ({ title: String(h.title || '').trim(), alias: String(h.alias || viAlias.get(h.id) || '').trim(), id: h.id })).filter((h) => h.title && h.alias);
  const social = SOCIAL.map(([n, k, d]) => [n, c[k], d]).filter(([, u]) => /^https?:/.test(String(u || '')));
  const L = svcL(lang);
  return `<footer class="ftr${FOOTER_CONSULTANTS ? '' : ' ftr--4'}">
  <div class="ftr__in">
    <div class="ftr__brand">
      <a class="brand brand--ftr" href="${p.home}"><img src="/assets/img/logo-pin.png" alt="" width="30" height="36" loading="lazy" data-keep><span>Property Plus</span></a>
      <p class="ftr__co">${esc(lang === 'vi' ? String(c.companyName || '').trim() : CO_NAME[lang])}</p>
      <p class="ftr__addr">${esc(officeAddr(lang, c.address))}</p>
      <ul class="ftr__social" aria-label="${t('Mạng xã hội và nhắn tin', 'Social media and chat', 'SNS・チャット')}">
        ${social.map(([n, u, d]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener" aria-label="${n}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg></a></li>`).join('')}
        <li><a href="${LINE_URL}" target="_blank" rel="noopener" aria-label="LINE">${chatIcon.line}</a></li>
        <li><a href="${ZALO_URL}" target="_blank" rel="noopener" aria-label="Zalo">${chatIcon.zalo}</a></li>
        <li><a href="${MESSENGER_URL}" target="_blank" rel="noopener" aria-label="Messenger">${chatIcon.messenger}</a></li>
      </ul>
      <div class="ftr__gmap" data-gmap="${esc(gmapEmbed(lang))}"><a href="${esc(gmapLink(lang))}" target="_blank" rel="noopener">${t('Xem văn phòng trên Google Maps', 'Our office on Google Maps', 'Googleマップで事務所を見る')}</a></div>
    </div>
    ${FOOTER_CONSULTANTS ? `<div class="ftr__col ftr__col--contact">
      <p class="ftr__h">${t('Chuyên viên tư vấn', 'Your consultants', '担当コンサルタント')}</p>
      ${cc.people.length ? `<ul class="ftr__people">${cc.people.map((x) => `<li><img src="${esc(x.photo)}" alt="" width="48" height="48" loading="lazy" decoding="async"><span><span class="ftr__pn">${esc(x.name)}</span><span class="ftr__pr">${esc(x.role)}</span></span></li>`).join('')}</ul>` : ''}
      <ul class="ftr__list">
        ${cc.phones.map((x) => `<li><span>${esc(x.label)}</span><a href="${telHref(x.v)}">${esc(fmtTel(x.v))}</a></li>`).join('')}
        ${cc.care.phones.length || cc.care.email ? `<li><span>${t('Chăm sóc khách hàng', 'Customer care', 'カスタマーサポート')}</span>${cc.care.phones.map((n) => `<a href="${telHref(n)}">${esc(fmtTel(n))}</a>`).join(' · ')}${cc.care.email ? `${cc.care.phones.length ? '<br>' : ''}<a href="mailto:${esc(cc.care.email)}">${esc(cc.care.email)}</a>` : ''}</li>` : ''}
        ${cc.emails.map((x) => `<li><span>${esc(x.label)}</span><a href="mailto:${esc(x.v)}">${esc(x.v)}</a></li>`).join('')}
        <li><span>${t('Giờ làm việc', 'Office hours', '営業時間')}</span>${t('Thứ 2 – Thứ 6, 8:30–17:30', 'Mon – Fri, 8:30–17:30', '月〜金 8:30〜17:30')}</li>
      </ul>
    </div>` : ''}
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
 * Hoan anh duoi man hinh dau (9/12/2026, port tu theme WP Resi pplus_defer_lazy_imgs / ban Van phong 004cbfe):
 * Chrome tai SOM ca anh loading="lazy" trong vong ~1250-3000px quanh man hinh (3000px khi mang cham - dung truong hop
 * PageSpeed), nen hang chuc anh duoi trang van tai ngay tu dau, gianh bang thong voi anh lon dau trang (LCP).
 * Anh lazy co width/height -> src = khung SVG trong cung ti le (khong nhay bo cuc), anh that o data-pp-src (+ <noscript>);
 * site.js nap lai 1 GIAY sau "load" hoac ngay khi nguoi dung cuon/cham/bam phim. Googlebot van thay anh that (nap theo dong
 * ho, khong can cuon). Anh co data-keep (khung anh dau trang, the du an dau danh sach) giu nguyen lazy cua trinh duyet.
 */
const LAZY_IMG = /<img\b[^>]*\bloading="lazy"[^>]*>/gi;
function deferImgs(html) {
  let n = 0;
  const out = String(html || '').replace(LAZY_IMG, (tag) => {
    if (/\sdata-(keep|pp-src)\b/.test(tag)) return tag;
    const src = tag.match(/\ssrc="((?:https?:)?\/[^"]+)"/);
    const w = tag.match(/\swidth="(\d+)"/), h = tag.match(/\sheight="(\d+)"/);
    if (!src || !w || !h) return tag;
    n++;
    const ph = `data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 ${w[1]} ${h[1]}%27/%3E`;
    const lazy = tag.replace(src[0], ` src="${ph}" data-pp-src="${src[1]}"`).replace(/\ssrcset="/, ' data-pp-srcset="');
    return `${lazy}<noscript>${tag}</noscript>`;
  });
  return { html: out, n };
}

/**
 * layout({ lang, title, desc, canonical, alts, robots, image, photoBody (noi tim anh chia se thay cho body), ogType, jsonld[], nav, body, css[], js[], map, app, head, bodyClass, gtmNow })
 *  - gtmNow: nap GTM ngay (trang cam on form); mac dinh GTM nap tre (src/tracking.mjs). GTM chi co khi NODE_ENV=production va khong PP_NOINDEX.
 *  - alts: { vi, en, ja } duong dan cung trang o cac ngon ngu (hreflang + nut doi ngon ngu). Thieu -> nut tro ve trang chu ngon ngu do.
 *  - hreflang: false = chi dung alts cho nut doi ngon ngu, khong in the hreflang (trang /page/N noindex).
 *  - app: trang ban do toan man hinh (footer khong in o cuoi, trang tu chen vao cot danh sach).
 *  - map: true = ban do o man hinh dau (Leaflet tai ngay); 'lazy' = ban do nam duoi trang: Leaflet + map-core.js chi tai khi
 *    khung ban do sap lot vao man hinh (site.js ppMapWhenNear, 9/12/2026 - giong theme WP pplusLoadWhenVisible).
 */
// og:image 11/12/2026: 270 trang (trang chu, danh sach, khu vuc, dich vu, cam nang...) khong co anh khi chia se (Facebook, LINE, Zalo)
// -> trang khong truyen anh rieng lay anh NOI DUNG dau tien; bo icon/svg, logo, logo khach hang, anh nhan vien, anh nen ban do.
// Khong co anh nao (lien he, danh ba toa nha, chinh sach) -> anh thuong hieu public/img/og-{lang}.png (tools/og-default.mjs).
const SKIP_IMG = /^data:|\.svg(\?|$)|\/img\/(logo|clients|staff|home-map|favicon)/i;
function firstPhoto(html) {
  for (const m of String(html || '').matchAll(/<img\b[^>]*?\ssrc="([^"]+)"/g)) {
    let s = m[1].replace(/&amp;/g, '&');
    if (SKIP_IMG.test(s)) continue;
    try { s = encodeURI(decodeURI(s)); } catch { /* giu nguyen */ } // ten file co dau cach / dau tieng Viet
    return s;
  }
  return '';
}

// email_off (27/12/2026, viec 62): Cloudflare thay moi email trong HTML bang "[email protected]" (/cdn-cgi/l/email-protection) roi dung JS dich lai;
// may doc trang (Google, ChatGPT...) khong thay email that. Boc MOT lan quanh ca phan than nhin thay duoc: gom email chan trang, nut tu van noi,
// trang lien he va email nam trong bai Admin. cleanHtml xoa moi chu thich trong bai nen bai khong the dong som cap nay.
export async function layout(o) {
  const { lang = 'en', nav = '', css = [], js = [], map = false, app = false, head = '', bodyClass = '' } = o;
  // 23/12/2026: URL nam trong bang chuyen huong (Admin LogUrlSite) khong con duoc in ra trang: link -> URL cuoi, hreflang -> bo (src/redirects.mjs).
  const { alts, links: altLinks } = liveAlts(o.alts || {}, lang);
  const body = relink(o.body);
  // 22/12/2026: mo ta/tieu de lay tu noi dung CKEditor co thuc the HTML ("gi&aacute;c") -> esc() ghi "&amp;aacute;" -> Google hien ma tho (8/412 trang mau).
  // 23/12/2026 (site-audit D002): mo ta dai hon 160 ky tu (tieng Nhat 130) -> cat o cuoi cau thay vi de Google cat giua chung (util.fitDesc).
  const title = decodeEntities(o.title), desc = fitDesc(decodeEntities(o.desc || ''), lang === 'ja' ? 130 : 160);
  const t = tFor(lang);
  const [menu, ft0, cc0] = await Promise.all([getNav(lang), app ? '' : siteFooter(lang), conciergeHtml(lang).catch(() => '')]);
  const D = deferImgs(`<main id="main">${body}</main>\n${relink(ft0)}\n${cc0}`);
  const seo = seoHead({ lang, canonical: o.canonical, alts: o.hreflang === false ? null : alts, robots: o.robots, title, desc, image: o.image || firstPhoto(o.photoBody ?? body) || asset(`img/og-${lang}.png`), type: o.ogType, jsonld: o.jsonld || [] });
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
${gtmHead(!!o.gtmNow) /* 12/12: GTM-WRVHCF8Q (GA4 + Google Ads), dat truoc CSS de doan inline khong phai cho CSS */}
<title>${esc(title)}</title>
${desc ? `<meta name="description" content="${esc(desc)}">` : ''}
${seo}
${GSC_VERIFY ? `<meta name="google-site-verification" content="${esc(GSC_VERIFY)}">` : '' /* xac minh Search Console: MOI trang, ca ban test */}
<meta name="theme-color" content="#0D1C27">
<link rel="icon" href="/assets/img/favicon.png">
<link rel="preload" href="/assets/fonts/be-vietnam-pro-400-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/prata-400-latin.woff2" as="font" type="font/woff2" crossorigin>
${map ? `<link rel="preconnect" href="https://app.propertyplus.com.vn">${map === true ? '<link rel="preconnect" href="https://server.arcgisonline.com">' : ''}` : ''}
${/i\.ytimg\.com\//.test(body) ? '<link rel="preconnect" href="https://i.ytimg.com">' : '' /* 12/12: chi trang co o video (anh bia YouTube) */}
${lang === 'ja' ? `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="${JA_FONT}" media="print" data-async-css><noscript><link rel="stylesheet" href="${JA_FONT}"></noscript>` : ''}
<link rel="stylesheet" href="${cssBundle([...(map ? ['leaflet'] : []), 'fonts', 'site', ...css, ...(LIGHT ? ['light'] : [])])}">
${D.n ? '<noscript><style>img[data-pp-src]{display:none!important}</style></noscript>' : ''}
${head}
</head>
<body class="lang-${lang}${bodyClass ? ' ' + bodyClass : ''}${app ? ' is-app' : ''}${LIGHT ? ' theme-light' : ''}" data-lang="${lang}"${vndOn(lang) ? ` data-fx="${fx().rate}"` : ''}${LIGHT ? ' data-map-style="day"' : ''}${map === 'lazy' ? ` data-map-js="${asset(LEAFLET_JS)} ${asset('js/map-core.js')}"` : ''}${GTM_ID ? ` data-conv="${CONVERSION_PATH}"` : '' /* site.js: form gui thanh cong -> iframe trang cam on */}${visitAttrs(o.visit) /* viec 83: loai + ten trang cho Admin */}>
${gtmBody()}
<!--email_off--><a class="skip" href="#main">${t('Bỏ qua điều hướng', 'Skip to content', '本文へ移動')}</a>
${header({ lang, nav, alts: altLinks, menu })}
${D.html}<!--/email_off-->
${map === true ? `<script src="${asset(LEAFLET_JS)}"></script><script src="${asset('js/map-core.js')}"></script>` : ''}
<script src="${asset('js/site.js')}" defer></script>
${js.map((j) => `<script src="${asset(`js/${j}`)}" defer></script>`).join('\n')}
</body>
</html>`;
}

export { LANGS, img };
