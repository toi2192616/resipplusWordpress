// Goi Admin khi Admin cham / treo (23/12/2026). Sang 23/12 admin.propertyplus.com.vn treo: web khach van 200 va hien ban luu cu, nhung moi luot
// goi API cho het 15 - 25 giay roi moi lay ban luu -> /vi 12 - 15 giay, trang toa nha va blog 30 giay. Luat o day (api.mjs, sitemap.mjs dung chung):
//  1. CO ban luu (ke ca ban luu "khong ton tai" = null): cho toi da WAIT_MS roi tra ban luu; luot goi van chay nen va cap nhat bo nho khi xong.
//     Da co mot luot bi cho qua WAIT_MS ma Admin chua tra loi gi (slow) -> cac luot sau khong cho nua, de trang goi nhieu API khong cong don.
//     Luc do toi da BG_MAX luot goi cung luc, khong don them vao may chu dang yeu.
//  2. FAIL_LIMIT dia chi KHAC NHAU lien tiep khong tra loi -> coi la Admin dung: nghi REST_MS, tra ban luu ngay va khong goi. Het nghi cho 1 luot tham do;
//     tra loi duoc -> chay lai binh thuong, van loi -> nghi tiep. (Dem dia chi khac nhau: mot URL hong khong lam ca site ngung goi API.)
//     26/12/2026: dem ca luot dang cho ma con duoi NEAR_MS la het gio. Cac luot goi cung luc het gio lech nhau vai ms (luc khoi dong 3 - 17 ms):
//     khach vao dung khe do truoc day phai cho them mot luot day du, 15 giay.
//  3. KHONG co ban luu: cho nhu cu, loi -> undefined (trang tra 503 + Retry-After). Khong bao gio doi thanh null: null = khong ton tai = 404,
//     Google se bo trang. Admin dang dung -> undefined ngay (luot tham do cho toi da WAIT_MS).
// "Khong tra loi" = qua gio, dut ket noi, 502 / 503 / 504. Ma khac (ke ca 500) = Admin con song, tra nhanh nen khong lam trang cham.
import { refused } from './api-gone.mjs';
const num = (v, d) => (v !== undefined && v !== '' && Number(v) >= 0 ? Number(v) : d);
export const WAIT_MS = num(process.env.PP_API_WAIT_MS, 1500);
export const REST_MS = num(process.env.PP_API_REST_MS, 30000);
// Chi co ban luu tren dia (disk-copy.mjs; web vua khoi dong lai): cho lau hon han de Admin chi hoi cham thi van lay du lieu moi, roi moi dung ban do.
export const DISK_MS = num(process.env.PP_API_DISK_MS, 5000);
const FAIL_LIMIT = 3, BG_MAX = 4, RENEW_MAX = 2, NEAR_MS = 1000;

const inflight = new Map(); // key -> { p: Promise (khong bao gio reject; tu xoa khi xong), end: luc het gio, theo performance.now() de khong phu thuoc dong ho may }
const failing = new Set();  // cac dia chi khong tra loi, ke tu lan cuoi Admin tra loi
// slow = moc cho (ms) da bi vuot ma Admin chua tra loi gi; 0 = binh thuong
let slow = 0, probing = false, restUntil = 0, downSince = 0, lastOk = 0, lastFail = 0, lastError = '';

const down = () => failing.size >= FAIL_LIMIT;

function answered() {
  if (downSince) console.warn(`[api] Admin tra loi lai sau ${Math.round((Date.now() - downSince) / 1000)} giay`);
  failing.clear(); slow = 0; restUntil = 0; downSince = 0; lastOk = Date.now();
}
function noAnswer(key, e, probe) {
  const was = down();
  failing.add(key); lastFail = Date.now();
  for (const [k, x] of inflight) if (x.end - performance.now() < NEAR_MS) failing.add(k); // tra loi kip thi answered() xoa het
  lastError = e?.name === 'AbortError' || e?.name === 'TimeoutError' ? 'timeout' : String(e?.cause?.code || e?.message || e).slice(0, 80);
  if (!was && down()) { downSince = Date.now(); console.warn(`[api] Admin khong tra loi (${lastError}): dung ban luu, ${REST_MS / 1000} giay tham do 1 lan`); }
  if (down() && (!was || probe)) restUntil = Date.now() + REST_MS;
}

