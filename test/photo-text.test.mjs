// Chu cua anh do bot viet san (viec 48, 25/12/2026): luat nhan / bo cua cong cu chep tep, khoa anh, dau chu Anh, tep dang dung trong data/.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { photoKey, checkOf, groupOf, photoTexts, photoTextStats } from '../src/photo-text.mjs';
import { build, pack, tellsRoom } from '../tools/photo-text.mjs';

test('khoa anh: bo thu muc, duoi, ban nho; nhom theo ma can cuoi ten tep, anh toa theo ma du an', () => {
  const k = '01-hibiki-580bf5-living-room-id7362';
  for (const p of [{ name: k + '.webp' }, { name: k + '_800x600.webp' }, { url: `https://x/Photos\\202612\\${k}.webp` }, `/a/${k}.JPG`]) assert.equal(photoKey(p), k);
  assert.equal(photoKey(null), ''); assert.equal(photoKey('01-Phòng-KHÁCH-ID9.WEBP'), '01-phòng-khách-id9'.normalize('NFC')); // ten viet hoa, co dau
  assert.deepEqual([groupOf(k), groupOf('grand-spring-suites-facilities-01', 328), groupOf('QUẬN BA ĐÌNH 2 bedroom - 02 (10)')], ['u7362', 'p328', '']);
  assert.equal(checkOf('A  sofa '), checkOf('A sofa')); assert.notEqual(checkOf('A sofa'), checkOf('A sofa.'));
});

test('so phong, ma can, ten thap: bo; so nha trong dia chi, so trong ten toa, so phong ngu: giu', () => {
  for (const s of ['Biển số 801 cạnh cửa căn hộ', 'Cửa căn hộ A1205 màu nâu', 'Lối vào phòng 302', 'Door number 801 beside the lift', 'Entrance to Unit B12', 'Apartment 1502 door', '801号室の玄関', 'Tòa B nhìn từ sân', 'Tower A at dusk', 'Cửa gỗ, 1204 ở bên phải', 'A棟の外観']) assert.ok(tellsRoom(s), s);
  for (const s of ['Căn hộ 2 phòng ngủ cho thuê tại Quận Tây Hồ.', 'Tòa tháp tại Số 54 Liễu Giai, Ba Đình, Hà Nội.', 'Mặt ngoài tại Số 302 Cầu Giấy, Hà Nội.', 'The facade at No. 302 Cau Giay, Hanoi.', 'バーディン区リウザイ通り54番地にあるタワーです。', 'ハノイ市カウザイ通り302番地の建物です。', 'Tòa tháp 25 tầng bên hồ', 'Living room with a 55-inch TV', 'Tòa tháp và con đường nhìn từ căn hộ.', '2ベッドルームの賃貸アパートです。',
    'Mặt tiền tại A15 ngõ 12/345 Kim Mã, Ba Đình, Hà Nội.', 'Mặt tiền tại 48B/678 Âu Cơ, Tây Hồ, Hà Nội.', 'Tòa nhà tại 1152 – 1154 Đường Láng, Đống Đa, Hà Nội.', 'ハノイ市バーディン区ブオイ通り456路地12番地の建物です。', 'ハノイ市カウザイ区ファムトゥアンタイ通り4番路地123番の外観です。',
    'ハノイ市タイホー区アウコー通り123路地45B番地。', '所在地はハノイ市カウザイ区スアン・トゥイ通り241番です。', 'ハノイ市バーディン区キムマー12/345/6にある建物の外観です。', 'ハノイ市Cau Giay地区、106 Hoang Quoc Vietにある建物です。']) assert.ok(!tellsRoom(s), s);
  assert.ok(!tellsRoom('Phòng khách 273 Tôn Đức Thắng Apt với sofa', '273 Tôn Đức Thắng Apt')); assert.ok(!tellsRoom('Living room at 273 Ton Duc Thang Apt', '273 Tôn Đức Thắng Apt'));
  assert.ok(tellsRoom('Living room at 273 Ton Duc Thang Apt, room 801', '273 Tôn Đức Thắng Apt'));
  const key = '01-251-bui-thi-xuan-apt-ab12cd-kitchen-id9'; // can da ngung: khong biet ten toa, ten tep van ghi
  assert.ok(!tellsRoom('Bếp tại 251 Bùi Thị Xuân Apt với bồn rửa', '', key)); assert.ok(tellsRoom('Bếp tại 252 Bùi Thị Xuân Apt với bồn rửa', '', key));
});

