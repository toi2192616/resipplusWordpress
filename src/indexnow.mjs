// Viec 67 (Loi duyet 28/12/2026): tu bao Bing khi mot trang vua them, vua sua hoac vua bi go (IndexNow). Google khong tham gia.
// MAC DINH TAT. Chi gui khi du ca nam: PP_INDEXNOW=1, NODE_ENV=production, ten mien chinh, khong PP_NOINDEX, co PP_INDEXNOW_KEY (32 ky tu hex).
//  - Moi gio mot luot: doc cac so do trang cua chinh web, so dia chi + lastmod voi lan truoc (data/indexnow.json). Tep nao moi thay lan dau thi chi ghi moc, khong gui.
//  - Truoc khi gui, web tu mo tung trang (127.0.0.1): trang them / sua phai 200, khong noindex, canonical la chinh no. Trang roi khoi so do chi gui khi that su
//    khong con (301, 404, 410, noindex); van song thi hoi lai sau (1 gio, roi moi ngay). Luot tu mo nay cung lam moi ban luu, nen Bing toi la thay noi dung moi.
//  - Trang can ho khong co lastmod nen chi gui khi them hoac het, khong gui khi doi gia.
//  - Toi da 100 dia chi mot luot, 300 mot ngay (gio Ha Noi); phan du de luot sau.
//  - 429 (va cac ma 4xx khac): nghi 24 gio. 403, 422: tu dung han, ghi mot dong nhat ky; doi ma, hoac xoa data/indexnow.json, thi chay lai. Loi mang, 5xx: gio sau gui lai.
//  - Admin ghi lai lastmod hang loat, hoac so do bong thieu nhieu dong: khong coi la trang sua / trang go.
// Moi thu chay nen, loi nao cung khong toi trang cua khach. Ma xac nhan khong phai mat khau, nhung khong ghi vao nhat ky, /healthz hay data/.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { hanoiDay } from './resting.mjs';

const MAIN = 'https://propertyplus.com.vn', REAL = 'https://api.indexnow.org/indexnow';
// Khong co sitemap_villa: ca tep la dia chi "/villa-for-rent/..." cu, web dang 301 het sang trang can ho.
export const FILES = ['pages', 'quan', 'type', 'products', 'posts', 'units_vi', 'units_en', 'units_ja'];
export const MAX_SEND = 100, MAX_DAY = 300;
const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR;
// Qua ca so dong lan ty le = Admin ghi lai ngay hang loat / so do tai thieu, khong phai nguoi sua tung trang.
const MANY_EDIT = 150, MANY_LOST = 60, SHARE = 0.3;
const MAX_CHECK = 150;
const isLocal = (u) => { try { return ['127.0.0.1', 'localhost'].includes(new URL(u).hostname); } catch { return false; } };

/** { on, why, key, endpoint }. PP_INDEXNOW_URL chi danh cho bai thu: phai la dia chi tren may, khong thi tat. */
export function settings(env, { origin, noindex }) {
  const key = /^[0-9a-f]{32}$/i.test(env.PP_INDEXNOW_KEY || '') ? env.PP_INDEXNOW_KEY : '', to = env.PP_INDEXNOW_URL || '';
  const why = env.PP_INDEXNOW !== '1' ? 'PP_INDEXNOW chua bat' : noindex ? 'ban thu (PP_NOINDEX)' : origin !== MAIN ? 'khong phai ten mien chinh'
    : env.NODE_ENV !== 'production' ? 'khong phai may chu that' : !key ? 'thieu PP_INDEXNOW_KEY (32 ky tu hex)' : to && !isLocal(to) ? 'PP_INDEXNOW_URL chi dung khi thu tren may' : '';
  return { on: !why, why, key: noindex || origin !== MAIN ? '' : key, endpoint: to || REAL };
}

const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&amp;/g, '&');
/** So do trang -> { duong dan da ma hoa: lastmod | '' }; bo dong khong thuoc ten mien chinh. */
export function readSitemap(xml) {
  const out = {};
  for (const [b] of String(xml || '').matchAll(/<url>[\s\S]*?<\/url>/g)) {
    try {
      const u = new URL(unesc(/<loc>\s*([^<]+?)\s*<\/loc>/.exec(b)[1]));
      if (u.origin === MAIN) out[u.pathname + u.search] = (/<lastmod>\s*([^<]*?)\s*<\/lastmod>/.exec(b) || [])[1] || '';
    } catch { /* dong hong */ }
  }
  return out;
}
const same = (a, b) => { const k = (x) => { const p = new URL(x, MAIN); let s = p.origin + p.pathname; try { s = decodeURIComponent(s); } catch { /* giu nguyen */ } return s.normalize('NFC').replace(/\/$/, ''); }; try { return k(a) === k(b); } catch { return false; } };
/** Trang tra ve co dung chuan khong: 200, khong noindex (the meta lan header), canonical la chinh no. */
export function isGoodPage(p, { status, robots = '', html = '' }) {
  if (status !== 200 || /noindex/i.test(robots) || /<meta name="robots" content="[^"]*noindex/i.test(html)) return false;
  const c = /<link rel="canonical" href="([^"]+)"/i.exec(html);
  return !!c && same(unesc(c[1]), p);
}

