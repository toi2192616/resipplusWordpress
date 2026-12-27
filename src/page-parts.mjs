// Thanh phan dung chung: bieu tuong (SVG ve tay, 1 net 1.6), phan trang, form dat lich xem / tu van, dinh dang so.
import { esc, usd, isStudio } from './util.mjs';
import { tFor, NUM_LOCALE } from './i18n.mjs';
import { phoneOptional } from './contact-fields.mjs';

const svg = (d, w = 20) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const icon = {
  search: svg('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>'),
  pin: svg('<path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z"/><circle cx="12" cy="10" r="2.6"/>'),
  map: svg('<path d="m9 4-5 2v14l5-2 6 2 5-2V4l-5 2-6-2Z"/><path d="M9 4v14M15 6v14"/>'),
  list: svg('<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r=".8" fill="currentColor"/><circle cx="4.5" cy="12" r=".8" fill="currentColor"/><circle cx="4.5" cy="18" r=".8" fill="currentColor"/>'),
  phone: svg('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/>'),
  mail: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>'),
  arrow: svg('<path d="M5 12h14M13 6l6 6-6 6"/>', 16),
  arrowLeft: svg('<path d="M19 12H5M11 6l-6 6 6 6"/>', 16),
  chev: svg('<path d="m6 9 6 6 6-6"/>', 16),
  close: svg('<path d="M6 6l12 12M18 6 6 18"/>', 22),
  menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>', 22),
  heart: svg('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/>', 21),
  bed: svg('<path d="M3 18v-7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v7M3 15h18M3 18v2M21 18v2"/><path d="M6 9V6.5A1.5 1.5 0 0 1 7.5 5h3A1.5 1.5 0 0 1 12 6.5V9"/>', 18),
  bath: svg('<path d="M4 12h16v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-3ZM6 12V6a2 2 0 0 1 3.4-1.4M7 19l-1 2M17 19l1 2"/>', 18),
  area: svg('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', 18),
  walk: svg('<circle cx="13" cy="4.5" r="1.6"/><path d="m10 21 2.2-6.5L10 12l1-4.5 3 2 2.5 1M9.5 7.6 7 10v3M14.2 14.5 16 21"/>', 18),
  play: svg('<path d="M8 5.5v13l11-6.5-11-6.5Z"/>', 22),
  check: svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>', 18),
  minus: svg('<path d="M6 12h12"/>', 18),
  external: svg('<path d="M14 4h6v6M20 4 10 14M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>', 15),
  expand: svg('<path d="M15 4h5v5M9 20H4v-5M20 4l-6 6M4 20l6-6"/>', 18),
};

export const num = (n, lang) => Number(n || 0).toLocaleString(NUM_LOCALE[lang] || 'en-US');
/** "$4,550" + hau to theo thang. */
export const perMonth = (lang) => tFor(lang)('/tháng', '/month', '/月');
/** Chu so phong ngu; area (m²) de biet can ghi 0 phong co phai studio khong: rong qua thi tra '' (isStudio, src/util.mjs). */
export const bedsText = (n, lang, area = 0) => {
  const t = tFor(lang);
  if (!n) return isStudio({ beds: n, area }) ? t('Studio', 'Studio', 'スタジオ') : '';
  return t(`${n} phòng ngủ`, `${n} ${n === 1 ? 'bedroom' : 'bedrooms'}`, `${n}ベッドルーム`);
};
export const bedsShort = (n, lang, area = 0) => (n ? tFor(lang)(`${n} PN`, `${n} BR`, `${n}LDK`) : bedsText(0, lang, area));
export const typeText = (type, lang) => tFor(lang)(...(type === 1 ? ['Căn hộ dịch vụ', 'Serviced apartment', 'サービスアパート'] : ['Chung cư', 'Condominium', 'コンドミニアム']));
export const floorText = (f, lang) => (f ? tFor(lang)(`Tầng ${f}`, `Floor ${f}`, `${f}階`) : '');
/** 22/12/2026: nguoi thue khong mat phi moi gioi - dong co dinh trong the gia / thanh nut cua trang toa nha va trang can, de bai viet khoi
 *  phai nhac lai. PHAI trung cach viet voi trang chu (test/no-fee.test.mjs so hai ben). short: ban gon cho thanh nut day man hinh dien thoai. */
export const noFeeText = (lang, short = false) => (short
  ? tFor(lang)('Miễn phí môi giới', 'No brokerage fee', '仲介手数料無料')
  : tFor(lang)('Miễn phí môi giới cho người thuê', 'No brokerage fee for tenants', '借主様の仲介手数料は無料です'));
export const priceHtml = (n, lang, cls = 'price') => (n ? `<span class="${cls}">${usd(n)}<small>${perMonth(lang)}</small></span>` : `<span class="${cls} ${cls}--ask">${tFor(lang)('Liên hệ báo giá', 'Price on request', '賃料はお問い合わせください')}</span>`);
/** Phut di bo (80 m/phut, chim bay x 1.25). */
export const walkText = (km, lang) => {
  const m = Math.max(1, Math.round((km * 1250) / 80));
  const t = tFor(lang);
  if (m > 25) return t(`${(Math.round(km * 10) / 10).toLocaleString('vi-VN')} km`, `${(Math.round(km * 10) / 10)} km`, `${Math.round(km * 10) / 10} km`);
  return t(`${m} phút đi bộ`, `${m} min walk`, `徒歩${m}分`);
};

