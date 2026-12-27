// O tim theo ten toa nha hoac dia chi (viec 36, 24/12/2026; anh Loi chon cach A). Nguon: chi muc can san co (src/apt-index.mjs), KHONG goi them API.
// Chi tim va chi hien TEN TOA + DIA CHI TOA: khong dua so phong, ma can, ten thap ("building") hay ten chu nha vao day (anh Loi chot 23/12/2026).
//   /api/search?q=   goi y khi go (public/js/search.js, chi tai khi khach bam vao o)
//   /buildings?q=    trang ket qua khi nhan Enter (src/pages/buildings.mjs)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { esc, usd } from './util.mjs';
import { tFor, paths } from './i18n.mjs';
import { asset } from './assets.mjs';
import { index, projectPath, districtName } from './apt-index.mjs';
import { latinName, addressFor } from './seo-auto.mjs';
import { areaPlaces, kindPlace } from './area-links.mjs';
import { KINDS, AREA_ALIASES, kindFinder } from './search-words.mjs';
import { districtHref } from './detail-parts.mjs';
import { getNav } from './menu.mjs';
import { icon, num } from './page-parts.mjs';

export const MAX_Q = 80, MAX_ROWS = 8, MAX_AREAS = 2;
// Ten cu / ten goi khac khach con go -> ma toa. Them dong moi o day: ma toa: ['ten', ...].
const OLD_NAMES = { 1009: ['Eastin', 'モーベンピック', 'メーヴェンピック'], 21: ['Peace Green'], 80: ['Lotte Center', 'ロッテ センター ハノイ'], 15: ['チプトラ', 'シプトラ'],
  1: ['ビンホームズ メトロポリス'], 35: ['ビンホームズ スカイレイク'], 11: ['ビンホームズ ガーデニア'], 88: ['ビンホームズ スマートシティ'] };
const VINHOMES = [{ text: 'ビンホームズ', quiet: true }]; // moi toa co chu Vinhomes trong ten
// Tu dung sau ten toa de chi thap / can: "metropolis m2", "metropolis tòa B", "lotte 1203".
const UNIT_WORD = /\d|^(toa|thap|tower|block|can|phong|tang|unit|room|floor|[a-z])$/;
// Tu chi loai duong / so nha, khach go hay khong deu duoc. "Quán Thánh", "An Dương", "Ngô Quyền" bo dau cung ra cac tu nay -> xem adjacent().
const VI_NOUN = { so: 'số', ngo: 'ngõ', ngach: 'ngách', hem: 'hẻm', duong: 'đường', pho: 'phố', quan: 'quận', phuong: 'phường', khu: 'khu' };
const NOISE = new Set([...Object.keys(VI_NOUN), ...'no alley lane street str st road rd district ward'.split(' ')]);
const GENERIC = /(?<![\p{L}\p{N}])(chung cu|can ho|toa nha|cho thue|thue|apartments?|apt|building|for rent|rent|ha noi|hanoi|アパート|賃貸|物件)(?![\p{L}\p{N}])/gu;

/** Bo dau, chu thuong, d = đ, so / chu toan kho (tieng Nhat) -> thuong; ヴィ = ビ, ヴェ = ベ... */
export const fold = (s) => String(s ?? '').normalize('NFKC').normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/[đĐ]/g, 'd').replace(/ヴ([ァィェォ])/g, (_, v) => 'バビベボ'['ァィェォ'.indexOf(v)]).toLowerCase();
const words = (s) => fold(s).match(/[\p{L}\p{N}\p{M}]+/gu) || [];
/** Tu khach go; noise = tu chi loai duong. Go co dau thi phai dung dau ("quán" khong phai "quận"); tu tieng Viet dung cuoi thi giu ("an duong"). */
const tokens = (q) => (String(q ?? '').normalize('NFKC').normalize('NFC').toLowerCase().match(/[\p{L}\p{N}\p{M}]+/gu) || []).slice(0, 12)
  .map((o, i, a) => { const k = fold(o); return { k, noise: NOISE.has(k) && (!VI_NOUN[k] || ((o === k || o === VI_NOUN[k]) && (i < a.length - 1 || a.length === 1))) }; });
