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

/** Doc het cac trang; null = Admin loi hoac danh sach rong. */
export async function readPosts(lang, get = getBlogs) {
  const first = await get(lang, '', 1);
  if (!first?.listBlog?.length) return null;
  const pages = Math.min(MAX_PAGES, Math.ceil((Number(first.totalItem) || 0) / (Number(first.take) || 16)));
  const rest = await Promise.all(Array.from({ length: Math.max(0, pages - 1) }, (_, i) => get(lang, '', i + 2)));
  if (rest.some((r) => !Array.isArray(r?.listBlog))) return null;
  const map = new Map();
  for (const x of [first, ...rest].flatMap((r) => r.listBlog)) if (x?.id && x.alias && x.title && x.isHienThi !== false && !isTranslationRow(x)) map.set(Number(x.id), x);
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
  if (!x?.id || !x.alias || !x.title) return null;
  const href = paths(lang).blog(x.alias, x.id);
  return finalPath(href, redirectsNow()) ? null : { id: Number(x.id), title: cleanTitle(x.title), img: x.img || '', href };
}
/** true = danh sach da doc duoc. */
export const hasPosts = (lang) => !!lists[lang]?.map;
/** Bai theo ma o ngon ngu dang xem; null = khong mo duoc, da chuyen huong, hoac chua doc duoc danh sach. Goi sau postsReady(). */
export const postById = (lang, id) => postOf(lang, lists[lang]?.map?.get(Number(id)));
