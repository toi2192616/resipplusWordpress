// Viec 52 (27/12/2026): form phai nhan so dien thoai nuoc ngoai va chu rong cua ban phim Nhat; so nuoc ngoai giu dau + khi gui sang Admin.
// KHONG goi Admin that: fetch duoc thay bang ham gia trong ca tep, PP_LIVE_FORMS=1 chi de doc dung noi dung se gui.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { cleanPhone, contactFields } from '../src/contact-fields.mjs';
import advise, { NO_PHONE } from '../src/advise.mjs';
import svcForm from '../src/svc-forms.mjs';
import { viewingForm } from '../src/page-parts.mjs';

const realFetch = globalThis.fetch, realFlag = process.env.PP_LIVE_FORMS;
let sent = [];
before(() => {
  globalThis.fetch = async (url, o) => { sent.push(JSON.parse(o.body)); return new Response(JSON.stringify({ success: true, result: { code: 1 } })); };
  process.env.PP_LIVE_FORMS = '1';
});
after(() => { if (realFlag === undefined) delete process.env.PP_LIVE_FORMS; else process.env.PP_LIVE_FORMS = realFlag; globalThis.fetch = realFetch; });

const FORMS = {
  'tu van': (lang, d) => advise({ lang, body: JSON.stringify(d) }),
  'dich vu': (lang, d) => svcForm({ kind: 'service', lang, body: JSON.stringify({ ...d, DongYDieuKhoan: true }) }),
  'cho thue nha': (lang, d) => svcForm({ kind: 'owner', lang, body: JSON.stringify({ ...d, DongYDieuKhoan: true }) }),
};
const BASE = { OwnerName: 'Khách Thử', OwnerEmail: 'thu@example.com' };

const GOOD = [
  // Viet Nam: ra so trong nuoc nhu truoc
  ['0912 345 678', '0912345678'], ['+84 912 345 678', '0912345678'], ['0084912345678', '0912345678'], ['+84 (0) 912 345 678', '0912345678'], ['+84 0912 345 678', '0912345678'],
  ['(024) 3936 1234', '02439361234'], ['1900 1234', '19001234'], ['+0912345678', '0912345678'],
  // Nuoc khac: giu dau +
  ['+81 90-1234-5678', '+819012345678'], ['+82 10-1234-5678', '+821012345678'], ['+86 138 0013 8000', '+8613800138000'], ['+44 7911 123456', '+447911123456'],
  ['+49 1512 3456789', '+4915123456789'], ['+1 415 555 0123', '+14155550123'], ['+65 9123 4567', '+6591234567'], ['+852 9123 4567', '+85291234567'], ['+61 412 345 678', '+61412345678'],
  ['0081 90 1234 5678', '+819012345678'], ['(+81) 90.1234.5678', '+819012345678'], ['+44 (0)7911 123456', '+447911123456'],
  // Ban phim Nhat va cac kieu gach noi
  ['090-1234-5678', '09012345678'], ['０９０－１２３４－５６７８', '09012345678'], ['＋８１　９０ー１２３４ー５６７８', '+819012345678'], ['（０９０）１２３４‐５６７８', '09012345678'],
  ['090‐1234–5678', '09012345678'], ['090—1234−5678', '09012345678'], ['090ｰ1234‑5678', '09012345678'],
  // Dan tu danh ba: ky tu khong nhin thay o hai dau
  ['\u202a+81 90-1234-5678\u202c', '+819012345678'],
  // Bien 8 va 15 chu so
  ['12345678', '12345678'], ['+123456789012345', '+123456789012345'],
];
const BAD = ['1234567', '+1234567', '1234567890123456', '+1234567890123456', 'abc12345678', '+81 90-1234-5678 ext 2', '0912/345678', '0912345678, 0987654321', '09+12345678', '+81 90 1234 5678 / +84 912 345 678', '+'];

test('so dien thoai hop le: ca ba form deu nhan va gui sang Admin dung gia tri da lam sach', async () => {
  for (const [typed, want] of GOOD) {
    assert.equal(cleanPhone(typed), want, typed);
    for (const [name, send] of Object.entries(FORMS)) {
      sent = [];
      const r = await send('ja', { ...BASE, OwnerMobile: typed });
      assert.equal(r.json.ok, true, `${name}: ${typed}`);
      assert.deepEqual(sent.map((b) => b.OwnerMobile), [want], `${name}: ${typed}`);
    }
  }
});

test('so sai: ca ba form deu tu choi, tro dung o dien thoai, khong goi Admin', async () => {
  for (const typed of BAD) for (const [name, send] of Object.entries(FORMS)) {
    sent = [];
    const r = await send('vi', { ...BASE, OwnerMobile: typed });
    assert.deepEqual([r.json.ok, r.json.field, r.json.message], [false, 'OwnerMobile', 'Số điện thoại cần 8–15 chữ số.'], `${name}: ${typed}`);
    assert.equal(sent.length, 0, `${name}: ${typed}`);
  }
});

test('cau bao loi ba thu tieng; o trong van bao thieu', async () => {
  const say = async (lang, phone) => (await FORMS['tu van'](lang, { ...BASE, OwnerMobile: phone })).json.message;
  assert.equal(await say('en', '123'), 'Phone numbers need 8–15 digits. Please include the country code if it is not a Vietnamese number.');
  assert.equal(await say('ja', '123'), 'お電話番号は8〜15桁の数字でご入力ください。ベトナム国外の番号は、国番号からご入力ください。');
  assert.equal(await say('vi', ' - '), 'Vui lòng nhập số điện thoại.');
  assert.equal(await say('vi', undefined), 'Vui lòng nhập số điện thoại.');
});

