// Du lieu da chuan hoa cho trang can ho / toa nha / khu vuc (tach khoi phan hien thi). Moi ham tra { status } khi khong render duoc:
// 404 = khong ton tai (API tra 3xx), 503 = API loi tam thoi (Retry-After), hoac { redirect } khi URL khong o dang chuan.
import { getApartment, getProject, getProjectLite, getReference, referenceFresh } from './api.mjs';
import { adminProvince, provinceFallback } from './province-fallback.mjs';
import { splitServices } from './service-split.mjs';
import { unitById, unitsOfProject, unitType, aptPath, projectPath, districtName, enSlugOf, index, sitemapProjectPath, nameTaken } from './apt-index.mjs';
import { noteProjectRobots, noteIndexOff, projectNoindex } from './project-robots.mjs';
import { noteLandingCanon, landingCanonKnown } from './landing-memory.mjs';
import { img, imgSmall, haversine, stripHtml, junkAlias, priceTop, adminAlias, floorNo } from './util.mjs';
import { isResting, h1OnHold } from './resting.mjs';
import { noteBuilding } from './new-buildings.mjs';
import { ROOT, parseAliasId } from './i18n.mjs';
import { cleanHtml } from './html-clean.mjs';
import { ldLatest } from './seo.mjs';
import { apartmentTitle, apartmentDescription, projectTitle, projectDescription, addressFor, bedsList, trimValue, latinName, ownTitle, ownDescription, projectHeading, unitHeading, unitRentParts, streetBeside } from './seo-auto.mjs';
import { unitView } from './finder-query.mjs';
import { ourUnit, ourProjectUnits, ourProjectPath } from './our-projects.mjs';
import { unitAlts, buildingAlts } from './image-alt.mjs';
import { photoTexts } from './photo-text.mjs';
import { isDelisted, delistedOutcome, publicDescription } from './unit-listing.mjs';
import { FACILITY, VET, realType, nearPlaces } from './place-types.mjs';
import { withSchools } from './schools.mjs';

// Loai tien ich quanh nha (Easy Living). typeDisp cua API chi co tieng Viet; nhan EN cua API sai chinh ta ("Hopital").
export { FACILITY }; // bang chung: src/place-types.mjs
const L = { vi: 0, en: 1, ja: 2 };
// Thu tu nhom uu tien cho nguoi nuoc ngoai: y te, sieu thi, an uong, khach san, the thao...
const ORDER = [12, 1, 2, 7, 16, 3, 6, 8, 4, 14, 15, 19, 11, 9, 13, 5, 10, VET];

/** Tien ich quanh nha: khoang cach chim bay tu toa, nhom theo loai, sap xep theo uu tien + khoang cach. Bo loai noi bo (50, 51). */
export function nearby(list, lat, lng, lang) {
  const out = [], tidy = (v) => latinName(v, lang).replace(/[\s\u3000]+/g, ' '); // viec 54: Admin de ten EN / JA con dau tieng Viet, thua khoang trang
  // 27/12/2026: dia diem co hai dong dich trong back4resi thi Admin tra ve hai lan (439 o toa 1) -> moi ma giu mot dong: dong co ten khong
  // mang dau tieng Viet (ban EN / JA), bang nhau thi dong dau.
  const seen = new Map(), clean = (v) => !!String(v ?? '').trim() && latinName(v, lang) === String(v).trim();
  for (const s of list || []) {
    const type = realType(s.type, s.name); // thu y tach khoi benh vien
    if (!FACILITY[type]) continue;
    const la = Number(s.locationLat ?? s.lat), ln = Number(s.locationLng ?? s.lng);
    if (!la || !ln) continue;
    const km = lat && lng ? haversine(lat, lng, la, ln) : 0;
    const id = Number(s.id) || 0, had = id ? seen.get(id) : undefined, good = clean(s.name);
    if (had && (had.good || !good)) continue;
    const at = had ? had.at : out.length;
    if (id) seen.set(id, { at, good });
    out[at] = {
      id, type, label: FACILITY[type][L[lang]], name: tidy(s.name), raw: String(s.name || ''), address: tidy(s.address),
      desc: String(s.description || '').trim(), web: /^https?:\/\//i.test(String(s.website || '')) ? String(s.website).trim() : '',
      tel: String(s.tel || '').replace(/[^\d+]/g, ''), open: s.openTime && s.closeTime ? `${s.openTime}–${s.closeTime}` : '',
      lat: la, lng: ln, km,
    };
  }
  out.sort((a, b) => (ORDER.indexOf(a.type) + 99) % 99 - (ORDER.indexOf(b.type) + 99) % 99 || a.km - b.km);
  return out;
}

