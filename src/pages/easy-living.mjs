// Trang tien ich "Easy living" /{lang}/easy-living/{id} (port inc/easyliving-route.php + page-easy-living.php cua theme WP Resi).
// VI SAO: ~35 URL kieu nay co backlink (Ahrefs: /vi/easy-living/24, /355, /406...) va tung co tu khoa xep hang ("japanese hair salon",
// "camelia lounge hanoi") -> thieu route la mat backlink. API {lang}/EasyLiving/_Detail?id= -> { detail, anotherLocationList, detailMarker };
// id khong ton tai -> backend 302 ve trang dang nhap (apiGet tra null) -> 404.
import { esc, img, stripHtml, clip } from '../util.mjs';
import { tFor, paths } from '../i18n.mjs';
import { layout } from '../layout.mjs';
import { ROBOTS_INDEX, ROBOTS_NOINDEX, ldBreadcrumb, crumbsHtml, ORIGIN } from '../seo.mjs';
import { apiGet } from '../api.mjs';
import { cleanHtml } from '../html-clean.mjs';
import { unavailableBody } from '../page-parts.mjs';

// Loai dia diem: API tra ten TIENG VIET kem so thu tu ("14.Khách sạn") o ca 3 ngon ngu -> dich cac loai pho bien, loai la giu nguyen.
const TYPES = {
  'Nhà hàng': ['Restaurant', 'レストラン'], 'Nhà hàng + Bar': ['Restaurant & bar', 'レストラン・バー'], 'Quán cafe': ['Café', 'カフェ'],
  'Tiệm giặt là': ['Laundry', 'クリーニング店'], 'Khách sạn': ['Hotel', 'ホテル'], 'Siêu thị': ['Supermarket', 'スーパーマーケット'],
  'Chợ': ['Market', '市場'], 'Bệnh viện': ['Hospital', '病院'], 'Phòng khám': ['Clinic', 'クリニック'], 'Trường học': ['School', '学校'],
  'Spa': ['Spa', 'スパ'], 'Salon tóc': ['Hair salon', 'ヘアサロン'], 'Ngân hàng': ['Bank', '銀行'], 'Bar': ['Bar', 'バー'],
  'Shop nhỏ': ['Small shop', '小さなお店'],
};
// 13/12: so loai Easy living KHAC bang FACILITY cua "Quanh toa nha" (5 = Shop nho, khong phai truong hoc) -> khong dung FACILITY.
// detailMarker.title cua API da dich san ("Hotel", "ホテル", "Small shop") -> uu tien cho dia diem chinh; cac dia diem khac dung bang tren.
const typeOf = (d, lang) => {
  const vi = String(d?.typeDisp || '').replace(/^\s*\d+\s*[.\-)]\s*/, '').trim();
  if (!vi || lang === 'vi') return vi;
  const tr = TYPES[vi];
  return tr ? tr[lang === 'en' ? 0 : 1] : vi;
};
const district = (s) => String(s || '').replace(/^\s*\d+\s*-\s*/, '').trim();
const telHref = (s) => String(s || '').replace(/[^\d+]/g, '');

