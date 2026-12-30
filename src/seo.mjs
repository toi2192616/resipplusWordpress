// SEO dung chung cho Resi: ten mien chuan, the <head> (canonical, hreflang vi/en/ja + x-default=EN, robots, Open Graph),
// JSON-LD, breadcrumb. GIU NGUYEN quy uoc cua theme WordPress Resi (inc/seo-head.php, inc/language-route.php).
import { esc } from './util.mjs';
import { tFor, LOCALE } from './i18n.mjs';
import { isResting } from './resting.mjs';

export const ORIGIN = String(process.env.PP_ORIGIN || 'https://propertyplus.com.vn').replace(/\/+$/, '');
export const SITE_NAME = 'Property Plus';
/** Logo khai trong JSON-LD (viec 84, 30/12/2026): Google can toi thieu 112 x 112; tep nay 147 x 134. Truoc do khai logo.png, tep khong co -> 404. */
export const LOGO = ORIGIN + '/assets/img/logo-gold-text.png';
// Server TEST (vd. cho phong marketing): PP_NOINDEX=1 -> moi trang noindex (meta + header X-Robots-Tag), robots.txt chan het.
export const SITE_NOINDEX = process.env.PP_NOINDEX === '1';

/** Duong dan tuong doi -> URL tuyet doi (khong "/" cuoi, tru trang chu "/"). */
export function abs(p) {
  if (!p) return ORIGIN + '/';
  if (/^https?:\/\//i.test(p)) return p;
  const s = p.startsWith('/') ? p : '/' + p;
  const [path, q] = s.split('?');
  const clean = path.length > 1 ? path.replace(/\/+$/, '') : path;
  return ORIGIN + clean + (q ? '?' + q : '');
}

const BS = String.fromCharCode(92);
const LS = new RegExp('[' + String.fromCharCode(0x2028) + String.fromCharCode(0x2029) + ']', 'g');
export const safeJson = (o) => JSON.stringify(o).replace(/</g, BS + 'u003c').replace(LS, (c) => BS + 'u' + c.charCodeAt(0).toString(16));
export const jsonLdTag = (o) => `<script type="application/ld+json">${safeJson(o)}</script>`;

export const ROBOTS_INDEX = 'index, follow, max-image-preview:large';
export const ROBOTS_NOINDEX = 'noindex, follow';

/** Thong tin doanh nghiep (giu nguyen inc/seo-head.php cua theme Resi). */
export function business(lang) {
  return {
    name: SITE_NAME,
    phone: '+84856662566',
    street: lang === 'vi' ? 'Tòa nhà 292, P. Tây Sơn, Trung Liệt, Đống Đa, Hà Nội'
      : lang === 'ja' ? '4F Kinh Do Building, 292 Tay Son, Trung Liet, Dong Da, Hanoi' : '4th floor, Kinh Do Building, 292 Tay Son, Trung Liet, Dong Da, Hanoi',
    locality: { vi: 'Hà Nội', en: 'Hanoi', ja: 'ハノイ' }[lang] || 'Hanoi',
    postal: '11515', lat: 21.0070477, lng: 105.8228378, founded: '2011', price: '$200 - $5100',
    sameAs: ['https://www.facebook.com/propertyplusgroup', 'https://www.youtube.com/@propertyplusvietnam4956', 'https://www.instagram.com/propertyplus.vietnam', 'https://line.me/ti/p/TAkfiXNubz'],
  };
}

/**
 * Cac the SEO trong <head>.
 * o: { lang, canonical, alts: { vi, en, ja } (duong dan cung trang o tung ngon ngu; thieu = bo), robots, title, desc, image, type, jsonld: [] }
 */
export function seoHead(o) {
  const { lang = 'en', canonical, alts = {}, robots = ROBOTS_INDEX, title = '', desc = '', image = '', type = 'website', jsonld = [] } = o;
  const out = [];
  const self = canonical ? abs(canonical) : '';
  if (self) out.push(`<link rel="canonical" href="${esc(self)}">`);
  out.push(`<meta name="robots" content="${esc(SITE_NOINDEX ? 'noindex, nofollow' : robots)}">`);
  if (self && alts) { // alts: null = khong in the hreflang nao, ke ca ngon ngu cua chinh trang
    const all = { ...alts, [lang]: canonical };
    for (const l of ['vi', 'en', 'ja']) if (all[l]) out.push(`<link rel="alternate" hreflang="${l}" href="${esc(abs(all[l]))}">`);
    if (all.en) out.push(`<link rel="alternate" hreflang="x-default" href="${esc(abs(all.en))}">`);
  }
  out.push(`<meta property="og:site_name" content="${SITE_NAME}">`);
  out.push(`<meta property="og:locale" content="${LOCALE[lang] || 'en_US'}">`);
  for (const l of ['vi', 'en', 'ja']) if (l !== lang) out.push(`<meta property="og:locale:alternate" content="${LOCALE[l]}">`);
  out.push(`<meta property="og:type" content="${esc(type)}">`);
  if (title) out.push(`<meta property="og:title" content="${esc(title)}">`);
  if (desc) out.push(`<meta property="og:description" content="${esc(desc)}">`);
  if (self) out.push(`<meta property="og:url" content="${esc(self)}">`);
  if (image) out.push(`<meta property="og:image" content="${esc(abs(image))}">`);
  out.push(`<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}">`);
  out.push('<meta name="geo.region" content="VN-HN"><meta name="geo.placename" content="Hà Nội">');
  for (const j of jsonld.filter(Boolean)) out.push(jsonLdTag(j));
  return out.join('\n');
}

/** items: [{ name, url }] - phan tu cuoi la trang hien tai. */
export function ldBreadcrumb(items) {
  return {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: abs(it.url) })),
  };
}

