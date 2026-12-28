// Tu bao Bing (viec 67, 28/12/2026): luat chon trang, gioi han, loi. Moi thu gia, khong goi mang. Ban chay that: indexnow-server.test.mjs. Chay: node --test
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createIndexNow, settings, readSitemap, isGoodPage, MAX_SEND, MAX_DAY } from '../src/indexnow.mjs';

const H = 'https://propertyplus.com.vn', KEY = '0123456789abcdef0123456789abcdef', HOUR = 3600_000;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'resi-indexnow-'));
after(() => fs.rmSync(dir, { recursive: true, force: true }));
const good = (p) => ({ status: 200, robots: '', html: `<link rel="canonical" href="${H}${p}"><meta name="robots" content="index, follow">` });
const xml = (rows) => `<urlset>${Object.entries(rows).map(([p, d]) => `<url><loc>${H}${p}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('')}</urlset>`;
let no = 0;
/** Web gia: maps = { tep: { duong dan: lastmod } }, pages = { duong dan: phan hoi } (thieu = trang tot). */
function web(maps) {
  const w = { maps, pages: {}, code: 200, t: Date.parse('2026-12-28T02:00:00Z'), sent: [], opened: [], logs: [], file: path.join(dir, `${++no}.json`), key: KEY };
  const say = (...a) => { w.logs.push(a.join(' ')); };
  w.boot = () => {
    w.app = createIndexNow({
      file: w.file, key: w.key, endpoint: 'gia', gap: 0, now: () => w.t, log: { log: say, warn: say },
      sitemap: async (p) => { const m = w.maps[/sitemap_(\w+)\.xml/.exec(p)[1]]; return m ? xml(m) : null; },
      open: async (p) => { w.opened.push(p); const r = w.pages[p]; if (r === 'loi') throw new Error('mang'); return r || good(p); },
      post: async (_, body) => { if (w.code === 'loi') throw new Error('mang'); w.sent.push(body); return w.code; },
    });
  };
  w.boot();
  /** Mot luot, roi dong ho sang gio sau. Tra cac duong dan vua gui. */
  w.run = async () => { const n = w.sent.length; await w.app.run(); w.t += HOUR; return w.sent.slice(n).flatMap((b) => b.urlList.map((u) => u.slice(H.length))); };
  return w;
}
const many = (n, d, pre = '/vi/x-') => Object.fromEntries(Array.from({ length: n }, (_, i) => [pre + i, d]));

test('cong tac: chi bat khi du dieu kien; ban thu, may lam viec, loikaka khong bao gio gui', () => {
  const env = { PP_INDEXNOW: '1', NODE_ENV: 'production', PP_INDEXNOW_KEY: KEY }, site = { origin: H, noindex: false };
  assert.deepEqual(settings(env, site), { on: true, why: '', key: KEY, endpoint: 'https://api.indexnow.org/indexnow' });
  for (const [e, s] of [[{ PP_INDEXNOW: '' }], [{ PP_INDEXNOW: 'true' }], [{ NODE_ENV: '' }], [{ PP_INDEXNOW_KEY: '' }], [{ PP_INDEXNOW_KEY: 'abc' }], [{ PP_INDEXNOW_KEY: `${KEY}0` }],
    [{}, { noindex: true }], [{}, { origin: 'https://loikaka.propertyplus.com.vn' }], [{}, { origin: 'http://localhost:3200' }], [{ PP_INDEXNOW_URL: 'https://vi-du.com/indexnow' }]]) {
    const c = settings({ ...env, ...e }, { ...site, ...s }); assert.equal(c.on, false, JSON.stringify([e, s])); assert.ok(c.why); assert.ok(!c.why.includes(KEY));
  }
  assert.equal(settings({ ...env, PP_INDEXNOW: '' }, site).key, KEY);          // tep xac nhan mo duoc truoc khi bat
  assert.equal(settings(env, { ...site, noindex: true }).key, '');              // ban thu khong co tep
});

test('doc so do: bo dia chi ten mien khac, giai ma &amp;, ma hoa chu Nhat', () => {
  assert.deepEqual(readSitemap(`<urlset><url><loc> ${H}/ja/blogs/東京 </loc></url><url><loc>${H}/vi/a?x=1&amp;y=2</loc><lastmod>2026-12-20</lastmod></url><url><loc>https://khac.vn/a</loc></url><url><loc>hong</loc></url></urlset>`),
    { '/ja/blogs/%E6%9D%B1%E4%BA%AC': '', '/vi/a?x=1&y=2': '2026-12-20' });
  assert.deepEqual(readSitemap(null), {});
});

test('trang dung chuan: 200, canonical la chinh no, khong noindex (the meta va header)', () => {
  assert.ok(isGoodPage('/vi/a', good('/vi/a')));
  assert.ok(isGoodPage('/ja/blogs/%E6%9D%B1%E4%BA%AC', good('/ja/blogs/東京')));
  assert.ok(!isGoodPage('/vi/a', good('/vi/b')));
  assert.ok(!isGoodPage('/vi/a', { ...good('/vi/a'), status: 404 }));
  assert.ok(!isGoodPage('/vi/a', { ...good('/vi/a'), robots: 'noindex, nofollow' }));
  assert.ok(!isGoodPage('/vi/a', { status: 200, html: good('/vi/a').html.replace('index, follow', 'noindex, follow') }));
  assert.ok(!isGoodPage('/vi/a', { status: 200, html: '<html>' }));
});

