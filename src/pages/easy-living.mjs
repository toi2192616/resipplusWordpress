// Trang tien ich "Easy living" /{lang}/easy-living/{id} (port inc/easyliving-route.php + page-easy-living.php cua theme WP Resi).
// VI SAO: ~35 URL kieu nay co backlink (Ahrefs: /vi/easy-living/24, /355, /406...) va tung co tu khoa xep hang ("japanese hair salon",
// "camelia lounge hanoi") -> thieu route la mat backlink. API {lang}/EasyLiving/_Detail?id= -> { detail, anotherLocationList, detailMarker };
// id khong ton tai -> backend 302 ve trang dang nhap (apiGet tra null) -> 404.
import { esc, img, stripHtml, plainText, clip, usd, fmtDist } from '../util.mjs';
import { tFor, paths } from '../i18n.mjs';
import { layout } from '../layout.mjs';
import { ROBOTS_INDEX, ROBOTS_NOINDEX, ldBreadcrumb, crumbsHtml, ORIGIN } from '../seo.mjs';
import { apiGet } from '../api.mjs';
import { cleanHtml } from '../html-clean.mjs';
import { unavailableBody, num } from '../page-parts.mjs';
import { index, projectPath, districtName } from '../apt-index.mjs';
import { projectNoindex } from '../project-robots.mjs';
import { latinName } from '../seo-auto.mjs';
import { unitAlt } from '../image-alt.mjs';
import { placeType, placeHours, placeTitle, relatedPlaces, buildingsNear, inHanoi } from '../place-parts.mjs';
import { placeSite } from '../place-site.mjs';
import { placePostHtml } from '../place-post.mjs';
import { postsReady } from '../post-list.mjs';

const district = (s) => String(s || '').replace(/^\s*\d+\s*-\s*/, '').trim();
const telHref = (s) => String(s || '').replace(/[^\d+]/g, '');

/** Khoi "Can ho gan {dia diem}" (23/12/2026): toi da 6 toa co can trong trong 1,5 km, lay tu chi muc can, khong goi API them. Khong co toa nao -> ''. */
function nearHtml(lang, name, list) {
  if (!list.length) return '';
  const t = tFor(lang);
  return `<section class="el__more el__near" aria-labelledby="el-near">
      <h2 class="el__h2" id="el-near">${esc(t(`Căn hộ cho thuê gần ${name}`, `Homes near ${name}`, '近くの賃貸アパート'))}</h2>
      <p class="el__note">${t('Các tòa nhà đang có căn trống trong 1,5 km. Khoảng cách tính theo đường chim bay.', 'Buildings with homes available within 1.5 km. Distances are in a straight line.', '1.5km以内で空室のある建物です。距離は直線距離で表示しております。')}</p>
      <ul class="el__list">${list.map((b) => {
        const from = b.max > b.min, p = b.min ? `${from && lang !== 'ja' ? t('từ ', 'from ', '') : ''}${usd(b.min)}${from && lang === 'ja' ? '〜' : ''}${t('/tháng', '/month', '/月')}` : t('Liên hệ báo giá', 'Price on request', '賃料はお問い合わせください');
        return `<li><a href="${esc(b.href)}">
        ${b.photo ? `<img src="${esc(b.photo)}" alt="${esc(unitAlt(lang, { beds: b.beds, area: b.area, project: b.project, district: districtName(b.dslug, lang, b.dname) }))}" aria-hidden="true" width="96" height="72" loading="lazy" decoding="async">` : '<span class="el__ph" aria-hidden="true"></span>'}
        <span class="el__lx"><span class="el__lt">${esc(latinName(b.project, lang))}</span>
        <span class="el__ls num">${fmtDist(Math.max(b.km, 0.01), lang)} · ${t(`${num(b.n, lang)} căn trống`, `${num(b.n, lang)} ${b.n === 1 ? 'home' : 'homes'} available`, `空室${num(b.n, lang)}件`)}</span>
        <span class="el__lp num">${p}</span></span></a></li>`;
      }).join('')}</ul>
    </section>`;
}