export function crumbsHtml(lang, items, cls = '') {
  const t = tFor(lang);
  if (!items?.length) return '';
  const last = items.length - 1;
  return `<nav class="crumbs ${cls}" aria-label="${t('Đường dẫn', 'Breadcrumb', 'パンくずリスト')}">${items.map((it, i) => (i === last
    ? `<span aria-current="page" class="crumbs__cur">${esc(it.name)}</span>`
    : `<a href="${esc(it.url)}">${esc(it.name)}</a><span aria-hidden="true">/</span>`)).join('')}</nav>`;
}

export function ldItemList(items, name) {
  return {
    '@context': 'https://schema.org', '@type': 'ItemList', name,
    itemListElement: items.filter((b) => b.path).map((b, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(b.path), name: b.name })),
  };
}

const LANG_TAG = { vi: 'vi-VN', en: 'en', ja: 'ja' };

/** Organization + RealEstateAgent + WebSite (trang chu), giong @graph cua theme Resi. */
export function ldOrganization(lang) {
  const b = business(lang);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': ['Organization', 'RealEstateAgent'], '@id': ORIGIN + '/#organization', name: b.name, url: ORIGIN + '/',
        logo: LOGO,
        // GEO 11/12/2026: mo ta theo ngon ngu trang (truoc: 1 cau EN cho ca 3), chi su that co tren site.
        description: {
          vi: 'Property Plus (thành lập năm 2011) tư vấn và quản lý căn hộ cho thuê tại Hà Nội cho người nước ngoài: căn hộ dịch vụ 5 sao, chung cư cao cấp và các căn do Property Plus vận hành. Người thuê không mất phí môi giới; tư vấn bằng tiếng Nhật, tiếng Anh, tiếng Việt.',
          en: 'Property Plus (founded 2011) is a Hanoi apartment rental agency and management company for foreign residents: five-star serviced apartments, premium condominiums and homes run by Property Plus. No brokerage fee for tenants; consultants speak Japanese, English and Vietnamese.',
          ja: 'プロパティプラス（2011年設立）は、ハノイで外国人のお客様向けに賃貸アパートをご紹介・管理しております。五つ星サービスアパート、高級コンドミニアム、当社運営のお部屋をご案内し、借主様の仲介手数料は無料です。日本語・英語・ベトナム語で対応いたします。',
        }[lang] || 'Luxury Apartment For Rent For Foreigners In Hanoi',
        knowsLanguage: ['vi', 'en', 'ja'],
        telephone: b.phone, priceRange: b.price, foundingDate: b.founded,
        address: { '@type': 'PostalAddress', streetAddress: b.street, addressLocality: b.locality, postalCode: b.postal, addressCountry: 'VN' },
        geo: { '@type': 'GeoCoordinates', latitude: b.lat, longitude: b.lng },
        areaServed: { '@type': 'City', name: 'Hà Nội' },
        contactPoint: { '@type': 'ContactPoint', telephone: b.phone, contactType: 'sales', areaServed: 'VN', availableLanguage: ['Vietnamese', 'English', 'Japanese'] },
        openingHoursSpecification: [
          { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '08:30', closes: '12:00' },
          { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '13:30', closes: '17:30' },
        ],
        sameAs: b.sameAs,
      },
      { '@type': 'WebSite', '@id': ORIGIN + '/#website', url: ORIGIN + '/', name: b.name, inLanguage: LANG_TAG[lang], publisher: { '@id': ORIGIN + '/#organization' } },
    ],
  };
}

