// Viec 83 (Loi duyet 30/12/2026): ghi luot xem trang va luot lien he, gui sang man "Do khach" cua Admin Resi (POST {Admin}/Visit/SaveBatch).
// Trinh duyet (public/js/visit-log.js) bao ve /api/visit; o day kiem lai tung o, xep hang trong bo nho, 15 giay gui Admin mot lan.
// Chi chay tren web that: PP_LIVE_FORMS=1 va khong co PP_NOINDEX. Tat: PP_VISIT_LOG=0. Tat thi trang khong them mot chu nao, /api/visit tra 404.
// KHONG luu: ten, email, so dien thoai, noi dung khach viet, ma bam quang cao, nguyen chuoi ten trinh duyet (chi gui he dieu hanh, trinh duyet, so phien ban lon). IP chi gui kem luot vao tu quang cao Google.
// Loi o day khong duoc cham toi trang hay form cua khach. Khoa PP_VISIT_KEY (neu co) chi nam o dau yeu cau gui Admin: khong ra trang, /healthz, nhat ky.
import crypto from 'node:crypto';
import net from 'node:net';
import { ADMIN, esc } from './util.mjs';
import { ORIGIN, SITE_NOINDEX } from './seo.mjs';
import { asset } from './assets.mjs';
import { clientIp, crossSite, limiter } from './security.mjs';
import { UA } from './api.mjs';

export const EVERY = 15_000, BATCH = 100, KEEP = 2000, REST_MAX = 15 * 60_000;
export const MAX_BODY = 8_000;

/** { on, why }: why = ly do dang tat, hien o /healthz. */
export function settings(env, noindex = SITE_NOINDEX) {
  const why = env.PP_VISIT_LOG === '0' ? 'PP_VISIT_LOG=0' : env.PP_LIVE_FORMS !== '1' ? 'PP_LIVE_FORMS chua bat' : noindex ? 'ban thu (PP_NOINDEX)' : '';
  return { on: !why, why };
}
const S = settings(process.env);
export const visitOn = S.on;

// ---- Trang: loai + ten trang do may chu dat san, trinh duyet khong doan tu dia chi.
const KINDS = ['View', 'Phone', 'Zalo', 'Line', 'Messenger', 'Email', 'Form'], PAGES = ['Unit', 'List', 'Blog', 'Other'], DEVICES = ['Mobile', 'Tablet', 'Desktop'];
/** Cat theo do dai chuoi cua SQL Server (UTF-16), khong cat doi mot chu. */
const cut = (s, n) => { let o = ''; for (const c of s) { if (o.length + c.length > n) break; o += c; } return o.trim(); };
/** Chu hien tren man Admin: bo ky tu dieu khien va < >, gop dau cach. */
export const cleanText = (s, max) => cut(String(s ?? '').normalize('NFC').replace(/[\p{C}\u2028\u2029<>]/gu, ' ').replace(/\s+/g, ' ').trim(), max);
/** Thuoc tinh cho <body>. visit = [loai trang, ten trang]; khong co (trang loi 503, trang cam on) hoac dang tat -> ''. */
export const visitAttrs = (visit, on = visitOn) => (on && visit ? ` data-visit="${visit[0]}|${esc(cleanText(visit[1], 160))}" data-visit-js="${asset('js/visit-log.js')}"` : '');

