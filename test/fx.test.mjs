// Gia VND quy doi tham khao + ty gia tu cap nhat (src/fx.mjs). Chay: node --test   (khong goi mang: fetch gia lap)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fx, _setFx, vndText, vndHtml, vndOn, fxNoteText, fxDateText, fxTargetDate, parseVcb, fxAcceptable, refreshFx } from '../src/fx.mjs';

const BASE = { rate: 26170, date: '2026-12-01' };
const reset = () => _setFx({ ...BASE });
reset();

test('so mac dinh di kem ban trien khai doc duoc va nam trong khoang cho phep', () => {
  const j = JSON.parse(fs.readFileSync(new URL('../data/fx-usd-vnd.json', import.meta.url), 'utf8'));
  assert.ok(j.rate >= 20000 && j.rate <= 35000);
  assert.match(j.date, /^\d{4}-\d{2}-01$/);
});

test('vi: khoang, lam tron 1 trieu tu 10 trieu, 1 so le duoi 10 trieu', () => {
  assert.equal(vndText(1150, 2250, 'vi'), 'khoảng 30 – 59 triệu đồng');
  assert.equal(vndText(1150, 0, 'vi'), 'khoảng 30 triệu đồng');
  assert.equal(vndText(300, 340, 'vi'), 'khoảng 7,9 – 8,9 triệu đồng');
  assert.equal(vndText(380, 0, 'vi'), 'khoảng 9,9 triệu đồng');
  assert.equal(vndText(1500, 0, 'vi', { short: true }), 'khoảng 39 triệu');
});

test('hai dau bang nhau sau khi lam tron -> ghi 1 so; thieu gia -> chuoi rong', () => {
  assert.equal(vndText(1600, 1600, 'vi'), 'khoảng 42 triệu đồng');
  assert.equal(vndText(1600, 1610, 'vi'), 'khoảng 42 triệu đồng');
  assert.equal(vndText(381, 383, 'vi'), 'khoảng 10 triệu đồng');
  assert.equal(vndText(0, 0, 'vi'), '');
  assert.equal(vndText(0, 900, 'vi'), 'khoảng 24 triệu đồng');
});

test('en / ja: don vi dung (million, 万, 億)', () => {
  assert.equal(vndText(1150, 2250, 'en'), 'about VND 30–59 million');
  assert.equal(vndText(300, 0, 'en'), 'about VND 7.9 million');
  assert.equal(vndText(1150, 2250, 'ja'), '約3,000万〜5,900万ドン');
  assert.equal(vndText(300, 0, 'ja'), '約790万ドン');
  assert.equal(vndText(2728, 7500, 'ja'), '約7,100万〜1億9,600万ドン');
  assert.equal(vndText(3821, 0, 'ja'), '約1億ドン');
});

test('cho nao hien: the danh sach chi ban VI; trang toa / can / FAQ ca 3 ngon ngu', () => {
  assert.equal(vndOn('vi'), true);
  assert.equal(vndOn('en'), false);
  assert.equal(vndOn('ja', 'detail'), true);
  assert.equal(vndHtml(1500, 0, 'en'), '');
  assert.equal(vndHtml(1500, 0, 'en', { place: 'detail' }), '<span class="vnd">about VND 39 million</span>');
  assert.equal(vndHtml(1500, 0, 'vi', { short: true, cls: 'x', tag: 'p' }), '<p class="x">khoảng 39 triệu</p>');
});

