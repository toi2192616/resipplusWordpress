// "Du an cua chung toi" (8/12/2026): dong san pham chu dao cua Property Plus - can ho trong cac khu chung cu cao cap nhat,
// van hanh bang dich vu cua PP (buong phong, giat la, internet, truyen hinh, quan gia, hotline 24/7).
//
// Chon can KHONG can truong moi o backend: can thuoc 1 trong cac du an duoi day VA o muc "Da gom trong gia thue"
// (Can ho dang web -> Dich vu, cot Include) co tu MIN_INCLUDED dich vu tro len. Loi lap can o cac du an nay va tich dich vu
// vao Include -> can tu len trang. (Hau het can hien chi co 1 dich vu mac dinh "Hotline 24/7" -> chua tinh.)
//
// Danh sach Include chi co trong API chi tiet can (_GetDetail, ~0,1-0,9 MB/can) -> doc o nen cho rieng cac can cua
// 5 du an nay, moi can 6 gio 1 lan, toi da 3 yeu cau cung luc; chi giu so dich vu, luu data/our-units.json.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ADMIN } from './util.mjs';
import { index, projectPath, aptPath, districtName } from './apt-index.mjs';
import { unitView } from './finder-query.mjs';

/** Thu tu = thu tu hien tren trang (Loi, 8/12/2026). Id = projectId cua Admin. */
export const OUR_PROJECTS = [
  { pid: 1, name: 'Vinhomes Metropolis' },
  { pid: 82, name: 'Starlake Tay Ho Tay' },
  { pid: 3, name: 'Times City' },
  { pid: 15, name: 'Ciputra' },
  { pid: 32, name: 'Indochina Plaza Hanoi (IPH)' },
];
export const MIN_INCLUDED = Number(process.env.PP_OURS_MIN_INCLUDED || 3);

const PIDS = new Set(OUR_PROJECTS.map((x) => x.pid));
const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'our-units.json');
const TTL = Number(process.env.PP_OURS_TTL || 360) * 60_000;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36 PropertyPlusRedesign';

let state = null;   // { units: { [id]: { n, at } } }
let running = null;

function load() {
  try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { return { units: {} }; }
}
function save() {
  try { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(state)); } catch (e) { console.warn('[ours] save', e.message); }
}

/** So dich vu "Da gom trong gia thue" cua 1 can; undefined = loi tam thoi (giu so cu). */
async function includedCount(id) {
  try {
    const r = await fetch(`${ADMIN}/vi/Apartment/_GetDetail?id=${id}`, { redirect: 'manual', headers: { Accept: 'application/json', 'User-Agent': UA }, signal: AbortSignal.timeout(25000) });
    if (r.status >= 300 && r.status < 400) return 0; // can khong con
    if (!r.ok) return undefined;
    const j = await r.json();
    return (j?.result?.apartmentDetail?.serviceIncludedList || []).filter((s) => String(s?.serviceName || '').trim()).length;
  } catch { return undefined; }
}