export default async function easyLiving({ lang, params }) {
  const t = tFor(lang), p = paths(lang);
  const id = Number(params.id) || 0;
  if (!id) return (await import('./notfound.mjs')).default({ lang });
  const ready = postsReady(lang); // danh sach bai cho dong "Xem them": doc song song
  const raw = await apiGet(`${lang}/EasyLiving/_Detail`, { id }, 600, 15000);
  if (raw === undefined) return { status: 503, html: await layout({ lang, title: 'Property Plus', robots: ROBOTS_NOINDEX, body: unavailableBody(lang) }) };
  const r = raw?.result;
  const d = r?.detail;
  if (!d?.name) return (await import('./notfound.mjs')).default({ lang });

  const type = placeType(d, lang);
  const name = String(d.name).trim();
  const canonical = p.easyLiving(id);
  const alts = { vi: paths('vi').easyLiving(id), en: paths('en').easyLiving(id), ja: paths('ja').easyLiving(id) };
  const descText = stripHtml(d.description || '');
  const desc = descText.length >= 40 ? clip(descText, 155) : clip([type, name, d.address].filter(Boolean).join(' - '), 155);
  const photos = (d.photoList || []).filter((x) => typeof x === 'string' && x.trim()).slice(0, 6).map(img);
  // Mo ta Admin la van ban thuong co xuong dong ("11:00 - 14:00 / 17:00 - ...") -> giu dong; neu da la HTML thi lam sach.
  // 24/12/2026: o mo ta chi co dau cau (14 sieu thi AEON MaxValu ghi moi dau phay) -> coi nhu trong.
  const blank = !/[\p{L}\p{N}]/u.test(plainText(d.description)) && !/<(img|iframe|video)\b/i.test(d.description || '');
  await ready;
  const descHtml = blank ? '' : String(d.description).includes('<') ? cleanHtml(d.description)
    : String(d.description).trim().split(/\n\s*\n/).map((para) => `<p>${esc(para.trim()).replace(/\n/g, '<br>')}</p>`).join('');
  const lat = Number(d.locationLat), lng = Number(d.locationLng);
  // Dia diem ghi o Ha Noi ma toa do o ngoai Ha Noi = Admin go nham (vd 211: vi do 22.87) -> khong ve ban do sai, chi duong theo dia chi.
  const hasGeo = !!lat && !!lng && (inHanoi(lat, lng) || !/^h(à|a) n(ộ|o)i$/i.test(district(d.provinceName)));
  const dirHref = hasGeo ? `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}` : (d.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([name, d.address].join(', '))}` : '');
  const hours = placeHours(d, lang);
  // Admin: "005 - Quận Cầu Giấy", "01 - Hà Nội" -> bo ma so. Trang EN/JA: bo ten quan tieng Viet, "Hà Nội" -> Hanoi / ハノイ.
  const prov = district(d.provinceName);
  const provT = /^h(à|a) n(ộ|o)i$/i.test(prov) ? (lang === 'en' ? 'Hanoi' : lang === 'ja' ? 'ハノイ' : prov) : prov;
  const where = [latinName(d.address, lang), lang === 'vi' ? district(d.districtName) : '', provT].map((x) => String(x || '').trim()).filter(Boolean).join(', ');
  const site = placeSite(d.website), fb = placeSite(d.facebook); // ten mien bi chiem / het han -> '' (viec 38)
  const others = relatedPlaces(d, r.anotherLocationList, lang);
  const near = buildingsNear(index()?.items, lat, lng, (u) => (projectNoindex(lang, u.pid) === true ? '' : projectPath(u, lang)));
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
      <div class="prose el__desc">${descHtml}${placePostHtml(lang, d)}</div>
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
    ${nearHtml(lang, name, near)}
    ${others.length ? `<section class="el__more" aria-labelledby="el-more">
      <h2 class="el__h2" id="el-more">${t('Mọi người cũng tìm kiếm', 'People also look for', 'こちらもよく見られています')}</h2>
      <ul class="el__list">${others.map((x) => {
        const ph = (x.photoList || []).find((u) => typeof u === 'string' && u.trim());
        return `<li><a href="${esc(p.easyLiving(x.id))}">
        ${ph ? `<img src="${esc(img(ph))}" alt="${esc(latinName(x.name, lang))}" aria-hidden="true" width="96" height="72" loading="lazy" decoding="async">` : '<span class="el__ph" aria-hidden="true"></span>'}
        <span class="el__lx"><span class="el__lt">${esc(latinName(x.name, lang))}</span>
        <span class="el__ls">${esc([placeType(x, lang), latinName(x.address, lang)].filter(Boolean).join(' · '))}</span></span></a></li>`;
      }).join('')}</ul>
    </section>` : ''}
  </article>
</div>`;

  const ld = {
    '@context': 'https://schema.org', '@type': 'LocalBusiness', name, url: ORIGIN + canonical,
    ...(photos[0] ? { image: photos[0] } : {}), ...(d.tel ? { telephone: String(d.tel) } : {}), ...(site ? { sameAs: [site, fb].filter(Boolean) } : {}),
    ...(d.address ? { address: { '@type': 'PostalAddress', streetAddress: String(d.address), addressLocality: district(d.districtName), addressRegion: district(d.provinceName), addressCountry: 'VN' } } : {}),
    ...(hasGeo ? { geo: { '@type': 'GeoCoordinates', latitude: lat, longitude: lng } } : {}),
  };
  const html = await layout({
    lang, title: placeTitle(lang, { name, address: d.address, hours }), desc, canonical, alts, robots: ROBOTS_INDEX, image: photos[0] || '',
    nav: '', body, css: ['pages.css'], bodyClass: 'pg-easyliving', visit: ['Other', `Địa điểm: ${name}`], jsonld: [ld, ldBreadcrumb(crumbs)],
  });
  return { html };
}