/** Chuoi khach go -> toi da 80 ky tu, bo ky tu dieu khien va khoang trang thua. */
export const cleanQuery = (q) => Array.from(String(q ?? '').slice(0, 400).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\ufeff]/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, MAX_Q).join('').trim();

/** Tu khach go (tok) khop tu trong ten / dia chi: so nha phai nguyen so ("10" khop "10B", khong khop "110", "105"); partial = go do. */
function hit(word, tok, partial) {
  if (/^\d+$/.test(tok)) return word.startsWith(tok) && !/\d/.test(word[tok.length] || '');
  return partial ? word.startsWith(tok) : word === tok;
}
const part = (toks, i, loose) => i === toks.length - 1 || (loose && toks[i].length > 2 && !/\d/.test(toks[i]));
const all = (toks, list, loose) => toks.every((k, i) => list.some((w) => hit(w, k, part(toks, i, loose))));
/** Tu "quan", "duong"... co dung ngay canh tu ben canh no trong ten / dia chi khong ("quan thanh" -> pho Quan Thanh, "quan ba dinh" -> khong). */
const adjacent = (toks, i, seq) => seq.some((w, j) => w === toks[i]
  && ((i + 1 < toks.length && seq[j + 1] !== undefined && hit(seq[j + 1], toks[i + 1], part(toks, i + 1))) || (i > 0 && seq[j - 1] === toks[i - 1])));

// ---------- Danh sach toa nha (dung 1 lan cho moi ban chi muc)
// Ten toa o ban Viet / Anh / Nhat trong back4resi khac ten dang dung: van khop khi khach go. Ten chu Nhat thi ghi trong ngoac;
// ten Latinh thi khop im lang (quiet) vi nhieu ten bi may dich sai ("Hotel 123", "December 36 Dao Tan Apt"), khong dua ra cho khach thay.
let otherNames = null;
function others() {
  if (otherNames) return otherNames;
  otherNames = new Map();
  try {
    const f = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'building-directory.json');
    const d = JSON.parse(fs.readFileSync(f, 'utf8'));
    for (const l of ['ja', 'vi', 'en']) for (const r of d[l] || []) {
      const id = Number(r[0]), text = String(r[1] || '').replace(/\s+/g, ' ').trim(), list = otherNames.get(id) || [];
      if (text && !list.some((a) => a.text === text)) otherNames.set(id, [...list, { text, quiet: !/[\u3041-\u30ff\u4e00-\u9fff]/.test(text) }]);
    }
  } catch (e) { console.warn('[search]', e.message); }
  return otherNames;
}
let memo = { built: 0, list: [] };
function buildings() {
  const s = index();
  if (!s) return null;
  if (memo.built === s.built && memo.src === s.items) return memo.list;
  const by = new Map();
  for (const x of s.items) {
    if (!x.dslug) continue;
    let b = by.get(x.pid);
    if (!b) {
      const name = String(x.project || '').replace(/\s+/g, ' ').trim(), addr = String(x.addr || '').trim(), nw = words(name);
      const alt = others().get(x.pid) || []; // ten chu Nhat trong Admin truoc, roi ten cu, cuoi cung la ten khop im lang
      const aka = [...alt.filter((a) => !a.quiet), ...(OLD_NAMES[x.pid] || []).map((text) => ({ text })), ...alt.filter((a) => a.quiet), ...(/^vinhomes?$/.test(nw[0]) ? VINHOMES : [])].map((a) => ({ ...a, w: words(a.text) })).filter((a) => a.w.join(' ') !== nw.join(' '));
      by.set(x.pid, b = { x, name, addr, aka, nw, aw: words(addr), as: addr.split(',').map(words), n: 0, min: 0 });
    }
    b.n++; if (x.price && (!b.min || x.price < b.min)) b.min = x.price;
  }
  memo = { built: s.built, src: s.items, list: [...by.values()] };
  return memo.list;
}