test('lan dau chi ghi moc; doi mot lastmod gui dung mot dia chi, mot lan; khoi dong lai khong gui lai', async () => {
  const w = web({ posts: { '/vi/a': '2026-12-20', '/vi/b': '2026-12-20' }, products: { '/en/t': '2026-12-20' } });
  assert.deepEqual(await w.run(), []); assert.deepEqual(w.opened, []);
  assert.deepEqual(await w.run(), []);
  w.maps.posts['/vi/b'] = '2026-12-28T09:00:00+07:00';
  assert.deepEqual(await w.run(), ['/vi/b']);
  assert.deepEqual(w.sent[0], { host: 'propertyplus.com.vn', key: KEY, keyLocation: `${H}/${KEY}.txt`, urlList: [`${H}/vi/b`] });
  assert.deepEqual(await w.run(), []); w.boot(); assert.deepEqual(await w.run(), []);
  assert.equal(w.app.stats().sentToday, 1); assert.equal(w.app.stats().lastCode, 200); assert.equal(w.app.stats().state, 'on');
  w.maps.posts['/vi/b'] = '2026-12-01'; assert.deepEqual(await w.run(), []);    // ngay lui lai: khong phai sua
  assert.doesNotMatch(w.logs.join() + JSON.stringify(w.app.stats()) + fs.readFileSync(w.file, 'utf8'), new RegExp(KEY));
});

test('them trang, trang can ho them / het; doi gia khong lam gi; tep so do moi thay lan dau chi ghi moc', async () => {
  const w = web({ posts: { '/vi/a': '2026-12-20' }, units_vi: { '/vi/can-1': '', '/vi/can-2': '' } });
  await w.run();
  w.maps.posts['/vi/moi'] = '2026-12-28'; w.maps.units_vi = { '/vi/can-2': '', '/vi/can-3': '' }; w.pages['/vi/can-1'] = { status: 301, html: '' };
  w.maps.units_en = { '/en/can-2': '' };
  assert.deepEqual((await w.run()).sort(), ['/vi/can-1', '/vi/can-3', '/vi/moi']);
  assert.deepEqual(await w.run(), []);
});

test('trang go: 301, 404, 410, noindex gui mot lan; con song thi khong gui; quay lai so do thi thoi', async () => {
  const w = web({ posts: { ...many(5, '2026-12-20'), '/vi/con': '2026-12-20' } }); await w.run();
  w.maps.posts = { '/vi/x-4': '2026-12-20' };
  Object.assign(w.pages, { '/vi/x-0': { status: 301 }, '/vi/x-1': { status: 404 }, '/vi/x-2': { status: 410 }, '/vi/x-3': { ...good('/vi/x-3'), robots: 'noindex' } });
  assert.deepEqual((await w.run()).sort(), ['/vi/x-0', '/vi/x-1', '/vi/x-2', '/vi/x-3']);
  assert.deepEqual(await w.run(), []);
  w.maps.posts['/vi/con'] = '2026-12-20'; assert.deepEqual(await w.run(), []); assert.equal(w.app.stats().waiting, 0);
  delete w.maps.posts['/vi/con']; await w.run(); w.pages['/vi/con'] = { status: 404 };
  const later = []; for (let i = 0; i < 26; i++) later.push(...await w.run());
  assert.deepEqual(later, ['/vi/con']);                                           // go that sau do: van bao
});

test('trang them ma khong dung chuan: thu ba luot roi thoi, sau do go cung khong bao; sua lai cho dung chuan thi bao', async () => {
  const w = web({ posts: { '/vi/a': '2026-12-20' } }); await w.run();
  w.maps.posts['/vi/an'] = '2026-12-28'; w.pages['/vi/an'] = good('/vi/a');
  for (let i = 0; i < 5; i++) assert.deepEqual(await w.run(), []);
  assert.equal(w.opened.length, 3);
  delete w.maps.posts['/vi/an']; w.pages['/vi/an'] = { status: 404 }; assert.deepEqual(await w.run(), []);
  w.maps.posts['/vi/an'] = '2026-12-29'; w.pages['/vi/an'] = good('/vi/an'); assert.deepEqual(await w.run(), ['/vi/an']);
});

test('gioi han: 100 dia chi mot luot, 300 mot ngay, phan du sang hom sau (gio Ha Noi)', async () => {
  const w = web({ units_vi: many(1000, '') }); await w.run();
  Object.assign(w.maps.units_vi, many(350, '', '/vi/moi-'));
  const n = []; for (let i = 0; i < 5; i++) n.push((await w.run()).length);
  assert.deepEqual(n, [MAX_SEND, MAX_SEND, MAX_SEND, 0, 0]); assert.equal(w.app.stats().sentToday, MAX_DAY); assert.equal(w.app.stats().waiting, 50);
  w.t = Date.parse('2026-12-28T16:59:00Z'); assert.equal((await w.run()).length, 0);  // 23:59 Ha Noi
  assert.equal((await w.run()).length, 50); assert.equal(w.app.stats().sentToday, 50);
  assert.equal(new Set(w.sent.flatMap((b) => b.urlList)).size, 350);
});