const services = (list) => (list || []).map((s) => ({ id: Number(s.serviceId) || 0, name: String(s.serviceName || '').trim(), value: String(s.value || '').trim(), unit: String(s.unit || '').trim() })).filter((s) => s.name); // id + unit: servicesHtml (unit = cot "Don vi" o Admin > Dich vu cua Du an, vd. han muc dien nuoc "USD / thang")
// alt, chu thich anh nhap trong Admin ban EN / JA con ten toa co dau ("Facade of 27/50 Đặng Thai Mai Apt") -> latinName (viec 46, 25/12/2026)
// 25/12/2026 (viec 47): alt theo ngon ngu trang, ghep o src/image-alt.mjs (alts[i]). Hop xem anh hien caption, thieu thi hien alt -> giu nguyen chu dang
// HIEN: khong co caption thi dien san cau cu (alt Admin, hoac "ten - so"), alt moi chi cho may doc.
// Chu hien duoi anh khi mo to (caption): VI / JA = chu bot viet, khong co thi chinh cau alt (viec 48, Loi chon 25/12/2026); EN = chu thich cua Admin nhu cu.
const photosOf = (big, small, name, lang, alts, texts) => (big || []).map((p, i) => ({
  big: img(p), small: img(small?.[i]) || imgSmall(img(p)),
  alt: alts[i], caption: lang === 'en' ? latinName(p?.caption, lang) || latinName(p?.alt, lang) || `${name} – ${i + 1}` : texts[i]?.[1] || alts[i],
})).filter((p) => p.big);
/** Doan cua duong dan theo ngon ngu khac co the "rac" (JA) -> khong dung lam hreflang. */
const okPath = (p) => p && !p.split('/').some((s, i) => i > 2 && junkAlias(s) && s !== '');