/** Toa khop, xep: dau ten -> trong ten -> dia chi bat dau bang dung so / pho do -> dia chi; cung muc thi toa nhieu can truoc. toks = tu da dung de to dam. */
export function findBuildings(q, list = buildings() || []) {
  const typed = tokens(q), raw = typed.map((x) => x.k), isNoise = typed.map((x) => x.noise);
  if (!raw.length) return { rows: [], toks: [] };
  const aliasOf = (b, toks, loose) => b.aka.find((a) => all(toks, [...a.w, ...b.aw], loose) && toks.some((k, i) => a.w.some((w) => hit(w, k, part(toks, i, loose)))));
  const run = (toks, { loose = false, ok = () => true } = {}) => { // ok(cac chuoi tu): dieu kien them cho tu chi loai duong
    if (!toks.length) return [];
    const out = [];
    for (const b of list) {
      const direct = all(toks, [...b.nw, ...b.aw], loose), aka = direct ? null : aliasOf(b, toks, loose);
      if ((!direct && !aka) || !ok([aka ? aka.w : b.nw, ...b.as])) continue;
      const inName = all(toks, b.nw, loose), first = (seq) => seq.length > 0 && hit(seq[0], toks[0], part(toks, 0, loose));
      const aw = b.aw[0] === 'so' ? b.aw.slice(1) : b.aw;
      out.push({ b, aka: aka && !aka.quiet ? aka.text : '', r: (inName && first(b.nw)) || (aka && first(aka.w)) ? 0 : inName || aka ? 1 : first(aw) ? 2 : 3 });
    }
    return out.sort((a, c) => a.r - c.r || c.b.n - a.b.n || a.b.name.localeCompare(c.b.name, 'en'));
  };
  // "số 10", "ngõ 52 Tô Ngọc Vân": bo han chu so / ngo dung truoc so nha.
  let kept = typed.filter((x, i) => !(x.noise && (x.k === 'so' || x.k === 'no' || /^\d/.test(raw[i + 1] || ''))));
  if (!kept.length) kept = typed;
  const base = kept.map((x) => x.k), noisy = kept.map((x, i) => (x.noise ? i : -1)).filter((i) => i >= 0), plain = kept.filter((x) => !x.noise).map((x) => x.k);
  let toks = base, rows = [];
  if (!noisy.length || !plain.length) rows = run(base);
  else {
    rows = run(base, { ok: (seqs) => noisy.every((i) => seqs.some((seq) => adjacent(base, i, seq))) }); // "quán thánh", "an dương"
    if (!rows.length) rows = run(toks = plain); // "quận ba đình", "đường thanh niên"
  }
  if (!rows.length) {
    const left = raw.filter((k, i) => !isNoise[i]).join(' '), bare = left.replace(GENERIC, ' ');
    toks = words(bare);
    rows = toks.length || bare === left ? run(toks, { loose: true }) // "chung cư vinhome skylake"
      : list.map((b) => ({ b, aka: '', r: 3 })).sort((a, c) => c.b.n - a.b.n); // chi go "căn hộ Hà Nội": moi toa
  }
  // "Vinhomes Metropolis tòa M2", "... căn 1203": bo dan tu cuoi, con it nhat 2 tu va phai khop trong TEN toa (dia chi thi khong noi long).
  for (let n = plain.length - 1; !rows.length && n >= 2; n--) rows = run(toks = plain.slice(0, n)).filter((r) => r.r < 2);
  // Chi con 1 tu ("metropolis m2"): tu do dai tu 5 chu, phan bo di phai la ten thap / so can, va khop ten cua toi da 3 toa. "royal garden" thi khong ra Royal City.
  if (!rows.length && plain.length > 1 && plain[0].length > 4 && !/\d/.test(plain[0]) && plain.slice(1).every((k) => UNIT_WORD.test(k))) {
    const one = run([plain[0]]).filter((r) => r.r < 2);
    if (one.length <= 3) { rows = one; toks = [plain[0]]; }
  }
  const flat = words(q).join('');
  if (rows.length && raw.length > 1 && flat.length > 5 && !/\d/.test(flat)) { // "west lake" ra ca "Westlake Residence"
    const had = new Set(rows.map((r) => r.b));
    for (const b of list) if (!had.has(b)) { const at = b.nw.join('').indexOf(flat); if (at >= 0) rows.push({ b, aka: '', r: at ? 1 : 0 }); }
    if (rows.length > had.size) rows.sort((a, c) => a.r - c.r || c.b.n - a.b.n || a.b.name.localeCompare(c.b.name, 'en'));
  }
  if (!rows.length) { // viet lien / viet tach: "westlake", "d capitale"
    if (flat.length >= 4 && /\p{L}/u.test(flat)) { toks = []; rows = list.filter((b) => b.nw.join('').includes(flat)).map((b) => ({ b, aka: '', r: 1 })).sort((a, c) => c.b.n - a.b.n); }
    if (!rows.length && flat.length >= 3 && /[\u3041-\u30ff\u4e00-\u9fff]/.test(flat)) { toks = []; rows = list.map((b) => ({ b, aka: b.aka.find((a) => a.w.join('').includes(flat))?.text || '', r: 1 })).filter((x) => x.aka); }
  }
  return { rows, toks };
}

