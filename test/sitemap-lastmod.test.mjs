// lastmod trong sitemap khong cu hon ngay web moi len (23/12/2026). Chay: node --test   (khong goi API, khong ghi file)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SITE_RELAUNCH, liftMod, liftLastmod, newestDay, asIndex } from '../src/sitemap.mjs';

const url = (loc, mod) => `<url><loc>https://propertyplus.com.vn${loc}</loc>${mod === undefined ? '' : `<lastmod>${mod}</lastmod>`}<priority>0.80</priority></url>`;
const urlset = (...rows) => `<?xml version="1.0" encoding="utf-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${rows.join('')}</urlset>`;

test('moc la hang so co dinh, ngay 2026-12-16, co mui gio, cung dang voi lastmod cua Admin', () => {
  assert.equal(SITE_RELAUNCH, '2026-12-16T17:00:00+00:00');
  assert.match(SITE_RELAUNCH, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+00:00$/);
  assert.ok(Date.parse(SITE_RELAUNCH) < Date.now());
});

test('ngay cu hon moc -> nang len bang moc, giu dang (co gio / chi co ngay)', () => {
  assert.equal(liftMod('2026-11-27T17:36:38+00:00'), SITE_RELAUNCH);
  assert.equal(liftMod('2026-12-16T16:59:59+00:00'), SITE_RELAUNCH);
  assert.equal(liftMod('2022-04-20T12:00:15.897'), SITE_RELAUNCH);
  assert.equal(liftMod('0001-01-01T00:00:00'), SITE_RELAUNCH); // ngay rong cua .NET
  assert.equal(liftMod('2026-11-27'), '2026-12-16');
});

test('ngay moi hon hoac bang moc -> giu nguyen van', () => {
  for (const s of [SITE_RELAUNCH, '2026-12-21T14:58:07+00:00', '2026-12-21', '2026-12-17', '2026-12-16', '2027-01-05T08:00:00Z', '2026-12-17T00:00:00+07:00', '2026-12-17T00:00:01']) assert.equal(liftMod(s), s);
});

test('so theo mui gio, khong so theo chu', () => {
  assert.equal(liftMod('2026-12-17T03:00:00+14:00'), SITE_RELAUNCH); // = 16/12 13:00 UTC, truoc moc
  assert.equal(liftMod('2026-12-16T12:00:00-08:00'), '2026-12-16T12:00:00-08:00'); // = 16/12 20:00 UTC, sau moc
});

test('lastmod hong -> giu nguyen van', () => {
  for (const s of ['', ' ', 'hom qua', '27/11/2026', '2026-13-45', '2026-11-27 17:36', 'NaN-NaN-NaN']) assert.equal(liftMod(s), s);
  const xml = urlset(url('/vi/a', '27/11/2026'), url('/vi/b', ''));
  assert.equal(liftLastmod(xml), xml);
});

test('ca file: chi doi lastmod cu, URL khong co lastmod khong bi them, loc va priority giu nguyen', () => {
  const src = urlset(url('/vi/cu', '2026-11-27T17:36:38+00:00'), url('/vi/moi', '2026-12-21T14:58:07+00:00'), url('/vi/khong'), url('/vi/hong', 'xx'));
  assert.equal(liftLastmod(src), urlset(url('/vi/cu', SITE_RELAUNCH), url('/vi/moi', '2026-12-21T14:58:07+00:00'), url('/vi/khong'), url('/vi/hong', 'xx')));
});

test('goi lai nhieu lan ra cung ket qua', () => {
  const src = urlset(url('/vi/a', '2026-11-27T17:36:38+00:00'), url('/vi/b', '2026-11-27'), url('/vi/c'), url('/vi/d', '2026-12-21'));
  const once = liftLastmod(src);
  assert.equal(liftLastmod(src), once);
  assert.equal(liftLastmod(once), once);
});

test('newestDay: ngay moi nhat trong file con; bo qua lastmod hong; khong co -> rong', () => {
  assert.equal(newestDay(urlset(url('/a', '2026-12-16'), url('/b', '2026-12-21T14:58:07+00:00'), url('/c', '2099-99-99'), url('/d'))), '2026-12-21');
  assert.equal(newestDay(liftLastmod(urlset(url('/a', '2026-11-27T17:36:38+00:00'), url('/b', '2026-11-27T17:36:38+00:00')))), '2026-12-16');
  assert.equal(newestDay(urlset(url('/a'), url('/b', 'xx'))), '');
});

test('sitemap goc: file con da biet -> ngay moi nhat cua file do; chua biet -> ngay cua Admin da nang moc', () => {
  const child = (n, d) => url(`/sitemaps/sitemap_${n}.xml`, d);
  const src = liftLastmod(urlset(child('products', '2026-12-21'), child('posts', '2026-12-21'), child('quan', '2026-11-27'), child('type')));
  const out = asIndex('index', src, { products: '2026-12-16' });
  const mods = Object.fromEntries([...out.matchAll(/sitemap_(\w+)\.xml<\/loc>(?:<lastmod>([^<]*)<\/lastmod>)?/g)].map((m) => [m[1], m[2]]));
  assert.deepEqual(mods, { products: '2026-12-16', posts: '2026-12-21', quan: '2026-12-16', type: undefined });
  assert.equal(asIndex('index', src, { products: '2026-12-16' }), out);
  assert.match(out, /<sitemapindex /);
});