/* ------------------------------------------------------------------ Can ho */
export async function apartmentModel(lang, { province, district, project, id }, rawPath) {
  const d = await getApartment(lang, id, province, district, junkAlias(project) ? '' : project);
  if (d === undefined) return { status: 503 };
  const a = d?.apartmentDetail;
  if (!a?.apartmentId || Number(a.apartmentType) === 3) return { status: 404 };
  // Can da tich "Can cua chung toi" khong co trong chi muc (API an khoi tim kiem) -> lay tu lan quet cua trang Du an cua chung toi
  const ticked = !!a.isOurApartment;
  const it = unitById(id) || ourUnit(id);
  // 23/12/2026: can da NGUNG DANG WEB -> 301 ve trang toa nha cung ngon ngu, khong biet toa thi 410. Truoc day van 200, index, va lo ghi chu
  // noi bo. Luat (webStatus neu API co tra, khong thi status; chi ket luan khi chi muc can da san sang va khong rong): src/unit-listing.mjs.
  const indexReady = (index()?.items?.length || 0) > 0;
  if (isDelisted(a, { ticked, inIndex: !!it, indexReady })) {
    const out = await delistedOutcome(lang, a, {
      firstUnit: (pid) => unitsOfProject(pid)[0] || null, projectPath, sitemapPath: sitemapProjectPath, root: ROOT[lang],
      projectExists: async (l, pid) => { const pr = await getProject(l, pid, true); if (pr === undefined) return undefined; const pd = pr?.projectDetail; return !!pd?.projectId && Number(pd.projectResiType) !== 3; },
    });
    return out.redirect ? { redirect: out.redirect } : { status: out.status };
  }
  // Dang chuan: duong dan trong chi muc (alias EN cho en/ja, alias VI cho vi). Khong co trong chi muc -> tu API.
  let canonical = it ? aptPath(it, lang) : '';
  if (!canonical) {
    const base = lang === 'vi' ? a.alasUrlBaseVi : a.alasUrlBase;
    canonical = base && !String(base).split('/').some((s, i) => i > 0 && junkAlias(s) && i < 4) ? `/${lang}/${ROOT[lang]}${base}` : rawPath;
  }
  if (canonical !== rawPath && it) return { redirect: canonical };
  const alts = it ? { vi: aptPath(it, 'vi'), en: aptPath(it, 'en'), ja: aptPath(it, 'ja') } : {};
  const lat = Number(a.lat) || 0, lng = Number(a.lng) || 0;
  const pid = Number(a.projectId) || 0;
  const lite = lang === 'vi' ? null : await getProjectLite(lang === 'ja' ? 'en' : 'ja', pid).catch(() => null);
  const address = addressFor(lang, String(a.address || ''), String(lite?.address || ''));
  const name = latinName(a.projectName, lang); // 23/12/2026: EN / JA viet ten tieng Viet khong dau (H1, breadcrumb, JSON-LD, title, mo ta)
  const dname = it ? districtName(it.dslug, lang, a.districtName) : String(a.districtName || '').trim();
  // Can da tich: "can khac" + link toa nha = che do Du an cua chung toi (?pp=1) cua du an
  const ours = ticked ? ourProjectUnits(pid, lang) : null;
  const pool = ours ? ours.units : unitsOfProject(pid).map((x) => unitView(x, lang));
  const siblings = pool.filter((x) => x.id !== id).sort((p, q) => Math.abs(p.beds - a.bedRoomQty) - Math.abs(q.beds - a.bedRoomQty) || q.price - p.price).slice(0, 6);
  const projPath = it ? (ours ? ourProjectPath(it, lang) : projectPath(it, lang)) : '';
  const texts = photoTexts(lang, 0, a.photoList);
  const h1 = unitHeading(a.apartmentNameDisp || a.title || name, a.buildingName, lang, a.floorNo, isResting(pid));
  return {
    status: 200, canonical, alts,
    // h1 di vao JSON-LD nhu cu; h1Rent la chu hien tren trang (viec 85). Toa doi chung giu nguyen toi het 20/01/2027.
    h1Rent: isResting(pid) ? null : unitRentParts(h1, a, lang, { name, floor: floorNo(a.floorNo), id }),
    id, pid, name, h1, building: latinName(a.buildingName, lang), floor: floorNo(a.floorNo, isResting(pid)),
    district: dname, dslug: it?.dslug || '',
    address, lat, lng,
    // Gia den: API chi tiet truoc, chua co thi lay tu chi muc (API danh sach).
    price: Number(a.price) || 0, priceTo: priceTop(a.priceTo ?? a.offerPriceTo ?? it?.priceTo, a.price),
    area: Number(a.area) || 0, beds: Number(a.bedRoomQty) || 0, baths: Number(a.bathRoomQty) || 0,
    bathtub: !!a.hasBathtub, type: isResting(pid) ? Number(a.apartmentType) || 0 : unitType(id, pid), furnished: Number(a.funitureType) || 0, feeIncluded: !!a.isManagerFee,
    photos: photosOf(a.photoList, a.photoList2, name, lang, unitAlts(lang, { beds: Number(a.bedRoomQty) || 0, area: Number(a.area) || 0, project: name, district: dname }, a.photoList, texts), texts),
    ...splitServices(services(a.serviceIncludedList), services(a.serviceNotIncludedList), pid), amenities: services(a.utilityList),
    near: nearPlaces(nearby(withSchools(a.specialLocationList, lat, lng, lang), lat, lng, lang), isResting(pid)),
    // description cua can chi cong khai khi biet chac can dang dang web (voi can khac do la ghi chu noi bo) - publicDescription, src/unit-listing.mjs
    about: cleanHtml(a.projectDesc || publicDescription(a, { ticked, inIndex: !!it }) || ''),
    video: String(a.videoUrl || '').trim(),
    videoMobile: String(a.videoUrlMobile || '').trim(),
    consultants: (d.listUser || []).map((u) => ({ name: String(u.title || '').trim(), role: String(u.content || '').trim(), photo: img(u.img) })).filter((u) => u.name),
    projectPath: projPath, ours: ticked, siblings, siblingTotal: Math.max(0, pool.length - 1),
    title: String(a.seoTitle || '').trim() || apartmentTitle(a, lang),
    desc: String(a.seoDescription || '').trim() || apartmentDescription(a, lang, address),
    noindex: !!a.seoNoIndex && a.seoNoIndex !== 'false' && a.seoNoIndex !== '0',
  };
}