// ---------- Quan va khu vuc
const AREA_FILLER = new Set([...NOISE, 'area', 'near', 'gan']);
const trimJa = (w) => w.replace(/(区|エリア)$/, '');
const core = (list) => list.filter((w) => !AREA_FILLER.has(w)).map(trimJa);
const flatOf = (s) => words(s).join(''), areaAlias = (key) => (AREA_ALIASES[key] || []).map(flatOf);
async function areas(lang) {
  const s = index();
  if (!s) return [];
  const nav = await getNav(lang), d = new Map();
  for (const x of s.items) if (x.dslug) { const o = d.get(x.dslug); if (o) o.n++; else d.set(x.dslug, { slug: x.dslug, dname: x.dname, n: 1 }); }
  const out = [...d.values()].map((o) => ({ name: districtName(o.slug, lang, o.dname), n: o.n, href: districtHref(lang, nav, o.slug), names: ['vi', 'en', 'ja'].map((l) => districtName(o.slug, l, o.dname)), alias: areaAlias(o.slug) }));
  return out.concat(areaPlaces(lang).map((a) => ({ name: a.name, n: a.n, href: a.href, names: a.names, alias: areaAlias(a.id) })));
}
/** Toi da 2 quan / khu khop ten; exact = khach go dung ten quan / khu (khi do xep tren toa nha). */
export async function findAreas(lang, q) {
  const toks = words(tokens(q).filter((x) => !x.noise).map((x) => x.k).join(' ').replace(GENERIC, ' ')).map(trimJa);
  if (!toks.length || toks.every((k) => /^\d/.test(k)) || toks.join('').length < 2) return { rows: [], exact: false };
  const same = (list) => list.length === toks.length && [...list].sort().join(' ') === [...toks].sort().join(' ');
  const rows = [], flat = toks.join('');
  for (const a of await areas(lang)) {
    const sets = a.names.map((x) => core(words(x)));
    if (sets.some((w) => all(toks, w)) || (flat.length > 2 && a.alias.some((w) => w.startsWith(flat)))) rows.push({ ...a, exact: sets.some(same) || a.alias.includes(flat) });
  }
  if (!rows.length && /ハノイ./.test(flat)) return findAreas(lang, flat.replace(/ハノイの?/, '')); // "ハノイ旧市街"
  rows.sort((a, b) => b.exact - a.exact || b.n - a.n);
  return { rows: rows.slice(0, MAX_AREAS), exact: !!rows[0]?.exact };
}

