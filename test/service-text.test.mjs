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
  vi: ['Tiếp nhận các vấn đề phát sinh tại căn hộ qua hotline.', 'Nhân viên kỹ thuật đến căn hộ kiểm tra và đưa ra phương án xử lý trong vòng 2 giờ, tính trong giờ làm việc.',
    'Hotline nghe máy 24/7. Việc không thể đợi đến sáng, như vỡ ống nước trên trần hay nước ngập vào nhà, chúng tôi sắp xếp nhân viên đến trong đêm. Các việc sửa chữa khác làm trong giờ làm việc.'],
  en: ['Call our hotline to report any problem in the apartment.', 'A technician comes to the apartment, checks the problem and proposes a solution within 2 hours during office hours.',
    'Our hotline answers 24/7. If it cannot wait until morning, such as a burst pipe in the ceiling or water flooding your home, we arrange for staff to come that night. Other repairs are done during office hours.'],
  ja: ['お部屋で問題が生じた際は、ホットラインにてご連絡を承ります。', '技術スタッフがお部屋にお伺いして状況を確認し、営業時間内は2時間以内に対応方法をご提案いたします。',
    'ホットラインは24時間承っております。天井の水道管の破裂や室内への浸水など、朝までお待ちいただけない緊急時には、夜間でもスタッフの訪問を手配いたします。その他の修理は営業時間内に対応いたします。'],
};
const H3 = { vi: ['Tiếp nhận thông tin', 'Kiểm tra và đưa phương án xử lý', 'Sự cố khẩn cấp ban đêm'], en: ['Receiving information', 'Check and give solution', 'Urgent problems at night'], ja: ['ホットラインへ連絡', '問題確認と解決', '夜間の緊急対応'] };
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
  test(`${l}: trang ky thuat, ba buoc xu ly su co (buoc 3: khan cap ban dem, viec 61); tieu de khong tu mang so vi buoc da co 01, 02, 03`, async () => {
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
  for (const vi of [...S1.vi, S2.vi, ...S3.vi, H3.vi[2], FORM.vi]) assert.ok(tool.includes(`${JSON.stringify(vi)}, ${JSON.stringify(d.en[vi])}, ${JSON.stringify(d.ja[vi])}]`), vi);
});

// Viec 61 (27/12/2026, Loi tra loi cau 67): ban dem co hotline nghe may, viec khan cap co nguoi den; sua thuong trong gio lam viec.
// Khong cho nao tren web ghi sua chua / bao tri / ho tro 24/7 nhu mot dich vu; "hotline 24/7" thi duoc.
test('khong noi nao trong ma nguon con hua sua chua 24/7', () => {
  const BAD = /(sửa chữa|bảo dưỡng|bảo trì|hỗ trợ)( và hỗ trợ)? 24\/7|24\/7 (repairs?|maintenance|support)|around the clock|24時間(サポート|体制|365日)|24時間[^。、「」']{0,6}(修理|メンテナンス)|chăm sóc khách hàng[^.'"\n]{0,60}24\/7|care team[^.'"\n]{0,60}24\/7|カスタマーサービス[^。'"\n]{0,30}24時間|(?<!ngoại )trừ trường hợp đặc biệt|except in special cases|特別な場合を除/i;
  for (const x of ['sửa chữa, bảo dưỡng 24/7 khi cần', 'bảo trì và hỗ trợ 24/7', 'TV, repairs and 24/7 support', '24時間365日の修理対応', '24時間体制で修理', 'Our customer care team helps in Japanese, English and Vietnamese, 24/7', 'カスタマーサービスが日本語・英語・ベトナム語で24時間対応']) assert.match(x, BAD);
  const root = new URL('../', import.meta.url), files = fs.readdirSync(new URL('src/', root), { recursive: true }).filter((f) => f.endsWith('.mjs')).map((f) => `src/${f.replace(/\\/g, '/')}`);
  assert.ok(files.length > 30 && files.includes('src/pages/home.mjs'));
  for (const f of [...files, 'data/i18n-static.json', 'tools/build-static-i18n.mjs']) {
    const m = BAD.exec(fs.readFileSync(new URL(f, root), 'utf8')); assert.equal(m && m[0], null, f);
  }
});

test('mo ta trang ky thuat: hotline 24/7, khan cap co nguoi den ca ban dem; du ngan cho ket qua tim', async () => {
  const want = { vi: [/hotline 24\/7/, /có người đến cả ban đêm/], en: [/24\/7 hotline/, /We come at night too/], ja: [/24時間ホットライン/, /夜間でもスタッフがお伺い/] };
  for (const l of LANGS) {
    const d = /<meta name="description" content="([^"]*)"/.exec(await page(l, 'service', 3))[1];
    for (const w of want[l]) assert.match(d, w);
    assert.ok([...d].length <= (l === 'ja' ? 90 : 160), `${l} ${[...d].length}`);
  }
});
