// Sitemap: PROXY cua Admin, giong theme WP Resi (inc/sitemap-admin.php, 5/11/2026). Admin phuc vu san:
//   {ADMIN}/sitemap.xml (urlset liet ke 6 file con) va {ADMIN}/sitemaps/sitemap_{products,posts,pages,quan,type,villa}.xml
// <loc> trong do da la URL domain chinh -> giu nguyen. Chi khi chay o host khac (PP_ORIGIN, vd may local) moi doi domain de bam thu.
// Search Console da nop dung cac URL nay tren domain chinh: khong doi ten file, khong redirect.
// Cache trong bo nho: < 30 phut dung ngay; Admin loi / cham -> ban cu (toi da 7 ngay, src/api-health.mjs); chua co gi -> null (server tra 503 + Retry-After).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ADMIN } from './util.mjs';
import { getReference } from './api.mjs';
import { guarded, checkStatus } from './api-health.mjs';
import { ORIGIN, ldLatest } from './seo.mjs';
import { index, unitsOfProject, aptPath, viBuildingPath } from './apt-index.mjs';
import { projectNoindex, indexOff } from './project-robots.mjs';
import { warmProjectRobots, warmLandingCanon } from './models.mjs';
import { landingCanonKnown, landingCanonStale, realLanding } from './landing-memory.mjs';
import { isChildPost } from './blog-rows.mjs';

const NAMES = new Set(['products', 'posts', 'pages', 'quan', 'type', 'villa']);
const FRESH = 30 * 60 * 1000, STALE = 7 * 24 * 3600 * 1000, LIMIT = 25000;
const MAIN = 'https://propertyplus.com.vn';
const store = new Map(); // name -> { at, body }

/** opts.redirectOf(path) -> duong dich (bang chuyen huong cua server.mjs) hoac null. */
export async function sitemapFor(pathname, opts = {}) {
  const m = /^\/(?:sitemap\.xml|sitemaps\/sitemap_(\w+)\.xml)$/.exec(pathname);
  if (!m) return null;
  const name = m[1] || 'index';
  const unitLang = (/^units_(vi|en|ja)$/.exec(name) || [])[1];
  if (unitLang) return unitSitemap(unitLang, opts.redirectOf);
  const out = async (xml) => {
    const full = name === 'pages' ? await withExtra(xml) : name === 'index' ? withUnitFiles(xml) : xml;
    const done = liftLastmod(await tidy(name, full, opts.redirectOf));
    if (name !== 'index') noteChildDay(name, newestDay(done));
    return local(asIndex(name, done, name === 'index' ? childDays() : {}));
  };
  if (name !== 'index' && !NAMES.has(name)) return null;
  const body = await raw(name);
  return body ? out(body) : null;
}

/** File goc cua Admin (chua lam sach), nho 30 phut; undefined = Admin loi va chua co ban luu. */
async function raw(name) {
  const hit = store.get(name);
  if (hit && Date.now() - hit.at < FRESH) return hit.body;
  const url = `${ADMIN}${name === 'index' ? '/sitemap.xml' : `/sitemaps/sitemap_${name}.xml`}`;
  return guarded(url, hit && Date.now() - hit.at < STALE ? { v: hit.body } : undefined, async () => {
    const r = await fetch(url, { headers: { Accept: 'application/xml, text/xml' }, redirect: 'manual', signal: AbortSignal.timeout(LIMIT) });
    if (r.status >= 400) checkStatus(r);
    const xml = r.status === 200 ? (await r.text()).replace(/^[﻿\s]+/, '') : '';
    if (!/<(urlset|sitemapindex)\b/.test(xml.slice(0, 2000))) throw Object.assign(new Error(`HTTP ${r.status}, khong phai sitemap`), { answered: true });
    store.set(name, { at: Date.now(), body: xml });
    return xml;
  }, false, LIMIT);
}