// ---------- Loai nha, so phong ngu, tien ich (src/search-words.mjs)
const kindsIn = kindFinder(fold);
/** Ket qua cho ca o goi y va trang /buildings?q=: toa nha + toi da 2 dong dan (loai nha dung truoc, roi quan / khu). top = cac dong dan nam tren toa nha. */
export async function lookup(lang, q) {
  const text = words(q).join(' '), nav = await getNav(lang), { ids, rest } = kindsIn.find(text);
  const pages = (list) => list.map((id) => kindPlace(lang, id, nav, KINDS.find((k) => k.id === id).label)).filter(Boolean);
  let ar = await findAreas(lang, q), kinds = pages(ids);
  // "căn hộ dịch vụ", "căn hộ 2 phòng ngủ ba đình": bo "căn hộ" truoc khi tim ten, neu khong "can ho" khop nham "Lakeside House (Doi Can)".
  let { rows, toks } = findBuildings(kinds.length ? q.normalize('NFC').replace(/(?<![\p{L}\p{N}])c[aă]n h[oộ](?![\p{L}\p{N}])/giu, ' ') : q);
  const typed = words(q), isName = rows.some((r) => r.b.nw.join(' ') === text || (r.aka && words(r.aka).join(' ') === text));
  if (isName) kinds = []; // go dung ten mot toa: "Lake View Building", "LA Service Apartment"
  else if (kinds.length && rest) { // "2 bedroom ba dinh", "西湖 サービスアパート"
    const named = rows.length > 0, sub = /^[a-z0-9]{1,2}$/.test(rest) ? { rows: [] } : await findAreas(lang, rest);
    if (sub.rows.length) ar = sub;
    if (!named && /\p{L}{2}/u.test(rest)) ({ rows, toks } = findBuildings(rest));
    if (named && !sub.rows.length) kinds = []; // ten mot toa co san chu do: "Rose Serviced Apt"
  } else if (kinds.length) { // chi go loai nha: chi giu toa co chu do trong TEN ("giá rẻ" khong ra "Lotte The REsidence", "chung cư" khong ra ca 570 toa)
    rows = rows.filter((r) => { const w = [...r.b.nw, ...words(r.aka)]; return typed.some((k) => w.includes(k)) || w.join('').includes(typed.join('')); });
  }
  if (!rows.length && !ar.rows.length && !kinds.length) kinds = pages(kindsIn.starts(text));
  kinds = kinds.slice(0, ar.rows.length ? 1 : MAX_AREAS);
  return { rows, toks, kinds, areas: [...kinds, ...ar.rows].slice(0, MAX_AREAS), top: kinds.length > 0 || ar.exact };
}
/** Dung ten mot toa co trong danh ba nhung khong con can nao trong chi muc. */
function fullyLet(q) {
  const bare = (s) => words(fold(s).replace(GENERIC, ' ')).join(''), k = bare(q), live = new Set((buildings() || []).map((b) => b.x.pid));
  return k.length > 3 && [...others()].some(([id, names]) => !live.has(id) && names.some((a) => bare(a.text) === k));
}
export const areaLabel = (lang, { kinds, areas: list }) => { const t = tFor(lang); return !kinds.length ? t('Khu vực', 'Areas', 'エリア') : kinds.length === list.length ? t('Loại căn', 'Apartment types', '物件タイプ') : t('Loại căn và khu vực', 'Types and areas', '物件タイプ・エリア'); };

