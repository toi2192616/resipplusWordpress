// O tim theo ten toa nha / dia chi (viec 36, 24/12/2026). Web that ben canh Admin gia, chi muc can tu dung. Chay: node --test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';
import { fold, cleanQuery, mark, shortAddress } from '../src/search.mjs';

// [ma toa, ten, dia chi, quan, so can, gia thap nhat]
const D = { bd: ['ba-dinh-district', 'Ba Đình District'], th: ['tay-ho-district', 'Tây Hồ District'], cg: ['cau-giay-district', 'Cầu Giấy District'], hk: ['hoan-kiem-district', 'Hoàn Kiếm District'], tx: ['thanh-xuan-district', 'Thanh Xuân District'] };
const TOA = [
  [80, 'Lotte The Residence Hanoi', 'Số 54 Liễu Giai, Ba Đình, Hà Nội', 'bd', 3, 2728],
  [45, 'Elegant Suites Westlake', 'Số 10B Đặng Thai Mai, Tây Hồ, Tây Hồ, Hà Nội', 'th', 2, 2400],
  [927, 'The Five Residences Hanoi', 'Số 345 Đội Cấn, Ba Đình, Hà Nội', 'bd', 4, 1796],
  [1009, 'Movenpick Living West Hanoi', 'Số 21 Duy Tân, Cầu Giấy, Hà Nội', 'cg', 2, 1568],
  [21, 'Hoa Binh Green Apt', 'Số 14/376 Bưởi, Ba Đình, Hà Nội', 'bd', 1, 700],
  [686, '91 Ly Thuong Kiet Apt', 'Số 91 Lý Thường Kiệt, Hoàn Kiếm, Hà Nội', 'hk', 1, 700],
  [689, 'NESTA Apartment', 'Số 91 Lý Thường Kiệt, Hoàn Kiếm, Hà Nội', 'hk', 2, 559],
  [900, 'Pho Co House', 'Số 110 Hàng Gai, Hoàn Kiếm, Hà Nội', 'hk', 1, 0],
  [901, 'Hazuki Apartment', 'Số 12 ngõ 376 Bưởi, Ba Đình, Hà Nội', 'bd', 1, 600],
  [902, 'Royal City', '72A Nguyễn Trãi, Thanh Xuân, Hà Nội', 'tx', 1, 700],
  [903, 'Tay Ho Apt', 'Số 6 Ngõ 5, Tây Hồ, Tây Hồ, Hà Nội', 'th', 1, 1000],
  [904, 'PentStudio', 'Số 699 Lạc Long Quân, Tây Hồ, Hà Nội', 'th', 2, 1250],
  ...Array.from({ length: 10 }, (_, i) => [1000 + i + 100, `Vinhomes Block ${'ABCDEFGHIJ'[i]}`, `Số ${200 + i} Phạm Hùng, Cầu Giấy, Hà Nội`, 'cg', 10 - i, 800 + i]),
];
let unit = 5000; const items = [];
for (const [pid, project, addr, d, n, price] of TOA) for (let i = 0; i < n; i++) items.push({ id: unit++, pid, order: unit, project, building: `BiMat${pid}`, floor: '3', dslug: D[d][0], dname: D[d][1], price: price && price + i * 50, priceTo: 0, area: 80, beds: 2, baths: 1, type: 1, lat: 21, lng: 105, photo: '', photoSmall: '', addr, href: `rental-apartment/ha-noi/${D[d][0]}/toa-${pid}/${unit - 1}` });

let site;
const admin = (q, s) => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify({ result: /GetLogUrlSite/.test(q.url) ? [] : {} })); };
before(async () => {
  site = await testSite(admin, { PP_INDEX: '' });
  const viFallback = Object.fromEntries(items.map((x) => [x.pid, `cho-thue-can-ho/ha-noi/quan-x/toa-${x.pid}/${x.id}`]));
  fs.writeFileSync(path.join(site.data, 'building-directory.json'), JSON.stringify({ vi: [], en: [[1009, 'Eastin Hotel & Residences Hanoi']], ja: [[80, 'ロッテ レジデンス ハノイ'], [904, 'Hotel 123'], [689, 'NESTA Apartment']] }));
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: items.length, items, viFallback, jaPath: { 1: 'x' }, smPath: { vi: {}, en: {}, ja: {} } }));
  await site.start();
});
after(() => site?.close());

