// Viec 83 (30/12/2026): ghi luot khach. Luat cua phan may chu (src/visit-log.mjs) va ten trang (src/visit-names.mjs), khong mang. Chay ca web: visit-log-server.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
process.env.PP_API = 'http://127.0.0.1:9';
const { settings, rowsOf, cleanPath, cleanText, isBot, fromOwnPage, createQueue, visitAttrs, agentOf, EVERY, BATCH, KEEP, REST_MAX } = await import('../src/visit-log.mjs');
const { projectVisit, unitVisit, blogVisit, listVisit } = await import('../src/visit-names.mjs');

const C = '11111111-2222-4333-8444-555555555555', V = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee', T = Date.parse('2026-12-30T02:12:05.678Z');
const ok = { k: ['View'], c: C, v: V, p: '/en/rental-apartment/ha-noi', n: 'List|Danh sách căn hộ Hà Nội', l: 'en', ref: 'www.Google.com', us: '', um: '', uc: '', ad: 0, d: 'Mobile' };
const one = (x = {}, o = {}) => rowsOf({ ...ok, ...x }, { now: T, ...o })[0];

test('cong tac: chi chay khi PP_LIVE_FORMS=1 va khong PP_NOINDEX; PP_VISIT_LOG=0 tat', () => {
  assert.deepEqual(settings({ PP_LIVE_FORMS: '1' }, false), { on: true, why: '' });
  assert.equal(settings({}, false).on, false); assert.equal(settings({ PP_LIVE_FORMS: '1' }, true).on, false); assert.equal(settings({ PP_LIVE_FORMS: '1', PP_VISIT_LOG: '0' }, false).on, false);
  for (const x of [settings({}, false), settings({ PP_LIVE_FORMS: '1' }, true), settings({ PP_LIVE_FORMS: '1', PP_VISIT_LOG: '0' }, false)]) assert.ok(x.why);
});

test('mot dong dung bang "Goi du lieu": du o, gio UTC khong co phan nghin giay, ma dong rieng', () => {
  const r = one();
  assert.deepEqual(Object.keys(r).sort(), ['ad', 'b', 'c', 'd', 'id', 'k', 'l', 'n', 'p', 'pk', 'ref', 't', 'uc', 'um', 'us', 'v'].sort());
  assert.match(r.id, /^[0-9a-f-]{36}$/); assert.equal(r.t, '2026-12-30T02:12:05Z');
  assert.deepEqual({ ...r, id: 0, t: 0 }, { id: 0, t: 0, k: 'View', c: C, v: V, p: '/en/rental-apartment/ha-noi', pk: 'List', n: 'Danh sách căn hộ Hà Nội', l: 'en', ref: 'google.com', us: '', um: '', uc: '', ad: false, d: 'Mobile', b: '' });
  assert.equal(one({ b: 'trinh duyet tu khai' }, { b: 'Windows 10 Chrome 142' }).b, 'Windows 10 Chrome 142');
  assert.notEqual(one().id, one().id);
});

test('bam lien he truoc 5 giay: hai dong, View som hon, cung khach cung luot', () => {
  const r = rowsOf({ ...ok, k: ['View', 'Zalo'] }, { now: T });
  assert.deepEqual(r.map((x) => [x.k, x.t]), [['View', '2026-12-30T02:12:04Z'], ['Zalo', '2026-12-30T02:12:05Z']]);
  assert.equal(r[0].v, r[1].v); assert.notEqual(r[0].id, r[1].id);
});

test('o sai: sai o chinh thi bo ca goi, nguon la thi de trong', () => {
  for (const x of [{ k: [] }, { k: ['Mua'] }, { k: 'View' }, { c: 'abc' }, { v: '' }, { p: 'https://la.vn/' }, { p: '' }, { n: 'La|Ten' }, { n: 'Ten' }, { n: null }, { l: 'zh' }, { l: undefined }]) assert.deepEqual(rowsOf({ ...ok, ...x }), [], JSON.stringify(x));
  for (const x of [null, [], 'x', 5]) assert.deepEqual(rowsOf(x), []);
  assert.equal(one({ ref: '<script>' }).ref, ''); assert.equal(one({ ref: 'com.google.android.googlequicksearchbox' }).ref, 'com.google.android.googlequicksearchbox');
  assert.equal(one({ ref: 'localhost' }).ref, ''); assert.equal(one({ d: 'Tivi' }).d, 'Desktop');
  assert.equal(rowsOf({ ...ok, k: ['View', 'View', 'Phone', 'Zalo'] }).length, 2); // khong nhan mot goi ke nhieu nut
});