// ---------- Hien thi
/** "Số 6 Ngõ 5, Tây Hồ, Tây Hồ, Hà Nội" -> "6 Ngõ 5, Tây Hồ". Ban Anh / Nhat bo dau nhu cac cho khac tren web. */
export function shortAddress(lang, addr) {
  const s = addressFor(lang, String(addr || '').replace(/ng(õ|ách) /g, 'Ng$1 ')).replace(/^(Số|No\.)\s+/i, '').replace(/,\s*(Hà Nội|Ha Noi|Hanoi)\s*$/i, ''), out = [];
  for (const x of s.split(/\s*,\s*/).filter(Boolean)) if (!out.length || words(x).filter((w) => !NOISE.has(w)).join(' ') !== words(out[out.length - 1]).filter((w) => !NOISE.has(w)).join(' ')) out.push(x);
  return out.join(', ');
}
/** To dam phan khop; moi doan deu qua esc(). */
export function mark(text, toks) {
  const s = String(text ?? '');
  if (!toks.length) return esc(s);
  const on = new Array(s.length).fill(false);
  for (const m of s.matchAll(/[\p{L}\p{N}\p{M}]+/gu)) {
    const w = fold(m[0]), k = toks.filter((x, i) => hit(w, x, i === toks.length - 1 || x.length > 2)).sort((a, b) => b.length - a.length)[0];
    if (k) on.fill(true, m.index, m.index + (w.length === m[0].length ? k.length : m[0].length));
  }
  for (let i = 1; i < s.length - 1; i++) if (s[i] === ' ' && on[i - 1] && on[i + 1]) on[i] = true; // "345 Đội Cấn" la mot doan lien
  let out = '';
  for (let i = 0, j; i < s.length; i = j) { for (j = i; j < s.length && on[j] === on[i]; j++); const piece = esc(s.slice(i, j)); out += on[i] ? `<b>${piece}</b>` : piece; }
  return out;
}
const opt = (id) => (id === undefined ? '' : ` role="option" id="qf-o${id}" tabindex="-1" aria-selected="false"`);
export const homesText = (lang, n) => tFor(lang)(`${num(n, lang)} căn trống`, `${num(n, lang)} ${n === 1 ? 'home' : 'homes'}`, `${num(n, lang)}件`);
export function rowHtml(lang, { b, aka }, toks, id) {
  const t = tFor(lang), href = projectPath(b.x, lang) || projectPath(b.x, 'en');
  return `<a class="qf__o" href="${esc(href)}"${opt(id)}><span class="qf__n">${mark(latinName(b.name, lang), toks)}${aka ? ` <small>(${mark(aka, toks)})</small>` : ''}</span><span class="qf__p num">${b.min ? `${t('từ ', 'from ', '')}${usd(b.min)}${lang === 'ja' ? '〜' : ''}` : ''}</span><span class="qf__a">${mark(shortAddress(lang, b.addr), toks)}</span><span class="qf__c num">${homesText(lang, b.n)}</span></a>`;
}
export const areaHtml = (lang, a, id) => `<a class="qf__o qf__o--d" href="${esc(a.href)}"${opt(id)}>${icon.pin}<span class="qf__n">${esc(a.name)}</span><span class="qf__c num">${a.n ? homesText(lang, a.n) : ''}</span></a>`;
/** Khong thay: khach co the chi go khac chu nen khong noi la "khong con can"; cau do chi dung khi go dung ten mot toa da het can (viec 55). */
const noneText = (lang, q) => (fullyLet(q) ? tFor(lang)('Chưa có căn trống ở tòa hoặc địa chỉ này', 'No homes are available at this building or address yet', 'この建物・住所には現在空室がございません')
  : tFor(lang)('Không tìm thấy tòa nhà hoặc địa chỉ này', 'We could not find that building or address', '該当する建物・住所が見つかりませんでした'));
export const noneHtml = (lang, q) => {
  const t = tFor(lang);
  return `<div class="qf__none"><p>${noneText(lang, q)}</p><small>${t('Để lại nhu cầu, tư vấn viên sẽ tìm giúp và báo lại cho bạn.', 'Tell us what you need and a consultant will look for you.', 'ご希望をお知らせいただければ、担当者がお探しいたします。')}</small><a class="btn btn--gold" href="${esc(paths(lang).contact)}#request">${t('Nhờ tìm giúp', 'Ask us to look', '物件探しを相談する')}</a></div>`;
};
export const listHref = (lang, q) => `${paths(lang).buildings}?q=${encodeURIComponent(q)}`;
export const matchText = (lang, n) => tFor(lang)(`${num(n, lang)} tòa nhà khớp`, `${num(n, lang)} ${n === 1 ? 'building matches' : 'buildings match'}`, `${num(n, lang)}棟が該当`);

