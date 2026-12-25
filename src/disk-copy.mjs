// Ban luu tren dia cua cac phan hoi API quan trong (23/12/2026). Sang 23/12 web khoi dong lai dung luc Admin hong: bo nho trong nen ba trang Ha Noi
// ra tieu de mac dinh, khong bai viet, du ban tot vua co vai phut truoc.
//  - Luu: trang chu, menu, chan trang, bang chuyen huong, trang tinh, trang quan / loai can, chi tiet toa nha, bai blog, trang dau danh sach blog;
//    du ba ngon ngu. KHONG luu: chi tiet can (hay ngung dang), danh sach loc, moi luot POST. Truong "user" (menu) bi bo truoc khi ghi.
//  - Dung khi bo nho khong co ban luu (api.mjs call): Admin loi, hoac Admin khoe ma ban tren dia con moi (api-early.mjs, 25/12/2026).
//  - Trang bi go -> xoa ban tren dia (api.mjs, sau khi api-gone.mjs xac nhan khong phai loi hang loat).
//  - Ghi gop o nen, tung tep mot; loi doc / ghi khong bao gio lam hong trang. Tep hong = coi nhu khong co.
// data/api-copy/<sha1>.gz: thu muc server tu ghi, nam trong .gitignore, khong vao goi publish. Xoa ca thu muc luc nao cung duoc.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const gzip = promisify(zlib.gzip), gunzip = promisify(zlib.gunzip);
const DIR = process.env.PP_COPY_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'api-copy');
const MAX = (process.env.PP_COPY_MB ? Math.max(0, Number(process.env.PP_COPY_MB) || 0) : 60) * 1048576;
const AGE_MS = 14 * 24 * 3600_000, SAME_MS = 24 * 3600_000, TOUCH_MS = 3600_000; // noi dung khong doi: qua TOUCH_MS chi sua gio cua tep (tuoi = lan cuoi Admin tra dung ban nay), qua SAME_MS ghi lai
const GROUP_MS = Number(process.env.PP_COPY_WAIT_MS || 2000), QUEUE_MAX = 200;
// node --test dung du lieu gia: khong duoc ghi / xoa trong data/ that, tru khi phep thu tu chi thu muc rieng.
const OFF = !MAX || (!!process.env.NODE_TEST_CONTEXT && !process.env.PP_COPY_DIR);

const lists = (r) => !!r && Object.values(r).some((x) => Array.isArray(x) && x.length);
// loai API -> [khoa rieng cua dia chi (null = khong luu), co ban ghi that khong, luon ton tai (khong bao gio coi la bi go)]
const KINDS = {
  'home/getindex': [() => '', lists, true],
  'home/headerinvokeasync': [() => '', lists, true],
  'home/footerinvokeasync': [() => '', lists, true],
  'home/getlogurlsite': [() => '', (r) => Array.isArray(r) && r.length > 0, true],
  'reference/getindexprovince': [(q) => (q.get('alias') === 'ha-noi' ? 'ha-noi' : null), (r) => !!r?.dataSelected, true],
  'reference/getindex': [(q) => (q.get('province') === 'ha-noi' && q.get('alias') ? q.get('alias').normalize('NFC').trim().toLowerCase() : null), (r) => !!r?.dataSelected, false],
  'project/detail': [(q) => q.get('id'), (r) => !!r?.projectDetail?.projectId, false],
  'project/_project': [(q) => q.get('id'), (r) => !!r?.projectId, false],
  'blogs/getindex': [(q) => (!q.get('catalogid') && q.get('page') === '1' ? '' : null), (r) => !!r?.listBlog?.length, true],
  'blogs/getdetail': [(q) => q.get('id'), (r, all) => !!r?.data && !all.isRedirect, false], // API bo qua alias: mot ban cho moi alias
};
/** { name, good, always } hoac null = dia chi nay khong luu. */
function slot(url) {
  let u; try { u = new URL(url); } catch { return null; }
  const m = /^(.*?)\/(?:(vi|en|ja)\/)?([^/]+\/[^/]+)$/i.exec(u.pathname), k = m && KINDS[m[3].toLowerCase()];
  const id = k ? k[0](u.searchParams) : null;
  if (id === null) return null;
  return { name: crypto.createHash('sha1').update([u.origin + m[1], (m[2] || '').toLowerCase(), m[3].toLowerCase(), id].join('|')).digest('hex'), good: k[1], always: k[2] };
}

const file = (name) => path.join(DIR, name + '.gz');
const queue = new Map(); // name -> noi dung cho ghi | null = cho xoa
let index = null;        // name -> { n: byte tren dia, t: luc ghi, h: ma noi dung ('' = chua biet, sau khi khoi dong lai) }
let timer = null, busy = false, used = 0, lastUsed = 0, error = '';

