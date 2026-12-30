// Viec 83 (30/12/2026): phan trinh duyet. Chay dung public/js/visit-log.js va doan trong public/js/site.js trong mot trinh duyet gia:
// nhieu the dung chung localStorage, dong ho va hen gio dieu khien bang tay, khong mang. May chu: visit-log-server.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
process.env.PP_API = 'http://127.0.0.1:9';
const { rowsOf } = await import('../src/visit-log.mjs');

const read = (f) => fs.readFileSync(new URL(`../public/js/${f}`, import.meta.url), 'utf8');
const LOG = read('visit-log.js'), SITE = read('site.js');
const STUB = SITE.slice(SITE.indexOf('  // ---- Viec 83'), SITE.indexOf('  // ---- Do chuyen doi (12/12'));
const TRACK = SITE.slice(SITE.indexOf('  window.ppTrackConversion = '), SITE.indexOf('  // ---- Form dat lich'));
const MIN = 60_000, UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';

/** May cua mot khach: dong ho + localStorage dung chung cho moi the. blocked = trinh duyet chan luu. */
function phone({ blocked = false, ua = IPHONE, touch = 5 } = {}) {
  let now = Date.parse('2026-12-30T02:00:00Z'); const store = new Map(), sent = [], tabs = [];
  const box = { getItem: (k) => { if (blocked) throw new Error('chan'); return store.get(k) ?? null; }, setItem: (k, v) => { if (blocked) throw new Error('chan'); store.set(k, String(v)); } };
  const me = {
    sent, store, kinds: () => sent.map((x) => x.k.join('+')),
    /** Cho them ms: chay cac hen gio toi han, theo thu tu. */
    wait(ms) {
      const end = now + ms;
      for (;;) { const due = tabs.flatMap((t) => t.timers).filter((x) => x.at <= end).sort((a, b) => a.at - b.at)[0]; if (!due) break; now = Math.max(now, due.at); due.tab.timers = due.tab.timers.filter((x) => x !== due); due.f(); }
      now = end;
    },
    /** Mo mot trang o the moi (hoac cung the). stub = chi chay doan site.js, chua tai visit-log.js. */
    open(url, { ref = '', type = 'navigate', stub = false, visit = 'Unit|Tòa Thử', links = [], beacon = true } = {}) {
      const u = new URL(url, 'https://propertyplus.com.vn'), on = {}, tab = { timers: [], born: now };
      const add = (t, f) => { (on[t] ||= []).push(f); }, fire = (t, e = {}) => (on[t] || []).forEach((f) => f({ type: t, isTrusted: true, target: { closest: () => null }, ...e }));
      const doc = { referrer: ref, hidden: false, links: [], body: { getAttribute: (k) => ({ 'data-visit': visit, 'data-visit-js': visit && '/assets/js/visit-log.js?v=1', 'data-lang': 'vi', 'data-conv': tab.conv || null })[k] ?? null, appendChild() {} }, head: { appendChild: (s) => { tab.script = s; } }, createElement: () => ({ style: {}, setAttribute() {} }), addEventListener: add };
      const mk = ([href, foreign]) => ({ href, closest: (s) => (s === 'a[href]' ? doc.links.find((l) => l.href === href && l.f === foreign) : foreign && s.includes(foreign) ? {} : null), f: foreign });
      doc.links = links.map((x) => mk([].concat(x)));
      const win = { document: doc, location: { pathname: u.pathname, search: u.search, hostname: u.hostname, href: u.href }, localStorage: box, URLSearchParams, crypto: globalThis.crypto, addEventListener: add,
        navigator: { userAgent: ua, maxTouchPoints: touch, webdriver: false, sendBeacon: (to, b) => { if (!beacon) return false; assert.equal(to, '/api/visit'); sent.push(JSON.parse(b)); return true; } },
        fetch: (to, o) => { assert.ok(o.keepalive); sent.push(JSON.parse(o.body)); return Promise.resolve(); },
        performance: { now: () => now - tab.born, getEntriesByType: () => [{ type }] }, Date: { now: () => now },
        setTimeout: (f, ms = 0) => { const x = { at: now + ms, f, tab }; tab.timers.push(x); return x; }, clearTimeout: (x) => { tab.timers = tab.timers.filter((y) => y !== x); } };
      win.window = win; win.top = tab.frame ? {} : win; win.ppAfterLoad = (cb) => { tab.after = cb; };
      const run = (code) => vm.runInNewContext(code, win);
      Object.assign(tab, { win, doc, fire, load: () => { tab.after?.(); run(LOG); }, click: (i, e) => fire('click', { target: { closest: () => doc.links[i] }, ...e }), move: (x, y) => fire('mousemove', { screenX: x, screenY: y }) });
      tabs.push(tab); run(STUB); run(TRACK);
      if (!stub) { now += 1500; tab.load(); }
      return tab;
    },
  };
  return me;
}
const GESTURES = ['wheel', 'touchstart', 'keydown', 'mousedown', 'click'];
const src = (x) => [x.ref, x.us, x.um, x.uc, x.ad];

