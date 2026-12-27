// Ba cho dan khach sang bai viet, lay tu danh sach bai trong bo nho (src/post-list.mjs, 24/12/2026): dong dan o /buildings (viec 34),
// khoi "Bai lien quan" (viec 30), the "Bai viet cung chu de" o trang dia diem (viec 38, 51).
// Phan cuoi chay web that ben canh Admin gia. Chay: node --test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';

process.env.PP_INDEX = '0'; // tien trinh thu khong doc chi muc that, khong quet Admin that
const { readPosts, postOf, cleanTitle } = await import('../src/post-list.mjs');
const { readTable, relatedPosts } = await import('../src/related-posts.mjs');
const { readPlaces, placePostId } = await import('../src/place-post.mjs');

const TAKE = 16;
/** Danh sach gia: chia trang nhu Admin (16 bai mot trang). */
const pageOf = (rows, page) => ({ take: TAKE, totalItem: rows.length, listBlog: rows.slice((page - 1) * TAKE, page * TAKE) });
const row = (id, l, o = {}) => ({ id, title: `Bai ${id} ${l}`, alias: `bai-${id}-${l}`, img: `Files/${id}-${l}.jpg`, ...o });

test('doc het cac trang; bo dong ban dich; bai an, bai thieu dia chi khong dung duoc; thieu mot trang hoac rong = chua doc duoc', async () => {
  const rows = Array.from({ length: 40 }, (_, i) => row(i + 1, 'vi'));
  Object.assign(rows[2], { idParent: 9 }); Object.assign(rows[3], { isHienThi: false }); Object.assign(rows[4], { alias: '' });
  const asked = [], get = async (l, cat, p) => { asked.push([l, cat, p]); return pageOf(rows, p); };
  const m = await readPosts('vi', get);
  assert.deepEqual(asked, [['vi', '', 1], ['vi', '', 2], ['vi', '', 3]]);
  assert.equal(m.size, 39); assert.ok(m.has(40) && !m.has(3)); assert.equal(postOf('vi', m.get(4)), null); assert.equal(postOf('vi', m.get(5)), null);
  assert.deepEqual(postOf('vi', m.get(1)), { id: 1, title: 'Bai 1 vi', img: 'Files/1-vi.jpg', href: '/vi/blog/bai-1-vi-1' });
  for (const bad of [undefined, null, {}]) assert.equal(await readPosts('vi', async (l, c, p) => (p === 3 ? bad : pageOf(rows, p))), null);
  assert.equal(await readPosts('vi', async () => pageOf([], 1)), null);
  assert.equal(await readPosts('vi', async () => undefined), null);
  assert.equal(cleanTitle('Bài A | Property Plus'), 'Bài A'); assert.equal(cleanTitle('記事｜プロパティプラス'), '記事');
});

test('bang bai lien quan: moi bai 6 ma khac nhau, khong tro ve chinh no, khong co bai da chuyen huong; tep hong -> bang rong', () => {
  const T = readTable(), rows = Object.entries(T);
  assert.ok(rows.length >= 67);
  for (const [id, a] of rows) { assert.equal(new Set(a).size, 6, id); assert.ok(a.every((i) => Number.isInteger(i) && i !== Number(id) && ![103, 104, 29, 53].includes(i)), id); }
  assert.deepEqual(T[216].slice(0, 4), [227, 223, 233, 235]);
  assert.deepEqual(readTable('khong-co.json'), {});
});

test('chua doc duoc danh sach bai -> bon bai Admin tra ve; bo chinh no, bai trung, dong ban dich, bai da chuyen huong', () => {
  const lq = [row(216, 'vi'), row(9, 'vi', { idParent: 5 }), row(1, 'vi'), row(1, 'vi'), row(2, 'vi', { alias: '' }), row(3, 'vi'), row(4, 'vi'), row(5, 'vi'), row(6, 'vi')];
  assert.deepEqual(relatedPosts('vi', 216, lq).map((x) => x.id), [1, 3, 4, 5]);
  assert.deepEqual(relatedPosts('vi', 216, null), []);
});

