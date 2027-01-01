// Server Node thuan (khong phu thuoc npm) cho ban thiet ke lai PropertyPlus Resi (can ho cho thue cao cap, vi/en/ja).
// Goi cung API .NET voi theme WordPress Resi va GIU NGUYEN he thong URL cua propertyplus.com.vn (SEO). Chay: node server.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { splitLang, ROOT as LIST_ROOT, ABOUT, CONTACT, OURS } from './src/i18n.mjs';
import { getRedirectMap, redirectKey, redirectsUnknown } from './src/api.mjs';
import { MERGED, requestTarget, dropOldListQuery } from './src/redirects.mjs';
import { ORIGIN, SITE_NOINDEX } from './src/seo.mjs';
import { startIndexNow, indexNowStats, keyPath, keyText } from './src/indexnow.mjs';
import { staticEntry, compressed } from './src/assets.mjs';
import { INLINE_DIR, INLINE_NAME } from './src/inline-img.mjs';
import crypto from 'node:crypto';
import { baseSecurityHeaders, cspHeader, clientIp, formLimited, apiLimited, crossSite } from './src/security.mjs';
import { GTM_ID } from './src/tracking.mjs';
import { visitOn, visitStats, takeVisit, fromOwnPage, startVisitLog, MAX_BODY } from './src/visit-log.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
// Chay sau IIS (web.config: ASP.NET Core Module V2 out-of-process, hoac HttpPlatformHandler): IIS tu bat node.exe va cap cong
// qua ASPNETCORE_PORT / HTTP_PLATFORM_PORT -> chi nghe 127.0.0.1 (IIS la cua ngoai). Chay tay: PORT hoac 3200, moi giao dien.
const IIS_PORT = process.env.ASPNETCORE_PORT || process.env.HTTP_PLATFORM_PORT || '';
const PORT = Number(IIS_PORT || process.env.PORT || 3200);
const PUBLIC = path.join(DIR, 'public');

const MIME = { '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.gif': 'image/gif', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };

const pageModules = {
  home: () => import('./src/pages/home.mjs'),
  finder: () => import('./src/pages/finder.mjs'),
  project: () => import('./src/pages/project.mjs'),
  apartment: () => import('./src/pages/apartment.mjs'),
  blogs: () => import('./src/pages/blogs.mjs'),
  blog: () => import('./src/pages/blog.mjs'),
  about: () => import('./src/pages/about.mjs'),
  aboutSub: () => import('./src/pages/about-sub.mjs'),
  contact: () => import('./src/pages/contact.mjs'),
  favourite: () => import('./src/pages/favourite.mjs'),
  buildings: () => import('./src/pages/buildings.mjs'),
  ours: () => import('./src/pages/ours.mjs'),
  service: () => import('./src/pages/service.mjs'),
  easyLiving: () => import('./src/pages/easy-living.mjs'),
};

// Duong dan (da bo tien to ngon ngu) -> [ten trang, tham so]. Goc danh sach/ve chung toi/lien he theo ngon ngu.
function route(lang, p) {
  const R = LIST_ROOT[lang], A = ABOUT[lang], C = CONTACT[lang];
  // "/a/b" -> ["a","b"]; giai ma %XX tung doan: alias tieng Nhat phai gui API o dang goc (gui dang %E3.. -> API khong tim thay -> 404).
  const s = p.split('/').slice(1).map((x) => { try { return decodeURIComponent(x); } catch { return x; } });
  if (p === '/') return ['home', {}];
  if (s[0] === R) {
    const rest = s.slice(1);
    if (rest.length === 0) return ['finder', { page: 1 }];
    if (rest[0] === 'page' && /^\d+$/.test(rest[1] || '') && rest.length === 2) return ['finder', { page: Number(rest[1]) }];
    if (rest.length === 1) return ['finder', { province: rest[0], page: 1 }];
    if (rest.length === 3 && rest[1] === 'page' && /^\d+$/.test(rest[2])) return ['finder', { province: rest[0], page: Number(rest[2]) }];
    if (rest.length === 2) return ['finder', { province: rest[0], alias: rest[1], page: 1 }];
    if (rest.length === 4 && rest[2] === 'page' && /^\d+$/.test(rest[3])) return ['finder', { province: rest[0], alias: rest[1], page: Number(rest[3]) }];
    if (rest.length === 3) return ['project', { province: rest[0], district: rest[1], seg: rest[2] }];
    if (rest.length === 4 && /^\d+$/.test(rest[3])) return ['apartment', { province: rest[0], district: rest[1], project: rest[2], id: Number(rest[3]) }];
    return null;
  }
  if (s[0] === 'blogs' && s.length === 1) return ['blogs', {}];
  if (s[0] === 'blog' && s.length === 2) return ['blog', { seg: s[1] }];
  if (s[0] === A && s.length === 1) return ['about', {}];
  if (s[0] === A && s.length === 2) return ['aboutSub', { seg: s[1] }];
  if (s[0] === C && s.length === 1) return ['contact', {}];
  if (s[0] === OURS[lang] && s.length === 1) return ['ours', {}];
  if ((s[0] === 'danh-sach-yeu-thich' || s[0] === 'favourite') && s.length === 1) return ['favourite', {}];
  if (s[0] === 'buildings' && s.length === 1) return ['buildings', {}];
  // 13/12: trang tien ich Easy living (~35 URL co backlink, 4 URL co traffic) - web chinh tra 200, thieu route la 404.
  if (s[0] === 'easy-living' && s.length === 2 && /^\d+$/.test(s[1])) return ['easyLiving', { id: Number(s[1]) }];
  // Dich vu / Chu nha: alias doi chieu theo ngon ngu trong pages/service.mjs (khong khop -> 404).
  if ((s[0] === 'service' || s[0] === 'owner') && s.length === 2) return ['service', { kind: s[0], seg: s[1] }];
  return null;
}

