// Tra bang chuyen huong khi IN TRANG (23/12/2026). Nguon: Admin LogUrlSite (api.getRedirectMap) > data/legacy-redirects.json > trang da gop.
// Truoc day bang chi dung khi co nguoi mo URL cu (server.mjs) va khi sua link trong bai viet (link-fix.mjs); menu va hreflang van in URL cu.
// Vd dong 462: /en/.../west-lake-area -> /en/.../tay-ho-district (hai trang tranh cung tu khoa) - URL cu nam trong menu moi trang tieng Anh
// va trong hreflang cua trang Ho Tay ban VI / JA.
//   - Link <a> trong trang: in thang URL cuoi (relink), di het chuoi A -> B -> C.
//   - Menu: hai muc cung nhom ma dan ve mot trang -> giu mot (finalItems).
//   - hreflang: bo ban ngon ngu co URL da chuyen huong, KHONG thay bang URL dich vi trang dich co bo hreflang rieng (liveAlts).
//   - Mo URL (requestTarget, server.mjs): 301 mot buoc toi dich cuoi; "{alias}/page/N" di theo {alias}, ve trang dau cua dich.
// Bang chua tai duoc hoac rong -> cac ham in trang tra nguyen dau vao va khong cho API (doc ban da nam trong bo nho).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getRedirectMap, redirectKey, redirectsNow } from './api.mjs';
import { esc } from './util.mjs';

/** Trang tong quan da gop vao trang du an (28/11/2026, Lotte). */
export const MERGED = new Map([
  ['/vi/cho-thue-can-ho/ha-noi/tong-quan-ve-can-ho-cho-thue-o-lotte-the-residence-ha-noi', '/vi/cho-thue-can-ho/ha-noi/quan-ba-dinh/lotte-the-residence-hanoi-80'],
  ['/en/rental-apartment/ha-noi/overview-of-apartment-for-rent-in-lotte-the-residence-hanoi', '/en/rental-apartment/ha-noi/ba-dinh-district/lotte-the-residence-hanoi-80'],
]);

/** Ho so dia diem trung da tat trong back4resi (27/12/2026, viec 55): data/place-merged.json { "ma bi tat": ma giu } -> 301 cung ngon ngu.
 *  Tat them ho so trung: them dong vao tep do; ma giu khong duoc la mot ma bi tat. */
try {
  for (const [a, b] of Object.entries(JSON.parse(fs.readFileSync(new URL('../data/place-merged.json', import.meta.url), 'utf8')))) {
    for (const l of ['vi', 'en', 'ja']) MERGED.set(`/${l}/easy-living/${a}`, `/${l}/easy-living/${b}`);
  }
} catch (e) { console.warn('[place-merged]', e.message); }

let legacy = null;
/** Anh chup bang cua theme WP (data/legacy-redirects.json), khoa redirectKey. */
export function legacyMap() {
  if (legacy) return legacy;
  legacy = new Map();
  try {
    const f = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'legacy-redirects.json');
    for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(f, 'utf8')))) legacy.set(redirectKey(k), v);
  } catch { /* khong co file */ }
  return legacy;
}

/** 1 buoc: duong dan -> dich trong bang (bo ten mien cua minh va "/" cuoi), null = khong co dong nao hoac dong tro ve chinh no. */
export function redirectTarget(p, admin) {
  const key = redirectKey(p);
  const to = admin?.get(key) || legacyMap().get(key);
  if (!to) return null;
  const clean = to.replace(/^https?:\/\/(www\.)?propertyplus\.com\.vn/i, '').replace(/(.)\/+$/, '$1');
  return redirectKey(clean) === key ? null : clean;
}

const own = (p, admin) => redirectTarget(p, admin) || MERGED.get(redirectKey(p)) || null;
// 23/12/2026: bang chi ghi URL trang dau, nen truoc day "/west-lake-area/page/2" van 200 + tu canonical sau khi "/west-lake-area" da 301
// (do ca bang: 7 trang khu vuc nhu vay). Trang so khong co dong rieng -> dung dong cua trang goc, dich la trang DAU cua trang moi.
const pageBase = (p) => (/^(\/.+)\/page\/\d+\/?$/i.exec(p) || [])[1] || '';
const step = (p, admin) => own(p, admin) || (pageBase(p) ? own(pageBase(p), admin) : null);
const MAX_HOPS = 6;

