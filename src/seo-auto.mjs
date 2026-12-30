// Tieu de + mo ta TU DONG cho trang du an / can ho khi Admin chua nhap (port tu theme WP Resi, inc/seo-listing-meta.php, 20/11/2026).
// Quy tac: gia tri Admin nhap (seoTitle -> metaTitle -> title bai viet) LUON thang; chi khi trong moi dung ham o day.
import { priceTop, plainText, floorNo, isStudio } from './util.mjs';
import { vndText } from './fx.mjs';
const CJK = /[぀-ヿ一-鿿]/;
const NON_ASCII = /[^\x00-\x7F]/;
const deaccent = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');

/** Quy tac ten rieng (Loi 22/12/2026): trang EN / JA viet ten tieng Viet KHONG DAU ("46 Ngõ Yết Kiêu Apt" -> "46 Ngo Yet Kieu Apt").
 *  Ten da co chu Nhat / Han thi giu nguyen; trang VI giu nguyen. Dung cho title, mo ta, H1, breadcrumb, JSON-LD cua trang toa va trang can. */
export const latinName = (s, lang) => {
  const n = String(s ?? '').trim();
  // Chi dung toi chuoi co chu Latin mang dau (À-ɏ, Ḁ-ỿ: du moi chu tieng Viet). Chuoi tron chu Nhat ("賃貸 - 7 階") khong doi;
  // chuoi tron ("Vinhomes Nguyễn Chí Thanh - 7 階") chi bo dau phan Latin - NFC ghep lai dau cua chu Nhat (が = か + ゛) sau khi tach.
  return lang !== 'vi' && /[\u00C0-\u024F\u1E00-\u1EFF]/.test(n) ? deaccent(n).normalize('NFC') : n;
};

// 13/12 (chep tu d403b86, nhanh seo/sua-4-loi-truoc-launch): tieu de Admin co phai tieu de rieng hay chi lap lai ten toa?
// So sau khi bo dau, ky tu dac biet (giu chu Nhat/Han). Chi lap ten (vd "1/19 Liễu Giai Apt") -> dung mau projectTitle nhu theme WP Resi.
// 23/12/2026: chuyen tu src/models.mjs sang day (ham thuan, co phep thu) de H1 trang toa nha dung chung.
export const normTitle = (s) => String(s || '').normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
export const ownTitle = (title, name) => { const t = String(title || '').trim(); return t && normTitle(t) !== normTitle(name) ? t : ''; };

/** H1 (va ten trong JSON-LD) cua trang can, 27/12/2026 (viec 53). Admin ghep san "Du an - Building {thap} - Floor n" / "Du an - {thap} ビル - n 階"
 *  tu ten thap tieng Viet, nen trang EN / JA thua chu: "Building Thap Novo", "Toa D2 ビル" -> "Building Novo", "D2 ビル".
 *  Ten thap chi lap lai ten du an ("D El Dorado II - Building D’. El Dorado II") -> bo han doan do. Trang VI giu nguyen.
 *  NFC: Admin gui "ビル" o dang tach dau (ヒ + U+3099), khong ghep lai thi khong khop.
 *  floor: so tang goc cua Admin; "Floor 06" trong chuoi ghep -> "Floor 6" (ca ban Viet), nhu moi cho khac in tang (floorNo);
 *  floorNo tra '' (tang "0") -> bo ca cum tang: "PentStudio Tay Ho  - 0 階 (ID: 1917)" -> "PentStudio Tay Ho (ID: 1917)". keep: xem floorNo. */
const TOWER_WORD = /^(?:thap|toa\s+nha|toa(?!\s+nha\b))\s+(?=\S)/i;
export function unitHeading(disp, building, lang, floor = '', keep = false) {
  const s = towerHeading(disp, building, lang), raw = String(floor ?? '').trim(), no = floorNo(raw, keep);
  const as = (n) => (lang === 'ja' ? ` - ${n} 階` : ` - ${lang === 'en' ? 'Floor' : 'Tầng'} ${n}`);
  if (raw === no) return s;
  const cum = as(raw), at = s.indexOf(cum);
  if (at < 0) return s;
  return (no ? s.slice(0, at) + as(no) : s.slice(0, at).trimEnd()) + s.slice(at + cum.length);
}
/** Viec 85 (30/12/2026): H1 trang can co chu "can ho ... cho thue" (truoc chi co ten toa, tang, ma). heading = cau H1 cu (unitHeading) nen ten du an, ten thap,
 *  so tang giu dung nhu cu; chu loai can lay theo title (unitKind). Tra cac doan [chu, loai] de giao dien khong cat doi cum: loai 'keep' | 'id' | ''.
 *  Ban Viet: Admin ghep "Toa " + ten thap nen co "Toa Toa B", "Toa Thap Centro" -> "toa B", "thap Centro".
 *  Cau khong co "(ID: n)" o cuoi: dung ten du an, so tang, ma cua can (fb). */