// Trang chi co tren ban thiet ke moi, Admin chua liet ke: them vao cuoi sitemap_pages neu chua co (8/12/2026).
// /buildings: web chinh (WP) cung tu them 3 trang nay vao sitemap_pages (Admin chua liet ke).
// 11/12/2026 (site-audit I002): them trang chu /vi, /ja (Admin chi liet ke "/") va 3 trang Lien he - deu index duoc, co hreflang.
// 18/12/2026 (sau go-live, kiem tra link menu vs sitemap tren web chinh): 24 trang co link trong menu, 200, tu tro canonical, khong noindex
// nhung Admin khong liet ke - trang chu de tieng Viet, 9 trang chinh sach.
// 28/12/2026 (viec 72): ba trang danh sach goc /{lang}/{goc} thoi khong them nua, canonical cua chung la trang Ha Noi.
// (Trang tong quan toa nha canonical sang du an: CO Y khong them.)
// 24/12/2026: trang khu vuc / loai hinh ban Viet lay them tu data/area-pages.json (tools/area-pages.mjs) - Admin chi liet ke trang bat "Hien thi", nen
// Dao Tan, Ciputra, Times City bi sot. Trang nao Admin da co trong sitemap_quan / sitemap_type thi khong them lan nua.
const LANDING_VI = '/vi/cho-thue-can-ho/ha-noi/';
const areaPages = () => { try { return JSON.parse(fs.readFileSync(AREA_FILE, 'utf8')).pages || []; } catch { return []; } };
const AREA_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'area-pages.json');
const EXTRA_LANDINGS_VI = [...new Set(['be-boi-gym', 'can-ho-cao-cap', 'can-ho-chung-cu', 'can-ho-dich-vu', 'can-ho-gia-re', 'ho-tay', 'mua-sam', 'pho-nguoi-nhat',
  'thuan-tien-di-khu-cong-nghiep', 'thuan-tien-di-truong-quoc-te-nhat', 'truc-bach', 'view-ho',
  ...areaPages().filter((x) => x.kind !== 'beds' && x.alias?.vi).map((x) => x.alias.vi)])].map((a) => `${LANDING_VI}${a}`);
const EXTRA_POLICY = ['Chinh-sach-cho-thue-can-ho-46', 'dieu-khoan-su-dung-44'].flatMap((a) => [`/vi/ve-chung-toi/${a}`, `/en/about-us/${a}`, `/ja/about-us/${a}`])
  .concat(['/vi/ve-chung-toi/chinh-sach-bao-mat-41', '/en/about-us/privacy-policy-41', '/ja/about-us/privacy-policy-41']);
const EXTRA_PAGES = ['/vi', '/ja', '/vi/lien-he', '/en/contact', '/ja/contact', '/vi/du-an-cua-chung-toi', '/en/our-residences', '/ja/our-residences', '/vi/buildings', '/en/buildings', '/ja/buildings',
  ...EXTRA_LANDINGS_VI, ...EXTRA_POLICY];
async function withExtra(xml) {
  const listed = [xml, ...await Promise.all(['quan', 'type'].map((n) => raw(n).catch(() => '')))];
  const add = EXTRA_PAGES.filter((p) => !listed.some((x) => x?.includes(`${MAIN}${p}<`)));
  // lastmod trang khu vuc = ngay sua trong Admin (qua 3 giay chua co thi bo, khong bat Google cho)
  const mod = new Map(), late = new Promise((done) => { setTimeout(done, 3000).unref(); });
  await Promise.race([late, Promise.all(add.filter((p) => p.startsWith(LANDING_VI)).map(async (p) => {
    const d = ldLatest((await getReference('vi', 'ha-noi', p.slice(LANDING_VI.length), true).catch(() => null))?.dataSelected?.dateUpdate);
    if (d) mod.set(p, d);
  }))]);
  const rows = add.map((p) => `<url><loc>${MAIN}${p}</loc>${mod.has(p) ? `<lastmod>${mod.get(p)}</lastmod>` : ''}</url>`).join('');
  return rows ? xml.replace(/<\/urlset>\s*$/, rows + '</urlset>') : xml;
}

