// Bai viet goi bang id cua dong ban dich -> 301 ve bai goc dung ngon ngu (src/blog-rows.mjs). Chay: node --test   (khong goi API)
// Du lieu gia lap theo dung dang Blogs/GetDetail tra ve ngay 22/12/2026.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { translationTarget, isChildPost, noteChildPost, isTranslationRow, BLOG_AREAS, blogAreasHtml } from '../src/blog-rows.mjs';

const PARENTS = {
  109: { id: 109, idParent: null, lang: null, title: 'Phố Nhật ở Hà Nội', aliasVi: 'Top-3-khu-vuc-co-cong-dong-nguoi-Nhat-sinh-song-tai-Ha-Noi', aliasEn: 'top-3-areas-with-japanese-community-living-in-Hanoi', aliasJa: 'top-3-areas-with-japanese-community-living-in-Hanoi' },
  229: { id: 229, idParent: 0, lang: 'vi', title: 'Top 10 Nhà Hàng Nhật Bản', aliasVi: 'nha-hang-nhat-ban-o-ha-noi', aliasEn: 'Top-10-most-crowded-Japanese-restaurants-in-Hanoi', aliasJa: 'Top-10-most-crowded-Japanese-restaurants-in-Hanoi' },
  230: { id: 230, idParent: 0, lang: 'vi', title: 'Top 10 Nhà Hàng Hàn Quốc', aliasVi: 'nha-hang-han-quoc-o-ha-noi', aliasEn: 'Top-10-Korean-restaurants-in-Hanoi-attract-the-most-customers', aliasJa: 'Top-10-Korean-restaurants-in-Hanoi-attract-the-most-customers' },
  300: { id: 300, idParent: 0, title: 'Bài ẩn', aliasEn: 'hidden-post', isHienThi: false },
  301: { id: 301, idParent: 109, lang: 'en', title: 'Dòng con làm cha', aliasEn: 'child-as-parent' },
  302: { id: 302, idParent: 0, title: 'Chưa có alias tiếng Nhật', aliasVi: 'bai-302', aliasEn: 'post-302', aliasJa: null },
};
const calls = [];
const getParent = async (lang, id) => { calls.push(`${lang}/${id}`); return PARENTS[id] || null; };
const row = (id, idParent, lang, alias = 'x') => ({ id, idParent, lang, title: 'tiêu đề', alias, aliasVi: alias });

test('117 (ban tieng Nhat cua bai 109) -> /ja/...-109, mot buoc, alias lay tu bai goc', async () => {
  calls.length = 0;
  const r = await translationTarget(row(117, 109, 'ja', 'top-3-areas-with-japanese-community-living-in-Hanoi'), 117, getParent);
  assert.deepEqual(r, { redirect: '/ja/blog/top-3-areas-with-japanese-community-living-in-Hanoi-109' });
  assert.deepEqual(calls, ['ja/109']); // hoi bai goc dung ngon ngu cua dong con
  assert.equal(isChildPost(117), true); // sitemap_posts se bo URL co id nay
});

test('263 (en) -> /en/...-229; 265 (en) goi duoi /ja/ van ve /en/...-230', async () => {
  assert.deepEqual(await translationTarget(row(263, 229, 'en'), 263, getParent), { redirect: '/en/blog/Top-10-most-crowded-Japanese-restaurants-in-Hanoi-229' });
  assert.deepEqual(await translationTarget(row(265, 230, 'en'), 265, getParent), { redirect: '/en/blog/Top-10-Korean-restaurants-in-Hanoi-attract-the-most-customers-230' });
  assert.deepEqual(await translationTarget(row(266, 230, 'VI '), 266, getParent), { redirect: '/vi/blog/nha-hang-han-quoc-o-ha-noi-230' });
});

test('bai goc (idParent null / 0 / chinh no) khong bi dung toi', async () => {
  calls.length = 0;
  assert.equal(await translationTarget(PARENTS[109], 109, getParent), null);
  assert.equal(await translationTarget(PARENTS[229], 229, getParent), null);
  assert.equal(await translationTarget(row(50, 50, 'en'), 50, getParent), null);
  assert.equal(await translationTarget(row(51, '0', 'en'), 51, getParent), null);
  assert.deepEqual(calls, []);
  assert.equal(isChildPost(109), false);
});

test('ngon ngu la, bai goc khong co / an / la dong con / thieu alias -> 404', async () => {
  for (const d of [row(400, 109, 'ko'), row(401, 109, ''), row(402, 109, null), row(403, 999, 'en'), row(404, 300, 'en'), row(405, 301, 'en'), row(406, 302, 'ja')]) {
    assert.deepEqual(await translationTarget(d, d.id, getParent), { notFound: true }, JSON.stringify(d));
  }
});