// GEO 11/12/2026: cac trang tinh truoc chi co BreadcrumbList. Nay noi vao thuc the Property Plus de AI/Google biet trang thuoc ai.
export const ORG_REF = () => ({ '@type': 'Organization', '@id': ORIGIN + '/#organization', name: SITE_NAME, url: ORIGIN + '/' });
/** Tac gia / nha xuat ban cua bai viet (viec 69): trang bai khong in nut cong ty nen phai ghi du ten, link, logo, khong chi @id. */
export const ldPublisher = () => ({ ...ORG_REF(), logo: { '@type': 'ImageObject', url: LOGO } });
/** Ten thanh pho trong dia chi JSON-LD theo ngon ngu trang; toa doi chung giu nhu cu toi het 20/01/2027. */
export const ldCity = (lang, pid) => (lang === 'vi' || isResting(pid) ? 'Hà Nội' : lang === 'ja' ? 'ハノイ' : 'Hanoi');

/** Trang tong hop / lien he: type = 'ContactPage' | 'CollectionPage'; items [{ path, name }] -> ItemList (vd. danh sach bai viet). */
export function ldPage(type, { url, name, desc, lang, items }) {
  const o = { '@context': 'https://schema.org', '@type': type, url: abs(url), name, inLanguage: LANG_TAG[lang], about: ORG_REF() };
  if (desc) o.description = desc;
  const list = (items || []).filter((b) => b.path);
  if (list.length) o.mainEntity = { '@type': 'ItemList', itemListElement: list.map((b, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(b.path), name: b.name })) };
  return o;
}

/* ---- Ngay trong JSON-LD (23/12/2026) ----
 * API Admin tra ngay KHONG kem mui gio ("2022-04-20T12:00:15.897", gio Ha Noi); de nguyen thi may doc hieu la gio UTC, lech 7 tieng.
 * ldDate: chuoi ISO co mui gio (noi +07:00 khi chuoi chua co; chuoi da co Z / +hh:mm thi giu), bo phan le cua giay.
 * Chuoi chi co ngay ("2026-12-22") giu nguyen. Trong / sai dang / nam < 2000 (ngay mac dinh 0001-01-01 cua .NET) -> ''.
 */