/* ------------------------------------------------------------------ Toa nha (du an) */
/** Quy tac noindex trang du an, dung chung projectModel + warmProjectRobots: "vo" = chua co can + bai < 200 ky tu; hoac Admin tat index. */
function projectRobotsRule(pd, ds, nUnits) {
  const articleLen = stripHtml((ds.content || '') + ' ' + (ds.description || '')).length;
  // 27/12/2026 (viec 60): off = o Index cua bai toa nha dang tat. Chi dung === false: null (bai trong) va thieu truong van cho Google doc.
  return { shell: nUnits === 0 && articleLen < 200, off: ds.isIndex === false, adminNoindex: [pd, ds].some((s) => s && s.seoNoIndex && s.seoNoIndex !== 'false' && s.seoNoIndex !== '0') };
}

// 10/12/2026: sitemap_products chi bo duoc du an noindex khi da biet (project-robots). Du an chua ai mo trang -> hoi Admin truoc
// (2 luong, chi cac du an chua co can va chua biet), de Google khong nhan URL noindex trong sitemap. Moi lan chi 1 dot chay.
// 27/12/2026 (viec 60): slow = chi thieu o Index (gan nhu moi toa dang co can, ~570 toa moi 7 ngay) -> hoi sau cung, tung toa mot de khong don dap Admin.
let warming = null;
export function warmProjectRobots(list) {
  if (warming || !index() || !list.length) return warming;
  const first = list.filter((x) => !x.slow), later = list.filter((x) => x.slow);
  const worker = async (q) => {
    for (let x = q.shift(); x; x = q.shift()) {
      try {
        const d = await getProject(x.lang, x.pid, true);
        if (d === undefined) continue; // API loi: de dot sau
        const pd = d?.projectDetail;
        if (!pd?.projectId || Number(pd.projectResiType) === 3) { noteProjectRobots(x.lang, x.pid, true); noteIndexOff(x.pid, false); continue; } // khong co trang: khoi hoi lai o Index moi lan
        const r = projectRobotsRule(pd, d.dataSelected || {}, unitsOfProject(x.pid).length);
        noteProjectRobots(x.lang, x.pid, r.shell || r.adminNoindex); noteIndexOff(x.pid, r.off); noteBuilding(x.pid, pd);
      } catch (e) { console.warn('[project-robots] warm', x.lang, x.pid, e.message); }
    }
  };
  const t0 = Date.now();
  warming = Promise.all([worker(first), worker(first)]).then(() => worker(later)).then(() => console.log(`[project-robots] warm ${list.length} trang du an trong ${Math.round((Date.now() - t0) / 1000)} s`)).finally(() => { warming = null; });
  return warming;
}

// normTitle / ownTitle (tieu de Admin la tieu de rieng hay chi lap ten toa): tu 23/12/2026 nam o src/seo-auto.mjs.

