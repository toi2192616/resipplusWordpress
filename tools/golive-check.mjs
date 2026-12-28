#!/usr/bin/env node
// Kiem tra web moi SAU KHI gan ten mien chinh (hoac chay thu ban production tren may truoc khi giao Dev A).
//   Web chinh:  node tools/golive-check.mjs --base https://propertyplus.com.vn --commit 02de5ac
//   Tren may:   node tools/golive-check.mjs --base http://localhost:3290 --commit 02de5ac --gtm GTM-TEST000 --pace 150
//               (server chay: NODE_ENV=production PP_GTM_ID=GTM-TEST000 PORT=3290 node server.mjs - KHONG dung GTM that khi thu)
//   Server thu (loikaka, PP_NOINDEX=1): node tools/golive-check.mjs --base https://loikaka.propertyplus.com.vn --commit 02de5ac --test-server --pace 500
//               (--test-server: PHAI noindex + robots chan het + KHONG GTM; bo qua www/http vi di qua Cloudflare se vao web chinh)
// Tuy chon: --gtm GTM-WRVHCF8Q (ma GTM phai co), --pace 1000 (ms giua 2 request, web chinh ~1 request/giay), --min-urls 2000.
// Chi GET (khong gui form, khong goi duong dan cua cua hau WP). Thoat ma 1 neu co muc LOI.
import http from 'node:http';
import https from 'node:https';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const BASE = String(arg('base', 'https://propertyplus.com.vn')).replace(/\/+$/, '');
const COMMIT = arg('commit', '');
const GTM = arg('gtm', 'GTM-WRVHCF8Q');
const PACE = Number(arg('pace', '1000'));
const MIN_URLS = Number(arg('min-urls', '2000'));
const ORIGIN = 'https://propertyplus.com.vn';
const ADMIN = 'https://admin.propertyplus.com.vn';
const LOCAL = !BASE.startsWith(ORIGIN);
const TEST = process.argv.includes('--test-server');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36 pp-golive-check';
const SPAM = /testmordahead|casinotest2|hermes-bridge/i;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0, warns = 0;
const ok = (cond, msg) => { if (!cond) fails++; console.log((cond ? 'OK   ' : 'LOI  ') + msg); return cond; };
const warn = (cond, msg) => { if (!cond) warns++; console.log((cond ? 'OK   ' : 'CHU Y ') + msg); return cond; };

