// Trang toa nha (du an): /{lang}/{goc}/{tinh}/{quan}/{alias}-{pid}. Du lieu: Project/Detail (models.projectModel) + chi muc can.
// H1 giong site goc: "{tieu de} | Gia Thue mm/yyyy" (phan ngay in nho). Moi can dang trong cua toa, nhom theo so phong ngu.
// ?pp=1 (tu trang Du an cua chung toi, 10/12/2026): cung thong tin du an nhung CHI cac can cua chung toi (can da tich, hoac moi can
// neu du an duoc tich); canonical van la trang du an thuong.
import { esc, usd, plainText, roomsUnknown } from '../util.mjs';
import { tFor, paths } from '../i18n.mjs';
import { layout } from '../layout.mjs';
import { projectVisit } from '../visit-names.mjs';
import { ROBOTS_INDEX, ROBOTS_NOINDEX, ldBreadcrumb, ldModified, ldCity, crumbsHtml, abs, ORIGIN } from '../seo.mjs';
import { projectModel } from '../models.mjs';
import { getNav } from '../menu.mjs';
import { icon, num, unavailableBody } from '../page-parts.mjs';
import { gallery, unitPhotos, factList, servicesHtml, nearbyHtml, priceCard, viewingBlock, unitRows, districtHref, contactPhone, wrongLang, placeLine, mobileBar } from '../detail-parts.mjs';
import { stripHtml } from '../util.mjs';
import { structureArticle } from '../html-clean.mjs';
import { fixLinks } from '../link-fix.mjs';
import { homeLinksHtml } from '../area-links.mjs';
import { ourProjectUnits } from '../our-projects.mjs';
import { buildingFaq, mergeFaq } from '../faq.mjs';
import { consultants } from '../concierge.mjs';
import { vndHtml, fxNote } from '../fx.mjs';
import { bedRows, priceTableHtml, rentId, PAGE_IDS, rentOffersLd } from '../price-table.mjs';
import { index } from '../apt-index.mjs';
import { isResting } from '../resting.mjs';
import { nearbyBuildingsHtml } from '../nearby-buildings.mjs';
import { keyPlacesHtml } from '../key-places.mjs';

const safeDecode = (s) => { try { return decodeURI(s); } catch { return s; } };

