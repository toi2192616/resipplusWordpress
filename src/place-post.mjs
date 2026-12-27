// The "Bai viet cung chu de" o trang dia diem, dan sang bai viet (phan cuoi viec 38, 24/12/2026; tu dong chu thanh the: viec 51, 27/12/2026).
// data/place-posts.json: { "<id bai>": [id dia diem], "none": [id dia diem khong dan] } - thang quy tac theo loai va theo ten.
// Bai khong mo duoc o ngon ngu dang xem, hoac web chua doc duoc danh sach bai (post-list.mjs) -> khong co the.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { esc } from './util.mjs';
import { postById } from './post-list.mjs';
import { icon } from './page-parts.mjs';
import { realType } from './place-types.mjs';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'place-posts.json');
/** Tep -> Map(id dia diem -> id bai, 0 = khong dan); thieu tep hoac hong thi rong, chi con quy tac theo loai va ten. */
export function readPlaces(file = FILE) {
  try { return new Map(Object.entries(JSON.parse(fs.readFileSync(file, 'utf8'))).flatMap(([post, ids]) => (Array.isArray(ids) ? ids.map((i) => [Number(i), Number(post) || 0]) : []))); } catch (e) { console.warn('[place-post]', e.message); return new Map(); }
}
const PLACES = readPlaces();
// Loai (place-parts.mjs TYPES): benh vien, phong kham, nha khoa -> phong kham quoc te; quan ca phe; truong hoc; sieu thi, cho -> mua sam.
const BY_TYPE = { 1: 283, 2: 283, 7: 283, 8: 235, 16: 66, 12: 227, 13: 227 };
// Nha hang, nha hang kem bar, quan mi them vao Admin sau nay: xet ten o ngon ngu dang xem. "Nhat Tan", "Nhat Chieu" la ten duong, phuong.
const FOOD = new Set([3, 4, 6]);
const JAPAN = /(?<!\p{L})nhật(?!\p{L}|\s+(?:tân|chiêu)(?!\p{L}))|japan|日本|日系|sushi|寿司|ramen|ラーメン|izakaya|居酒屋|robata|yakiniku|焼肉|udon|うどん|(?<!\p{L})soba(?!\p{L})/iu;
const KOREA = /hàn quốc|korea|韓国/iu;

/** Dia diem -> id bai, 0 = khong dan. */
export function placePostId(d, places = PLACES) {
  const own = places.get(Number(d?.id));
  if (own !== undefined) return own;
  const type = realType(Number(d?.type) || Number(/^\s*\d+/.exec(d?.typeDisp || '')?.[0]) || 0, d?.name); // thu y: khong dan sang bai phong kham
  if (!FOOD.has(type)) return BY_TYPE[type] || 0;
  const name = String(d?.name || '').normalize('NFC'), jp = JAPAN.test(name), kr = KOREA.test(name);
  return jp === kr ? 0 : jp ? 229 : 230;
}

/** The dan (HTML), '' = khong co. Tieu de lay tu bai viet, bo phan sau "｜". Nhan nam ngoai <a>: chu cua link chi la ten bai, CSS cho bam ca the. Goi sau postsReady(lang). */
export function placePostHtml(lang, d) {
  const x = postById(lang, placePostId(d));
  if (!x) return '';
  return `<p class="el__read"><small>${{ vi: 'Bài viết cùng chủ đề', en: 'Related guide', ja: '関連記事' }[lang]}</small> <a href="${esc(x.href)}">${esc(x.title.split('｜')[0].trim())}</a>${icon.arrow}</p>`;
}
