#!/usr/bin/env node
// Cap nhat data/schools.json (nhom "Truong hoc" o khoi Quanh toa nha, src/schools.mjs) khi Admin them / doi ho so truong - viec 54, 27/12/2026.
//   node tools/schools.mjs            chi so sanh, in khac biet (khong ghi)
//   node tools/schools.mjs --write    ghi ten, dia chi, toa do moi
//   node tools/schools.mjs --fixes    chi ap bang FIXES vao tep dang co, KHONG goi Admin
// Vi sao ghi san ra tep: specialLocationList cua toa khong tra loai 16, schoolList phai gan tay tung toa (dang trong), con anotherLocationList cua
// EasyLiving/_Detail chi co 20 dia diem dau. Doc tung ho so: 29 x 3 ngon ngu = 87 lan GET, MOI LUC MOT LAN (Admin tung treo vi
// nhieu luot goi song song), loi 3 truong thi dung han - chay tay, web khong goi.
// Danh sach ma do Web Resi chon (bo ban trung, trung tam ngoai ngu, lop nau an, ban tinh, dai hoc). Them truong: them ma vao IDS roi chay --write.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
process.env.PP_INDEX = '0'; process.env.PP_COPY_MB = '0'; // khong quet chi muc, khong ghi ban luu
const { getEasyLiving } = await import('../src/api.mjs');
const { inHanoi } = await import('../src/place-parts.mjs');
const IDS = [44, 45, 46, 47, 48, 57, 223, 225, 226, 227, 228, 229, 230, 231, 232, 233, 324, 329, 476, // truong
  49, 50, 51, 52, 55, 56, 350, 351, 353, 354]; // mau giao
// Ten, dia chi Admin con ghi sai hoac cu (Web Resi soat 27/12/2026): de len ban doc tu Admin, nen --write khong lam mat. Admin sua dung roi thi xoa dong o day.
const FIXES = {
  46: { name: { ja: 'ブリティッシュ・ベトナミーズ・インターナショナルスクール・ハノイ(BVIS)' } },
  47: { name: { ja: 'コンコーディア・インターナショナルスクール・ハノイ' } },
  49: { address: { vi: '275 Âu Cơ, Tây Hồ', en: '275 Au Co, Tay Ho', ja: '275 Au Co, Tay Ho' } },
  55: { name: { vi: 'Morning Star International Kindergarten', en: 'Morning Star International Kindergarten', ja: 'Morning Star インターナショナル幼稚園' } },
  57: { name: { ja: 'シンガポール・インターナショナルスクール(SIS) Van Phuc校' } },
  226: { name: { en: 'International School ParkCity Hanoi (ISPH)', ja: 'インターナショナルスクール・パークシティ・ハノイ(ISPH)' } },
  329: { name: { vi: 'Trường Reigate Grammar Việt Nam (trước là ISV)', en: 'Reigate Grammar School Vietnam (formerly ISV)' } },
  353: { address: { vi: 'P1 tòa Park Lane, Ciputra, Từ Liêm', en: 'P1 Park Lane Building, Ciputra, Tu Liem' } },
  354: { name: { vi: 'Trường mầm non quốc tế Sky (trước là Systems Little House)', en: 'Sky International Preschool (formerly Systems Little House)' } },
};
const fix = (x) => { const f = FIXES[x.id] || {}, put = (list, by = {}) => list.map((v, i) => by[LANGS[i]] ?? v); return { ...x, name: put(x.name, f.name), address: put(x.address, f.address) }; };
const FILE = fileURLToPath(new URL('../data/schools.json', import.meta.url)), LANGS = ['vi', 'en', 'ja'];
const old = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')).schools : [];
const one = (s) => String(s || '').normalize('NFC').replace(/[\s\u3000]+/g, ' ').replace(/\( /g, '(').replace(/[\s.]+$/, '').trim();
const VIET = /[ăâđêôơưĂÂĐÊÔƠƯ\u1EA0-\u1EF9]/; // ten ban Nhat con nguyen tieng Viet = chua dich -> dung ten ban Anh
const next = []; let failed = 0;
if (process.argv.includes('--fixes')) next.push(...old.map(fix));
else for (const id of IDS) {
  const got = []; // tung ngon ngu mot, khong goi song song
  for (const l of failed < 3 ? LANGS : []) { const r = await getEasyLiving(l, id); if (r === undefined) break; got.push(r?.detail || null); }
  const [vi, en, ja] = got;
  if (got.length < 3) { failed++; console.log('LOI  ', id, 'Admin khong tra loi, giu ban cu'); const o = old.find((x) => x.id === id); if (o) next.push(o); continue; }
  const lat = Number(vi?.locationLat), lng = Number(vi?.locationLng);
  if (!vi || Number(vi.type) !== 16 || !inHanoi(lat, lng)) { console.log('BO   ', id, vi ? `loai ${vi.type}, toa do ${lat}, ${lng}` : 'khong co ho so', one(vi?.name)); continue; }
  next.push(fix({ id, lat, lng, name: [one(vi.name), one(en?.name || vi.name), one((!VIET.test(ja?.name || 'đ') && ja.name) || en?.name || vi.name)], address: [one(vi.address), one(en?.address || vi.address), one(ja?.address || en?.address || vi.address)] }));
}
for (const x of next) { const o = old.find((y) => y.id === x.id); if (JSON.stringify(o) !== JSON.stringify(x)) console.log(o ? 'DOI  ' : 'MOI  ', JSON.stringify(x)); }
for (const o of old) if (!next.some((x) => x.id === o.id)) console.log('MAT  ', o.id, o.name[0]);
console.log(`${next.length} truong, truoc ${old.length}, loi ${failed}`);
if ((process.argv.includes('--write') || process.argv.includes('--fixes')) && next.length && !failed) { fs.writeFileSync(FILE, `{ "schools": [\n${next.map((x) => '  ' + JSON.stringify(x)).join(',\n')}\n] }\n`); console.log('da ghi', FILE); }
process.exit(0);