const api = async (q, l = 'vi') => {
  const r = await site.get(`/api/search?lang=${l}&q=${encodeURIComponent(q)}`); assert.equal(r.status, 200, q);
  const j = JSON.parse(r.body);
  return { ...j, h: r.h, ids: [...j.html.matchAll(/class="qf__o" href="[^"]*?toa-(\d+)/g)].map((m) => Number(m[1])), areas: [...j.html.matchAll(/qf__o--d"[\s\S]*?qf__n">([^<]*)/g)].map((m) => m[1]) };
};
const text = (h) => h.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

test('tim theo ten va dia chi, co dau hay khong dau deu ra', async () => {
  for (const [q, want] of [['lotte', [80]], ['LOTTE', [80]], ['10b dang thai mai', [45]], ['345 đội cấn', [927]], ['345 doi can', [927]], ['３４５　doi can', [927]], ['số 345 đường Đội Cấn, quận Ba Đình', [927]], ['no. 345 doi can street', [927]], ['ngõ 376 bưởi', [21, 901]], ['chung cư royal city', [902]], ['royalcity', [902]], ['ロッテ', [80]]])
    assert.deepEqual((await api(q)).ids.sort((a, b) => a - b), want, q);
});

test('so nha phai khop nguyen so; ten bat dau bang chu da go dung truoc', async () => {
  assert.deepEqual((await api('10')).ids, [45]); // 10B, khong ra 110
  assert.deepEqual((await api('91 lý thường kiệt')).ids, [686, 689]); // ten truoc, dia chi sau (du toa kia nhieu can hon)
  assert.deepEqual((await api('99 doi can')).ids, []);
});

test('ten cu ra toa dang mang ten moi va ghi ten cu trong ngoac', async () => {
  const a = await api('eastin'); assert.deepEqual(a.ids, [1009]); assert.match(text(a.html), /Movenpick Living West Hanoi \( ?Eastin ?\)/);
  assert.deepEqual((await api('peace green')).ids, [21]); assert.deepEqual((await api('lotte center hanoi')).ids, [80]);
  assert.ok((await api('west lake')).ids.includes(45)); // Elegant Suites Westlake
});