/** Di het chuoi chuyen huong. null = khong co trong bang, dich o ten mien khac, hoac bang bi vong (A -> B -> A). */
export function finalPath(p, admin) {
  const seen = new Set([redirectKey(p)]);
  let cur = null;
  for (let to = step(p, admin), n = 0; to; to = step(cur, admin), n++) {
    if (!to.startsWith('/') || to.startsWith('//')) return cur; // dich ngoai site: dung o URL cuoi cung con trong site
    if (n >= MAX_HOPS || seen.has(redirectKey(to))) return null;
    seen.add(redirectKey(to));
    cur = to;
    if (/[?#]/.test(to)) return cur;
  }
  return cur;
}

/** URL khach / Google dang mo -> dich 301 (chua kem ?query), null = phuc vu trang nhu thuong. Bang Admin loi -> chi con bang trong file. */
export async function requestTarget(p, load = getRedirectMap) {
  let admin = null;
  try { admin = await load(); } catch { /* bang loi: khong de trang bi 500 */ }
  return finalPath(p, admin) || redirectTarget(p, admin); // ve sau: dich o ten mien khac
}

// 24/12/2026 (viec 35): "?paged=N" va "?sort=N" cua web WordPress cu tren trang danh sach can / trang toa nha / trang can. Tu 17/12 Google dua cac
// dia chi nay len thay trang chinh (1.013 luot hien thi / tuan) vi chung van 200. Nay 301 ve trang dau, bo hai tham so, giu nguyen tham so khac
// (bo loc cua khach, utm_*, gclid...). KHONG doi sang /page/N: thu tu danh sach cu khac han. /api/finder khong di qua day.
const LISTING = /^(?:\/(?:vi|en|ja))?\/(?:cho-thue-can-ho|rental-apartment|biet-thu-cho-thue|villa-for-rent)(?:\/|$)/i;
const keyOf = (pair) => { const k = pair.split('=')[0].replace(/\+/g, ' '); try { return decodeURIComponent(k).trim().toLowerCase(); } catch { return k.toLowerCase(); } };
/** Dia chi danh sach co tham so cu -> { pathname, search } da don (co paged thi bo ca "/page/N"). null = khong co gi de don. */
export function dropOldListQuery(pathname, search) {
  if (!search || !LISTING.test(pathname)) return null;
  const pairs = search.replace(/^\?/, '').split('&');
  const left = pairs.filter((x) => !['paged', 'sort'].includes(keyOf(x)));
  if (left.length === pairs.length) return null;
  const rest = left.filter(Boolean).join('&');
  const toFirst = pairs.some((x) => keyOf(x) === 'paged');
  return { pathname: toFirst ? pathname.replace(/\/page\/\d+\/?$/i, '') : pathname, search: rest ? `?${rest}` : '' };
}

/** href noi bo -> href cuoi, giu ?query va #neo. Khong co trong bang -> tra nguyen chuoi. */
export function finalHref(href, admin = redirectsNow()) {
  if (!admin?.size) return href;
  const m = /^([^?#]*)(\?[^#]*)?(#.*)?$/.exec(String(href || ''));
  if (!m || !m[1].startsWith('/') || m[1].startsWith('//')) return href;
  const to = finalPath(m[1], admin);
  if (!to) return href;
  if (/[?#]/.test(to)) return to;
  return to + (m[2] || '') + (m[3] || '');
}

/** Mot nhom menu: doi href sang URL cuoi; muc vua doi ma trung trang voi muc khac trong nhom thi bo (muc von da dung URL do duoc giu). */
export function finalItems(items, admin = redirectsNow()) {
  if (!admin?.size) return items;
  const moved = new Set();
  const out = items.map((x) => {
    const href = finalHref(x.href, admin);
    if (href === x.href) return x;
    const y = { ...x, href };
    moved.add(y);
    return y;
  });
  if (!moved.size) return items;
  const seen = new Set(out.filter((x) => !moved.has(x)).map((x) => redirectKey(x.href)));
  return out.filter((x) => {
    if (!moved.has(x)) return true;
    const k = redirectKey(x.href);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** Moi <a href="/..."> trong HTML da dung xong -> URL cuoi (menu, chan trang, duong dan dau trang, the, bang...). */
export function relink(html, admin = redirectsNow()) {
  if (!admin?.size) return html;
  return String(html).replace(/(<a\b[^>]*?\shref=")(\/[^"]*)"/g, (all, pre, href) => {
    const raw = href.replace(/&amp;/g, '&');
    const to = finalHref(raw, admin);
    return to === raw ? all : `${pre}${esc(to)}"`;
  });
}

/**
 * alts { vi, en, ja } cua mot trang -> { alts, links }:
 *  - alts: cho the hreflang, da bo ngon ngu co URL bi chuyen huong (ke ca "/page/N" cua trang da chuyen huong).
 *  - links: cho nut doi ngon ngu, ngon ngu bi bo thi dan thang toi URL dich (nguoi doc khong bi dua ve trang chu).
 * Ngon ngu cua chinh trang luon giu nguyen.
 */
export function liveAlts(alts, lang, admin = redirectsNow()) {
  if (!admin?.size || !alts) return { alts, links: alts };
  const live = {}, links = {};
  for (const [l, v] of Object.entries(alts)) {
    const p = String(v || '').replace(/[?#].*$/, '');
    const gone = l !== lang && p && step(p, admin);
    if (!gone) { live[l] = v; links[l] = v; } else links[l] = finalPath(p, admin) || v;
  }
  return { alts: live, links };
}
