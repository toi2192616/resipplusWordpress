// Nguon khach trong yeu cau tu van (src/lead-source.mjs + 3 form). Chay: node --test
// KHONG gui form that: ep che do chay thu (PP_LIVE_FORMS khac '1') truoc khi goi ham xu ly form.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanHost, cleanPath, cleanWord, leadSourceLine, withSource, SOURCE_MAX } from '../src/lead-source.mjs';

process.env.PP_LIVE_FORMS = '0';
const { default: advise } = await import('../src/advise.mjs');
const { default: svcForm } = await import('../src/svc-forms.mjs');

test('ten mien: chi nhan ten mien hop le, bo www / giao thuc / duong dan', () => {
  assert.equal(cleanHost('www.google.com'), 'google.com');
  assert.equal(cleanHost('https://WWW.Google.com.vn/search?q=x'), 'google.com.vn');
  assert.equal(cleanHost('l.facebook.com'), 'l.facebook.com');
  assert.equal(cleanHost('com.google.android.googlequicksearchbox'), 'com.google.android.googlequicksearchbox');
  for (const bad of ['', null, 'localhost', 'evil.com]\n[Nguồn: x', '<script>', 'a b.com', '-a.com', 'a..com', 'x'.repeat(90) + '.com', 'javascript:alert(1)']) assert.equal(cleanHost(bad), '', String(bad));
});

test('duong dan: cung site, bo query va ky tu la, giai ma chu co dau', () => {
  assert.equal(cleanPath('/vi/blog/Top-3-khu-vuc-109?utm_source=x#a'), '/vi/blog/Top-3-khu-vuc-109');
  assert.equal(cleanPath("/en/blog/Property-Plus's-Success-Stories-8"), "/en/blog/Property-Plus's-Success-Stories-8");
  assert.equal(cleanPath('/ja/blog/%E3%83%8F%E3%83%8E%E3%82%A4-12'), '/ja/blog/ハノイ-12');
  assert.equal(cleanPath('/vi/x]|[Quảng cáo: có\n<b>'), '/vi/xQuảngcáocób');
  assert.equal(cleanPath('/'), '/');
  for (const bad of ['', null, 'vi/blog', '//evil.com/x', '/\\evil.com', 'https://evil.com/x']) assert.equal(cleanPath(bad), '', String(bad));
  assert.equal([...cleanPath('/' + 'a'.repeat(500))].length, 120);
});

test('dong nguon: dung mau, co / khong quang cao, khong referrer thi ghi "go thang / khong ro"', () => {
  assert.equal(leadSourceLine({ ref: 'www.google.com', land: '/vi/blog/Top-3-khu-vuc-109', us: '', um: '', uc: '', ad: 0 }), '[Nguồn: google.com | Vào từ: /vi/blog/Top-3-khu-vuc-109 | Quảng cáo: không]');
  assert.equal(leadSourceLine({ ref: '', land: '/vi', ad: 0 }), '[Nguồn: gõ thẳng / không rõ | Vào từ: /vi | Quảng cáo: không]');
  assert.equal(leadSourceLine({ ref: 'google.com', land: '/en/rental-apartment/ha-noi', us: 'google', um: 'cpc', uc: 'tay ho 2br', ad: 1 }),
    '[Nguồn: google.com | Vào từ: /en/rental-apartment/ha-noi | Quảng cáo: có | UTM: google / cpc / tay ho 2br]');
  assert.equal(leadSourceLine({ ref: 'zalo.me', land: '/vi', us: 'zalo', ad: 0 }), '[Nguồn: zalo.me | Vào từ: /vi | Quảng cáo: không | UTM: zalo / - / -]');
  assert.equal(leadSourceLine({}), '[Nguồn: gõ thẳng / không rõ | Vào từ: không rõ | Quảng cáo: không]');
});

test('khong co du lieu nguon (trinh duyet chan luu tru, ban JS cu) -> khong ghi gi', () => {
  for (const x of [null, undefined, '', 'google.com', 5, [1, 2]]) assert.equal(leadSourceLine(x), '');
});