/** Doc phan hoi cua Admin: 502 / 503 / 504 = khong tra loi; ma loi khac = co tra loi. Nem Error khi !ok. */
export function checkStatus(r) {
  if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { answered: ![502, 503, 504].includes(r.status) });
}

function short(p, old, always = false, ms = WAIT_MS) {
  if (slow && slow >= ms && !always) return old;
  let timer;
  const late = new Promise((done) => { timer = setTimeout(() => { slow = Math.max(slow, ms, 1); done(old); }, ms); });
  return Promise.race([p, late]).finally(() => clearTimeout(timer));
}

/**
 * hit: { v } = ban luu het han, undefined = khong co. load(): goi Admin + luu bo nho, tra gia tri moi, nem Error khi loi.
 * Tra gia tri moi, hoac hit.v, hoac undefined (loi tam thoi, khong co ban luu). Khong nem loi, khong bo sot rejection cua luot chay nen.
 * onDisk = khong co hit nhung co ban luu tren dia: cho toi da DISK_MS roi tra undefined de noi goi lay ban do.
 * limit = load() tu cat sau bao nhieu ms.
 */
export async function guarded(key, hit, load, onDisk = false, limit = Infinity) {
  const brief = (p) => (hit ? short(p, hit.v) : down() ? short(p, undefined, true) : onDisk ? short(p, undefined, false, DISK_MS) : p);
  const cur = inflight.get(key);
  if (cur) return brief(cur.p);
  const probe = down();
  if (probe && (probing || Date.now() < restUntil)) return hit?.v;
  if ((hit ? slow : onDisk && slow >= DISK_MS) && inflight.size >= BG_MAX) return hit?.v;
  return brief(start(key, hit, load, limit, probe));
}
function start(key, hit, load, limit, probe = false) {
  if (probe) probing = true;
  const p = (async () => {
    try { const v = await load(); answered(); return v; } catch (e) {
      if (e?.answered || e instanceof SyntaxError) answered(); else noAnswer(key, e, probe);
      if (!hit) console.warn('[api] fail', key.slice(0, 160), e?.message);
      return hit?.v;
    } finally { if (probe) probing = false; inflight.delete(key); }
  })();
  inflight.set(key, { p, end: performance.now() + limit });
  return p;
}

/** Admin dang tra loi binh thuong (state 'ok' o /healthz). */
export const healthy = () => !slow && !failing.size && !refused();
let renewing = 0;
/**
 * Khach da nhan ban luu (api-early.mjs), hoi Admin o nen. Toi da RENEW_MAX luot cung luc, thua thi bo: luot xem sau hoi lai.
 * true = vua goi, null = dia chi nay dang duoc goi san, false = bo. Qua WAIT_MS chua tra loi thi van tinh la Admin cham, nhu luot co khach doi.
 */
export function renew(key, hit, load, limit = Infinity) {
  if (inflight.has(key)) return null;
  if (renewing >= RENEW_MAX) return false;
  renewing++;
  const p = start(key, hit, load, limit).finally(() => { renewing--; });
  short(p, null, true);
  return true;
}

/** Cho /healthz: ok = tra loi binh thuong, slow = dang cho tra loi, down = dang nghi / tham do, refused = bao "khong ton tai" hang loat (api-gone.mjs). */
export const apiState = () => {
  const iso = (t) => (t ? new Date(t).toISOString() : null);
  return { state: healthy() ? 'ok' : down() ? 'down' : refused() ? 'refused' : 'slow', refused: refused(), downSince: iso(downSince), lastOk: iso(lastOk), lastFail: iso(lastFail), lastError: lastError || null, inflight: inflight.size };
};