export function unitRentParts(heading, d, lang, fb = {}) {
  let head = String(heading ?? '').normalize('NFC').trim(), floor = '', tower = '';
  const idm = /\s*\(ID:\s*(\d+)\s*\)$/.exec(head);
  const cut = (re) => { const m = re.exec(head); if (m) head = head.slice(0, m.index).trim(); return m ? String(m[1] || '').trim() : ''; };
  if (idm) {
    head = head.slice(0, idm.index).trim();
    floor = cut(lang === 'ja' ? /\s+-\s+((?:(?!\s-\s).)*?)\s*階$/ : lang === 'en' ? /\s+-\s+Floor(?:\s+((?:(?!\s-\s).)*))?$/i : /\s+-\s+Tầng(?:\s+((?:(?!\s-\s).)*))?$/i);
    tower = cut(lang === 'ja' ? /\s+-\s+((?:(?!\s-\s).)*?\S\s*ビル)$/ : lang === 'en' ? /\s+-\s+Building\s+((?:(?!\s-\s).)+)$/i : /\s+-\s+(?:Tòa|Toà)\s+((?:(?!\s-\s).)+)$/i);
  } else { head = String(fb.name ?? '').trim(); floor = String(fb.floor ?? '').trim(); }
  const id = idm ? idm[1] : Number(fb.id) || '';
  if (!head) return null;
  const kind = unitKind(d, lang), bed = lang === 'en' ? kind.replace(/-Bedroom$/, '-bedroom') : lang === 'vi' ? kind.replace(/ Phòng Ngủ$/, ' phòng ngủ') : kind;
  const end = id ? [[' '], [`(ID: ${id})`, 'id']] : [];
  if (lang === 'ja') {
    return [[head], ...(tower ? [[' '], [tower, 'keep']] : []), [' '], ...(bed ? [[bed, 'keep'], [' '], ['賃貸', 'keep']] : [['賃貸アパート', 'keep']]), ...(floor ? [[' '], [`${floor}階`, 'keep']] : []), ...end];
  }
  if (lang === 'en') {
    return [...(bed ? [[bed, 'keep'], [' apartment for rent at ']] : [['Apartment for rent at ']]), [head], ...(tower ? [[', '], [`Building ${tower}`, 'keep']] : []), ...(floor ? [[', '], [`floor ${floor}`, 'keep']] : []), ...end];
  }
  const t = /^(tháp|tòa nhà|toà nhà|tòa|toà)\s+(\S.*)$/i.exec(tower), thap = t ? `${t[1].toLowerCase()} ${t[2]}` : tower && `tòa ${tower}`;
  return [['Căn hộ '], ...(bed ? [[bed, 'keep'], [' ']] : []), ['cho thuê tại '], [head], ...(thap ? [[', '], [thap, 'keep']] : []), ...(floor ? [[', '], [`tầng ${floor}`, 'keep']] : []), ...end];
}

function towerHeading(disp, building, lang) {
  if (lang === 'vi') return latinName(disp, lang);
  const s = latinName(disp, lang).normalize('NFC'), b = latinName(building, lang).normalize('NFC');
  if (!b) return s;
  const tower = b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
  const m = new RegExp(lang === 'ja' ? `^(.*\\S)\\s+-\\s+${tower}\\s*ビル(\\s+-\\s.*)$` : `^(.*\\S)\\s+-\\s+Building\\s+${tower}(\\s+-\\s.*)$`).exec(s);
  if (!m) return s;
  const [, project, rest] = m, name = b.replace(TOWER_WORD, '');
  if ([name, b].some((x) => normTitle(x) === normTitle(project))) return project + rest;
  return project + (lang === 'ja' ? ` - ${name} ビル` : ` - Building ${name}`) + rest;
}

/** Mo ta viet tay cua bai toa nha (o Description trong Admin) dung lam meta description - 24/12/2026. Ban Anh / Nhat trong Admin khong co o
 *  MetaDescription nen truoc day trang roi ve cau tu ghep. Tra '' = khong dung duoc: qua ngan, hoac chua dich (ban Nhat khong co chu hiragana;
 *  ban Anh con chu Nhat, hay phan lon tu mang dau tieng Viet - ten rieng co dau le thi van nhan, bo dau). Ban Viet khong dung o nay.
 *  Do dai do layout.mjs cat (fitDesc). */
