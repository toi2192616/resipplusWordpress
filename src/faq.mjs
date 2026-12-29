// FAQ tu sinh (12/12/2026) cho trang toa nha va trang quan, tu du lieu SAN CO cua chinh toa / quan do:
//  - toa nha: khoang gia + so can dang cho thue (chi muc can), dien tich + so phong ngu, dich vu da gom trong gia (Admin
//    serviceIncludedList), sieu thi / co so y te gan nhat (muc "Quanh toa nha", khoang cach chim bay);
//  - quan: gia thap nhat - cao nhat, so toa, so can, loai can (chi muc can).
// Quy tac: moi cau tra loi phai co so / ten cua chinh toa do; THIEU du lieu thi BO CAU, khong viet cau chung chung.
// Admin co questionList -> cau Admin dat truoc, cau tu sinh chi bo sung chu de Admin chua hoi (mergeFaq).
// Mau 16 toa (12/12): 0/16 co questionList Admin -> hau het toa dung cau tu sinh. Cau "truong Nhat gan nhat" da bo theo yeu cau:
// API khong co loai "truong Nhat" (loai 5 = truong hoc chung, 0/16 toa co truong Nhat).
// Ham THUAN (khong goi API): nhan du lieu, tra [{ q, a (HTML), topic }] -> test duoc (test/faq.test.mjs). JA viet です・ます.
import { esc, usd, rangeArea, roomsUnknown } from './util.mjs';
import { tFor } from './i18n.mjs';
import { num } from './page-parts.mjs';
import { PLACE_TYPES, nearestShop, nearestCare } from './place-types.mjs';
import { serviceItems, svcFlag } from './detail-parts.mjs';
import { vndText } from './fx.mjs';

const L = { vi: 0, en: 1, ja: 2 };
const monthOf = (now, lang) => {
  const m = now.getMonth() + 1, y = now.getFullYear();
  return tFor(lang)(`Tháng ${m}/${y}`, `As of ${String(m).padStart(2, '0')}/${y}`, `${y}年${m}月現在`);
};
const P = (text) => `<p>${esc(text)}</p>`;
const item = (topic, q, text) => ({ topic, q, a: P(text), text });
const priceOf = (u) => Number(u.price) || 0;
const topOf = (u) => Math.max(Number(u.priceTo) || 0, priceOf(u));

/** Khoang gia "$1,900" / "$1,900 – $4,180" theo ngon ngu (JA dung 〜). */
function priceRange(lo, hi, lang) {
  if (!lo) return '';
  if (!hi || hi <= lo) return usd(lo);
  return lang === 'ja' ? `${usd(lo)}〜${usd(hi)}` : tFor(lang)(`từ ${usd(lo)} đến ${usd(hi)}`, `from ${usd(lo)} to ${usd(hi)}`, '');
}

/** Dem can theo so phong ngu (0 = studio, giong nhom can tren trang); can chua ro so phong thi khong ke. */
function bedMix(units) {
  const m = new Map();
  for (const u of units) {
    if (roomsUnknown(u)) continue;
    const b = Math.max(0, Number(u.beds) || 0);
    const e = m.get(b) || { beds: b, n: 0, min: 0 };
    e.n++;
    const p = priceOf(u);
    if (p && (!e.min || p < e.min)) e.min = p;
    m.set(b, e);
  }
  return [...m.values()].sort((a, b) => a.beds - b.beds);
}
const bedName = (b, lang) => (b ? tFor(lang)(`${b} phòng ngủ`, `${b} bedroom${b > 1 ? 's' : ''}`, `${b}ベッドルーム`) : tFor(lang)('Studio', 'Studio', 'スタジオ'));
const homes = (n, lang) => tFor(lang)(`${num(n, lang)} căn`, `${num(n, lang)} home${n === 1 ? '' : 's'}`, `${num(n, lang)}室`);

/** Mao tu truoc "N-minute walk": so doc bat dau bang nguyen am (8, 11, 18, 80-89) -> "an". */
const article = (n) => (/^(?:8\d*|11|18)$/.test(String(n)) ? 'an' : 'a');