// ---- Trang tung can ho (24/12/2026, viec 40): Admin khong liet ke can nao -> web tu sinh tu chi muc can, moi ngon ngu mot tep de do rieng.
// Chi muc chua san sang hoac rong -> null (server tra 503 + Retry-After): tep rong lam Google tuong ca web het can.
// KHONG ghi <lastmod>: API chua co ngay sua that cua can. Chi ghi dia chi trang, khong ghi ten can / anh (ten tep anh co so phong).
const UNIT_FILES = ['vi', 'en', 'ja'].map((l) => `/sitemaps/sitemap_units_${l}.xml`);
/** Them ba tep vao sitemap goc cua Admin (urlset nhu hien nay, hoac sitemapindex neu Admin doi); tep Admin da co thi thoi. */
export function withUnitFiles(xml) {
  const [, root] = /<(urlset|sitemapindex)\b/.exec(xml) || [], tag = root === 'urlset' ? 'url' : 'sitemap';
  const rows = UNIT_FILES.filter((f) => !xml.includes(`${f}<`)).map((f) => `<${tag}><loc>${MAIN}${f}</loc></${tag}>`).join('');
  return xml.replace(new RegExp(`</${root}>\\s*$`), (end) => rows + end);
}

const UNIT_PATH = /^\/(vi|en|ja)(?:\/[^/\s]+){4}\/\d+$/; // du 4 doan: toa chua co quan trong Admin ra "/ha-noi//toa/7191" = 404
/** Duong dan cac can dua vao tep cua mot ngon ngu, ma can moi nhat truoc. noindex(lang, pid): true = trang toa dang noindex. */
export async function unitPaths(items, lang, { redirectOf, noindex = () => null } = {}) {
  const seen = new Set(), out = [];
  for (const x of items.slice().sort((a, b) => b.id - a.id)) {
    if (!x.photo || !(x.price > 0) || noindex(lang, x.pid) === true) continue;
    const p = aptPath(x, lang); // can chua co duong dan tieng Viet -> "/en/...": khong thuoc tep Viet
    if ((UNIT_PATH.exec(p) || [])[1] !== lang) continue;
    if (redirectOf && await Promise.resolve(redirectOf(p)).catch(() => null)) continue;
    // Cac can giong het nhau (gan nhu trung noi dung): chi dua can ma lon nhat. building = thap (Toa A / Toa B) nen khac thap la khac can.
    const twin = [x.pid, x.building, x.floor, x.beds, x.area, x.price].join('|');
    if (seen.has(twin)) continue;
    seen.add(twin);
    out.push(p);
  }
  return out;
}

async function unitSitemap(lang, redirectOf) {
  const items = index()?.items || [], off = new Set();
  const noindex = (l, pid) => { const n = projectNoindex(l, pid); if (n === true) off.add(pid); return n; };
  const paths = await unitPaths(items, lang, { redirectOf, noindex });
  // Toa bi ghi noindex luc chua co can, nay da co -> hoi lai o nen, lan lay sau dung (nhu tidy).
  if (off.size) warmProjectRobots([...off].map((pid) => ({ lang, pid })));
  if (!paths.length) return null;
  return local('<?xml version="1.0" encoding="utf-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + paths.map((p) => `<url><loc>${xmlEsc(new URL(p, MAIN).href)}</loc></url>`).join('\n') + '\n</urlset>\n');
}

// ---- lastmod khong cu hon ngay web moi len (23/12/2026).
// Admin ghi ca 1.725 URL cua sitemap_products chung mot lastmod 27/11/2026 (file dung tu hom do), trong khi moi trang toa nha da doi noi dung
// khi web Node thay web WordPress dem 16 rang 17/12/2026 -> Google tuong khong co gi moi, nhieu toa van la ban doc tu thang 9 - 11.
// Moc = 0 gio 17/12 gio Ha Noi, viet theo +00:00 nhu lastmod cua Admin (luot Google doc web CU trong ngay 16/12 van tinh la cu).
// MOC CO DINH: khong thay bang ngay hom nay, gio khoi dong hay ngay deploy - Google bo qua lastmod cua site co ngay nhay lien tuc.
// Chi doi khi TOAN BO trang doi noi dung that. Admin ghi ngay sua that cua tung trang (moi hon moc) thi ngay do duoc giu nguyen.
export const SITE_RELAUNCH = '2026-12-16T17:00:00+00:00';
const RELAUNCH_MS = Date.parse(SITE_RELAUNCH);

/** lastmod -> mili giay (thieu mui gio = gio Ha Noi); NaN = khong doc duoc. */
function modMs(s) {
  const m = /^(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)(Z|[+-]\d{2}:\d{2})?)?$/.exec(String(s).trim());
  return m ? Date.parse(m[2] ? `${m[1]}T${m[2]}${m[3] || '+07:00'}` : m[1]) : NaN;
}
/** Cu hon moc -> moc (dong chi co ngay thi van chi co ngay); moi hon, hoac khong doc duoc -> giu nguyen van. */
export function liftMod(s) {
  if (!(modMs(s) < RELAUNCH_MS)) return s;
  return String(s).trim().length === 10 ? SITE_RELAUNCH.slice(0, 10) : SITE_RELAUNCH;
}
/** Nang moi <lastmod> co san trong XML; URL khong co lastmod thi khong them. */
export const liftLastmod = (xml) => xml.replace(/<lastmod>([^<]*)<\/lastmod>/g, (all, v) => { const n = liftMod(v); return n === v ? all : `<lastmod>${n}</lastmod>`; });
/** Ngay (YYYY-MM-DD) moi nhat trong mot file con; '' = khong co lastmod nao doc duoc. */
export function newestDay(xml) {
  let best = '', at = -Infinity;
  for (const [, v] of xml.matchAll(/<lastmod>([^<]*)<\/lastmod>/g)) { const t = modMs(v); if (t > at) { at = t; best = v.trim().slice(0, 10); } }
  return best;
}

