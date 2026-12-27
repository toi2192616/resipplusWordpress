// Menu chinh tu Home/HeaderInvokeAsync (cung nguon voi theme WP Resi, parts/header.php): quan (loai 1), vung/kieu can (loai 3),
// so phong ngu (loai 9), toa nha tuyen chon (projectList / projectListLuxury, loai 4). Biet thu (apartmentVilla) da bo.
// API loi -> data/menu-fallback.json (anh chup tu theme). Moi link in thang ra HTML de Google doc duoc.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getHeader } from './api.mjs';
import { paths } from './i18n.mjs';
import { redirectKey } from './api.mjs';
import { MERGED, finalItems, finalHref } from './redirects.mjs';
import { unitsOfProject, projectPath, sitemapProjectPath } from './apt-index.mjs';
import { projectNoindex } from './project-robots.mjs';
import { junkAlias } from './util.mjs';
import { latinName } from './seo-auto.mjs';

const DATA = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
let fallback = null;
const fb = (lang) => {
  if (!fallback) { try { fallback = JSON.parse(fs.readFileSync(path.join(DATA, 'menu-fallback.json'), 'utf8')); } catch { fallback = {}; } }
  return fallback[lang] || {};
};

// Trang tong quan da gop vao trang du an (redirects.mjs MERGED) -> menu tro thang trang du an.
const merged = (href) => MERGED.get(redirectKey(href)) || href;

// 22/12/2026 (quet SEO site that): menu 'Khu do thi & toa nha pho bien' + the luxury o trang chu tro toi trang TONG QUAN (loai 4),
// ma trang do da canonical ve trang du an (models.landingProjectCanon) -> 23 link x moi trang x 3 ngon ngu deu vao URL khong chinh tac
// (audit C002: 70 trang 200 + canonical khac). Link thang toi trang du an (cung dieu kien voi landingProjectCanon); chua biet URL du an
// (chi muc chua nap) hoac du an dang noindex -> giu link tong quan nhu cu.
function projectHref(lang, x) {
  const pid = Number(x?.idApi) || Number(x?.project?.projectId) || Number(x?.externalID) || 0; // idApi = ma du an (nhu landingProjectCanon); externalID thuong rong
  if (pid <= 0 || String(x?.loai) !== '4' || x?.isIndex === false || projectNoindex(lang, pid) === true) return '';
  const u0 = unitsOfProject(pid)[0];
  const path = u0 ? projectPath(u0, lang) : sitemapProjectPath(pid, lang);
  return path && !path.split('/').some((s, i) => i > 2 && junkAlias(s)) ? path : '';
}

const cache = new Map(); // lang -> { t, v }

/** { districts[], kinds[], rooms[], buildings[], luxury[], districtsAll[] } - moi muc { label, href, alias, img? }.
 *  23/12/2026: href da la URL cuoi theo bang chuyen huong, muc trung trang trong cung nhom da bo (redirects.finalItems);
 *  districtsAll = du cac quan, ke ca quan da bo khoi menu, de tra link theo alias quan (detail-parts.districtHref). */
export async function getNav(lang) {
  const hit = cache.get(lang);
  if (hit && Date.now() - hit.t < 60_000) return hit.v;
  const h = (await getHeader(lang)) || {};
  const f = fb(lang);
  const p = paths(lang);
  const item = (x, labelKey = 'subTitle') => {
    const alias = String(x?.alias || '').trim();
    const label = labelKey === 'project' ? latinName(x?.project?.projectName || x?.subTitle, lang) : String(x?.[labelKey] || '').trim(); // ten toa: EN / JA khong dau
    if (!alias || !label) return null;
    const href = labelKey === 'project' && projectHref(lang, x) || merged(p.landing('ha-noi', alias));
    return { id: Number(x.id) || 0, label, alias, href, img: x.img || '', title: String(x.title || '').trim(), pid: Number(x.externalID) || 0 };
  };
  const raw = (key, labelKey) => ((h[key]?.length ? h[key] : f[key]) || []).map((x) => item(x, labelKey)).filter(Boolean);
  const list = (key, labelKey) => finalItems(raw(key, labelKey));
  const v = {
    districts: list('dataLists'),
    districtsAll: raw('dataLists').map((x) => ({ ...x, href: finalHref(x.href) })),
    kinds: list('apartmentLuxury'),
    rooms: list('apartmentType'),
    buildings: list('projectList', 'project'),
    luxury: list('projectListLuxury', 'project'),
  };
  cache.set(lang, { t: Date.now(), v });
  return v;
}
