// Mo ta anh (alt) theo ngon ngu trang - viec 47, 25/12/2026. Truoc do anh the can, dong can, bai blog de alt trong; khung anh trang toa va trang can
// dung chung alt tieng Anh cua Admin cho ca ba ban. Admin chi co alt tieng Anh: ban EN dung nguyen, ban VI / JA (va anh EN chua co alt) ghep o day.
// Chi dung ten toa, quan, so phong ngu, loai anh: KHONG ghi so phong, ma can, ten thap, ten chu nha.
import { latinName } from './seo-auto.mjs';
import { isStudio } from './util.mjs';

const tidy = (s, lang) => latinName(String(s ?? '').replace(/\s+/g, ' '), lang);
const at = (lang, d) => (d ? (lang === 'ja' ? `（${d}）` : `, ${d}`) : '');
const nth = (lang, n) => (n > 1 ? { vi: `, ảnh ${n}`, en: `, photo ${n}`, ja: ` 写真${n}` }[lang] : '');
const fileOf = (p) => String(p?.name || p?.url || p || '').split(/[\\/]/).pop();

/** Anh can ho. beds 0 = Studio, tru khi area cho biet can chua ro so phong (isStudio): luc do khong ghi loai can. room: [vi, ja] cua ROOMS khi biet anh chup phong nao.
 *  spec { m2, floor }: dien tich (da viet theo ngon ngu) va tang, cho danh sach can cung mot toa - de moi dong mot cau rieng (viec 69). */
export function unitAlt(lang, { beds, area, project, district }, room = null, { m2 = '', floor = '' } = {}) {
  const name = tidy(project, lang), tail = at(lang, tidy(district, lang)), studio = isStudio({ beds, area });
  if (m2 || floor) {
    const size = m2 ? `${m2} m²` : '';
    if (lang === 'ja') return `${name} ${[floor && `${floor}階`, size].filter(Boolean).join('、')}の${beds ? `${beds}ベッドルームの` : studio ? 'スタジオの' : ''}お部屋${tail}`;
    if (lang === 'en') return `${[beds ? `${beds}-bedroom apartment` : studio ? 'Studio apartment' : 'Apartment', size, floor && `floor ${floor}`].filter(Boolean).join(', ')}, at ${name}${tail}`;
    return `${[`Căn hộ${beds ? ` ${beds} phòng ngủ` : studio ? ' studio' : ''}`, size, floor && `tầng ${floor}`].filter(Boolean).join(', ')}, tại ${name}${tail}`;
  }
  if (lang === 'ja') return `${name}${beds ? ` ${beds}ベッドルーム` : studio ? ' スタジオ' : ''}のお部屋${room ? 'の' + room[1] : ''}${tail}`;
  if (lang === 'en') return `${beds ? `${beds}-bedroom apartment` : studio ? 'Studio apartment' : 'Apartment'} at ${name}${tail}`;
  return `${room ? room[0] + ' căn' : 'Căn'} hộ ${beds ? `${beds} phòng ngủ ` : studio ? 'studio ' : ''}tại ${name}${tail}`;
}
// Anh can dat ten theo mau "01-hibiki-apartment-580bf5-living-room-id7362.webp" (khoang 1/4 so can). Ten tep kieu cu khong theo mau ("... 2 bedroom - 02")
// noi ve can, khong noi ve tam anh -> khong doc. "entrance-lobby" luc la sanh toa, luc la loi vao can -> khong doan.
const ROOMS = {
  'living-room': ['Phòng khách', 'リビング'], 'living-room-kitchen': ['Phòng khách và bếp', 'リビング・キッチン'], 'dining-area': ['Khu bàn ăn', 'ダイニング'],
  kitchen: ['Bếp', 'キッチン'], bedroom: ['Phòng ngủ', '寝室'], bathroom: ['Phòng tắm', 'バスルーム'], 'balcony-view': ['Ban công và khung cảnh', 'バルコニー・眺望'],
  'work-corner': ['Góc làm việc', 'ワークスペース'], 'laundry-area': ['Khu giặt', '洗濯スペース'],
};