export function ownDescription(raw, lang) {
  const s = plainText(raw);
  if (lang === 'vi' || s.length < (lang === 'ja' ? 25 : 40)) return '';
  if (lang === 'ja') { if (!/[\u3041-\u3096]/.test(s)) return ''; } else {
    const words = s.split(' '), viet = words.filter((w) => /[\u00C0-\u024F\u1E00-\u1EFF]/.test(w)).length;
    if (CJK.test(s) || (viet >= 4 && viet > words.length * 0.4)) return '';
  }
  return latinName(s, lang);
}

/** H1 trang toa nha (23/12/2026). Admin tu tao ban ghi bai toa nha thi dien san Title = ten toa nhung SAI DAU: ban Viet mat dau
 *  ("11 Ton That Thiep"), ban Anh / Nhat lai giu dau ("68 Xuân Diệu Apt") -> H1 hien dung chuoi sai do.
 *  Title chi lap lai ten toa (ownTitle) -> dung ten toa da chuan theo ngon ngu (latinName). Tieu de rieng that su -> giu nguyen. */
export function projectHeading(title, projectName, lang) {
  const name = latinName(projectName, lang);
  return ownTitle(title, name) || name;
}

export const trimValue = (v) => String(v || '').trim().replace(/[\s 　.。,，、;；:：]+$/u, '');

// 22/12/2026: API ban JA viet 2 quan nay khac danh ba dung tren trang (H1, breadcrumb, menu) -> tieu de / mo ta theo danh ba.
const JA_DISTRICT = { 'バディン区': 'バーディン区', 'タイホ区': 'タイホー区' };
export function districtLabel(row, lang) {
  const name = String(row.districtName || '').trim();
  if (lang === 'vi') return name || String(row.districtNameEn || '').trim();
  if (lang === 'ja' && CJK.test(name)) return JA_DISTRICT[name] || name;
  const en = deaccent(String(row.districtNameEn || name).trim()).replace(/\s+district$/i, '').trim();
  return en ? en + ' District' : '';
}
export function provinceLabel(row, lang) {
  const p = String(row.provinceName || '').trim();
  if (lang === 'vi') return p || 'Hà Nội';
  if (lang === 'ja') return CJK.test(p) ? p : 'ハノイ';
  return p && !NON_ASCII.test(p) ? p : 'Hanoi';
}
export function bedLabel(n, lang) {
  if (n <= 0) return lang === 'ja' ? 'スタジオ' : 'Studio';
  if (lang === 'en') return `${n}-Bedroom`;
  if (lang === 'ja') return `${n}ベッドルーム`;
  return `${n} Phòng Ngủ`;
}
/** Loai can trong tieu de, mo ta trang can; '' khi can ghi 0 phong ngu ma rong qua muc studio (viec 63) -> cau chi con "Apartment for Rent at ...". */
const unitKind = (d, lang) => { const beds = Number(d.bedRoomQty) || 0; return beds > 0 || isStudio({ beds, area: d.area }) ? bedLabel(beds, lang) : ''; };
const spaced = (...parts) => parts.filter(Boolean).join(' ');
export const money = (v, lang) => Math.round(v).toLocaleString(lang === 'vi' ? 'de-DE' : 'en-US');

/** Do rong hien thi: chu Nhat va ky tu toan khoi tinh 2, con lai tinh 1. */
const WIDE = /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6]/;
export const titleWidth = (s) => [...String(s || '')].reduce((n, ch) => n + (WIDE.test(ch) ? 2 : 1), 0);