export default async function easyLiving({ lang, params }) {
  const t = tFor(lang), p = paths(lang);
  const id = Number(params.id) || 0;
  if (!id) return (await import('./notfound.mjs')).default({ lang });
  const raw = await apiGet(`${lang}/EasyLiving/_Detail`, { id }, 600, 15000);
  if (raw === undefined) return { status: 503, html: await layout({ lang, title: 'Property Plus', robots: ROBOTS_NOINDEX, body: unavailableBody(lang) }) };
  const r = raw?.result;
  const d = r?.detail;
  if (!d?.name) return (await import('./notfound.mjs')).default({ lang });

  const markerType = lang !== 'vi' ? String(r.detailMarker?.title || '').trim() : '';
  const type = markerType || typeOf(d, lang);
  const name = String(d.name).trim();
  const canonical = p.easyLiving(id);
  const alts = { vi: paths('vi').easyLiving(id), en: paths('en').easyLiving(id), ja: paths('ja').easyLiving(id) };
  const descText = stripHtml(d.description || '');
  const desc = descText.length >= 40 ? clip(descText, 155) : clip([type, name, d.address].filter(Boolean).join(' - '), 155);
  const photos = (d.photoList || []).filter((x) => typeof x === 'string' && x.trim()).slice(0, 6).map(img);
  // Mo ta Admin la van ban thuong co xuong dong ("11:00 - 14:00 / 17:00 - ...") -> giu dong; neu da la HTML thi lam sach.
  const descHtml = !d.description ? '' : String(d.description).includes('<') ? cleanHtml(d.description)
    : String(d.description).trim().split(/\n\s*\n/).map((para) => `<p>${esc(para.trim()).replace(/\n/g, '<br>')}</p>`).join('');
  const lat = Number(d.locationLat), lng = Number(d.locationLng);
  const hasGeo = Number.isFinite(lat) && Number.isFinite(lng) && lat && lng;
  const dirHref = hasGeo ? `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}` : (d.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([name, d.address].join(', '))}` : '');
  const hours = [d.openTime, d.closeTime].map((x) => String(x || '').trim()).filter(Boolean).join(' – ');
  // Admin: "005 - Quận Cầu Giấy", "01 - Hà Nội" -> bo ma so. Trang EN/JA: bo ten quan tieng Viet, "Hà Nội" -> Hanoi / ハノイ.
  const prov = district(d.provinceName);
  const provT = /^h(à|a) n(ộ|o)i$/i.test(prov) ? (lang === 'en' ? 'Hanoi' : lang === 'ja' ? 'ハノイ' : prov) : prov;
  const where = [d.address, lang === 'vi' ? district(d.districtName) : '', provT].map((x) => String(x || '').trim()).filter(Boolean).join(', ');
  const site = /^https?:\/\//i.test(String(d.website || '')) ? String(d.website).trim() : '';
  const fb = /^https?:\/\//i.test(String(d.facebook || '')) ? String(d.facebook).trim() : '';
  const others = (r.anotherLocationList || []).filter((x) => x?.id && x.name && x.id !== id).slice(0, 20); // web chinh: toi da 20
  // Ban do vi tri (web chinh: Google Maps nhung theo toa do). Iframe ~500 KB -> chi gan khi cuon toi gan, sau "load" (site.js [data-gmap]).
  const mapSrc = hasGeo ? `https://www.google.com/maps?q=${lat},${lng}&z=16&hl=${lang}&output=embed` : '';

  const crumbs = [{ name: t('Trang chủ', 'Home', 'ホーム'), url: p.home }, { name, url: canonical }];
  const info = [
    where ? [t('Địa chỉ', 'Address', '住所'), esc(where)] : null,
    d.tel ? [t('Điện thoại', 'Phone', '電話番号'), `<a href="tel:${esc(telHref(d.tel))}">${esc(d.tel)}</a>`] : null,
    hours ? [t('Giờ mở cửa', 'Opening hours', '営業時間'), esc(hours)] : null,
    site ? [t('Trang web', 'Website', 'ウェブサイト'), `<a href="${esc(site)}" rel="nofollow noopener" target="_blank">${esc(site.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, ''))}</a>`] : null,
    fb ? ['Facebook', `<a href="${esc(fb)}" rel="nofollow noopener" target="_blank">Facebook</a>`] : null,
  ].filter(Boolean);

  const body = `<div class="paper ppage">
  <article class="wrap el">
    <header class="art__head">${crumbsHtml(lang, crumbs)}
      ${type ? `<p class="el__type">${esc(type)}</p>` : ''}
      <h1 class="art__h1">${esc(name)}</h1>
    </header>
    ${photos.length ? `<div class="el__photos el__photos--${Math.min(photos.length, 3)}">${photos.slice(0, 3).map((u, i) => `<img src="${esc(u)}" alt="${esc(i ? `${name} (${i + 1})` : name)}" width="800" height="600" ${i ? 'loading="lazy" ' : 'fetchpriority="high" '}decoding="async">`).join('')}</div>` : ''}
    <div class="el__grid">
      <div class="prose el__desc">${descHtml}</div>
      <aside class="el__info">
        <h2 class="el__h2">${t('Thông tin', 'Details', '基本情報')}</h2>
        <dl>${info.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
        <div class="el__acts">
          ${dirHref ? `<a class="btn btn--gold" href="${esc(dirHref)}" rel="noopener" target="_blank">${t('Xem chỉ đường', 'Get directions', '道順を見る')}</a>` : ''}
          ${d.tel ? `<a class="btn btn--line" href="tel:${esc(telHref(d.tel))}">${t('Gọi', 'Call', '電話する')}</a>` : ''}
        </div>
        ${mapSrc ? `<div class="el__map" data-gmap="${esc(mapSrc)}" data-gmap-title="${esc(name)}"><a href="${esc(dirHref)}" target="_blank" rel="noopener">${t('Xem trên Google Maps', 'View on Google Maps', 'Googleマップで見る')}</a></div>` : ''}
      </aside>
    </div>
    ${others.length ? `<section class="el__more" aria-labelledby="el-more">
      <h2 class="el__h2" id="el-more">${t('Mọi người cũng tìm kiếm', 'People also look for', 'こちらもよく見られています')}</h2>
      <ul class="el__list">${others.map((x) => {
        const ph = (x.photoList || []).find((u) => typeof u === 'string' && u.trim());
        return `<li><a href="${esc(p.easyLiving(x.id))}">
        ${ph ? `<img src="${esc(img(ph))}" alt="" width="96" height="72" loading="lazy" decoding="async">` : '<span class="el__ph" aria-hidden="true"></span>'}
        <span class="el__lx"><span class="el__lt">${esc(x.name)}</span>
        <span class="el__ls">${esc([typeOf(x, lang), x.address].filter(Boolean).join(' · '))}</span></span></a></li>`;
      }).join('')}</ul>
    </section>` : ''}
  </article>
</div>`;

  const ld = {
    '@context': 'https://schema.org', '@type': 'LocalBusiness', name, url: ORIGIN + canonical,
    ...(photos[0] ? { image: photos[0] } : {}), ...(d.tel ? { telephone: String(d.tel) } : {}), ...(site ? { sameAs: [site, fb].filter(Boolean) } : {}),
    ...(d.address ? { address: { '@type': 'PostalAddress', streetAddress: String(d.address), addressLocality: district(d.districtName), addressRegion: String(d.provinceName || ''), addressCountry: 'VN' } } : {}),
    ...(hasGeo ? { geo: { '@type': 'GeoCoordinates', latitude: lat, longitude: lng } } : {}),
  };
  const html = await layout({
    lang, title: type ? `${name} - ${type}` : name, desc, canonical, alts, robots: ROBOTS_INDEX, image: photos[0] || '',
    nav: '', body, css: ['pages.css'], bodyClass: 'pg-easyliving', jsonld: [ld, ldBreadcrumb(crumbs)],
  });
  return { html };
}