export async function projectModel(lang, { province, district, seg }, rawPath) {
  const { id } = parseAliasId(seg);
  if (!id) return { status: 404 };
  const d = await getProject(lang, id);
  if (d === undefined) return { status: 503 };
  const pd = d?.projectDetail;
  // 404: chi ghi nho cho du an sitemap Admin / chi muc biet (sitemap can bo URL do); ma rac tu bot khong ghi (12/12/2026, xem project-robots.mjs)
  if (!pd?.projectId || Number(pd.projectResiType) === 3) { if (d !== undefined && (sitemapProjectPath(id, lang) || unitsOfProject(id).length)) noteProjectRobots(lang, id, true); return { status: 404 }; }
  const units = unitsOfProject(id);
  const u0 = units[0];
  // Chua co can trong chi muc -> URL theo sitemap Admin (11/12/2026; truoc day moi alias deu 200 + tu canonical = trang trung lap).
  const smp = u0 ? '' : sitemapProjectPath(id, lang);
  let canonical = u0 ? projectPath(u0, lang) : smp || rawPath;
  if (canonical && canonical !== rawPath && (u0 || smp)) return { redirect: canonical };
  if (!canonical) canonical = rawPath;
  const alts = Object.fromEntries(['vi', 'en', 'ja'].map((l) => [l, u0 ? projectPath(u0, l) : sitemapProjectPath(id, l)]).filter(([, p]) => okPath(p)));
  const ds = d.dataSelected || {};
  const lat = Number(pd.lat) || 0, lng = Number(pd.lng) || 0;
  const lite = lang === 'vi' ? null : await getProjectLite(lang === 'ja' ? 'en' : 'ja', id).catch(() => null);
  const address = addressFor(lang, String(pd.address || ''), String(lite?.address || ''));
  const name = latinName(pd.projectName, lang);
  const dname = u0 ? districtName(u0.dslug, lang, pd.districtName) : String(pd.districtName || '').trim();
  const sorted = units.slice().sort((p, q) => p.beds - q.beds || p.price - q.price);
  const prices = units.map((x) => x.price).filter(Boolean);
  const tops = units.filter((x) => x.price).map((x) => x.priceTo || x.price); // muc cao nhat tinh ca "gia den" cua tung can
  const facts = { total: units.length, min: prices.length ? Math.min(...prices) : 0, max: tops.length ? Math.max(...tops) : 0 };
  const article = cleanHtml(ds.content || '');
  const indexReady = !!index();
  const rule = projectRobotsRule(pd, ds, units.length);
  const shell = indexReady && rule.shell;
  const adminNoindex = rule.adminNoindex;
  // Viec 73: toa khac trong danh ba cung ten -> tieu de tu sinh va H1 chi co ten toa duoc them so nha, ten duong. Toa doi chung giu nguyen.
  const heading = projectHeading(ds.title, pd.projectName, lang);
  const street = !isResting(id) && !h1OnHold(lang, id) && nameTaken(id, lang, name) ? streetBeside(address, name) : '';
  const texts = photoTexts(lang, id, pd.photoList);
  if (indexReady) noteProjectRobots(lang, id, shell || adminNoindex); // cho sitemap_products (src/sitemap.mjs)
  noteIndexOff(id, rule.off);
  noteBuilding(Number(id), pd); // khoi "Newest buildings" cua /en/buildings (viec 81)
  return {
    status: 200, canonical, alts, id, name, address, lat, lng, provinceId: Number(pd.provinceId) || 0,
    district: dname, dslug: u0?.dslug || enSlugOf(district),
    facts: {
      areas: trimValue(pd.areas), beds: bedsList(pd.beedRoom, lang) || trimValue(pd.beedRoom), power: trimValue(pd.powerBackup), water: trimValue(pd.hotWater),
      parking: pd.carParking === true, year: pd.releaseDate ? new Date(pd.releaseDate).getFullYear() || '' : '', standard: trimValue(pd.ownership),
      size: trimValue(pd.projectSize), priceInfo: String(pd.priceInfo || '').trim(), owner: String(pd.ownerInfo || '').trim(),
    },
    photos: photosOf(pd.photoList, null, name, lang, buildingAlts(lang, { name, district: dname }, pd.photoList, texts), texts),
    ...splitServices(services(pd.serviceIncludedList), services(pd.serviceNotIncludedList), id), amenities: services(pd.utilityList),
    near: nearPlaces(nearby(withSchools(pd.specialLocationList, lat, lng, lang), lat, lng, lang), isResting(id)),
    faq: (d.questionList || []).map((q) => ({ q: String(q.title || '').trim(), a: cleanHtml(q.content || '') })).filter((q) => q.q && q.a),
    // heading (H1): Title Admin chi lap lai ten toa (sai dau) -> ten toa da chuan theo ngon ngu (seo-auto.mjs projectHeading, 23/12/2026).
    article, intro: String(ds.description || '').trim(), heading: street && heading === name ? `${name}, ${street}` : heading,
    // Ngay sua that (23/12/2026): moi hon giua bai toa nha (Admin) va du lieu du an (back4resi). API chua tra -> '' (khong in dateModified).
    modified: ldLatest(ds.dateUpdate, pd.lastModificationTime),
    video: String(pd.videoUrl || '').trim(),
    videoMobile: String(pd.videoUrlMobile || '').trim(),
    units: sorted.map((x) => unitView(x, lang)), stats: facts,
    title: ownTitle(pd.seoTitle, name) || ownTitle(ds.metaTitle, name) || ownTitle(ds.title, name) || projectTitle(pd, lang, street),
    desc: String(pd.seoDescription || '').trim() || String(ds.metaDescription || '').trim() || ownDescription(ds.description, lang) || projectDescription(pd, lang, facts, address, isResting(id)),
    noindex: shell || adminNoindex || rule.off,
  };
}