/** /api/search: HTML cac dong goi y (toi da 8 dong: khu vuc toi da 2, con lai la toa nha). */
export async function suggest({ url, lang }) {
  const t = tFor(lang), q = cleanQuery(url.searchParams.get('q'));
  if ((Array.from(q).length < 2 && q !== '湖') || !words(q).length) return { json: { html: '', say: '', n: 0 }, cache: 300 };
  if (!buildings()) return { json: { html: '', say: '', n: 0, pending: true } }; // chua co chi muc: khong noi la "khong co"
  const hit = await lookup(lang, q), { rows, toks, areas: ar } = hit;
  if (!rows.length && !ar.length) return { json: { html: noneHtml(lang, q), say: noneText(lang, q), n: 0 }, cache: 300 };
  let id = 0;
  const top = rows.slice(0, MAX_ROWS - ar.length);
  const group = (key, label, html, head) => (html ? `<div role="group" aria-labelledby="qf-${key}"><div class="qf__g${head ? '' : ' sr'}" id="qf-${key}">${label}</div>${html}</div>` : '');
  const both = ar.length > 0 && top.length > 0;
  const A = () => group('ga', areaLabel(lang, hit), ar.map((a) => areaHtml(lang, a, id++)).join(''), true);
  const B = () => group('gb', t('Tòa nhà', 'Buildings', '建物'), top.map((r) => rowHtml(lang, r, toks, id++)).join(''), both);
  const body = hit.top ? A() + B() : B() + A();
  const more = rows.length > top.length ? `<a class="qf__all" href="${esc(listHref(lang, q))}"${opt(id++)}>${esc(t(`Xem tất cả ${num(rows.length, lang)} tòa khớp “${q}”`, `See all ${num(rows.length, lang)} buildings matching “${q}”`, `「${q}」に該当する${num(rows.length, lang)}棟をすべて見る`))}</a>` : '';
  return { json: { html: `<div role="listbox" id="qf-lb" aria-label="${t('Gợi ý', 'Suggestions', '候補')}">${body}${more}</div>`, say: rows.length ? matchText(lang, rows.length) : `${areaLabel(lang, hit)}: ${ar.map((a) => a.name).join(', ')}`, n: rows.length }, cache: 300 };
}

/** O tim. Chay duoc khi tat JS: form GET gui q sang trang danh sach toa nha (trang tim can nhan q thi chuyen sang do). Script va CSS goi y chi tai khi bam vao o. */
export function searchBox(lang, { q = '', cls = '' } = {}) {
  const t = tFor(lang);
  return `<div class="qf field${cls ? ' ' + cls : ''}" data-qf data-list="${esc(paths(lang).buildings)}" data-js="${esc(asset('js/search.js'))}" data-css="${esc(asset('css/search.css'))}">
      <label for="qf-q">${t('Tên tòa nhà hoặc địa chỉ', 'Building name or address', '建物名・住所で探す')}</label>
      <div class="qf__box"><div class="qf__in">${icon.search}<input id="qf-q" name="q" type="text" value="${esc(q)}" maxlength="${MAX_Q}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="${t('Ví dụ: Lotte, 345 Đội Cấn', 'e.g. Lotte, 345 Doi Can', '例：Lotte、345 Doi Can')}">${q ? `<a class="qf__x" href="${esc(paths(lang).buildings)}" aria-label="${t('Xóa chữ đã gõ', 'Clear', '入力を消去')}">${icon.close}</a>` : ''}</div></div>
    </div>`;
}