test('API loi khi hoi bai goc -> bao tam ngung, khong 404 va khong 301 nham', async () => {
  assert.deepEqual(await translationTarget(row(500, 109, 'ja'), 500, async () => undefined), { unavailable: true });
  // API tra nham bai khac -> 404 chu khong chuyen huong toi bai sai
  assert.deepEqual(await translationTarget(row(501, 109, 'ja'), 501, async () => PARENTS[229]), { notFound: true });
});

test('danh sach bai viet: dong ban dich bi loc, bai goc (idParent null / 0) giu nguyen', () => {
  const list = [{ id: 283, idParent: null }, { id: 236, idParent: 0 }, { id: 117, idParent: 109, lang: 'ja' }, { id: 263, idParent: '229' }, { id: 50, idParent: 50 }, { id: 8 }];
  assert.deepEqual(list.filter((x) => !isTranslationRow(x)).map((x) => x.id), [283, 236, 50, 8]);
  assert.equal(isTranslationRow(null), false);
});

test('ghi nho id dong con: chi nhan so duong', () => {
  noteChildPost(0); noteChildPost(-5); noteChildPost('abc'); noteChildPost('777');
  assert.equal(isChildPost(0), false);
  assert.equal(isChildPost(777), true);
  assert.equal(isChildPost(undefined), false);
});

// 23/12/2026: khoi "Can ho cho thue theo khu" cuoi moi bai blog
test('bai blog: 4 link trang quan cung ngon ngu, co so can; bo link ve trang loc (noindex) va muc thieu ten', () => {
  assert.deepEqual(BLOG_AREAS, ['ba-dinh-district', 'tay-ho-district', 'cau-giay-district', 'nam-tu-liem-district']);
  const vi = blogAreasHtml('vi', [
    { name: 'Quận Ba Đình', href: '/vi/cho-thue-can-ho/ha-noi/quan-ba-dinh', n: 677 },
    { name: 'Quận Tây Hồ', href: '/vi/cho-thue-can-ho/ha-noi/quan-tay-ho', n: 1712 },
    { name: 'Quận Cầu Giấy', href: '/vi/cho-thue-can-ho?district=cau-giay-district', n: 227 },
    { name: '', href: '/vi/cho-thue-can-ho/ha-noi/nam-tu-liem', n: 86 },
  ]);
  assert.match(vi, /<h2 id="areas-h" class="art__areas-h">Căn hộ cho thuê theo khu<\/h2>/);
  assert.deepEqual([...vi.matchAll(/<a href="([^"]+)">([^<]+)(?:<small>([^<]*)<\/small>)?/g)].map((m) => [m[1], m[2], m[3]]),
    [['/vi/cho-thue-can-ho/ha-noi/quan-ba-dinh', 'Quận Ba Đình', '677 căn'], ['/vi/cho-thue-can-ho/ha-noi/quan-tay-ho', 'Quận Tây Hồ', '1.712 căn']]);
  const en = blogAreasHtml('en', [{ name: 'Tay Ho', href: '/en/rental-apartment/ha-noi/tay-ho-district', n: 1 }, { name: 'A & B', href: '/en/rental-apartment/ha-noi/x', n: 0 }]);
  assert.match(en, />Apartments for rent by district</);
  assert.match(en, />Tay Ho<small>1 home<\/small><\/a>/);
  assert.match(en, />A &amp; B<\/a>/); // chua co chi muc can -> khong ghi so
  assert.match(blogAreasHtml('ja', [{ name: 'タイホー区', href: '/ja/rental-apartment/ha-noi/tay-ho-district', n: 712 }]), /エリア別の賃貸アパート<\/h2>[\s\S]*タイホー区<small>712件<\/small>/);
  // viec 51: nut ca Ha Noi dau hang, co lop rieng; con moi nut nay (menu khong co quan) thi khong co khoi
  const all = { name: 'Căn hộ cho thuê Hà Nội', href: '/vi/cho-thue-can-ho/ha-noi', n: 2214, all: true };
  assert.match(blogAreasHtml('vi', [all, { name: 'Quận Tây Hồ', href: '/vi/cho-thue-can-ho/ha-noi/quan-tay-ho', n: 712 }]),
    /<ul class="art__areas-l"><li class="is-all"><a href="\/vi\/cho-thue-can-ho\/ha-noi">Căn hộ cho thuê Hà Nội<small>2\.214 căn<\/small><\/a><\/li><li><a href="[^"]+">Quận Tây Hồ</);
  assert.equal(blogAreasHtml('vi', [all]), '');
  assert.equal(blogAreasHtml('vi', []), '');
  assert.equal(blogAreasHtml('vi', [{ name: 'X', href: 'https://evil.example/x', n: 1 }, { name: 'Y', href: '//evil.example', n: 1 }]), '');
});
