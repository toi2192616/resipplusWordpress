// Email giu nguyen khi di qua Cloudflare (viec 62, 27/12/2026): moi trang co dung mot cap <!--email_off--> ... <!--/email_off-->, moi email
// trong than trang nam giua cap do. Web that ben canh Admin gia. Chay: node --test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';

const ON = '<!--email_off-->', OFF = '<!--/email_off-->', MAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const dir = (l) => `${l === 'vi' ? 'cho-thue-can-ho' : 'rental-apartment'}/ha-noi/${l === 'vi' ? 'quan-tay-ho' : 'tay-ho-district'}`;
const items = [{ id: 5000, pid: 2896, order: 1, project: 'Quang Khanh Apt', floor: '7', dslug: 'tay-ho-district', dname: 'Tây Hồ District', price: 1900, priceTo: 0, area: 80, beds: 2, baths: 1, type: 1, lat: 21.06, lng: 105.82, photo: '/p.webp', photoSmall: '/p-s.webp', href: `${dir('en')}/toa/5000`, addr: 'Số 6 Quảng Khánh' }];
const base = { projectId: 2896, projectName: 'Quang Khanh Apt', address: 'Số 6 Quảng Khánh, Tây Hồ, Hà Nội', districtName: 'Quận Tây Hồ', provinceName: 'Hà Nội', lat: 21.06, lng: 105.82 };
// Bai Admin co email, va co ca chu thich dong / mo cua Cloudflare: phai bi xoa, khong thi email phia sau lai bi thay.
const SAY = { vi: 'Bạn viết thư cho chúng tôi nhé', en: 'Please write to us', ja: 'メールにてご連絡くださいませ' }; // cau hoi, tra loi sai ngon ngu thi trang bo
const text = (m, l = 'vi') => `<p>${SAY[l]}: ${m}</p>${OFF}<p><a href="mailto:${m}">${m}</a></p>${ON}<p>${SAY[l]}</p>`;
const post = (id, l) => ({ id, title: `Bài ${id}`, alias: `bai-${id}`, aliasVi: `bai-${id}`, aliasEn: `bai-${id}`, aliasJa: `bai-${id}`, img: '/b.webp', content: text('bai@propertyplus.com.vn', l), subTitle: '' });
const line = (value, stringExtension1) => ({ value, stringExtension1 });
const admin = (q, s) => {
  const p = q.url, l = (/^\/(vi|en|ja)\//.exec(p) || [])[1] || 'en'; let result = {};
  if (/GetLogUrlSite/.test(p)) result = [];
  else if (/FooterInvoke/.test(p)) result = { company: { address: 'Hà Nội', email: 'chung@propertyplus.com.vn | care@propertyplus.com.vn', phone: '0865 364 866 | 0866 923 923' },
    phone: [line('Tiếng Việt - Anh', '0865 364 866'), line('Japanese', '0866 923 923')], email: [line('Tiếng Việt - Anh', 'enquiry@propertyplus.com.vn'), line('Japanese', 'nhat@propertyplus.com.vn')],
    listUser: [{ id: 38, title: 'Megumi', content: 'Tư vấn' }, { id: 4, title: 'Hoa', content: 'Tư vấn' }], myHistories: [] };
  else if (/Project\/Detail/i.test(p)) result = { projectDetail: { ...base, projectResiType: 1, photoList: [] }, questionList: [{ title: SAY[l], content: text('hoi@propertyplus.com.vn', l) }], dataSelected: { content: text('toa@propertyplus.com.vn', l) } };
  else if (/_GetDetail/.test(p)) result = { apartmentDetail: { ...base, apartmentId: 5000, apartmentType: 1, status: 1, webStatus: 1, price: 1900, bedRoomQty: 2, area: 80, floorNo: '7', photoList: [], projectDesc: text('can@propertyplus.com.vn', l) } };
  else if (/Blogs\/GetIndex/.test(p)) result = { listBlog: [post(1, l), post(56, l)], totalItem: 2, take: 16 };
  else if (/Blogs\/GetDetail/.test(p)) result = { data: post(56, l), listLQ: [post(1, l)] };
  s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify({ result }));
};

let site;
before(async () => {
  site = await testSite(admin, { PP_INDEX: '' });
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: 1, items, viFallback: { 2896: `${dir('vi')}/toa-2896/x` }, jaPath: {}, smPath: { vi: {}, en: {}, ja: {} } }));
  await site.start();
});
after(() => site?.close());
const open = async (p) => { const r = await site.get(p), to = r.h.get('location'); return to ? site.get(to) : r; };

test('trang chu, lien he, danh sach, blog, toa, can, 404: mot cap duy nhat, om het email, du ba ngon ngu', async () => {
  for (const l of ['vi', 'en', 'ja']) {
    const page = {
      home: [l === 'en' ? '/' : `/${l}`, 200], contact: [`/${l}/${l === 'vi' ? 'lien-he' : 'contact'}`, 200], list: [`/${l}/${dir(l).split('/').slice(0, 2).join('/')}`, 200],
      blog: [`/${l}/blog/bai-56-56`, 200, 'bai@'], toa: [`/${l}/${dir(l)}/toa-2896`, 200, 'toa@', 'hoi@'], can: [`/${l}/${dir(l)}/toa/5000`, 200, 'can@'], lost: [`/${l}/khong-co-trang-nay`, 404],
    };
    for (const [k, [url, status, ...need]] of Object.entries(page)) {
      const r = await open(url), at = `${l} ${k}`;
      assert.equal(r.status, status, at);
      assert.equal(r.body.split(ON).length, 2, at); assert.equal(r.body.split(OFF).length, 2, at);
      const a = r.body.indexOf(ON), z = r.body.indexOf(OFF), body = r.body.indexOf('<body');
      assert.ok(body > 0 && a > body && z > a, at);
      const inside = r.body.slice(a, z), rest = r.body.slice(body, a) + r.body.slice(z);
      assert.deepEqual(rest.match(MAIL), null, at); // ngoai cap (phan than): khong con email nao
      const seen = new Set(inside.match(MAIL)); assert.ok(seen.has('hoa.tran@propertyplus.com.vn'), at); // nut tu van noi co o moi trang
      for (const n of [...need, ...(k === 'contact' ? ['enquiry@', 'nhat@', 'care@'] : [])]) assert.ok(seen.has(`${n}propertyplus.com.vn`), `${at}: ${n}`);
      assert.match(rest, /<\/body>/, at); assert.ok(inside.includes('id="main"') && inside.includes('class="ftr') || k === 'list', at);
      for (const m of r.body.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) { assert.ok(m.index < body, at); assert.doesNotMatch(m[1], /email_off/); JSON.parse(m[1]); }
    }
  }
});

test('manh trang gui rieng (JSON): khong co email, Cloudflare chi sua text/html', async () => {
  const r = await site.get('/api/finder?lang=vi');
  assert.equal(r.status, 200); assert.match(r.h.get('content-type'), /^application\/json/); assert.doesNotMatch(r.body, MAIL); assert.doesNotMatch(r.body, /email_off/);
});
