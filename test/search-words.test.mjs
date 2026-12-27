// O tim hieu tu khach hay go (viec 55, 27/12/2026): loai nha, so phong ngu, tien ich, cach viet khac cua khu / toa nha. Web that ben canh Admin gia. Chay: node --test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';
import { fold } from '../src/search.mjs';
import { KINDS, kindFinder } from '../src/search-words.mjs';

const D = { bd: ['ba-dinh-district', 'Ba Đình District'], th: ['tay-ho-district', 'Tây Hồ District'], hk: ['hoan-kiem-district', 'Hoàn Kiếm District'], ntl: ['nam-tu-liem-district', 'Nam Từ Liêm District'], btl: ['bac-tu-liem-district', 'Bắc Từ Liêm District'] };
const TOA = [
  [1, 'Vinhomes Metropolis', 'Số 29 Liễu Giai, Ba Đình, Hà Nội', 'bd', 3], [4, 'Vinhomes Nguyen Chi Thanh', 'Số 54A Nguyễn Chí Thanh, Đống Đa, Hà Nội', 'bd', 2], [35, 'Vinhomes Skylake', 'Phạm Hùng, Nam Từ Liêm, Hà Nội', 'ntl', 2],
  [15, 'Ciputra Apartment Hanoi', 'Nguyễn Hoàng Tôn, Tây Hồ, Hà Nội', 'th', 2], [331, 'Lake View Building', 'Số 72 Xuân Diệu, Tây Hồ, Hà Nội', 'th', 2], [80, 'Lotte The Residence Hanoi', 'Số 54 Liễu Giai, Ba Đình, Hà Nội', 'bd', 2],
  [700, 'Rose Serviced Apartment', 'Số 6 Kim Mã, Ba Đình, Hà Nội', 'bd', 6, 21.032, 105.81], [701, 'Trang An Serviced Apartment', 'Số 12 Hàng Gai, Hoàn Kiếm, Hà Nội', 'hk', 1], [702, '28 Tran Quang Dieu Apt', 'Số 28 Trần Quang Diệu, Hoàn Kiếm, Hà Nội', 'hk', 1],
  [703, 'Sammy Luxury Apt', 'Số 1 Văn Cao, Ba Đình, Hà Nội', 'bd', 1], [704, 'Elegant Studio', 'Số 1577 Yết Kiêu, Hoàn Kiếm, Hà Nội', 'hk', 1], [705, 'Song Hong House', 'Số 3 Cổ Nhuế, Bắc Từ Liêm, Hà Nội', 'btl', 1],
];
let unit = 5000; const items = [];
for (const [pid, project, addr, d, n, lat, lng] of TOA) for (let i = 0; i < n; i++) items.push({ id: unit++, pid, order: unit, project, building: 'BiMat1LDK', floor: '3', dslug: D[d][0], dname: D[d][1], price: 1000 + i, bed: 1 + (i % 4), area: 60, addr, lat, lng, href: `/en/rental-apartment/ha-noi/${D[d][0]}/toa/${unit}` });

let site;
const admin = (q, s) => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify({ result: /GetLogUrlSite/.test(q.url) ? [] : {} })); };
before(async () => {
  site = await testSite(admin, { PP_INDEX: '', PP_INDEX_TTL: '9999999' });
  fs.writeFileSync(path.join(site.data, 'building-directory.json'), JSON.stringify({ vi: [], en: [[9001, 'Sold Out Tower']], ja: [[1, 'メトロ ポリス ハノイ'], [15, 'シプチャー ハノイ'], [9001, 'ソールドアウト タワー']] }));
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: items.length, items, viFallback: {}, jaPath: { 1: 'rental-apartment/ha-noi/ba-dinh-district/toa-1' }, smPath: { vi: {}, en: {}, ja: {} } }));
  await site.start();
});
after(() => site?.close());
const api = async (q, l) => {
  const r = await site.get(`/api/search?lang=${l}&q=${encodeURIComponent(q)}`); assert.equal(r.status, 200, q); const j = JSON.parse(r.body);
  return { ...j, ids: [...j.html.matchAll(/class="qf__o" href="[^"]*?-(\d+)"/g)].map((m) => Number(m[1])), hrefs: [...j.html.matchAll(/qf__o--d" href="([^"]*)"/g)].map((m) => decodeURIComponent(m[1])), top: j.html.indexOf('qf__o--d') < j.html.indexOf('class="qf__o"') };
};
const last = (u) => u?.split('/').pop().replace(/^.*district=/, ''); // menu du phong khong co trang quan: dan sang trang tim, loc san quan