test('cong cu chep: thieu chu, khoa la, so phong thi bo khoi ca hai thu tieng; ten quan Nhat ve chuan web; hai toa trung ten tep tach rieng', () => {
  const f = (s) => [s, s + '.'], all = { vi: {}, en: {}, ja: {} };
  const put = (id, vi, en, ja) => { if (vi) all.vi[id] = vi; if (en) all.en[id] = en; if (ja) all.ja[id] = ja; };
  put('01-a-id5', f('Phòng  khách'), f('Living room'), ['リビング', 'タイホ区の賃貸アパートです。']);
  put('02-a-id5', f('Bếp'), f('Kitchen')); // thieu tieng Nhat
  put('03-a-id5', f('Bếp'), ['Kitchen', ' '], f('キッチン')); // thieu chu thich
  put('04-a-id5', f('Cửa vào'), f('Entrance'), ['玄関', '801号室の玄関です。']); // so phong chi co o mot thu tieng
  put('05-A-ID5', f('Biển số trên cửa'), ['Number 801 plaque', 'A door.'], ['番号札', 'シャワー区画です。']); // chi cau Anh o Admin co so phong: van nhan ban Viet, Nhat, nhung bao
  put('anh-la', f('Bếp'), f('Kitchen'), f('キッチン')); put('x/anh-la', f('Bếp'), f('Kitchen'), f('キッチン'));
  put('328/gs-01', f('Sảnh'), f('Lobby one'), f('ロビー')); put('552/gs-01', f('Bể bơi'), f('Pool'), ['プール', 'ナゾー区です。']);
  const r = build(all, () => '', new Set(['タイホー区']));
  assert.equal(r.kept, 4); assert.deepEqual(r.enRoom, ['05-A-ID5']);
  assert.deepEqual(r.dropped, { 'thieu chu': ['02-a-id5', '03-a-id5'], 'khong ro can / toa': ['anh-la', 'x/anh-la'], 'so phong, ma can, ten thap': ['04-a-id5'] });
  assert.deepEqual(r.groups.vi, { u5: { '01-a-id5': [checkOf('Living room'), 'Phòng khách', 'Phòng khách.'], '05-a-id5': [checkOf('Number 801 plaque'), 'Biển số trên cửa', 'Biển số trên cửa.'] }, p328: { 'gs-01': [checkOf('Lobby one'), 'Sảnh', 'Sảnh.'] }, p552: { 'gs-01': [checkOf('Pool'), 'Bể bơi', 'Bể bơi.'] } });
  assert.equal(r.groups.ja.u5['01-a-id5'][2], 'タイホー区の賃貸アパートです。'); assert.deepEqual(r.odd, ['ナゾー区']);
  const lines = zlib.brotliDecompressSync(pack(r.groups.vi, { built: '2026-12-25' })).toString().trim().split('\n').map((x) => x.split('\t'));
  assert.deepEqual(lines.map((x) => x[0]), ['info', 'u5', 'p328', 'p552']); assert.deepEqual(JSON.parse(lines[0][1]), { photos: 4, built: '2026-12-25' });
});

test('tep trong data/: doc duoc, moi thu tieng duoi 1 MB, cung so anh, khong lot so phong, tieng Viet hay ten quan kieu cu trong ban Nhat', () => {
  const s = photoTextStats(); assert.ok(s.vi > 0); assert.equal(s.vi, s.ja);
  for (const l of ['vi', 'ja']) {
    const buf = fs.readFileSync(new URL(`../data/photo-text.${l}.br`, import.meta.url)); assert.ok(buf.length < 1048576, l);
    let n = 0;
    for (const line of zlib.brotliDecompressSync(buf).toString().trim().split('\n').slice(1)) for (const [k, v] of Object.entries(JSON.parse(line.split('\t')[1]))) {
      n++; assert.equal(v.length, 3, k); assert.ok(v[1] && v[2], k); assert.doesNotMatch(v[1] + v[2], /\s{2}|undefined|biển số \d{3}|号室|[<>]/i, k);
      if (l === 'ja') assert.doesNotMatch(v[1] + v[2], /タイホ区|バディン区/, k);
    }
    assert.equal(n, s[l]);
  }
  assert.deepEqual(photoTexts('en', 80, [{ name: 'a.webp', alt: 'x' }]), [null]); assert.deepEqual(photoTexts('vi', 0, undefined), []);
});
