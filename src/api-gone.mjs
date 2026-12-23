// Admin bao "khong ton tai" HANG LOAT (23/12/2026). Admin tra 302 -> trang dang nhap ca khi ban ghi khong ton tai lan khi chinh no dang loi, nen
// nhin tung phan hoi thi khong phan biet duoc. Do thu voi Admin gia: loi hang loat -> trang quan / toa nha / can / blog va URL cu deu 404, ban luu
// cu bi ghi de; Admin het loi roi web con 404 toi 30 phut, toa nha roi khoi sitemap toi 7 ngay. Luat (Web Resi chot 23/12):
//  - MOT dia chi le chuyen sang "khong ton tai" -> tin: da go, null, trang 404.
//  - LIMIT dia chi khac nhau, truoc do CO du lieu, lien tiep bao "khong ton tai" -> Admin loi: tra lai ban luu cu cho ca cac dia chi truoc do,
//    khong ghi null de len, chua co ban luu -> undefined (503).
// "Lien tiep" tinh theo tung loai API (Project/Detail, Blogs/GetDetail...): loai do tra 200 la dem lai tu dau - go vai toa nha trong ngay khong bi
// nham, ma chi mot loai API hong (cac loai khac van 200) cung bat duoc. Het loi khi tung loai da bao loi tra 200 lai, hoac Admin da tra 200 va
// CALM_MS khong gap them loi (loai it nguoi mo khong giu co loi hang gio).
// Ap dung cho moi kieu "khong ton tai": 302 dang nhap, 404 / 410 (IIS tra 404 cho moi dia chi khi ung dung chua len), /Error cua _GetDetail.
// 24/12/2026 - TRA RONG (00:30 back4resi 503, Admin tra 200 nhung projectId 0 -> phan lon trang toa nha va trang can 404). Admin khoe khong
// bao gio tra 200 rong (ma khong ton tai: 302 hoac /Error; thu 26 toa + 24 can) nen day LUON la Admin loi, ke ca mot dia chi le: hollow() - khong null,
// khong ghi bo nho, dem chung vao so loi hang loat. Ma rac van 404 nho listed(): chi muc can ho biet toa / can nao dang co.
const LIMIT = 3, BLANK_MAX = 500, CALM_MS = 10 * 60_000;
// Cac dia chi nay luon co, khong ai "go" duoc -> tinh nhu "truoc do co du lieu" ca khi web vua khoi dong, chua co ban luu nao.
const ALWAYS = /^(Home\/(GetIndex|HeaderInvokeAsync|FooterInvokeAsync|_GetIndexSuccess|GetLogUrlSite)|Apartment\/_GetAllDistrict|About\/GetIndex)$/i;

const had = new Map();   // key -> { g, old }: truoc do co du lieu, vua bao "khong ton tai" (toi da LIMIT muc)
const blank = new Map(); // key -> g: chua tung co du lieu, bao "khong ton tai" ke tu lan 200 gan nhat cua loai do
const bad = new Set();   // loai API dang bao loi hang loat
const fine = new Set();  // loai API da tra 200 ke tu luc bat dau loi
let since = 0, last = 0, okAt = 0; // bat dau loi; lan gan nhat dia chi co du lieu bi tu choi; lan gan nhat Admin tra 200

const listers = []; // (la can ho, id) -> true dang co | false khong co | null chua biet
/** apt-index.mjs, our-projects.mjs dang ky (khong import nguoc tu day: vong lap). */
export const setListed = (fn) => { listers.push(fn); };
const recordId = (url) => { try { return Number(new URL(url).searchParams.get('id')) || 0; } catch { return 0; } };
/** Toa nha / can cua dia chi nay co trong chi muc khong: true / false / null = khong biet (chi muc chua co hoac tat, loai API khac). */
export function listed(url) {
  const m = /^(?:(Apartment\/_GetDetail)|Project\/(?:Detail|_Project))$/i.exec(kind(url)), id = recordId(url);
  if (!m || !id) return null;
  const say = listers.map((fn) => fn(!!m[1], id));
  return say.includes(true) ? true : say.includes(false) ? false : null;
}

const kind = (url) => { try { return new URL(url).pathname.replace(/^\/(?:(?:vi|en|ja)\/)?/i, ''); } catch { return url; } };

function end() {
  console.warn(`[api] Admin het bao "khong ton tai" hang loat sau ${Math.round((Date.now() - since) / 1000)} giay`);
  bad.clear(); fine.clear(); since = 0;
}
const calm = () => { if (bad.size && okAt > last && Date.now() - last > CALM_MS) end(); };

/** Dia chi vua tra du lieu (200). Tra ve cac dia chi cung loai da bao "khong ton tai" truoc do: nay chac chan la bi go, khong phai loi hang loat. */
export function works(url) {
  const g = kind(url), gone = [];
  okAt = Date.now();
  for (const [k, x] of had) if (x.g === g) { had.delete(k); if (k !== url && !x.kept) gone.push(k); }
  for (const [k, x] of blank) if (x === g) blank.delete(k);
  if (!bad.size) return gone;
  fine.add(g); bad.delete(g);
  if (!bad.size) end(); else calm();
  return gone;
}

/** Cac dia chi vua bao "khong ton tai", dang cho xac nhan la bi go hay Admin loi (duoi LIMIT muc). */
export const doubted = () => [...had].filter(([, x]) => !x.kept).map(([k]) => k);

/** Du LIMIT dia chi -> bat co loi; tra ve cac muc can hoan lai. */
function mass(key) {
  last = Date.now(); since ||= last;
  for (const x of had.values()) { bad.add(x.g); fine.delete(x.g); }
  console.warn(`[api] Admin bao "khong ton tai" / tra rong hang loat (${[...bad].join(', ')}): giu ban luu cu`);
  const undo = [...[...had].filter(([k, x]) => k !== key && !x.kept).map(([k, x]) => [k, x.old]), ...[...blank.keys()].map((k) => [k, null])];
  had.clear(); blank.clear();
  return undo;
}

/** Admin tra 200 rong, hoac /Error cho can dang co trong chi muc: chac chan la loi. Dem theo toa / can (ba ngon ngu = mot). Tra ve cac muc can hoan lai. */
export function hollow(url) {
  const g = kind(url);
  calm();
  if (bad.size && !fine.has(g)) { bad.add(g); last = Date.now(); return []; }
  had.set(`${g}#${recordId(url)}`, { g, kept: true });
  return had.size < LIMIT ? [] : mass('');
}

/**
 * Dia chi vua bao "khong ton tai"; hit = ban luu truoc do (neu co); onDisk = co ban luu tren dia (cung la "truoc do co du lieu").
 * null = tin, ghi null nhu thuong. Mang [[key, ban luu cu | null]] = Admin loi: tra lai cac muc nay (null = xoa) va coi luot nay la loi tam thoi.
 */
export function missing(key, url, hit, onDisk = false) {
  const g = kind(url), known = !!hit?.v || onDisk || ALWAYS.test(g) || listed(url) === true;
  calm();
  if (bad.size && !fine.has(g)) { if (known) { bad.add(g); last = Date.now(); } return []; }
  if (!known) { if (!had.has(key)) { blank.set(key, g); if (blank.size > BLANK_MAX) blank.delete(blank.keys().next().value); } return null; }
  if (!had.has(key)) had.set(key, { g, old: hit?.v ? hit : null });
  return had.size < LIMIT ? null : mass(key);
}

/** Cho /healthz: null = binh thuong. */
export const refused = () => { calm(); return bad.size ? { since: new Date(since).toISOString(), last: new Date(last).toISOString(), kinds: [...bad] } : null; };