// Loai anh toa nha doc tu ten tep ("...-lobby-entrance-03.webp", "Pool RSH (1).webp"): [mau, vi, en, ja, ghi quan]. Bang lap tu 972 anh cua 180 toa.
// "lobby-entrance", "corridor-lift" gom ca hai thu trong mot loai nen ghi du ca hai. "...-project-NN" va ten la: khong biet la gi -> khong doan.
const POOL = ['Bể bơi', 'Swimming pool at', 'のプール'], GYM = ['Phòng gym', 'Gym at', 'のジム'], SAUNA = ['Phòng xông hơi', 'Sauna at', 'のサウナ'], PLAY = ['Khu vui chơi trẻ em', 'Play area at', 'のキッズスペース'];
const FACILITIES = [/\b(facilities|tien ich)\b/, 'Tiện ích', 'Facilities at', 'の共用施設'];
const FILE_KINDS = [
  [/\bbuilding exterior\b/, 'Mặt ngoài', 'Exterior of', 'の外観', true],
  [/\blobby entrance\b/, 'Sảnh và lối vào', 'Lobby and entrance at', 'のロビー・エントランス'],
  [/\bcorridor lift\b/, 'Hành lang và thang máy', 'Corridor and lift at', 'の廊下・エレベーター'],
  [/\bview surroundings\b/, 'Khung cảnh quanh', 'Surroundings of', '周辺の景色', true],
  [/\bfloor plan\b/, 'Sơ đồ mặt bằng', 'Floor plan of', 'の平面図'],
  [/\bapartment interior\b/, 'Bên trong căn hộ tại', 'Apartment interior at', 'の室内'],
  [/\bpool\b/, ...POOL], [/\bgym\b/, ...GYM], [/\bsauna\b/, ...SAUNA],
  [/\blobb?y\d*\b/, 'Sảnh', 'Lobby at', 'のロビー'],
  FACILITIES,
];
// Tep "facilities" khong noi la tien ich nao, nhung cau tieng Anh cua Admin thi noi ("Park Hill gym with a treadmill") -> doc phan dau cau, truoc
// "with / at / beside..." (phan sau la do vat, canh nen). Dau cau nhac hai loai tro len -> giu "Tien ich".
const HEAD_END = /,|\s(?:with|at|beside|between|under|along|behind|near|overlooking|facing|viewed|seen|from)\s/i;
const HEAD_KINDS = [[/\bpools?\b/i, ...POOL], [/\b(gym|fitness|treadmills?|exercise (room|area|machines?))\b/i, ...GYM], [/\bsauna\b/i, ...SAUNA], [/\bplay(ground|room| area)\b/i, ...PLAY]];

function kindOf(p) {
  const words = tidy(fileOf(p), 'en').toLowerCase().replace(/[^a-z0-9]+/g, ' ');
  const k = FILE_KINDS.find(([re]) => re.test(words));
  if (k !== FACILITIES || !p?.alt) return k;
  const head = String(p.alt).split(HEAD_END)[0], hits = HEAD_KINDS.filter(([re]) => re.test(head));
  return hits.length === 1 ? hits[0] : k;
}
function buildingAlt(lang, { name, district }, kind) {
  const n = tidy(name, lang), where = at(lang, tidy(district, lang));
  if (!kind) return (lang === 'vi' ? 'Tòa nhà ' : '') + n + where;
  const [, vi, en, ja, far] = kind;
  return (lang === 'ja' ? n + ja : `${lang === 'vi' ? vi : en} ${n}`) + (far ? where : '');
}

/** Ca khung anh. make(p) -> [cau, da biet loai anh]. So thu tu = vi tri trong khung; ghi khi cau da dung o tam truoc, hoac anh khong ro loai (tru tam dau).
 *  texts: chu bot viet san cho tung anh (photo-text.mjs, viec 48), co thi dung, khong thi ghep. */
function alts(lang, list, make, texts) {
  const seen = new Set();
  return (list || []).map((p, i) => {
    const own = lang === 'en' ? tidy(p?.alt, lang) : texts?.[i]?.[0];
    if (own) return own;
    const [text, known] = make(p), again = !known || seen.has(text);
    seen.add(text);
    return text + nth(lang, again ? i + 1 : 0);
  });
}
/** Khung anh trang toa. b: { name, district }. */
export const buildingAlts = (lang, b, list, texts) => alts(lang, list, (p) => { const k = kindOf(p); return [buildingAlt(lang, b, k), !!k]; }, texts);
/** Khung anh trang toa chua co anh rieng (viec 71): moi can mot anh -> noi ve can do (loai phong, dien tich, tang), khong goi la anh toa nha. sizeOf(u): dien tich da viet theo ngon ngu. */
export const unitPhotoAlts = (lang, units, sizeOf) => alts(lang, units, (u) => [unitAlt(lang, u, null, { m2: sizeOf(u), floor: u.floor }), true]);
/** Khung anh trang can. u: { beds, area, project, district }. */
export const unitAlts = (lang, u, list, texts) => alts(lang, list, (p) => {
  const k = /-[0-9a-f]{6}-([a-z-]+)-id\d/i.exec(fileOf(p))?.[1].toLowerCase() || '';
  if (k.startsWith('building-')) return [buildingAlt(lang, { name: u.project, district: u.district }, kindOf(p)), true]; // mat ngoai, tien ich cua toa
  return [unitAlt(lang, u, ROOMS[k]), lang !== 'en' && !!ROOMS[k]];
}, texts);