test('email: chu rong va khoang trang hai dau duoc sua, dia chi sai van bi tu choi', async () => {
  for (const [typed, want] of [['ｔａｒｏ＠ｅｘａｍｐｌｅ．ｃｏｍ', 'taro@example.com'], ['　taro＠example.com ', 'taro@example.com'], ['Thu.Nghiem+1@example.com', 'Thu.Nghiem+1@example.com']]) {
    for (const [name, send] of Object.entries(FORMS)) {
      sent = [];
      assert.equal((await send('ja', { ...BASE, OwnerEmail: typed, OwnerMobile: '0912345678' })).json.ok, true, `${name}: ${typed}`);
      assert.deepEqual(sent.map((b) => b.OwnerEmail), [want], `${name}: ${typed}`);
    }
  }
  const t = (vi) => vi;
  assert.equal(contactFields({ OwnerEmail: 'taro.example.com', OwnerMobile: '0912345678' }, t).error.field, 'OwnerEmail');
  assert.equal(contactFields({ OwnerEmail: 'ta ro@example.com', OwnerMobile: '0912345678' }, t).error.field, 'OwnerEmail');
  assert.equal(contactFields({ OwnerEmail: 'a@example.com\nb@example.com', OwnerMobile: '0912345678' }, t).error.field, 'OwnerEmail');
  assert.equal(contactFields({ OwnerMobile: '123' }, t).error.message, 'Vui lòng nhập email.');
});

// Viec 56 (27/12/2026, Loi duyet): chi form hoi thue, chi ban Anh va Nhat duoc de trong so dien thoai.
const EMPTY = [undefined, '', '   ', '　', ' - ', '\u200b'];

test('form hoi thue ban Anh, Nhat: de trong so thi gui duoc, Admin nhan cau bao khach khong de so', async () => {
  assert.equal(NO_PHONE, 'Khách không để số, trả lời qua email');
  const SAY = { en: 'Sent. A consultant will email you during office hours.', ja: '送信いたしました。営業時間内に担当者よりメールでご連絡いたします。' };
  for (const lang of ['en', 'ja']) for (const phone of EMPTY) {
    sent = [];
    const r = await FORMS['tu van'](lang, { ...BASE, OwnerMobile: phone, AdviseContent: 'Two bedrooms' });
    assert.deepEqual([r.json.ok, r.json.message], [true, SAY[lang]], `${lang}: ${JSON.stringify(phone)}`);
    assert.deepEqual(sent.map((b) => [b.OwnerMobile, b.OwnerEmail]), [[NO_PHONE, BASE.OwnerEmail]], `${lang}: ${JSON.stringify(phone)}`);
  }
});

test('form hoi thue ban Anh, Nhat: co so thi giu cau cu; go sai van bao loi; email van bat buoc', async () => {
  const send = FORMS['tu van'], SAY = { en: 'Sent. A consultant will contact you during office hours.', ja: '送信いたしました。営業時間内に担当者よりご連絡いたします。' };
  for (const lang of ['en', 'ja']) {
    sent = [];
    const ok = await send(lang, { ...BASE, OwnerMobile: '+81 90-1234-5678' });
    assert.deepEqual([ok.json.message, sent.map((b) => b.OwnerMobile)], [SAY[lang], ['+819012345678']]);
    sent = [];
    for (const typed of ['123', ...BAD]) assert.deepEqual([(await send(lang, { ...BASE, OwnerMobile: typed })).json.field, sent.length], ['OwnerMobile', 0], `${lang}: ${typed}`);
    for (const mail of [undefined, 'taro.example.com']) assert.deepEqual([(await send(lang, { OwnerEmail: mail })).json.field, sent.length], ['OwnerEmail', 0], `${lang}: ${mail}`);
  }
});

test('ban Viet, form dich vu va form cho thue nha: de trong so van bi chan', async () => {
  sent = [];
  for (const phone of EMPTY) {
    for (const [name, send] of Object.entries(FORMS)) for (const lang of name === 'tu van' ? ['vi'] : ['vi', 'en', 'ja']) {
      const r = await send(lang, { ...BASE, OwnerMobile: phone });
      assert.deepEqual([r.json.ok, r.json.field, sent.length], [false, 'OwnerMobile', 0], `${name} ${lang}: ${JSON.stringify(phone)}`);
    }
  }
});

test('nhan o dien thoai khop voi phia nhan: Viet co dau * va required, Anh va Nhat ghi ro khong bat buoc', () => {
  const field = (lang, name) => viewingForm(lang).split('<div class="field">').find((x) => x.includes(`name="${name}"`));
  const text = (x) => /<label[^>]*>(.*?)<\/label>/.exec(x)[1].replace(/<[^>]+>/g, '');
  const need = (x) => / required[ >]/.test(x);
  assert.deepEqual(['vi', 'en', 'ja'].map((l) => [text(field(l, 'OwnerMobile')), need(field(l, 'OwnerMobile'))]), [['Điện thoại *', true], ['Phone (optional)', false], ['お電話番号（任意）', false]]);
  assert.deepEqual(['vi', 'en', 'ja'].map((l) => [text(field(l, 'OwnerEmail')), need(field(l, 'OwnerEmail'))]), [['Email *', true], ['Email *', true], ['メールアドレス *', true]]);
});
