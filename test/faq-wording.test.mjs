// Viec 58 (27/12/2026): ba cho chu trong cau hoi tu sinh cua trang toa nha (src/faq.mjs). Du lieu mau lay tu ban luu cua Admin.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { testSite } from '../tools/test-site.mjs';
import { buildingFaq } from '../src/faq.mjs';
import { servicesHtml } from '../src/detail-parts.mjs';

const LANGS = ['vi', 'en', 'ja'];
const LEAD = { vi: ['Đã gồm trong giá thuê: ', '.'], en: ['Included in the rent: ', '.'], ja: ['賃料には、', 'が含まれております。'] };
/** Phan liet ke dich vu trong cau tra loi. */
const svc = (l, ...rows) => {
  const [f] = buildingFaq(l, { name: 'Toa', included: rows.map(([name, value, unit = '', id = 1]) => ({ id, name, value, unit })) }), [a, b] = LEAD[l];
  assert.ok(f.text.startsWith(a) && f.text.endsWith(b), f.text); return f.text.slice(a.length, -b.length);
};

test('mao tu: 8, 11, 18 dung "an", so khac dung "a"; ban Viet, Nhat khong doi', () => {
  const near = (l, walk) => buildingFaq(l, { name: 'Toa', near: [{ type: 12, name: 'Lotte Mart', km: walk * 0.064 }] })[0].text;
  for (let n = 1; n <= 25; n++) assert.ok(near('en', n).includes(`about ${[8, 11, 18].includes(n) ? 'an' : 'a'} ${n}-minute walk)`), near('en', n));
  assert.match(near('en', 30), /\(straight-line distance\)\.$/);
  assert.match(near('vi', 8), /\(đường chim bay, khoảng 8 phút đi bộ\)/); assert.match(near('ja', 11), /（直線距離、徒歩約11分）/);
});

test('gia tri co ngoac ben trong: bo ngoac, noi bang dau phay; thieu dau dong hay mo cung nhu nhau', () => {
  assert.equal(svc('en', ['TV Cable', 'Japanese TV (76 channels)']), 'TV Cable (Japanese TV, 76 channels)');
  assert.equal(svc('vi', ['Truyền hình', ' TH Nhật (15 kênh)']), 'Truyền hình (TH Nhật, 15 kênh)');
  for (const v of ['日本テレビ番組（76チャンネル', '日本テレビ番組（76チャンネル）', '日本テレビ番組(76チャンネル)']) assert.equal(svc('ja', ['テレビ番組', v]), 'テレビ番組（日本テレビ番組、76チャンネル）', v);
  assert.equal(svc('en', ['TV Cable', 'Japanese TV (76 channels']), 'TV Cable (Japanese TV, 76 channels)');
  assert.equal(svc('en', ['Housekeeping', '(3 times a week)']), 'Housekeeping (3 times a week)'); assert.equal(svc('en', ['Housekeeping', '()']), 'Housekeeping');
});

test('ten da co ngoac: gop gia tri vao cung cap ngoac; khong co gia tri thi giu ten', () => {
  assert.equal(svc('en', ['Management Service (by Property Plus)', 'Speak English & Japanese']), 'Management Service (by Property Plus, English and Japanese)');
  assert.equal(svc('en', ['Management Service (by Property Plus)', 'Speak English']), 'Management Service (by Property Plus, English)');
  assert.equal(svc('vi', ['Dịch vụ Quản lý (cung cấp bởi Property Plus)', 'Tiếng Anh & Tiếng Nhật']), 'Dịch vụ Quản lý (cung cấp bởi Property Plus, Tiếng Anh & Tiếng Nhật)');
  for (const n of ['サポート言語（PropertyPlusのサービス）', 'サポート言語（PropertyPlusのサービス']) assert.equal(svc('ja', [n, '英語＆日本語']), 'サポート言語（PropertyPlusのサービス、英語＆日本語）', n);
  for (const v of ['', 'Yes', '2']) assert.equal(svc('en', ['Management Service (by Property Plus)', v]), 'Management Service (by Property Plus)', v);
});