const TZ_VN = '+07:00';
export function ldDate(x) {
  const m = /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2})(?::(\d{2}))?(?:[.,]\d+)?\s*(Z|[+-]\d{2}(?::?\d{2})?)?)?$/i.exec(String(x ?? '').trim());
  if (!m || m[1] < '2000') return '';
  if (!m[2]) return Number.isNaN(Date.parse(m[1])) ? '' : m[1];
  let z = (m[4] || TZ_VN).toUpperCase();
  if (z !== 'Z') { const d = z.replace(':', ''); z = `${d.slice(0, 3)}:${d.slice(3) || '00'}`; }
  const iso = `${m[1]}T${m[2]}:${m[3] || '00'}${z}`;
  return Number.isNaN(Date.parse(iso)) ? '' : iso;
}
const ldMs = (iso) => Date.parse(iso.length === 10 ? `${iso}T00:00:00${TZ_VN}` : iso);
/** Ngay moi nhat trong cac gia tri API (bo gia tri trong / sai); khong co gia tri nao dung -> ''. */
export function ldLatest(...xs) {
  let best = '';
  for (const x of xs) { const iso = ldDate(x); if (iso && (!best || ldMs(iso) > ldMs(best))) best = iso; }
  return best;
}

/**
 * Ngay sua that cua trang (trang khu vuc, trang dau moi tinh, trang toa nha): nut WebPage / CollectionPage mang dateModified.
 * (dateModified la thuoc tinh cua CreativeWork; ItemList / ApartmentComplex dang co tren cac trang nay khong mang duoc.)
 * modified: gia tri API hoac chuoi da qua ldLatest. API chua tra ngay -> null: KHONG in nut, khong dung ngay hom nay thay the.
 * mainId: @id cua thuc the chinh tren trang (vd. '#building' cua trang toa nha).
 */
export function ldModified(type, { url, name, lang, modified, mainId }) {
  const dateModified = ldDate(modified);
  if (!dateModified) return null;
  return {
    '@context': 'https://schema.org', '@type': type, '@id': abs(url) + '#webpage', url: abs(url), ...(name ? { name } : {}), inLanguage: LANG_TAG[lang],
    isPartOf: { '@type': 'WebSite', '@id': ORIGIN + '/#website', name: SITE_NAME, url: ORIGIN + '/' },
    ...(mainId ? { mainEntity: { '@id': mainId } } : {}), dateModified,
  };
}

/** Trang dich vu / chu nha: Service do Property Plus cung cap tai Ha Noi. */
export function ldService({ url, name, desc, lang, serviceType }) {
  return {
    '@context': 'https://schema.org', '@type': 'Service', '@id': abs(url) + '#service', url: abs(url), name,
    ...(desc ? { description: desc } : {}), serviceType, inLanguage: LANG_TAG[lang], provider: ORG_REF(), areaServed: { '@type': 'City', name: 'Hà Nội' },
  };
}

/** Can ho cho thue: Accommodation (Apartment) + Offer gia/thang (chi dung so lieu API). */
export function ldApartment(a, lang, url) {
  return {
    '@context': 'https://schema.org', '@type': 'Apartment', name: a.name, url: abs(url),
    numberOfRooms: a.beds || undefined, numberOfBedrooms: a.beds || undefined, numberOfBathroomsTotal: a.baths || undefined,
    floorSize: a.area ? { '@type': 'QuantitativeValue', value: a.area, unitCode: 'MTK' } : undefined,
    address: a.address ? { '@type': 'PostalAddress', streetAddress: a.address, addressLocality: ldCity(lang, a.pid), addressCountry: 'VN' } : undefined,
    geo: a.lat && a.lng ? { '@type': 'GeoCoordinates', latitude: a.lat, longitude: a.lng } : undefined,
    image: (a.photos || []).slice(0, 6).map((p) => abs(p)),
    inLanguage: LANG_TAG[lang],
    offers: a.price ? { '@type': 'Offer', price: a.price, priceCurrency: 'USD',
      // Khoang gia (Admin "Giá USD từ – đến"): price = gia tu, them minPrice/maxPrice theo thang.
      ...(a.priceTo > a.price ? { priceSpecification: { '@type': 'UnitPriceSpecification', minPrice: a.price, maxPrice: a.priceTo, priceCurrency: 'USD', unitText: 'MONTH' } } : {}),
      businessFunction: 'http://purl.org/goodrelations/v1#LeaseOut', availability: 'https://schema.org/InStock', seller: { '@id': ORIGIN + '/#organization' } } : undefined,
  };
}