test('do dai va chu la: cat dung bang, bo the HTML va ky tu dieu khien, khong cat doi mot chu', () => {
  const r = one({ n: 'Blog|' + '𝒜'.repeat(300), us: 'a'.repeat(90), um: 'b\u0000c\n<d>', uc: 'x'.repeat(61), p: '/' + 'đ'.repeat(400) });
  assert.equal(r.n.length, 160); assert.ok(r.n.isWellFormed()); assert.equal(one({ uc: 'thu-a@b.vn' }).uc, ''); assert.equal(r.us.length, 60); assert.equal(r.um, 'b c d'); assert.equal(r.uc.length, 60); assert.equal(r.p.length, 300);
  assert.equal(cleanText('  a \u202e b  ', 9), 'a b');
});

test('duong dan: dung mot dau / o dau, khong phan sau ?, giai ma, khong ky tu nguy hiem', () => {
  assert.equal(cleanPath('/vi/blog/a-1?q=0901234567#x'), '/vi/blog/a-1'); assert.equal(cleanPath('//la.vn/a'), '/la.vn/a'); assert.equal(cleanPath('/vi/c%C4%83n%20h%E1%BB%99'), '/vi/cănhộ');
  assert.equal(cleanPath('/a%3Fphone=1'), '/a'); assert.equal(cleanPath('/%'), '/%'); assert.equal(cleanPath('/a"><img>'), '/aimg'); assert.equal(cleanPath('javascript:1'), ''); assert.equal(cleanPath('/'), '/');
});

test('IP chi di kem luot vao tu quang cao; ma quang cao khong bao gio co trong goi', () => {
  assert.ok(!('ip' in one({}, { ip: '1.2.3.4' }))); assert.equal(one({ ad: 1 }, { ip: '1.2.3.4' }).ip, '1.2.3.4'); assert.equal(one({ ad: 1 }).ad, true);
  assert.equal(one({ ad: 1 }, { ip: '2001:db8::1' }).ip, '2001:db8::1'); assert.ok(!('ip' in one({ ad: 1 }, { ip: 'la' })));
  assert.equal(one({ ad: 'co' }, { ip: '1.2.3.4' }).ad, false);
  assert.ok(!JSON.stringify(rowsOf({ ...ok, ad: 1, gclid: 'Cj0KCQ', email: 'a@b.vn', phone: '0901234567' }, { ip: '1.2.3.4' })).match(/Cj0KCQ|a@b\.vn|0901234567/));
});

test('may tu dong: bo; trinh duyet that, ke ca trong ung dung va dien thoai CUBOT: nhan', () => {
  const M = 'Mozilla/5.0 (Linux; Android 14; ', E = ') AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
  for (const u of ['', 'curl/8.4.0', 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', `${M}Nexus 5X${E} (compatible; Googlebot/2.1; +http://www.google.com/bot.html)`, 'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
    'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)', 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/131.0.0.0 Safari/537.36', `${M}moto g power (2022)${E} Chrome-Lighthouse`,
    'Mozilla/5.0 (compatible; Google-InspectionTool/1.0;)', 'AdsBot-Google (+http://www.google.com/adsbot.html)', 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)', 'Mozilla/5.0 (compatible; Bytespider; spider-feedback@bytedance.com)', 'python-requests/2.32.0 aaaaaaaaaa']) assert.equal(isBot(u), true, u);
  for (const u of [`${M}CUBOT NOTE 20${E}`, `${M}CUBOT_X30${E}`, `${M}SM-S921B${E}`, `${M}SM-S921B; wv${E} Zalo android/12121065`, 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22B83 [FBAN/FBIOS;FBAV/490.0]',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Safari Line/14.19.0', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) GSA/343.0 Mobile/15E148 Safari/604.1',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15']) assert.equal(isBot(u), false, u);
});

