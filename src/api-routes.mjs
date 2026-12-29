// Endpoint JSON noi bo cho JS phia trinh duyet: ket qua tim can (fragment + ghim), danh sach yeu thich, form tu van.
import { parseQuery, runFinder, landingScope } from './finder-query.mjs';
import { index, aptPath, projectPath, districtName } from './apt-index.mjs';
import { getReference } from './api.mjs';
import { ourUnit, ourProjectPath } from './our-projects.mjs';
import { vndText, vndOn } from './fx.mjs';
import { suggest } from './search.mjs';
import { latinName } from './seo-auto.mjs';
import { unitAlt } from './image-alt.mjs';
import { floorNo, isStudio } from './util.mjs';
import { isResting } from './resting.mjs';

/** Pham vi an cua trang khu vuc (?scope=alias), de loc tiep tren trang do khong lam rong pham vi. undefined = Admin khong tra loi. */
async function scopeOf(lang, url) {
  const alias = String(url.searchParams.get('scope') || '').trim();
  if (!alias) return {};
  const ref = await getReference(lang, 'ha-noi', alias);
  return ref === undefined ? undefined : landingScope(ref, alias);
}

// base = duong dan trang dang xem (link phan trang). Chi nhan duong dan cung site ("/..."), khong nhan "//host", "javascript:"...
const sameSitePath = (b) => { b = String(b || ''); return /^\/(?![/\\])[^\s<>"']*$/.test(b) ? b : ''; };

async function finder({ url, lang }) {
  const f = parseQuery(Object.fromEntries(url.searchParams));
  const scope = await scopeOf(lang, url);
  if (!scope) return { status: 502, json: { error: 'upstream' } }; // thieu pham vi thi bao loi, khong liet ke ca Ha Noi
  const r = await runFinder(lang, f, scope);
  if (!r.ok) return { status: 502, json: { error: 'upstream' } };
  const view = await import('./finder-view.mjs');
  return { json: { total: r.total, buildings: r.buildings, page: r.page, pages: r.pages, html: view.resultsHtml(lang, f, r, sameSitePath(url.searchParams.get('base')), Object.keys(scope).length > 0), summary: view.summaryText(lang, f, r), pins: r.pagePins || r.pins } };
}

/** Thong tin gon cua cac can trong danh sach yeu thich (localStorage, id can). */
async function units({ url, lang }) {
  const ids = String(url.searchParams.get('ids') || '').split(',').map((x) => parseInt(x, 10)).filter((x) => x > 0).slice(0, 40);
  const s = index();
  if (!s) return { json: { items: [], pending: true } };
  const by = new Map(s.items.map((x) => [x.id, x]));
  // Can da tich "Can cua chung toi" (10/12/2026) khong co trong chi muc -> lay tu danh sach cua trang Du an cua chung toi
  const get = (id) => by.get(id) || ourUnit(id);
  const items = ids.map(get).filter(Boolean).map((x) => {
    const pp = !by.has(x.id);
    return {
      id: x.id, pid: x.pid, project: latinName(x.project, lang), floor: floorNo(x.floor, isResting(x.pid)), price: x.price, priceTo: x.priceTo || 0, area: x.area, beds: x.beds, studio: isStudio(x), baths: x.baths, type: x.type,
      photo: x.photoSmall || x.photo, alt: unitAlt(lang, { ...x, district: districtName(x.dslug, lang, x.dname) }), district: districtName(x.dslug, lang, x.dname), path: aptPath(x, lang), projectPath: pp ? ourProjectPath(x, lang) : projectPath(x, lang), pp,
      vnd: vndOn(lang) ? vndText(x.price, x.priceTo, lang, { short: true }) : '', // quy doi tham khao, chi ban VI (src/fx.mjs)
    };
  });
  return { json: { items, missing: ids.filter((id) => !get(id)) } };
}

async function advise({ body, lang }) {
  try {
    const m = await import('./advise.mjs');
    return await m.default({ lang, body });
  } catch (e) {
    console.error('[advise]', e);
    return { status: 500, json: { ok: false, message: 'server' } };
  }
}

/** Moi toa nha (1 ghim / toa) cho ban do trang chu - tai sau khi trang hien, khong lam nang HTML. */
async function pins({ lang }) {
  const r = await runFinder(lang, parseQuery({}), {});
  if (!r.ok) return { status: 502, json: { error: 'upstream' } };
  return { json: { pins: r.pins }, cache: 300 };
}

/** Sieu thi gan nhat cua 1 toa (the noi tren ban do). Du lieu Project/Detail (specialLocationList loai 12/13) - API khong danh dau
 *  sieu thi Nhat, nen chi noi "sieu thi gan nhat". Cache 1 ngay o trinh duyet; api.mjs tu cache 15 phut. */
async function near({ url, lang }) {
  const pid = parseInt(url.searchParams.get('pid') || '', 10);
  if (!(pid > 0)) return { status: 400, json: { error: 'pid' } };
  const [{ getProject }, { nearby }, { nearestShop, nearPlaces }, { walkText }, { isResting }] = await Promise.all([import('./api.mjs'), import('./models.mjs'), import('./place-types.mjs'), import('./page-parts.mjs'), import('./resting.mjs')]);
  const d = await getProject(lang, pid);
  const pd = d?.projectDetail;
  if (d === undefined) return { status: 503, json: { market: null } };
  if (!pd) return { json: { market: null }, cache: 3600 };
  const lat = Number(pd.lat) || 0, lng = Number(pd.lng) || 0;
  // Cung danh sach va cung cach chon voi khoi "Quanh toa nha" (src/place-types.mjs): sieu thi, roi cho, roi trung tam thuong mai. API khong phan biet sieu thi Nhat.
  const rest = isResting(pid), got = nearestShop(nearPlaces(nearby(d.specialLocationList || pd.specialLocationList, lat, lng, lang), rest), rest), m = got?.place;
  return { json: { market: m && lat ? { name: m.name, walk: walkText(m.km, lang), type: got.type } : null }, cache: 86400 };
}

/** Form Dang ky dich vu / Dang ky cho thue nha (src/svc-forms.mjs - mac dinh chay thu). */
const svcForm = (kind) => async ({ body, lang }) => {
  try {
    const m = await import('./svc-forms.mjs');
    return await m.default({ kind, lang, body });
  } catch (e) {
    console.error('[svc-form]', e);
    return { status: 500, json: { ok: false, message: 'server' } };
  }
};

// Form gui lead: chi POST, tu chinh site, gioi han so lan (server.mjs + src/security.mjs).
export const FORM_ROUTES = new Set(['/api/advise', '/api/svc-register', '/api/owner-register']);
export const routes = { '/api/finder': finder, '/api/units': units, '/api/advise': advise, '/api/pins': pins, '/api/search': suggest, '/api/near': near, '/api/svc-register': svcForm('service'), '/api/owner-register': svcForm('owner') };
