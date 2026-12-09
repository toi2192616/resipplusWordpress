// Server Node thuan (khong phu thuoc npm) cho ban thiet ke lai PropertyPlus Resi (can ho cho thue cao cap, vi/en/ja).
// Goi cung API .NET voi theme WordPress Resi va GIU NGUYEN he thong URL cua propertyplus.com.vn (SEO). Chay: node server.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { splitLang, ROOT as LIST_ROOT, ABOUT, CONTACT, OURS } from './src/i18n.mjs';
import { getRedirectMap, redirectKey } from './src/api.mjs';
import { ORIGIN, SITE_NOINDEX } from './src/seo.mjs';
import { staticEntry, compressed } from './src/assets.mjs';
import { INLINE_DIR, INLINE_NAME } from './src/inline-img.mjs';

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
  // Dich vu / Chu nha: alias doi chieu theo ngon ngu trong pages/service.mjs (khong khop -> 404).
  if ((s[0] === 'service' || s[0] === 'owner') && s.length === 2) return ['service', { kind: s[0], seg: s[1] }];
  return null;
}

function send(req, res, status, body, headers = {}) {
  if (SITE_NOINDEX) headers = { ...headers, 'X-Robots-Tag': 'noindex, nofollow' };
  const buf = Buffer.isBuffer(body) ? body : Buffer.from(body);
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

async function readBody(req, limit = 100_000) {
  const chunks = []; let n = 0;
  for await (const c of req) { n += c.length; if (n > limit) throw new Error('body too large'); chunks.push(c); }
  return Buffer.concat(chunks).toString('utf8');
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

// Bang chuyen huong URL cu: snapshot cua theme (data/legacy-redirects.json) + Admin LogUrlSite (Admin thang khi trung khoa).
let legacyFile = null;
async function legacyTarget(pathname) {
  if (!legacyFile) {
    legacyFile = new Map();
    try { for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(path.join(DIR, 'data', 'legacy-redirects.json'), 'utf8')))) legacyFile.set(redirectKey(k), v); } catch { /* khong co file */ }
  }
  const key = redirectKey(pathname);
  let admin = null;
  try { admin = await getRedirectMap(); } catch { /* API loi: dung file */ }
  const to = admin?.get(key) || legacyFile.get(key);
  if (!to) return null;
  const clean = to.replace(/^https?:\/\/(www\.)?propertyplus\.com\.vn/i, '').replace(/(.)\/+$/, '$1');
  return redirectKey(clean) === key ? null : clean;
}

// Goc chi co o ban Viet / chi o ban EN-JA / dung chung (giong inc/url-canonical.php).
const ROOTS_VI = ['cho-thue-can-ho', 've-chung-toi', 'lien-he', 'biet-thu-cho-thue', 'du-an-cua-chung-toi'];
const ROOTS_EN = ['rental-apartment', 'about-us', 'contact', 'villa-for-rent', 'our-residences'];
const ROOTS_SHARED = ['blogs', 'blog', 'service', 'owner', 'danh-sach-yeu-thich', 'favourite', 'street', 'easy-living', 'author', 'buildings'];
// Trang tong quan da gop vao trang du an (28/11/2026, Lotte).
const MERGED = new Map([
  ['/vi/cho-thue-can-ho/ha-noi/tong-quan-ve-can-ho-cho-thue-o-lotte-the-residence-ha-noi', '/vi/cho-thue-can-ho/ha-noi/quan-ba-dinh/lotte-the-residence-hanoi-80'],
  ['/en/rental-apartment/ha-noi/overview-of-apartment-for-rent-in-lotte-the-residence-hanoi', '/en/rental-apartment/ha-noi/ba-dinh-district/lotte-the-residence-hanoi-80'],
]);

/** Dang chuan cua duong dan (null = khong phai route cua site). */
function canonicalPath(p) {
  if (p === '' || p === '/') return '/';
  let c = '/' + p.replace(/^\/+|\/+$/g, '');
  const dbl = c.indexOf('//');
  if (dbl > 0) c = c.slice(0, dbl);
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

const server = http.createServer(async (req, res) => {
  const t0 = Date.now();
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname;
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
    if (pathname === '/favicon.ico') return serveStatic(req, res, '/assets/img/favicon.png') || send(req, res, 404, '');
    if (pathname === '/robots.txt') return send(req, res, 200, robotsTxt(), { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' });
    if (/^\/(sitemap\.xml|sitemaps\/sitemap_(products|posts|pages|quan|type|villa)\.xml)$/.test(pathname)) {
      const xml = await (await import('./src/sitemap.mjs')).sitemapFor(pathname);
      if (xml) return send(req, res, 200, xml, { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' });
      return send(req, res, 503, 'Sitemap temporarily unavailable', { 'Content-Type': 'text/plain', 'Retry-After': '300' });
    }

    // API noi bo (JSON)
    if (pathname.startsWith('/api/')) {
      const api = await import('./src/api-routes.mjs');
      const handler = api.routes[pathname];
      if (!handler) return send(req, res, 404, '{"error":"not found"}', { 'Content-Type': 'application/json' });
      const body = req.method === 'POST' ? await readBody(req, pathname === '/api/owner-register' ? 8_000_000 : 100_000) : ''; // dang ky cho thue: kem anh base64
      const lang = ['vi', 'en', 'ja'].includes(url.searchParams.get('lang')) ? url.searchParams.get('lang') : 'en';
      const out = await handler({ req, url, body, lang });
      return send(req, res, out.status || 200, JSON.stringify(out.json), { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': out.cache ? `public, max-age=${out.cache}` : 'no-store', 'X-Robots-Tag': 'noindex' });
    }

    // URL cu (bang LogUrlSite / snapshot) -> 1 buoc 301 sang URL moi. Tra ca duong dan co duoi ".html" cua web cu.
    const legacy = await legacyTarget(pathname);
    if (legacy) return redirect(res, legacy + url.search);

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
    const headers = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': out.status === 503 ? 'no-store' : 'no-cache' };
    if (out.status === 503) headers['Retry-After'] = '120';
    return send(req, res, out.status || 200, out.html, headers);
  } catch (e) {
    console.error('[500]', req.url, e);
    send(req, res, 500, `<!doctype html><meta charset=utf-8><meta name=robots content=noindex><title>Error</title><body style="font:16px system-ui;padding:40px"><h1>Something went wrong</h1><p>Please try again in a moment.</p><pre style="white-space:pre-wrap;color:#777">${String(e?.stack || e).replace(/</g, '&lt;')}</pre>`, { 'Content-Type': 'text/html; charset=utf-8' });
  } finally {
    if (process.env.PP_LOG) console.log(req.method, req.url, Date.now() - t0 + 'ms');
  }
});

async function notFound(req, res, lang, p) {
  const nf = await import('./src/pages/notfound.mjs');
  const out = await nf.default({ lang, path: p });
  return send(req, res, 404, out.html, { 'Content-Type': 'text/html; charset=utf-8' });
}

server.listen(...(IIS_PORT ? [PORT, '127.0.0.1'] : [PORT]), () => {
  console.log(`PropertyPlus Resi -> http://localhost:${PORT}${IIS_PORT ? ' (behind IIS)' : ''}`);
  // Dung chi muc can ho (ban do day du) o nen, khong chan phuc vu.
  import('./src/apt-index.mjs').then((m) => m.index()).catch(() => {});
});