/* ------------------------------------------------------------------ Trang khu vuc (Reference) */
export { adminAlias };
/**
 * province ("ha-noi") + alias (quan / vung / so phong ngu / du an) -> du lieu trang + pham vi loc.
 * Alias tieng Viet duoi /en|/ja -> 301 sang alias cua ngon ngu do (nhu theme). loai 8 (biet thu) -> 410.
 */
export async function landingModel(lang, province, alias, wait = false) {
  const r = await getReference(lang, province, alias || '', wait);
  if (!alias && !adminProvince(r?.dataSelected)) { // Admin khong co ban ghi trang tinh -> ban du phong di theo goi web (ca ban ghi, khong tron)
    const ds = provinceFallback(province, lang);
    if (ds) return { status: 200, ds, filter: r?.filter || null, alias: '', fallback: true };
  }
  if (r === undefined) return { status: 503 };
  let ds = r?.dataSelected;
  if (!ds && alias && lang !== 'vi') {
    // Alias VI dung nham duoi /en|/ja -> tim ban ghi bang ban VI roi chuyen sang alias dung ngon ngu.
    const vi = await getReference('vi', province, alias, true);
    if (vi === undefined) return { status: 503 }; // Admin loi: chua biet alias nay co ton tai khong -> khong 404 (23/12/2026)
    const want = lang === 'en' ? vi?.dataSelected?.aliasEn : vi?.dataSelected?.aliasJa;
    if (want && want !== alias) return { redirect: `/${lang}/${ROOT[lang]}/${province}/${encodeURIComponent(want).replace(/%2F/gi, '/')}` };
  }
  if (!ds) return alias ? { status: 404 } : { status: 200, ds: {}, filter: r?.filter || null, alias: '' };
  // Viec 87: so ghi nay luu 7 ngay -> chi ghi khi Admin vua tra loi that, khong ghi tu ban luu cu dung tam (Admin loi thi khong ghi).
  const fresh = !!alias && referenceFresh(lang, province, alias);
  if (String(ds.loai) === '8') { if (fresh) noteLandingCanon(lang, province, alias, false); return { status: 410 }; }
  const projectCanon = landingProjectCanon(lang, ds, r.filter);
  const closed = landingClosed(ds, r.filter, alias);
  // Ban ghi khong co ma, hoac thieu ca bo loc lan bai = Admin tra thieu: khong ghi, giu dieu da biet (viec 74).
  // Viec 87: trang tong quan toa mo luc chua co chi muc can thi chua biet no dan ve du an nao -> khong ghi "giu" (so nay nay luu 7 ngay).
  const blind = String(ds.loai) === '4' && !projectCanon && !closed && !index();
  if (fresh && !blind && (!closed || (Number(ds.id) > 0 && (ds.isIndex === false || r.filter)))) noteLandingCanon(lang, province, alias, !!projectCanon || closed);
  return { status: 200, ds, filter: r.filter || null, alias, projectCanon };
}

/** Trang khu vuc dang noindex khong. Dung chung cho the robots (finder.mjs) va sitemap quan / type (viec 74, 28/12/2026):
 *  - Admin tat o Index;
 *  - bai tin noi bo/video Admin luu chung bang voi trang dich (loai 90-92: "silent-connection", JA "12345"...) ma chua co bai viet that (< 200 ky tu),
 *    du Admin de isIndex = true (giong theme WP inc/landing-hygiene.php, 20/11/2026). Viet bai >= 200 ky tu -> tu index lai;
 *  - 23/12/2026: trang quan (loai 1) Admin chua gan quan trong bo loc va chua co bai (vd /quan-ha-dong): dang liet ke ca Ha Noi duoi ten quan do.
 *    Admin gan quan hoac viet bai thi tu index lai. */