test('ten o ngon ngu khac van ra toa, ten bi dich sai khong hien ra; so nha va so ngo viet kieu nao cung ra cung toa', async () => {
  for (const l of ['vi', 'en', 'ja']) { const a = await api('hotel 123', l); assert.deepEqual(a.ids, [904], l); assert.doesNotMatch(a.html, /Hotel/); }
  assert.match(text((await api('ロッテ', 'ja')).html), /Lotte The Residence Hanoi \( ?ロッテ/);
  for (const q of ['12/376', '12 376', 'so 12 ngo 376', 'số 12 ngõ 376 bưởi', '12/376 bưởi']) assert.deepEqual((await api(q)).ids, [901], q);
});

test('ten toa kem ten thap / so can van ra toa; ten mot toa khac thi khong ra nham', async () => {
  for (const q of ['royal r2', 'royal tòa R2', 'royal 1203', 'royal tower b']) assert.deepEqual((await api(q)).ids, [902], q);
  for (const q of ['royal garden', 'royal garden 2', 'vinhomes m2', 'city 5']) assert.deepEqual((await api(q)).ids, [], q); // vinhomes: qua 3 toa; city: duoi 5 chu
});

test('ten goi tieng Nhat cua Movenpick, Lotte Center: viet lien hay cach deu ra', async () => {
  for (const l of ['vi', 'en', 'ja']) for (const [q, id] of [['モーベンピック', 1009], ['メーヴェンピック', 1009], ['Mövenpick', 1009], ['ロッテセンター', 80], ['ロッテ センター', 80], ['ロッテセンターハノイ', 80]]) assert.deepEqual((await api(q, l)).ids, [id], `${l} ${q}`);
});

test('"japanese school", "trường nhật", "日本人学校" ra trang khu Truong Nhat cua ngon ngu dang xem, khong bia so can', async () => {
  for (const [l, href] of [['vi', '/vi/cho-thue-can-ho/ha-noi/thuan-tien-di-truong-quoc-te-nhat'], ['en', '/en/rental-apartment/ha-noi/easy-access-to-japanese-school-hanoi'], ['ja', '/ja/rental-apartment/ha-noi/Easy-access-to-Japanese-School-Hanoi']])
    for (const q of ['japanese school', 'trường nhật', 'truong nhat', '日本人学校', 'ハノイ日本人学校']) {
      const a = await api(q, l); assert.equal(a.areas.length, 1, `${l} ${q}`); assert.ok(a.html.includes(`href="${href}"`), `${l} ${q}`); assert.doesNotMatch(a.html, /qf__none|0 căn|0 homes|0件/); assert.doesNotMatch(a.say, /^0/);
    }
  for (const q of ['tây hồ', 'lotte', 'trưng']) assert.doesNotMatch((await api(q)).html, /truong-quoc-te-nhat/, q);
});

test('quan dung ten nam tren, toi da 8 dong, co dong xem tat ca', async () => {
  const a = await api('tây hồ'); assert.match(a.areas[0], /^(Quận )?Tây Hồ$/); assert.ok(a.html.indexOf('qf__o--d') < a.html.indexOf('class="qf__o"')); assert.equal(a.ids[0], 903);
  assert.deepEqual((await api('quận tây hồ')).ids.sort(), a.ids.sort()); // khong lan voi "Lạc Long Quân, Tây Hồ"
  const v = await api('vinhomes'); assert.equal(v.ids.length, 8); assert.equal(v.n, 10); assert.equal(v.ids[0], 1100);
  assert.match(v.html, /class="qf__all" href="\/vi\/buildings\?q=vinhomes"/); assert.match(text(v.html), /Xem tất cả 10 tòa khớp “vinhomes”/);
  for (const l of ['en', 'ja']) { const x = await api('tay ho', l); assert.equal(x.areas.length, 1, l); assert.doesNotMatch(x.areas[0], /[ồâ]/); }
});

test('ten thap, ma can, so phong khong tim duoc va khong hien ra', async () => {
  for (const q of ['BiMat80', '5000']) assert.deepEqual((await api(q)).ids, [], q);
  for (const q of ['lotte', 'lotte 9999']) { const a = await api(q); assert.deepEqual(a.ids, [80], q); assert.doesNotMatch(a.html.replace(/href="[^"]*"/g, ''), /BiMat|5000/); } // ma can go kem khong doi ket qua
  assert.doesNotMatch((await site.get('/vi/buildings?q=lotte')).body.split('class="rs"')[1].split('</section>')[0], /BiMat|5000/);
});

test('dong goi y ba ngon ngu: link dung ban, dia chi Anh / Nhat khong dau, khong bao gia khi chua co gia', async () => {
  for (const [l, href, line] of [['vi', '/vi/cho-thue-can-ho/', 'The Five Residences Hanoi từ $1,796 345 Đội Cấn , Ba Đình 4 căn trống'], ['en', '/en/rental-apartment/', 'The Five Residences Hanoi from $1,796 345 Doi Can , Ba Dinh 4 homes'], ['ja', '/ja/rental-apartment/', 'The Five Residences Hanoi $1,796〜 345 Doi Can , Ba Dinh 4件']]) {
    const a = await api('345 doi can', l); assert.ok(a.html.includes(`href="${href}`), l); assert.ok(text(a.html).includes(line), `${l}: ${text(a.html)}`);
  }
  assert.doesNotMatch((await api('pho co house')).html, /\$/);
  assert.equal(shortAddress('vi', 'Số 6 Ngõ 5, Tây Hồ, Tây Hồ, Hà Nội'), '6 Ngõ 5, Tây Hồ'); assert.equal(shortAddress('en', 'Số 12 ngõ 376 Bưởi, Ba Đình, Hà Nội'), '12 Alley 376 Buoi, Ba Dinh');
});

test('khong co toa nao: cau bao va nut nho tim giup dan toi o yeu cau o trang lien he', async () => {
  for (const [l, say, href] of [['vi', 'Không tìm thấy tòa nhà hoặc địa chỉ này', '/vi/lien-he#request'], ['en', 'We could not find that building or address', ''], ['ja', '該当する建物・住所が見つかりませんでした', '']]) {
    const a = await api('zzzz', l); assert.equal(a.n, 0); assert.ok(a.html.includes(say), l); assert.match(a.html, /class="btn btn--gold" href="[^"]+#request"/); if (href) assert.ok(a.html.includes(href));
  }
  assert.match((await site.get('/vi/lien-he')).body, /id="request"/);
  assert.equal((await api('a')).html, ''); // duoi 2 ky tu: chua goi y
});

test('chu la, chuoi dai: khong loi, khong chen duoc the HTML', async () => {
  const bad = '<script>alert(1)</script>"onx=';
  for (const u of [`/api/search?lang=vi&q=${encodeURIComponent(bad)}`, `/vi/buildings?q=${encodeURIComponent(bad)}`, `/vi/buildings?q=${'a'.repeat(500)}`, '/vi/buildings?q=%00%0a', '/vi/buildings?q=a&q=b', `/api/search?lang=vi&q=${encodeURIComponent('(((+*?[')}`]) {
    const r = await site.get(u); assert.equal(r.status, 200, u); assert.doesNotMatch(r.body, /<script>alert|"onx=/, u);
  }
  assert.equal(Array.from(cleanQuery('é'.repeat(500))).length, 80); assert.equal(cleanQuery('  a \n b '), 'a b');
  assert.equal(mark('A&B <Đội> Cấn', ['doi', 'can']), 'A&amp;B &lt;<b>Đội</b>&gt; <b>Cấn</b>'); assert.equal(fold('Đội Cấn'), 'doi can');
});

test('trang ket qua: khong cho lap chi muc, canonical khong co q, doi ngon ngu giu chu da go; trang danh sach day du giu nguyen', async () => {
  for (const l of ['vi', 'en', 'ja']) {
    const b = (await site.get(`/${l}/buildings?q=lotte`)).body;
    assert.match(b, /<meta name="robots" content="noindex, follow/); assert.match(b, new RegExp(`rel="canonical" href="https://propertyplus.com.vn/${l}/buildings"`)); assert.doesNotMatch(b, /hreflang="x-default"/);
    for (const o of ['vi', 'en', 'ja']) assert.ok(b.includes(`href="/${o}/buildings?q=lotte"`), `${l}>${o}`);
    assert.match(b, /name="q" type="text" value="lotte"/); assert.equal((b.match(/<h1/g) || []).length, 1);
    const full = (await site.get(`/${l}/buildings`)).body; assert.match(full, /<meta name="robots" content="index, follow/); assert.match(full, /hreflang="x-default"/); assert.match(full, /data-qf/);
  }
  assert.match((await site.get('/vi/buildings?q=')).body, /<meta name="robots" content="index, follow/);
  // Viec 81 (29/12/2026): title, mo ta ban Anh; so toa trong mo ta = so toa liet ke; Viet, Nhat giu cu.
  const head = async (l) => { const b = (await site.get(`/${l}/buildings`)).body; return [/<title>([^<]*)<\/title>/.exec(b)[1], /<meta name="description" content="([^"]*)"/.exec(b)[1], (b.match(/<li data-name=/g) || []).length]; };
  const [title, desc, n] = await head('en'); assert.equal(title, 'Apartment Buildings for Rent in Hanoi, New and Established');
  assert.ok(n > 0); assert.equal(desc, `Compare ${n} apartment buildings with homes for rent in Hanoi, from new builds to long-established ones. See rents by district and every free apartment.`); assert.ok(desc.length <= 160);
  assert.equal((await head('vi'))[0], 'Danh Sách Tòa Nhà Cho Thuê Căn Hộ Tại Hà Nội | Property Plus'); assert.equal((await head('ja'))[0], 'ハノイの賃貸アパート・マンション建物一覧｜Property Plus');
});

test('tat JS: form trang chu va bo loc gui q thi sang trang ket qua; khong co q thi trang nhu cu', async () => {
  for (const [u, to] of [['/vi/cho-thue-can-ho?q=lotte&district=', '/vi/buildings?q=lotte'], ['/en/rental-apartment?q=345+doi+can', '/en/buildings?q=345%20doi%20can']]) { const r = await site.get(u); assert.equal(r.status, 302, u); assert.equal(r.h.get('location'), to); }
  assert.equal((await site.get('/vi/cho-thue-can-ho?q=')).status, 200);
});

test('chua bam vao o tim thi trang khong tai search.js, search.css', async () => {
  for (const u of ['/vi', '/', '/ja', '/vi/cho-thue-can-ho', '/vi/buildings']) { const b = (await site.get(u)).body; assert.match(b, /data-js="[^"]*search\.js/, u); assert.doesNotMatch(b, /<script[^>]+search\.js|<link[^>]+search\.css/, u); }
});
