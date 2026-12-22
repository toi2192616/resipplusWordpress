// Nguon khach trong yeu cau tu van (22/12/2026). Truoc day FavoriteLink chi cho biet trang khach dang dung, khong biet khach den tu dau.
// Trinh duyet (public/js/site.js) nho 1 lan / phien vao sessionStorage - KHONG cookie, KHONG IP, khong luu ma quang cao:
//   { ref: ten mien gioi thieu, land: trang vao dau tien (khong query), us/um/uc: utm_source/medium/campaign, ad: co ma nhap Google Ads hay khong }
// va gui kem form trong truong LeadSource. O day KIEM LAI (chi nhan ten mien / duong dan hop le, bo ky tu la) roi viet thanh 1 dong
// tieng Viet cho nhan vien doc, chen vao CUOI noi dung yeu cau:
//   [Nguồn: google.com | Vào từ: /vi/blog/...-109 | Quảng cáo: không]
// Noi dung khach viet giu nguyen; tong khong vuot gioi han cua form - thieu cho thi cat / bo phan nguon truoc.
// Ham thuan -> test/lead-source.test.mjs.
export const SOURCE_MAX = 200;

const HOST_RE = /^(?=.{1,80}$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;
/** "https://www.Google.com/" hoac "www.google.com" -> "google.com"; khong hop le -> ''. */
export function cleanHost(s) {
  let h = String(s ?? '').trim().toLowerCase().replace(/^[a-z][a-z0-9+.-]*:\/\//, '').split(/[/?#:]/)[0].replace(/^www\./, '');
  return HOST_RE.test(h) ? h : '';
}
/** Duong dan cung site: bat dau bang "/", bo query / #, giai ma %, chi giu chu, so va / - _ . ' ~ ( ) +; toi da 120 ky tu. */
export function cleanPath(s) {
  let p = String(s ?? '').trim();
  if (!p.startsWith('/') || p.startsWith('//') || p.startsWith('/\\')) return '';
  p = p.split(/[?#]/)[0];
  try { p = decodeURIComponent(p); } catch { /* giu nguyen */ }
  p = p.replace(/[^\p{L}\p{N}/_\-.'~()+]/gu, '').replace(/\/{2,}/g, '/');
  return p.startsWith('/') ? [...p].slice(0, 120).join('') : '';
}
/** Gia tri UTM: chi chu, so, dau cach va _ - . + ; toi da 40 ky tu. */
export const cleanWord = (s) => [...String(s ?? '').replace(/[^\p{L}\p{N}_\-.+ ]/gu, ' ').replace(/\s+/g, ' ').trim()].slice(0, 40).join('');

/**
 * raw: doi tuong LeadSource trinh duyet gui (khong tin). Khong phai doi tuong -> '' (khong biet gi thi khong ghi).
 * Tra 1 dong <= SOURCE_MAX ky tu.
 */
export function leadSourceLine(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return '';
  const host = cleanHost(raw.ref), land = cleanPath(raw.land);
  const utm = [cleanWord(raw.us), cleanWord(raw.um), cleanWord(raw.uc)];
  const ad = raw.ad === 1 || raw.ad === true || raw.ad === '1';
  const build = (path, u) => `[Nguồn: ${host || 'gõ thẳng / không rõ'} | Vào từ: ${path || 'không rõ'} | Quảng cáo: ${ad ? 'có' : 'không'}${u ? ` | UTM: ${u}` : ''}]`;
  const utmText = utm.some(Boolean) ? utm.map((x) => x || '-').join(' / ') : '';
  let line = build(land, utmText);
  if ([...line].length > SOURCE_MAX) line = build(land, [...utmText].slice(0, 40).join(''));
  if ([...line].length > SOURCE_MAX) line = build([...land].slice(0, 60).join('') + '…', [...utmText].slice(0, 40).join(''));
  return [...line].slice(0, SOURCE_MAX).join('');
}

/** Noi dung khach viet + dong nguon o cuoi, tong <= max. Thieu cho: cat dong nguon (con qua it cho thi bo han), khong cat chu cua khach. */
export function withSource(content, line, max = 1500) {
  const c = String(content ?? '').slice(0, max);
  if (!line) return c;
  const room = max - c.length - (c ? 1 : 0);
  if (room < 20) return c;
  const l = line.length <= room ? line : line.slice(0, room - 2) + '…]';
  return c ? `${c}\n${l}` : l;
}