// ---- Kiem lai goi trinh duyet gui. Sai o chinh thi bo ca goi; sai nguon thi de trong o do.
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const HOST = /^(?=.{1,80}$)[a-z0-9_](?:[a-z0-9_-]{0,61}[a-z0-9])?(?:\.[a-z0-9_](?:[a-z0-9_-]{0,61}[a-z0-9])?)+$/;
const host = (s) => { const h = String(s ?? '').trim().toLowerCase().replace(/^www\./, ''); return HOST.test(h) ? h : ''; };
const uuid = (s) => { const x = String(s ?? '').toLowerCase(); return UUID.test(x) ? x : ''; };
/** Duong dan: dung mot dau "/" o dau, khong ? #, da giai ma %, toi da 300 ky tu. */
export function cleanPath(s) {
  let p = String(s ?? '').split(/[?#]/)[0];
  if (!p.startsWith('/')) return '';
  try { p = decodeURIComponent(p); } catch { /* giu nguyen */ }
  p = p.split(/[?#]/)[0].replace(/[\p{C}\u2028\u2029<>"\\\s]/gu, '').replace(/^\/+/, '/');
  return cut(p.normalize('NFC'), 300);
}
/** utm co the bi nguoi gui thu nhet email khach vao: co @ thi bo. */
const utm = (s) => (String(s ?? '').includes('@') ? '' : cleanText(s, 60));
const stamp = (ms) => new Date(ms).toISOString().replace(/\.\d+Z$/, 'Z');

/** Goi trinh duyet { k: ['View', 'Phone'], c, v, p, n: 'Unit|Ten', l, ref, us, um, uc, ad, d } -> cac dong theo bang "Goi du lieu"; sai -> []. */
export function rowsOf(raw, { ip = '', b = '', now = Date.now(), id = crypto.randomUUID } = {}) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || !Array.isArray(raw.k)) return [];
  const ks = [...new Set(raw.k)].slice(0, 2).filter((k) => KINDS.includes(k)), c = uuid(raw.c), v = uuid(raw.v), p = cleanPath(raw.p);
  const s = String(raw.n ?? ''), i = s.indexOf('|'), pk = s.slice(0, Math.max(0, i));
  if (!ks.length || !c || !v || !p || !PAGES.includes(pk) || !['vi', 'en', 'ja'].includes(raw.l)) return [];
  const ad = raw.ad === 1 || raw.ad === true, from = net.isIP(ip) ? ip.slice(0, 45) : '';
  const base = {
    c, v, p, pk, n: cleanText(s.slice(i + 1), 160), l: raw.l, ref: host(raw.ref),
    us: utm(raw.us), um: utm(raw.um), uc: utm(raw.uc), ad, d: DEVICES.includes(raw.d) ? raw.d : 'Desktop', b, ...(ad && from ? { ip: from } : {}),
  };
  // Gio lay cua may chu (dong ho may khach hay sai). Goi co nhieu dong (View + bam lien he): dong truoc som hon 1 giay de giu dung thu tu.
  return ks.map((k, j) => ({ id: id(), t: stamp(now - (ks.length - 1 - j) * 1000), k, ...base }));
}

// May tu dong nhan ra qua ten trinh duyet. "CUBOT" la hang dien thoai, khong phai may.
const BOT = /(?<!cu)bot(?:\b|[\/_-])|crawl|spider|slurp|headless|lighthouse|page ?speed|inspectiontool|googleother|google-(?:extended|read|safety)|mediapartners|bingpreview|facebookexternalhit|meta-external|(?:chatgpt|claude|perplexity|mistralai)-user|gtmetrix|pingdom|uptime|monitor|phantomjs|puppeteer|playwright|selenium|prerender|scrap|archiver|validator|curl|wget|python|java\/|go-http|okhttp|axios|node-fetch|undici|postman/i;
export const isBot = (ua) => { const s = String(ua || ''); return s.length < 20 || BOT.test(s); };

// O "b": he dieu hanh + trinh duyet, chi so phien ban lon, de sau nay loc nhom may tu dong. Phan nao khong nhan ra thi bo phan do.
const WIN = { '10.0': '10', '6.3': '8', '6.2': '8', '6.1': '7', '6.0': 'Vista' };
const OS = [['iPhone', /\biP(?:hone|od)\b(?:.*? OS (\d+))?/], ['iPad', /\biPad\b(?:.*? OS (\d+))?/], ['Android', /\bAndroid(?: (\d+))?/], ['Windows', /\bWindows NT (\d+\.\d+)/], ['ChromeOS', /\bCrOS\b/], ['macOS', /\bMacintosh\b(?:.*? Mac OS X (\d+))?/], ['Linux', /\bLinux\b/]];
// Thu tu: trinh duyet trong ung dung, trinh duyet dung nhan Chrome, roi moi toi Chrome va Safari.
const BROWSERS = [['Facebook', /\bFBAV\/(\d+)/], ['Instagram', /\bInstagram (\d+)/], ['Zalo', /\bZalo\b/], ['LINE', /\bLine\/(\d+)/], ['TikTok', /\b(?:musical_ly|trill|BytedanceWebview)/], ['Google App', /\bGSA\/(\d+)/],
  ['Edge', /\bEdg(?:e|A|iOS)?\/(\d+)/], ['Opera', /\b(?:OPR|OPT|OPiOS)\/(\d+)/], ['Samsung Internet', /\bSamsungBrowser\/(\d+)/], ['Coc Coc', /\bcoc_coc_browser\/(\d+)/], ['UC', /\bUCBrowser\/(\d+)/], ['Yandex', /\bYaBrowser\/(\d+)/],
  ['Firefox', /\b(?:Firefox|FxiOS)\/(\d+)/], ['Chrome', /\b(?:Chrome|CriOS)\/(\d+)/], ['Safari', /\bVersion\/(\d+)[\d.]* .*\bSafari\//]];
export function agentOf(ua) {
  const s = String(ua || '').slice(0, 1000), pick = (list) => { for (const [name, re] of list) { const m = re.exec(s); if (m) return [name, name === 'Windows' ? WIN[m[1]] : m[1]?.slice(0, 4)]; } return []; };
  return [...pick(OS), ...pick(BROWSERS)].filter(Boolean).join(' ').slice(0, 40);
}

/** Yeu cau den tu chinh trang cua web? Trinh duyet moi: Sec-Fetch-Site; trinh duyet cu: Origin. */
export function fromOwnPage(req, origin = ORIGIN) {
  if (crossSite(req)) return false;
  const o = String(req.headers.origin || '');
  if (!o) return true;
  try { return o === origin || new URL(o).host === String(req.headers.host || '').toLowerCase(); } catch { return false; }
}

// ---- Hang doi. post(rows) -> true khi Admin tra {"ok":true}.
export function createQueue({ post, now = Date.now, every = EVERY, keep = KEEP, log = console }) {
  let q = [], busy = false, fails = 0, rest = 0, sent = 0, dropped = 0, lastOk = 0;
  const trim = () => { if (q.length > keep) { dropped += q.length - keep; q = q.slice(-keep); } };
  return {
    add(rows) { q.push(...rows); trim(); },
    async flush() {
      if (busy || !q.length || now() < rest) return;
      busy = true;
      const part = q.slice(0, BATCH);
      let ok = false;
      try { ok = await post(part); } catch { /* Admin cham hoac loi mang */ }
      if (ok) {
        const done = new Set(part);
        q = q.filter((r) => !done.has(r)); // hang co the da bo bot dong cu trong luc cho
        sent += part.length; lastOk = now();
        if (fails) log.log(`[visit] Admin nhan lai, con ${q.length} dong cho`);
        fails = 0; rest = 0;
      } else {
        fails++;
        rest = now() + Math.min(REST_MAX, every * 2 ** Math.min(fails, 10)); // 30 giay, 1, 2, 4, 8, roi moi 15 phut
        if (fails === 1) log.warn('[visit] Admin chua nhan (cham, loi hoac chua chay .sql), giu lai va thu thua dan');
      }
      busy = false;
    },
    stats: () => ({ state: fails ? 'retrying' : 'on', waiting: q.length, sent, dropped, lastOk: lastOk ? new Date(lastOk).toISOString() : null }),
  };
}

const KEY = String(process.env.PP_VISIT_KEY || '').trim();
async function toAdmin(rows) {
  const r = await fetch(`${ADMIN}/Visit/SaveBatch`, {
    method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(10_000),
    headers: { 'Content-Type': 'application/json; charset=utf-8', Accept: 'application/json', 'User-Agent': UA, ...(KEY ? { 'X-Visit-Key': KEY } : {}) },
    body: JSON.stringify({ rows }),
  });
  const body = await r.text();
  return r.status === 200 && JSON.parse(body)?.ok === true;
}

const queue = createQueue({ post: toAdmin });
// 120 goi / phut / IP: ca van phong chung mot IP van du, may ban lien tuc thi bi chan.
const tooMany = visitOn ? limiter(Math.max(1, Number(process.env.PP_VISIT_LIMIT) || 120), 60_000) : () => true;
/** Goi nhan o /api/visit (body = chuoi JSON). Khong bao gio nem loi, khong cho Admin. */
export function takeVisit(req, body) {
  try {
    const ip = clientIp(req).replace(/^::ffff:(?=\d+\.)/i, ''); // IPv4 di qua cong IPv6
    if (isBot(req.headers['user-agent']) || tooMany(ip)) return 0;
    const rows = rowsOf(JSON.parse(body), { ip, b: agentOf(req.headers['user-agent']) });
    queue.add(rows);
    return rows.length;
  } catch { return 0; }
}
export const visitStats = () => (S.on ? queue.stats() : { state: 'off', why: S.why });
/** Goi khi server da nghe. PP_VISIT_MS chi danh cho bai thu: khoang cach giua hai lan gui, tu 50 ms. */
export function startVisitLog() {
  if (!S.on) return;
  setInterval(() => { queue.flush(); }, Math.max(50, Number(process.env.PP_VISIT_MS) || EVERY)).unref();
}
