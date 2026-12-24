// Ra soat SEO + GEO + cau truc link noi bo toan site tren may local (server dang chay o :3200). 11/12/2026.
// - Quet DU: trang tinh (sitemap_pages), trang quan / loai / villa, trang chu 3 ngon ngu, danh ba toa nha, cac trang tong hop tim thay qua link.
// - Lay MAU: trang toa nha (sitemap_products), bai blog (sitemap_posts), trang can ho (tim qua link) - moi trang chi tiet goi API Admin that,
//   nen khong quet het (quy tac: khong quet toan site khi khong can). Mac dinh 30 toa + 15 blog + 15 can moi ngon ngu.
// - Do thi link: so link vao (toan trang / trong noi dung), do sau click tu trang chu, URL sitemap khong co link vao (mo coi),
//   link toi trang 3xx/4xx, anchor chung chung, hreflang khong doi xung, canonical, trung title/description, JSON-LD (GEO).
// Chay: node tools/site-audit.mjs [--base http://localhost:3200] [--ignore-noindex] [--pace 1] [--buildings 30] [--blogs 15] [--apts 15] [--seed 1]
// Ket qua (khong commit): .impeccable/review/site-audit.json + site-audit.md
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const BASE = arg('--base', 'http://localhost:3200').replace(/\/+$/, '');
const N_BLD = Number(arg('--buildings', 30)), N_BLOG = Number(arg('--blogs', 15)), N_APT = Number(arg('--apts', 15));
let seed = Number(arg('--seed', 1));
// Server test (PP_NOINDEX=1, vd. loikaka): --ignore-noindex de van chay du quy tac; --pace 3 = cham gap 3 (do server that).
const IGNORE_NOINDEX = process.argv.includes('--ignore-noindex'), PACE = Number(arg('--pace', 1));
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const sample = (arr, n) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };
const ORIGIN = 'https://propertyplus.com.vn';
const LANGS = ['vi', 'en', 'ja'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const dec = (s) => String(s || '').replace(/&amp;/g, '&').replace(/&#0?39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');
const strip = (h) => dec(String(h || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const rel = (u) => { try { const x = new URL(dec(u), ORIGIN + '/'); return x.origin === ORIGIN || x.origin === BASE ? x.pathname + x.search : null; } catch { return null; } };
const norm = (p) => { try { return decodeURIComponent(p); } catch { return p; } };

async function get(u) {
  const t0 = Date.now();
  try {
    const r = await fetch(BASE + u, { redirect: 'manual', headers: { 'User-Agent': 'pp-site-audit' } });
    const html = r.status === 200 ? await r.text() : (await r.text().catch(() => ''), '');
    return { status: r.status, location: r.headers.get('location') || '', xrobots: r.headers.get('x-robots-tag') || '', html, ms: Date.now() - t0 };
  } catch (e) { return { status: 0, error: e.message, html: '', ms: Date.now() - t0 }; }
}

// ---- Loai trang theo duong dan
function typeOf(p) {
  const q = p.split('?')[0], s = q.split('/').filter(Boolean);
  if (q === '/' || (s.length === 1 && LANGS.includes(s[0]))) return 'home';
  const r = s[1] || '';
  if (r === 'cho-thue-can-ho' || r === 'rental-apartment') {
    if (s.includes('page') || s.length <= 3) return 'list';
    if (s.length === 4) return 'landing';
    if (s.length === 5) return /-\d+$/.test(s[4]) ? 'building' : 'landing';
    if (s.length === 6) return /^\d+$/.test(s[5]) ? 'apartment' : 'landing';
    return 'other';
  }
  if (r === 'blogs') return 'blogs';
  if (r === 'blog') return 'blog';
  if (r === 've-chung-toi' || r === 'about-us') return s.length === 2 ? 'about' : 'policy';
  if (r === 'lien-he' || r === 'contact') return 'contact';
  if (r === 'service' || r === 'owner') return 'service';
  if (r === 'buildings') return 'buildings';
  if (r === 'du-an-cua-chung-toi' || r === 'our-residences') return 'ours';
  if (r === 'danh-sach-yeu-thich') return 'favourite';
  if (r === 'easy-living') return 'easy';
  return 'other';
}
const DETAIL = new Set(['building', 'apartment', 'blog']);
const langOf = (p) => { const s = p.split('/').filter(Boolean)[0]; return LANGS.includes(s) ? s : 'en'; };

// ---- Doc 1 trang
const GENERIC = /^(xem thêm|xem chi tiết|chi tiết|tại đây|click|bấm vào đây|see more|more|read more|details|here|click here|view|詳しく|詳細|もっと見る|こちら)$/i;
const VI_RE = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/gi;
const JA_RE = /[぀-ヿ一-鿿]/g;
function inspect(u, html) {
  const g = (re) => dec(((html.match(re) || [])[1] || '').replace(/\s+/g, ' ').trim());
  const mi = html.indexOf('<main'), me = html.lastIndexOf('</main>');
  const main = mi >= 0 && me > mi ? html.slice(mi, me) : html;
  const text = strip(main.replace(/<(script|style|svg|noscript|template)\b[\s\S]*?<\/\1>/g, ' '));
  const lang = g(/<html lang="([^"]+)"/);
  const words = /^ja/.test(lang) ? Math.round((text.match(JA_RE) || []).length / 2) : text.split(' ').filter((w) => /\p{L}/u.test(w)).length;
  const h1s = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => strip(m[1]));
  const h2n = (main.match(/<h2\b/g) || []).length;
  const alts = {};
  for (const m of html.matchAll(/<link\b[^>]*rel="alternate"[^>]*>/g)) {
    const hl = (m[0].match(/hreflang="([^"]+)"/) || [])[1], hr = (m[0].match(/href="([^"]+)"/) || [])[1];
    if (hl && hr) alts[hl] = norm(dec(hr).replace(ORIGIN, '') || '/');
  }
  const ld = [], ldErr = [];
  for (const m of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    try { const j = JSON.parse(m[1]); for (const x of [].concat(j['@graph'] || j)) ld.push(x); } catch (e) { ldErr.push(e.message.slice(0, 60)); }
  }
  const ldTypes = [...new Set(ld.flatMap((x) => [].concat(x['@type'] || [])))];
  const links = [];
  const mainStart = mi, mainEnd = me;
  for (const m of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)) {
    const attrs = m[1], href = (attrs.match(/\bhref="([^"]*)"/) || [])[1];
    if (!href || href.startsWith('#') || /^(tel|mailto|javascript):/i.test(href)) continue;
    const r = rel(href);
    let anchor = strip(m[2]);
    if (!anchor) anchor = dec((attrs.match(/aria-label="([^"]*)"/) || [])[1] || (m[2].match(/alt="([^"]*)"/) || [])[1] || '');
    const inMain = m.index > mainStart && m.index < mainEnd;
    if (r === null) { links.push({ ext: true, href, inMain }); continue; }
    if (r.startsWith('/assets/') || r.startsWith('/api/') || r.startsWith('/cdn-cgi/')) continue; // /cdn-cgi/: Cloudflare tu che email, khong phai link that
    links.push({ to: norm(r), anchor, inMain, nofollow: /rel="[^"]*nofollow/.test(attrs) });
  }
  const imgs = [...main.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
  return {
    lang, title: g(/<title>([^<]*)<\/title>/), desc: g(/<meta name="description" content="([^"]*)"/), robots: g(/<meta name="robots" content="([^"]*)"/),
    canonical: norm(g(/<link rel="canonical" href="([^"]*)"/).replace(ORIGIN, '') || ''), alts, h1s, h2n, words, bytes: html.length,
    og: { title: !!g(/<meta property="og:title" content="([^"]*)"/), desc: !!g(/<meta property="og:description" content="([^"]*)"/), image: !!g(/<meta property="og:image" content="([^"]*)"/), url: !!g(/<meta property="og:url" content="([^"]*)"/) },
    ld, ldTypes, ldErr, links,
    imgNoAlt: imgs.filter((x) => !/\salt=/.test(x)).length, imgEmptyAlt: imgs.filter((x) => /\salt=""/.test(x)).length, imgNoSize: imgs.filter((x) => !/\swidth=/.test(x) || !/\sheight=/.test(x)).length, imgs: imgs.length,
    viChars: (text.match(VI_RE) || []).length, jaChars: (text.match(JA_RE) || []).length,
    hasFaq: /class="faq"/.test(main), hasTime: /<time\b/.test(main),
  };
}

// ---- Sitemap
async function sitemap() {
  const out = new Map(); // path -> sub sitemap
  const idx = (await get('/sitemap.xml')).html;
  for (const m of idx.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const sub = rel(m[1]); if (!sub) continue;
    const name = (sub.match(/sitemap_(\w+)\.xml/) || [])[1] || sub;
    const x = (await get(sub)).html;
    for (const k of x.matchAll(/<loc>([^<]+)<\/loc>/g)) { const p = rel(k[1]); if (p) out.set(norm(p), name); }
  }
  return out;
}

const pages = new Map(); // path -> { type, sm, status, ... }
const queue = [];
const want = (p, why) => { if (!pages.has(p) && !queue.some((q) => q.p === p)) queue.push({ p, why }); };

async function run() {
  const t0 = Date.now();
  const sm = await sitemap();
  console.log(`sitemap: ${sm.size} URL`);
  const bySm = {}; for (const [p, s] of sm) (bySm[s] ||= []).push(p);
  for (const p of ['/', '/vi', '/ja']) want(p, 'home');
  for (const s of ['pages', 'quan', 'type', 'villa']) for (const p of bySm[s] || []) want(p, 'sitemap-' + s);
  for (const l of LANGS) {
    for (const p of sample((bySm.products || []).filter((x) => langOf(x) === l), N_BLD)) want(p, 'sample-building');
    for (const p of sample((bySm.posts || []).filter((x) => langOf(x) === l), N_BLOG)) want(p, 'sample-blog');
  }
  const aptPool = { vi: new Set(), en: new Set(), ja: new Set() };
  let extraHub = 0, extraQuery = 0;
  const worker = async () => {
    while (queue.length) {
      const { p, why } = queue.shift();
      if (pages.has(p)) continue;
      const type = typeOf(p);
      pages.set(p, { type, why, sm: sm.get(p) || '' });
      const r = await get(p);
      const rec = pages.get(p);
      Object.assign(rec, { status: r.status, location: r.location ? norm(rel(r.location) || r.location) : '', ms: r.ms, xrobots: r.xrobots });
      if (r.status === 200) {
        Object.assign(rec, inspect(p, r.html));
        for (const l of rec.links) {
          if (!l.to) continue;
          const t = typeOf(l.to);
          if (t === 'apartment') { aptPool[langOf(l.to)].add(l.to); continue; }
          if (DETAIL.has(t)) continue;
          if (l.to.includes('?')) { if (extraQuery < 12 && !pages.has(l.to)) { extraQuery++; want(l.to, 'query-link'); } continue; }
          if (!pages.has(l.to) && !sm.has(l.to) && extraHub < 300) { extraHub++; want(l.to, 'found-link'); }
        }
      }
      if (pages.size % 50 === 0) console.log(`${pages.size} trang, con ${queue.length} (${Math.round((Date.now() - t0) / 1000)} s)`);
      await sleep((DETAIL.has(type) ? 600 : 120) * PACE);
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  for (const l of LANGS) for (const p of sample([...aptPool[l]], N_APT)) want(p, 'sample-apartment');
  await Promise.all([worker(), worker()]);

  // ---- Kiem tra dich cua link chua quet (khong phai can ho / toa / blog trong sitemap): co 3xx / 4xx khong
  const targets = new Map(); // to -> sources
  for (const [p, r] of pages) for (const l of r.links || []) if (l.to) { if (!targets.has(l.to)) targets.set(l.to, new Set()); targets.get(l.to).add(p); }
  const unchecked = [...targets.keys()].filter((t) => !pages.has(t) && !sm.has(t.split('?')[0]));
  const aptUnchecked = unchecked.filter((t) => typeOf(t) === 'apartment');
  const toCheck = [...unchecked.filter((t) => typeOf(t) !== 'apartment').slice(0, 250), ...sample(aptUnchecked, 30)];
  const checked = new Map();
  for (const t of toCheck) { const r = await get(t); checked.set(t, { status: r.status, location: r.location ? norm(rel(r.location) || r.location) : '' }); await sleep((DETAIL.has(typeOf(t)) ? 600 : 120) * PACE); }
  const statusOf = (t) => pages.get(t)?.status ?? checked.get(t)?.status ?? (sm.has(t.split('?')[0]) ? 'sm' : null);
  const locOf = (t) => pages.get(t)?.location || checked.get(t)?.location || '';

  // ---- Do thi
  const inAll = new Map(), inMain = new Map();
  for (const [p, r] of pages) {
    const seenA = new Set(), seenM = new Set();
    for (const l of r.links || []) {
      if (!l.to || l.to === p) continue;
      if (!seenA.has(l.to)) { seenA.add(l.to); inAll.set(l.to, (inAll.get(l.to) || 0) + 1); }
      if (l.inMain && !seenM.has(l.to)) { seenM.add(l.to); inMain.set(l.to, (inMain.get(l.to) || 0) + 1); }
    }
  }
  const depth = new Map(); const dq = ['/', '/vi', '/ja']; dq.forEach((h) => depth.set(h, 0));
  while (dq.length) { const p = dq.shift(); for (const l of pages.get(p)?.links || []) if (l.to && !depth.has(l.to)) { depth.set(l.to, depth.get(p) + 1); if (pages.has(l.to)) dq.push(l.to); } }

  // ---- Quy tac
  const F = {}; const add = (code, sev, msg, url, extra = '') => { (F[code] ||= { sev, msg, n: 0, ex: [] }).n++; if (F[code].ex.length < 12) F[code].ex.push(extra ? `${url}  ${extra}` : url); };
  const titles = new Map(), descs = new Map();
  for (const [p, r] of pages) {
    if (r.status !== 200) { if (r.sm) add('S001', 'error', 'URL trong sitemap không trả 200', p, `${r.status} ${r.location}`); else if (r.status >= 400 || r.status === 0) add('S002', 'error', 'Trang tìm thấy qua link trả lỗi', p, String(r.status)); continue; }
    const noindex = !IGNORE_NOINDEX && /noindex/i.test(r.robots + ' ' + r.xrobots);
    const L = langOf(p), lj = L === 'ja';
    if (noindex) { if (r.sm) add('I001', 'error', 'URL trong sitemap nhưng noindex', p); continue; }
    const q = p.includes('?');
    // 16/12/2026: trang canonical sang trang khac (vd trang tong quan toa nha -> trang du an) KHONG nen co trong sitemap -> khong bao I002.
    if (!q && !r.sm && (!r.canonical || r.canonical === p) && !['favourite'].includes(r.type)) add('I002', 'warn', 'Trang index được, có link vào, nhưng không có trong sitemap', p, r.type);
    if (!r.title) add('T001', 'error', 'Thiếu title', p);
    else {
      const len = [...r.title].length;
      if (lj ? len > 45 : len > 65) add('T002', 'warn', `Title dài (> ${lj ? 45 : 65} ký tự, Google cắt)`, p, `${len}: ${r.title}`);
      if (lj ? len < 12 : len < 25) add('T003', 'warn', 'Title ngắn', p, `${len}: ${r.title}`);
      if (lj && (r.title.match(JA_RE) || []).length === 0) add('T004', 'warn', 'Trang JA nhưng title không có chữ Nhật', p, r.title);
      if (L === 'en' && VI_RE.test(r.title)) add('T005', 'warn', 'Trang EN nhưng title có tiếng Việt', p, r.title);
      VI_RE.lastIndex = 0;
      if (!q) (titles.get(r.title) || titles.set(r.title, []).get(r.title)).push(p);
    }
    if (!r.desc) add('D001', 'warn', 'Thiếu meta description', p);
    else {
      const len = [...r.desc].length;
      if (lj ? len > 130 : len > 165) add('D002', 'info', 'Description dài (bị cắt)', p, String(len));
      if (lj ? len < 40 : len < 70) add('D003', 'warn', 'Description ngắn', p, `${len}: ${r.desc}`);
      if (r.desc === r.title) add('D004', 'warn', 'Description trùng title', p);
      if (!q) (descs.get(r.desc) || descs.set(r.desc, []).get(r.desc)).push(p);
    }
    if (r.h1s.length !== 1) add('H001', 'warn', 'Số thẻ H1 khác 1', p, String(r.h1s.length));
    if (!r.h2n && !['home', 'favourite'].includes(r.type)) add('H002', 'info', 'Nội dung chính không có H2 (khó cho AI tách đoạn)', p);
    if (!q) {
      if (!r.canonical) add('C001', 'error', 'Thiếu canonical', p);
      else if (r.canonical !== p) add('C002', 'warn', 'Canonical trỏ trang khác', p, '→ ' + r.canonical);
    }
    for (const l of LANGS) if (!r.alts[l]) add('L001', 'warn', `Thiếu hreflang`, p, l);
    if (!r.alts['x-default']) add('L002', 'info', 'Thiếu hreflang x-default', p);
    for (const [hl, to] of Object.entries(r.alts)) {
      if (hl === 'x-default' || hl === langOf(p) || !pages.has(to)) continue;
      const back = pages.get(to);
      if (back.status === 200 && back.alts && back.alts[langOf(p)] && back.alts[langOf(p)] !== (q ? p.split('?')[0] : p) && back.alts[langOf(p)] !== r.canonical) add('L003', 'warn', 'hreflang không đối xứng', p, `${hl} → ${to} trỏ lại ${back.alts[langOf(p)]}`);
      if (back.status !== 200) add('L004', 'error', 'hreflang trỏ trang không 200', p, `${hl} → ${to} ${back.status}`);
    }
    if (lj && r.viChars > 40) add('G001', 'warn', 'Trang JA có nhiều chữ tiếng Việt (nội dung chưa dịch)', p, `${r.viChars} ký tự`);
    if (L === 'en' && r.viChars > 40) add('G002', 'warn', 'Trang EN có nhiều chữ tiếng Việt (nội dung chưa dịch)', p, `${r.viChars} ký tự`);
    if (L === 'vi' && r.jaChars > 30) add('G003', 'info', 'Trang VI có chữ Nhật', p, `${r.jaChars}`);
    const thin = r.words < (['building', 'blog', 'landing', 'ours', 'about', 'service'].includes(r.type) ? 250 : 120);
    if (thin && !['favourite', 'contact', 'list'].includes(r.type)) add('W001', 'warn', 'Nội dung mỏng (ít chữ trong HTML, AI/Google đọc được ít)', p, `${r.words} từ · ${r.type}`);
    if (r.ldErr.length) add('J001', 'error', 'JSON-LD lỗi cú pháp', p, r.ldErr[0]);
    if (!r.ldTypes.length) add('J002', 'warn', 'Không có dữ liệu có cấu trúc (JSON-LD)', p, r.type);
    if (r.type !== 'home' && !r.ldTypes.includes('BreadcrumbList')) add('J003', 'info', 'Thiếu BreadcrumbList', p, r.type);
    if (r.hasFaq && !r.ldTypes.includes('FAQPage')) add('J004', 'warn', 'Có mục câu hỏi nhưng thiếu FAQPage', p);
    if (r.type === 'blog') {
      const a = r.ld.find((x) => /Article|BlogPosting/.test([].concat(x['@type']).join()));
      if (!a) add('J005', 'warn', 'Bài blog thiếu Article/BlogPosting', p);
      else for (const k of ['datePublished', 'dateModified', 'author', 'image', 'headline']) if (!a[k]) add('J006', 'warn', 'Article thiếu trường', p, k);
      if (!r.hasTime) add('J007', 'info', 'Bài blog không hiện ngày đăng/cập nhật cho người đọc', p);
    }
    if (r.type === 'building' && !r.ldTypes.some((t) => /Apartment|Accommodation|Residence|Place|Product|ApartmentComplex/.test(t))) add('J008', 'info', 'Trang tòa nhà chưa có schema tòa nhà (ApartmentComplex)', p, r.ldTypes.join(','));
    if (!r.og.title || !r.og.image || !r.og.url) add('O001', 'info', 'Thiếu thẻ Open Graph', p, Object.entries(r.og).filter(([, v]) => !v).map(([k]) => k).join(','));
    if (r.imgNoAlt) add('A001', 'warn', 'Ảnh thiếu thuộc tính alt', p, String(r.imgNoAlt));
    if (r.imgNoSize) add('A002', 'info', 'Ảnh thiếu width/height', p, String(r.imgNoSize));
    if (r.bytes > 700000) add('P001', 'warn', 'HTML nặng (> 700 KB)', p, `${Math.round(r.bytes / 1024)} KB`);
    // link ra
    const seen = new Set();
    for (const l of r.links) {
      if (!l.to) continue;
      if (seen.has(l.to)) continue; seen.add(l.to);
      const st = statusOf(l.to);
      if (st >= 300 && st < 400) add('K001', 'warn', 'Link nội bộ trỏ tới trang chuyển hướng (nên trỏ thẳng đích)', p, `${l.to} → ${locOf(l.to)}`);
      if (st >= 400 || st === 0) add('K002', 'error', 'Link nội bộ hỏng', p, `${l.to} (${st})`);
      if (l.nofollow) add('K003', 'warn', 'Link nội bộ nofollow', p, l.to);
      if (l.inMain && GENERIC.test(l.anchor)) add('K004', 'info', 'Anchor chung chung (không mô tả trang đích)', p, `"${l.anchor}" → ${l.to}`);
      if (/\/\/|[A-Z]/.test(l.to.split('?')[0].slice(1)) && !/register-Leasing/.test(l.to)) add('K005', 'info', 'Link có chữ hoa / // trong đường dẫn', p, l.to);
      if (langOf(l.to) !== L && l.inMain && typeOf(l.to) !== 'home') add('K006', 'warn', 'Link trong nội dung trỏ sang ngôn ngữ khác', p, l.to);
    }
    if (!r.links.some((l) => l.inMain && l.to)) add('K007', 'warn', 'Nội dung chính không có link nội bộ nào', p, r.type);
  }
  for (const [tt, ps] of titles) if (ps.length > 1) add('T010', 'warn', 'Title trùng giữa nhiều trang', ps[0], `${ps.length} trang: ${tt.slice(0, 70)} | ${ps.slice(1, 3).join(' ')}`);
  for (const [dd, ps] of descs) if (ps.length > 1) add('D010', 'warn', 'Description trùng giữa nhiều trang', ps[0], `${ps.length} trang: ${dd.slice(0, 60)} | ${ps.slice(1, 3).join(' ')}`);
  // mo coi + do sau: URL sitemap (moi loai) khong co link vao tu cac trang da quet
  const orphanBy = {};
  for (const [p, s] of sm) {
    if (['/', '/vi', '/ja'].includes(p) || s.startsWith('units_')) continue; // can ho: chi quet mau trang toa nen khong ket luan mo coi
    if (!inAll.get(p)) { (orphanBy[s] ||= []).push(p); add('M001', s === 'products' || s === 'posts' ? 'info' : 'warn', 'URL sitemap không có link vào từ các trang đã quét (mồ côi?)', p, s); }
    else if ((depth.get(p) ?? 99) > 4) add('M002', 'info', 'Sâu hơn 4 click từ trang chủ', p, `${depth.get(p)} · ${s}`);
  }
  const stats = {
    base: BASE, at: new Date().toISOString(), secs: Math.round((Date.now() - t0) / 1000), sitemap: sm.size,
    bySitemap: Object.fromEntries(Object.entries(bySm).map(([k, v]) => [k, v.length])),
    crawled: pages.size, byType: [...pages.values()].reduce((o, r) => ((o[r.type] = (o[r.type] || 0) + 1), o), {}),
    linkTargets: targets.size, checkedTargets: checked.size,
    orphans: Object.fromEntries(Object.entries(orphanBy).map(([k, v]) => [k, v.length])),
  };
  // trang quan trong: so link vao (noi dung)
  const key = [...pages].filter(([, r]) => ['ours', 'service', 'about', 'buildings', 'blogs', 'contact', 'list'].includes(r.type) && r.status === 200)
    .map(([p, r]) => ({ p, type: r.type, inAll: inAll.get(p) || 0, inMain: inMain.get(p) || 0, depth: depth.get(p) })).sort((a, b) => a.inMain - b.inMain);
  const ldCover = {};
  for (const [, r] of pages) if (r.status === 200) { const o = (ldCover[r.type] ||= { n: 0 }); o.n++; for (const t of r.ldTypes || []) o[t] = (o[t] || 0) + 1; }
  const out = { stats, findings: F, key, ldCover, pages: Object.fromEntries([...pages].map(([p, r]) => [p, { ...r, links: undefined, ld: undefined, nLinks: (r.links || []).length, inAll: inAll.get(p) || 0, inMain: inMain.get(p) || 0, depth: depth.get(p) }])) };
  const dir = path.join(ROOT, '.impeccable', 'review'); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'site-audit.json'), JSON.stringify(out, null, 1));
  const order = { error: 0, warn: 1, info: 2 };
  const md = [`# Rà soát SEO/GEO/link nội bộ - ${stats.at}`, '', '```', JSON.stringify(stats, null, 1), '```', '',
    ...Object.entries(F).sort((a, b) => order[a[1].sev] - order[b[1].sev] || b[1].n - a[1].n).flatMap(([c, f]) => [`## ${c} [${f.sev}] ${f.msg} - ${f.n}`, ...f.ex.map((e) => `- ${e}`), '']),
    '## Trang quan trọng: link vào', ...key.map((k) => `- ${k.p} (${k.type}) toàn trang ${k.inAll} · trong nội dung ${k.inMain} · sâu ${k.depth}`), '',
    '## JSON-LD theo loại trang', ...Object.entries(ldCover).map(([t, o]) => `- ${t}: ${JSON.stringify(o)}`)];
  fs.writeFileSync(path.join(dir, 'site-audit.md'), md.join('\n'));
  console.log(`xong ${stats.secs} s: ${pages.size} trang -> .impeccable/review/site-audit.md`);
  for (const [c, f] of Object.entries(F).sort((a, b) => order[a[1].sev] - order[b[1].sev] || b[1].n - a[1].n)) console.log(`${c} ${f.sev.padEnd(5)} ${String(f.n).padStart(5)}  ${f.msg}`);
}
run();