/** Khoang cach chim bay: "khoảng 350 m" / "about 1.2 km" / "約350m" + phut di bo (80 m/phut, chim bay x 1.25 - giong walkText). */
function distance(km, lang) {
  const t = tFor(lang);
  const m = Math.round(km * 1000 / 10) * 10;
  const d = m < 1000 ? `${num(Math.max(m, 10), lang)} m` : `${(Math.round(km * 10) / 10).toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-US')} km`;
  const walk = Math.max(1, Math.round((km * 1250) / 80));
  const w = walk <= 25;
  return {
    d: lang === 'ja' ? `約${d.replace(' ', '')}` : t(`khoảng ${d}`, `about ${d}`, ''),
    note: lang === 'ja' ? (w ? `（直線距離、徒歩約${walk}分）` : '（直線距離）') : t(w ? ` (đường chim bay, khoảng ${walk} phút đi bộ)` : ' (đường chim bay)', w ? ` (straight-line distance, about ${article(walk)} ${walk}-minute walk)` : ' (straight-line distance)', ''),
  };
}

// Viec 58 (27/12/2026): ten dich vu + gia tri trong cau tra loi, chi MOT cap ngoac. Bang dich vu tren trang (servicesHtml) khong doi.
//  - gia tri co ngoac ben trong ("Japanese TV (76 channels)", ban Nhat co khi thieu dau dong) -> noi bang dau phay;
//  - ten da ket thuc bang ngoac ("Management Service (by Property Plus)") -> gop gia tri vao cap ngoac do;
//  - gia tri chi la so, khong don vi ("Mineral Water Bottle": 2) -> chi ghi ten.
const BARE_NUMBER = /^[\d\s.,~-]+$/;
function serviceText({ name, value }, lang) {
  const sep = lang === 'ja' ? '、' : ', ', wrap = (head, s) => (lang === 'ja' ? `${head}（${s}）` : `${head} (${s})`);
  if (!value || svcFlag(value) || BARE_NUMBER.test(value.normalize('NFKC').replace(/[–〜]/g, '~'))) return name;
  const flat = value.split(/[()（）]/).map((x) => x.replace(/^[\s,、]+|[\s,、]+$/g, '')).filter(Boolean).join(sep);
  if (!flat) return name;
  const m = /^(.*\S)\s*[(（]([^()（）]+)[)）]?$/.exec(name);
  if (!m) return wrap(name, flat);
  const tail = lang === 'en' ? flat.replace(/^speaks?\s+/i, '').replace(/\s*&\s*/g, ' and ') : flat; // "by Property Plus, English and Japanese"
  return wrap(m[1], [m[2].trim(), tail].join(sep));
}

