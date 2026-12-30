// Danh sach bai viet day du cua tung ngon ngu, giu trong bo nho (24/12/2026). Dung chung cho dong dan o /buildings (viec 34), khoi "Bai lien quan"
// (viec 30) va dong "Xem them" o trang dia diem (viec 38): tieu de, anh, duong dan lay theo ma bai, khong goi Admin rieng cho tung bai.
//  - Doc cac trang Blogs/GetIndex (~5 trang moi ngon ngu) khi co nguoi mo trang can toi; qua FRESH_MS thi doc lai o nen, trong luc do dung ban cu.
//  - Lan dau cho toi da WAIT_MS tinh tu luc bat dau doc; chua xong hoac loi -> trang hien nhu khi khong co danh sach, RETRY_MS sau moi thu lai.
//  - Thieu mot trang = coi nhu chua doc duoc, giu ban cu (khong de mot bai bong dung bien mat).
import { getBlogs, redirectsNow } from './api.mjs';
import { paths } from './i18n.mjs';
import { finalPath } from './redirects.mjs';
import { isTranslationRow } from './blog-rows.mjs';

const FRESH_MS = 600_000, RETRY_MS = 60_000, WAIT_MS = 1500, MAX_PAGES = 40;
const lists = {}; // lang -> { map: Map(id -> dong API) | null, at: luc doc xong, tried: luc bat dau lan doc gan nhat, busy: Promise | null }

/** Bo duoi ten thuong hieu trong tieu de Admin. */
export const cleanTitle = (s) => String(s || '').replace(/\s*[|｜]\s*(property\s*plus|プロパティプラス)\s*$/i, '').trim();

// ---------- Khoi "Living in Hanoi" o trang chu (30/12/2026, viec 82)
// Truoc do khoi lay khamPhaVietNamList cua Home/GetIndex = chi chuyen muc 14, nen bai moi cua chuyen muc khac khong bao gio len trang chu.
/** Bai viet cho chu nha: khong hien trong khoi danh cho nguoi thue. Co bai moi cho chu nha thi them ma vao day. */
export const OWNER_POSTS = new Set([286]);
/** Danh sach API -> cac bai moi nhat cho nguoi thue, giu thu tu Admin; bo dong ban dich, bai da chuyen huong. */
export const newestOf = (lang, list, n = 6) => (Array.isArray(list) ? list : []).filter((x) => !isTranslationRow(x) && !OWNER_POSTS.has(Number(x?.id)) && postOf(lang, x)).slice(0, n);
const newest = {}; // lang -> cac bai cua lan doc gan nhat
/**
 * Goi NGAY dau trang (chay song song voi cac luot goi khac), tra ve ham lay ket qua, goi khi phan con lai cua trang da xong:
 * da co danh sach -> dung luon; Admin loi hoac chua tra loi -> dung lan doc truoc, chua doc duoc lan nao thi cho them toi da ms.
 * [] = chua co gi hoac Admin tra danh sach rong: noi goi dung danh sach cu.
 */
export function newestPosts(lang, ms = 300) {
  let done = false;
  const asked = getBlogs(lang, '', 1).catch(() => undefined).then((r) => { if (r !== undefined) newest[lang] = newestOf(lang, r?.listBlog); done = true; }); // undefined = Admin loi: giu lan doc truoc
  return async () => {
    if (!done && !newest[lang]?.length) { let timer; await Promise.race([asked, new Promise((go) => { timer = setTimeout(go, ms); })]); clearTimeout(timer); }
    return newest[lang] || [];
  };
}

/** Doc het cac trang; null = Admin loi hoac danh sach rong. */
export async function readPosts(lang, get = getBlogs) {
  const first = await get(lang, '', 1);
  if (!first?.listBlog?.length) return null;
  const pages = Math.min(MAX_PAGES, Math.ceil((Number(first.totalItem) || 0) / (Number(first.take) || 16)));
  const rest = await Promise.all(Array.from({ length: Math.max(0, pages - 1) }, (_, i) => get(lang, '', i + 2)));
  if (rest.some((r) => !Array.isArray(r?.listBlog))) return null;
  const map = new Map();
  for (const x of [first, ...rest].flatMap((r) => r.listBlog)) if (x?.id && !isTranslationRow(x)) map.set(Number(x.id), x);
  return map;
}

/** Bao dam da thu doc danh sach. Khong nem loi, khong cho qua WAIT_MS. */
export async function postsReady(lang) {
  const s = (lists[lang] ??= { map: null, at: 0, tried: 0, busy: null }), now = Date.now();
  if (!s.busy && now - s.at >= FRESH_MS && now - s.tried >= RETRY_MS) {
    s.tried = now;
    s.busy = readPosts(lang).then((m) => { if (m) { s.map = m; s.at = Date.now(); } }).catch((e) => console.warn('[post-list]', lang, e.message)).finally(() => { s.busy = null; });
  }
  const left = s.tried + WAIT_MS - now;
  if (s.map || !s.busy || left <= 0) return;
  let timer;
  await Promise.race([s.busy, new Promise((done) => { timer = setTimeout(done, left); })]).finally(() => clearTimeout(timer));
}

/** 1 dong bai (danh sach hoac listLQ) -> { id, title, img, href }; null = khong co, hoac dia chi da chuyen huong. */
export function postOf(lang, x) {
  if (!x?.id || !x.alias || !x.title || x.isHienThi === false) return null;
  const href = paths(lang).blog(x.alias, x.id);
  return finalPath(href, redirectsNow()) ? null : { id: Number(x.id), title: cleanTitle(x.title), img: x.img || '', href };
}
/** true = danh sach da doc duoc. */
export const hasPosts = (lang) => !!lists[lang]?.map;
/** Bai theo ma o ngon ngu dang xem; null = khong mo duoc, da chuyen huong, hoac chua doc duoc danh sach. Goi sau postsReady(). */
export const postById = (lang, id) => postOf(lang, lists[lang]?.map?.get(Number(id)));