test('dia diem -> bai: ma trong bang thang loai; nha hang ngoai bang xet ten; ten khop ca hai hoac khong khop -> khong dan', () => {
  const of = (type, name = 'X', id = 99999) => placePostId({ id, type, name });
  assert.deepEqual([1, 2, 7, 8, 16, 12, 13].map((t) => of(t)), [283, 283, 283, 235, 66, 227, 227]);
  for (const t of [5, 9, 10, 11, 14, 15, 17, 18, 19, 50, 51, 0, 77]) assert.equal(of(t, 'Sushi Nhật Bản'), 0, `${t}`);
  for (const n of ['Happy Pet Clinic', 'Bệnh viện thú y', '動物病院']) assert.equal(of(1, n), 0, n); // thu y them sau nay: khong dan sang bai phong kham (79, 81, 82 da gan rieng bai 113)
  assert.equal(of(13, 'AEON MaxValu'), 227);
  assert.equal(placePostId({ id: 99999, typeDisp: '8.Quán cafe', name: 'X' }), 235); // thieu type: doc so trong typeDisp
  for (const n of ['Nhà hàng Nhật Bản Hoa', 'Quán nhật', 'Japanese Dining', '日本料理 花', 'Sushi Ko', 'らーめん居酒屋', 'Soba An']) assert.equal(of(3, n), 229, n);
  for (const n of ['Nhà hàng Hàn Quốc Seoul', 'Korean BBQ', '韓国料理']) assert.equal(of(4, n), 230, n);
  for (const n of ['Quán Nhật Tân', 'Bún chả Nhật Chiêu', 'Phở Thìn', 'Lisboa', 'Japan Korea Grill', '']) assert.equal(of(6, n), 0, n);
  // ma rieng: thu y, mam non Nhat, tiem toc Nhat, sieu thi Nhat, quan bar co chu "Japanese"
  for (const [id, type, name, post] of [[79, 1, 'Pet', 113], [51, 16, 'Himawari', 298], [181, 9, 'ONO', 301], [31, 12, 'TOMIBUN', 304], [454, 12, 'AEON', 304], [256, 4, 'Japanese Bar', 0], [174, 9, 'Cali Pham', 0], [176, 9, 'ReMond', 0], [66, 2, 'Raffles', 283]]) assert.equal(of(type, name, id), post, name);
  const all = Object.values(JSON.parse(fs.readFileSync(new URL('../data/place-posts.json', import.meta.url), 'utf8'))).flat();
  assert.equal(new Set(all).size, all.length); assert.equal(readPlaces().size, all.length); // khong dia diem nao nam o hai bai
  assert.equal(readPlaces('khong-co.json').size, 0);
});

// ---------- Trang that
const S = { mode: 'ok', hidden: new Set(), calls: 0, turn: 0 };
const IDS = [...Array(40).keys()].map((i) => 201 + i).concat(283, 298, 304);
const PLACE = { 66: [2, 'Raffles', 'Phòng khám đa khoa.'], 454: [12, 'AEON MaxValu', ','], 460: [12, 'AEON', ' <p>&nbsp;, </p>'], 700: [3, 'Phở Thìn', 'Phở bò.'], 701: [3, 'Phở Hai', ' ,'], 51: [16, 'Himawari', '<p>Mầm non.</p>'], 702: [8, 'Cafe', 'Cà phê.'] };
const redirects = [[236, 'en'], [223, 'en'], [901, 'vi']].map(([i, l]) => ({ id: i, isActive: true, alias: `/${l}/blog/bai-${i}-${l}-${i}`, aliasRedirect: `/${l}/blogs` }));
const admin = (q, s) => {
  const u = new URL(q.url, 'http://x'), l = (/^\/(vi|en|ja)\//.exec(u.pathname) || [])[1] || '', id = Number(u.searchParams.get('id'));
  const J = (o) => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
  if (/Blogs\/GetIndex/.test(u.pathname)) {
    S.calls++;
    if (S.mode === 'loi') { s.writeHead(500); return s.end('loi'); }
    if (S.mode === 'treo') return;
    return J({ result: pageOf(IDS.filter((i) => !S.hidden.has(i)).map((i) => row(i, l, i === 283 && l === 'ja' ? { title: '歯科医とクリニック｜診療時間' } : {})), Number(u.searchParams.get('page')) || 1) });
  }
  if (/EasyLiving\/_Detail/.test(u.pathname) && PLACE[id]) { const [type, name, description] = PLACE[id]; return J({ result: { detail: { id, type, typeDisp: `${type}.X`, name, description, photoList: [] }, anotherLocationList: [] } }); }
  if (/Blogs\/GetDetail/.test(u.pathname)) { // listLQ: moi lan mot thu tu khac, luon co bai 901 (da chuyen huong) va 902 (dong ban dich)
    const lq = [903, 904, 905, 906, 907], k = S.turn++ % 5;
    return J({ result: { data: { id, title: `Bai ${id} ${l}`, alias: `bai-${id}-${l}`, content: '<p>x</p>' }, listLQ: [row(901, l), row(902, l, { idParent: 5 }), ...lq.slice(k), ...lq.slice(0, k)].map((i) => (typeof i === 'number' ? row(i, l) : i)) } });
  }
  return J({ result: /GetLogUrlSite/.test(u.pathname) ? redirects : {} });
};
const unit = (id, pid) => ({ id, pid, order: id, project: `Toa ${pid}`, dslug: 'ba-dinh-district', dname: 'Ba Đình District', price: 900, area: 60, beds: 1, type: 1, lat: 21.03, lng: 105.81, href: `rental-apartment/ha-noi/ba-dinh-district/toa-${pid}/${id}` });
let site;
before(async () => {
  site = await testSite(admin, { PP_COPY_MB: '0', PP_INDEX: '' });
  const items = [unit(1, 1), unit(2, 2)];
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: 2, items, viFallback: { 1: 'cho-thue-can-ho/ha-noi/quan-ba-dinh/toa-1', 2: 'cho-thue-can-ho/ha-noi/quan-ba-dinh/toa-2' }, jaPath: {}, smPath: { vi: {}, en: {}, ja: {} } }));
  await site.start();
});
after(() => site?.close());
const restart = async (mode) => { await site.stop(); S.mode = mode; S.calls = 0; await site.start(); };
const more = (h) => /<p class="phead__more">.*?<\/p>/.exec(h)?.[0] || '';

