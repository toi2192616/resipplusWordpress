// Tieu de khong bi cat doi "ビル", "階" khi xuong dong (viec 65, 28/12/2026). Chi them the <span>, chu y nguyen. Chay: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { unitH1Html } from '../src/detail-parts.mjs';
import { esc } from '../src/util.mjs';

const K = (s) => `<span class="keep">${s}</span>`, css = (f) => fs.readFileSync(new URL(`../public/css/${f}`, import.meta.url), 'utf8');

test('H1 trang can: doan ngan sau dau gach va (ID) nam trong the khong xuong dong, ba ngon ngu', () => {
  assert.equal(unitH1Html("D'.Capitale - C6 ビル - 12A 階 (ID: 4874)"), `${esc("D'.Capitale")} - ${K('C6 ビル')} - ${K('12A 階')} ${K('(ID: 4874)')}`);
  assert.equal(unitH1Html('Golden Palace - Building B - Floor 21 (ID: 4713)'), `Golden Palace - ${K('Building B')} - ${K('Floor 21')} ${K('(ID: 4713)')}`);
  assert.equal(unitH1Html('Golden Palace - Tòa B - Tầng 21 (ID: 4713)'), `Golden Palace - ${K('Tòa B')} - ${K('Tầng 21')} ${K('(ID: 4713)')}`);
  assert.equal(unitH1Html('PentStudio Tay Ho (ID: 1917)'), `PentStudio Tay Ho ${K('(ID: 1917)')}`);
});

test('H1 trang can: doan dai van xuong dong duoc (khong tran ngang), chi giu chu Nhat o cuoi', () => {
  assert.equal(unitH1Html('A - Hanoyu Service Apartment (Medison de 26) ビル - 3 階 (ID: 2898)'), `A - Hanoyu Service Apartment (Medison de 26) ${K('ビル')} - ${K('3 階')} ${K('(ID: 2898)')}`);
  assert.equal(unitH1Html('A - Building Landmark West Lake'), 'A - Building Landmark West Lake'); assert.equal(unitH1Html('A - ハノイセントラルレジデンス'), 'A - ハノイセントラルレジデンス'); // 28 don vi rong
});

test('H1 trang can: chu lay ra y nguyen tung ky tu, ky tu dac biet van duoc ma hoa', () => {
  for (const s of ["D'.Capitale - C6 ビル - 12A 階 (ID: 4874)", 'PentStudio Tay Ho  - 10 階 (ID: 1917)', 'H&P <b> Apt - R1.05 "Zen" - 7 + 8 階', '58 Tô Ngọc Vân Apt - Tòa A&B  -  Tầng 8-11 (ID: 1)', 'Kosmo-Tay Ho', '', ' - ', 'メトロ ポリス ハノイ - M2 ビル - 15 階 (ID: 3932)']) {
    const h = unitH1Html(s); assert.equal(h.replace(/<\/?span[^>]*>/g, ''), esc(s)); assert.doesNotMatch(h, /<b>|<span class="keep"><\/span>/);
  }
  assert.equal(unitH1Html(null), ''); assert.equal(unitH1Html(undefined), '');
});

test('CSS: .keep khong xuong dong; tieu de tieng Nhat ngat theo cum tu, trang dich vu giu cach cu', () => {
  assert.match(css('detail.css'), /\.dhead__h1 \.keep \{ white-space: nowrap; \}/);
  const rule = /:where\(([^)]*)\):lang\(ja\) \{ word-break: auto-phrase; \}/.exec(css('site.css')); assert.ok(rule);
  for (const x of ['h1', 'h2', 'h3', '.bcard__t', '.posts__t']) assert.ok(rule[1].split(', ').includes(x), x);
  assert.match(css('service.css'), /\.svc \.phead__h1--cum \{ word-break: keep-all;/); // manh hon :where nen van thang
});