test('Admin ghi lai lastmod hang loat: chi ghi moc; so do bong thieu nhieu dong: khong coi la trang go', async () => {
  const w = web({ products: many(400, '2026-12-20') }); await w.run();
  w.maps.products = many(400, '2026-12-28'); assert.deepEqual(await w.run(), []); assert.deepEqual(w.opened, []);
  w.maps.products['/vi/x-7'] = '2026-12-29'; assert.deepEqual(await w.run(), ['/vi/x-7']);
  const all = w.maps.products; w.maps.products = many(100, '2026-12-28'); w.opened.length = 0;
  for (let i = 0; i < 5; i++) assert.deepEqual(await w.run(), []);
  assert.deepEqual(w.opened, []);
  w.maps.products = all; assert.deepEqual(await w.run(), []);                    // tai lai du: khong ai bi bao nham
  w.maps.products = many(100, '2026-12-28'); for (let i = 0; i < 26; i++) assert.deepEqual(await w.run(), []);
  w.maps.products['/vi/x-1'] = '2026-12-30'; assert.deepEqual(await w.run(), ['/vi/x-1']);   // thieu that ca ngay: moc moi, chay tiep binh thuong
});

test('so do khong tai duoc (Admin loi): giu moc cu, khong gui', async () => {
  const w = web({ posts: { '/vi/a': '2026-12-20' } }); await w.run();
  const m = w.maps.posts; w.maps.posts = null; assert.deepEqual(await w.run(), []); w.maps.posts = {}; assert.deepEqual(await w.run(), []);
  w.maps.posts = { ...m, '/vi/b': '2026-12-28' }; assert.deepEqual(await w.run(), ['/vi/b']);
});

test('trang dang loi 5xx: de luot sau; qua nam trang loi lien tiep thi dung luot do', async () => {
  const w = web({ posts: many(3, '2026-12-20') }); await w.run();
  Object.assign(w.maps.posts, many(20, '2026-12-28', '/vi/moi-')); for (let i = 0; i < 20; i++) w.pages[`/vi/moi-${i}`] = i % 2 ? 'loi' : { status: 503 };
  assert.deepEqual(await w.run(), []); assert.equal(w.opened.length, 5);
  w.pages = {}; assert.equal((await w.run()).length, 20);
});

test('429: nghi 24 gio roi gui lai; loi mang va 500: gio sau gui lai; khong mat dia chi nao', async () => {
  const w = web({ posts: { '/vi/a': '2026-12-20' } }); await w.run();
  w.maps.posts['/vi/b'] = '2026-12-28'; w.code = 'loi'; await w.run(); assert.equal(w.app.stats().lastCode, 0); assert.equal(w.app.stats().sentToday, 0);
  w.code = 500; await w.run(); w.code = 429; await w.run(); assert.equal(w.app.stats().state, 'paused'); assert.equal(w.logs.length, 1);
  w.code = 200; w.boot(); const n = w.sent.length; for (let i = 0; i < 22; i++) await w.run(); assert.equal(w.sent.length, n);
  await w.run(); assert.deepEqual(await w.run().then(() => w.sent.slice(n).flatMap((b) => b.urlList)), [`${H}/vi/b`]); assert.equal(w.app.stats().state, 'on');
});

test('403, 422: tu tat, mot dong nhat ky, khoi dong lai van tat; doi ma thi chay lai', async () => {
  for (const code of [403, 422]) {
    const w = web({ posts: { '/vi/a': '2026-12-20' } }); await w.run();
    w.maps.posts['/vi/b'] = '2026-12-28'; w.code = code; await w.run();
    w.code = 200; w.boot(); for (let i = 0; i < 30; i++) await w.run();
    assert.equal(w.sent.length, 1); assert.equal(w.logs.length, 1); assert.doesNotMatch(w.logs[0], new RegExp(w.key));
    assert.equal(w.app.stats().state, 'stopped'); assert.equal(w.app.stats().lastCode, code);
    w.key = KEY.replace('0', 'f'); w.boot(); assert.deepEqual(await w.run(), ['/vi/b']); assert.equal(w.app.stats().state, 'on');
  }
});

test('khong ghi duoc trang thai: khong gui (gui ma khong nho thi gui lai moi gio)', async () => {
  const w = web({ posts: { '/vi/a': '2026-12-20' } }); await w.run();
  w.maps.posts['/vi/b'] = '2026-12-28'; fs.mkdirSync(`${w.file}.tmp`);
  assert.deepEqual(await w.run(), []); assert.match(w.logs[0], /indexnow/);
  fs.rmdirSync(`${w.file}.tmp`); assert.deepEqual(await w.run(), ['/vi/b']);
});