// Ngay moi nhat cua tung file con, ghi lai moi lan tra file do -> sitemap goc dung duoc ma khong phai tai them.
// Luu ra data/sitemap-lastmod.json: chi giu trong bo nho thi moi lan khoi dong lai sitemap goc quay ve ngay cua Admin roi lai doi (ngay nhay).
const DAY_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'sitemap-lastmod.json');
let days = null; // ten file con -> 'YYYY-MM-DD'
function childDays() {
  if (!days) { try { days = JSON.parse(fs.readFileSync(DAY_FILE, 'utf8')) || {}; } catch { days = {}; } }
  return days;
}
function noteChildDay(name, day) {
  const m = childDays();
  if (!day || m[name] === day) return;
  m[name] = day;
  try { fs.writeFileSync(DAY_FILE, JSON.stringify(m)); } catch (e) { console.warn('[sitemap]', e.message); }
}

// 21/12/2026: Admin tra sitemap.xml goc dang <urlset> liet ke cac file con -> Google doc chung nhu trang thuong, khong tu mo file con
// (sitemap_type chua tung duoc doc). Doi thanh <sitemapindex> chuan khi moi <loc> deu la file .xml; khong thi giu nguyen.
// known (23/12/2026): { ten file con: ngay moi nhat trong file do }; file chua biet thi giu ngay cua Admin (da nang moc).
export function asIndex(name, xml, known = {}) {
  if (name !== 'index' || !/<urlset\b/.test(xml)) return xml;
  const items = (xml.match(/<url>[\s\S]*?<\/url>/g) || []).map((b) => ({ loc: (/<loc>\s*([^<]+?)\s*<\/loc>/.exec(b) || [])[1], mod: (/<lastmod>\s*([^<]+?)\s*<\/lastmod>/.exec(b) || [])[1] }));
  if (!items.length || !items.every((x) => x.loc && /\.xml$/i.test(x.loc))) return xml;
  return '<?xml version="1.0" encoding="utf-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + items.map((x) => ({ ...x, mod: known[(/\/sitemap_(\w+)\.xml$/i.exec(x.loc) || [])[1]] || x.mod }))
      .map((x) => `  <sitemap><loc>${x.loc}</loc>${x.mod ? `<lastmod>${x.mod}</lastmod>` : ''}</sitemap>`).join('\n') + '\n</sitemapindex>\n';
}

const local = (xml) => (ORIGIN === MAIN ? xml : xml.split(`${MAIN}/`).join(`${ORIGIN}/`));

