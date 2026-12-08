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
export const clip = (s, n) => { s = String(s || '').trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; };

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
    floor: String(o.floorNo || '').trim(),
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
