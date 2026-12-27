// "Du an cua chung toi" - du lieu theo 2 nut tich o Admin back4resi (quy tac Loi 10/12/2026):
//  - Du an tich "Du an cua chung toi" (Project.IsOurProject) -> du an len trang cung TAT CA can dang trong cua du an.
//  - Can tich "Can cua chung toi" (Apartment.IsOurApartment), du an KHONG tich -> du an len trang, CHI kem cac can da tich.
// Can da tich la "bo loc" rieng cua dong san pham: cung can chung cu nhung gia da gom goi dich vu (vd 2.000-2.500 USD thay vi
// 1.200-1.400 khi thue thuong). API da an can da tich khoi tim kiem thuong (_GetApartments); chi lay duoc theo danh sach ID qua
// Apartment/_GetApartmentInputDto (endpoint cua trang yeu thich, tra ca can da tich kem isOurApartment / isOurProject).
// Chua co API "liet ke can da tich" -> o nen quet ID 1..(ID lon nhat + MARGIN), CHUNK ID / lan goi (~40 lan, ~10 s), moi PP_OURS_TTL
// phut (mac dinh 10), luu data/our-units.json. Cung lan quet lay luon du an da tich (isOurProject tren moi dong) -> tich / bo tich
// du an cung hien sau <= 10 phut, khong phai cho chi muc 60 phut. Khoang gia = tu cac can hien tren trang (khong dung Project.MinPrice).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ADMIN, rangeArea, roomsUnknown } from './util.mjs';
import { index, compact, projectPath, districtName, unitType } from './apt-index.mjs';
import { isResting } from './resting.mjs';
import { setListed } from './api-gone.mjs';
import { unitView } from './finder-query.mjs';
import { latinName } from './seo-auto.mjs';

/** Thu tu uu tien khi hien (Loi, 8/12/2026) + ten VI/JA cho cau gioi thieu. Du an khac xep sau theo so can.
 *  Danh sach nay KHONG quyet dinh du an nao len trang - nut tich o Admin quyet dinh. */
const KNOWN = [
  { pid: 1, vi: 'Vinhomes Metropolis', ja: 'ビンホームズ・メトロポリス' },
  { pid: 82, vi: 'Starlake Tây Hồ Tây', ja: 'スターレイク・タイホータイ' },
  { pid: 3, vi: 'Times City', ja: 'タイムズシティ' },
  { pid: 15, vi: 'Ciputra', ja: 'シプチャー' },
  { pid: 32, vi: 'Indochina Plaza', ja: 'インドシナプラザ' },
];
const rank = (pid) => { const i = KNOWN.findIndex((k) => k.pid === pid); return i < 0 ? 999 : i; };

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'our-units.json');
const TTL = Number(process.env.PP_OURS_TTL || 10) * 60_000;
const CHUNK = 200;  // Admin tra trang loi khi URL qua dai (~300 ID)
const MARGIN = 500; // quet them tren ID lon nhat da biet: can moi tao
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36 PropertyPlusRedesign';

let state = null;   // { at, units: { [id]: can gon (nhu chi muc) }, pids: [du an da tich] }
let running = null;

function load() {
  try {
    const j = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    // Bo file kieu cu (8/12: { units: { id: { n, at } } } = so dich vu Include)
    // Ban 10/12 sang chua co pids -> quet lai ngay
    if (j && j.units && Object.values(j.units).every((u) => u && u.id)) return { at: Array.isArray(j.pids) ? Number(j.at) || 0 : 0, units: j.units, pids: j.pids || [] };
  } catch { /* chua co */ }
  return { at: 0, units: {}, pids: [] };
}
function save() {
  try { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(state)); } catch (e) { console.warn('[ours] save', e.message); }
}

async function byIds(ids) {
  const r = await fetch(`${ADMIN}/en/Apartment/_GetApartmentInputDto?inputstring=${ids.join(',')}`, {
    method: 'POST', headers: { Accept: 'application/json', 'User-Agent': UA }, signal: AbortSignal.timeout(30000),
  });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json();
  if (!Array.isArray(j?.result?.listApartments)) throw new Error('khong co listApartments');
  return j.result.listApartments;
}

