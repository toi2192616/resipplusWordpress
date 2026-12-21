// 21/12/2026: pham vi an cua trang chu de theo "apartmentTypeList" cua Admin, va sitemap.xml goc dang sitemapindex.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scopeFromReference } from '../src/finder-query.mjs';
import { asIndex } from '../src/sitemap.mjs';

test('apartmentTypeList "1" -> chi can dich vu; "2" -> chi chung cu; "1,2"/rong -> khong loc', () => {
  assert.equal(scopeFromReference({ apartmentTypeList: '1' }).type, 1);
  assert.equal(scopeFromReference({ apartmentTypeList: '2' }).type, 2);
  assert.equal(scopeFromReference({ apartmentTypeList: '1,2' }).type, undefined);
  assert.equal(scopeFromReference({ apartmentTypeList: null }).type, undefined);
  assert.equal(scopeFromReference({ apartment_type: 2, apartmentTypeList: '1' }).type, 2);
});

test('sitemap.xml goc: urlset liet ke file .xml -> sitemapindex; khac thi giu nguyen', () => {
  const xml = '<urlset><url><loc>https://x.vn/sitemaps/sitemap_a.xml</loc><lastmod>2026-12-15</lastmod><priority>1.0</priority></url></urlset>';
  const out = asIndex('index', xml);
  assert.match(out, /<sitemapindex /);
  assert.match(out, /<sitemap><loc>https:\/\/x\.vn\/sitemaps\/sitemap_a\.xml<\/loc><lastmod>2026-12-15<\/lastmod><\/sitemap>/);
  assert.equal(asIndex('pages', xml), xml);
  const page = '<urlset><url><loc>https://x.vn/vi</loc></url></urlset>';
  assert.equal(asIndex('index', page), page);
});