// ---- Lam sach sitemap cua Admin (10/12/2026, chuyen tu theme WP inc/landing-hygiene.php pplus_sitemap_clean_urls + them loc du an rong).
// Admin dang liet ke: bai tin noi bo/video (loai 90-92: "silent-connection", JA "12345"...) trong sitemap quan/type (lap lai o ca 2 file),
// 3 trang Villa-* (410), vai alias 404, URL co ky tu TAB ("granda-trung-hoa-apartment\t-782"), dau cach tieng Nhat, URL cu da 301,
// va tu 12/2026 ca 287 du an CHUA CO CAN nao (855 URL). Du an chua co can ma CO bai viet (>= 200 ky tu) van index -> chi bo URL du an chua
// co can MA trang da duoc ghi nhan la noindex (src/project-robots.mjs, ghi khi trang duoc mo; chua biet -> giu).
// Trang moi loai >= 90 van tu noindex (finder.mjs) du chua co trong danh sach duoi.
const DENY = {
  en: ['03-bedrooms-apartment-for-rent-in-r2-royal-city-ready-to-move-in', '12', 'a-great-day', 'book-donation-at-the-children-hopital',
    'experience-of-japanese-people-in-hanoi', 'fdfdf', 'international-standard-service', 'japanese-peoples-experience-of-renting-a-house',
    'mr-pham-van-loi-chairman-of-the-board-of-directors-applies-technology-to-renting-apartments', 'ms-tran-thi-hoa-general-director-analyzes-apartment-rental-trends',
    'ms-tran-thi-hoa-general-director-commented-on-the-rental-real-estate-market', 'pioneering-technology', 'professional-care',
    'professional-working-culture-at-property-plus-company-office', 'quality-comes-from-dedication', 'rules-for-ringing-the-doorbell', 'silent-connection',
    'team-building-at-co-to-beach', 'teambuilding-da-nang-beach', 'technical-maintenance-247', 'the-journey-of-fresh-lychee', 'villa-ciputra', 'villa-starlake',
    'villa-west-lake', 'villa-tay-ho-tay', 'voluntary-blood-donation'],
  ja: ['1', '12', '123', '1234', '12345', '123456', '1234567', '12345678', '123456789', '1234567890', '12345678901', '123456789012', '1324567890', '2345644',
    '24365', 'co-to-', 'pham-van-loi', 'property-plus-', 'r2--3-', 'tran-thi-hoa-', 'villa-ciputra', 'villa-tay-ho-tay', 'villa-west-lake', 'villa-starlake'],
  vi: ['villa-ciputra', 'villa-tay-ho-tay', 'villa-west-lake', 'villa-starlake'],
};
const DENY_SET = Object.fromEntries(Object.entries(DENY).map(([l, a]) => [l, new Set(a)]));
const ODD_SPACE = /[   -​  　]/g;
const xmlEsc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const xmlUnesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');

/** Duong dan da giai ma tu <loc> (giu chu hoa/thuong - alias JA/EN goi Admin nguyen dang). */
const pathFromLoc = (loc) => { const p = String(loc).replace(/^https?:\/\/[^/]+/i, ''); try { return decodeURIComponent(p); } catch { return p; } };