function send(req, res, status, body, headers = {}) {
  if (SITE_NOINDEX) headers = { ...headers, 'X-Robots-Tag': 'noindex, nofollow' };
  const buf = Buffer.isBuffer(body) ? body : Buffer.from(body);
  if (/text\/html/.test(String(headers['Content-Type'] || ''))) { const csp = cspHeader(buf.toString('utf8')); if (csp) headers = { ...headers, [csp[0]]: csp[1] }; }
  const ae = String(req.headers['accept-encoding'] || '');
  const ct = String(headers['Content-Type'] || '');
  const compressible = /text|json|javascript|svg|xml/.test(ct) && buf.length > 1024;
  if (compressible && /\bgzip\b/.test(ae)) {
    const z = zlib.gzipSync(buf);
    res.writeHead(status, { ...headers, 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding', 'Content-Length': z.length });
    return res.end(req.method === 'HEAD' ? undefined : z);
  }
  res.writeHead(status, { ...headers, 'Content-Length': buf.length });
  res.end(req.method === 'HEAD' ? undefined : buf);
}
const WWW_HOST = (() => { try { const h = new URL(ORIGIN).hostname.toLowerCase(); return h.startsWith('www.') ? '' : 'www.' + h; } catch { return ''; } })();
const redirect = (res, to, status = 301) => { res.writeHead(status, { Location: to, 'Cache-Control': status === 301 ? 'public, max-age=3600' : 'no-cache' }); res.end(); };

// File tinh (src/assets.mjs): co ?v= -> giu 1 nam (immutable); khong co -> hoi lai bang ETag (304 neu khong doi).
// Font: ten file co dinh, it doi -> 30 ngay. Nen br (neu trinh duyet nhan) hoac gzip, ban nen giu trong bo nho.
function serveStatic(req, res, pathname, query = new URLSearchParams()) {
  const hit = staticEntry(pathname, query);
  if (!hit) return false;
  const { ext, e } = hit;
  const cc = query.has('v') ? 'public, max-age=31536000, immutable'
    : ext === '.woff2' ? 'public, max-age=2592000'
    : ['.css', '.js'].includes(ext) ? 'no-cache' : 'public, max-age=86400';
  const headers = { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': cc, ETag: e.etag };
  if (SITE_NOINDEX) headers['X-Robots-Tag'] = 'noindex, nofollow';
  const zip = /text|json|javascript|svg|xml/.test(headers['Content-Type']) && e.body.length > 1024;
  if (zip) headers.Vary = 'Accept-Encoding';
  if (String(req.headers['if-none-match'] || '').split(/\s*,\s*/).includes(e.etag)) { res.writeHead(304, headers); res.end(); return true; }
  const ae = String(req.headers['accept-encoding'] || '');
  const kind = !zip ? '' : /\bbr\b/.test(ae) ? 'br' : /\bgzip\b/.test(ae) ? 'gzip' : '';
  const body = kind ? compressed(e, kind) : e.body;
  res.writeHead(200, { ...headers, ...(kind ? { 'Content-Encoding': kind } : {}), 'Content-Length': body.length });
  res.end(req.method === 'HEAD' ? undefined : body);
  return true;
}

// Than request qua lon -> loi co status 413 (truoc 9/12 roi vao trang loi 500). Kiem Content-Length truoc khi doc.
const tooLarge = () => Object.assign(new Error('body too large'), { status: 413 });
async function readBody(req, limit = 100_000) {
  if (Number(req.headers['content-length']) > limit) throw tooLarge();
  const chunks = []; let n = 0;
  for await (const c of req) { n += c.length; if (n > limit) throw tooLarge(); chunks.push(c); }
  return Buffer.concat(chunks).toString('utf8');
}

// Duong dan bat dau bang "//" (hoac "/\") bi URL hieu la "//ten-mien/..." -> ky tu la sau do lam new URL() nem loi (truoc 9/12:
// "//%", "//[", "//:" va header Host sai deu ra trang 500 lo chi tiet ky thuat). Phan tich voi goc co dinh, khong dung header Host.
function parseUrl(raw) {
  const s = String(raw || '/');
  const fixed = s.replace(/^[/\\]{2,}/, '/');
  try { return { url: new URL(fixed, 'http://localhost'), collapsed: fixed !== s }; } catch { return null; }
}

// Trang loi chung: chi ghi chi tiet vao log may chu (kem ma loi de tra cuu), khach chi thay thong bao + ma loi.
function errorPage(lang, id) {
  const T = { vi: ['Đã có lỗi xảy ra', 'Vui lòng thử lại sau ít phút.', 'Về trang chủ', 'Mã lỗi'], ja: ['エラーが発生しました', '恐れ入りますが、しばらくしてから再度お試しください。', 'トップページへ', 'エラーコード'], en: ['Something went wrong', 'Please try again in a moment.', 'Back to home', 'Error code'] }[lang];
  return `<!doctype html><html lang="${lang}"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><meta name=robots content=noindex><title>${T[0]} | Property Plus</title><body style="font:16px/1.6 system-ui,sans-serif;margin:0;padding:48px 24px;color:#0D1C27;background:#F6F3EE"><main style="max-width:560px;margin:auto"><h1 style="font-size:26px;margin:0 0 8px">${T[0]}</h1><p>${T[1]}</p><p><a href="/${lang === 'en' ? '' : lang}" style="color:#9C7A3C">${T[2]}</a></p><p style="color:#777;font-size:13px">${T[3]}: ${id}</p></main>`;
}

// robots.txt: giu cac dong chan cua theme WP Resi (seo/robots.txt) + chan /api/ + dong Sitemap.
function robotsTxt() {
  if (SITE_NOINDEX) return 'User-agent: *\nDisallow: /\n'; // server test: khong cho bot nao vao
  let s = '';
  try { s = fs.readFileSync(path.join(DIR, 'seo', 'robots.txt'), 'utf8'); } catch { s = 'User-agent: *\n'; }
  s = s.replace(/^Sitemap:.*$/gim, '').trimEnd();
  if (!/Disallow:\s*\/api\//.test(s)) s = s.replace(/^(User-agent:\s*\*\s*)$/im, '$1\nDisallow: /api/');
  return `${s}\n\nSitemap: ${ORIGIN}/sitemap.xml\n`;
}

// Goc chi co o ban Viet / chi o ban EN-JA / dung chung (giong inc/url-canonical.php).
const ROOTS_VI = ['cho-thue-can-ho', 've-chung-toi', 'lien-he', 'biet-thu-cho-thue', 'du-an-cua-chung-toi'];
const ROOTS_EN = ['rental-apartment', 'about-us', 'contact', 'villa-for-rent', 'our-residences'];
const ROOTS_SHARED = ['blogs', 'blog', 'service', 'owner', 'danh-sach-yeu-thich', 'favourite', 'street', 'easy-living', 'author', 'buildings'];

/** Dang chuan cua duong dan (null = khong phai route cua site). */
function canonicalPath(p) {
  if (p === '' || p === '/') return '/';
  let c = '/' + p.replace(/^\/+|\/+$/g, '');
  const dbl = c.indexOf('//');
  if (dbl > 0) c = c.slice(0, dbl);
  // "/EN/...", "/Vi/..." -> chu thuong (web WP tra 200 trung lap; o day 1 buoc 301 ve URL chuan, 10/12/2026).
  const lp = /^\/(vi|en|ja)(?=\/|$)/i.exec(c);
  if (lp && lp[1] !== lp[1].toLowerCase()) c = '/' + lp[1].toLowerCase() + c.slice(lp[0].length);
  if (c === '/en') return '/';
  if (/^\/(vi|en|ja)(\/|$)/.test(c)) {
    c = c.replace(/^\/vi\/biet-thu-cho-thue(?=\/|$)/, '/vi/cho-thue-can-ho').replace(/^\/(en|ja)\/villa-for-rent(?=\/|$)/, '/$1/rental-apartment');
    return c;
  }
  const root = c.split('/')[1];
  if (ROOTS_VI.includes(root)) return ('/vi' + c).replace(/^\/vi\/biet-thu-cho-thue/, '/vi/cho-thue-can-ho');
  if (ROOTS_EN.includes(root)) return ('/en' + c).replace(/^\/en\/villa-for-rent/, '/en/rental-apartment');
  if (ROOTS_SHARED.includes(root)) return '/en' + c;
  return null;
}

// URL cu da chuyen huong (bang 301 + trang da gop) -> ghi thang URL dich trong sitemap (giong theme WP).
// 23/12/2026: di het chuoi (Admin co dong A -> B va B -> C) - truoc chi 1 buoc nen B, cung la URL chuyen huong, co the lot vao sitemap.
// 24/12/2026: tai bang MOT lan cho ca tep - Admin treo ma chua co bang thi moi dia chi deu cho Admin, tep 2.000 dong khong bao gio xong.
async function sitemapXml(pathname) {
  const table = getRedirectMap().catch(() => null);
  return (await import('./src/sitemap.mjs')).sitemapFor(pathname, { redirectOf: (p) => requestTarget(p, () => table) });
}

const server = http.createServer(async (req, res) => {
  const t0 = Date.now();
  let url = null;
  for (const [k, v] of Object.entries(baseSecurityHeaders(req))) res.setHeader(k, v);
  try {
    const parsed = parseUrl(req.url);
    if (!parsed) return send(req, res, 400, 'Bad request', { 'Content-Type': 'text/plain; charset=utf-8' });
    url = parsed.url;
    // "?paged=N", "?sort=N" cua web WP cu (src/redirects.mjs) -> don truoc khi tra moi luat chuyen huong ben duoi, de tat ca chi con 1 buoc 301.
    const old = dropOldListQuery(url.pathname, url.search);
    const pathname = old ? old.pathname : url.pathname;
    if (old) url.search = old.search;
    // 13/12/2026: "www.<ten mien chinh>" -> 301 ve ten mien chinh, giu duong dan + query (truoc day theme WP lam, url-canonical.php;
    // thieu buoc nay thi sau khi thay web, ban www tra 200 = trung noi dung). Chi khi host DUNG BANG "www." + host cua PP_ORIGIN.
    if (WWW_HOST && String(req.headers.host || '').toLowerCase().replace(/:\d+$/, '') === WWW_HOST) return redirect(res, ORIGIN + pathname + url.search);
    // "//vi/..." -> 1 buoc 301 ve "/vi/..." (cung trang chu, khong de 2 URL cho 1 noi dung; dich luon la duong dan cung site).
    if (parsed.collapsed) return redirect(res, pathname + url.search);
    if (pathname.startsWith('/assets/')) { if (serveStatic(req, res, pathname, url.searchParams)) return; return send(req, res, 404, 'Not found', { 'Content-Type': 'text/plain' }); }
    // Anh base64 tach tu bai viet Admin (src/inline-img.mjs): ten = ma noi dung -> giu 1 nam.
    if (pathname.startsWith('/media/i/')) {
      const name = pathname.slice('/media/i/'.length);
      const file = INLINE_NAME.test(name) ? path.join(INLINE_DIR, name) : '';
      if (file && fs.existsSync(file)) return send(req, res, 200, fs.readFileSync(file), { 'Content-Type': MIME[path.extname(name)] || 'application/octet-stream', 'Cache-Control': 'public, max-age=31536000, immutable' });
      return send(req, res, 404, 'Not found', { 'Content-Type': 'text/plain' });
    }
    // Trang tong quan ra soat (tools/local-review.mjs tao ra) - chi de xem tren may local, khong co khi NODE_ENV=production.
    if (pathname === '/tong-quan-local' && process.env.NODE_ENV !== 'production') {
      try { return send(req, res, 200, fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'TONG-QUAN-LOCAL.html')), { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex', 'Cache-Control': 'no-store' }); }
      catch { return send(req, res, 404, 'Chua co: chay node tools/local-review.mjs', { 'Content-Type': 'text/plain; charset=utf-8' }); }
    }
    // Phan mo rong rieng, khong nam trong kho. Khong co thu muc hoac chua cau hinh thi dia chi nay nhu moi dia chi la.
    if (pathname === '/bao-gia' || pathname.startsWith('/bao-gia/')) {
      const mod = new URL('./noi-bo/bao-gia/index.mjs', import.meta.url);
      if (fs.existsSync(mod) && await (await import(mod.href)).handle(req, res, url, { send })) return;
    }
    // 12/12: kiem tra nhanh sau khi cai (Dev A / giam sat): tien trinh song, ban dong goi (PHIEN-BAN.txt), danh sach can da dung xong chua
    // (lan dau khoi dong mat 2-3 phut). Luon 200 khi node chay; ready=false = dang dung danh sach can, trang van chay.
    if (pathname === '/healthz') {
      let version = 'local';
      try { version = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'PHIEN-BAN.txt'), 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/)[0].trim() || version; } catch { /* ban chay tu git */ }
      const ix = await import('./src/apt-index.mjs').then((m) => m.index()).catch(() => null);
      // 12/12: them cache API (so muc / MB, gioi han), tuoi chi muc can ho, bo nho tien trinh - de theo doi bot quet URL rac.
      // 23/12: api = Admin co tra loi khong (src/api-health.mjs): ok / slow / down + lan tra loi, lan loi gan nhat. Theo luot goi that, khong goi rieng.
      // 23/12: diskCopies = ban luu tren dia (src/disk-copy.mjs); used > 0 = tu luc khoi dong da phai dung vi Admin loi.
      // 25/12: early = luot tra ban luu ngay, hoi Admin o nen (src/api-early.mjs).
      // 28/12: indexNow = tu bao Bing (src/indexnow.mjs): bat / tat (ly do), so dia chi da gui hom nay, ma tra loi gan nhat.
      // 30/12: visitLog = ghi luot khach gui Admin (src/visit-log.mjs): bat / tat (ly do), so dong dang cho, da gui, da bo.
      // 23/12: provinceTitle.default = ngon ngu ma Admin KHONG tra ban ghi trang tinh; fallback = trong so do, trang dang hien ban du phong di theo goi web
      //        (trang dep nhung Admin van hong); unseen = chua ai mo tu luc khoi dong.
      let built = ix ? ix.built : 0;
      if (!built) try { built = fs.statSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'data', 'apt-index.json')).mtimeMs; } catch { /* chua co file */ }
      const mem = process.memoryUsage(), MB = (x) => Math.round(x / 1048576);
      const body = {
        ok: true, ready: !!ix, units: ix ? ix.items.length : 0, unitsBuilt: built ? new Date(built).toISOString() : null,
        indexAgeMin: built ? Math.round((Date.now() - built) / 60000) : null, uptimeS: Math.round(process.uptime()),
        api: (await import('./src/api-health.mjs')).apiState(), provinceTitle: (await import('./src/hub-title.mjs')).hubTitles(), cache: (await import('./src/api.mjs')).cacheStats(), diskCopies: (await import('./src/disk-copy.mjs')).copyStats(), early: (await import('./src/api-early.mjs')).earlyStats(), photoText: (await import('./src/photo-text.mjs')).photoTextStats(), indexNow: indexNowStats(), visitLog: visitStats(), memoryMB: { rss: MB(mem.rss), heapUsed: MB(mem.heapUsed), heapTotal: MB(mem.heapTotal) }, version,
      };
      return send(req, res, 200, JSON.stringify(body), { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' });
    }
    if (pathname === '/favicon.ico') return serveStatic(req, res, '/assets/img/favicon.png') || send(req, res, 404, '');
    // Tai lieu cho AI (src/ai-discovery.mjs, giong inc/ai-discovery.php cua theme WP Resi): luon di theo code -> moi ban dong goi deu co.
    if (pathname === '/llms.txt') return send(req, res, 200, (await import('./src/ai-discovery.mjs')).llmsTxt(), { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600', 'X-Robots-Tag': 'noindex' });
    if (pathname === '/.well-known/ard.json' || pathname === '/.well-known/ai-catalog.json') return send(req, res, 200, (await import('./src/ai-discovery.mjs')).ardManifest(), { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=3600', 'X-Robots-Tag': 'noindex' });
    // Tep xac nhan cua IndexNow (src/indexnow.mjs): "/{ma}.txt", chi co khi web.config dat PP_INDEXNOW_KEY.
    if (keyPath() && pathname === keyPath()) return send(req, res, 200, keyText(), { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600', 'X-Robots-Tag': 'noindex' });
    if (pathname === '/robots.txt') return send(req, res, 200, robotsTxt(), { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' });
    if (/^\/(sitemap\.xml|sitemaps\/sitemap_(products|posts|pages|quan|type|villa|units_(vi|en|ja))\.xml)$/.test(pathname)) {
      const xml = await sitemapXml(pathname);
      if (xml) return send(req, res, 200, xml, { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' });
      return send(req, res, 503, 'Sitemap temporarily unavailable', { 'Content-Type': 'text/plain', 'Retry-After': '300' });
    }

    // Viec 83: luot xem trang, luot lien he (src/visit-log.mjs). Tra loi ngay, khong cho Admin; goi sai, may tu dong, qua gioi han: bo im lang.
    if (pathname === '/api/visit' && visitOn) {
      const quiet = (s, h = {}) => { res.writeHead(s, { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', ...h }); res.end(); };
      if (req.method !== 'POST') return quiet(405, { Allow: 'POST' });
      if (!fromOwnPage(req)) return quiet(403);
      let body = '';
      try { body = await readBody(req, MAX_BODY); } catch (e) { return quiet(e.status === 413 ? 413 : 400, { Connection: 'close' }); }
      takeVisit(req, body);
      return quiet(204);
    }

    // API noi bo (JSON)
    if (pathname.startsWith('/api/')) {
      const api = await import('./src/api-routes.mjs');
      const handler = api.routes[pathname];
      const J = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };
      if (!handler) return send(req, res, 404, '{"error":"not found"}', J);
      const lang = ['vi', 'en', 'ja'].includes(url.searchParams.get('lang')) ? url.searchParams.get('lang') : 'en';
      const tl = (vi, en, ja) => (lang === 'vi' ? vi : lang === 'ja' ? ja : en);
      // Bao mat 9/12: form chi nhan POST tu chinh site + gioi han so lan; cac API con lai chi doc (GET/HEAD) + gioi han/phut.
      const ip = clientIp(req);
      if (api.FORM_ROUTES.has(pathname)) {
        if (req.method !== 'POST') return send(req, res, 405, '{"ok":false,"message":"POST only"}', { ...J, Allow: 'POST' });
        if (crossSite(req)) return send(req, res, 403, JSON.stringify({ ok: false, message: 'forbidden' }), J);
        if (formLimited(ip)) {
          console.warn('[form-limit]', pathname, ip);
          return send(req, res, 429, JSON.stringify({ ok: false, message: tl('Bạn đã gửi quá nhiều lần. Vui lòng thử lại sau ít phút hoặc gọi cho chúng tôi.', 'Too many requests. Please try again in a few minutes or call us.', '送信回数が上限に達しました。しばらくしてから再度お試しいただくか、お電話でお問い合わせください。') }), { ...J, 'Retry-After': '600' });
        }
      } else if (req.method !== 'GET' && req.method !== 'HEAD') {
        return send(req, res, 405, '{"error":"method"}', { ...J, Allow: 'GET, HEAD' });
      }
      if (apiLimited(ip)) return send(req, res, 429, '{"error":"rate"}', { ...J, 'Retry-After': '60' });
      let body = '';
      try { body = req.method === 'POST' ? await readBody(req, pathname === '/api/owner-register' ? 8_000_000 : 100_000) : ''; } // dang ky cho thue: kem anh base64
      catch (e) {
        if (e.status !== 413) throw e;
        return send(req, res, 413, JSON.stringify({ ok: false, message: tl('Dữ liệu gửi lên quá lớn. Vui lòng bớt ảnh hoặc chọn ảnh nhỏ hơn.', 'The upload is too large. Please send fewer or smaller photos.', '送信データが大きすぎます。写真の枚数を減らすか、サイズの小さい写真をお選びください。') }), J);
      }
      const out = await handler({ req, url, body, lang });
      return send(req, res, out.status || 200, JSON.stringify(out.json), { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': out.cache ? `public, max-age=${out.cache}` : 'no-store', 'X-Robots-Tag': 'noindex' });
    }

    // 12/12: trang cam on form = do chuyen doi GTM (src/tracking.mjs, src/pages/form-success.mjs). Duong dan KHONG tien to ngon ngu
    // (giong web chinh -> GA4 giu duong dan cu); "/vi|en|ja/Apartment/..." cung chay. Ngon ngu: tien to > ?lang= > trang goi iframe
    // (Referer, cung site) > en. Luon noindex + no-store.
    const conv = /^(?:\/(vi|en|ja))?\/apartment\/issueleaseapartmentsuccses\/?$/i.exec(pathname);
    if (conv) {
      const q = url.searchParams.get('lang'), ref = /^https?:\/\/[^/]+\/(vi|en|ja)(\/|$)/.exec(String(req.headers.referer || ''));
      const lang = conv[1] || (['vi', 'en', 'ja'].includes(q) ? q : '') || (ref ? ref[1] : '') || 'en';
      const out = await (await import('./src/pages/form-success.mjs')).default({ lang });
      return send(req, res, 200, out.html, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' });
    }

    // Link chia se danh sach yeu thich cua web WP: /{lang}/favourite/favourite-detail?ids=1,2&IdProject=3 (chuyen vien gui khach qua
    // email/Zalo, nam trong o FavoriteLink cua yeu cau tu van cu; web WP tra 200) -> 301 sang trang danh sach moi, giu ?ids (13/12/2026).
    const favd = /^(?:\/(vi|en|ja))?\/favourite\/favourite-detail\/?$/i.exec(pathname);
    if (favd) {
      const ids = (url.searchParams.get('ids') || '').split(',').map((x) => parseInt(x, 10)).filter((x) => x > 0).slice(0, 40);
      return redirect(res, `/${(favd[1] || 'en').toLowerCase()}/danh-sach-yeu-thich${ids.length ? '?ids=' + ids.join(',') : ''}`);
    }
    // "/index.php" (trang chu WordPress cu, web WP tra 200) -> 301 ve trang chu.
    if (pathname === '/index.php') return redirect(res, '/' + url.search);
    // URL cu (Admin LogUrlSite > snapshot data/legacy-redirects.json, src/redirects.mjs) -> 1 buoc 301 sang URL moi, ke ca khi dich lai nam
    // trong bang; "/page/N" cua URL cu -> trang dau cua dich (23/12/2026). Tra ca duong dan co duoi ".html" cua web cu.
    const legacy = await requestTarget(pathname);
    if (legacy) return redirect(res, legacy + (dropOldListQuery(legacy, url.search) || url).search);

    // Dang chuan: "/" cuoi, "/en" -> "/", thieu tien to, goc biet thu -> goc can ho, trang tong quan da gop.
    if (!pathname.includes('.')) {
      const c = canonicalPath(pathname);
      const merged = MERGED.get(redirectKey(c || pathname));
      if (merged) return redirect(res, merged + url.search);
      if (c && c !== pathname) return redirect(res, c + url.search);
    }

    const { lang, path: p, prefixed } = splitLang(pathname);
    if (!prefixed && pathname !== '/') return notFound(req, res, 'en', p);
    // Goc cheo ngon ngu ("/en/cho-thue-can-ho", "/vi/about-us") = 404 nhu web chinh
    const root = p.split('/')[1] || '';
    if (lang === 'vi' ? ROOTS_EN.includes(root) : ROOTS_VI.includes(root)) return notFound(req, res, lang, p);

    const r = route(lang, p);
    if (!r) return notFound(req, res, lang, p);
    const [name, params] = r;
    const mod = await pageModules[name]();
    const out = await mod.default({ lang, path: p, rawPath: pathname, url, query: Object.fromEntries(url.searchParams), params, req });
    if (out.redirect) return redirect(res, out.redirect, out.status || 301);
    if (old && (out.status || 200) === 200) return redirect(res, pathname + url.search); // trang co that -> 301; trang 404 / 410 / 503 thi tra dung ma do
    const headers = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': out.status === 503 ? 'no-store' : 'no-cache' };
    if (out.status === 503) headers['Retry-After'] = '120';
    return send(req, res, out.status || 200, out.html, headers);
  } catch (e) {
    // 9/12: khong in chi tiet loi (stack, duong dan thu muc may chu) ra trang nua - chi ghi log kem ma loi.
    const id = crypto.randomBytes(4).toString('hex');
    console.error(`[500 ${id}]`, new Date().toISOString(), req.method, req.url, e);
    if (res.headersSent) { res.destroy(); return; }
    const p = url?.pathname || '';
    if (p.startsWith('/api/')) return send(req, res, 500, JSON.stringify({ ok: false, error: 'server', id }), { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    const lang = /^\/vi(\/|$)/.test(p) ? 'vi' : /^\/ja(\/|$)/.test(p) ? 'ja' : 'en';
    send(req, res, 500, errorPage(lang, id), { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' });
  } finally {
    if (process.env.PP_LOG) console.log(req.method, keyText() ? req.url.replaceAll(keyText(), '{ma}') : req.url, Date.now() - t0 + 'ms');
  }
});

// 18/12/2026 (sau go-live, bao cao 404 cua Search Console): Google van giu URL kieu cu co backlink - "/vi/du-an/{ten}-{id}",
// "/vi/blogs/{alias}-{id}", "/vi/can-ho/{ten}-{id can}", goc cheo ngon ngu "/en/cho-thue-can-ho/.../{toa}-{id}", "/en/blog"...
// Truoc khi tra 404: neu bo sua link trong bai viet (src/link-fix.mjs fixHref) biet CHAC URL moi -> 301 sang do.
// Khong biet chac (fixHref tra null / '' / chinh URL do) -> van 404 nhu cu. Chi GET/HEAD; chi duong dan noi bo.
async function oldUrlTarget(req, lang) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return null;
  try {
    const u = new URL(req.url, 'http://x');
    let redirects = null;
    try { redirects = await getRedirectMap(); } catch { /* API loi: chi dung bang file */ }
    const to = (await import('./src/link-fix.mjs')).fixHref(u.pathname, lang, redirects);
    if (!to || !to.startsWith('/') || to.startsWith('//') || redirectKey(to) === redirectKey(u.pathname)) return null;
    return to + (to.includes('?') ? '' : (dropOldListQuery(to, u.search) || u).search);
  } catch { return null; }
}

async function unavailableHtml(lang) {
  const [{ layout }, { unavailableBody }, { ROBOTS_NOINDEX }] = await Promise.all([import('./src/layout.mjs'), import('./src/page-parts.mjs'), import('./src/seo.mjs')]);
  return layout({ lang, title: 'Property Plus', robots: ROBOTS_NOINDEX, body: unavailableBody(lang) });
}

async function notFound(req, res, lang, p) {
  const to = await oldUrlTarget(req, lang);
  if (to) return redirect(res, to);
  // Admin dung va server vua bat lai (chua co bang chuyen huong): URL nay co the la URL cu -> bao thu lai sau, khong 404 (23/12/2026).
  if (redirectsUnknown()) return send(req, res, 503, await unavailableHtml(lang), { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': '120' });
  const nf = await import('./src/pages/notfound.mjs');
  const out = await nf.default({ lang, path: p });
  return send(req, res, 404, out.html, { 'Content-Type': 'text/html; charset=utf-8' });
}

server.listen(...(IIS_PORT ? [PORT, '127.0.0.1'] : [PORT]), () => {
  console.log(`PropertyPlus Resi -> http://localhost:${PORT}${IIS_PORT ? ' (behind IIS)' : ''}`);
  // GTM bat ma form van chay thu: khach gui form thay "da gui" nhung lead KHONG toi Admin; chuyen doi Google Ads cung khong duoc dem
  // (site.js/service.js chi goi ppTrackConversion khi gui that). Thuong la quen dat PP_LIVE_FORMS=1 khi len chinh thuc.
  if (GTM_ID && process.env.PP_LIVE_FORMS !== '1') console.warn(`[CANH BAO] GTM ${GTM_ID} dang bat nhung PP_LIVE_FORMS chua bat: form chi chay thu (lead khong gui ve Admin, khong dem chuyen doi Google Ads). Len chinh thuc thi dat PP_LIVE_FORMS=1 trong web.config.`);
  // 23/12/2026: goi san ba dia chi luon ton tai. Web khoi dong lai dung luc Admin loi thi nhan ra ngay (src/api-gone.mjs can 3 dia chi), khach dau
  // tien nhan ban luu tren dia thay vi 404.
  import('./src/api.mjs').then((m) => Promise.all([m.getRedirectMap(), m.getHeader('vi'), m.getFooter('vi')])).catch(() => {});
  // Dung chi muc can ho (ban do day du) o nen, khong chan phuc vu.
  import('./src/apt-index.mjs').then((m) => m.index()).catch(() => {});
  // Chu cua anh VI / JA (src/photo-text.mjs): doc san tu dia luc bat, de luot khach dau khong phai cho.
  import('./src/photo-text.mjs').then((m) => m.photoTextStats()).catch(() => {});
  // Ty gia USD/VND (gia VND quy doi tham khao): sang thang moi tu lay so ngay 1 cua Vietcombank, khong chan phuc vu (src/fx.mjs).
  import('./src/fx.mjs').then((m) => m.startFx()).catch(() => {});
  startVisitLog(); // Ghi luot khach (viec 83): chi chay tren web that, dieu kien o src/visit-log.mjs
  // Tu bao Bing khi trang them / sua / go (viec 67). Mac dinh tat; dieu kien bat: src/indexnow.mjs.
  try { startIndexNow({ sitemap: sitemapXml, base: `http://127.0.0.1:${PORT}`, origin: ORIGIN, noindex: SITE_NOINDEX }); } catch (e) { console.warn('[indexnow]', e.message); }
});