// 22/12/2026 (mau cua Content-PP): tieu de tu sinh rong hon 60 thi bo dan phan it gia tri, dung ngay khi vua.
// Khong bao gio cat ten toa va ma ID -> ten toa qua dai thi van > 60. Tieu de <= 60 khong doi.
const TITLE_MAX = 60;
/** forms: cac kieu tieu de tu day den gon -> lay kieu dau tien <= max ky tu, roi chay lan luot steps (sua o) neu con rong hon TITLE_MAX. */
function buildTitle(forms, render, max, steps) {
  const o = { ...(forms.find((f) => [...render(f)].length <= max) || forms[forms.length - 1]) };
  for (const step of steps) {
    if (titleWidth(render(o)) <= TITLE_MAX) break;
    step(o);
  }
  return render(o);
}
export function fitSentences(sents, max, glue = ' ') {
  let out = '';
  sents.map((s) => String(s || '').trim()).filter(Boolean).forEach((s, i) => {
    const t = out ? out + glue + s : s;
    if ([...t].length <= max) out = t;
    else if (i === 0) out = [...s].slice(0, max - 1).join('').replace(/\s+\S*$/, '') + '…';
  });
  return out;
}
/** 22/12/2026: mo ta ban VI them so tien dong quy doi (src/fx.mjs) CHI KHI con cho: ban co chen (cau thu `at` doi thanh `withExtra`)
 *  phai giu du cac cau co du lieu cua ban khong chen (dia chi, dien tich, so phong). Chi cau cuoi - loi moi chung chung - duoc nhuong cho. */
function fitWithExtra(sents, at, withExtra, max) {
  const base = fitSentences(sents, max);
  if (!withExtra || !sents[at]) return base;
  const plus = fitSentences(sents.map((s, i) => (i === at ? withExtra : s)), max);
  const count = (out, list) => list.filter((s) => s && out.includes(s)).length;
  const others = sents.filter((s, i) => i !== at && i !== sents.length - 1);
  return plus.includes(withExtra) && count(plus, others) >= count(base, others) ? plus : base;
}
export function romanizeAddress(a) {
  let s = String(a || '').trim().replace(/^S[ốo]\s+/u, 'No. ');
  for (const [f, t] of [['Hà Nội', 'Hanoi'], ['Hồ Chí Minh', 'Ho Chi Minh City'], ['Ngõ ', 'Alley '], ['Ngách ', 'Lane '], ['đường ', ''], ['Đường ', '']]) s = s.split(f).join(t);
  return deaccent(s);
}
/** Dia chi dung ngon ngu: en chi nhan chu Latin khong dau, ja chu Nhat/Latin; con lai -> tieng Viet bo dau. */
export function addressFor(lang, own, other = '') {
  const ok = (s) => s && (lang === 'ja' ? (CJK.test(s) || !NON_ASCII.test(s)) : !NON_ASCII.test(s));
  if (lang === 'vi') return trimValue(own);
  if (ok(own)) return trimValue(own);
  if (ok(other)) return trimValue(other);
  return trimValue(own ? romanizeAddress(own) : '');
}

/** Chuoi loai phong cua du an -> ngon ngu trang; gap token la -> ''. CSDL ghi tieng Viet ("Studio, 1 phòng ngủ"), API ban Nhat tra san chu Nhat
 *  ("スタジオ、1ベッドルーム", 28/12/2026 viec 69: truoc day khong hieu nen mo ta ban Nhat thieu loai phong). "1LDK" tren trang Nhat giu nguyen. */
export function bedsList(raw, lang) {
  const r = trimValue(raw).normalize('NFC');
  if (!r || lang === 'vi') return r;
  const out = [];
  for (const tok of r.split(/\s*[,，、]\s*/u).filter(Boolean)) {
    let m;
    if (/^(?:studio|スタジオ)$/iu.test(tok)) out.push(lang === 'ja' ? 'スタジオ' : 'Studio');
    else if (lang === 'ja' && (m = tok.match(/^(\d+)\s*LDK$/iu))) out.push(`${Number(m[1])}LDK`);
    else if ((m = tok.match(/^(\d+)\s*(?:phòng ngủ|pn|bedrooms?|ベッドルーム|LDK)$/iu))) { const n = Number(m[1]); out.push(lang === 'ja' ? `${n}ベッドルーム` : `${n} ${n === 1 ? 'bedroom' : 'bedrooms'}`); }
    else return '';
  }
  return out.join(lang === 'ja' ? '、' : ', ');
}

/** Loai phong viet gon cho mo ta khi chuoi day du khong vua (viec 69): "Studio, 1 bedroom, 2 bedrooms, 3 bedrooms" -> "Studio, 1–3 bedrooms";
 *  so khong lien nhau: "1 and 3 bedrooms". Co chu la / "LDK" / chi mot loai phong ngu -> nhu bedsList. */