/** Lam moi o nen cac can het han (khong chan trang). */
export function refreshOurUnits() {
  if (running) return running;
  if (!state) state = load();
  const s = index();
  if (!s) return Promise.resolve();
  const ids = s.items.filter((x) => PIDS.has(x.pid)).map((x) => x.id);
  const now = Date.now();
  const todo = ids.filter((id) => !state.units[id] || now - state.units[id].at > TTL);
  if (!todo.length) return Promise.resolve();
  running = (async () => {
    let i = 0;
    const worker = async () => {
      while (i < todo.length) {
        const id = todo[i++];
        const n = await includedCount(id);
        if (n !== undefined) state.units[id] = { n, at: Date.now() };
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    const live = new Set(ids.map(String));
    for (const k of Object.keys(state.units)) if (!live.has(k)) delete state.units[k];
    save();
  })().catch((e) => console.warn('[ours] refresh', e.message)).finally(() => { running = null; });
  return running;
}

const span = (arr) => { const v = arr.filter((x) => x > 0); return v.length ? [Math.min(...v), Math.max(...v)] : null; };
const roomsOf = (list) => { const m = new Map(); list.forEach((x) => m.set(x.beds || 0, (m.get(x.beds || 0) || 0) + 1)); return [...m].sort((a, b) => a[0] - b[0]).map(([beds, n]) => ({ beds, n })); };
const typeOf = (list) => { const c = {}; list.forEach((x) => { if (x.type) c[x.type] = (c[x.type] || 0) + 1; }); const k = Object.keys(c).sort((a, b) => c[b] - c[a])[0]; return k ? Number(k) : 0; };

/** 3 dong can tren the du an: can Property Plus (du dich vu Include) truoc, roi can dat nhat cua tung loai phong (nhieu phong ngu
 *  truoc) - cung thu tu "gia cao -> thap" cua trang tim can, the hien dong cao cap cua du an. */
function sampleUnits(list, isPP) {
  const out = list.filter(isPP).sort((a, b) => b.price - a.price).slice(0, 3);
  for (const { beds } of roomsOf(list).reverse()) {
    if (out.length >= 3) break;
    const c = list.filter((x) => (x.beds || 0) === beds && !out.includes(x) && x.price).sort((a, b) => b.price - a.price)[0];
    if (c) out.push(c);
  }
  return out.sort((a, b) => (isPP(b) - isPP(a)) || (b.price - a.price));
}

/**
 * Du lieu cho trang: du an (ten, quan, anh, so can, khoang gia, loai phong, 3 can mau, toa do, duong dan)
 * + can PP dang trong + tong (so can, gia thap nhat / cao nhat).
 */
export function ourData(lang) {
  if (!state) state = load();
  const s = index();
  refreshOurUnits();
  const items = s ? s.items.filter((x) => PIDS.has(x.pid)) : [];
  const isPP = (x) => (state.units[x.id]?.n || 0) >= MIN_INCLUDED;
  const projects = OUR_PROJECTS.map(({ pid, name }) => {
    const list = items.filter((x) => x.pid === pid);
    const first = list.find((x) => x.photo) || list[0];
    const geo = list.find((x) => x.lat && x.lng);
    const lo = list.map((x) => x.price).filter(Boolean), hi = list.map((x) => x.priceTo || x.price).filter(Boolean);
    return {
      pid, name: first?.project || name, project: first?.project || name, n: list.length,
      district: first?.dslug ? districtName(first.dslug, lang, first.dname) : '', dslug: first?.dslug || '',
      photo: first?.photo || '', photoSmall: first?.photoSmall || first?.photo || '', lat: geo?.lat || 0, lng: geo?.lng || 0,
      path: first ? projectPath(first, lang) : '',
      min: lo.length ? Math.min(...lo) : 0, max: hi.length ? Math.max(...hi) : 0,
      rooms: roomsOf(list), type: typeOf(list), pp: list.filter(isPP).length,
      units: sampleUnits(list, isPP).map((x) => ({ ...unitView(x, lang), pp: isPP(x) })),
      b: span(list.map((x) => x.beds)), a: span(list.map((x) => Math.round(x.area))),
    };
  });
  const units = items
    .filter(isPP)
    .sort((a, b) => OUR_PROJECTS.findIndex((p) => p.pid === a.pid) - OUR_PROJECTS.findIndex((p) => p.pid === b.pid) || b.price - a.price)
    .map((x) => ({ ...x, path: aptPath(x, lang) }));
  const withPrice = projects.filter((x) => x.min);
  return {
    projects, units, checked: Object.keys(state.units).length,
    total: items.length,
    min: withPrice.length ? Math.min(...withPrice.map((x) => x.min)) : 0,
    max: withPrice.length ? Math.max(...withPrice.map((x) => x.max)) : 0,
  };
}
