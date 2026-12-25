// Phan tinh toan cua trang dia diem /{lang}/easy-living/{id} (23/12/2026): nhan loai hinh, tieu de, danh sach dia diem khac, toa nha gan dia diem.
// Ham thuan (khong goi API) de thu duoc: test/place-parts.test.mjs.
import { haversine } from './util.mjs';
import { groupByBuilding } from './apt-index.mjs';
import { latinName, normTitle } from './seo-auto.mjs';

// Loai dia diem: API tra typeDisp TIENG VIET ("7.Nha khoa") o ca 3 ngon ngu -> dich theo so. Du 21 loai cua backend (SpecialLocationType).
// 13/12: so loai Easy living KHAC bang FACILITY cua "Quanh toa nha" (5 = Shop nho, khong phai truong hoc) -> khong dung FACILITY.
const TYPES = {
  1: ['Hospital', '病院'], 2: ['Clinic', 'クリニック'], 3: ['Restaurant', 'レストラン'], 4: ['Restaurant & bar', 'レストラン・バー'], 5: ['Small shop', '小さなお店'],
  6: ['Noodle shop', '麺料理店'], 7: ['Dental clinic', '歯科クリニック'], 8: ['Café', 'カフェ'], 9: ['Hair salon', 'ヘアサロン'], 10: ['Nail salon', 'ネイルサロン'],
  11: ['Laundry', 'ランドリー'], 12: ['Supermarket', 'スーパーマーケット'], 13: ['Market', '市場'], 14: ['Hotel', 'ホテル'], 15: ['Gym', 'フィットネスジム'],
  16: ['School', '学校'], 17: ['Office lunch', 'ランチ・定食'], 18: ['Karaoke', 'カラオケ'], 19: ['Massage & sauna', 'マッサージ・サウナ'],
  50: ['Popular area', '人気エリア'], 51: ['Suggested area', 'おすすめエリア'],
};
/** Nhan loai hinh theo ngon ngu. Loai la tren trang EN / JA -> '' (khong de lot tieng Viet). */
export function placeType(d, lang) {
  const raw = String(d?.typeDisp || '').trim();
  if (lang === 'vi') return raw.replace(/^\d+\s*[.\-):]\s*/, '');
  const tr = TYPES[Number(d?.type) || Number(/^\d+/.exec(raw)?.[0])];
  return tr ? tr[lang === 'en' ? 0 : 1] : '';
}

/** Gio mo cua: "08:00 – 19:00". Admin nhap lan "18:00:00", "cả ngày"; trong ca hai -> ''. */
export function placeHours(d, lang) {
  const one = (s) => String(s || '').trim().replace(/^(\d{1,2}:\d{2}):\d{2}$/, '$1').replace(/^cả ngày$/i, { en: 'all day', ja: '終日' }[lang] || '$&');
  return [one(d?.openTime), one(d?.closeTime)].filter(Boolean).join(' – ');
}

/** So nha + pho trong dia chi Admin: "8th floor Lotte Center, 54 Lieu Giai, Hanoi" -> "54 Lieu Giai". Khong chac -> ''. */
export function streetOf(address) {
  const parts = String(address || '').split(',').map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const floor = /^(\d+(st|nd|rd|th)|\d+f|tầng|floor|lầu)(?=\s|$)/i, lane = /^(lane|alley|ngõ|ngách|hẻm)(?=\s|$)/i, bare = /^(số |no\.? ?)?\d+[a-z]?([/-]\d+[a-z]?)*$/iu;
  for (let i = parts.length - 1; i >= 0; i--) {
    const s = parts[i];
    if (floor.test(s) || /^(no\.? ?\d+ street|(đường|phố) số \d+)$/iu.test(s)) continue; // "no 2 street": khong ro pho nao
    if (/^(số |no\.? ?)?\d+[a-z]?([/-]\d+[a-z]?)* \p{L}/iu.test(s)) return s;
    if (bare.test(s) && parts[i + 1] && !lane.test(parts[i + 1])) return `${s} ${parts[i + 1]}`; // "54, Lieu Giai"
    if (/^(phố|đường) \p{L}|\p{L} street$/iu.test(s)) return bare.test(parts[i - 1] || '') ? `${parts[i - 1]} ${s}` : s;
  }
  return '';
}

/** Tieu de trang: "{Ten}, {so nha + pho}: Address & Opening Hours". Khong co gio mo cua -> bo phan gio; dai qua 60 ky tu -> bo pho.
 *  (ban Anh van qua 60 thi rut con "Address & Hours"). Ten tieng Viet tren trang EN / JA viet khong dau (quy tac 22/12). */
export function placeTitle(lang, { name, address = '', hours = '' }) {
  const n = latinName(String(name || '').replace(/\s+/g, ' ').trim(), lang), has = /\d/.test(hours);
  if (lang === 'ja') return `${n}｜住所${has ? '・営業時間' : ''}`;
  const tail = lang === 'vi' ? `: địa chỉ${has ? ', giờ mở cửa' : ''}` : `: Address${has ? ' & Opening Hours' : ''}`;
  const street = latinName(streetOf(address), lang);
  const fits = (s) => [...s].length <= 60, full = street ? `${n}, ${street}${tail}` : n + tail;
  return fits(full) ? full : fits(n + tail) ? n + tail : n + tail.replace('Opening Hours', 'Hours');
}

