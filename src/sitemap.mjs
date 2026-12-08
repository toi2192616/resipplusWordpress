// Sitemap: PROXY cua Admin, giong theme WP Resi (inc/sitemap-admin.php, 5/11/2026). Admin phuc vu san:
//   {ADMIN}/sitemap.xml (urlset liet ke 6 file con) va {ADMIN}/sitemaps/sitemap_{products,posts,pages,quan,type,villa}.xml
// <loc> trong do da la URL domain chinh -> giu nguyen. Chi khi chay o host khac (PP_ORIGIN, vd may local) moi doi domain de bam thu.
// Search Console da nop dung cac URL nay tren domain chinh: khong doi ten file, khong redirect.
// Cache trong bo nho: < 30 phut dung ngay; Admin loi -> ban cu (toi da 7 ngay); chua co gi -> null (server tra 503 + Retry-After).
import { ADMIN } from './util.mjs';
import { ORIGIN } from './seo.mjs';

const NAMES = new Set(['products', 'posts', 'pages', 'quan', 'type', 'villa']);
const FRESH = 30 * 60 * 1000, STALE = 7 * 24 * 3600 * 1000;
const MAIN = 'https://propertyplus.com.vn';
const store = new Map(); // name -> { at, body }

export async function sitemapFor(pathname) {
  const m = /^\/(?:sitemap\.xml|sitemaps\/sitemap_(\w+)\.xml)$/.exec(pathname);
  if (!m) return null;
  const name = m[1] || 'index';
  const out = (xml) => local(withExtra(name, xml));
  if (name !== 'index' && !NAMES.has(name)) return null;
  const hit = store.get(name);
  if (hit && Date.now() - hit.at < FRESH) return out(hit.body);
  try {
    const r = await fetch(`${ADMIN}${name === 'index' ? '/sitemap.xml' : `/sitemaps/sitemap_${name}.xml`}`, { headers: { Accept: 'application/xml, text/xml' }, redirect: 'manual', signal: AbortSignal.timeout(25000) });
    const body = r.status === 200 ? (await r.text()).replace(/^[﻿\s]+/, '') : '';
    if (body && /<(urlset|sitemapindex)\b/.test(body.slice(0, 2000))) { store.set(name, { at: Date.now(), body }); return out(body); }
  } catch (e) { console.error('[sitemap]', name, e?.message || e); }
  return hit && Date.now() - hit.at < STALE ? out(hit.body) : null;
}

// Trang chi co tren ban thiet ke moi, Admin chua liet ke: them vao cuoi sitemap_pages neu chua co (8/12/2026).
const EXTRA_PAGES = ['/vi/du-an-cua-chung-toi', '/en/our-residences', '/ja/our-residences'];
function withExtra(name, xml) {
  if (name !== 'pages') return xml;
  const add = EXTRA_PAGES.filter((p) => !xml.includes(`${MAIN}${p}<`)).map((p) => `<url><loc>${MAIN}${p}</loc></url>`).join('');
  return add ? xml.replace(/<\/urlset>\s*$/, add + '</urlset>') : xml;
}

const local = (xml) => (ORIGIN === MAIN ? xml : xml.split(`${MAIN}/`).join(`${ORIGIN}/`));
