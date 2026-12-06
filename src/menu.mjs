// Menu chinh tu Home/HeaderInvokeAsync (cung nguon voi theme WP Resi, parts/header.php): quan (loai 1), vung/kieu can (loai 3),
// so phong ngu (loai 9), toa nha tuyen chon (projectList / projectListLuxury, loai 4). Biet thu (apartmentVilla) da bo.
// API loi -> data/menu-fallback.json (anh chup tu theme). Moi link in thang ra HTML de Google doc duoc.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getHeader } from './api.mjs';
import { paths } from './i18n.mjs';
import { redirectKey } from './api.mjs';

const DATA = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
let fallback = null;
const fb = (lang) => {
  if (!fallback) { try { fallback = JSON.parse(fs.readFileSync(path.join(DATA, 'menu-fallback.json'), 'utf8')); } catch { fallback = {}; } }
  return fallback[lang] || {};
};

// Trang tong quan da gop vao trang du an (giong server.mjs MERGED) -> menu tro thang trang du an.
const MERGED = new Map([
  ['/vi/cho-thue-can-ho/ha-noi/tong-quan-ve-can-ho-cho-thue-o-lotte-the-residence-ha-noi', '/vi/cho-thue-can-ho/ha-noi/quan-ba-dinh/lotte-the-residence-hanoi-80'],
  ['/en/rental-apartment/ha-noi/overview-of-apartment-for-rent-in-lotte-the-residence-hanoi', '/en/rental-apartment/ha-noi/ba-dinh-district/lotte-the-residence-hanoi-80'],
]);
const merged = (href) => MERGED.get(redirectKey(href)) || href;

const cache = new Map(); // lang -> { t, v }

/** { districts[], kinds[], rooms[], buildings[], luxury[] } - moi muc { label, href, alias, img? } */
export async function getNav(lang) {
  const hit = cache.get(lang);
  if (hit && Date.now() - hit.t < 60_000) return hit.v;
  const h = (await getHeader(lang)) || {};
  const f = fb(lang);
  const p = paths(lang);
  const item = (x, labelKey = 'subTitle') => {
    const alias = String(x?.alias || '').trim();
    const label = String((labelKey === 'project' ? x?.project?.projectName || x?.subTitle : x?.[labelKey]) || '').trim();
    if (!alias || !label) return null;
    return { label, alias, href: merged(p.landing('ha-noi', alias)), img: x.img || '', title: String(x.title || '').trim(), pid: Number(x.externalID) || 0 };
  };
  const list = (key, labelKey) => ((h[key]?.length ? h[key] : f[key]) || []).map((x) => item(x, labelKey)).filter(Boolean);
  const v = {
    districts: list('dataLists'),
    kinds: list('apartmentLuxury'),
    rooms: list('apartmentType'),
    buildings: list('projectList', 'project'),
    luxury: list('projectListLuxury', 'project'),
  };
  cache.set(lang, { t: Date.now(), v });
  return v;
}
