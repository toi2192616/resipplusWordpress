// Gia VND quy doi tham khao canh gia USD (22/12/2026). USD van la gia niem yet; so tien dong chi la net phu, luon co chu "khoang".
// TY GIA: gia BAN USD cua Vietcombank ngay 1 hang thang.
//  - data/fx-usd-vnd.json (commit): so mac dinh di kem ban trien khai.
//  - data/fx-usd-vnd.local.json (khong commit): server tu ghi khi sang thang moi (startFx, chay nen, KHONG goi trong luc tra trang).
//  - Lay so cua ngay 1 khi ngay 1 da qua (tu ngay 2, gio Ha Noi): trong ngay ngan hang con doi gia, het ngay moi la so chot.
//  - Chot chan: chi nhan 20.000-35.000 va lech khong qua 5% so voi so dang dung; loi mang / sai dinh dang -> giu so cu.
// Noi hien: ban VI moi cho co gia thue; ban EN/JA chi trang toa, trang can, cau tra loi FAQ va bang gia (the danh sach de USD cho gon).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { tFor } from './i18n.mjs';

const DATA = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const FILE_DEFAULT = path.join(DATA, 'fx-usd-vnd.json');
const FILE_LOCAL = path.join(DATA, 'fx-usd-vnd.local.json');
const API = 'https://www.vietcombank.com.vn/api/exchangerates?date=';
export const FX_MIN = 20000, FX_MAX = 35000, FX_MAX_DRIFT = 0.05;

const validDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
const inBand = (r) => Number.isFinite(r) && r >= FX_MIN && r <= FX_MAX;
function readFile(file) {
  try {
    const j = JSON.parse(fs.readFileSync(file, 'utf8'));
    const rate = Number(j.rate);
    return inBand(rate) && validDate(j.date) ? { rate, date: j.date } : null;
  } catch { return null; }
}
function load() {
  const d = readFile(FILE_DEFAULT), l = readFile(FILE_LOCAL);
  if (d && l) return l.date > d.date ? l : d; // ban trien khai moi hon so server da nho -> dung so di kem
  return l || d || null;
}
let state = load();
if (!state) console.warn('[fx] khong doc duoc data/fx-usd-vnd.json -> khong hien gia VND');

/** { rate, date: 'YYYY-MM-DD' } dang dung, hoac null (khi do moi ham ben duoi tra chuoi rong). */
export const fx = () => state;

// ---------- Dinh dang
const mil = (usd, rate) => {
  const x = (Number(usd) * rate) / 1e6;
  if (!(x > 0)) return 0;
  return x < 9.95 ? Math.max(0.1, Math.round(x * 10) / 10) : Math.round(x); // duoi 10 trieu: 1 so le; tu 10 trieu: tron den 1 trieu
};
const NUM = { vi: 'vi-VN', en: 'en-US', ja: 'en-US' };
/** Trieu dong -> chu Nhat: 30 -> "3,000万", 196 -> "1億9,600万", 8.5 -> "850万". */
const jaMan = (m) => {
  const man = Math.round(m * 100), oku = Math.floor(man / 10000), rest = man % 10000;
  return (oku ? `${oku}億` : '') + (rest || !oku ? `${rest.toLocaleString('en-US')}万` : '');
};
/**
 * So tien dong quy doi cua 1 gia / 1 khoang gia USD (theo thang).
 *   vi: "khoảng 30 – 59 triệu đồng" (short: bo chu "đồng", cho dong the hep)   en: "about VND 30–59 million"   ja: "約3,000万〜5,900万ドン"
 * Hai dau bang nhau sau khi lam tron -> ghi 1 so. Khong co gia / khong co ty gia -> ''.
 */
