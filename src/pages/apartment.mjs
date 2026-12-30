// Trang 1 can: /{lang}/{goc}/{tinh}/{quan}/{toa-nha-pid}/{id}. Du lieu: Apartment/Detail (models.apartmentModel).
// Bo cuc: dai anh toi (noi tiep header) -> mat giay: tieu de, thong so, gia gom gi, quanh nha (ban do + phut di bo), ve toa nha,
// can khac cung toa, dat lich xem. Cot phai: the gia dinh khi cuon.
import { esc, isStudio } from '../util.mjs';
import { structureArticle } from '../html-clean.mjs';
import { fixLinks } from '../link-fix.mjs';
import { homeLinksHtml } from '../area-links.mjs';
import { tFor, paths } from '../i18n.mjs';
import { layout } from '../layout.mjs';
import { unitVisit } from '../visit-names.mjs';
import { ROBOTS_INDEX, ROBOTS_NOINDEX, ldBreadcrumb, ldApartment, crumbsHtml } from '../seo.mjs';
import { apartmentModel } from '../models.mjs';
import { getNav } from '../menu.mjs';
import { icon, num, typeText, unavailableBody } from '../page-parts.mjs';
import { gallery, factList, unitH1Html, rentH1Html, rentH1Long, servicesHtml, nearbyHtml, priceCard, viewingBlock, unitRows, districtHref, contactPhone, wrongLang, placeLine, mobileBar } from '../detail-parts.mjs';
import { consultants } from '../concierge.mjs';
import { fxNote } from '../fx.mjs';

const safeDecode = (s) => { try { return decodeURI(s); } catch { return s; } };

