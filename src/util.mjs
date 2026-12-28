// Tien ich dung chung: escape HTML, chuan hoa anh, dinh dang gia (USD/thang), khoang cach, chuan hoa 1 can ho.
export const ADMIN = process.env.PP_API || 'https://admin.propertyplus.com.vn';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const BS = String.fromCharCode(92);

/** Anh tu API: "\" -> "/", ghep domain admin neu la duong dan tuong doi; phan tu co the la {url,alt,caption}. */
export function img(u) {
  if (!u) return '';
  if (typeof u === 'object') u = u.url || '';
  u = String(u).split(BS).join('/').trim();
  if (!u) return '';
  if (/^https?:\/\//i.test(u)) { try { return encodeURI(decodeURI(u)); } catch { return u; } }
  return encodeURI(`${ADMIN}/${u.replace(/^\/+/, '')}`);
}
/** Ban nho cua anh nhieu co (…_800x600.webp -> …_400x300.webp). Chi doi khi ten theo mau do. */
export const imgSmall = (u) => String(u || '').replace(/_800x600\.(webp|jpe?g|png)$/i, '_400x300.$1');

export const stripHtml = (h) => String(h || '').replace(/&nbsp;/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
// Thuc the HTML -> ky tu (12/12): noi dung CKEditor cua Admin viet "S&acirc;n bay", "&amp;"... JSON-LD la van ban thuong, khong duoc de thuc the.
const LATIN1 = 'nbsp iexcl cent pound curren yen brvbar sect uml copy ordf laquo not shy reg macr deg plusmn sup2 sup3 acute micro para middot cedil sup1 ordm raquo frac14 frac12 frac34 iquest Agrave Aacute Acirc Atilde Auml Aring AElig Ccedil Egrave Eacute Ecirc Euml Igrave Iacute Icirc Iuml ETH Ntilde Ograve Oacute Ocirc Otilde Ouml times Oslash Ugrave Uacute Ucirc Uuml Yacute THORN szlig agrave aacute acirc atilde auml aring aelig ccedil egrave eacute ecirc euml igrave iacute icirc iuml eth ntilde ograve oacute ocirc otilde ouml divide oslash ugrave uacute ucirc uuml yacute thorn yuml'.split(' ');
const ENT = Object.assign(Object.fromEntries(LATIN1.map((n, i) => [n, String.fromCharCode(160 + i)])), {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", ndash: '\u2013', mdash: '\u2014', lsquo: '\u2018', rsquo: '\u2019', ldquo: '\u201C', rdquo: '\u201D', hellip: '\u2026', bull: '\u2022', euro: '\u20AC', trade: '\u2122',
});
export const decodeEntities = (s) => String(s ?? '').replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (m, e) => {
  if (e[0] === '#') { const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m; }
  return ENT[e] ?? m;
});
/** HTML -> van ban thuong (bo the + giai thuc the), cho JSON-LD. */
export const plainText = (h) => decodeEntities(stripHtml(h)).replace(/\u00A0/g, ' ').replace(/\s+/g, ' ').trim();
export const clip = (s, n) => { s = String(s || '').trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; };

/**
 * Mo ta meta vua gioi han (23/12/2026, site-audit D002: mo ta dai bi Google cat giua chung): dai hon max -> cat o CUOI CAU cuoi cung con vua
 * (phai giu duoc it nhat 60% do dai, de khong con moi cau dau ngan cun); khong co cho cat nhu vay -> cat o ranh gioi tu + "…".
 * Dau cham sau chu viet tat ("No. 46", "Tp. HCM") va trong so ("$1.150") khong tinh la het cau. max: 160 (vi / en), 130 (ja).
 */
export function fitDesc(s, max = 160) {
  const str = String(s ?? '').replace(/\s+/g, ' ').trim();
  if (str.length <= max) return str;
  const head = str.slice(0, max);
  let end = -1;
  for (const m of head.matchAll(/[.!?…](?=\s|$)|[。！？]/g)) {
    if (m[0] === '.' && /(?:^|[\s(])(?:No|Tp|St|Mr|Ms|Mrs|Dr|Q|P|vs|approx)$/i.test(head.slice(0, m.index))) continue;
    if (m.index + 1 === max && str[max] && !/\s/.test(str[max]) && !/[。！？]/.test(m[0])) continue; // dau cham nam giua mot tu bi cat
    end = m.index + m[0].length;
  }
  return end >= Math.ceil(max * 0.6) ? head.slice(0, end).trim() : clip(str, max);
}

/** "$3,275" (gia USD/thang, giu nguyen so API tra ve, chi them dau phan cach). */
export function usd(n) {
  const v = Number(n);
  if (!Number.isFinite(v) || v <= 0) return '';
  return '$' + Math.round(v).toLocaleString('en-US');
}
/** Gia "den" cua 1 can (Admin "Giá USD từ – đến", cot OfferPriceTo; API back4resi tra PriceTo tu 06/12/2026, API cong khai
 *  admin.propertyplus.com.vn tra "priceTo" khi Dev A them vao DTO Web.Public). Chi nhan khi > gia tu, nguoc lai 0. */
export function priceTop(raw, from) {
  const v = Math.round(Number(raw) || 0), f = Number(from) || 0;
  return f > 0 && v > f ? v : 0;
}
/** Dien tich dung de tinh KHOANG min-max (FAQ, the toa nha): duoi 15 m² coi la nhap sai trong Admin (vd can 4907 ghi 8 m²) -> 0 = bo qua.
 *  Trang cua chinh can do van hien so Admin. (22/12/2026) */
export const rangeArea = (a) => { const v = Number(a) || 0; return v >= 15 ? Math.round(v) : 0; };
/** Can ghi 0 phong ngu (viec 63, 28/12/2026): tu 60 m² tro xuong, hoac chua ghi dien tich, la studio. Rong hon la mat bang tang 1 hoac ca tang ma Admin
 *  chua ghi so phong (5626: 80 m², 5107: 180 m², 5078: 200 m²) -> "chua ro so phong": moi noi bo chu Studio, khong tu dat ten khac, khong xep vao loai can nao.
 *  Can van nam trong danh sach va van tinh vao tong so can. */
const STUDIO_MAX_M2 = 60;
export const isStudio = (u) => !(Number(u?.beds) > 0) && !(Number(u?.area) > STUDIO_MAX_M2);
export const roomsUnknown = (u) => !(Number(u?.beds) > 0) && !isStudio(u);
/** "$3,275 – $3,450" khi co gia den, nguoc lai "$3,275". */
export const usdRange = (a, b) => (a && b && b > a ? `${usd(a)} – ${usd(b)}` : usd(a || b));
/** "$3.3k" cho pin ban do (gon). */
export function usdShort(n) {
  const v = Number(n);
  if (!Number.isFinite(v) || v <= 0) return '';
  if (v < 1000) return '$' + Math.round(v);
  const k = Math.round(v / 100) / 10;
  return '$' + String(k).replace(/\.0$/, '') + 'k';
}

/** Duong chim bay giua 2 diem (km). */
export function haversine(lat1, lng1, lat2, lng2) {
  const R = 6371, rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1), dLng = rad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
export const fmtDist = (km, lang = 'en') => (km < 1 ? `${Math.round(km * 100) * 10} m` : `${(Math.round(km * 10) / 10).toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-US')} km`);
/** Phut di bo uoc tinh (80 m/phut, duong chim bay * 1.25). */
export const walkMin = (km) => Math.max(1, Math.round((km * 1250) / 80));

export const fmtDate = (s) => { if (!s) return ''; const d = new Date(s); return isNaN(d) ? String(s) : `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`; };

/** Ten quan gon: "Quận Tây Hồ" -> "Tây Hồ", "Tây Hồ district" -> "Tây Hồ", "タイホ区" giu nguyen. */
export const districtShort = (s) => String(s || '').replace(/^(Quận|Huyện|Thị xã)\s+/i, '').replace(/\s+(district|dist\.?)$/i, '').trim();

/** So tang de hien thi: bo so 0 dung truoc ("06" -> "6", "08-11" -> "8-11"), bo duoi "-PP" (ky hieu noi bo: "20-PP" -> "20"); "0", "00" -> '' = khong hien tang.
 *  "G", "12A", "10", "12-14", "7+8+9", "E2-16" giu nguyen. Chi muc va sitemap van giu gia tri goc.
 *  keep = can cua toa doi chung (isResting, src/resting.mjs): chi bo so 0 dung truoc nhu truoc viec 63. */
export const floorNo = (s, keep = false) => {
  const cut = (x) => x.replace(/(?<![\p{L}\p{N}.,])0+(?=\d)/gu, ''), f = String(s ?? '').trim();
  return keep ? cut(f) : cut(f.replace(/\s*-\s*PP$/i, '')).replace(/^0$/, '');
};

/** Ma video YouTube 11 ky tu tu link (embed/, watch?v=, youtu.be/, shorts/, live/). Link khac (vd toa do nhap nham vao o video) => ''. */
export const youtubeId = (url) =>
  (/(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?(?:[^#]*&)?v=|shorts\/|live\/|v\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i.exec(String(url || '')) || [])[1] || '';

/** Doan alias du an rac (JA: ten Nhat -> slug rong "--" / "-" / ""). */
export const junkAlias = (s) => !s || /^-+$/.test(s);

/**
 * Chuan hoa 1 can ho tu Apartment/_GetApartments.listApartments.
 * path: "/{lang}/" + urlHerf (khong "/" cuoi). enPath (tuy chon): duong dan EN cung can de va alias du an rac cua ban JA.
 */
export function apartment(o, lang, fix = null) {
  let href = String(o.urlHerf || '').trim().replace(/^\/+|\/+$/g, '');
  if (fix) href = fix(href, o) || href;
  const photo = img((o.photoList || [])[0]);
  return {
    id: Number(o.apartmentId) || 0,
    projectId: Number(o.projectId) || 0,
    project: String(o.projectName || '').trim(),
    building: String(o.buildingName || '').trim(),
    floor: floorNo(o.floorNo || ''),
    title: String(o.title || '').trim(),
    district: districtShort(o.districtName),
    price: Number(o.price) || 0,
    area: Number(o.area) || 0,
    beds: Number(o.bedRoomQty) || 0,
    baths: Number(o.bathRoomQty) || 0,
    bathtub: !!o.hasBathtub,
    type: Number(o.apartmentType) || 0, // 1 can ho dich vu, 2 chung cu
    lat: Number(o.lat) || 0, lng: Number(o.lng) || 0,
    photo, photoSmall: imgSmall(photo),
    address: String(o.address || '').trim(),
    path: href ? `/${lang}/${href}` : '',
  };
}
/**
 * Alias dung cua Admin khi dia chi dang mo chi khac o chu hoa / chu thuong hoac khoang trang thua; khac hon the (hoac Admin de trong) -> nguyen alias vao.
 * 23/12/2026: Admin khong phan biet hoa thuong nen /en/.../japanese-area va /en/.../Japanese-area deu 200 va tu canonical = hai trang trung nhau.
 * Alias trong Admin co the co dau cach cuoi ("Japanese-area ") -> cat hai dau; ben trong giu nguyen van (alias tieng Nhat co dau cach toan kho U+3000).
 */
export function adminAlias(lang, ds, alias) {
  const flat = (x) => x.replace(/\s+/g, ' ').trim().toLowerCase();
  const want = String((lang === 'vi' ? ds?.aliasVi : lang === 'en' ? ds?.aliasEn : ds?.aliasJa) || '').trim();
  return want && flat(want) === flat(String(alias)) ? want : alias;
}