test('o b: he dieu hanh, trinh duyet, so phien ban lon; khong nhan ra thi trong; khong bao gio dai qua 40 hay kem ten may', () => {
  const W = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', I = 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)', A = 'Mozilla/5.0 (Linux; Android 16; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko)', M = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)';
  for (const [u, want] of [[W, 'Windows 10 Chrome 142'], [`${W} Edg/142.0.0.0`, 'Windows 10 Edge 142'], [`${W} OPR/120.0`, 'Windows 10 Opera 120'], [W.replace('Chrome/', 'coc_coc_browser/140.0.1 Chrome/'), 'Windows 10 Coc Coc 140'], [W.replace('10.0;', '6.1;'), 'Windows 7 Chrome 142'],
    ['Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:145.0) Gecko/20100101 Firefox/145.0', 'Windows 10 Firefox 145'], [`${I} Version/19.1 Mobile/15E148 Safari/604.1`, 'iPhone 19 Safari 19'], [`${I} CriOS/142.0.7444.46 Mobile/15E148 Safari/604.1`, 'iPhone 19 Chrome 142'],
    [`${I} Mobile/15E148 Safari Line/15.2.0`, 'iPhone 19 LINE 15'], [`${I} GSA/343.0 Mobile/15E148 Safari/604.1`, 'iPhone 19 Google App 343'], [`${I} Mobile/22B83 [FBAN/FBIOS;FBAV/490.0.0.1;FBDV/iPhone17,1]`, 'iPhone 19 Facebook 490'], [`${I} Mobile/22B83`, 'iPhone 19'],
    [`${A} Chrome/142.0.0.0 Mobile Safari/537.36`, 'Android 16 Chrome 142'], [`${A} SamsungBrowser/28.0 Chrome/130.0.0.0 Mobile Safari/537.36`, 'Android 16 Samsung Internet 28'], [`${A} Version/4.0 Chrome/142.0.0.0 Mobile Safari/537.36 Zalo android/12121065`, 'Android 16 Zalo'],
    [`${M} Version/19.0 Safari/605.1.15`, 'macOS 10 Safari 19'], ['Mozilla/5.0 (iPad; CPU OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1', 'iPad 18 Safari 18'], ['Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'Linux Chrome 142'],
    ['', ''], [undefined, ''], ['la'.repeat(5000), '']]) { assert.equal(agentOf(u), want, u); assert.ok(want.length <= 40); }
});
test('chi nhan tu trang cua chinh web', () => {
  const q = (h) => ({ headers: { host: 'propertyplus.com.vn', ...h } }), O = 'https://propertyplus.com.vn';
  assert.ok(fromOwnPage(q({ 'sec-fetch-site': 'same-origin', origin: O }), O)); assert.ok(fromOwnPage(q({}), O)); assert.ok(fromOwnPage(q({ host: '127.0.0.1:3100', origin: O }), O));
  assert.ok(!fromOwnPage(q({ 'sec-fetch-site': 'cross-site' }), O)); assert.ok(!fromOwnPage(q({ origin: 'https://la.vn' }), O)); assert.ok(!fromOwnPage(q({ origin: 'null' }), O));
});

// ---- hang doi
const quiet = { log() {}, warn() {} }, rows = (n, from = 0) => Array.from({ length: n }, (_, i) => ({ id: from + i }));
test('hang doi: moi lan toi da 100 dong, khong gui song song, gui xong moi bo khoi hang', async () => {
  assert.deepEqual([EVERY, BATCH, KEEP], [15000, 100, 2000]);
  const got = []; let open, live = 0, most = 0;
  const q = createQueue({ log: quiet, post: async (r) => { live++; most = Math.max(most, live); await new Promise((d) => { open = d; }); live--; got.push(r); return true; } });
  q.add(rows(250));
  const a = q.flush(); await q.flush(); assert.equal(q.stats().waiting, 250); open(); await a;
  for (let i = 0; i < 2; i++) { const b = q.flush(); open(); await b; }
  await q.flush();
  assert.equal(most, 1); assert.deepEqual(got.map((x) => x.length), [100, 100, 50]); assert.deepEqual(got.flat().map((x) => x.id), rows(250).map((x) => x.id));
  assert.deepEqual({ ...q.stats(), lastOk: 0 }, { state: 'on', waiting: 0, sent: 250, dropped: 0, lastOk: 0 });
});
test('hang doi: Admin loi thi giu dung ma dong cu, thu lai thua dan, toi da 15 phut; nhan lai thi ve nhip thuong', async () => {
  let t = 1e12, up = false; const tries = [], q = createQueue({ log: quiet, now: () => t, post: async (r) => { tries.push([t, r[0].id]); if (!up) throw new Error('cham'); return true; } });
  q.add(rows(3));
  const until = t + 3 * 3600_000; for (; t < until; t += EVERY) await q.flush();
  const gaps = tries.slice(1).map((x, i) => x[0] - tries[i][0]);
  assert.deepEqual(gaps.slice(0, 6), [30_000, 60_000, 120_000, 240_000, 480_000, REST_MAX]); assert.ok(gaps.slice(5).every((g) => g === REST_MAX)); assert.ok(tries.every((x) => x[1] === 0));
  assert.equal(q.stats().state, 'retrying'); assert.equal(q.stats().waiting, 3);
  up = true; t += REST_MAX; await q.flush(); assert.equal(q.stats().waiting, 0); assert.equal(q.stats().state, 'on');
  q.add(rows(1, 9)); await q.flush(); assert.equal(q.stats().sent, 4);
});
test('hang doi: tran 2.000 dong, bo dong cu nhat, ke ca khi dang gui do', async () => {
  let open; const got = [], q = createQueue({ log: quiet, post: async (r) => { got.push(r); await new Promise((d) => { open = d; }); return true; } });
  q.add(rows(2000)); const a = q.flush(); q.add(rows(150, 2000));
  assert.equal(q.stats().waiting, 2000); assert.equal(q.stats().dropped, 150); open(); await a;
  assert.equal(q.stats().waiting, 2000); // 100 dong vua gui deu da bi day ra khoi hang truoc do, khong bo nham dong chua gui
  const b = q.flush(); open(); await b; assert.equal(got[1][0].id, 150);
});
test('hang doi: Admin tra ok=false cung la chua nhan', async () => {
  const q = createQueue({ log: quiet, post: async () => false }); q.add(rows(1)); await q.flush(); assert.equal(q.stats().waiting, 1); assert.equal(q.stats().state, 'retrying');
});

