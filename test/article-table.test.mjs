// Viec 39 (24/12/2026): bang tu 2 cot tro xuong khong bi ep rong 520px; chu dai trong bai tu xuong dong.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { cleanArticle } from '../src/html-clean.mjs';

const row = (n, tag = 'td') => `<tr>${`<${tag}>x</${tag}>`.repeat(n)}</tr>`;
const wraps = (html) => [...cleanArticle(html).matchAll(/<div class="(table-scroll[^"]*)"><table/g)].map((m) => m[1]);

test('bang 1, 2 cot co lop --fit; tu 3 cot thi khong', () => {
  assert.deepEqual(wraps(`<table>${row(2, 'th')}${row(2)}</table>`), ['table-scroll table-scroll--fit']);
  assert.deepEqual(wraps(`<table>${row(1)}</table>`), ['table-scroll table-scroll--fit']);
  assert.deepEqual(wraps(`<table>${row(3, 'th')}${row(3)}</table>`), ['table-scroll']);
  assert.deepEqual(wraps(`<table>${row(5)}</table>`), ['table-scroll']);
});

test('tinh ca colspan, lay hang nhieu cot nhat, moi bang xet rieng', () => {
  assert.deepEqual(wraps(`<table><tr><td colspan="4">x</td></tr></table>`), ['table-scroll']);
  assert.deepEqual(wraps(`<table><tr><th colspan='2'>x</th></tr>${row(2)}</table>`), ['table-scroll table-scroll--fit']);
  assert.deepEqual(wraps(`<table>${row(1)}${row(4)}</table><p>a</p><table><thead>${row(2, 'th')}</thead><tbody>${row(2)}</tbody></table>`), ['table-scroll', 'table-scroll table-scroll--fit']);
});

test('bang long nhau: bang ngoai giu khung rong, the div can bang', () => {
  const out = cleanArticle(`<table><tr><td><table>${row(2)}</table></td></tr></table>`);
  assert.match(out, /^<div class="table-scroll"><table/);
  assert.equal((out.match(/<div/g) || []).length, (out.match(/<\/div>/g) || []).length);
});

test('CSS: chu dai trong bai tu xuong dong, bang 2 cot bo muc toi thieu', () => {
  const css = (f) => fs.readFileSync(new URL(`../public/css/${f}`, import.meta.url), 'utf8');
  assert.match(css('site.css'), /\.prose \{[^}]*overflow-wrap: anywhere/);
  assert.match(css('pages.css'), /\.table-scroll--fit table \{ min-width: 0; \}/);
});