export default async function apartment({ lang, params, rawPath, url }) {
  const t = tFor(lang), p = paths(lang);
  const m = await apartmentModel(lang, params, safeDecode(rawPath));
  if (m.redirect) return { redirect: m.redirect + url.search };
  if (m.status === 503) return { status: 503, html: await layout({ lang, title: 'Property Plus', robots: ROBOTS_NOINDEX, body: unavailableBody(lang) }) };
  if (m.status === 410) return (await import('./notfound.mjs')).default({ lang, gone: 'unit' }); // can da ngung dang, khong biet toa (src/unit-listing.mjs)
  if (m.status !== 200) return (await import('./notfound.mjs')).default({ lang });

  const [nav, phone, team] = await Promise.all([getNav(lang), contactPhone(lang), consultants(lang).catch(() => null)]);
  const dHref = districtHref(lang, nav, m.dslug);
  const crumbs = [
    { name: t('Trang chủ', 'Home', 'ホーム'), url: p.home },
    { name: t('Căn hộ cho thuê', 'Apartments for rent', '賃貸アパート'), url: p.list },
    { name: t('Hà Nội', 'Hanoi', 'ハノイ'), url: p.province('ha-noi') },
    m.district ? { name: m.district, url: dHref } : null,
    m.projectPath ? { name: m.name, url: m.projectPath } : null,
    { name: m.floor ? t(`Tầng ${m.floor}`, `Floor ${m.floor}`, `${m.floor}階`) : `ID ${m.id}`, url: m.canonical },
  ].filter(Boolean);

  const bedsT = m.beds ? t(`${m.beds} phòng ngủ`, `${m.beds} bedroom${m.beds > 1 ? 's' : ''}`, `${m.beds}LDK`) : isStudio(m) ? t('Studio', 'Studio', 'スタジオ') : ''; // '' = chua ro so phong -> bo muc nay
  const strip = [
    bedsT ? [icon.bed, bedsT] : null,
    m.baths ? [icon.bath, t(`${m.baths} phòng tắm`, `${m.baths} bathroom${m.baths > 1 ? 's' : ''}`, `バスルーム${m.baths}`) + (m.bathtub ? t(' · có bồn tắm', ' · bathtub', '・浴槽あり') : '')] : null,
    m.area ? [icon.area, `${num(m.area, lang)} m²`] : null,
  ].filter(Boolean);
  const facts = factList([
    [t('Loại', 'Type', 'タイプ'), m.type ? esc(typeText(m.type, lang)) : ''], // 0 = chua biet loai -> bo dong nay (viec 64)
    [t('Tòa nhà', 'Building', '建物'), m.projectPath ? `<a href="${esc(m.projectPath)}">${esc(m.name)}</a>` : esc(m.name)],
    [t('Tầng', 'Floor', '階'), esc(m.floor)],
    [t('Phòng ngủ', 'Bedrooms', '寝室'), esc(m.beds ? String(m.beds) : bedsT)],
    [t('Phòng tắm', 'Bathrooms', 'バスルーム'), m.baths ? esc(String(m.baths)) : ''],
    [t('Bồn tắm', 'Bathtub', '浴槽'), m.bathtub ? t('Có', 'Yes', 'あり') : ''],
    [t('Diện tích', 'Floor area', '面積'), m.area ? `${num(m.area, lang)} m²` : ''],
    [t('Mã căn', 'Reference', '物件ID'), `<span class="num">${m.id}</span>`],
  ]);
  const svc = servicesHtml(lang, m, m.pid);
  const near = nearbyHtml(lang, m.near, { id: m.pid, lat: m.lat, lng: m.lng, name: m.name });
  // Mo ta toa nha: muc luc + neo tieu de; tieu de bai ha mot cap (nam duoi H2 "Ve ..." cua muc).
  const about = m.about && !wrongLang(lang, m.about) ? structureArticle(m.about, { lang, base: 3, reserve: ['homes', 'viewing'] }) : { html: '', toc: '' };
  about.html = await fixLinks(about.html, lang); // src/link-fix.mjs
  // 23/12 (viec 29): dong link chu sang trang khu vuc, trang dung so phong ngu cua can, trang loai hinh.
  const rel = homeLinksHtml(lang, { lat: m.lat, lng: m.lng, units: [{ beds: m.beds, area: m.area, type: m.type, price: m.price }], perBeds: 1, max: 3, seen: about.html });
  const subject = `${m.name}${m.floor ? ' – ' + t(`tầng ${m.floor}`, `floor ${m.floor}`, `${m.floor}階`) : ''} (ID ${m.id})`;

  // Dong chu thich ty gia: dung 1 dong / trang, khi trang co gia quy doi (the gia cua can, hoac gia cac can khac - chi ban VI).
  const hasVnd = !!m.price || (lang === 'vi' && m.siblings.some((x) => x.price));
  const body = `${gallery(lang, m.photos, m.video, m.videoMobile, true)}
<div class="paper dpage">
  <div class="wrap dpage__in">
    <div class="dmain">
      <header class="dhead">
        ${crumbsHtml(lang, crumbs)}
        ${m.h1Rent ? `<h1 class="dhead__h1${rentH1Long(m.h1Rent, lang) ? ' dhead__h1--long' : ''}">${rentH1Html(m.h1Rent)}</h1>` : `<h1 class="dhead__h1">${unitH1Html(m.h1)}</h1>`}
        <p class="dhead__sub">${icon.pin}<span>${esc(placeLine(m.address, m.district))}</span></p>
        <ul class="dstrip">${strip.map(([ic, s]) => `<li>${ic}<span>${esc(s)}</span></li>`).join('')}</ul>
        ${m.ours ? `<p class="dhead__pp"><span class="u__pp">PP</span><span>${t('Căn do Property Plus vận hành: các dịch vụ bạn chọn được gộp vào giá thuê mỗi tháng.', 'A home run by Property Plus: the services you choose go into one monthly rent.', 'プロパティプラスが運営するお部屋です。お選びいただいたサービスを毎月の賃料にまとめてご提供いたします。')} <a href="${esc(p.ours)}">${t('Dự án của chúng tôi', 'Our residences', '自社運営物件')}</a></span></p>` : ''}
      </header>
      <div class="dside dside--mobile">${priceCard(lang, { price: m.price, priceMax: m.priceTo, meta: '', saveId: m.id, phone, vnd: true, fee: true })}</div>
      <section class="dsec" aria-labelledby="s-home"><h2 id="s-home" class="dsec__h">${t('Căn hộ', 'The apartment', 'お部屋の概要')}</h2>${facts}${hasVnd ? fxNote(lang) : ''}</section>
      ${svc ? `<section class="dsec" aria-labelledby="s-svc"><h2 id="s-svc" class="dsec__h">${t('Giá thuê gồm những gì', 'What the rent covers', '賃料に含まれるサービス')}</h2>${svc}</section>` : ''}
      ${near ? `<section class="dsec" aria-labelledby="s-near"><h2 id="s-near" class="dsec__h">${t('Quanh tòa nhà', 'Around the building', '周辺環境')}</h2>${near}</section>` : ''}
      ${about.html ? `<section class="dsec" aria-labelledby="s-about"><h2 id="s-about" class="dsec__h">${esc(t(`Về ${m.name}`, `About ${m.name}`, `${m.name}について`))}</h2>${about.toc}<div class="prose clamp" data-clamp>${about.html}</div>${m.projectPath ? `<p class="dsec__more"><a class="link" href="${esc(m.projectPath)}">${t('Xem tòa nhà và mọi căn đang trống', 'See the building and every available home', '建物と空室一覧を見る')} ${icon.arrow}</a></p>` : ''}</section>` : ''}
      ${m.siblings.length ? `<section class="dsec" aria-labelledby="s-sib"><h2 id="s-sib" class="dsec__h">${esc(t(`Căn khác tại ${m.name}`, `Other homes in ${m.name}`, `${m.name}のほかのお部屋`))}</h2>${unitRows(lang, m.siblings)}${m.siblingTotal > m.siblings.length && m.projectPath ? `<p class="dsec__more"><a class="link" href="${esc(m.projectPath)}">${t(`Xem cả ${m.siblingTotal} căn`, `See all ${m.siblingTotal} homes`, `全${m.siblingTotal}件を見る`)} ${icon.arrow}</a></p>` : ''}</section>` : ''}
      ${rel}
      ${viewingBlock(lang, { subject, source: m.canonical, consultants: m.consultants })}
    </div>
    <aside class="dside dside--desk" aria-label="${t('Giá và đặt lịch', 'Price and viewing', '賃料とご予約')}">${priceCard(lang, { price: m.price, priceMax: m.priceTo, meta: esc(strip.map(([, s]) => s).join(' · ')), saveId: m.id, phone, team, vnd: true, fee: true })}</aside>
  </div>
</div>
${mobileBar(lang, { price: m.price, priceMax: m.priceTo, phone, fee: true })}`;

  const html = await layout({
    lang, title: m.title, desc: m.desc, canonical: m.canonical, alts: m.alts, robots: m.noindex ? ROBOTS_NOINDEX : ROBOTS_INDEX,
    image: m.photos[0]?.big, ogType: 'website', nav: 'areas', map: near ? 'lazy' : false, body, css: ['map.css', 'detail.css'], js: ['detail.js'], bodyClass: 'pg-detail', visit: unitVisit(m),
    jsonld: [ldBreadcrumb(crumbs), ldApartment({ pid: m.pid, name: m.h1, beds: m.beds, baths: m.baths, area: m.area, address: m.address, lat: m.lat, lng: m.lng, photos: m.photos.map((x) => x.big), price: m.price, priceTo: m.priceTo }, lang, m.canonical)],
  });
  return { html };
}