export function bedsShort(raw, lang) {
  const full = bedsList(raw, lang), nums = [];
  let studio = false;
  for (const tok of full.split(/\s*[,、]\s*/u).filter(Boolean)) {
    const m = tok.match(/^(\d+)\s*(?:phòng ngủ|bedrooms?|ベッドルーム)$/iu);
    if (m) nums.push(Number(m[1])); else if (/^(?:studio|スタジオ)$/iu.test(tok)) studio = true; else return full;
  }
  const list = [...new Set(nums)].sort((a, b) => a - b), last = list[list.length - 1];
  if (list.length < 2) return full;
  const ja = lang === 'ja', run = last - list[0] === list.length - 1;
  const n = run ? `${list[0]}${ja ? '〜' : '–'}${last}` : ja ? list.join('・') : `${list.slice(0, -1).join(', ')} ${lang === 'en' ? 'and' : 'và'} ${last}`;
  return `${studio ? (ja ? 'スタジオ、' : 'Studio, ') : ''}${n}${ja ? 'ベッドルーム' : lang === 'en' ? ' bedrooms' : ' phòng ngủ'}`;
}

/** "Số 458 Minh Khai, Hai Bà Trưng, Hà Nội" -> "458 Minh Khai"; '' khi khong co so nha hoac ten toa da chua dia chi ("11 Tôn Thất Thiệp"). */
function viStreet(address, name) {
  const s = String(address || '').split(',')[0].trim().replace(/^(số|so)\s+/iu, '').replace(/\s+/g, ' ');
  if (!s || !/\d/.test(s) || [...s].length > 30) return '';
  const n = (x) => deaccent(x).toLowerCase().replace(/[^a-z0-9]+/g, '');
  return n(name).includes(n(s)) ? '' : s;
}

/** Dia chi dung trong mo ta trang toa: ten toa da chua so nha + ten duong ("1/19 Lieu Giai Apt", "No. 1/19 Lieu Giai, Ba Dinh District, Hanoi")
 *  thi chi con quan + thanh pho, nhuong cho cho loai phong va dien tich (viec 69). So nhu viStreet, bo them chu chi ngo / pho
 *  ("20/69 Thuy Khue Apt" = "No. 20 Lane 69 Thuy Khue"). Ban Nhat dia chi viet nguoc: "ハノイ市バーディン区 1/19 Lieu Giai". */
const ROAD_WORD = /\b(?:lane|alley|street|st|road|ngo|ngach|hem|pho|duong|p)\b/g;
const bare = (s) => deaccent(s).toLowerCase().replace(ROAD_WORD, ' ').replace(/[^a-z0-9]+/g, '');
export function placeBeyondName(address, name, pd, lang) {
  const a = trimValue(address), parts = a.split(/\s*,\s*/), ja = lang === 'ja' && /^([^\x00-\x7F]+[市区県])\s+(.+)$/u.exec(a);
  const known = (street) => { // co so nha + ten duong, va ten toa da chua ca cum
    const key = bare(street.replace(/^\s*(?:số|so|no\.?)\s+/iu, ''));
    return /\d/.test(key) && /[a-z]{2}/.test(key) && bare(name).includes(key);
  };
  if (ja) return known(ja[2]) ? ja[1] : a;
  // "No. 30 Lane 184, Hoang Quoc Viet, Cau Giay District, Hanoi": so nha va ten duong nam o hai phan
  const n = [2, 1].find((k) => parts.length >= k && known(parts.slice(0, k).join(' ')));
  return n ? parts.slice(n).join(', ') || [districtLabel(pd, lang), provinceLabel(pd, lang)].filter(Boolean).join(', ') : a;
}

/** Viec 73 (28/12/2026): "so nha + ten duong" de phan biet cac toa trung ten; '' khi dia chi khong co so nha hoac ten toa da chua dia chi.
 *  address: dia chi theo ngon ngu trang (addressFor): "No. 146 Trieu Viet Vuong, Hai Ba Trung District, Hanoi" / "ハノイ市ハイバーチュン区 146 Trieu Viet Vuong". */
export function streetBeside(address, name) {
  const parts = trimValue(address).replace(/^[^\x00-\x7F]+[市区県]\s+/u, '').replace(/^\s*(?:số|so|no\.?)\s+/iu, '').split(/\s*,\s*/);
  const s = (/[a-z]{2}/.test(bare(parts[0])) ? parts[0] : parts.slice(0, 2).join(' ')).replace(/\s+/g, ' ').trim(); // "30 Lane 184, Hoang Quoc Viet, ..."
  const key = bare(s);
  if (!/\d/.test(key) || !/[a-z]{2}/.test(key) || [...s].length > 40 || bare(name).includes(key)) return '';
  return s.replace(/(?<=\s)\p{Ll}[\p{L}\p{M}]*/gu, (w) => (bare(w) ? w[0].toUpperCase() + w.slice(1) : w)); // Admin: "20 Phạm huy Thông"
}