test('tu chi loai nha, so phong ngu, tien ich dan toi dung trang cua ngon ngu do', async () => {
  const W = {
    'serviced-apartment': { ja: 'サービスアパート|サービスアパートメント|サービス付き', en: 'serviced apartment|service apartment', vi: 'căn hộ dịch vụ|can ho dich vu' },
    condo: { ja: 'コンドミニアム|コンド|マンション', en: 'condo|condominium|Ｃｏｎｄｏ|condos', vi: 'chung cư|căn hộ chung cư' },
    'luxury-apartment': { ja: '高級|高級アパート', en: 'luxury|penthouse', vi: 'cao cấp|căn hộ cao cấp' },
    'cheap-apartments': { ja: '格安|安い', en: 'cheap|cheap apartment', vi: 'giá rẻ|căn hộ giá rẻ' },
    'studio-apartment-hanoi': { ja: 'スタジオ|ワンルーム|1K|1R', en: 'studio', vi: 'studio' },
    '1-bedroom-apartment-hanoi': { ja: '1ベッドルーム|１ベッドルーム|1LDK|１ＬＤＫ|1BR', en: '1 bedroom|1-bedroom|1br|one bedroom|1 bedroom apartment', vi: '1 phòng ngủ|1pn|1 PN' },
    '2-bedroom-apartment-hanoi': { ja: '2ベッドルーム|2LDK', en: '2 bedrooms|2br|two bedroom', vi: '2 phòng ngủ|2pn' },
    '3-bedroom-apartment-hanoi': { ja: '3ベッドルーム|3LDK', en: '3 bedroom|3br|three bedroom', vi: '3 phòng ngủ|3pn' },
    '4-bedroom-apartment-hanoi': { ja: '4ベッドルーム|4LDK', en: '4 bedroom|4br|four bedroom', vi: '4 phòng ngủ|4pn' },
    'gym-swimming-pool': { ja: 'プール|ジム', en: 'pool|gym|swimming pool', vi: 'bể bơi|phòng gym' },
    'lake-view': { ja: 'レイクビュー|湖', en: 'lake view|westlake view|west lake view', vi: 'view hồ' },
  };
  const VI = { 'serviced-apartment': 'can-ho-dich-vu', condo: 'can-ho-chung-cu', 'luxury-apartment': 'can-ho-cao-cap', 'cheap-apartments': 'can-ho-gia-re', 'studio-apartment-hanoi': 'studio', '1-bedroom-apartment-hanoi': '01-phong-ngu', '2-bedroom-apartment-hanoi': '2-phong-ngu', '3-bedroom-apartment-hanoi': '3-phong-ngu', '4-bedroom-apartment-hanoi': '04-phong-ngu', 'gym-swimming-pool': 'be-boi-gym', 'lake-view': 'view-ho' };
  for (const [page, by] of Object.entries(W)) for (const [l, list] of Object.entries(by)) for (const q of list.split('|')) {
    const a = await api(q, l); assert.equal(last(a.hrefs[0]), l === 'vi' ? VI[page] : page, `${l} ${q}`); assert.ok(a.hrefs[0].startsWith(`/${l}/`), q); assert.ok(a.hrefs.length <= 2, q);
  }
});

test('toa co chu do trong ten van hien, dong loai nha nam tren; go dung ten toa thi chi ra toa', async () => {
  let a = await api('serviced apartment', 'en'); assert.deepEqual(a.ids.sort(), [700, 701]); assert.ok(a.top); assert.match(a.html, /Apartment types/);
  a = await api('luxury', 'en'); assert.deepEqual(a.ids, [703]); assert.ok(a.top);
  a = await api('lake view', 'en'); assert.deepEqual(a.ids, [331]);
  for (const [q, id] of [['rose serviced apartment', 700], ['lake view building', 331], ['elegant studio', 704]]) { a = await api(q, 'en'); assert.deepEqual([a.ids, a.hrefs], [[id], []], q); }
  assert.deepEqual((await api('giá rẻ', 'vi')).ids, []); // "re" khong khop "Residence"
});

test('loai nha kem khu vuc hoac ten toa: mot dong loai nha, mot dong khu, toi da hai dong', async () => {
  for (const [l, q, h] of [['en', '2 bedroom ba dinh', ['2-bedroom-apartment-hanoi', 'ba-dinh-district']], ['ja', 'バディンのサービスアパート', ['serviced-apartment', 'ba-dinh-district']], ['vi', 'căn hộ 2 phòng ngủ ba đình', ['2-phong-ngu', 'ba-dinh-district']]]) assert.deepEqual((await api(q, l)).hrefs.map(last), h, q);
  const a = await api('2 bedroom lotte', 'en'); assert.deepEqual([a.ids, a.hrefs.map(last)], [[80], ['2-bedroom-apartment-hanoi']]);
});