test('dong chu thich: co ngay va ty gia, 3 ngon ngu', () => {
  assert.equal(fxDateText('vi'), '1/12/2026');
  assert.match(fxNoteText('vi'), /Giá niêm yết bằng USD\..*Vietcombank ngày 1\/12\/2026 \(1 USD = 26\.170 đồng\)\.$/);
  assert.match(fxNoteText('en'), /Vietcombank's selling rate on 1 December 2026 \(USD 1 = VND 26,170\)\.$/);
  assert.match(fxNoteText('ja'), /2026年12月1日時点.*26,170ドン.*でございます。$/);
});

test('khong co ty gia -> khong hien gi, khong loi', () => {
  _setFx(null);
  assert.equal(vndText(1500, 0, 'vi'), '');
  assert.equal(vndHtml(1500, 0, 'vi'), '');
  assert.equal(fxNoteText('vi'), '');
  assert.equal(vndOn('vi'), false);
  reset();
});

test('ngay can lay: ngay 1 cua thang, tinh theo gio Ha Noi; trong ngay 1 van dung thang truoc', () => {
  assert.equal(fxTargetDate(new Date('2026-12-22T03:00:00Z')), '2026-12-01');
  assert.equal(fxTargetDate(new Date('2026-12-31T16:59:00Z')), '2026-12-01'); // 23:59 ngay 31/12 gio Ha Noi
  assert.equal(fxTargetDate(new Date('2026-12-31T17:30:00Z')), '2026-12-01'); // 00:30 ngay 1/1: so ngay 1 chua chot
  assert.equal(fxTargetDate(new Date('2027-01-01T17:30:00Z')), '2027-01-01'); // 00:30 ngay 2/1
  assert.equal(fxTargetDate(new Date('2027-03-15T05:00:00Z')), '2027-03-01');
});

const vcb = (date, sell) => ({ Count: 20, Date: `${date}T00:00:00`, Data: [{ currencyCode: 'EUR', sell: '30100.00' }, { currencyCode: 'USD', cash: '25760.00', sell }] });
test('doc JSON cua Vietcombank: dung ngay, dung dong USD', () => {
  assert.equal(parseVcb(vcb('2027-01-01', '26310.00'), '2027-01-01'), 26310);
  assert.equal(parseVcb(vcb('2027-01-01', '26,310.00'), '2027-01-01'), 26310);
  assert.equal(parseVcb(vcb('2026-12-31', '26310.00'), '2027-01-01'), 0); // sai ngay
  assert.equal(parseVcb({ Count: 0, Date: '0001-01-01T00:00:00', Data: [] }, '2027-01-01'), 0);
  assert.equal(parseVcb({ Date: '2027-01-01T00:00:00', Data: 'x' }, '2027-01-01'), 0);
  assert.equal(parseVcb(null, '2027-01-01'), 0);
});

test('chot chan: 20.000-35.000 va lech khong qua 5%', () => {
  assert.equal(fxAcceptable(26310, 26170), true);
  assert.equal(fxAcceptable(27478, 26170), true); // +5%
  assert.equal(fxAcceptable(27600, 26170), false); // +5,5%
  assert.equal(fxAcceptable(24700, 26170), false); // -5,6%
  assert.equal(fxAcceptable(19999, 20500), false);
  assert.equal(fxAcceptable(35001, 34900), false);
  assert.equal(fxAcceptable(0, 26170), false);
  assert.equal(fxAcceptable(NaN, 26170), false);
});

test('tu cap nhat: nhan so hop le, ghi file; so la / loi mang -> giu so cu', async () => {
  const file = path.join(os.tmpdir(), `pp-fx-test-${process.pid}.json`);
  const jan = new Date('2027-01-05T03:00:00Z');
  const ok = (body) => async () => ({ ok: true, json: async () => body });
  let called = 0;
  // Con trong thang -> khong goi mang
  assert.equal(await refreshFx({ now: new Date('2026-12-22T03:00:00Z'), fetchImpl: async () => { called++; throw new Error('x'); }, file }), 'fresh');
  assert.equal(called, 0);
  // Loi mang, HTTP loi, sai dinh dang, so qua lech, so ngoai khoang -> giu 26170
  assert.equal(await refreshFx({ now: jan, fetchImpl: async () => { throw new Error('ECONNRESET'); }, file }), 'error');
  assert.equal(await refreshFx({ now: jan, fetchImpl: async () => ({ ok: false, status: 503 }), file }), 'error');
  assert.equal(await refreshFx({ now: jan, fetchImpl: ok({ hello: 1 }), file }), 'rejected');
  assert.equal(await refreshFx({ now: jan, fetchImpl: ok(vcb('2027-01-01', '2631.00')), file }), 'rejected');
  assert.equal(await refreshFx({ now: jan, fetchImpl: ok(vcb('2027-01-01', '29000.00')), file }), 'rejected');
  assert.deepEqual(fx(), BASE);
  assert.equal(fs.existsSync(file), false);
  // So hop le -> doi + ghi file; goi lai trong thang -> khong goi mang nua
  let url = '';
  assert.equal(await refreshFx({ now: jan, fetchImpl: async (u) => { url = u; return { ok: true, json: async () => vcb('2027-01-01', '26310.00') }; }, file }), 'updated');
  assert.match(url, /exchangerates\?date=2027-01-01$/);
  assert.deepEqual(fx(), { rate: 26310, date: '2027-01-01' });
  assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).rate, 26310);
  assert.equal(vndText(1150, 0, 'vi'), 'khoảng 30 triệu đồng');
  assert.equal(await refreshFx({ now: jan, fetchImpl: async () => { called++; throw new Error('x'); }, file }), 'fresh');
  assert.equal(called, 0);
  fs.unlinkSync(file);
  reset();
});

test('ban JS tren trinh duyet (the noi ban do) ra dung chuoi nhu may chu', () => {
  const src = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'js', 'map-core.js'), 'utf8');
  const m = /\/\* vnd:start[\s\S]*?\*\/([\s\S]*?)\/\* vnd:end \*\//.exec(src);
  assert.ok(m, 'khong thay khoi vnd trong map-core.js');
  const browserVnd = new Function('document', `${m[1]}; return vnd;`)({ body: { getAttribute: () => String(BASE.rate) } });
  for (const [lo, hi] of [[1150, 2250], [300, 340], [380, 0], [381, 383], [1600, 1600], [2728, 7500], [0, 900], [0, 0], [40000, 0], [950, 0], [3472, 5100]]) {
    assert.equal(browserVnd(lo, hi), vndText(lo, hi, 'vi'), `${lo}-${hi}`);
    assert.equal(browserVnd(lo, hi, true), vndText(lo, hi, 'vi', { short: true }), `${lo}-${hi} short`);
  }
  const off = new Function('document', `${m[1]}; return vnd;`)({ body: { getAttribute: () => null } });
  assert.equal(off(1500, 0), '');
});