test('mo trang roi de yen: khong ghi, du bao lau; cuon bang ma, thao tac gia (khong isTrusted), con tro dung yen: khong ghi', () => {
  const p = phone(), a = p.open('/vi/a', { ref: 'https://www.google.com/', links: ['tel:+84856662566'] }); p.wait(10_000); assert.equal(p.sent.length, 0); p.wait(20 * MIN);
  a.fire('scroll'); a.fire('visibilitychange'); a.fire('pageshow', { persisted: false }); for (const t of GESTURES) a.fire(t, { isTrusted: false }); a.click(0, { isTrusted: false });
  a.move(300, 200); p.wait(3000); a.move(300, 200); a.move(300, 200); p.wait(MIN); assert.equal(p.sent.length, 0);
});
test('thao tac that dau tien thi ghi, moi lan mo mot lan: lan chuot, cham, phim, bam chuot, di chuot', () => {
  for (const t of GESTURES) { const p = phone(), a = p.open('/'); a.fire(t); assert.deepEqual(p.kinds(), ['View'], t); for (const x of GESTURES) a.fire(x); a.move(1, 1); a.move(2, 2); p.wait(MIN); assert.equal(p.sent.length, 1, t); }
  const p = phone(), a = p.open('/vi/a', { ref: 'https://www.google.com/' }); a.move(300, 200); assert.equal(p.sent.length, 0); a.move(301, 200); assert.deepEqual(p.kinds(), ['View']); a.move(400, 1); assert.equal(p.sent.length, 1);
  const x = p.sent[0]; assert.match(x.c, UUID); assert.match(x.v, UUID); assert.deepEqual([x.p, x.n, x.l, x.d], ['/vi/a', 'Unit|Tòa Thử', 'vi', 'Mobile']); assert.deepEqual(src(x), ['google.com', '', '', '', 0]);
});
test('thao tac truoc khi tep tai xong: that thi ghi, cuon hoac thao tac gia thi khong', () => {
  for (const t of GESTURES) { const p = phone(), a = p.open('/', { stub: true }); a.fire(t); assert.equal(p.sent.length, 0); a.load(); assert.deepEqual(p.kinds(), ['View'], t); }
  const p = phone(), a = p.open('/', { stub: true }); a.fire('scroll'); a.fire('wheel', { isTrusted: false }); a.load(); p.wait(MIN); assert.equal(p.sent.length, 0);
});
test('cham dung nut lien he ngay lan dau: View va lien he di chung mot goi; cham roi thoi thi van ghi View', () => {
  const p = phone(), a = p.open('/', { links: ['https://zalo.me/0865364866', '/vi/x'] }), at = (i) => ({ target: { closest: () => a.doc.links[i] } });
  a.fire('touchstart', at(0)); p.wait(90); a.fire('mousedown', at(0)); a.click(0); p.wait(MIN); assert.deepEqual(p.kinds(), ['View+Zalo']);
  const q = phone(), b = q.open('/', { links: ['https://zalo.me/0865364866'] }); b.fire('touchstart', { target: { closest: () => b.doc.links[0] } }); assert.equal(q.sent.length, 0); q.wait(800); assert.deepEqual(q.kinds(), ['View']); b.click(0); assert.deepEqual(q.kinds(), ['View', 'Zalo']);
});
test('the moi mo tu trong web giu dung luot va nguon (khong thanh "vao thang")', () => {
  const p = phone(); p.open('/en/list?utm_source=google&utm_medium=cpc&utm_campaign=Tay+Ho&gclid=Cj0KCQabc', { ref: 'https://www.google.com/' }).fire('wheel');
  p.open('/en/can-1', { ref: 'https://propertyplus.com.vn/en/list' }).fire('wheel'); p.open('/en/can-2').fire('wheel'); // the moi khong co trang gioi thieu
  assert.equal(new Set(p.sent.map((x) => x.v)).size, 1); assert.equal(new Set(p.sent.map((x) => x.c)).size, 1);
  for (const x of p.sent) assert.deepEqual(src(x), ['google.com', 'google', 'cpc', 'Tay Ho', 1]);
  assert.ok(!JSON.stringify([...p.store]).includes('Cj0KCQ')); assert.ok(!JSON.stringify(p.sent).includes('Cj0KCQ'));
});
test('luot moi: nghi qua 30 phut, vao lai tu ten mien khac, tu quang cao; cung mot khach', () => {
  const p = phone(); p.open('/', { ref: 'https://www.google.com/' }).fire('wheel'); p.wait(10 * MIN);
  p.open('/vi/a', { ref: 'https://chatgpt.com/' }).fire('wheel'); p.open('/vi/a?gbraid=x').fire('wheel'); p.wait(31 * MIN); p.open('/vi/b').fire('wheel');
  assert.deepEqual(p.sent.map(src), [['google.com', '', '', '', 0], ['chatgpt.com', '', '', '', 0], ['', '', '', '', 1], ['', '', '', '', 0]]);
  assert.equal(new Set(p.sent.map((x) => x.v)).size, 4); assert.equal(new Set(p.sent.map((x) => x.c)).size, 1);
});
test('ung dung Google tren Android: giu nguyen ten ung dung o o ref (Admin xep vao "Tim tren Google"), sang trang sau van giu', () => {
  const APP = 'com.google.android.googlequicksearchbox', p = phone(); p.open('/en/a', { ref: `android-app://${APP}/` }).fire('wheel'); p.open('/en/b', { ref: 'https://propertyplus.com.vn/en/a' }).fire('wheel');
  assert.deepEqual(p.sent.map((x) => x.ref), [APP, APP]); assert.equal(rowsOf(p.sent[0])[0].ref, APP); assert.equal(rowsOf(p.sent[1])[0].ref, APP);
});
test('tai lai trang, bam nut quay lai: van luot cu; www va khong www la mot web', () => {
  const p = phone(); p.open('/vi/a', { ref: 'https://www.google.com/' }).fire('wheel');
  for (const type of ['reload', 'back_forward']) p.open('/vi/a', { ref: 'https://www.google.com/', type }).fire('wheel');
  p.open('/vi/b', { ref: 'https://www.propertyplus.com.vn/' }).fire('wheel'); assert.equal(new Set(p.sent.map((x) => x.v)).size, 1); assert.equal(p.sent.at(-1).ref, 'google.com');
});
test('nghi lau roi bam lien he khi trang van mo, hoac bam tiep link trong web: luot moi, giu nguon cu', () => {
  const p = phone(), a = p.open('/vi/a', { ref: 'https://www.google.com/', links: ['tel:+84856662566'] }); a.fire('wheel'); p.wait(40 * MIN); a.click(0);
  assert.notEqual(p.sent[0].v, p.sent[1].v); assert.equal(p.sent[1].ref, 'google.com'); p.wait(40 * MIN);
  p.open('/vi/b', { ref: 'https://propertyplus.com.vn/vi/a' }).fire('wheel'); assert.equal(p.sent[2].ref, 'google.com'); assert.equal(new Set(p.sent.map((x) => x.v)).size, 3);
});
test('dang doc mot bai dai: con cuon thi luot chua nghi', () => {
  const p = phone(), a = p.open('/vi/a', { links: ['tel:+84856662566'] }); for (let i = 0; i < 5; i++) { a.fire('wheel'); p.wait(20 * MIN); } a.click(0); assert.equal(p.sent[0].v, p.sent[1].v);
});
test('bam lien he: dung loai nut; chua ghi View thi kem View; bam dup chi mot lan', () => {
  const L = ['tel:+84856662566', 'https://zalo.me/0865364866', 'https://line.me/ti/p/TAkfiXNubz', 'https://m.me/100076484342575', 'mailto:a@propertyplus.vn', '/vi/lien-he', 'https://facebook.com/x', 'tel:'];
  const p = phone(), a = p.open('/', { links: L }); L.slice(0, 5).forEach((_, i) => a.click(i)); assert.deepEqual(p.kinds(), ['View+Phone', 'Zalo', 'Line', 'Messenger', 'Email']);
  a.click(0); a.click(5); a.click(6); a.click(7); assert.equal(p.sent.length, 5); p.wait(4000); a.click(0); assert.equal(p.sent.length, 6); // View khong ghi lai
});
test('bam lien he khi tep chua tai xong: giu lai, tai xong thi gui mot goi', () => {
  const p = phone(), a = p.open('/', { stub: true, links: ['https://zalo.me/0865364866', '/vi/x'] }); a.click(0); a.click(1); assert.equal(p.sent.length, 0); a.load(); assert.deepEqual(p.kinds(), ['View+Zalo']);
});
test('so cua nguoi khac trong bai viet, trang dia diem: khong tinh; so cua Property Plus trong bai: van tinh', () => {
  const p = phone(), a = p.open('/', { links: ['tel:+84856662566', ['tel:02435771100', '.prose'], ['tel:0243.927.5568', '.el__info'], ['tel:0856662566', '.prose'], ['https://zalo.me/0900000001', '.prose']] });
  a.click(1); a.click(2); a.click(4); assert.deepEqual(p.kinds(), ['View']); a.click(3); assert.deepEqual(p.kinds(), ['View', 'Phone']);
});
test('form: ghi o cho goi ppTrackConversion, ke ca khi GTM tat', () => {
  const p = phone(), a = p.open('/'); a.fire('wheel'); a.win.ppTrackConversion(); assert.deepEqual(p.kinds(), ['View', 'Form']);
  // Ca ba form (tu van, dich vu, chu nha) chi goi ham nay khi gui that thanh cong.
  assert.match(SITE, /if \(j\.ok\) \{ f\.reset\(\); if \(!j\.dryRun\) window\.ppTrackConversion\(\); \}/); assert.match(read('service.js'), /if \(j\.ok\) \{.*if \(!j\.dryRun && window\.ppTrackConversion\) window\.ppTrackConversion\(\); \}/);
});
test('trinh duyet chan luu: van ghi, ma tam cua trang; beacon bi tu choi thi gui bang fetch', () => {
  const p = phone({ blocked: true }), a = p.open('/', { ref: 'https://www.google.com/', links: ['tel:+84856662566'] }); a.fire('wheel'); p.wait(5000); a.click(0);
  assert.equal(p.sent[0].c, p.sent[1].c); assert.equal(p.sent[0].v, p.sent[1].v); assert.match(p.sent[0].c, UUID); assert.equal(p.sent[1].ref, 'google.com');
  const b = phone(); b.open('/', { beacon: false }).fire('wheel'); assert.deepEqual(b.kinds(), ['View']);
});
test('du lieu luu hong hoac dong ho may bi chinh lui: bat dau luot moi, khong loi', () => {
  for (const bad of ['{', 'null', '5', '{}', '{"c":1}']) { const p = phone(); p.store.set('pp-visit', bad); p.open('/').fire('wheel'); assert.match(p.sent[0].v, UUID, bad); assert.match(p.sent[0].c, UUID); }
  const p = phone(); p.open('/').fire('wheel'); const x = JSON.parse(p.store.get('pp-visit')); x.t += 5 * 3600_000; p.store.set('pp-visit', JSON.stringify(x)); p.open('/vi').fire('wheel'); assert.equal(p.sent[0].c, p.sent[1].c); assert.notEqual(p.sent[0].v, p.sent[1].v);
});
test('quay lai trang con trong bo nho dem = mo lai mot lan nua, cho thao tac moi', () => {
  const p = phone(), a = p.open('/'); a.fire('wheel'); a.fire('pageshow', { persisted: false }); a.fire('wheel'); assert.equal(p.sent.length, 1); a.move(5, 5); a.fire('pageshow', { persisted: true }); p.wait(MIN); a.move(9, 9); assert.equal(p.sent.length, 1); a.fire('touchstart'); assert.deepEqual(p.kinds(), ['View', 'View']);
});
test('loai may; trang khong co san loai trang thi khong tai gi; may dieu khien tu dong thi khong ghi', () => {
  const d = (ua, touch) => { const p = phone({ ua, touch }); p.open('/').fire('wheel'); return p.sent[0].d; }, M = (x) => `Mozilla/5.0 (Linux; Android 14; ${x}) AppleWebKit/537.36 Chrome/131.0.0.0`;
  assert.equal(d('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0', 10), 'Desktop'); assert.equal(d(M('SM-S921B') + ' Mobile Safari/537.36', 5), 'Mobile'); assert.equal(d(M('SM-X710') + ' Safari/537.36', 5), 'Tablet');
  assert.equal(d('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/18.1 Safari/605.1.15', 5), 'Tablet'); assert.equal(d('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/18.1 Safari/605.1.15', 0), 'Desktop');
  const p = phone(), a = p.open('/', { stub: true, visit: null, links: ['tel:+84856662566'] }); assert.equal(a.after, undefined); assert.equal(a.win.ppVisit, undefined); a.win.ppTrackConversion();
  const q = phone(), b = q.open('/', { stub: true }); b.win.navigator.webdriver = true; b.load(); b.fire('wheel'); q.wait(MIN); assert.equal(q.sent.length, 0);
});
