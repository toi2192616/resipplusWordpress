// Muc luc bai viet + id co dinh cua bang gia (22/12/2026): tieu de trong bai Admin khong duoc trung id voi khoi cua trang. Chay: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { structureArticle } from '../src/html-clean.mjs';
import { rentId, RENT_ID, PAGE_IDS, priceTableHtml, bedRows } from '../src/price-table.mjs';
import { _setFx } from '../src/fx.mjs';

_setFx({ rate: 26170, date: '2026-12-01' });

test('id bang gia co dinh theo ngon ngu', () => {
  assert.deepEqual(RENT_ID, { vi: 'gia-thue', en: 'rent', ja: 'yachin' });
  assert.deepEqual(['vi', 'en', 'ja', 'xx'].map(rentId), ['gia-thue', 'rent', 'yachin', 'rent']);
  for (const id of ['gia-thue', 'rent', 'yachin', 'homes', 'viewing']) assert.ok(PAGE_IDS.includes(id), id);
  const h = priceTableHtml('vi', { id: rentId('vi'), heading: 'Giá thuê X theo số phòng ngủ', rows: bedRows([{ beds: 1, price: 900, area: 50 }, { beds: 2, price: 1400, area: 80 }]), updated: Date.UTC(2026, 11, 22) });
  assert.match(h, /^<section class="ptab" id="gia-thue" aria-labelledby="gia-thue-h">\s*<h2 id="gia-thue-h"/);
});

// Bai Vinhomes Metropolis that co tieu de "Tòa nhà", "Giá thuê" (22/12/2026).
const ARTICLE = '<h2>Tòa nhà</h2><p>a</p><h2>Giá thuê</h2><p>b</p><h2>Rent</h2><p>c</p><h2>Homes</h2><p>d</p><h2>Đi lại</h2><p>e</p>';

test('tieu de bai trung id cua trang -> doi sang id khac, muc luc tro dung id moi', () => {
  const free = structureArticle(ARTICLE, { lang: 'vi', base: 3 });
  assert.match(free.html, /<h3 id="gia-thue">Giá thuê<\/h3>/); // khong giu cho -> trung voi bang gia
  const r = structureArticle(ARTICLE, { lang: 'vi', base: 3, reserve: PAGE_IDS });
  assert.match(r.html, /<h3 id="toa-nha">Tòa nhà<\/h3>/);
  assert.match(r.html, /<h3 id="gia-thue-2">Giá thuê<\/h3>/);
  assert.match(r.html, /<h3 id="rent-2">Rent<\/h3>/);
  assert.match(r.html, /<h3 id="homes-2">Homes<\/h3>/);
  assert.doesNotMatch(r.html, /id="(gia-thue|rent|homes|viewing|yachin)"/);
  for (const id of ['toa-nha', 'gia-thue-2', 'rent-2', 'homes-2', 'di-lai']) assert.ok(r.toc.includes(`href="#${id}"`), id);
  assert.doesNotMatch(r.toc, /href="#gia-thue"/);
});

test('id Admin tu dat ma trung id cua trang cung bi doi; id khac giu nguyen', () => {
  const r = structureArticle('<h2 id="gia-thue" class="x">Bảng giá</h2><p>a</p><h2 id="vi-tri">Vị trí</h2><p>b</p>', { lang: 'vi', base: 3, reserve: PAGE_IDS });
  assert.match(r.html, /<h3 class="x" id="bang-gia">Bảng giá<\/h3>/);
  assert.match(r.html, /<h3 id="vi-tri">Vị trí<\/h3>/);
});