/** Toa do nam trong Ha Noi (khung hanh chinh). Admin co ban ghi 0,0 va ban ghi go nham (vd dia diem 211: vi do 22.87). */
export const inHanoi = (lat, lng) => lat >= 20.5 && lat <= 21.4 && lng >= 105.2 && lng <= 106.1;
const pos = (x) => { const lat = Number(x?.locationLat), lng = Number(x?.locationLng); return inHanoi(lat, lng) ? [lat, lng] : null; };

// ---------- Dia diem khac ----------
const COMMON = new Set('hanoi international school hospital clinic dental medical center centre restaurant coffee cafe hotel shop store market mart supermarket shopping bar spa hair salon nail laundry vietnam viet nam japan japanese korean english language quoc benh vien phong kham truong hoc nha hang trung tam quan tiem khach sieu tieng nhat thi class house street the and'.split(' '));
const nameKey = (s) => { const k = normTitle(s), short = k.replace(/hanoi|ハノイ/g, ''); return [...short].length >= 4 ? short : k; };
const words = (s) => new Set(latinName(s, 'en').toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !COMMON.has(w)));
const host = (s) => (/^https?:\/\/(?:www\.)?([^/:?#]+)/i.exec(String(s || '').trim())?.[1] || '').toLowerCase();
const phone = (s) => { const n = String(s || '').replace(/\D/g, ''); return n.length >= 7 ? n.slice(-7) : ''; };
const sameHost = (a, b) => !!a && !!b && !/facebook|instagram|google/.test(a) && (a === b || a.endsWith('.' + b) || b.endsWith('.' + a));
/** Cung mot noi ghi 2 lan: cung loai va cung so may (trong 300 m), hoac cach nhau duoi 30 m VA trung ten rieng / trang web.
 *  Chi dua vao toa do la khong du: hai nha hang khac nhau trong cung mot trung tam thuong mai co toa do trung nhau. */
export function samePlace(a, b) {
  const p = pos(a), q = pos(b), sameName = nameKey(a.name) === nameKey(b.name);
  if (!p || !q) return sameName;
  const km = haversine(...p, ...q);
  if (sameName) return km <= 0.3;
  if (Number(a.type) !== Number(b.type)) return false;
  if (phone(a.tel) && phone(a.tel) === phone(b.tel)) return km <= 0.3;
  if (km > 0.03) return false;
  const w = words(b.name);
  return sameHost(host(a.website), host(b.website)) || [...words(a.name)].some((x) => w.has(x));
}
// Hai ban ghi trung nhau: giu ban co ten dung ngon ngu cua trang, roi toi ban co anh.
const quality = (x, lang) => (lang === 'ja' ? /[぀-ヿ一-鿿]/.test(x.name) : lang === 'en' ? !/[À-ɏḀ-ỿ]/.test(x.name) : /[À-ɏḀ-ỿ]/.test(x.name)) * 2
  + (x.photoList || []).some((u) => typeof u === 'string' && u.trim()) * 1;

/** Danh sach "People also look for": bo chinh no va ban ghi trung (cung ten chuan hoa, hoac cung mot noi), gan nhat truoc, toi da max.
 *  Ban ghi thieu toa do xep cuoi, giu thu tu API. */
export function relatedPlaces(d, list, lang, max = 8) {
  const me = pos(d), out = [];
  const rows = (list || []).filter((x) => x?.id && String(x.name || '').trim() && x.id !== d.id)
    .map((x, i) => { const p = pos(x); return { x, i, km: me && p ? haversine(...me, ...p) : Infinity }; })
    .sort((a, b) => (a.km === b.km ? a.i - b.i : a.km - b.km));
  for (const { x } of rows) {
    if (samePlace(d, x)) continue;
    const k = out.findIndex((y) => nameKey(y.name) === nameKey(x.name) || samePlace(y, x));
    if (k < 0) out.push(x); else if (quality(x, lang) > quality(out[k], lang)) out[k] = x;
  }
  return out.slice(0, max);
}

// ---------- Toa nha co can trong gan dia diem ----------
/** items: chi muc can. href(u) -> duong dan trang toa ('' = bo qua). -> [{ pid, project, km, n, min, max, photo, beds, dslug, dname, href }] gan nhat truoc.
 *  beds: so phong ngu cua can co anh do (alt).
 *  Khoang cach = duong chim bay toi can gan nhat cua toa (khu lon nhu Ciputra trai rong hon 1 km). */
export function buildingsNear(items, lat, lng, href, { km = 1.5, max = 6 } = {}) {
  if (!inHanoi(lat, lng)) return [];
  return groupByBuilding(items || []).map((g) => {
    const at = g.units.filter((u) => u.lat && u.lng).map((u) => haversine(lat, lng, u.lat, u.lng));
    return { pid: g.pid, project: g.project, km: at.length ? Math.min(...at) : Infinity, n: g.units.length, min: g.min, max: g.max, photo: g.photoSmall || g.photo, unit: g.units[0] };
  }).filter((b) => b.pid && b.project && b.km <= km).sort((a, b) => a.km - b.km || b.n - a.n)
    .map(({ unit, ...b }) => ({ ...b, beds: unit.beds, dslug: unit.dslug, dname: unit.dname, href: href(unit) })).filter((b) => b.href).slice(0, max);
}