/** Cau hoi tu sinh cho 1 toa. data: { name, units[{price,priceTo,area,beds}], included[], near[] (models.nearby), rest: toa doi chung (nearestShop) }. */
export function buildingFaq(lang, { name, units = [], included = [], near = [], rest = false }, { now = new Date() } = {}) {
  const t = tFor(lang);
  const out = [];
  if (!name) return out;
  const when = monthOf(now, lang);

  // 1) Gia + so can (chi khi co it nhat 1 can co gia)
  const priced = units.filter(priceOf);
  if (priced.length) {
    const lo = Math.min(...priced.map(priceOf)), hi = Math.max(...priced.map(topOf));
    const n = units.length, r = priceRange(lo, hi, lang);
    const same = n > 1 && hi <= lo;
    const v = vndText(lo, hi, lang), vp = v ? (lang === 'ja' ? `（${v}）` : ` (${v})`) : ''; // quy doi tham khao (src/fx.mjs)
    out.push(item('price', t(`Giá thuê căn hộ tại ${name} là bao nhiêu?`, `How much is the rent at ${name}?`, `${name}の賃料はいくらですか？`), t(
      `${when}, ${name} đang có ${homes(n, lang)} cho thuê, ${same ? `cùng mức giá ${r}` : `giá ${r}`}/tháng${vp}.`,
      `${when}, ${name} has ${homes(n, lang)} for rent, ${same ? `all at ${r}` : r.startsWith('from') ? r : `at ${r}`} a month${vp}.`,
      `${when}、${name}では${homes(n, lang)}を募集しており、賃料は${same ? 'いずれも' : ''}月額${r}${vp}です。`)));
  }

  // 2) Dien tich + so phong ngu: chi cac can ro so phong, de khoang dien tich khop voi cac loai ke ngay sau do
  const known = units.filter((u) => !roomsUnknown(u));
  if (known.length) {
    const areas = known.map((u) => rangeArea(u.area)).filter((a) => a > 0);
    const aLo = areas.length ? Math.min(...areas) : 0, aHi = areas.length ? Math.max(...areas) : 0;
    const area = !aLo ? '' : aHi > aLo ? (lang === 'ja' ? `${aLo}〜${aHi}m²` : t(`từ ${aLo} đến ${aHi} m²`, `${aLo} to ${aHi} m²`, '')) : (lang === 'ja' ? `${aLo}m²` : `${aLo} m²`);
    const mix = bedMix(units);
    const mixT = lang === 'ja'
      ? mix.map((e) => `${bedName(e.beds, lang)}が${num(e.n, lang)}室`).join('、')
      : mix.map((e) => `${bedName(e.beds, lang)} (${homes(e.n, lang)})`).join(', ');
    const one = units.length === 1;
    out.push(item('size', t(`Căn hộ tại ${name} rộng bao nhiêu, có mấy phòng ngủ?`, `How big are the homes at ${name}, and how many bedrooms do they have?`, `${name}のお部屋の広さと間取りを教えてください。`), lang === 'ja'
      ? `募集中のお部屋は${area ? `${area}で、` : ''}${mixT}です。`
      : one
        ? t(`Căn đang cho thuê ${area ? `rộng ${area}, ` : ''}${bedName(mix[0].beds, lang).toLowerCase()}.`, `The home for rent now is ${area ? `${area}, ` : ''}${bedName(mix[0].beds, lang).toLowerCase()}.`, '')
        : t(`Các căn đang cho thuê ${area ? `rộng ${area}, ` : ''}gồm: ${mixT}.`, `Homes for rent now ${area ? `are ${area}: ` : 'are '}${mixT}.`, '')));
  }

  // 3) Dich vu da gom trong gia (ten da dich; ten chua dich bi bo nhu muc Dich vu)
  const inc = serviceItems(lang, included).filter((s) => s.name);
  if (inc.length) {
    const MAX = 10;
    const parts = inc.slice(0, MAX).map((s) => serviceText(s, lang));
    const more = inc.length - parts.length;
    const list = lang === 'ja' ? parts.join('、') + (more > 0 ? `ほか${more}項目` : '') : parts.join(', ') + (more > 0 ? t(` và ${more} dịch vụ khác`, ` and ${more} more`, '') : '');
    out.push(item('services', t(`Giá thuê tại ${name} đã gồm những dịch vụ nào?`, `What does the rent at ${name} include?`, `${name}の賃料には何が含まれていますか？`),
      t(`Đã gồm trong giá thuê: ${list}.`, `Included in the rent: ${list}.`, `賃料には、${list}が含まれております。`)));
  }

  // 4) Sieu thi + co so y te gan nhat: cung quy tac voi ba dong noi bat cua khoi "Quanh toa nha" (src/place-types.mjs, viec 57)
  const around = near.filter((x) => x.name && x.km > 0), shop = nearestShop(around, rest), med = nearestCare(around);
  if (shop || med) {
    const label = (x) => PLACE_TYPES[x.type][L[lang]];
    const what = [shop, med].filter(Boolean).map((x) => (lang === 'en' ? label(x).toLowerCase() : label(x)));
    const say = (x) => {
      const { d, note } = distance(x.place.km, lang), who = x.place.name;
      return t(`${label(x)} gần nhất là ${who}, cách ${d}${note}.`, `The nearest ${label(x).toLowerCase()} is ${who}, ${d} away${note}.`, `最寄りの${label(x)}は「${who}」で、${d}${note}です。`);
    };
    out.push(item('near', t(`Từ ${name} đến ${what.join(' và ').toLowerCase()} gần nhất bao xa?`, `How far is ${name} from the nearest ${what.join(' and ')}?`, `${name}から最寄りの${what.join('・')}までは、どのくらいの距離ですか？`),
      [shop, med].filter(Boolean).map(say).join(' ')));
  }
  return out;
}

