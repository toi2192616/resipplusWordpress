// 18/12/2026: fixHref dung ca cho link trong bai viet LAN cho URL cu sap tra 404 (server.mjs oldUrlTarget -> 301).
// Chi kiem cac truong hop khong can chi muc can ho / API (khong goi mang).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixHref } from '../src/link-fix.mjs';

const none = new Map();

test('"/en/blog" (khong co bai) -> danh sach blog', () => {
  assert.equal(fixHref('/en/blog', 'en', none), '/en/blogs');
  assert.equal(fixHref('/vi/blog', 'vi', none), '/vi/blogs');
});

test('"/vi/blogs/{alias}-{id}" kieu Angular -> "/vi/blog/{alias}-{id}"', () => {
  assert.equal(fixHref('/vi/blogs/Top-3-khu-vuc-co-dong-cong-dong-nguoi-Han-tai-Ha-Noi-106', 'vi', none),
    '/vi/blog/Top-3-khu-vuc-co-dong-cong-dong-nguoi-Han-tai-Ha-Noi-106');
});

test('URL da chuan / khong biet chac -> null (server van tra 404 nhu cu)', () => {
  assert.equal(fixHref('/en/blogs', 'en', none), null);
  assert.equal(fixHref('/en/about-us/null', 'en', none), null);
  assert.equal(fixHref('/en/rental-apartment/ha-noi/Top-apartments-for-rent-in-Nam-Tu-Liem-115', 'en', none), null);
});