export async function tidy(name, xml, redirectOf) {
  if (!xml.includes('<url>')) return xml;
  const blocks = xml.match(/<url>[\s\S]*?<\/url>/g) || [];
  const head = xml.slice(0, xml.indexOf('<url>')), tail = xml.slice(xml.lastIndexOf('</url>') + 6);
  const ready = name === 'products' && !!index();
  const seen = new Set(), keep = [], unknown = [], landUnknown = [], askOff = new Set();
  for (let b of blocks) {
    const m = /<loc>\s*([^<]+?)\s*<\/loc>/.exec(b);
    if (!m) { keep.push(b); continue; }
    let loc = xmlUnesc(m[1]).replace(/[\t\r\n]+/g, '').replace(ODD_SPACE, (c) => encodeURIComponent(c));
    // 28/12/2026 (viec 69): Admin ghi dia chi toa theo ten moi, trang ban Viet giu dia chi co dinh trong danh ba -> ghi theo danh ba, khong dua URL bi 301.
    if (name === 'products') {
      const v = /^((?:https?:\/\/[^/]+)?)\/vi\/.*-(\d+)\/?$/i.exec(loc), own = v && viBuildingPath(v[2]);
      if (own) loc = v[1] + own;
    }
    const pathOnly = loc.replace(/^https?:\/\/[^/]+/i, '');
    if (redirectOf) {
      let to = null;
      try { to = await redirectOf(decodeURIComponent(pathOnly)); } catch { to = null; }
      if (to && to !== pathOnly) {
        // Trang tong quan da gop vao trang du an (Lotte): URL du an da co trong sitemap_products -> bo khoi quan/type.
        if ((name === 'quan' || name === 'type') && /-\d+\/?$/.test(to)) continue;
        loc = /^https?:\/\//i.test(to) ? to : MAIN + '/' + to.replace(/^\/+/, '');
      }
    }
    // Khoa chong trung: NFC de cung mot URL viet 2 dang Unicode (tach dau / gop dau) khong nam 2 lan trong sitemap (23/12/2026).
    let key;
    try { key = decodeURIComponent(loc).normalize('NFC').toLowerCase(); } catch { key = loc.normalize('NFC').toLowerCase(); }
    if (seen.has(key)) continue;
    seen.add(key);
    // 22/12/2026: bai viet goi bang id cua dong ban dich da 301 ve bai goc (src/blog-rows.mjs) -> khong de URL do trong sitemap_posts.
    if (name === 'posts' && isChildPost((/\/blog\/[^/]*-(\d+)\/?$/.exec(key) || [])[1])) continue;
    if (name === 'quan' || name === 'type') {
      const d = /\/(vi|en|ja)\/[^/]+\/[^/]+\/([^/]+?)\/?$/.exec(key);
      if (d && DENY_SET[d[1]]?.has(d[2])) continue;
      // 16/12/2026: trang tong quan toa nha da canonical sang trang du an (src/models.mjs) -> URL du an da co trong sitemap_products, bo o day.
      // 28/12/2026 (viec 74): trang dang noindex cung bo. Ca hai lay tu mot so ghi, khong hoi Admin them.
      const lp = /^\/(vi|en|ja)\/[^/]+\/([^/]+)\/([^/]+?)\/?$/.exec(pathFromLoc(loc));
      // 31/12/2026 (viec 87): so ghi luu qua lan khoi dong lai; muc cu van dung, hoi lai o nen. Trang chua biet chi giu khi chac la quan / loai can / khu vuc.
      if (lp) {
        const at = { lang: lp[1], province: lp[2], alias: lp[3] };
        const known = landingCanonKnown(at.lang, at.province, at.alias);
        if (known === null) landUnknown.push(at);
        else if (landingCanonStale(at.lang, at.province, at.alias)) landUnknown.push({ ...at, slow: true });
        if (known === true || (known === null && !realLanding(at.lang, at.alias))) continue;
      }
    }
    if (ready) {
      const pid = Number((/-(\d+)\/?$/.exec(loc) || [])[1]);
      const lg = (/^https?:\/\/[^/]+\/(vi|en|ja)\//.exec(loc) || [])[1];
      if (pid && lg) {
        // 27/12/2026 (viec 60): Admin tat o Index -> bo ca khi toa dang co can. Chua hoi bao gio (toa co can khong ai hoi, hoac chi co ghi chu cu) -> hoi ban vi.
        const off = indexOff(pid);
        if (off === true) continue;
        const n = unitsOfProject(pid).length ? false : projectNoindex(lg, pid);
        if (n === true) continue;
        if (n === null) unknown.push({ lang: lg, pid });
        else if (off === null) askOff.add(pid);
      }
    }
    keep.push(b.replace(m[0], `<loc>${xmlEsc(loc)}</loc>`));
  }
  // chay nen; lan lay sitemap sau se sach. Toa da nam trong unknown thi cau tra loi do co luon o Index.
  for (const x of unknown) askOff.delete(x.pid);
  unknown.push(...[...askOff].map((pid) => ({ lang: 'vi', pid, slow: true })));
  if (unknown.length) warmProjectRobots(unknown);
  if (landUnknown.length) warmLandingCanon(landUnknown);
  return head + keep.join('') + tail;
}