const fail = (e) => { const s = String(e?.code || e?.message || e).slice(0, 80); if (s !== error) console.warn('[disk-copy]', s); error = s; };
function load() {
  if (index) return index;
  index = new Map();
  let names = []; try { names = fs.readdirSync(DIR); } catch { return index; } // chua co thu muc
  for (const f of names) {
    try {
      const s = fs.statSync(path.join(DIR, f));
      if (/^[0-9a-f]{40}\.gz$/.test(f)) index.set(f.slice(0, 40), { n: s.size, t: s.mtimeMs, h: '' });
      else if (f.endsWith('.tmp') && Date.now() - s.mtimeMs > 3600_000) fs.unlinkSync(path.join(DIR, f)); // ghi do dang tu lan chay truoc
    } catch { /* bo qua tep nay */ }
  }
  prune();
  return index;
}
function prune() {
  let sum = 0; for (const x of index.values()) sum += x.n;
  for (const [name, x] of [...index].sort((a, b) => a[1].t - b[1].t)) {
    if (sum <= MAX && Date.now() - x.t <= AGE_MS) break;
    sum -= x.n; push(name, null);
  }
}
function push(name, body) {
  if (body === null) index.delete(name);
  else if (queue.size >= QUEUE_MAX && !queue.has(name)) return; // dia cham: bo luot nay, lan lam moi sau ghi lai
  queue.set(name, body);
  if (!timer && !busy) timer = setTimeout(run, GROUP_MS);
}
async function run() {
  timer = null; busy = true;
  while (queue.size) { const [name, body] = queue.entries().next().value; queue.delete(name); await one(name, body).catch(fail); }
  busy = false;
  prune();
}
async function one(name, body) {
  if (body === null) {
    try { await fs.promises.unlink(file(name)); } catch (e) {
      if (e.code === 'ENOENT') return;
      setTimeout(() => { if (!index.has(name) && !queue.has(name)) push(name, null); }, 60_000).unref(); // tep dang bi giu: thu lai, dung de no song lai
      throw e;
    }
    return;
  }
  const gz = await gzip(Buffer.from(body));
  if (gz.length > MAX / 8) return;
  const tmp = `${file(name)}.${process.pid}.tmp`;
  try {
    await fs.promises.mkdir(DIR, { recursive: true });
    await fs.promises.writeFile(tmp, gz);
    if (queue.get(name) === null) throw Object.assign(new Error('da go'), { gone: true }); // bi go trong luc dang ghi
    await fs.promises.rename(tmp, file(name));
  } catch (e) { await fs.promises.unlink(tmp).catch(() => {}); if (e.gone) return; throw e; }
  if (queue.get(name) !== null) index.set(name, { n: gz.length, t: Date.now(), h: hash(body) });
  error = '';
}
const hash = (s) => crypto.createHash('sha1').update(s).digest('base64');

/** Admin vua tra 200: v = da phan tich, text = nguyen van (da bo icon). Co ban ghi that -> ghi; ban ghi rong = trang 404 -> xoa ban cu. */
export function keepCopy(url, v, text) {
  const s = OFF ? null : slot(url);
  if (!s) return;
  if (!s.good(v?.result, v)) { if (!s.always) dropCopy(url); return; }
  const body = v.result.user ? JSON.stringify({ ...v, result: { ...v.result, user: null } }) : text;
  const old = load().get(s.name);
  if (old && !queue.has(s.name) && Date.now() - old.t < SAME_MS && old.h === hash(body) && fs.existsSync(file(s.name))) { // existsSync: co nguoi xoa thu muc luc web dang chay
    if (Date.now() - old.t > TOUCH_MS) { old.t = Date.now(); fs.promises.utimes(file(s.name), old.t / 1000, old.t / 1000).catch(() => {}); }
    return;
  }
  push(s.name, body);
}
/** Trang da bi go: xoa ban tren dia (menu, trang chu, trang tinh... khong the bi go -> giu). */
export function dropCopy(url) {
  const s = OFF ? null : slot(url);
  if (s && !s.always && (load().has(s.name) || queue.get(s.name))) push(s.name, null);
}
export function hasCopy(url) {
  const s = OFF ? null : slot(url), x = s && load().get(s.name);
  return !!s && (typeof queue.get(s.name) === 'string' || (!!x && Date.now() - x.t <= AGE_MS));
}
/** Luc ghi ban luu (ms), 0 = khong co. */
export function copyTime(url) {
  const s = OFF ? null : slot(url);
  return !s || !hasCopy(url) ? 0 : typeof queue.get(s.name) === 'string' ? Date.now() : load().get(s.name).t;
}
/** Hai dia chi dung chung mot ban luu? */
export const sameCopy = (a, b) => { const x = slot(a); return !!x && x.name === slot(b)?.name; };
/** { v, n } hoac undefined (khong co, qua cu, hong). early = Admin khoe, tra som: khong tinh vao used. */
export async function readCopy(url, early = false) {
  if (!hasCopy(url)) return undefined;
  const s = slot(url), wait = queue.get(s.name);
  try {
    const text = typeof wait === 'string' ? wait : (await gunzip(await fs.promises.readFile(file(s.name)), { maxOutputLength: 64 * 1048576 })).toString('utf8');
    const v = JSON.parse(text);
    if (!s.good(v?.result, v)) throw new SyntaxError('khong co ban ghi');
    if (!early) { used++; lastUsed = Date.now(); }
    return { v, n: text.length };
  } catch (e) {
    fail(e);
    if (!['EMFILE', 'EBUSY', 'EPERM', 'EACCES'].includes(e?.code)) push(s.name, null); // hong that: bo tep; loi nhat thoi: giu
    return undefined;
  }
}
/** Cho /healthz: used = so lan phai lay ban tren dia ra dung vi Admin loi, tu luc khoi dong (tra som khi Admin khoe: xem early); pending = dang cho ghi / xoa. */
export function copyStats() {
  if (OFF) return null;
  let n = 0; for (const x of load().values()) n += x.n;
  return { files: index.size, mb: Math.round(n / 104857.6) / 10, maxMb: MAX / 1048576, pending: queue.size + (busy ? 1 : 0), used, lastUsed: lastUsed ? new Date(lastUsed).toISOString() : null, error: error || null };
}
