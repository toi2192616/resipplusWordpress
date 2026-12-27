// Viec 53 (27/12/2026): H1 trang can ban Anh / Nhat khong con chu "Thap", "Toa" thua trong ten thap, khong lap ten du an. Mau cau: ApiAppService (Admin).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { unitHeading } from '../src/seo-auto.mjs';

const vi = (p, b, f = '12') => `${p} - Tòa ${b} - Tầng ${f} (ID: 4777)`, en = (p, b, f = '12') => `${p} - Building ${b} - Floor ${f} (ID: 4777)`, ja = (p, b, f = '12') => `${p} - ${b} ビル - ${f} 階 (ID: 4777)`;
/** Moi dong: ten du an, ten thap trong Admin, ten thap phai hien ('' = bo han doan do). */
const ROWS = [
  ['Kosmo-Tay Ho', 'Tháp Novo', 'Novo'], ['Kosmo-Tay Ho', 'Tháp Metro', 'Metro'], ['Kosmo-Tay Ho', 'Tháp Centro', 'Centro'],
  ['6th Element ', 'Tòa D2', 'D2'], ['6th Element', 'Toà M1', 'M1'], ['Mipec Riverside Long Bien', 'Tháp B', 'B'], ['Berriver Jardin Long Bien', 'Tòa N04', 'N04'],
  ['Mandarin Garden', 'Toa B', 'B'], ['Mandarin Garden', 'THÁP  C', 'C'], ['Mandarin Garden', 'Tòa nhà A', 'A'], ['Mandarin Garden', 'tòa  nhà A', 'A'],
  // Ten thap binh thuong: giu nguyen
  ['Golden WestLake', 'E', 'E'], ['Vinhomes Skylake', 'S1', 'S1'], ['Vinhomes Gardenia', 'A3', 'A3'], ['FLC - Twin Towers', 'FLC- TWIN TOWER', 'FLC- TWIN TOWER'], ['Blue Bird', 'Blue Bird (185A Trích Sài)', 'Blue Bird (185A Trich Sai)'],
  // Chi bo khi con chu dung sau; khong dung toi chu chi bat dau giong
  ['X Residence', 'Tháp', 'Thap'], ['X Residence', 'Tòa', 'Toa'], ['X Residence', 'Tòa nhà', 'Toa nha'], ['X Residence', 'Thapa 1', 'Thapa 1'], ['X Residence', 'Toan Thang', 'Toan Thang'],
  // Trung ten du an sau khi bo dau cau -> khong ghi lai
  ['D El Dorado II', 'D’. El Dorado II', ''], ['15 To Hien Thanh', '15 Tô Hiến Thành', ''], ['Kosmo', 'Tháp Kosmo', ''],
  // Chu loai nam trong ten du an thi giu
  ['Tháp Doi Residence', 'Tháp A', 'A', 'Thap Doi Residence'], ['The Toa Building', 'B', 'B'],
];

test('Anh, Nhat: bo chu loai dung dau ten thap, bo ten thap trung ten du an, con lai giu nguyen', () => {
  for (const [p, b, want, shown = p.trim()] of ROWS) {
    assert.equal(unitHeading(en(p, b), b, 'en'), want ? en(shown, want) : `${shown} - Floor 12 (ID: 4777)`, `en: ${p} | ${b}`);
    assert.equal(unitHeading(ja(p, b), b, 'ja'), want ? ja(shown, want) : `${shown} - 12 階 (ID: 4777)`, `ja: ${p} | ${b}`);
  }
  // Admin that gui "ビル" dang tach dau (do tren trang 5466, 27/12/2026): ten thap khong co dau tieng Viet thi latinName khong ghep lai
  for (const [b, out] of [['D’. El Dorado II', 'D El Dorado II - 12 階 (ID: 4777)'], ['Toa B', ja('D El Dorado II', 'B')], ['L2', ja('D El Dorado II', 'L2')]]) {
    const raw = ja('D El Dorado II', b).normalize('NFD'); assert.ok(raw.includes('\u30d2\u3099')); assert.equal(unitHeading(raw, b, 'ja'), out);
  }
  assert.equal(unitHeading(ja('コスモ タイホー', 'Tháp Novo', '14-15'), 'Tháp Novo', 'ja'), 'コスモ タイホー - Novo ビル - 14-15 階 (ID: 4777)');
});

test('ban Viet giu nguyen moi chu', () => {
  for (const [p, b] of ROWS) assert.equal(unitHeading(vi(p, b), b, 'vi'), vi(p, b));
});

test('Admin khong ghi ten thap, thieu du lieu, hay tieu de kieu khac: tra dung cau cu', () => {
  assert.equal(unitHeading('Vinhomes Nguyen Chi Thanh - Floor 12B (ID: 3186)', 'Vinhomes Nguyễn Chí Thanh', 'en'), 'Vinhomes Nguyen Chi Thanh - Floor 12B (ID: 3186)');
  assert.equal(unitHeading('Căn 2 phòng ngủ, Tòa D2', 'Tòa D2', 'en'), 'Can 2 phong ngu, Toa D2');
  assert.equal(unitHeading(en('Kosmo', 'Tháp Novo'), '', 'en'), 'Kosmo - Building Thap Novo - Floor 12 (ID: 4777)');
  assert.equal(unitHeading(en('Kosmo', 'A'), undefined, 'en'), en('Kosmo', 'A'));
  assert.equal(unitHeading(en('Kosmo', 'A+ (1)'), 'A+ (1)', 'en'), en('Kosmo', 'A+ (1)')); // ky tu dac biet trong ten thap
  assert.equal(unitHeading(undefined, 'Tháp A', 'en'), '');
});
