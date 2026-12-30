// Lien he: /vi/lien-he, /en|ja/contact. So dien thoai / email theo nhan tu footer Admin (co rieng so cho khach Nhat), gio lam viec,
// LINE, ban do van phong, form tu van (/api/advise - mac dinh chay thu). Title/description/H1 nhu site goc.
import { esc } from '../util.mjs';
import { tFor, paths } from '../i18n.mjs';
import { layout, OFFICE_JA } from '../layout.mjs';
import { ROBOTS_INDEX, ldBreadcrumb, crumbsHtml, business, safeJson, ldPage, ldOrganization } from '../seo.mjs';
import { getFooter } from '../api.mjs';
import { icon, viewingForm } from '../page-parts.mjs';
import { LINE_URL } from '../detail-parts.mjs';
import { consultants } from '../concierge.mjs';

export default async function contact({ lang }) {
  const t = tFor(lang), p = paths(lang);
  const [f0, cc] = await Promise.all([getFooter(lang), consultants(lang).catch(() => null)]);
  const f = f0 || {};
  // 13/12: so + email cham soc khach hang (truoc chi o chan trang, cot do nay da tat).
  const care = cc?.care || { phones: [], email: '' };
  const b = business(lang);
  const pair = (arr) => (arr || []).map((x) => ({ label: String(x.value || '').trim(), v: String(x.stringExtension1 || '').trim() })).filter((x) => x.v);
  const phones = pair(f.phone), emails = pair(f.email);
  const jaFirst = (a) => (lang === 'ja' ? a.slice().sort((x, y) => Number(/japan|nhật|日本/i.test(y.label)) - Number(/japan|nhật|日本/i.test(x.label))) : a);
  const tel = (n) => '+84' + n.replace(/\D/g, '').replace(/^0/, '');
  const fmt = (n) => { const d = n.replace(/\D/g, ''); return d.length === 10 ? `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}` : n; };
  const address = String(f.company?.address || '').trim();
  const crumbs = [{ name: t('Trang chủ', 'Home', 'ホーム'), url: p.home }, { name: t('Liên hệ', 'Contact', 'お問い合わせ'), url: p.contact }];

  const body = `<div class="paper ppage">
  <div class="wrap">
    <header class="phead">
      ${crumbsHtml(lang, crumbs)}
      <h1 class="phead__h1">${t('Chúng tôi hân hạnh được tư vấn cho bạn', 'We are delighted to advise you', 'ご相談を心よりお待ちしております')}</h1>
      <p class="phead__lead">${t('Cho chúng tôi biết khu vực, số phòng ngủ, ngân sách và ngày dự kiến chuyển đến. Chuyên viên sẽ gửi danh sách căn phù hợp và hẹn lịch xem.', 'Tell us the area, bedrooms, budget and move-in date. A consultant will send a shortlist and arrange viewings.', 'ご希望のエリア、間取り、ご予算、ご入居予定日をお知らせください。担当者が候補物件をお送りし、内見の日程を調整いたします。')}</p>
    </header>
    <div class="contact">
      <div class="contact__info">
        <div class="cinfo">
          ${jaFirst(phones).map((x) => `<a class="cinfo__row" href="tel:${esc(tel(x.v))}">${icon.phone}<span><span class="cinfo__k">${esc(x.label)}</span><span class="cinfo__v num">${esc(fmt(x.v))}</span></span></a>`).join('')}
          ${jaFirst(emails).map((x) => `<a class="cinfo__row" href="mailto:${esc(x.v)}">${icon.mail}<span><span class="cinfo__k">${esc(x.label)}</span><span class="cinfo__v">${esc(x.v)}</span></span></a>`).join('')}
          ${care.phones.length ? `<div class="cinfo__row cinfo__row--static">${icon.phone}<span><span class="cinfo__k">${t('Chăm sóc khách hàng', 'Customer care', 'カスタマーサポート')}</span><span class="cinfo__v num">${care.phones.map((n) => `<a href="tel:${esc(tel(n))}">${esc(fmt(n))}</a>`).join(' · ')}</span></span></div>` : ''}
          ${care.email ? `<a class="cinfo__row" href="mailto:${esc(care.email)}">${icon.mail}<span><span class="cinfo__k">${t('Chăm sóc khách hàng', 'Customer care', 'カスタマーサポート')}</span><span class="cinfo__v">${esc(care.email)}</span></span></a>` : ''}
          <a class="cinfo__row" href="${LINE_URL}" target="_blank" rel="noopener">${icon.external}<span><span class="cinfo__k">LINE</span><span class="cinfo__v">${t('Nhắn tin qua LINE', 'Message us on LINE', 'LINEでメッセージを送る')}</span></span></a>
          <div class="cinfo__row cinfo__row--static">${icon.pin}<span><span class="cinfo__k">${t('Văn phòng', 'Office', 'オフィス')}</span><span class="cinfo__v">${esc(lang === 'vi' ? address || b.street : lang === 'ja' ? OFFICE_JA : b.street)}</span>${lang !== 'vi' && address ? `<span class="cinfo__sub" lang="vi">${t('', 'In Vietnamese, for drivers: ', 'ドライバー向け（ベトナム語）：')}${esc(address)}</span>` : ''}</span></div>
          <p class="cinfo__hours">${t('Thứ Hai – Thứ Sáu: 8:30 – 12:00, 13:30 – 17:30', 'Monday to Friday: 8:30 – 12:00 and 13:30 – 17:30', '月曜日〜金曜日：8:30〜12:00、13:30〜17:30')}</p>
        </div>
        <div class="omap" id="omap" role="region" aria-label="${t('Bản đồ văn phòng', 'Office map', 'オフィスの地図')}"></div>
        <script type="application/json" id="office-data">${safeJson({ lat: b.lat, lng: b.lng, name: 'Property Plus' })}</script>
      </div>
      <div class="contact__form" id="request">
        <h2 class="dsec__h">${t('Gửi yêu cầu tư vấn', 'Send us a request', 'ご相談フォーム')}</h2>
        ${viewingForm(lang, { id: 'contact', source: p.contact })}
      </div>
    </div>
  </div>
</div>`;

  const title = t('Liên hệ | Property Plus', 'Contact | Property Plus', 'お問い合わせ | Property Plus');
  const html = await layout({
    lang, title,
    desc: t('Liên hệ Property Plus: tư vấn miễn phí, báo giá nhanh căn hộ cho thuê tại Hà Nội. Hotline 08 5666 2566. Văn phòng: tầng 4 tòa Kinh Đô, 292 Tây Sơn, Đống Đa.',
      'Contact Property Plus for free advice and fast quotes on apartments for rent in Hanoi. Hotline 08 5666 2566, 4th floor Kinh Do Building, 292 Tay Son, Dong Da.',
      'Property Plusへのお問い合わせ。ハノイのアパート賃貸について無料でご相談いただけ、迅速にお見積もりをお送りします。ホットライン 08 5666 2566。ハノイ市ドンダー区タイソン通り292番地 キンドービル4階。'),
    canonical: p.contact, alts: { vi: paths('vi').contact, en: paths('en').contact, ja: paths('ja').contact }, robots: ROBOTS_INDEX,
    nav: 'contact', map: 'lazy', body, css: ['map.css', 'detail.css', 'pages.css'], js: ['pages.js'], bodyClass: 'pg-contact', visit: ['Other', 'Liên hệ'],
    jsonld: [ldBreadcrumb(crumbs), ldPage('ContactPage', { url: p.contact, name: title, lang }), ldOrganization(lang)],
  });
  return { html };
}
