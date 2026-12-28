// Bang khoang cach toi 5 diem khach nuoc ngoai hay hoi, cuoi phan "Quanh toa nha" cua trang toa (viec 70B / 76, Loi duyet 28/12/2026, cau 78).
// Tinh tu toa do toa, khong goi API, khong tai them tep. Toa do va cach tinh giong het cong cu viet bai toa nha (cong-cu-seo-resi/solieu.py,
// content-resi/cong-cu/dung-nguon-toa.py) de so trong bang khop so trong bai: doi mot ben thi phai doi ca ben kia.
// Khong hien: 9 toa doi chung (toi het 20/01/2027), toa thieu toa do, toa ngoai Ha Noi (provinceId khac 1), toa cach ho Hoan Kiem qua MAX_KM (toa do nhap sai).
import { esc, fmtDist } from './util.mjs';
import { tFor } from './i18n.mjs';
import { isResting } from './resting.mjs';

const PLACES = [
  { lat: 21.0287, lng: 105.8523, name: ['Hồ Hoàn Kiếm', 'Hoan Kiem Lake', 'ホアンキエム湖'] },
  { lat: 21.0347655, lng: 105.7686238, name: ['Trường Nhật Bản Hà Nội', 'The Japanese School of Hanoi', 'ハノイ日本人学校'] },
  { lat: 21.032949, lng: 105.815079, name: ['Đại sứ quán Nhật Bản', 'Embassy of Japan', '在ベトナム日本国大使館'] },
  { lat: 21.017324, lng: 105.784054, name: ['Keangnam (Mỹ Đình)', 'Keangnam (My Dinh)', 'Keangnam（ミーディン）'] },
  { lat: 21.218892, lng: 105.804459, name: ['Sân bay Nội Bài', 'Noi Bai Airport', 'ノイバイ国際空港'] },
];
const HANOI = 1, MAX_KM = 40, SAME_KM = 0.1; // duoi 100 m: toa chinh la diem do (toa Keangnam) -> bo dong
const LNG_KM = 111.3 * Math.cos((21.03 * Math.PI) / 180);
const flatKm = (lat, lng, p) => Math.hypot((lat - p.lat) * 110.6, (lng - p.lng) * LNG_KM);

/** -> [{ name: [vi, en, ja], km }], [] = khong hien bang. */
export function keyPlaces({ id, lat, lng, provinceId }) {
  if (!lat || !lng || (provinceId && provinceId !== HANOI) || isResting(id) || !(flatKm(lat, lng, PLACES[0]) <= MAX_KM)) return [];
  return PLACES.map((p) => ({ name: p.name, km: flatKm(lat, lng, p) })).filter((x) => x.km >= SAME_KM);
}

export function keyPlacesHtml(lang, m) {
  const list = keyPlaces(m);
  if (!list.length) return '';
  const t = tFor(lang);
  const dist = (km) => fmtDist(km < 1 ? Math.round(km * 100) / 100 : km, lang); // 996 m -> "1 km", khong phai "1000 m"
  return `<div class="far"><h3 class="dsec__h3">${t('Đường chim bay tới các điểm chính', 'Straight-line distance to key places', '主要スポットまでの直線距離')}</h3><dl class="far__l">${list.map((x) => `<div><dt>${esc(t(...x.name))}</dt><dd class="num">${dist(x.km)}</dd></div>`).join('')}</dl></div>`;
}