/** Cau hoi tu sinh cho trang quan. data: { area (ten quan), units[{pid,price,priceTo,beds}] }. */
export function districtFaq(lang, { area, units = [] }, { now = new Date() } = {}) {
  const t = tFor(lang);
  const out = [];
  if (!area || !units.length) return out;
  const when = monthOf(now, lang);
  const a = lang === 'vi' ? area.replace(/^(Quận|Huyện|Thị xã)\b/, (m) => m.toLowerCase()) : area; // "ở quận Tây Hồ"
  const n = units.length, bld = new Set(units.map((u) => u.pid)).size;
  const priced = units.filter(priceOf);
  if (priced.length) {
    const lo = Math.min(...priced.map(priceOf)), hi = Math.max(...priced.map(topOf)), r = priceRange(lo, hi, lang);
    const v = vndText(lo, hi, lang), vc = v ? (lang === 'ja' ? `（${v}）` : `, ${v}`) : '';
    out.push(item('price', t(`Giá thuê căn hộ ở ${a} khoảng bao nhiêu?`, `How much does it cost to rent an apartment in ${a}?`, `${a}の賃料相場はいくらですか？`), t(
      `${when}, giá thuê căn hộ ở ${a} trên Property Plus ${r.startsWith('từ') ? r : `là ${r}`}/tháng${vc} (${homes(n, lang)} đang cho thuê).`,
      `${when}, rents in ${a} on Property Plus run ${r.startsWith('from') ? r : `at ${r}`} a month${vc} (${homes(n, lang)} for rent).`,
      `${when}、プロパティプラスで募集中の${a}の物件は${homes(n, lang)}で、賃料は月額${r}${vc}です。`)));
  }
  out.push(item('count', t(`Ở ${a} đang có bao nhiêu căn hộ cho thuê?`, `How many apartments are for rent in ${a}?`, `${a}では何室が募集中ですか？`), t(
    `Property Plus đang có ${homes(n, lang)} cho thuê trong ${num(bld, lang)} tòa nhà ở ${a} (${when.toLowerCase()}).`,
    `Property Plus has ${homes(n, lang)} for rent in ${num(bld, lang)} building${bld === 1 ? '' : 's'} in ${a} (${when.replace('As of', 'as of')}).`,
    `${when}、${a}では${num(bld, lang)}棟の建物で、合計${homes(n, lang)}を募集しております。`)));
  const mix = bedMix(units);
  if (mix.length) {
    const from = (e) => (e.min ? (lang === 'ja' ? `（月額${usd(e.min)}〜）` : t(`, từ ${usd(e.min)}/tháng`, ` from ${usd(e.min)} a month`, '')) : '');
    const list = lang === 'ja'
      ? mix.map((e) => `${bedName(e.beds, lang)}${num(e.n, lang)}室${from(e)}`).join('、')
      : mix.map((e) => `${bedName(e.beds, lang)}: ${homes(e.n, lang)}${from(e)}`).join('; ');
    out.push(item('beds', t(`Ở ${a} có những loại căn hộ nào?`, `What types of apartments are available in ${a}?`, `${a}にはどのような間取りがありますか？`),
      t(`Các căn đang cho thuê ở ${a}: ${list}.`, `Homes for rent in ${a}: ${list}.`, `${a}で募集中のお部屋は、${list}です。`)));
  }
  return out;
}

// Chu de cua cau hoi Admin (1 cau -> 1 chu de, xet theo thu tu: "giá đã gồm dịch vụ gì" la dich vu, khong phai gia).
const TOPICS = [
  ['services', /dịch vụ|bao gồm|đã gồm|tiện ích|include|service|amenit|含ま|サービス|設備/i],
  ['near', /siêu thị|bệnh viện|phòng khám|gần nhất|xung quanh|supermarket|hospital|clinic|nearby|nearest|around|スーパー|病院|クリニック|医療|周辺|最寄/i],
  ['size', /diện tích|phòng ngủ|rộng bao|\bm2\b|m²|size|how big|bedroom|area of|広さ|間取り|面積|ベッドルーム/i],
  ['price', /giá|bao nhiêu tiền|price|rent|cost|how much|賃料|家賃|価格|料金|いくら/i],
];
export const topicOf = (q) => (TOPICS.find(([, re]) => re.test(String(q || ''))) || [''])[0];

/** Cau Admin dat truoc; cau tu sinh chi them chu de Admin chua hoi. */
export function mergeFaq(admin = [], auto = []) {
  const asked = new Set(admin.map((x) => topicOf(x.q)).filter(Boolean));
  return [...admin, ...auto.filter((x) => !asked.has(x.topic))];
}
