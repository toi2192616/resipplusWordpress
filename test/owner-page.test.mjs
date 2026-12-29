// Viec 79 (29/12/2026): chu trang chu nha nam o data/owner-page.json. Doi chu chi sua tep do; phep thu nay giu khuon, the HTML va link dung thu tieng.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

globalThis.fetch = async (u) => new Response(JSON.stringify({ result: /ServiceType/.test(String(u)) ? [] : {} }), { status: 200, headers: { 'Content-Type': 'application/json' } });
const service = (await import('../src/pages/service.mjs')).default;
const { svcHref, ownerPage } = await import('../src/svc-data.mjs');
const LANGS = ['vi', 'en', 'ja'], page = async (l) => (await service({ lang: l, params: { kind: 'owner', seg: svcHref(l, 'owner', 1).split('/').pop() } })).html;
const un = (s) => s.replace(/\u00a0/g, ' ').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');

test('tep chu trang chu nha: du ba thu tieng, dung khuon, chi the p / ul / li / a, link trong web dung thu tieng', () => {
  const d = JSON.parse(fs.readFileSync(new URL('../data/owner-page.json', import.meta.url), 'utf8'));
  assert.deepEqual(Object.keys(d).sort(), [...LANGS].sort());
  for (const l of LANGS) {
    const o = d[l];
    assert.deepEqual(Object.keys(o), ['title', 'h1', 'description', 'intro', 'qa', 'cta_h2', 'cta_p'], l);
    for (const [k, v] of Object.entries(o)) if (k !== 'qa') { assert.ok(v && v === v.trim(), `${l} ${k}`); assert.doesNotMatch(v, /[<>]|&\w+;/, `${l} ${k}: chu tron, khong HTML`); }
    assert.ok(o.qa.length >= 4 && o.qa.length <= 7, `${l} ${o.qa.length}`);
    assert.equal(/\//.test(o.h1), l === 'ja', `${l}: dau / chia cum chi dung cho H1 tieng Nhat`);
    for (const { q, a } of o.qa) {
      assert.ok(q.trim(), l); assert.doesNotMatch(q, /[<>]/);
      const tags = [...a.matchAll(/<[^>]*>/g)].map((m) => m[0]), open = [];
      for (const t of tags) {
        assert.match(t, /^<\/?(p|ul|li)>$|^<\/a>$|^<a href="[^"]+">$/, `${l}: ${t}`);
        const name = /\w+/.exec(t)[0]; if (t[1] === '/') assert.equal(open.pop(), name, `${l} the dong sai: ${q}`); else open.push(name);
      }
      assert.deepEqual(open, [], `${l} the chua dong: ${q}`);
      for (const [, h] of a.matchAll(/href="([^"]+)"/g)) assert.match(h, new RegExp(`^/${l}/[a-z0-9/-]+$`), h);
    }
  }
});

test('trang chu nha hien dung chu trong tep: tieu de, H1, doan mo, tung cau hoi danh so, danh sach co dau tich, khoi cuoi trang', async () => {
  for (const l of LANGS) {
    const h = await page(l), o = ownerPage(l), raw = un(h);
    assert.ok(raw.includes(`<title>${o.title}</title>`)); assert.ok(raw.includes(`<meta name="description" content="${o.description}"`));
    assert.ok(raw.includes(`>${o.h1.replaceAll('/', '<wbr>')}</h1>`), l); assert.ok(raw.includes(`<p class="phead__lead">${o.intro}</p>`), l);
    assert.deepEqual([...raw.matchAll(/<span class="qa__n num">(\d+)<\/span><div><h2 class="qa__q">([^<]*)<\/h2>/g)].map((m) => [m[1], m[2]]), o.qa.map(({ q }, i) => [String(i + 1).padStart(2, '0'), q]));
    assert.doesNotMatch((h.match(/<h1[^>]*>[^<]*(?:<wbr>[^<]*)*<\/h1>|<h2 class="qa__q">[^<]*/g) || []).join(), /Hà Nội|Property Plus/, 'ten rieng trong H1 va cau hoi phai dinh lien');
    const li = o.qa.reduce((n, { a }) => n + a.split('<li>').length - 1, 0);
    assert.equal((h.match(/<ul class="ticks">[\s\S]*?<\/ul>/g) || []).join('').split('<li><svg').length - 1, li, l);
    for (const { a } of o.qa) for (const [link] of a.matchAll(/<a href="[^"]+">[^<]+<\/a>/g)) assert.ok(raw.includes(link), link);
    assert.ok(raw.includes(`<h2 class="svc__h2">${o.cta_h2}</h2><p>${o.cta_p}</p><a class="btn btn--gold" href="${svcHref(l, 'owner', 2)}">`), l);
  }
});
