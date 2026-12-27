// Viec 59 (27/12/2026): chu o ba trang dich vu va hai form theo cau tra loi cua Loi (cau 18). Ung dung chi dung noi bo -> khong nhac tren web;
// "2 gio" la trong gio lam viec; don phong dat rieng duoc; khach o toa ngoai cung dung duoc dich vu quan ly.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

globalThis.fetch = async (u) => new Response(JSON.stringify({ result: /ServiceType/.test(String(u)) ? [] : {} }), { status: 200, headers: { 'Content-Type': 'application/json' } });
const service = (await import('../src/pages/service.mjs')).default;
const { svcHref, SERVICES, OWNERS } = await import('../src/svc-data.mjs');

const LANGS = ['vi', 'en', 'ja'];
const plain = (h) => h.replace(/<[^>]+>/g, '\n').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const page = async (lang, kind, n) => (await service({ lang, params: { kind, seg: svcHref(lang, kind, n).split('/').pop() } })).html;
/** Cac buoc tren trang: [bieu tuong co hay khong, tieu de, cau]. */
const steps = (h) => [...h.matchAll(/<li class="steps__i">([\s\S]*?)<\/li>/g)].map((m) => plain(m[1]).split('\n').map((x) => x.trim()).filter(Boolean).slice(1));

const S1 = {
  vi: ['Dùng được ở mọi tòa nhà', 'Khách đang ở tòa nhà không do Property Plus vận hành cũng dùng được dịch vụ quản lý.', 'Đưa giải pháp và phương án xử lý trong 2 giờ, tính trong giờ làm việc'],
  en: ['Open to any building', 'You can use our management service even if you live in a building we do not operate.', 'We reply with a solution or a result within 2 hours during office hours'],
  ja: ['どの建物でもご利用可能', '当社が運営していない建物にお住まいのお客様も、管理サービスをご利用いただけます。', '営業時間内は、2時間以内に解決方法または結果をお伝えいたします。'],
};
const S2 = { vi: 'Bạn có thể đặt riêng dịch vụ dọn phòng, không cần dùng kèm dịch vụ khác.', en: 'You can book housekeeping on its own, without any other service.', ja: 'ハウスキーピングのみのお申込みも承っております。' };
const S3 = {
  vi: ['Tiếp nhận các vấn đề phát sinh tại căn hộ qua hotline.', 'Nhân viên kỹ thuật đến căn hộ kiểm tra và đưa ra phương án xử lý trong vòng 2 giờ, tính trong giờ làm việc (trừ trường hợp đặc biệt).'],
  en: ['Call our hotline to report any problem in the apartment.', 'A technician comes to the apartment, checks the problem and proposes a solution within 2 hours during office hours (except in special cases).'],
  ja: ['お部屋で問題が生じた際は、ホットラインにてご連絡を承ります。', '技術スタッフがお部屋にお伺いして状況を確認し、営業時間内は2時間以内に対応方法をご提案いたします（特別な場合を除きます）。'],
};
const H3 = { vi: ['Tiếp nhận thông tin', 'Kiểm tra và đưa phương án xử lý'], en: ['Receiving information', 'Check and give solution'], ja: ['ホットラインへ連絡', '問題確認と解決'] };
const FORM = { vi: 'Trong giờ làm việc, chuyên viên thường gọi lại trong vòng 2 giờ.', en: 'During office hours, a consultant usually calls back within 2 hours.', ja: '営業時間内は、通常2時間以内に担当者よりお電話を差し上げます。' };
const READY = { vi: 'Sẵn sàng 24/7', en: '24/7', ja: '24' };

for (const l of LANGS) {
  test(`${l}: trang quan ly, buoc 2 va buoc 4; van nam buoc, buoc 1 van la hotline 24/7`, async () => {
    const s = steps(await page(l, 'service', 1));
    assert.equal(s.length, 3 + 5);
    assert.ok(s[3].join(' ').includes(READY[l]), s[3].join(' '));
    assert.deepEqual(s[4], S1[l].slice(0, 2)); assert.equal(s[6][1], S1[l][2]);
  });
  test(`${l}: trang don phong, cau dat rieng nam ngay tren sau muc dau`, async () => {
    const h = await page(l, 'service', 2);
    assert.equal(h.split(S2[l]).length, 2); assert.ok(h.includes(`<p class="svc__lead">${S2[l]}</p><ol class="steps steps--3">`)); assert.equal(steps(h).length, 6 + 3);
  });
  test(`${l}: trang ky thuat, hai buoc xu ly su co; tieu de khong tu mang so vi buoc da co 01, 02`, async () => {
    const s = steps(await page(l, 'service', 3));
    assert.deepEqual(s.map((x) => x[1]), S3[l]); assert.deepEqual(s.map((x) => x[0]), H3[l]);
  });
  test(`${l}: hai form co dong nhac goi lai trong gio lam viec`, async () => {
    for (const [k, n] of [['service', 4], ['owner', 2]]) { const h = await page(l, k, n); assert.equal(h.split(`<p class="sform__hint">${FORM[l]}</p>`).length, 2, `${k}-${n}`); }
  });
  test(`${l}: khong trang dich vu, chu nha nao con nhac ung dung hay chua dich`, async () => {
    for (const [k, list] of [['service', SERVICES], ['owner', OWNERS]]) for (const { n } of list) {
      const h = await page(l, k, n), body = plain(h.slice(h.indexOf('<div class="svc__body">'), h.indexOf('</main>') > 0 ? h.indexOf('</main>') : undefined).replace(/<script[\s\S]*?<\/script>/g, '')), meta = [...h.matchAll(/<(?:title>|meta [^>]*content=")([^"<]*)/g)].map((m) => m[1]).join('\n');
      assert.doesNotMatch(body + meta, /ứng dụng|\bapps?\b|アプリ|02 tiếng|hai giờ/i, `${k}-${n}`);
      if (l !== 'vi') for (const x of [...S1.vi, S2.vi, ...S3.vi, FORM.vi]) assert.ok(!body.includes(x), `${k}-${n} chua dich: ${x}`);
    }
  });
}

test('tu dien: cau cu da bo, cau moi co ca trong cong cu sinh tu dien (chay lai khong mat chu)', () => {
  const d = JSON.parse(fs.readFileSync(new URL('../data/i18n-static.json', import.meta.url), 'utf8')), tool = fs.readFileSync(new URL('../tools/build-static-i18n.mjs', import.meta.url), 'utf8');
  assert.deepEqual(Object.keys(d.en), Object.keys(d.ja));
  for (const l of ['en', 'ja']) for (const v of Object.values(d[l])) assert.doesNotMatch(v, /^\d+[.．]/);
  for (const l of ['en', 'ja']) assert.doesNotMatch(JSON.stringify(d[l]), /ứng dụng|\bapp\b|mobile application|アプリ|02 tiếng|hai giờ|liên hệ ngay với bạn/i);
  for (const vi of [...S1.vi, S2.vi, ...S3.vi, FORM.vi]) assert.ok(tool.includes(`${JSON.stringify(vi)}, ${JSON.stringify(d.en[vi])}, ${JSON.stringify(d.ja[vi])}]`), vi);
});
