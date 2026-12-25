// Chep chu cua anh (alt, chu thich) tu tep bot anh xuat vao web - viec 48, 25/12/2026.
//   node tools/photo-text.mjs "<thu muc bot xuat>"
// Thu muc co cac tep ...vi.json, ...en.json, ...ja.json (moi thu tieng mot hay nhieu tep, vd can-vi.json + toa-vi.json), moi tep { khoa: [alt, chu thich] }:
//   anh can: khoa = ten tep bo duoi, bo "_800x600" (tan cung "-id<ma can>");  anh toa: khoa = "<ma du an>/<ten tep bo duoi>".
// Ra data/photo-text.vi.br, data/photo-text.ja.br (src/photo-text.mjs doc luc bat). Xong thi commit hai tep nay, khong phai sua ma.
// Bo mot anh khoi CA HAI thu tieng khi: thieu mot thu tieng / thieu chu, khoa khong ro cua can hay toa nao, co so phong / ma can / ten thap (Loi 23/12/2026).
// Anh bi bo khong mat chu: trang dung cau tu ghep.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checkOf, groupOf } from '../src/photo-text.mjs';
import { districtLabel, latinName } from '../src/seo-auto.mjs';

const flat = (s) => (typeof s === 'string' ? s.normalize('NFC').replace(/\s+/g, ' ').trim() : '');

// Noi thang la so phong, ma can, ten thap
const ROOM = [
  /(?:biển số|số phòng|phòng số|căn số|căn hộ số|mã căn|cửa số|(?<!\p{L})phòng|(?<!\p{L})căn(?: hộ)?) ?(?:số )?(?:\p{Lu}{1,3}[-.]?\d+|\d{3,})/iu,
  /\b(?:room|unit|apartment|flat|suite|door|number plate|sign)(?: (?:number|numbered|no\.?|marked|reading|sign|plate))* (?:[A-Z]{1,3}[-.]?\d+|\d{3,})/i,
  /\d+ ?号(?:室|棟)/, /(?<!\p{L})(?:[Tt]òa|[Tt]oà|[Tt]háp|[Bb]lock|[Tt]ower|[Bb]uilding) (?:\p{Lu}\d{0,3}|\d{1,2})(?![\p{L}\p{N}])(?! ?(?:tầng|storey|floor))/u, /(?:タワー|棟)[A-Z]?\d{1,2}(?![\d階])|[A-Z]\d?棟/,
];
// So 3 chu so tro len dung mot minh: chi nhan khi nam trong ten toa, hoac la so nha trong dia chi
const ADDRESS = [/(?:^|(?:tại|ở|chỉ|là) |, )[Ss]ố \d+\p{Lu}?(?:\/\d+)*(?= \p{Lu})/gu, /\bNo\. ?\d+[A-Z]?(?:\/\d+)*(?= [A-Z])/g, /\d+番地/g, /(?:[Nn]gõ|[Nn]gách|[Ll]ane|[Aa]lley) \d+/g];
/** Cau co so phong, ma can, ten thap khong. name: ten toa (so va ten thap nam trong ten toa thi khong tinh). */
export function tellsRoom(text, name = '') {
  let s = flat(text); const n = flat(name);
  for (const x of [n, latinName(n, 'en')]) if (x) s = s.split(x).join(' ');
  if (ROOM.some((re) => re.test(s))) return true;
  for (const re of ADDRESS) s = s.replace(re, ' ');
  return [...s.matchAll(/\d{3,}/g)].some((m) => !new RegExp(`(?<!\\d)${m[0]}(?!\\d)`).test(n));
}

