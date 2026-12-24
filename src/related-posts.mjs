// Khoi "Bai lien quan" cuoi bai viet (viec 30, 24/12/2026). Truoc do Admin tra bon bai ngau nhien (listLQ), moi lan tai mot khac.
// Bang data/related-posts.json: { "<id bai>": [6 id theo thu tu uu tien] }, chung cho ba ngon ngu. Lay bon bai dau con mo duoc o ngon ngu dang xem;
// thieu thi bu bang listLQ. Bai chua co trong bang, hoac web chua doc duoc danh sach bai (post-list.mjs) -> listLQ nhu cu.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hasPosts, postById, postOf } from './post-list.mjs';
import { isTranslationRow } from './blog-rows.mjs';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'related-posts.json');
/** Tep -> bang; thieu tep hoac hong thi bang rong, web van chay. */
export function readTable(file = FILE) {
  try { return Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync(file, 'utf8'))).filter(([, v]) => Array.isArray(v))); } catch (e) { console.warn('[related-posts]', e.message); return {}; }
}
const TABLE = readTable();

/** -> [{ id, title, img, href }] toi da max bai, khong trung, khong co chinh bai dang xem, khong co bai da chuyen huong. Goi sau postsReady(lang). */
export function relatedPosts(lang, id, listLQ, { table = TABLE, max = 4 } = {}) {
  const out = [], had = new Set([Number(id)]);
  const add = (x) => { if (x && out.length < max && !had.has(x.id)) { had.add(x.id); out.push(x); } };
  if (hasPosts(lang)) for (const i of table[id] || []) add(postById(lang, i));
  for (const x of listLQ || []) if (!isTranslationRow(x)) add(postOf(lang, x));
  return out;
}