/** Trang thai ghi o data/indexnow.json: { files: { tep: { duong dan: lastmod, dau "!" = trang khong dung chuan, khong gui } }, odd, wait: { duong dan: [loai, so lan, toi luc] }, ... } */
export function createIndexNow({ file, key, endpoint, sitemap, open, post, now = Date.now, gap = 300, log = console }) {
  const id = crypto.createHash('sha256').update(key).digest('hex').slice(0, 8);
  const read = () => { try { return JSON.parse(fs.readFileSync(file, 'utf8')) || {}; } catch { return {}; } };
  const write = (s) => { fs.writeFileSync(`${file}.tmp`, JSON.stringify(s)); fs.renameSync(`${file}.tmp`, file); };
  let brief = {};
  const note = (s) => { brief = { day: s.day, sent: s.sent || 0, last: s.last || null, ran: s.ran || 0, pause: s.pause || 0, stop: s.stop || null, waiting: Object.keys(s.wait || {}).length }; };
  const fresh = () => { const s = { files: {}, odd: {}, wait: {}, ...read() }; if (s.stop && s.stop.id !== id) delete s.stop; const d = hanoiDay(now()); if (s.day !== d) { s.day = d; s.sent = 0; } return s; };
  note(fresh());

  async function compare(s) {
    const before = Object.assign({}, ...Object.values(s.files)), quiet = new Set(), t = now();
    const queue = (p, kind) => { if (s.wait[p]?.[0] !== 'new') s.wait[p] = [kind, 0, 0]; };
    for (const name of FILES) {
      const old = s.files[name], cur = readSitemap(await sitemap(`/sitemaps/sitemap_${name}.xml`).catch(() => null)), n = Object.keys(cur).length;
      if (!n) continue;
      if (!old) { s.files[name] = cur; continue; } // lan dau: chi ghi moc
      const lost = Object.keys(old).filter((p) => !(p in cur)).length, all = Object.keys(old).length;
      if (lost > MANY_LOST && lost > all * SHARE) { // tai hong hoac chi muc can chua dung xong: giu moc cu; ca ngay van vay thi lay lam moc moi, khong gui
        s.odd[name] = (s.odd[name] || 0) + 1;
        if (s.odd[name] < 24) continue;
        for (const p in old) if (!(p in cur)) quiet.add(p);
        s.files[name] = cur; delete s.odd[name]; continue;
      }
      delete s.odd[name];
      const edited = [], next = {};
      for (const [p, mod] of Object.entries(cur)) {
        if (!(p in before)) { if (s.wait[p]) delete s.wait[p]; else queue(p, 'new'); next[p] = mod; continue; } // trang tung roi so do nhung van song: quay lai, khong gui
        const was = old[p] ?? before[p], bad = was.startsWith('!') ? '!' : '', a = Date.parse(was.slice(bad.length)), b = Date.parse(mod);
        if (b > a) edited.push(p);
        next[p] = b > a || (Number.isNaN(a) && mod) ? bad + mod : was;
      }
      if (edited.length > MANY_EDIT && edited.length > n * SHARE) log.log(`[indexnow] ${name}: ${edited.length} dong doi lastmod cung luc, chi ghi moc, khong gui`);
      else for (const p of edited) queue(p, 'edit');
      s.files[name] = next;
    }
    const after = Object.assign({}, ...Object.values(s.files));
    for (const p in before) {
      if (p in after || quiet.has(p)) continue;
      if (s.wait[p]?.[0] === 'new' || before[p].startsWith('!')) delete s.wait[p]; // chua tung gui / chua tung dung chuan: thoi
      else s.wait[p] = ['gone', 0, t];
    }
  }

  const mark = (s, p, bad) => { for (const f of Object.values(s.files)) if (p in f) f[p] = (bad ? '!' : '') + f[p].replace(/^!/, ''); };

  /** Mo tung trang dang cho, lay toi da `room` trang dung chuan. */
  async function pick(s, room) {
    const out = [], t = now(); let checked = 0, broken = 0;
    for (const [p, [kind, n, at]] of Object.entries(s.wait)) {
      if (out.length >= room || checked >= MAX_CHECK || broken >= 5) break;
      if (at > t) continue;
      if (checked++ && gap) await new Promise((r) => setTimeout(r, gap));
      let page = null; try { page = await open(p); } catch { /* khong mo duoc */ }
      if (!page || page.status >= 500 || page.status === 429) { broken++; if (n >= 24) delete s.wait[p]; else s.wait[p] = [kind, n + 1, t + HOUR - MIN]; continue; }
      broken = 0;
      const good = isGoodPage(p, page);
      if (kind === 'gone' ? !good : good) { if (kind !== 'gone') mark(s, p, false); out.push(p); }
      else if (kind === 'gone') { if (n >= 30) delete s.wait[p]; else s.wait[p] = [kind, n + 1, t + (n ? DAY : HOUR) - MIN]; } // van song: chi roi khoi so do
      else if (n >= 2) { delete s.wait[p]; mark(s, p, true); } else s.wait[p] = [kind, n + 1, t + HOUR - MIN];
    }
    return out;
  }

  let busy = false;
  async function run() {
    if (busy) return; busy = true;
    try {
      const s = fresh(), t = now();
      if (s.stop || s.pause > t) { note(s); return; }
      s.ran = t;
      await compare(s);
      const list = await pick(s, Math.min(MAX_SEND, MAX_DAY - s.sent));
      write(s); // khong ghi duoc trang thai (o dia khoa, day) thi dung o day: gui ma khong nho da gui se gui lai moi gio
      if (list.length) {
        let code = 0; try { code = await post(endpoint, { host: new URL(MAIN).host, key, keyLocation: `${MAIN}/${key}.txt`, urlList: list.map((p) => MAIN + p) }); } catch { /* loi mang: gio sau gui lai */ }
        s.last = { at: now(), code, n: list.length };
        if (code === 200 || code === 202) { s.sent += list.length; for (const p of list) delete s.wait[p]; }
        else if (code === 403 || code === 422) { s.stop = { code, at: now(), id }; log.warn(`[indexnow] may nhan tra ${code} (khong nhan ma xac nhan) -> tu tat. Kiem tra /{ma}.txt, doi ma hoac xoa data/indexnow.json de chay lai.`); }
        else if (code >= 400 && code < 500) { s.pause = now() + DAY; log.warn(`[indexnow] may nhan tra ${code} -> nghi 24 gio`); }
      }
      write(s); note(s);
    } catch (e) { log.warn('[indexnow]', e.message); } finally { busy = false; }
  }
  const stats = () => ({
    state: brief.stop ? 'stopped' : brief.pause > now() ? 'paused' : 'on', sentToday: brief.day === hanoiDay(now()) ? brief.sent : 0, waiting: brief.waiting,
    lastCode: brief.stop?.code ?? brief.last?.code ?? null, lastSentAt: brief.last ? new Date(brief.last.at).toISOString() : null, lastRunAt: brief.ran ? new Date(brief.ran).toISOString() : null,
  });
  return { run, stats, ranAt: () => brief.ran || 0 };
}