test('du lieu xau tu trinh duyet khong lot vao noi dung: khong xuong dong, khong the, khong ngoac, toi da 200 ky tu', () => {
  const line = leadSourceLine({ ref: 'evil.com"><script>', land: '/vi/<img src=x onerror=1>\n[Nguồn: giả]', us: 'a|b]\n[x', um: '<b>', uc: 'x'.repeat(300), ad: 'yes' });
  assert.doesNotMatch(line, /[<>\n\r"]/);
  assert.equal((line.match(/\[/g) || []).length, 1);
  assert.equal((line.match(/\]/g) || []).length, 1);
  assert.match(line, /^\[Nguồn: gõ thẳng \/ không rõ \| Vào từ: \/vi\/imgsrcxonerror1Nguồngiả \| Quảng cáo: không \| UTM: a b x \/ b \/ x+\]$/);
  const long = leadSourceLine({ ref: 'a'.repeat(60) + '.com', land: '/' + 'đ'.repeat(400), us: 'u'.repeat(60), um: 'm'.repeat(60), uc: 'c'.repeat(60), ad: 1 });
  assert.ok([...long].length <= SOURCE_MAX, String([...long].length));
  assert.match(long, /^\[Nguồn: a+\.com \| Vào từ: \/đ+… \| Quảng cáo: có \| UTM: /);
  assert.equal(cleanWord(' a\tb\n c '), 'a b c');
});

test('ghep vao noi dung: chu khach viet giu nguyen, tong khong vuot gioi han, thieu cho thi cat / bo phan nguon', () => {
  const line = '[Nguồn: google.com | Vào từ: /vi | Quảng cáo: không]';
  assert.equal(withSource('Tôi muốn xem căn 4702.', line), 'Tôi muốn xem căn 4702.\n' + line);
  assert.equal(withSource('', line), line);
  assert.equal(withSource('abc', ''), 'abc');
  const full = 'k'.repeat(1500);
  assert.equal(withSource(full, line), full); // het cho -> bo han dong nguon
  const near = 'k'.repeat(1460);
  const out = withSource(near, line);
  assert.equal(out.length, 1500);
  assert.ok(out.startsWith(near + '\n[Nguồn: google.com'));
  assert.ok(out.endsWith('…]'));
  assert.equal(withSource('k'.repeat(1490), line), 'k'.repeat(1490)); // con duoi 20 ky tu -> khong ghi dong cut
});

// ---- Ham xu ly form o che do chay thu: doc dong log DRY-RUN (khong co du lieu ca nhan) de biet noi dung se gui co dong nguon.
async function dry(fn) {
  const seen = [], orig = console.log;
  console.log = (...a) => { seen.push(a); };
  try { return { res: await fn(), log: seen.find((a) => /DRY-RUN/.test(String(a[0])))?.[1] }; } finally { console.log = orig; }
}
const BASE = { OwnerName: 'Khách Thử', OwnerEmail: 'thu@example.com', OwnerMobile: '0900000000' };
const SRC = { ref: 'www.google.com', land: '/vi/blog/Top-3-khu-vuc-109', us: '', um: '', uc: '', ad: 0 };
const LINE = '[Nguồn: google.com | Vào từ: /vi/blog/Top-3-khu-vuc-109 | Quảng cáo: không]';

test('form tu van (chay thu): them dong nguon vao cuoi noi dung; khong co LeadSource thi noi dung nhu cu', async () => {
  const a = await dry(() => advise({ lang: 'vi', body: JSON.stringify({ ...BASE, AdviseContent: 'Xin tư vấn căn 2 phòng ngủ.', FavoriteLink: 'https://propertyplus.com.vn/vi', LeadSource: SRC }) }));
  assert.equal(a.res.json.ok, true);
  assert.equal(a.res.json.dryRun, true);
  assert.equal(a.log.source, LINE);
  assert.equal(a.log.contentLen, 'Xin tư vấn căn 2 phòng ngủ.'.length + 1 + LINE.length);
  const b = await dry(() => advise({ lang: 'vi', body: JSON.stringify({ ...BASE, AdviseContent: 'Xin tư vấn.' }) }));
  assert.equal(b.log.source, '');
  assert.equal(b.log.contentLen, 'Xin tư vấn.'.length);
  const c = await dry(() => advise({ lang: 'en', body: JSON.stringify({ ...BASE, AdviseContent: 'x'.repeat(3000), LeadSource: SRC }) }));
  assert.equal(c.log.contentLen, 1500); // khong vuot gioi han
});

test('form dang ky dich vu va dang ky cho thue nha (chay thu): cung co dong nguon', async () => {
  const s = await dry(() => svcForm({ kind: 'service', lang: 'vi', body: JSON.stringify({ ...BASE, DongYDieuKhoan: true, ProjectName: 'Vinhomes Metropolis', LeadSource: { ...SRC, ad: 1 } }) }));
  assert.equal(s.res.json.dryRun, true);
  assert.equal(s.log.source, LINE.replace('Quảng cáo: không', 'Quảng cáo: có'));
  const o = await dry(() => svcForm({ kind: 'owner', lang: 'ja', body: JSON.stringify({ ...BASE, DongYDieuKhoan: true, Remarks: 'Nhà mới sơn lại.', LeadSource: SRC }) }));
  assert.equal(o.res.json.dryRun, true);
  assert.equal(o.log.source, LINE);
  assert.equal(o.log.remarksLen, 'Nhà mới sơn lại.'.length + 1 + LINE.length);
});