// ---- ten trang
test('ten trang: tieng Viet o ca ba ngon ngu, khong so phong, ma can, tang', () => {
  assert.deepEqual(projectVisit(2375, '1/19 Lieu Giai Apt'), ['Unit', 'Tòa 1/19 Liễu Giai Apt']);
  assert.deepEqual(projectVisit(999999, 'Toa moi'), ['Unit', 'Tòa Toa moi']); assert.deepEqual(projectVisit(999999, 'Tòa nhà A'), ['Unit', 'Tòa nhà A']);
  const u = { pid: 2375, name: '1/19 Lieu Giai Apt', beds: 2, area: 90, id: 6271, floor: '7', title: 'Can P702' };
  assert.deepEqual(unitVisit(u), ['Unit', 'Căn 2 phòng ngủ, tòa 1/19 Liễu Giai Apt']); assert.equal(unitVisit({ ...u, beds: 0, area: 35 })[1], 'Căn studio, tòa 1/19 Liễu Giai Apt'); assert.equal(unitVisit({ ...u, beds: 0, area: 200 })[1], 'Căn hộ, tòa 1/19 Liễu Giai Apt');
  assert.deepEqual(blogVisit(1, 'Renting in Hanoi'), ['Blog', 'Blog: Renting in Hanoi']);
  assert.deepEqual(listVisit({}), ['List', 'Danh sách căn hộ']); assert.equal(listVisit({ province: 'ha-noi' })[1], 'Danh sách căn hộ Hà Nội');
  assert.equal(listVisit({ province: 'ha-noi', alias: 'tay-ho-district', id: 1, district: 'tay-ho-district', label: 'Tay Ho District' })[1], 'Danh sách căn hộ Tây Hồ');
  assert.equal(listVisit({ province: 'ha-noi', alias: 'x', id: 1201, label: 'West Lake' })[1], 'Danh sách căn hộ khu Hồ Tây'); assert.equal(listVisit({ province: 'ha-noi', alias: 'x', id: 1310, label: 'Pool' })[1], 'Danh sách: Căn Hộ Có Bể Bơi & Gym');
  assert.equal(listVisit({ province: 'ha-noi', alias: 'pool', id: 5, label: 'Pool & Gym' })[1], 'Danh sách: Pool & Gym'); assert.equal(listVisit({ province: 'ha-noi', alias: 'pool' })[1], 'Danh sách: pool');
});
test('thuoc tinh trong trang: co khi bat, rong khi tat hoac trang khong ghi; ten la khong pha duoc HTML', () => {
  assert.equal(visitAttrs(['Other', 'Trang chủ'], false), ''); assert.equal(visitAttrs(undefined, true), '');
  assert.match(visitAttrs(['Other', 'Trang chủ'], true), /^ data-visit="Other\|Trang chủ" data-visit-js="\/assets\/js\/visit-log\.js\?v=[^"]+"$/);
  assert.ok(!/["<>]x/.test(visitAttrs(['Blog', 'a"x<b>'], true).slice(13, 40)));
});
test('ten tep va dia chi nhan khong co chu lam phan mem chan quang cao chan; tep trinh duyet khong giu ma quang cao, khong doc o nhap', () => {
  const js = fs.readFileSync(new URL('../public/js/visit-log.js', import.meta.url), 'utf8');
  for (const s of ['/js/visit-log.js', '/api/visit']) assert.ok(!/ads|track|analytics|visit_log/.test(s));
  assert.ok(!/q\.get\('(gclid|gbraid|wbraid)'\)/.test(js)); assert.ok(!/\.value\b|FormData|cookie/.test(js)); assert.ok(!/sessionStorage\./.test(js));
});