/** Do rong (px) cua chu Latin khong dau o tieu de Google tren may tinh (Arial 20px); ky tu la tinh nhu chu so. */
const ARIAL = [[/[ijl']/, 4.4], [/[ tfI.,:/|]/, 5.6], [/[r()-]/, 6.7], [/[ckszvxyJ]/, 10], [/[FTZ]/, 12.2], [/[ABEKPSVXY&]/, 13.3], [/[CDHNRUw]/, 14.4], [/[GOQ]/, 15.6], [/[mM]/, 16.7], [/W/, 18.9]];
export const titlePx = (s) => [...String(s || '')].reduce((n, c) => n + (ARIAL.find(([re]) => re.test(c))?.[1] ?? 11.1), 0);

/** street: chi truyen khi toa trung ten voi toa khac (viec 73). Tieu de ban Viet san co so nha va duong nen khong doi. */
export function projectTitle(pd, lang, street = '') {
  // 15/12/2026 (= theme WP 0d31e0a): en/ja bo dau tieng Viet trong ten ("1/19 Liễu Giai Apt"); ten da co "Apartment(s)"/"Apt" -> khong ghep them "Apartments".
  const name = latinName(pd.projectName, lang);
  if (!name) return '';
  const dist = districtLabel(pd, lang), prov = provinceLabel(pd, lang);
  if (street && lang === 'ja') return `${name}（${street}）賃貸アパート - ${[prov, dist].filter(Boolean).join(' ')}`;
  if (street && lang === 'en') { // rong hon 600px thi bo dan: chu "District", ten thanh pho, ten quan
    const short = dist.replace(/ District$/, ''), at = (...loc) => `${name}, ${street} for Rent${loc.some(Boolean) ? ` - ${loc.filter(Boolean).join(', ')}` : ''}`;
    const list = [at(dist, prov), at(short, prov), at(short), at()];
    return list.find((x) => titlePx(x) <= 600) || list[3];
  }
  // locs: dia diem tu day den gon, moi kieu la mang cac phan; lead(o): phan dau, luon co ten toa.
  let lead, locs, glue = ', ', steps;
  if (lang === 'en') {
    const apt = /\b(apartments?|apts?\.?)$/i.test(name);
    lead = (o) => (apt || o.short ? `${name} for Rent` : `${name} Apartments for Rent`);
    locs = [[dist, prov], [dist]];
    steps = [(o) => { o.short = true; }, (o) => { o.loc = o.loc.map((x) => x.replace(/ District$/, '')); }];
  } else if (lang === 'ja') {
    lead = (o) => `${name} ${o.short ? '賃貸' : '賃貸アパート'}`;
    locs = [[prov, dist], [prov]]; glue = ' ';
    steps = [(o) => { if (dist && o.loc.includes(dist)) o.loc = [dist]; }, (o) => { o.short = true; }];
  } else {
    // 16/12/2026: Search Console 90 ngay - nguoi tim go "cho thue can ho / chung cu {ten}" va dia chi ("chung cu mipec long bien",
    // "11 ton that thiep") -> "Cho Thue Can Ho Chung Cu|Dich Vu {ten} - {so nha duong}, {quan}" (projectResiType 2 = chung cu, 1 = can ho dich vu;
    // cung kieu tieu de Admin da dat cho 9 toa 15/12). Cu: "Can Ho Cho Thue Tai {ten} - Quan X, Ha Noi".
    const t = Number(pd.projectResiType);
    const kind = /^(chung cư|căn hộ|cc\b)/iu.test(name) ? '' : t === 2 ? 'Chung Cư ' : t === 1 ? 'Dịch Vụ ' : '';
    // 25/12/2026 (viec 45): rong hon 60 thi chung cu giu "Chung Cư", bo "Căn Hộ" (Search Console 01/10 - 25/12: cau tim co "chung cư" 4.268 luot hien,
    // chi co "căn hộ" 3.213). Loai khac van bo chu chi loai, giu "Căn Hộ".
    const brief = t === 2 && kind ? kind : 'Căn Hộ ';
    lead = (o) => `${o.short ? 'Thuê' : 'Cho Thuê'} ${o.noKind ? brief : `Căn Hộ ${kind}`}${name}`;
    const d = dist.replace(/^(quận|huyện|thị xã)\s+/iu, '');
    const street = viStreet(pd.address, name);
    locs = [street && d ? [street, d] : [], [street], [d, prov], [d]];
    // Buoc cuoi: co so nha + pho -> bo ten quan; khong co -> giu quan, bo tinh.
    steps = [(o) => { o.noKind = true; }, (o) => { o.short = true; }, (o) => { o.loc = o.loc.slice(0, 1); }];
  }
  const forms = [];
  for (const l of [...locs.map((x) => x.filter(Boolean)).filter((x) => x.length), []]) forms.push({ loc: l, brand: true }, { loc: l, brand: false });
  const render = (o) => `${lead(o)}${o.loc.length ? ` - ${o.loc.join(glue)}` : ''}${o.brand ? ' | Property Plus' : ''}`;
  return buildTitle(forms, render, 70, [(o) => { o.brand = false; }, ...steps]);
}

/** facts: { total, min, max } (tu chi muc, day du nen co khoang gia that). keep: toa doi chung (isResting) -> giu cau truoc viec 69.
 *  Cau loai phong + dien tich: lay kieu dau tien con cho - day du, viet gon (bedsShort), chi loai phong, chi dien tich (viec 69). */
export function projectDescription(pd, lang, facts = {}, address = '', keep = false) {
  const name = latinName(pd.projectName, lang);
  if (!name) return '';
  const addr = keep ? address : placeBeyondName(address, name, pd, lang);
  const beds = bedsList(pd.beedRoom, lang), short = bedsShort(pd.beedRoom, lang), areas = trimValue(pd.areas);
  const { total = 0, min = 0, max = 0 } = facts;
  const range = total > 0 && max > 0 ? (min > 0 && min < max ? [money(min, lang), money(max, lang)] : [money(max, lang)]) : null;
  const pick = (render, spec) => {
    const forms = (keep ? [[beds, areas]] : [[beds, areas], [short, areas], [short, ''], ['', areas]]).map(([b, a]) => spec(b, a));
    for (const f of forms) { const out = f && render(f); if (out && out.includes(f)) return out; }
    return render(forms[0]);
  };
  if (lang === 'en') {
    return pick((spec) => fitSentences([
      `Apartments for rent at ${name}${addr ? ', ' + addr : ''}.`,
      total > 0 ? `${total} ${total === 1 ? 'apartment' : 'apartments'} available${range ? (range.length === 2 ? `, from $${range[0]} to $${range[1]}/month` : `, $${range[0]}/month`) : ''}.` : '',
      spec,
      'Real photos, free advice and fast quotes - Property Plus.',
    ], 160), (b, a) => (b || a ? [b, a].filter(Boolean).join(', ') + '.' : ''));
  }
  if (lang === 'ja') {
    return pick((spec) => fitSentences([
      `${name}の賃貸アパート情報です。${addr ? '所在地は' + addr + 'です。' : ''}`,
      total > 0 ? `現在${total}件を掲載しております${range ? (range.length === 2 ? `（月額$${range[0]}〜$${range[1]}）` : `（月額$${range[0]}）`) : ''}。` : '',
      spec,
      '無料のご相談・お見積もりを承っております（Property Plus）。',
    ], 130, ''), (b, a) => (b || a ? [b ? '間取りは' + b : '', a ? '面積は' + a : ''].filter(Boolean).join('、') + 'です。' : ''));
  }
  const stock = (extra) => (total > 0 ? `Hiện có ${total} căn đang cho thuê${range ? (range.length === 2 ? `, giá từ $${range[0]} đến $${range[1]}/tháng` : `, giá $${range[0]}/tháng`) : ''}${extra}.` : '');
  const dong = range ? vndText(range.length === 2 ? min : max, max, 'vi') : '';
  return pick((spec) => fitWithExtra([
    `Cho thuê căn hộ tại ${name}${addr ? ', ' + addr : ''}.`,
    stock(''),
    spec,
    'Ảnh thật, tư vấn miễn phí, báo giá nhanh - Property Plus.',
  ], 1, dong ? stock(` (${dong})`) : '', 160), (b, a) => (b || a ? [b, a ? 'diện tích ' + a : ''].filter(Boolean).join(', ') + '.' : ''));
}

export function apartmentTitle(d, lang) {
  const name = latinName(d.projectName || d.buildingName, lang); // 23/12/2026: truoc day chi projectTitle bo dau
  const id = Number(d.apartmentId) || 0;
  const idtxt = id ? ` (ID ${id})` : '';
  const bed = unitKind(d, lang), price = Number(d.price) || 0, dist = districtLabel(d, lang);
  const top = priceTop(d.priceTo ?? d.offerPriceTo, price); // khoang gia (Admin "Giá USD từ – đến")
  const upto = top ? '–' + money(top, lang) : '';
  let lead, m, per = '', steps;
  if (lang === 'en') {
    lead = (o) => spaced(o.bn ? bed.replace(/-Bedroom$/, 'BR') : bed, `Apartment for Rent at ${name}`);
    m = price ? `$${money(price, lang)}${upto}` : ''; per = '/month';
    steps = [(o) => { o.bn = true; }, (o) => { o.noPer = true; }, (o) => { o.dist = o.dist.replace(/ District$/, ''); }];
  } else if (lang === 'ja') {
    lead = (o) => spaced(name, bed, o.short ? '賃貸' : '賃貸アパート');
    m = price ? `月額$${money(price, lang)}${top ? '〜$' + money(top, lang) : ''}` : '';
    steps = [(o) => { o.short = true; }, (o) => { o.dist = ''; }];
  } else {
    lead = (o) => `${o.short ? 'Thuê' : 'Cho Thuê'} Căn Hộ ${o.bn && bed ? bed.replace(/ Phòng Ngủ$/, 'PN') : spaced(bed, 'Tại')} ${name}`;
    m = price ? `$${money(price, lang)}${upto}` : ''; per = '/Tháng';
    steps = [(o) => { o.bn = true; }, (o) => { o.short = true; }, (o) => { o.dist = ''; }];
  }
  const forms = [...(dist && m ? [{ dist, m }] : []), ...(m ? [{ dist: '', m }] : []), { dist: '', m: '' }];
  const render = (o) => [lead(o), o.dist, o.m && o.m + (o.noPer ? '' : per)].filter(Boolean).join(' - ') + idtxt;
  return buildTitle(forms, render, 72, steps);
}

export function apartmentDescription(d, lang, address = '') {
  const name = latinName(d.projectName, lang);
  const beds = Number(d.bedRoomQty) || 0, baths = Number(d.bathRoomQty) || 0, area = Number(d.area) || 0, price = Number(d.price) || 0;
  const top = priceTop(d.priceTo ?? d.offerPriceTo, price);
  const dist = districtLabel(d, lang), kind = unitKind(d, lang);
  if (lang === 'en') {
    return fitSentences([
      `${kind ? `${kind} apartment` : 'Apartment'} for rent at ${name}${dist ? ', ' + dist : ''}${price ? `, $${money(price, lang)}${top ? '–$' + money(top, lang) : ''}/month` : ''}.`,
      [area ? `${area} m²` : '', baths ? `${baths} ${baths === 1 ? 'bathroom' : 'bathrooms'}` : ''].filter(Boolean).join(', ') ? [area ? `${area} m²` : '', baths ? `${baths} ${baths === 1 ? 'bathroom' : 'bathrooms'}` : ''].filter(Boolean).join(', ') + '.' : '',
      address ? `Address: ${address}.` : '',
      'Real photos and free viewings with Property Plus.',
    ], 160);
  }
  if (lang === 'ja') {
    return fitSentences([
      `${name}の${kind}賃貸アパートです${price ? `（月額$${money(price, lang)}${top ? '〜$' + money(top, lang) : ''}）` : ''}。`,
      [area ? `面積${area}m²` : '', baths ? `バスルーム${baths}室` : ''].filter(Boolean).length ? [area ? `面積${area}m²` : '', baths ? `バスルーム${baths}室` : ''].filter(Boolean).join('、') + 'です。' : '',
      dist ? `所在地は${dist}です。` : '',
      '実際の写真をご覧いただけます。内見のご予約は無料です（Property Plus）。',
    ], 130, '');
  }
  const lead = (extra) => `Cho thuê ${spaced('căn hộ', kind.toLowerCase(), 'tại')} ${name}${dist ? ', ' + dist : ''}${price ? (top ? `, giá từ $${money(price, lang)} đến $${money(top, lang)}/tháng` : `, giá $${money(price, lang)}/tháng`) : ''}${extra}.`;
  const dong = price ? vndText(price, top, 'vi') : '';
  return fitWithExtra([
    lead(''),
    [area ? `Diện tích ${area} m²` : '', baths ? `${baths} phòng tắm` : ''].filter(Boolean).join(', ') ? [area ? `Diện tích ${area} m²` : '', baths ? `${baths} phòng tắm` : ''].filter(Boolean).join(', ') + '.' : '',
    address ? `Địa chỉ: ${address}.` : '',
    'Ảnh thật, xem nhà miễn phí cùng Property Plus.',
  ], 0, dong ? lead(` (${dong})`) : '', 160);
}