export function landingClosed(ds, filter, alias) {
  if (ds?.isIndex === false) return true;
  const kind = Number(ds?.loai);
  if (!(kind >= 90 || (alias && kind === 1 && !filter?.district))) return false;
  return stripHtml(`${ds.content || ''} ${ds.description || ''}`).length < 200;
}

/**
 * 15/12/2026: trang tong quan TOA NHA (Admin loai 4, vd /vi/cho-thue-can-ho/ha-noi/times-city) dung CHUNG ban ghi voi trang du an
 * (/vi/cho-thue-can-ho/ha-noi/quan-hai-ba-trung/times-city-3): cung tieu de, H1, bai viet -> Google coi la trang trung.
 * Search Console API 15/12 (21 cap): Google tu chon trang tong quan o 6 toa (Times City, Skylake, Indochina, Authentic, Fraser Suites,
 * Gardenia) du trang du an co nhieu hien thi/nhap hon; Lotte (tong quan 301 ve trang du an tu 28/11) nay la trang du an manh nhat.
 * -> canonical ve trang du an CUNG ngon ngu (khong redirect: link menu / URL cu van mo binh thuong). null = giu canonical cua chinh trang.
 * Bo qua khi: Admin tat index, bo loc cua trang gom du an khac, trang du an dang noindex (vo / Admin tat), URL du an rac.
 */
// 16/12/2026: trang tong quan da canonical sang trang du an -> src/sitemap.mjs bo URL do khoi sitemap quan/type (sitemap chi nen liet ke URL chinh tac).
// 28/12/2026 (viec 74): trang dang noindex (landingClosed) cung bo. 31/12/2026 (viec 87): so ghi luu ra tep, xem src/landing-memory.mjs.
// Ghi khi trang duoc mo hoac khi sitemap cho lam nong (warmLandingCanon).
let landWarm = null;
/** list: [{ lang, province, alias, slow }] chua biet hoac ghi da cu -> hoi Admin (cache API dung chung), chay nen; moi lan chi 1 dot.
 *  Chua biet: 2 luong. slow = da biet, qua 7 ngay: hoi sau cung, tung trang mot. */
export function warmLandingCanon(list) {
  if (landWarm || !list.length || !index()) return landWarm;
  const first = list.filter((x) => !x.slow), later = list.filter((x) => x.slow);
  const worker = async (q) => {
    for (let x = q.shift(); x; x = q.shift()) {
      try {
        const r = await landingModel(x.lang, x.province, x.alias, true);
        // Admin khong co ban ghi: ghi de khoi hoi lai moi lan; trang da biet thi giu dieu da biet (chi doi ngay). Chi ghi o day, khach mo dia chi la khong ghi.
        if (r.status === 404 && referenceFresh(x.lang, x.province, x.alias)) noteLandingCanon(x.lang, x.province, x.alias, landingCanonKnown(x.lang, x.province, x.alias) === true);
      } catch (e) { console.warn('[landing-canon]', x.lang, x.alias, e.message); }
    }
  };
  landWarm = Promise.all([worker(first), worker(first)]).then(() => worker(later)).finally(() => { landWarm = null; });
  return landWarm;
}

function landingProjectCanon(lang, ds, filter) {
  const pid = Number(ds?.idApi) || 0, fpid = Number(filter?.project_id) || 0;
  if (String(ds?.loai) !== '4' || pid <= 0 || (fpid && fpid !== pid) || ds.isIndex === false || projectNoindex(lang, pid) === true) return null;
  const u0 = unitsOfProject(pid)[0];
  const at = (l) => (u0 ? projectPath(u0, l) : sitemapProjectPath(pid, l));
  const path = at(lang);
  if (!okPath(path)) return null;
  // hreflang = bo URL cua trang du an (dung cum canonical), giong projectModel.
  return { path, alts: Object.fromEntries(['vi', 'en', 'ja'].map((l) => [l, at(l)]).filter(([, x]) => okPath(x))) };
}
