// Han muc dien nuoc (dich vu ma 8) o muc Dich vu va cau hoi dap tu sinh (viec 43, 24/12/2026). So 0 = khach tu tra -> khong duoc hien "da gom".
// Gia tri lay tu du lieu that: "0", "100", "120", "Free", "USD 50", trong. Khong goi API.
import test from 'node:test';
import assert from 'node:assert/strict';
import { servicesHtml } from '../src/detail-parts.mjs';
import { buildingFaq } from '../src/faq.mjs';

const LANGS = ['vi', 'en', 'ja'];
const NAME = { vi: 'Hạn mức điện nước', en: 'Electricity and water allowance', ja: '電気・水道の上限' };
const CLEAN = { vi: 'Dọn phòng', en: 'Housekeeping', ja: '清掃' };
const UNIT = { vi: 'USD / tháng', en: 'usd / month', ja: '米ドル/月' };
const HEAD = { vi: ['Đã gồm trong giá thuê', 'Chưa gồm trong giá'], en: ['Included in the rent', 'Not included'], ja: ['賃料に含まれるもの', '賃料に含まれないもの'] };
const FLEX = {
  vi: ['Điện nước', 'Linh hoạt, tùy mức giá thuê bạn chọn'],
  en: ['Electricity and water', 'Flexible, depending on the rent you choose'],
  ja: ['電気・水道', 'お選びいただく家賃の内容により異なります'],
};
const power = (l, value) => ({ id: 8, name: NAME[l], value, unit: UNIT[l] });
const clean = (l) => ({ id: 4, name: CLEAN[l], value: '', unit: '' });
const other = (l) => ({ id: 11, name: { vi: 'Phí gửi xe', en: 'Parking fee', ja: '駐車料金' }[l], value: '', unit: '' });
/** { in: [dong], out: [dong] }: chu cua tung dong trong hai cot, gia tri noi bang " | ". */
const cols = (l, m) => {
  const h = servicesHtml(l, m), col = (cls) => ((new RegExp(`<ul class="svcl ${cls}">(.*?)</ul>`, 's').exec(h) || [])[1] || '').split('</li>').slice(0, -1)
    .map((x) => x.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<span class="svcl__v">/g, ' | ').replace(/<[^>]*>/g, '').trim());
  return { html: h, in: col('is-in'), out: col('is-out') };
};
const faqOf = (l, included) => buildingFaq(l, { name: 'A', included }).find((x) => x.topic === 'services')?.text || '';

test('han muc ghi 0: bo khoi cot da gom, thanh mot dong cuoi cot chua gom (ba ngon ngu)', () => {
  for (const l of LANGS) {
    const c = cols(l, { included: [power(l, '0'), clean(l)], excluded: [other(l)] });
    assert.deepEqual(c.in, [CLEAN[l]], l);
    assert.deepEqual(c.out, [other(l).name, FLEX[l].join(' | ')], l);
    assert.ok(!c.html.includes(NAME[l]), l);
  }
});

test('han muc ghi 0 nam san o cot chua gom: cung mot dong nhu vay, khong lap', () => {
  for (const l of LANGS) assert.deepEqual(cols(l, { included: [clean(l)], excluded: [power(l, '0'), other(l)] }).out, [other(l).name, FLEX[l].join(' | ')], l);
});

test('chi co han muc ghi 0: khong con cot da gom, van co cot chua gom', () => {
  for (const l of LANGS) {
    const c = cols(l, { included: [power(l, '0')] });
    assert.ok(!c.html.includes(HEAD[l][0]) && c.html.includes(HEAD[l][1]), l);
    assert.deepEqual(c.out, [FLEX[l].join(' | ')], l);
  }
});

test('so khac 0, chu va o trong giu nguyen nhu truoc', () => {
  const want = { 100: { vi: '100 USD / tháng', en: '100 USD / month', ja: '100 米ドル/月' }, Free: { vi: 'Free', en: 'Free', ja: 'Free' }, 'USD 50': { vi: 'USD 50', en: 'USD 50', ja: 'USD 50' } };
  for (const l of LANGS) {
    for (const [v, w] of Object.entries(want)) {
      const c = cols(l, { included: [power(l, v)] });
      assert.deepEqual([c.in, c.out], [[`${NAME[l]} | ${w[l]}`], []], `${l} ${v}`);
    }
    assert.deepEqual(cols(l, { excluded: [power(l, '100')] }).out, [`${NAME[l]} | ${want[100][l]}`], l);
    const blank = cols(l, { included: [power(l, '')] });
    assert.deepEqual([blank.in, blank.out], [[NAME[l]], []], l);
  }
});

test('so 0 cua dich vu khac khong bi dung toi', () => {
  for (const l of LANGS) assert.deepEqual(cols(l, { included: [{ ...clean(l), value: '0' }] }), { ...cols(l, { included: [clean(l)] }) }, l);
});

test('cau hoi dap tu sinh: khong ke han muc ghi 0; so khac 0 van ke', () => {
  for (const l of LANGS) {
    const zero = faqOf(l, [power(l, '0'), clean(l)]);
    assert.ok(zero.includes(CLEAN[l]) && !zero.includes(NAME[l]) && !zero.includes(FLEX[l][0]), zero);
    assert.equal(faqOf(l, [power(l, '0')]), '', l); // khong con dich vu nao -> bo cau
    assert.ok(faqOf(l, [power(l, '100')]).includes(NAME[l]) && /100/.test(faqOf(l, [power(l, '100')])), l);
    assert.ok(faqOf(l, [power(l, 'Free')]).includes('Free'), l);
    assert.ok(faqOf(l, [power(l, '')]).includes(NAME[l]), l);
  }
});
