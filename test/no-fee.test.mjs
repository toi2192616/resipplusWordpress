// Dong "khong mat phi moi gioi" trong the gia va thanh nut cua trang toa nha / trang can (22/12/2026). Chay: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { noFeeText } from '../src/page-parts.mjs';
import { priceCard, mobileBar } from '../src/detail-parts.mjs';
import { _setFx } from '../src/fx.mjs';

_setFx({ rate: 26170, date: '2026-12-01' });
const phone = { tel: '+84856662566', num: '0856 662 566', label: '' };

test('cung cach viet voi trang chu, du 3 ngon ngu', () => {
  const home = fs.readFileSync(new URL('../src/pages/home.mjs', import.meta.url), 'utf8');
  for (const lang of ['vi', 'en', 'ja']) assert.ok(home.includes(`'${noFeeText(lang)}'`), `${lang}: ${noFeeText(lang)}`);
  assert.equal(noFeeText('ja'), '借主様の仲介手数料は無料です'); // kinh ngu
  assert.deepEqual(['vi', 'en', 'ja'].map((l) => noFeeText(l, true)), ['Miễn phí môi giới', 'No brokerage fee', '仲介手数料無料']);
});

test('the gia: co dong phi moi gioi ngay duoi nut dat lich khi bat fee; mac dinh khong co (trang Du an cua chung toi)', () => {
  const on = priceCard('vi', { price: 1150, priceMax: 2250, phone, vnd: true, fee: true });
  assert.match(on, /href="#viewing">Đặt lịch xem nhà<\/a>\s*<p class="dcard__fee">.*<span>Miễn phí môi giới cho người thuê<\/span><\/p>/);
  assert.equal((on.match(/dcard__fee/g) || []).length, 1);
  assert.match(priceCard('en', { price: 900, phone, fee: true }), /<span>No brokerage fee for tenants<\/span>/);
  assert.match(priceCard('ja', { price: 0, phone, fee: true }), /<span>借主様の仲介手数料は無料です<\/span>/); // can "lien he bao gia" van co
  assert.doesNotMatch(priceCard('vi', { price: 1150, phone }), /dcard__fee/);
});

test('thanh nut dien thoai: dong gon duoi gia, ca khi khong co gia; mac dinh khong co', () => {
  const range = mobileBar('vi', { price: 1150, priceMax: 2250, phone, fee: true });
  assert.match(range, /<p class="mbar__p num mbar__p--fee"><span class="mbar__k">Từ<\/span>\$1,150<small>\/tháng<\/small><span class="mbar__fee">Miễn phí môi giới<\/span><\/p>/);
  assert.match(mobileBar('en', { price: 900, phone, fee: true }), /\$900<small>\/mo<\/small><span class="mbar__fee">No brokerage fee<\/span>/);
  assert.match(mobileBar('ja', { price: 0, phone, fee: true }), /mbar__p--ask mbar__p--fee">賃料はお問い合わせ<span class="mbar__fee">仲介手数料無料<\/span>/);
  assert.doesNotMatch(mobileBar('vi', { price: 1150, phone }), /mbar__fee|mbar__p--fee/);
});