test('cach viet khac cua quan, khu, toa nha', async () => {
  for (const [q, h] of [['バディン', 'ba-dinh-district'], ['ナムトゥーリエム', 'nam-tu-liem-district'], ['ミーディン', 'nam-tu-liem-district'], ['バクトゥーリエム', 'bac-tu-liem-district'], ['旧市街', 'hoan-kiem-district'], ['韓国人街', 'nam-tu-liem-district'], ['コリアンタウン', 'nam-tu-liem-district']]) assert.equal(last((await api(q, 'ja')).hrefs[0]), h, q);
  assert.equal(last((await api('korean town', 'en')).hrefs[0]), 'nam-tu-liem-district');
  for (const [q, same] of [['キムマー', 'キンマー'], ['チプトラ', 'シプチャ'], ['シプトラ', 'シプチャ']]) { const [a, b] = [await api(q, 'ja'), await api(same, 'ja')]; assert.deepEqual([a.hrefs, a.ids], [b.hrefs, b.ids], q); assert.ok(a.hrefs.length + a.ids.length, q); }
  assert.deepEqual((await api('ビンホームズ', 'ja')).ids.sort(), (await api('vinhomes', 'ja')).ids.sort()); assert.equal((await api('ビンホームズ', 'ja')).n, 3);
  for (const q of ['ビンホームズメトロポリス', 'ビンホームズ メトロポリス', 'ヴィンホームズ メトロポリス']) assert.deepEqual((await api(q, 'ja')).ids, [1], q);
});

test('so nha, so phong khong bi hieu nham thanh so phong ngu; so phong, ma can van khong tim duoc', async () => {
  for (const q of ['1577', '1 577', '11 bedroom', '5 bedroom', '21br', '5000', 'BiMat1LDK']) assert.deepEqual((await api(q, 'en')).hrefs, [], q);
  assert.deepEqual((await api('1577', 'en')).ids, [704]); // dung so nha
  let a = await api('28 tran quang dieu', 'en'); assert.deepEqual([a.ids, a.hrefs], [[702], []]);
  for (const q of ['5000', 'BiMat1LDK', '2br 5000']) assert.deepEqual((await api(q, 'en')).ids, [], q);
  a = await api('serviced apartment', 'en'); assert.doesNotMatch(a.html.replace(/href="[^"]*"/g, ''), /BiMat|5\d\d\d/);
  const f = kindFinder(fold); for (const q of ['3 ngu xa', 'リバプール', 'pooler', 'gymnasium', '2 brook', 'mai hac de', '湖畔']) assert.deepEqual(f.find(fold(q)).ids, [], q);
});

test('cau khong thay: khong noi la het can, tru khi go dung ten mot toa da het can', async () => {
  for (const [l, now, old] of [['vi', 'Không tìm thấy tòa nhà hoặc địa chỉ này', 'Chưa có căn trống ở tòa hoặc địa chỉ này'], ['en', 'We could not find that building or address', 'No homes are available at this building or address yet'], ['ja', '該当する建物・住所が見つかりませんでした', 'この建物・住所には現在空室がございません']]) {
    for (const [q, say, not] of [['zzzz', now, old], ['sold out tower', old, now]]) {
      const a = await api(q, l), p = (await site.get(`/${l}/buildings?q=${encodeURIComponent(q)}`)).body;
      assert.equal(a.say, say); assert.ok(a.html.includes(say) && !a.html.includes(not), `${l} ${q}`); assert.ok(p.includes(say) && !p.includes(not), `${l} ${q} trang`); assert.match(a.html, /#request"/);
    }
  }
});

test('trang /buildings?q= cung ket qua voi o goi y; moi ma trang deu co that trong menu', async () => {
  const p = (await site.get('/en/buildings?q=serviced%20apartment')).body.split('class="rs"')[1].split('</section>')[0];
  assert.ok(p.indexOf('/serviced-apartment') > 0 && p.indexOf('/serviced-apartment') < p.indexOf('Rose')); assert.match(p, /2 buildings match/);
  assert.match((await site.get('/ja/buildings?q=1LDK')).body, /「1LDK」の検索結果/);
  const m = JSON.parse(fs.readFileSync(path.join(site.data, 'menu-fallback.json'), 'utf8'));
  for (const l of ['vi', 'en', 'ja']) { const ids = [...m[l].apartmentLuxury, ...m[l].apartmentType].map((x) => x.id); for (const k of KINDS) assert.ok(ids.includes(k.id), `${l} ${k.id}`); }
});