/** Quet lai o nen khi het han (khong chan trang). */
export function refreshOurUnits() {
  if (running) return running;
  if (!state) state = load();
  if (Date.now() - state.at < TTL) return Promise.resolve();
  const s = index();
  if (!s) return Promise.resolve();
  let top = 0;
  for (const x of s.items) if (x.id > top) top = x.id;
  for (const k of Object.keys(state.units)) if (Number(k) > top) top = Number(k);
  top += MARGIN;
  const chunks = [];
  for (let a = 1; a <= top; a += CHUNK) chunks.push(Array.from({ length: Math.min(CHUNK, top - a + 1) }, (_, i) => a + i));
  running = (async () => {
    const t0 = Date.now();
    const found = {};
    const pids = new Set();
    const failed = [];
    let next = 0;
    const worker = async () => {
      while (next < chunks.length) {
        const c = chunks[next++];
        if (failed.length >= 3) { failed.push(c); continue; } // Admin dang loi (23/12/2026): thoi goi, giu can cu, quet lai sau
        let rows = null;
        for (let a = 0; a < 2 && !rows; a++) { try { rows = await byIds(c); } catch { await new Promise((r) => setTimeout(r, 1000)); } }
        if (rows && !rows.length && c.some((id) => state.units[id])) rows = null; // 24/12/2026: khoi co can da biet ma tra rong = Admin loi
        if (!rows) { failed.push(c); continue; }
        for (const o of rows) {
          if (Number(o.apartmentType) === 3) continue;
          if (o.isOurProject && Number(o.projectId)) pids.add(Number(o.projectId));
          if (!o.isOurApartment) continue;
          const x = compact(o, 0);
          if (x.id) found[x.id] = x;
        }
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    // Khoi nao loi thi giu can cu trong khoi do (Admin cham khong lam trang mat can), quet lai sau 5 phut
    for (const c of failed) for (const id of c) if (state.units[id] && !found[id]) found[id] = state.units[id];
    if (failed.length) for (const p of state.pids || []) pids.add(p);
    state = { at: failed.length ? Date.now() - TTL + 2 * 60_000 : Date.now(), units: found, pids: [...pids] };
    save();
    console.log(`[ours] ${Object.keys(found).length} can + ${pids.size} du an da tich, ${chunks.length} lan goi${failed.length ? `, ${failed.length} loi` : ''}, ${Math.round((Date.now() - t0) / 1000)}s`);
  })().catch((e) => console.warn('[ours] refresh', e.message)).finally(() => { running = null; });
  return running;
}

const span = (arr) => { const v = arr.filter((x) => x > 0); return v.length ? [Math.min(...v), Math.max(...v)] : null; };
const roomsOf = (list) => { const m = new Map(); list.filter((x) => !roomsUnknown(x)).forEach((x) => m.set(x.beds || 0, (m.get(x.beds || 0) || 0) + 1)); return [...m].sort((a, b) => a[0] - b[0]).map(([beds, n]) => ({ beds, n })); };
const typeOf = (list) => { const c = {}; list.forEach((x) => { if (x.type) c[x.type] = (c[x.type] || 0) + 1; }); const k = Object.keys(c).sort((a, b) => c[b] - c[a])[0]; return k ? Number(k) : 0; };

/** Can mau them cho du an da tich (khi can da tich < 3): can dat nhat cua tung loai phong, nhieu phong ngu truoc. */
function samples(rest, k) {
  const out = [];
  for (const beds of [...new Set(rest.map((x) => x.beds || 0))].sort((a, b) => b - a)) {
    if (out.length >= k) break;
    const c = rest.filter((x) => (x.beds || 0) === beds && x.price).sort((a, b) => b.price - a.price)[0];
    if (c) out.push(c);
  }
  return out;
}

/** Ten du an cho cau gioi thieu: VI/JA dung ten quen thuoc neu co, con lai ten API. */
export function ourNames(projects, lang) {
  return projects.map((g) => KNOWN.find((k) => k.pid === g.pid)?.[lang] || g.name);
}

// Tap du lieu chung: can da tich, du an da tich, chi muc
function groups() {
  if (!state) state = load();
  const s = index();
  refreshOurUnits();
  const all = s ? s.items : [];
  const ticked = Object.values(state.units);
  const tickedIds = new Set(ticked.map((x) => x.id));
  // Du an da tich: lay tu lan quet (moi 10 phut); chua quet xong lan nao thi tam lay theo chi muc
  const ourPids = new Set(state.at ? state.pids : [...all, ...ticked].filter((x) => x.ourP && x.pid).map((x) => x.pid));
  const pids = new Set([...ticked.map((x) => x.pid).filter(Boolean), ...ourPids]);
  return { all, ticked, tickedIds, ourPids, pids };
}
/** Can "cua chung toi" cua 1 du an: can da tich (dat truoc) + ca can thuong neu du an duoc tich. */
function listOf(G, pid) {
  const mine = G.ticked.filter((x) => x.pid === pid).sort((a, b) => b.price - a.price)
    .map((x) => (isResting(pid) ? x : { ...x, type: unitType(x.id, pid) })); // viec 64: loai trong lan quet nay luon la 1; toa doi chung doi tu 21/01/2027
  const whole = G.ourPids.has(pid);
  const rest = whole ? G.all.filter((x) => x.pid === pid && !G.tickedIds.has(x.id)) : [];
  return { mine, rest, whole };
}
/** Trang du an che do "Du an cua chung toi" (?pp=1): chi cac can tren. null = du an khong co tren trang. */
export function ourProjectUnits(pid, lang) {
  const G = groups();
  if (!G.pids.has(pid)) return null;
  const { mine, rest, whole } = listOf(G, pid);
  return { whole, units: [...mine, ...rest].map((x) => ({ ...unitView(x, lang), pp: G.tickedIds.has(x.id) })) };
}
/** Can da tich (ban gon nhu chi muc) - trang chi tiet can dung khi can khong con trong chi muc. */
export function ourUnit(id) {
  if (!state) state = load();
  return state.units[id] || null;
}
setListed((unit, id) => (unit && ourUnit(id) ? true : null)); // can da tich khong nam trong chi muc nhung van co trang
/** Duong dan trang du an o che do "Du an cua chung toi". */
export const ourProjectPath = (it, lang) => { const p = projectPath(it, lang); return p ? `${p}?pp=1` : ''; };

/**
 * Du lieu cho trang: du an (ten, quan, anh, so can, khoang gia, loai phong, can hien tren the, toa do, duong dan)
 * + tong (so can, gia thap nhat / cao nhat). Can da tich co pp: true (nhan "PP", xep truoc).
 */
export function ourData(lang) {
  const G = groups();
  const projects = [...G.pids].map((pid) => {
    const { mine, rest, whole } = listOf(G, pid);
    const list = [...mine, ...rest];
    const first = list.find((x) => x.photo) || list[0];
    if (!first) return null;
    const geo = list.find((x) => x.lat && x.lng);
    const lo = list.map((x) => x.price).filter(Boolean), hi = list.map((x) => x.priceTo || x.price).filter(Boolean);
    const shownUnits = [...mine, ...samples(rest, 3 - mine.length)];
    const name = latinName(first.project, lang); // EN / JA khong dau (viec 46)
    return {
      pid, whole, name, project: name, n: list.length, pp: mine.length,
      district: first.dslug ? districtName(first.dslug, lang, first.dname) : '', dslug: first.dslug || '',
      photo: first.photo || '', photoSmall: first.photoSmall || first.photo || '', photoBeds: first.beds, photoArea: first.area, lat: geo?.lat || 0, lng: geo?.lng || 0,
      // Trang du an che do ?pp=1: thong tin du an + chi cac can cua chung toi (trang du an thuong khong co can da tich)
      path: ourProjectPath(first, lang),
      min: lo.length ? Math.min(...lo) : 0, max: hi.length ? Math.max(...hi) : 0,
      rooms: roomsOf(list), type: typeOf(list),
      units: shownUnits.map((x) => ({ ...unitView(x, lang), pp: G.tickedIds.has(x.id) })),
      b: span(list.map((x) => x.beds)), a: span(list.map((x) => rangeArea(x.area))),
    };
  }).filter(Boolean).sort((a, b) => rank(a.pid) - rank(b.pid) || b.pp - a.pp || b.n - a.n);
  const withPrice = projects.filter((x) => x.min);
  return {
    projects, ticked: G.ticked.length,
    total: projects.reduce((n, x) => n + x.n, 0),
    min: withPrice.length ? Math.min(...withPrice.map((x) => x.min)) : 0,
    max: withPrice.length ? Math.max(...withPrice.map((x) => x.max)) : 0,
  };
}