/** all: { vi, en, ja } = { khoa: [alt, chu thich] }; nameOf(nhom) -> ten toa. -> { groups: { vi, ja }, kept, dropped: { ly do: [khoa] }, odd: [ten quan Nhat la] } */
export function build(all, nameOf = () => '', districts = new Set()) {
  const groups = { vi: {}, ja: {} }, dropped = { 'thieu chu': [], 'khong ro can / toa': [], 'so phong, ma can, ten thap': [] }, odd = new Set(); let kept = 0;
  for (const id of new Set(['vi', 'en', 'ja'].flatMap((l) => Object.keys(all[l])))) {
    const t = {}; for (const l of ['vi', 'en', 'ja']) t[l] = Array.isArray(all[l][id]) ? all[l][id].slice(0, 2).map(flat) : [];
    if (Object.values(t).some((x) => x.length < 2 || !x[0] || !x[1])) { dropped['thieu chu'].push(id); continue; }
    const m = /^(\d+)\/(.+)$/.exec(id), key = m ? m[2] : id, g = id.includes('/') && !m ? '' : groupOf(key, m?.[1]);
    if (!g) { dropped['khong ro can / toa'].push(id); continue; }
    if ([...t.vi, ...t.en, ...t.ja].some((x) => tellsRoom(x, nameOf(g)))) { dropped['so phong, ma can, ten thap'].push(id); continue; }
    t.ja = t.ja.map((x) => x.replace(/[ァ-ヶー]+区/g, (d) => { const w = districtLabel({ districtName: d }, 'ja'); if (districts.size && !districts.has(w)) odd.add(d); return w; }));
    for (const l of ['vi', 'ja']) (groups[l][g] ??= {})[key] = [checkOf(t.en[0]), ...t[l]];
    kept++;
  }
  return { groups, kept, dropped, odd: [...odd] };
}
/** Mot thu tieng -> noi dung tep .br. */
export function pack(groups, info = {}) {
  const lines = [['info', { photos: Object.values(groups).reduce((n, g) => n + Object.keys(g).length, 0), ...info }], ...Object.entries(groups)];
  const raw = Buffer.from(lines.map(([g, v]) => `${g}\t${JSON.stringify(v)}\n`).join(''));
  return zlib.brotliCompressSync(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_LGWIN]: 24, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: raw.length } });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const from = process.argv[2], data = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
  const stop = (m) => { console.error('DUNG: ' + m); process.exit(1); };
  if (!from || !fs.existsSync(from)) stop('can thu muc bot xuat: node tools/photo-text.mjs "<thu muc>"');
  const all = { vi: {}, en: {}, ja: {} };
  for (const f of fs.readdirSync(from)) { const l = /(?:^|[-_.])(vi|en|ja)\.json$/i.exec(f)?.[1].toLowerCase(); if (l) Object.assign(all[l], JSON.parse(fs.readFileSync(path.join(from, f), 'utf8'))); }
  for (const l of ['vi', 'en', 'ja']) if (!Object.keys(all[l]).length) stop(`thieu tep ${l}.json trong ${from}`);
  // Ten toa: danh ba toa nha + chi muc can tren may (neu co)
  const json = (f) => { try { return JSON.parse(fs.readFileSync(path.join(data, f), 'utf8')); } catch { return {}; } };
  const dir = json('building-directory.json'), names = new Map((dir.vi || []).map((x) => ['p' + x[0], x[1]]));
  for (const x of json('apt-index.json').items || []) names.set('u' + x.id, x.project);
  const r = build(all, (g) => names.get(g) || '', new Set((dir.ja || []).map((x) => x[2])));
  if (!r.kept) stop('khong nhan duoc anh nao, giu nguyen tep cu');
  const out = { vi: pack(r.groups.vi, { built: new Date().toISOString().slice(0, 10) }), ja: pack(r.groups.ja, { built: new Date().toISOString().slice(0, 10) }) };
  for (const l of ['vi', 'ja']) fs.writeFileSync(path.join(data, `photo-text.${l}.br`), out[l]);
  const n = Object.keys(r.groups.vi), c = (k) => n.filter((g) => g[0] === k).reduce((s, g) => s + Object.keys(r.groups.vi[g]).length, 0);
  console.log(`Nhan ${r.kept} anh: ${c('u')} anh can (${n.filter((g) => g[0] === 'u').length} can), ${c('p')} anh toa (${n.filter((g) => g[0] === 'p').length} toa)`);
  for (const [why, ids] of Object.entries(r.dropped)) console.log(`Bo ${ids.length} anh: ${why}${ids.length ? ' - vd ' + ids.slice(0, 5).join(', ') : ''}`);
  if (r.odd.length) console.log('CHU Y ten quan tieng Nhat khong co trong danh ba web:', r.odd.join(', '), '-> them vao JA_DISTRICT (src/seo-auto.mjs) roi chay lai');
  for (const l of ['vi', 'ja']) console.log(`data/photo-text.${l}.br ${(out[l].length / 1024).toFixed(0)} KB${out[l].length > 1048576 ? '  CHU Y: qua 1 MB' : ''}`);
}