export default async function project({ lang, params, rawPath, url }) {
  const t = tFor(lang), p = paths(lang);
  const m = await projectModel(lang, { province: params.province, district: params.district, seg: params.seg || params.project }, safeDecode(rawPath));
  if (m.redirect) return { redirect: m.redirect + url.search };
  if (m.status === 503) return { status: 503, html: await layout({ lang, title: 'Property Plus', robots: ROBOTS_NOINDEX, body: unavailableBody(lang) }) };
  if (m.status !== 200) return (await import('./notfound.mjs')).default({ lang });

  const [nav, phone, team] = await Promise.all([getNav(lang), contactPhone(lang), consultants(lang).catch(() => null)]);
  const dHref = districtHref(lang, nav, m.dslug);
  // Che do "Du an cua chung toi": thay danh sach can + so lieu bang cac can cua chung toi
  const ours = url.searchParams.get('pp') === '1' ? ourProjectUnits(m.id, lang) : null;
  if (ours) {
    const units = ours.units.slice().sort((p, q) => p.beds - q.beds || q.pp - p.pp || p.price - q.price);
    const lo = units.map((x) => x.price).filter(Boolean), hi = units.filter((x) => x.price).map((x) => x.priceTo || x.price);
    m.units = units;
    m.stats = { total: units.length, min: lo.length ? Math.min(...lo) : 0, max: hi.length ? Math.max(...hi) : 0 };
  }
  const oursName = t('Dự án của chúng tôi', 'Our residences', '自社運営物件');
  const crumbs = ours ? [
    { name: t('Trang chủ', 'Home', 'ホーム'), url: p.home },
    { name: oursName, url: p.ours },
    { name: m.name, url: m.canonical },
  ] : [
    { name: t('Trang chủ', 'Home', 'ホーム'), url: p.home },
    { name: t('Căn hộ cho thuê', 'Apartments for rent', '賃貸アパート'), url: p.list },
    { name: t('Hà Nội', 'Hanoi', 'ハノイ'), url: p.province('ha-noi') },
    m.district ? { name: m.district, url: dHref } : null,
    { name: m.name, url: m.canonical },
  ].filter(Boolean);

  const now = new Date();
  const h1Main = m.heading || m.name; // m.heading: tieu de rieng cua Admin; Title chi lap ten toa -> ten toa da chuan (models.mjs, 23/12/2026)
  const h1Tail = `${t('Giá Thuê', 'Rental Price', '賃料')} ${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
  const s = m.stats;
  const range = s.min && s.max && s.min !== s.max ? `${usd(s.min)} – ${usd(s.max)}` : usd(s.min || s.max);
  const homesT = s.total ? t(`${num(s.total, lang)} căn đang trống`, `${num(s.total, lang)} home${s.total > 1 ? 's' : ''} available`, `空室${num(s.total, lang)}件`) : '';

  // Can theo so phong ngu. Can chua ro so phong (viec 63): dung dau danh sach, khong tieu de nhom.
  const byBeds = new Map();
  const noRooms = m.units.filter(roomsUnknown);
  for (const u of m.units) { if (roomsUnknown(u)) continue; if (!byBeds.has(u.beds)) byBeds.set(u.beds, []); byBeds.get(u.beds).push(u); }
  const bedHead = (b, n) => `${b ? t(`${b} phòng ngủ`, `${b} bedroom${b > 1 ? 's' : ''}`, `${b}LDK`) : t('Studio', 'Studio', 'スタジオ')} <span class="num">(${n})</span>`;
  const homes = m.units.length
    ? (noRooms.length ? `<div class="ugrp">${unitRows(lang, noRooms)}</div>` : '') + [...byBeds].map(([b, arr]) => `<div class="ugrp" id="beds-${b}"><h3 class="dsec__h3">${bedHead(b, arr.length)}</h3>${unitRows(lang, arr)}</div>`).join('')
    : `<div class="empty"><p>${t('Hiện tòa nhà này chưa có căn trống. Hãy để lại yêu cầu, chúng tôi sẽ báo khi có căn phù hợp.', 'No home in this building is free right now. Leave a request and we will tell you when one becomes available.', '現在、この建物に空室はございません。ご希望をお知らせいただければ、空室が出た際にご連絡いたします。')}</p><p><a class="link" href="${esc(dHref)}">${esc(t(`Xem căn trống khác ở ${m.district}`, `See available homes in ${m.district}`, `${m.district}の空室を見る`))} ${icon.arrow}</a></p></div>`;

  // 22/12: bang gia theo so phong ngu (src/price-table.mjs) - tu 2 can dang trong moi hien; ten loai can tro xuong nhom can ben duoi.
  // Dong chu thich ty gia (dung 1 dong / trang) nam duoi bang; khong co bang thi nam cuoi muc "Can dang trong".
  const fxLine = s.min || s.max ? fxNote(lang) : '';
  const rentRows = m.units.length >= 2 ? bedRows(m.units) : null; // dung chung cho bang va JSON-LD (rentOffersLd)
  const ptab = rentRows ? priceTableHtml(lang, {
    id: rentId(lang), cls: 'dsec', by: 'beds', rows: rentRows, count: m.units.length, updated: index()?.built, bedHref: (b) => `#beds-${b}`, after: fxLine,
    heading: t(`Giá thuê ${m.name} theo số phòng ngủ`, `${m.name} rent by number of bedrooms`, `${m.name}の間取り別賃料`),
  }) : '';

  // 12/12: gia tri Admin chua dich (tieng Viet tren trang EN/JA) -> bo dong / muc do (wrongLang, src/detail-parts.mjs).
  const ok = (v) => (v && !wrongLang(lang, v) ? v : '');
  const f = Object.fromEntries(Object.entries(m.facts).map(([k, v]) => [k, typeof v === 'string' ? ok(v) : v]));
  const facts = factList([
    [t('Năm hoàn thành', 'Completed', '竣工'), f.year ? `<span class="num">${f.year}</span>` : ''],
    [t('Quy mô', 'Size', '規模'), esc(f.size)],
    // Truong Admin "ownership": noi dung lan loai toa nha ("Tòa nhà căn hộ dịch vụ") va hinh thuc so huu -> nhan "Loai hinh" nhu production (inc/project-facts.php), khong phai "Tieu chuan".
    [t('Loại hình', 'Building type', '物件タイプ'), esc(f.standard)],
    [t('Diện tích căn', 'Apartment sizes', '専有面積'), esc(f.areas)],
    [t('Loại phòng', 'Layouts', '間取り'), esc(f.beds)],
    [t('Điện dự phòng', 'Backup power', '非常用電源'), esc(f.power)],
    [t('Nước nóng', 'Hot water', '給湯'), esc(f.water)],
    [t('Chỗ đỗ ô tô', 'Car parking', '駐車場'), f.parking ? t('Có', 'Yes', 'あり') : ''],
  ]);
  // 12/12/2026: tat muc "Bang gia tham khao cua toa nha" (Admin priceInfo, gia cu cua chu nha, vd. Lotte "tinh den thang 2 nam 2017") theo yeu cau.
  // Bat lai: SHOW_PRICE_INFO = true.
  const SHOW_PRICE_INFO = false;
  const priceInfo = SHOW_PRICE_INFO && f.priceInfo ? `<details class="pinfo"><summary>${t('Bảng giá tham khảo của tòa nhà', 'Building price notes', '建物の賃料の目安')}</summary><p>${esc(f.priceInfo).replace(/\n/g, '<br>')}</p></details>` : '';
  const svc = servicesHtml(lang, m, m.id);
  const near = nearbyHtml(lang, m.near, { id: m.id, lat: m.lat, lng: m.lng, name: m.name }), far = keyPlacesHtml(lang, m); // far: bang 5 diem, co ca khi toa chua co dia diem quanh (viec 76)
  // Bai viet: muc luc + neo tieu de; tieu de bai ha mot cap (nam duoi H2 "Ve ..." cua muc).
  const art = m.article && !wrongLang(lang, m.article) ? structureArticle(m.article, { lang, base: 3, reserve: PAGE_IDS }) : { html: '', toc: '' };
  art.html = await fixLinks(art.html, lang); // src/link-fix.mjs
  m.faq = m.faq.filter((q) => !wrongLang(lang, q.q) && !wrongLang(lang, q.a));
  for (const q of m.faq) q.a = await fixLinks(q.a, lang);
  // 12/12: FAQ tu sinh tu du lieu cua chinh toa (gia + so can, dien tich + phong ngu, dich vu da gom, sieu thi / y te gan nhat) - src/faq.mjs.
  // Cau Admin (questionList) dat truoc; cau tu sinh chi them chu de Admin chua hoi; thieu du lieu thi bo cau.
  m.faq = mergeFaq(m.faq, buildingFaq(lang, { name: m.name, units: m.units, included: m.included, near: m.near, rest: isResting(m.id) }));
  const faq = m.faq.length ? `<section class="dsec" aria-labelledby="s-faq"><h2 id="s-faq" class="dsec__h">${t('Câu hỏi thường gặp', 'Questions about this building', 'よくあるご質問')}</h2><div class="faq">${m.faq.map((q) => `<details class="faq__i"><summary>${esc(q.q)}</summary><div class="prose">${q.a}</div></details>`).join('')}</div></section>` : '';

  // 23/12 (viec 29): dong link chu sang trang khu vuc trum len toa, trang so phong ngu cua can dang trong, trang loai hinh.
  const rel = homeLinksHtml(lang, { lat: m.lat, lng: m.lng, units: m.units, seen: art.html + m.faq.map((q) => q.a).join('') });
  // 11/12 interlink: trang du an thuong (khong ?pp=1) cua du an co can Property Plus van hanh -> ghi chu + link sang cac can do / trang Du an cua chung toi.
  const ourHere = ours ? null : ourProjectUnits(m.id, lang);
  const ourHereNote = ourHere?.units.length ? `<p class="dhead__pp"><span class="u__pp">PP</span><span>${esc(t(
    `Property Plus vận hành ${num(ourHere.units.length, lang)} căn tại ${m.name}, dịch vụ gộp vào giá thuê.`,
    `Property Plus runs ${num(ourHere.units.length, lang)} ${ourHere.units.length === 1 ? 'home' : 'homes'} at ${m.name}, with services in the rent.`,
    `${m.name}では、プロパティプラスが${num(ourHere.units.length, lang)}室を運営しており、サービスを賃料にまとめてご提供しております。`))} <a href="${esc(m.canonical)}?pp=1">${t('Xem các căn này', 'See these homes', 'お部屋を見る')}</a> · <a href="${esc(p.ours)}">${oursName}</a></span></p>` : '';
  const oursNote = ours ? `<p class="dhead__pp"><span class="u__pp">PP</span><span>${esc(t(
    `Bạn đang xem các căn do Property Plus vận hành tại ${m.name}: giá thuê đã gồm dịch vụ buồng phòng, internet, truyền hình và hotline 24/7.`,
    `You are viewing our residences at ${m.name}: run by Property Plus, with housekeeping, internet, TV and a 24/7 hotline included in the rent.`,
    `${m.name}の自社運営物件を表示しております。プロパティプラスが運営し、清掃・インターネット・テレビ・24時間ホットラインが賃料に含まれております。`))}</span></p>` : '';
  const photos = m.photos.length || isResting(m.id) ? m.photos : unitPhotos(lang, m.units); // toa chua co anh rieng -> anh cac can dang trong (viec 71)
  // Chi co dung mot anh can co nho: may tinh dat anh trong cot noi dung, rong toi da 640 (keo het trang thi mo); dien thoai nhu cu.
  const one = photos.length === 1 && photos[0].soft && !m.video && !m.videoMobile;
  const gal = gallery(lang, photos, m.video, m.videoMobile, false, one ? { cls: 'gal--one' } : {});
  const body = `${one ? '' : gal}
<div class="paper dpage">
  <div class="wrap dpage__in">
    <div class="dmain">${one ? `
      ${gal}` : ''}
      <header class="dhead">
        ${crumbsHtml(lang, crumbs)}
        <h1 class="dhead__h1">${esc(h1Main)}<span class="dhead__tail"><span class="sr"> | </span>${esc(h1Tail)}</span></h1>
        <p class="dhead__sub">${icon.pin}<span>${esc(placeLine(m.address, m.district))}</span></p>
        ${s.total ? `<ul class="dstrip"><li>${icon.bed}<span>${esc(homesT)}</span></li>${range ? `<li class="dstrip__p num">${range}<small>${t('/tháng', '/month', '/月')}</small>${vndHtml(s.min || s.max, s.max, lang, { cls: 'dstrip__vnd' })}</li>` : ''}</ul>` : ''}
        ${oursNote}${ourHereNote}
        ${m.intro && !wrongLang(lang, m.intro) ? `<p class="dhead__intro">${esc(stripHtml(m.intro))}</p>` : ''}
      </header>
      <div class="dside dside--mobile">${priceCard(lang, { price: s.min, priceMax: s.max, phone, vnd: true, fee: true })}</div>
      ${ptab}
      <section class="dsec" id="homes" aria-labelledby="s-homes"><h2 id="s-homes" class="dsec__h">${ours ? t('Căn của Property Plus', 'Property Plus homes', 'プロパティプラスの物件') : t('Căn đang trống', 'Available homes', '空室一覧')}</h2>${homes}${ptab ? '' : fxLine}</section>
      ${facts || priceInfo ? `<section class="dsec" aria-labelledby="s-bld"><h2 id="s-bld" class="dsec__h">${t('Tòa nhà', 'The building', '建物の概要')}</h2>${facts}${priceInfo}</section>` : ''}
      ${svc ? `<section class="dsec" aria-labelledby="s-svc"><h2 id="s-svc" class="dsec__h">${t('Dịch vụ và tiện ích', 'Services and facilities', 'サービスと設備')}</h2>${svc}</section>` : ''}
      ${near || far ? `<section class="dsec" aria-labelledby="s-near"><h2 id="s-near" class="dsec__h">${t('Quanh tòa nhà', 'Around the building', '周辺環境')}</h2>${near}${far}</section>` : ''}
      ${art.html ? `<section class="dsec" aria-labelledby="s-art"><h2 id="s-art" class="dsec__h">${esc(t(`Về ${m.name}`, `About ${m.name}`, `${m.name}について`))}</h2>${art.toc}<div class="prose clamp" data-clamp>${art.html}</div></section>` : ''}
      ${ours ? '' : nearbyBuildingsHtml(lang, m)}
      ${rel}
      ${faq}
      ${viewingBlock(lang, { subject: m.name, source: m.canonical, consultants: [] })}
    </div>
    <aside class="dside dside--desk" aria-label="${t('Giá và đặt lịch', 'Price and viewing', '賃料とご予約')}">${priceCard(lang, { price: s.min, priceMax: s.max, meta: esc(homesT), phone, team, vnd: true, fee: true })}</aside>
  </div>
</div>
${mobileBar(lang, { price: s.min, priceMax: s.max, phone, fee: true })}`;

  const ld = [ldBreadcrumb(crumbs), {
    '@context': 'https://schema.org', '@type': 'ApartmentComplex', '@id': abs(m.canonical) + '#building', name: m.name, url: abs(m.canonical),
    address: m.address ? { '@type': 'PostalAddress', streetAddress: m.address, addressLocality: ldCity(lang, m.id), addressCountry: 'VN' } : undefined,
    geo: m.lat && m.lng ? { '@type': 'GeoCoordinates', latitude: m.lat, longitude: m.lng } : undefined,
    image: photos.slice(0, 6).map((x) => x.big), // toa chua co anh rieng: anh cac can dang hien tren trang (viec 69)
    numberOfAvailableAccommodationUnits: s.total ? { '@type': 'QuantitativeValue', value: s.total } : undefined,
  }];
  // 22/12/2026: khoang gia theo so phong ngu (chi khi co bang gia, tuc tu 2 can) - cung so lieu voi bang dang hien.
  if (rentRows) ld.push(rentOffersLd(rentRows, { name: m.name, lang, url: abs(m.canonical), placeId: abs(m.canonical) + '#building', sellerId: ORIGIN + '/#organization' }));
  // 23/12/2026: ngay sua that (bai toa nha / du lieu du an, lay ngay moi hon). API chua tra ngay -> khong in nut nay.
  const wp = ldModified('WebPage', { url: m.canonical, name: m.title, lang, modified: m.modified, mainId: abs(m.canonical) + '#building' });
  if (wp) ld.push(wp);
  if (m.faq.length) ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: m.faq.map((q) => ({ '@type': 'Question', name: q.q, acceptedAnswer: { '@type': 'Answer', text: q.text || plainText(q.a) } })) });

  const html = await layout({
    lang, title: m.title, desc: m.desc, canonical: m.canonical, robots: m.noindex ? ROBOTS_NOINDEX : ROBOTS_INDEX,
    // ?pp=1: doi ngon ngu van o che do nay; canonical = trang du an thuong
    alts: ours ? Object.fromEntries(Object.entries(m.alts).map(([l, v]) => [l, `${v}?pp=1`])) : m.alts,
    image: m.photos[0]?.big, nav: ours ? 'ours' : 'areas', map: near ? 'lazy' : false, body, css: ['map.css', 'detail.css'], js: ['detail.js'], bodyClass: 'pg-detail', visit: projectVisit(m.id, m.name),
    jsonld: ld,
  });
  return { html };
}
