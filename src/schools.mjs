// Truong hoc gan toa nha cho khoi "Quanh toa nha" (viec 54, 27/12/2026). Admin khong tra truong (loai 16) trong specialLocationList, con schoolList phai
// gan tay tung toa va dang trong -> tinh theo khoang cach tu data/schools.json (tools/schools.mjs ghi, 29 ho so da chon). Khong goi Admin luc khach mo trang.
import fs from 'node:fs';
import { haversine } from './util.mjs';
import { latinName } from './seo-auto.mjs';

export const SCHOOL_KM = 5, SCHOOL_MAX = 4;
const SCHOOL = 16, L = { vi: 0, en: 1, ja: 2 };
let all = [];
try { all = JSON.parse(fs.readFileSync(new URL('../data/schools.json', import.meta.url), 'utf8')).schools; } catch (e) { console.warn('[schools] khong doc duoc data/schools.json:', e.message); }

/** Danh sach dia diem cua Admin + toi da SCHOOL_MAX truong gan nhat trong SCHOOL_KM (duong chim bay), cung dang ban ghi de dua vao nearby(). */
export function withSchools(list, lat, lng, lang, schools = all) {
  const rest = (list || []).filter((s) => Number(s.type) !== SCHOOL); // Admin sau nay co tra truong thi cung khong hien trung
  if (!lat || !lng) return rest;
  const near = schools.map((s) => ({ s, km: haversine(lat, lng, s.lat, s.lng) })).filter((x) => x.km <= SCHOOL_KM).sort((a, b) => a.km - b.km).slice(0, SCHOOL_MAX);
  return [...rest, ...near.map(({ s }) => ({ id: s.id, type: SCHOOL, name: latinName(s.name[L[lang]], lang), address: latinName(s.address[L[lang]], lang), locationLat: s.lat, locationLng: s.lng }))];
}