test('/buildings: dong dan sang bai 236 dung ngon ngu, nam duoi cau gioi thieu; bai da chuyen huong thi khong co dong', async () => {
  const vi = (await site.get('/vi/buildings')).body, ja = (await site.get('/ja/buildings')).body;
  assert.equal(more(vi), '<p class="phead__more">Bạn tìm nhà mới xây? Xem <a href="/vi/blog/bai-236-vi-236">căn hộ mới bàn giao ở Hà Nội</a>, xếp theo năm hoàn thành.</p>');
  assert.match(more(ja), /href="\/ja\/blog\/bai-236-ja-236">ハノイの新しい賃貸物件<\/a>をご覧ください。/);
  assert.ok(vi.indexOf('phead__lead') < vi.indexOf('phead__more') && vi.indexOf('phead__more') < vi.indexOf('bdir__tools'));
  assert.equal(more((await site.get('/en/buildings')).body), ''); // ban Anh cua bai 236 nam trong bang chuyen huong
});

test('/buildings: trang ket qua tim khong co dong dan; danh sach bai chi doc mot lan cho nhieu luot xem', async () => {
  const n = S.calls, r = await site.get('/vi/buildings?q=toa');
  assert.equal(r.status, 200); assert.match(r.body, /class="rs"/); assert.equal(more(r.body), '');
  for (let i = 0; i < 3; i++) assert.ok(more((await site.get('/vi/buildings')).body));
  assert.equal(S.calls, n);
});

test('/buildings: bai bi tat trong Admin -> mat dong dan sau khi danh sach duoc doc lai; Admin loi thi giu ban cu', async () => {
  S.hidden.add(236); await site.jump(11 * 60_000);
  await site.get('/vi/buildings'); await new Promise((r) => setTimeout(r, 300)); // luot nay kich doc lai o nen
  assert.equal(more((await site.get('/vi/buildings')).body), '');
  S.hidden.clear(); await site.jump(11 * 60_000); await site.get('/vi/buildings'); await new Promise((r) => setTimeout(r, 300));
  assert.ok(more((await site.get('/vi/buildings')).body));
  S.mode = 'loi'; await site.jump(11 * 60_000); await site.get('/vi/buildings'); await new Promise((r) => setTimeout(r, 300));
  assert.ok(more((await site.get('/vi/buildings')).body));
});

const rel = (h) => [...(/<section class="art__rel"[\s\S]*?<\/section>/.exec(h)?.[0] || '').matchAll(/<a href="([^"]+)"><span class="bcard__ph" aria-hidden="true"><img [^>]*data-pp-src="([^"]+)"[^>]*loading="lazy"[^>]*>.*?<\/span><span class="bcard__t">([^<]*)/g)].map((m) => ({ id: Number(/-(\d+)$/.exec(m[1])[1]), href: m[1], img: m[2], title: m[3] }));
const relOf = async (p) => { const r = await site.get(p); assert.equal(r.status, 200, p); return rel(r.body); };