/** GET khong theo redirect. url tuyet doi hoac duong dan (noi vao BASE). host = ghi de Host (thu www tren may). */
async function get(u, { host, accept } = {}) {
  await sleep(PACE);
  const url = new URL(/^https?:/.test(u) ? u : BASE + u);
  const lib = url.protocol === 'https:' ? https : http;
  const t0 = Date.now();
  return new Promise((resolve) => {
    const req = lib.request(url, { method: 'GET', headers: { 'User-Agent': UA, Accept: accept || 'text/html,*/*', ...(host ? { Host: host } : {}) }, timeout: 60000 }, (res) => {
      let ttfb = Date.now() - t0; const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ s: res.statusCode, h: res.headers, b: Buffer.concat(chunks).toString('utf8'), ttfb }));
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', (e) => resolve({ s: 0, h: {}, b: '', err: e.message, ttfb: Date.now() - t0 }));
    req.end();
  });
}
/** So URL theo dang chuan (sitemap ghi chu Nhat tho, canonical ghi dang %E3..) */
const same = (a, b) => { try { return new URL(a).href === new URL(b).href; } catch { return a === b; } };
const local = (u) => (LOCAL ? u.replace(ORIGIN, BASE) : u);
const attr = (html, re) => { const m = html.match(re); return m ? m[1].replace(/&amp;/g, '&') : ''; };
const canonicalOf = (b) => attr(b, /<link[^>]+rel="canonical"[^>]+href="([^"]+)"/i) || attr(b, /<link[^>]+href="([^"]+)"[^>]+rel="canonical"/i);
const idxOk = (r) => (TEST ? noindex(r) : !noindex(r)); // server thu phai noindex, web chinh khong duoc noindex
const noindex = (r) => /noindex/i.test(String(r.h['x-robots-tag'] || '')) || /<meta[^>]+name="robots"[^>]+content="[^"]*noindex/i.test(r.b);
/** Email that tren trang (ke ca khi Cloudflare Email Obfuscation ma hoa thanh data-cfemail / #hex). */
function emails(b) {
  const out = new Set((b.match(/[a-z0-9._-]+@propertyplus\.com\.vn/gi) || []).map((e) => e.toLowerCase()));
  const dec = (hex) => { const k = parseInt(hex.slice(0, 2), 16); let s = ''; for (let i = 2; i < hex.length; i += 2) s += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16) ^ k); return s; };
  for (const m of b.matchAll(/(?:data-cfemail="|email-protection#)([0-9a-f]{4,})/gi)) out.add(dec(m[1]).toLowerCase());
  return out;
}

console.log(`Kiem tra ${BASE}${LOCAL ? ' (chay thu tren may)' : ''} - ${new Date().toLocaleString('vi-VN')}\n`);

// 1. Phien ban + san sang
{
  const r = await get('/healthz'); let j = {}; try { j = JSON.parse(r.b); } catch {}
  ok(r.s === 200 && j.ready === true, `/healthz ready=${j.ready} units=${j.units} indexAgeMin=${j.indexAgeMin} memoryMB=${j.memoryMB?.rss}`);
  if (COMMIT) ok(String(j.version || '').includes(COMMIT), `Phien ban: ${j.version || r.s}`);
}

// 2. robots.txt
{
  const r = await get('/robots.txt');
  if (TEST) ok(r.s === 200 && /^Disallow:\s*\/\s*$/m.test(r.b), 'robots.txt server thu chan het (Disallow: /)');
  else {
    ok(r.s === 200 && !/^Disallow:\s*\/\s*$/m.test(r.b), 'robots.txt KHONG con "Disallow: /" (khong chan Google)');
    ok(r.b.includes(`Sitemap: ${ORIGIN}/sitemap.xml`), 'robots.txt tro toi sitemap ten mien chinh');
  }
}

// 3. Trang chinh: 200, khong noindex, canonical ten mien chinh, hreflang, GTM, CSP, khong link spam
const KEY = [['/vi', 'vi'], ['/', 'en'], ['/ja', 'ja'], ['/vi/lien-he', 'vi'], ['/en/contact', 'en'], ['/ja/contact', 'ja'], ['/vi/ve-chung-toi', 'vi'], ['/en/about-us', 'en'], ['/ja/about-us', 'ja']];
const pages = {};
for (const [p, l] of KEY) {
  const r = await get(p); pages[p] = r;
  const can = canonicalOf(r.b); const hl = (r.b.match(/hreflang="(vi|en|ja|x-default)"/g) || []).length;
  ok(r.s === 200 && idxOk(r) && can === ORIGIN + (p === '/' ? '/' : p) && hl >= 4 && !SPAM.test(r.b),
    `[${l}] ${p} ${r.s} ${r.ttfb}ms canonical=${can || '-'} hreflang=${hl}${noindex(r) ? ' noindex' : ''}${SPAM.test(r.b) ? ' LINK SPAM' : ''}`);
  if (TEST) ok(!r.b.includes('googletagmanager'), `[${l}] ${p} KHONG nap GTM (server thu)`);
  else ok(r.b.includes(`'${GTM}'`) || r.b.includes(`id=${GTM}`), `[${l}] ${p} co GTM ${GTM}`);
  ok(!!r.h['content-security-policy'] && r.h['x-content-type-options'] === 'nosniff', `[${l}] ${p} co header bao mat (CSP, nosniff)`);
}
if (!TEST) ok(/<meta[^>]+name="google-site-verification"/i.test(pages['/vi'].b), 'Trang chu co the xac minh Search Console');

// 4. Noi dung moi nhat (16/12): email chi Hoa, tieu su lanh dao
for (const p of ['/vi/lien-he', '/en/contact', '/ja/contact']) {
  const e = emails(pages[p].b);
  ok(e.has('hoa.tran@propertyplus.com.vn') && e.has('katsu@propertyplus.com.vn'), `${p} email tu van vien: ${[...e].join(', ')}`);
}
ok(pages['/vi/lien-he'].b.includes('0866 923 923'), '/vi/lien-he co so CSKH 0866 923 923');
{
  const b = pages['/vi/ve-chung-toi'].b;
  ok(b.includes('Hơn 15 năm') && b.includes('Daewoo') && b.includes('Giám đốc Sales &amp; Marketing') && !/Janadeco/i.test(b), '/vi/ve-chung-toi tieu su moi (15 nam, Daewoo, bo Janadeco)');
}

// 4b. Du lieu tu Admin (23/12/2026): sang 23/12 Publish backend ma chua chay file .sql them cot -> GetIndexProvince tra /Error, 3 trang Ha Noi van 200
//     nhung mat tieu de + bai viet, khong muc nao o tren bao loi. Kiem ca trang (tieu de mac dinh) lan API (3xx = Admin loi hoac bat dang nhap).
//     Tu viec 28 trang hien ban du phong cua goi web khi Admin loi (tieu de van dep) -> phai hoi them /healthz va noi dung API, khong tin rieng trang.
for (const [p, md] of [['/vi/cho-thue-can-ho/ha-noi', 'Tìm căn hộ cho thuê'], ['/en/rental-apartment/ha-noi', 'Find apartments for rent'], ['/ja/rental-apartment/ha-noi', '賃貸アパートを探す']]) {
  const r = await get(p); const ti = attr(r.b, /<title>([^<]*)/i);
  ok(r.s === 200 && ti && !ti.startsWith(md), `${p} tieu de rieng: ${ti || r.s}`);
}
{ // hoi ngay sau khi mo ba trang: /healthz ghi nguon cua lan mo gan nhat
  let hub = null; try { hub = JSON.parse((await get('/healthz', { accept: 'application/json' })).b).provinceTitle; } catch { /* khong doc duoc */ }
  if (!hub) warn(false, '/healthz khong co provinceTitle (ban web cu?): chua biet trang tinh lay du lieu tu dau');
  else ok(!hub.default.length, `/healthz trang tinh thieu ban ghi Admin: ${hub.default.join(', ') || 'khong'}${hub.fallback?.length ? ` (dang hien ban du phong cua goi web: ${hub.fallback.join(', ')})` : ''}`);
}
for (const p of ['/vi/Home/GetIndex', '/vi/Reference/GetIndexProvince?alias=ha-noi', '/en/Reference/GetIndexProvince?alias=ha-noi', '/ja/Reference/GetIndexProvince?alias=ha-noi',
  '/vi/Reference/GetIndex?province=ha-noi&alias=quan-tay-ho', '/vi/Project/Detail?id=16', '/vi/Blogs/GetDetail?id=31&alias=x', '/Home/GetLogUrlSite']) {
  const r = await get(ADMIN + p, { accept: 'application/json' });
  let good = r.s === 200 && /^\s*\{/.test(r.b), why = '';
  if (good && p.includes('GetIndexProvince')) { // 200 nhung ban ghi rong cung la thieu du lieu
    let d = null; try { d = JSON.parse(r.b).result?.dataSelected; } catch { /* khong phai JSON */ }
    if (!(d?.metaTitle || d?.title) || !d?.content) { good = false; why = 'ban ghi trang tinh thieu tieu de hoac bai viet'; }
  }
  ok(good, `API ${p} ${r.s} ${r.h.location || ''}${why}`);
}

// 5. Chuyen huong: www -> ten mien chinh, http -> https, URL cu
{
  if (TEST) console.log('--   www/http: bo qua tren server thu');
  else {
  const r = LOCAL ? await get('/vi?x=1', { host: 'www.propertyplus.com.vn' }) : await get('https://www.propertyplus.com.vn/vi?x=1');
  ok(r.s === 301 && r.h.location === `${ORIGIN}/vi?x=1`, `www -> ${r.s} ${r.h.location || ''}`);
  }
}
if (!LOCAL) {
  const r = await get('http://propertyplus.com.vn/vi');
  warn([301, 308].includes(r.s) && String(r.h.location || '').startsWith('https://'), `http -> https: ${r.s} ${r.h.location || ''}`);
}
for (const [p, end] of [
  ['/favourite/favourite-detail', '/en/danh-sach-yeu-thich'],
  ['/vi/favourite/favourite-detail?ids=5', '/vi/danh-sach-yeu-thich?ids=5'],
  ['/vi/Project/Detail/533', '/rose-garden-residences-533'],
  ['/vi/cho-thue-can-ho/ha-noi/thuan-tien-di-khu-cn', '/thuan-tien-di-khu-cong-nghiep'],
]) {
  const r = await get(p); ok(r.s === 301 && String(r.h.location || '').endsWith(end), `URL cu ${p} -> ${r.s} ${r.h.location || ''}`);
}

// 6. WordPress da tat han (khong con wp-json / trang dang nhap tren ten mien chinh)
for (const p of ['/wp-json/', '/wp-login.php', '/xmlrpc.php', '/wp-admin/']) {
  const r = await get(p); ok(r.s !== 200 && !/csc\\?\/v1|wp-login|wordpress/i.test(r.b), `${p} -> ${r.s} (khong con WordPress)`);
}

// 6b. Dia chi danh sach cua web WordPress cu (?paged=, ?sort=) -> dung 1 buoc 301 ve trang chinh; /page/N chi la danh sach, noindex (viec 35, 24/12/2026)
{
  const V = '/vi/cho-thue-can-ho', E = '/en/rental-apartment', J = '/ja/rental-apartment';
  for (const [from, to] of [
    [`${V}/ha-noi/can-ho-chung-cu?sort=2&paged=3`, `${V}/ha-noi/can-ho-chung-cu`], [`${E}/ha-noi/2-bedroom-apartment-hanoi?paged=2&sort=2`, `${E}/ha-noi/2-bedroom-apartment-hanoi`],
    [`${E}/ha-noi?sort=2&paged=3`, `${E}/ha-noi`], [`${V}?paged=2`, V], [`${V}/ha-noi/quan-tay-ho?paged=6&sort=2&utm_source=x`, `${V}/ha-noi/quan-tay-ho?utm_source=x`],
    [`${V}/ha-noi/quan-ba-dinh/hazuki-apartment-606?sort=2`, `${V}/ha-noi/quan-ba-dinh/hazuki-apartment-606`], [`${J}/ha-noi/japanese-area?paged=2&sort=2`, `${J}/ha-noi/Japanese-area`],
  ]) {
    const r = await get(from), loc = String(r.h.location || '').replace(ORIGIN, ''), d = r.s === 301 ? await get(loc) : r;
    ok(r.s === 301 && loc === to && d.s === 200, `Link cu ${from} -> ${r.s} ${loc || '-'} (${d.s})`);
  }
  for (const p of [V, E, J]) { const r = await get(p); ok(r.s === 200 && idxOk(r) && canonicalOf(r.b) === `${ORIGIN}${p}/ha-noi`, `${p}: canonical = trang Ha Noi (viec 72)`); }
  const f = await get(`${V}/ha-noi/quan-tay-ho?bedroom_qty=2`); ok(f.s === 200, `Bo loc cua khach khong bi chuyen: ${f.s}`);
  for (const [p, no] of [[`${V}/ha-noi/can-ho-chung-cu`, 'Trang 2'], [`${E}/ha-noi/condo`, 'Page 2'], [`${J}/ha-noi/condo`, '2ページ目']]) {
    const one = await get(p), r = await get(`${p}/page/2`), h1 = attr(r.b, /<h1[^>]*>([\s\S]*?)<\/h1>/);
    ok(one.s === 200 && idxOk(one) && /class="finder__article"/.test(one.b) && /<link rel="alternate" hreflang/.test(one.b), `${p}: trang dau con bai viet, hreflang, index`);
    ok(r.s === 200 && noindex(r) && canonicalOf(r.b) === `${ORIGIN}${p}/page/2` && h1.includes(no) && !/class="finder__article"/.test(r.b) && !/<link rel="alternate" hreflang/.test(r.b) && r.b.includes(`data-first><a href="${p}"`) && r.b.includes(`href="${p}/page/3"`),
      `${p}/page/2: noindex, H1 "${no}", khong bai viet, khong hreflang, con link trang 1 va 3`);
  }
}

// 7. 404 dung
for (const p of ['/en/zzz-not-here', '/en/blog/xyz-99999999', '/en/easy-living/99999999']) {
  const r = await get(p); ok(r.s === 404, `404: ${p} -> ${r.s}`);
}

// 8. Sitemap: du URL, dung ten mien, mau tu moi sitemap con = 200 + tu tro canonical + khong noindex.
//    Trang tong quan toa nha canonical sang trang du an chi bi loai khoi sitemap sau khi server tra cuu xong (vai chuc phut sau khi khoi dong) -> CHU Y, khong phai LOI.
{
  const r = await get('/sitemap.xml');
  const kids = [...r.b.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  // Tu 21/12/2026 sitemap.xml goc la <sitemapindex> chuan (truoc do la urlset nen Google khong tu mo cac file con).
  ok(r.s === 200 && r.b.includes('<sitemapindex') && kids.length >= 3 && kids.every((k) => /\.xml$/.test(k)), `sitemap.xml ${r.s}: sitemapindex, ${kids.length} sitemap con`);
  let total = 0, wrongHost = 0; const sample = [];
  for (const k of kids) {
    const c = await get(local(k)); const locs = [...c.b.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim().replace(/&amp;/g, '&'));
    total += locs.length; wrongHost += locs.filter((u) => !u.startsWith(ORIGIN + '/')).length;
    ok(c.s === 200 && locs.length > 0, `  ${k.replace(ORIGIN, '')} ${c.s}: ${locs.length} URL`);
    if (locs.length) sample.push(locs[0], locs[Math.floor(locs.length / 2)]);
  }
  ok(total >= MIN_URLS && wrongHost === 0, `Tong ${total} URL trong sitemap (can >= ${MIN_URLS}), sai ten mien: ${wrongHost}`);
  for (const u of sample) {
    const p = await get(local(u)); const can = canonicalOf(p.b);
    (p.s === 200 && !same(can, u) && idxOk(p) && !SPAM.test(p.b) ? warn : ok)(p.s === 200 && same(can, u) && idxOk(p) && !SPAM.test(p.b), `  mau ${u.replace(ORIGIN, '')} ${p.s} ${p.ttfb}ms${!same(can, u) ? ' canonical=' + can : ''}${noindex(p) && !TEST ? ' NOINDEX' : ''}`);
  }
}

// 9. Tep phu
for (const p of ['/llms.txt', '/favicon.ico']) { const r = await get(p); ok(r.s === 200, `${p} -> ${r.s}`); }
{
  const b = pages['/vi'].b; const css = attr(b, /<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/i); const js = attr(b, /<script[^>]+src="(\/assets\/[^"]+)"/i); // bo qua script Cloudflare tu chen (/cdn-cgi/)
  for (const a of [css, js].filter(Boolean)) { const r = await get(a); ok(r.s === 200 && /max-age=\d{5,}/.test(String(r.h['cache-control'] || '')), `Tai nguyen ${a} -> ${r.s} cache=${r.h['cache-control'] || '-'}`); }
}

// 10. 25 trang nhieu click nhat (Search Console 18/11-16/12/2026): phai 200 + tu tro canonical, hoac 301 sang trang 200 tu tro canonical.
const TOP = [
  '/vi/blog/Top-3-khu-vuc-co-cong-dong-nguoi-Nhat-sinh-song-tai-Ha-Noi-109',
  '/vi',
  '/ja/blog/Top-3-areas-with-a-large-Korean-community-in-Hanoi-106',
  '/en/blog/Top-3-areas-with-a-large-Korean-community-in-Hanoi-106',
  '/',
  '/vi/blog/nhung-noi-tot-nhat-tim-nha-cho-nguoi-nuoc-ngoai-thue-o-ha-noi-99',
  '/vi/cho-thue-can-ho/ha-noi/quan-ba-dinh/lotte-the-residence-hanoi-80',
  '/ja/blog/top-3-areas-with-japanese-community-living-in-Hanoi-109',
  '/vi/blog/Top-3-khu-vuc-co-dong-cong-dong-nguoi-Han-tai-Ha-Noi-106',
  '/vi/blog/nhung-toa-can-ho-dich-vu-chuan-nhat-tai-ha-noi-131',
  '/vi/cho-thue-can-ho/ha-noi/quan-ba-dinh/the-five-residences-hanoi-927',
  '/en/rental-apartment/ha-noi/dong-da-district/qapartment-725',
  '/ja',
  '/ja/blog/Top-06-prestigious-internation-school-in-Hanoi-city-66',
  '/ja/rental-apartment/ha-noi',
  '/ja/rental-apartment/ha-noi/cheap-apartments',
  '/vi/blog/top-3-khu-vuc-co-nhieu-nguoi-nuoc-ngoai-sinh-song-tai-tay-ho-139',
  '/vi/cho-thue-can-ho/ha-noi/be-boi-gym',
  '/vi/cho-thue-can-ho/ha-noi/quan-long-bien/the-authentic-280',
  '/vi/cho-thue-can-ho/ha-noi/the-authentic-haseko-long-bien-residence',
  '/vi/easy-living/320',
  '/vi/blog/dia-diem-mua-sam-tai-ha-noi-duoc-nguoi-nuoc-ngoai-yeu-thich-227',
  '/vi/blog/Top-06-truong-quoc-te-uy-tin-tai-Ha-Noi-66',
  '/vi/cho-thue-can-ho/ha-noi/quan-hoan-kiem',
  '/vi/cho-thue-can-ho/ha-noi/studio',
];
for (const p of TOP) {
  let r = await get(p), dest = ORIGIN + p;
  if (r.s === 301 && r.h.location) { dest = new URL(r.h.location, ORIGIN + '/').href.replace(BASE, ORIGIN); r = await get(local(dest)); }
  const can = canonicalOf(r.b);
  // Trang tong quan toa nha (Admin loai 4) canonical sang trang du an la CO Y (46a883b) -> CHU Y, khong phai LOI.
  (r.s === 200 && can.startsWith(ORIGIN + '/') && idxOk(r) ? warn : ok)(r.s === 200 && can === dest && idxOk(r), `Top ${p}${dest !== ORIGIN + p ? ' -> ' + dest.replace(ORIGIN, '') : ''} ${r.s}${can !== dest ? ' canonical=' + can : ''}${noindex(r) && !TEST ? ' NOINDEX' : ''}`);
}

console.log(`\nKet qua: ${fails ? fails + ' LOI' : 'khong co loi'}${warns ? ', ' + warns + ' chu y' : ''}.`);
process.exit(fails ? 1 : 0);