// ---- Gan vao server
let conf = null, live = null;
/** { sitemap(duong dan) -> xml | null, base: dia chi cua chinh web tren may, origin, noindex } */
export function startIndexNow({ sitemap, base, origin, noindex }, env = process.env) {
  conf = settings(env, { origin, noindex });
  if (!conf.on) return;
  const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'indexnow.json');
  const test = isLocal(conf.endpoint);
  const get = async (p) => {
    const r = await fetch(base + p, { redirect: 'manual', headers: { 'User-Agent': 'PropertyPlus-IndexNow-Check' }, signal: AbortSignal.timeout(30_000) });
    return { status: r.status, robots: r.headers.get('x-robots-tag') || '', html: await r.text() };
  };
  // Trang 200 co the la ban luu cu (src/api-early.mjs): mo lan dau de web hoi lai Admin o nen, doi, roi xet lan mo thu hai.
  const open = async (p) => { const r = await get(p); if (r.status !== 200) return r; await new Promise((ok) => setTimeout(ok, test ? 150 : 2000)); return get(p); };
  const post = async (url, body) => {
    const r = await fetch(url, { method: 'POST', redirect: 'manual', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify(body), signal: AbortSignal.timeout(20_000) });
    await r.body?.cancel().catch(() => {}); return r.status;
  };
  live = createIndexNow({ file, key: conf.key, endpoint: conf.endpoint, sitemap, open, post, gap: test ? 0 : 300 });
  // Sau khi bat 10 phut (chi muc can dung xong), va cach luot truoc du mot gio du web vua khoi dong lai.
  let next = Math.max(Date.now() + 10 * MIN, Math.min(live.ranAt(), Date.now()) + HOUR);
  setInterval(() => { if (Date.now() < next) return; next = Date.now() + HOUR; live.run(); }, test ? 100 : 30_000).unref();
}
/** Duong dan tep xac nhan ("/{ma}.txt"), '' = khong co. */
export const keyPath = () => (conf?.key ? `/${conf.key}.txt` : '');
export const keyText = () => conf?.key || '';
/** Muc indexNow trong /healthz. Khong co ma xac nhan. */
export const indexNowStats = () => (live ? live.stats() : { state: 'off', why: conf?.why || 'chua khoi dong' });