test('gia tri chi la so khong don vi: chi ghi ten; co don vi hoac chu thi giu nguyen', () => {
  for (const [l, n] of [['vi', 'Bình nước khoáng'], ['en', 'Mineral Water Bottle'], ['ja', '飲料ボトル']]) for (const v of ['2', '3', '4', ' 2 ', '2-3', '２', '1.5']) assert.equal(svc(l, [n, v]), n, `${l} ${v}`);
  assert.equal(svc('vi', ['Điện nước', '131', 'USD / tháng', 8], ['Dọn phòng', '3 lần/tuần'], ['Internet', 'Có']), 'Điện nước (131 USD / tháng), Dọn phòng (3 lần/tuần), Internet');
  assert.equal(svc('en', ['Housekeeping', '3 times a week'], ['Bottled water', '2', 'bottles / week'], ['Security', '24/7']), 'Housekeeping (3 times a week), Bottled water (2 bottles / week), Security (24/7)');
  assert.equal(svc('ja', ['清掃', '週3回']), '清掃（週3回）');
  // Bang dich vu tren trang giu nguyen gia tri Admin
  const table = servicesHtml('en', { included: [{ id: 1, name: 'Mineral Water Bottle', value: '2', unit: '' }, { id: 2, name: 'TV Cable', value: 'Japanese TV (76 channels)', unit: '' }] });
  assert.ok(table.includes('Mineral Water Bottle<span class="svcl__v">2</span>') && table.includes('TV Cable<span class="svcl__v">Japanese TV (76 channels)</span>'));
});

const S = {
  vi: [['Truyền hình', 'TH Nhật (15 kênh)'], ['Bình nước khoáng', '2'], ['Dịch vụ Quản lý (cung cấp bởi Property Plus)', 'Tiếng Anh']],
  en: [['TV Cable', 'Japanese TV (15 channels)'], ['Mineral Water Bottle', '2'], ['Management Service (by Property Plus)', 'Speak English']],
  ja: [['テレビ番組', '日本テレビ番組（15チャンネル'], ['飲料ボトル', '2'], ['サポート言語（PropertyPlusのサービス）', '英語']],
};
const WANT = { vi: 'Truyền hình (TH Nhật, 15 kênh), Bình nước khoáng, Dịch vụ Quản lý (cung cấp bởi Property Plus, Tiếng Anh)', en: 'TV Cable (Japanese TV, 15 channels), Mineral Water Bottle, Management Service (by Property Plus, English)', ja: 'テレビ番組（日本テレビ番組、15チャンネル）、飲料ボトル、サポート言語（PropertyPlusのサービス、英語）' };
const at = (l) => `${l === 'vi' ? 'cho-thue-can-ho/ha-noi/quan-ba-dinh' : 'rental-apartment/ha-noi/ba-dinh-district'}/toa-1022`;
let site;
before(async () => {
  site = await testSite((q, s) => {
    const l = /^\/(vi|en|ja)\//.exec(q.url)?.[1] || 'en';
    const projectDetail = { projectId: 1022, projectName: 'Hannari', projectResiType: 1, urlHerf: at(l), address: '1 Van Phuc', districtName: 'Ba Dinh District', districtNameEn: 'Ba Dinh District', provinceName: 'Hanoi', lat: 21.0322, lng: 105.8142, photoList: [{ url: '/a.webp' }],
      serviceIncludedList: S[l].map(([serviceName, value], i) => ({ serviceId: i + 1, serviceName, value, unit: '' })), specialLocationList: [{ id: 1, type: 12, name: 'Lotte Mart', locationLat: 21.0385, locationLng: 105.8142 }] };
    s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify({ result: /GetLogUrlSite/.test(q.url) ? [] : /Project\/Detail/i.test(q.url) ? { projectDetail, dataSelected: {} } : {} }));
  });
  await site.start();
});
after(() => site?.close());

test('trang toa nha: chu tren trang va chu trong FAQPage giong het nhau', async () => {
  const plain = (h) => h.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  for (const l of LANGS) {
    let r = await site.get(`/${l}/${at(l)}`); if (r.status === 301) r = await site.get(new URL(r.h.get('location'), 'http://x').pathname);
    assert.equal(r.status, 200, l);
    const blocks = [...r.body.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => JSON.parse(m[1])), qa = blocks.flatMap((b) => b['@graph'] || b).find((b) => b['@type'] === 'FAQPage').mainEntity;
    const page = plain(r.body.replace(/<script[\s\S]*?<\/script>/g, ''));
    assert.equal(qa.length, 2, l);
    for (const x of qa) assert.ok(page.includes(x.name) && page.includes(x.acceptedAnswer.text), `${l}: ${x.acceptedAnswer.text}`);
    assert.ok(qa[0].acceptedAnswer.text.includes(WANT[l]), qa[0].acceptedAnswer.text);
    if (l === 'en') assert.match(qa[1].acceptedAnswer.text, /about an 11-minute walk/);
  }
});