test('muc luc: co tu 2 tieu de cap cao nhat (bai 4 tieu de tro len luon co), moi muc nhay toi #id', () => {
  const four = structureArticle('<h2>Một</h2><p>a</p><h2>Hai</h2><p>b</p><h2>Ba</h2><p>c</p><h2>Bốn</h2><p>d</p>', { lang: 'vi', base: 3, reserve: PAGE_IDS });
  assert.match(four.toc, /^<nav class="toc" aria-labelledby="toc-h" data-toc><p class="toc__h" id="toc-h">Mục lục<\/p>/);
  assert.equal((four.toc.match(/<li><a href="#/g) || []).length, 4);
  assert.deepEqual([...four.toc.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]), [...four.html.matchAll(/<h3 id="([^"]+)"/g)].map((m) => m[1]));
  assert.equal(structureArticle('<h2>Một</h2><p>a</p>', { lang: 'vi', base: 3 }).toc, '');
  assert.match(structureArticle('<h2>One</h2><p>a</p><h2>Two</h2><p>b</p>', { lang: 'en' }).toc, />Contents</);
  assert.match(structureArticle('<h2>一</h2><p>a</p><h2>二</h2><p>b</p>', { lang: 'ja' }).toc, />目次</);
});

// 23/12/2026: muc luc gon cho bai blog - tu 4 tieu de cap cao nhat, chi cap do, dang <details>; khong doi trinh bay bai.
const BLOG = '<p><span style="color:#c00">Mở bài</span></p><h2>Một</h2><p>&bull; a</p><p>&bull; b</p><h3>Con của một</h3><p>x</p><h2>Hai</h2><p>b</p><h2>Ba</h2><p>c</p><h2>Bốn</h2><p>d</p>';
const BLOG_OPT = { lang: 'vi', base: null, tidy: false, tocMin: 4, tocDepth: 1, fold: 6, reserve: ['rel-h', 'areas-h'] };

test('bai blog: muc luc chi gom tieu de cap cao nhat, mo san khi <= 6 muc, moi muc tro toi id co that', () => {
  const r = structureArticle(BLOG, BLOG_OPT);
  assert.match(r.toc, /^<nav class="toc toc--fold" aria-label="Mục lục" data-toc><details open><summary class="toc__h">Mục lục<span class="toc__n">4<\/span><\/summary><ol class="toc__l">/);
  const links = [...r.toc.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(links, ['mot', 'hai', 'muc-4', 'bon']); // khong co "con-cua-mot"; tieu de qua ngan ("Ba") lay id theo so thu tu
  for (const id of links) assert.ok(r.html.includes(`<h2 id="${id}">`), id);
  assert.match(r.html, /<h3 id="con-cua-mot">Con của một<\/h3>/); // tieu de con van co id de link toi
});

test('bai blog: khong doi trinh bay (giu <span>, gach dau dong, cap tieu de)', () => {
  const r = structureArticle(BLOG, BLOG_OPT);
  assert.ok(r.html.includes('<span style="color:#c00">Mở bài</span>'));
  assert.ok(r.html.includes('<p>&bull; a</p><p>&bull; b</p>'));
  const h3top = structureArticle('<h3>A</h3><p>1</p><h3>B</h3><p>2</p><h3>C</h3><p>3</p><h3>D</h3><p>4</p>', BLOG_OPT);
  assert.match(h3top.html, /^<h3 id="muc-1">A<\/h3>/); // khong bi nang len h2
  assert.equal((h3top.toc.match(/<li>/g) || []).length, 4);
});

test('bai blog: duoi 4 tieu de khong co muc luc; tren 6 muc thi thu lai; bai da tu co link # thi khong them', () => {
  assert.equal(structureArticle('<h2>Một</h2><p>a</p><h2>Hai</h2><p>b</p><h2>Ba</h2><p>c</p>', BLOG_OPT).toc, '');
  const many = structureArticle(Array.from({ length: 9 }, (_, i) => `<h2>Mục số ${'abcdefghi'[i]}</h2><p>x</p>`).join(''), BLOG_OPT);
  assert.match(many.toc, /<details><summary class="toc__h">Mục lục<span class="toc__n">9<\/span>/);
  assert.equal((many.toc.match(/<li>/g) || []).length, 9);
  assert.equal(structureArticle('<p><a href="#x">nhảy</a></p>' + BLOG, BLOG_OPT).toc, '');
  assert.match(structureArticle(BLOG, { ...BLOG_OPT, lang: 'ja' }).toc, /aria-label="目次"/);
  assert.match(structureArticle(BLOG, { ...BLOG_OPT, lang: 'en' }).toc, /<summary class="toc__h">Contents</);
});

test('trang toa nha / khu vuc: mac dinh van nhu cu (nav mo san, 2 cap, go span, doi gach dau dong)', () => {
  const r = structureArticle(BLOG, { lang: 'vi', base: 3 });
  assert.match(r.toc, /^<nav class="toc" aria-labelledby="toc-h" data-toc><p class="toc__h" id="toc-h">Mục lục<\/p>/);
  assert.ok(r.toc.includes('href="#con-cua-mot"'));
  assert.ok(!r.html.includes('<span'));
  assert.ok(r.html.includes('<ul><li>a</li><li>b</li></ul>'));
  assert.match(r.html, /<h3 id="mot">Một<\/h3>/);
});