/** Form dat lich xem / xin tu van (JSON toi /api/advise, xem public/js/site.js). Mac dinh chay thu phia server. */
export function viewingForm(lang, { id = 'viewing', source = '', subject = '', compact = false } = {}) {
  const t = tFor(lang);
  const ph = subject
    ? t(`Tôi muốn xem ${subject}. Thời gian thuận tiện: …`, `I would like to view ${subject}. Times that suit me: …`, `${subject}の内見を希望いたします。ご都合のよい日時：…`)
    : t('Khu vực, số phòng ngủ, ngân sách, ngày dự kiến chuyển đến…', 'Preferred area, bedrooms, budget, move-in date…', 'ご希望のエリア、間取り、ご予算、入居予定日など…');
  const req = ' <span class="req" aria-hidden="true">*</span>', noPhone = phoneOptional(lang); // viec 56: ban Anh, Nhat de trong so dien thoai duoc
  return `<form class="vform${compact ? ' vform--compact' : ''}" data-advise novalidate>
  <div class="field"><label for="${id}-name">${t('Họ tên', 'Name', 'お名前')}</label><input id="${id}-name" name="OwnerName" type="text" maxlength="100" autocomplete="name"></div>
  <div class="field"><label for="${id}-email">${t('Email', 'Email', 'メールアドレス')}${req}</label><input id="${id}-email" name="OwnerEmail" type="email" maxlength="100" autocomplete="email" required aria-describedby="${id}-msg"></div>
  <div class="field"><label for="${id}-phone">${noPhone ? t('Điện thoại (không bắt buộc)', 'Phone (optional)', 'お電話番号（任意）') : t('Điện thoại', 'Phone', 'お電話番号') + req}</label><input id="${id}-phone" name="OwnerMobile" type="tel" inputmode="tel" maxlength="30" autocomplete="tel"${noPhone ? '' : ' required'} aria-describedby="${id}-msg"></div>
  <div class="field"><label for="${id}-msg-text">${t('Lời nhắn', 'Message', 'ご要望')}</label><textarea id="${id}-msg-text" name="AdviseContent" maxlength="1500" rows="${compact ? 3 : 4}" placeholder="${esc(ph)}"></textarea></div>
  <div class="vform__hp" aria-hidden="true"><label>Website<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
  <input type="hidden" name="FavoriteLink" value="${esc(source)}">
  <button class="btn btn--gold btn--block" type="submit">${subject ? t('Đặt lịch xem nhà', 'Request a viewing', '内見を予約する') : t('Gửi yêu cầu', 'Send request', '送信する')}</button>
  <p class="vform__note">${t('Miễn phí. Chuyên viên nói tiếng Nhật, Anh và Việt sẽ liên hệ trong giờ làm việc.', 'Free of charge. A consultant who speaks Japanese, English or Vietnamese will reply during office hours.', '無料です。日本語・英語・ベトナム語の担当者が営業時間内にご連絡いたします。')}</p>
  <div class="vform__msg" id="${id}-msg" role="status" aria-live="polite" hidden></div>
</form>`;
}

/** Phan trang co dau "…". hrefFor(page) -> url. */
export function pagination({ lang, page, pages, hrefFor }) {
  if (pages <= 1) return '';
  const t = tFor(lang);
  const set = new Set([1, pages, page - 1, page, page + 1]);
  if (page <= 3) { set.add(2); set.add(3); }
  if (page >= pages - 2) { set.add(pages - 1); set.add(pages - 2); }
  const nums = [...set].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  let out = '', prev = 0;
  for (const n of nums) {
    if (prev && n - prev > 1) out += '<li class="pager__gap" aria-hidden="true">…</li>';
    out += `<li><a href="${hrefFor(n)}"${n === page ? ' aria-current="page"' : ''} aria-label="${t('Trang', 'Page', 'ページ')} ${n}">${n}</a></li>`;
    prev = n;
  }
  const prevL = t('Trước', 'Previous', '前へ'), nextL = t('Sau', 'Next', '次へ');
  return `<nav class="pager" aria-label="${t('Phân trang', 'Pagination', 'ページ送り')}">
  ${page > 1 ? `<a class="pager__step" href="${hrefFor(page - 1)}" rel="prev">${icon.arrowLeft}<span>${prevL}</span></a>` : `<span class="pager__step is-off">${icon.arrowLeft}<span>${prevL}</span></span>`}
  <ul>${out}</ul>
  ${page < pages ? `<a class="pager__step" href="${hrefFor(page + 1)}" rel="next"><span>${nextL}</span>${icon.arrow}</a>` : `<span class="pager__step is-off"><span>${nextL}</span>${icon.arrow}</span>`}
</nav>`;
}

/** Trang loi API (503): giu khung trang, bao thu lai, khong index. */
export const unavailableBody = (lang) => {
  const t = tFor(lang);
  return `<section class="paper wrap state"><h1>${t('Hệ thống đang bận', 'We could not load this page', 'ただいまページを表示できません')}</h1><p>${t('Dữ liệu căn hộ tạm thời chưa tải được. Vui lòng thử lại sau ít phút.', 'Our apartment data did not load. Please try again in a few minutes.', '物件データを読み込めませんでした。恐れ入りますが、数分後に再度お試しください。')}</p><p><a class="btn btn--gold" href="">${t('Tải lại', 'Try again', '再読み込み')}</a></p></section>`;
};