test('bai lien quan: dung thu tu trong bang, tai lai van the; tieu de, anh, dia chi dung ngon ngu; bai da chuyen huong thi lay bai ke tiep', async () => {
  for (const l of ['vi', 'ja']) for (let i = 0; i < 2; i++) assert.deepEqual((await relOf(`/${l}/blog/bai-216-${l}-216`)).map((x) => x.id), [227, 223, 233, 235]);
  const ja = (await relOf('/ja/blog/bai-216-ja-216'))[0];
  assert.equal(ja.href, '/ja/blog/bai-227-ja-227'); assert.equal(ja.title, 'Bai 227 ja'); assert.match(ja.img, /Files\/227-ja\.jpg$/);
  assert.deepEqual((await relOf('/en/blog/bai-216-en-216')).map((x) => x.id), [227, 233, 235, 232]); // 223 ban Anh nam trong bang chuyen huong
});

test('bai lien quan: bang khong du bon bai -> bu bang bai Admin tra ve, khong trung, khong co bai da chuyen huong; bai ngoai bang nhu cu', async () => {
  const a = (await relOf('/vi/blog/bai-228-vi-228')).map((x) => x.id); // bang: 73, 71, 63, 64, 33, 76: khong bai nao co trong danh sach gia
  assert.equal(a.length, 4); assert.ok(a.every((i) => i >= 903), `${a}`);
  const b = (await relOf('/vi/blog/bai-234-vi-234')).map((x) => x.id); // bang: 222, 59, 231, 221, 283, 111
  assert.deepEqual(b, [222, 231, 221, 283]);
  const c = (await relOf('/vi/blog/bai-240-vi-240')).map((x) => x.id); assert.equal(c.length, 4); assert.ok(c.every((i) => i >= 903));
});

const desc = (h) => /<div class="prose el__desc">([\s\S]*?)<\/div>/.exec(h)?.[1];
const descOf = async (p) => { const r = await site.get(p); assert.equal(r.status, 200, p); return desc(r.body); };

const card = (label, href, title) => `<p class="el__read"><small>${label}</small> <a href="${href}">${title}</a><svg`; // chu cua link chi la ten bai, nhan nam ngoai
test('trang dia diem: the "Bai viet cung chu de" cuoi mo ta, tieu de cua bai o dung ngon ngu; mo ta chi co dau cau thi an', async () => {
  const has = async (p, start, html) => { const h = await descOf(p); assert.ok(h.startsWith(start + html), `${p}: ${h}`); assert.match(h.slice(start.length), /^<p class="el__read">(?:(?!<\/?p\b).)*<\/svg><\/p>$/s, p); };
  await has('/vi/easy-living/66', '<p>Phòng khám đa khoa.</p>', card('Bài viết cùng chủ đề', '/vi/blog/bai-283-vi-283', 'Bai 283 vi'));
  await has('/en/easy-living/66', '<p>Phòng khám đa khoa.</p>', card('Related guide', '/en/blog/bai-283-en-283', 'Bai 283 en'));
  await has('/ja/easy-living/66', '<p>Phòng khám đa khoa.</p>', card('関連記事', '/ja/blog/bai-283-ja-283', '歯科医とクリニック')); // bo phan sau "｜"
  for (const id of [454, 460]) await has(`/vi/easy-living/${id}`, '', card('Bài viết cùng chủ đề', '/vi/blog/bai-304-vi-304', 'Bai 304 vi'));
  await has('/vi/easy-living/51', '<p>Mầm non.</p>', card('Bài viết cùng chủ đề', '/vi/blog/bai-298-vi-298', 'Bai 298 vi'));
  assert.equal(await descOf('/vi/easy-living/700'), '<p>Phở bò.</p>'); // nha hang Viet: khong co the
  assert.equal(await descOf('/vi/easy-living/701'), ''); // khong mo ta, khong co the: khoi rong, CSS an
});

test('vua khoi dong ma Admin loi hoac treo: trang van 200, khong co dong dan, khong bi cham', async () => {
  for (const mode of ['loi', 'treo']) {
    await restart(mode);
    const a = await site.get('/vi/buildings'), b = await site.get('/vi/buildings');
    for (const r of [a, b]) { assert.equal(r.status, 200); assert.equal(more(r.body), ''); }
    assert.ok(a.s < 4, `${mode}: ${a.s}`); assert.ok(b.s < 1, `${mode}: ${b.s}`);
    const c = (await relOf('/vi/blog/bai-216-vi-216')).map((x) => x.id); assert.equal(c.length, 4); assert.ok(c.every((i) => i >= 903), `${c}`); // chua co danh sach: bai Admin tra ve
    assert.equal(await descOf('/vi/easy-living/702'), '<p>Cà phê.</p>');
  }
  await restart('ok');
});
