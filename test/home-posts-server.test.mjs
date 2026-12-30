// Viec 82 (30/12/2026): khoi "Living in Hanoi" o trang chu = sau bai moi nhat cua MOI chuyen muc (truoc do chi chuyen muc 14), khong co bai cho chu nha.
// Web that ben canh Admin gia, khong mo anh nao. Chay: node --test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { testSite } from '../tools/test-site.mjs';
import { paths } from '../src/i18n.mjs';

const LANGS = ['vi', 'en', 'ja'], NEW = [316, 313, 310, 307, 304, 301], OLD = [304, 301, 236, 235, 234, 233];
const post = (lang, id, o) => ({ id, alias: `bai-${lang}-${id}`, title: `Bai ${lang} ${id} | PROPERTY PLUS`, subTitle: `Mo ta ${id}`, img: `Files/New/anh-${id}.jpg`, idParent: null, ...o });
// Thu tu nhu Admin tra: xen giua co bai cho chu nha, dong ban dich, bai chua co dia chi, bai da chuyen huong
const all = (l) => [post(l, 316), post(l, 313, { subTitle: `Bai ${l} 313` }), post(l, 286), post(l, 310, { img: null }), post(l, 317, { idParent: 316 }), post(l, 307), post(l, 306, { alias: '' }), post(l, 305), post(l, 304), post(l, 301), post(l, 298)];
const cat14 = (l) => [post(l, 304), post(l, 301), post(l, 286), post(l, 236), post(l, 235), post(l, 234), post(l, 233), post(l, 232)];

let site, mode = 'ok', list = all, asked = [];
const admin = (q, s) => {
  const u = new URL(q.url, 'http://x'), lang = /^\/(vi|en|ja)\//.exec(u.pathname)?.[1];
  const J = (o) => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
  if (/sitemap/.test(u.pathname)) { s.writeHead(200, { 'Content-Type': 'text/xml' }); return s.end('<urlset></urlset>'); }
  if (/GetLogUrlSite/.test(u.pathname)) return J({ result: LANGS.map((l) => ({ alias: `/${l}/blog/bai-${l}-305-305`, aliasRedirect: `/${l}/blogs`, isActive: true })) });
  if (/ServiceType/.test(u.pathname)) return J({ result: [] });
  if (/Home\/GetIndex$/.test(u.pathname)) return J({ result: { khamPhaVietNamList: cat14(lang) } });
  if (/Blogs\/GetIndex$/.test(u.pathname)) {
    asked.push(`${lang} ${u.searchParams.get('catalogid') || ''} ${u.searchParams.get('page')}`);
    if (mode === 'loi') { s.writeHead(500); return s.end('x'); }
    if (mode === 'treo') return; // khong bao gio tra loi
    return J({ result: { listBlog: mode === 'rong' ? [] : list(lang), totalItem: 11, take: 16, listCatalog: [] } });
  }
  return J({ result: {} });
};
before(async () => { site = await testSite(admin, { PP_INDEX: '', PP_COPY_MB: '0' }); await site.start(); });
after(() => site?.close());

const fresh = async (m) => { await site.stop(); mode = m; list = all; asked = []; await site.start(); };
const block = (b) => /<section class="hsec paper hsec--blog"[\s\S]*?<\/section>/.exec(b)?.[0] || '';
const cards = (b) => [...block(b).matchAll(/<li class="(posts__i[^"]*)"><a href="([^"]+)">([\s\S]*?)<\/a><\/li>/g)].map((m) => ({ ph: / has-ph/.test(m[1]), href: m[2], id: Number(/-(\d+)$/.exec(m[2])[1]), img: /<img [^>]*>/.exec(m[3])?.[0] || '', title: /posts__t">([^<]*)</.exec(m[3])[1], sub: /posts__s">([^<]*)</.exec(m[3])?.[1] || '' }));
const home = async (l) => { const r = await site.get(paths(l).home); assert.equal(r.status, 200, l); return { ...r, c: cards(r.body), ids: cards(r.body).map((x) => x.id) }; };

test('ba thu tieng: sau bai moi nhat cua moi chuyen muc; khong co bai chu nha, dong ban dich, bai khong dia chi, bai da chuyen huong', async () => {
  for (const l of LANGS) {
    const { c, ids, body } = await home(l);
    assert.deepEqual(ids, NEW, l);
    assert.deepEqual(c.map((x) => x.href), NEW.map((id) => `/${l}/blog/bai-${l}-${id}-${id}`));
    assert.deepEqual(c.map((x) => x.title), NEW.map((id) => `Bai ${l} ${id}`)); // bo duoi ten thuong hieu
    assert.deepEqual(c.map((x) => x.ph), [true, true, true, false, false, false]);
    assert.deepEqual(c.map((x) => x.sub), ['Mo ta 316', '', 'Mo ta 310', '', '', '']); // mo ta trung tieu de thi bo
    for (const i of [0, 1]) { assert.match(c[i].img, new RegExp(`anh-${c[i].id}\\.jpg`)); assert.match(c[i].img, /loading="lazy"/); }
    assert.ok(c.slice(2).every((x) => !x.img)); // bai thu ba khong co anh: khong ra the <img> rong
    assert.match(block(body), new RegExp(`class="hsec__all" href="/${l}/blogs"`));
  }
  assert.deepEqual(asked.sort(), LANGS.map((l) => ` ${l}  1`.trim()).sort()); // moi thu tieng dung mot luot, chi trang dau
});
test('cung danh sach va cung thu tu voi trang /blogs, tru bai chu nha va bai da chuyen huong', async () => {
  for (const l of LANGS) {
    const b = (await site.get(`/${l}/blogs`)).body, ids = [...b.matchAll(/<(?:article class="bfeat"|li class="bcard")><a href="[^"]*-(\d+)"/g)].map((m) => Number(m[1]));
    assert.deepEqual(ids, [316, 313, 286, 310, 307, 304, 301, 298], l); // 286 van o trang /blogs; the cua 305 van con, link da doi san sang dia chi moi
    assert.deepEqual((await home(l)).ids, ids.filter((x) => x !== 286).slice(0, 6), l);
  }
  assert.equal(asked.length, 3); // /blogs va trang chu dung chung bo nho dem
});
test('co bai moi thi trang chu tu doi; Admin treo hoac loi sau do thi giu danh sach vua doc, khong phai doi', async () => {
  list = (l) => [post(l, 320), ...all(l)];
  await site.jump(11 * 60_000);
  assert.deepEqual((await home('en')).ids, [320, ...NEW.slice(0, 5)]);
  for (const m of ['treo', 'loi']) {
    mode = m; await site.jump(11 * 60_000);
    const r = await home('en');
    assert.deepEqual(r.ids, [320, ...NEW.slice(0, 5)], m); assert.ok(r.s < 1, `${m}: ${r.s} giay`);
  }
});
for (const [m, ten] of [['loi', 'Admin bao loi'], ['rong', 'Admin tra danh sach rong'], ['treo', 'Admin khong tra loi']]) {
  test(`${ten} ngay tu dau: hien danh sach cu cua Home/GetIndex, cung khong co bai chu nha`, async () => {
    await fresh(m);
    for (const l of LANGS) { const r = await home(l); assert.deepEqual(r.ids, OLD, l); assert.ok(r.s < 2, `${l}: ${r.s} giay`); }
    if (m === 'rong') { mode = 'ok'; await site.jump(11 * 60_000); assert.deepEqual((await home('ja')).ids, NEW); } // co lai thi tu ve danh sach moi
  });
}
