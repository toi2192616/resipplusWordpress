// Website dia diem tien ich: chan ten mien bi chiem / het han, mo dia chi l.facebook.com, bo fbclid (viec 38, 24/12/2026). Chay: node --test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';
import { placeSite, readBlock } from '../src/place-site.mjs';

const L = (u) => `https://l.facebook.com/l.php?u=${encodeURIComponent(u)}&h=AT1IPH`;

test('ten mien trong danh sach bi an, ke ca www, ten mien con, chu hoa, cong; ten mien gan giong thi khong', () => {
  for (const u of ['https://www.remondhair.com/', 'http://remondhair.com', 'https://shop.remondhair.com/a?b=1', 'HTTPS://WWW.RemondHair.COM', 'http://remondhair.com.:8080/x', 'https://ok.vn@remondhair.com/', 'https://tiem-abc.business.site/', 'http://mikuni-hanoi.com/', 'http://bigc.vn/hanoi']) assert.equal(placeSite(u), '', u);
  for (const u of ['https://www.hair-ono.com/', 'http://www.tokyo-clinic.tokyo/ja/', 'https://notremondhair.com/', 'https://remondhair.com.vn/', 'https://www.facebook.com/hair.ono.hanoi/', 'https://a.vn/?next=remondhair.com']) assert.equal(placeSite(u), u);
});

test('l.facebook.com: lay dia chi that roi moi xet danh sach; khong lay duoc thi bo', () => {
  assert.equal(placeSite(L('http://www.marukameudon.vn/?fbclid=IwAR3CDI')), 'http://www.marukameudon.vn/');
  assert.equal(placeSite(L('https://www.remondhair.com/')), ''); assert.equal(placeSite(L(L('https://remondhair.com/x'))), '');
  for (const u of ['https://l.facebook.com/l.php?h=AT1', 'https://l.facebook.com/', L('javascript:alert(1)'), L('khong phai dia chi'), 'https://lm.facebook.com/l.php?u=']) assert.equal(placeSite(u), '', u);
});

test('bo fbclid, giu tham so khac; gia tri trong hoac sai thi rong', () => {
  assert.equal(placeSite('https://a.vn/p?fbclid=IwAR1'), 'https://a.vn/p'); assert.equal(placeSite('https://a.vn/p?id=5&fbclid=IwAR1&x=2#m'), 'https://a.vn/p?id=5&x=2#m');
  for (const u of ['', null, undefined, '  ', 'a.vn', 'http://', 'javascript:alert(1)', 'ftp://a.vn']) assert.equal(placeSite(u), '');
});

test('thieu tep danh sach hoac tep hong thi danh sach rong, khong loi', () => {
  assert.equal(readBlock('khong-co-tep.json').size, 0);
  assert.ok(readBlock().has('remondhair.com') && readBlock().size >= 20);
});

// ---- Trang that ben canh Admin gia
const DET = { 174: 'https://www.remondhair.com/', 181: 'https://www.hair-ono.com/', 430: L('http://www.marukameudon.vn/?fbclid=IwAR3') };
let site;
const admin = (q, s) => {
  const u = new URL(q.url, 'http://x'), id = u.searchParams.get('id');
  const d = /EasyLiving\/_Detail/.test(u.pathname) && DET[id] ? { detail: { id: Number(id), type: 9, typeDisp: '9.Tiệm cắt tóc', name: `Noi ${id}`, address: '1 Kim Ma', website: DET[id], facebook: 'https://www.facebook.com/noi/' }, anotherLocationList: [] } : {};
  s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify({ result: /GetLogUrlSite/.test(u.pathname) ? [] : d }));
};
before(async () => { site = await testSite(admin); await site.start(); });
after(() => site?.close());

test('trang dia diem ba ngon ngu: khong dong website, khong sameAs, khong con chu ten mien; trang khac giu nguyen', async () => {
  for (const [l, k] of [['vi', 'Trang web'], ['en', 'Website'], ['ja', 'ウェブサイト']]) {
    const get = async (id) => { const r = await site.get(`/${l}/easy-living/${id}`); assert.equal(r.status, 200); return r.body; };
    const bad = await get(174); assert.doesNotMatch(bad, /remondhair/i); assert.ok(!bad.includes(`<dt>${k}</dt>`)); assert.ok(bad.includes('href="https://www.facebook.com/noi/"'));
    const ok = await get(181); assert.ok(ok.includes(`<dt>${k}</dt><dd><a href="https://www.hair-ono.com/" rel="nofollow noopener" target="_blank">hair-ono.com</a>`)); assert.match(ok, /"sameAs":\["https:\/\/www\.hair-ono\.com\/"/);
    const fb = await get(430); assert.ok(fb.includes('>marukameudon.vn</a>')); assert.doesNotMatch(fb, /l\.facebook\.com|fbclid/);
  }
});

test('danh sach hong: web van chay', async () => {
  await site.stop(); fs.writeFileSync(path.join(site.data, 'place-site-block.json'), '{hong'); await site.start();
  assert.equal((await site.get('/vi/easy-living/181')).status, 200);
});
