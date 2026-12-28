// Bai co video (viec 69, 28/12/2026): ten khung video = ten bai; dong chu tro "Link: https://www.youtube.com/..." trung video o tren thi an.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanArticle } from '../src/html-clean.mjs';

const A = 'HG2Yy47cDYE', B = 'zrExnlbWHK4', TITLE = { title: 'Dọn phòng "tận tâm" & sạch' };
const frame = (id) => `<div class="videoEmbed"><iframe allowfullscreen src="https://www.youtube.com/embed/${id}"></iframe></div>`;
const line = (id, tail = '') => `<p>Link:&nbsp;<u>https://www.youtube.com/watch?v=${id}${tail}</u></p>`;
const out = (html, o = TITLE) => cleanArticle(html, o);

test('ten khung video theo ten bai, tu video thu hai them so; khong co ten thi giu "Video"', () => {
  const s = out(frame(A) + '<p>x</p>' + frame(B));
  assert.deepEqual([...s.matchAll(/<iframe[^>]* title="([^"]*)"/g)].map((m) => m[1]), ['Dọn phòng &quot;tận tâm&quot; &amp; sạch', 'Dọn phòng &quot;tận tâm&quot; &amp; sạch (2)']);
  assert.match(cleanArticle(frame(A)), / title="Video"/);
});

test('dong link trung video o tren: an, ke ca khi link kem tham so hoac khong co chu "Link"', () => {
  for (const x of [line(A), line(A, '&amp;t=5s'), `<p style="x">https://youtu.be/${A}</p>`, `<p>Video:  https://www.youtube.com/watch?v=${A}</p>`]) {
    const s = out(`<p>Đầu</p>${frame(A)}\n${x}\n<p>Cuối</p>`);
    assert.doesNotMatch(s, /watch\?v|youtu\.be/, x);
    assert.match(s, /<p>Đầu<\/p>[\s\S]*video-embed[\s\S]*<p>Cuối<\/p>/);
  }
});

test('giu: video khac, video nam o duoi, dong bam duoc, dong co chu khac, bai khong nhung video', () => {
  for (const x of [frame(A) + line(B), line(A) + frame(A), `${frame(A)}<p>Link: <a href="https://www.youtube.com/watch?v=${A}">https://www.youtube.com/watch?v=${A}</a></p>`,
    `${frame(A)}<p>Xem bản dài hơn ở https://www.youtube.com/watch?v=${A}</p>`, line(A)]) assert.match(out(x), /watch\?v=/, x);
});
