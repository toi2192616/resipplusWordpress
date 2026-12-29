#!/usr/bin/env node
// Dung data/building-years.json cho khoi "Newest buildings" (src/new-buildings.mjs) tu ban luu cua Admin tren may (data/api-copy). Khong goi Admin.
//   node tools/building-years.mjs            chi in, khong ghi
//   node tools/building-years.mjs --write    ghi tep
// Khong can chay thuong xuyen: web that tu cap nhat vao data/building-years.local.json khi trang toa duoc mo.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { yearRow } from '../src/new-buildings.mjs';

const DATA = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data'), COPY = path.join(DATA, 'api-copy'), KEEP = 60;
const seen = new Map(); // ma toa -> { t, row }: moi toa co toi 3 ban luu (3 ngon ngu), lay ban moi nhat
for (const f of fs.readdirSync(COPY)) {
  if (!f.endsWith('.gz')) continue;
  const p = path.join(COPY, f), t = fs.statSync(p).mtimeMs;
  let pd; try { pd = JSON.parse(zlib.gunzipSync(fs.readFileSync(p))).result?.projectDetail; } catch { continue; }
  if (!pd?.projectId || Number(pd.projectResiType) === 3 || t <= (seen.get(pd.projectId)?.t || 0)) continue;
  seen.set(pd.projectId, { t, row: yearRow(pd), name: pd.projectName });
}
const all = [...seen].filter(([, x]) => x.row[0]).sort((a, b) => (a[1].row[0] < b[1].row[0] ? 1 : a[1].row[0] > b[1].row[0] ? -1 : b[0] - a[0])).slice(0, KEEP);
console.log(`${seen.size} toa trong ban luu, ${[...seen.values()].filter((x) => x.row[0]).length} toa co ngay hoan thanh, giu ${all.length} toa moi nhat`);
for (const [pid, x] of all.slice(0, 12)) console.log(' ', x.row[0], pid, x.name);
if (process.argv.includes('--write')) {
  const updated = new Date(Math.max(...[...seen.values()].map((x) => x.t))).toISOString().slice(0, 10);
  fs.writeFileSync(path.join(DATA, 'building-years.json'), `{ "updated": "${updated}", "b": {\n${all.map(([pid, x]) => `"${pid}": ${JSON.stringify(x.row)}`).join(',\n')}\n} }\n`);
}
