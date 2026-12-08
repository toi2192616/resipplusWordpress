// Anh + video cua trang "Du an cua chung toi" (phuong an A, 8/12/2026): khung anh dau trang (phim gioi thieu + anh dich vu)
// va hang video dich vu duoi muc "Da gom trong gia thue".
//
// Nguon: Admin > Dich vu (API Service/ServiceType?ListIdSiteBase=n; moi muc: tieu de, anh bia, noi dung co khung YouTube).
// - Neu Admin co danh sach rieng cho trang nay (OURS_LIST) -> dung no: muc co video dau tien = phim lon, moi anh bia = anh khung.
// - Chua co -> TAM dung video + anh bia cua 4 trang dich vu (1 CSKH, 2 Buong phong, 3 Ky thuat, 4 Dang ky dich vu)
//   va phim "Five-star service of Property Plus" (Loi se thay bang TVC + anh dich vu rieng).
import { apiGet } from './api.mjs';
import { img } from './util.mjs';
import { youtubeId } from './detail-parts.mjs';

export const OURS_LIST = Number(process.env.PP_OURS_LIST || 5);
const TVC = '5dwCYdjxOqM'; // "FIVE-STAR SERVICE OF PROPERTY PLUS" (YouTube kenh PP)
// Thu tu anh tam (id muc Admin): anh it chu nhat truoc - khan in logo, don phong, ky thuat, CSKH...
const PHOTO_ORDER = [1314, 1318, 1312, 1313, 1320, 1317, 1315, 1316, 1319, 1321];
// Hang video duoi dich vu: CSKH, Buong phong, Ky thuat.
const VIDEO_ROW = [1313, 1314, 1312];

const rank = (order) => (a, b) => (order.indexOf(a.id) + 1 || 99) - (order.indexOf(b.id) + 1 || 99);

export async function oursMedia(lang) {
  const get = (n) => apiGet(`${lang}/Service/ServiceType`, { ListIdSiteBase: n }, 1800).then((r) => r?.result || []).catch(() => []);
  const own = await get(OURS_LIST);
  const pool = own.length ? own : (await Promise.all([1, 2, 3, 4].map(get))).flat();
  const items = pool.map((x) => ({ id: Number(x.id), title: String(x.title || '').trim(), img: img(x.img), yt: youtubeId(x.content) }));

  const video = own.length ? (items.find((x) => x.yt)?.yt || '') : TVC;
  const seen = new Set();
  const photos = (own.length ? items : [...items].sort(rank(PHOTO_ORDER)))
    .filter((x) => x.img && !seen.has(x.img) && seen.add(x.img))
    .map((x) => ({ big: x.img, small: x.img, alt: x.title, caption: x.title }));

  const used = new Set([video]);
  const videos = (own.length ? items : [...items].sort(rank(VIDEO_ROW)))
    .filter((x) => x.yt && x.img && !used.has(x.yt) && used.add(x.yt))
    .slice(0, 3)
    .map((x) => ({ id: x.yt, title: x.title, img: x.img }));

  return { video, photos, videos, fromAdmin: own.length > 0 };
}