export function vndText(lo, hi, lang, { short = false, rate = state?.rate } = {}) {
  if (!rate) return '';
  let a = mil(lo, rate), b = mil(hi, rate);
  if (!a) { a = b; b = 0; }
  if (!a) return '';
  const range = b > a;
  const n = (v) => v.toLocaleString(NUM[lang] || 'en-US');
  if (lang === 'ja') return `約${jaMan(a)}${range ? `〜${jaMan(b)}` : ''}ドン`;
  if (lang === 'en') return `about VND ${n(a)}${range ? `–${n(b)}` : ''} million`;
  return `khoảng ${n(a)}${range ? ` – ${n(b)}` : ''} triệu${short ? '' : ' đồng'}`;
}
/** Cho nao hien VND: 'detail' = trang toa / trang can / FAQ / bang gia (ca 3 ngon ngu); 'list' = the, dong danh sach (chi ban VI). */
export const vndOn = (lang, place = 'list') => !!state && (place === 'detail' || lang === 'vi');
/** <span class="vnd">khoảng … triệu đồng</span> (hoac '' khi khong hien). Chuoi chi gom so + chu co dinh -> khong can escape. */
export function vndHtml(lo, hi, lang, { place = 'list', short = false, cls = 'vnd', tag = 'span' } = {}) {
  if (!vndOn(lang, place)) return '';
  const s = vndText(lo, hi, lang, { short });
  return s ? `<${tag} class="${cls}">${s}</${tag}>` : '';
}
/** Ngay ty gia theo ngon ngu: "1/12/2026" / "1 December 2026" / "2026年12月1日". */
export function fxDateText(lang, date = state?.date) {
  if (!validDate(date)) return '';
  const [y, m, d] = date.split('-').map(Number);
  if (lang === 'ja') return `${y}年${m}月${d}日`;
  if (lang === 'en') return `${d} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1]} ${y}`;
  return `${d}/${m}/${y}`;
}
/** Dong chu thich nho - moi trang co gia VND dat DUNG MOT dong. */
export function fxNoteText(lang) {
  if (!state) return '';
  const d = fxDateText(lang), r = state.rate;
  return tFor(lang)(
    `Giá niêm yết bằng USD. Số tiền đồng là quy đổi tham khảo theo tỷ giá bán của Vietcombank ngày ${d} (1 USD = ${r.toLocaleString('vi-VN')} đồng).`,
    `Rents are quoted in US dollars. Vietnamese dong amounts are approximate, converted at Vietcombank's selling rate on ${d} (USD 1 = VND ${r.toLocaleString('en-US')}).`,
    `賃料は米ドル建てです。ベトナムドンの金額は、${d}時点のベトコムバンクの売りレート（1米ドル＝${r.toLocaleString('en-US')}ドン）で換算した参考値でございます。`);
}
export const fxNote = (lang, cls = 'fxnote') => { const s = fxNoteText(lang); return s ? `<p class="${cls}">${s}</p>` : ''; };

// ---------- Tu cap nhat moi thang
const pad = (n) => String(n).padStart(2, '0');
/** Ngay 1 cua thang co so da chot, theo gio Ha Noi (UTC+7): dang la ngay 1 thi so cua ngay 1 chua chot -> van la ngay 1 thang truoc. */
export function fxTargetDate(now = new Date()) {
  const h = new Date(now.getTime() + 7 * 3600e3);
  let y = h.getUTCFullYear(), m = h.getUTCMonth() + 1;
  if (h.getUTCDate() === 1) { m -= 1; if (!m) { m = 12; y -= 1; } }
  return `${y}-${pad(m)}-01`;
}
/** Doc gia ban USD tu JSON cua Vietcombank cho dung ngay `date`; sai dinh dang / sai ngay / thieu USD -> 0. */
export function parseVcb(json, date) {
  if (!json || !Array.isArray(json.Data) || String(json.Date || '').slice(0, 10) !== date) return 0;
  const usd = json.Data.find((x) => x && x.currencyCode === 'USD');
  const v = Number(String(usd?.sell ?? '').replace(/,/g, ''));
  return Number.isFinite(v) ? v : 0;
}
/** So moi co duoc nhan khong: trong 20.000-35.000 va lech khong qua 5% so voi so dang dung. */
export const fxAcceptable = (rate, current) => inBand(rate) && !!current && Math.abs(rate - current) / current <= FX_MAX_DRIFT;

let busy = false;
/** Lay so ngay 1 thang nay neu chua co. Tra 'fresh' | 'updated' | 'rejected' | 'error' | 'busy'. Khong bao gio nem loi. */
export async function refreshFx({ now = new Date(), fetchImpl = fetch, file = FILE_LOCAL } = {}) {
  if (!state) return 'error';
  const target = fxTargetDate(now);
  if (state.date >= target) return 'fresh';
  if (busy) return 'busy';
  busy = true;
  try {
    const r = await fetchImpl(API + target, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const rate = parseVcb(await r.json(), target);
    if (!fxAcceptable(rate, state.rate)) { console.warn(`[fx] bo qua so ${rate} cua ngay ${target} (dang dung ${state.rate} ngay ${state.date})`); return 'rejected'; }
    state = { rate, date: target };
    try {
      fs.writeFileSync(file + '.tmp', JSON.stringify({ rate, date: target, source: 'Vietcombank - gia ban USD', savedAt: new Date().toISOString() }, null, 1));
      fs.renameSync(file + '.tmp', file);
    } catch (e) { console.warn('[fx] khong ghi duoc', path.basename(file), e.message); }
    console.log(`[fx] ty gia moi ${rate} (Vietcombank ban USD ngay ${target})`);
    return 'updated';
  } catch (e) {
    console.warn('[fx] khong lay duoc ty gia ngay', target, '-', e.message, '-> giu', state.rate);
    return 'error';
  } finally { busy = false; }
}
/** Goi 1 lan khi server chay: kiem sau 20 giay roi moi 6 gio (hen gio khong giu tien trinh). */
export function startFx() {
  const tick = () => { refreshFx().catch(() => {}); };
  setTimeout(tick, 20000).unref();
  setInterval(tick, 6 * 3600e3).unref();
}
/** Chi cho test: dat lai so dang dung. */
export const _setFx = (v) => { state = v; };
