// Viec 83 (30/12/2026): ghi luot xem trang va luot lien he -> /api/visit (src/visit-log.mjs) -> man "Do khach" cua Admin Resi.
// site.js tai tep nay 1 giay sau khi trang xong, chi tren web that; cac lan bam truoc do nam san trong ppVisit.q.
// Luu tren may khach (localStorage): ma ngau nhien, ma luot, ten mien gioi thieu, utm. Khong luu ma bam quang cao, khong luu gi ve nguoi.
(function () {
  'use strict';
  var V = window.ppVisit, B = document.body, KEY = 'pp-visit', IDLE = 18e5, now = Date.now;
  if (!V || V.on || navigator.webdriver) return;
  V.on = 1;
  var mem = null, seen = 0, last = {};
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = [], i; for (i = 0; i < 16; i++) b.push(Math.random() * 256 | 0);
    if (window.crypto && crypto.getRandomValues) b = [].slice.call(crypto.getRandomValues(new Uint8Array(16)));
    b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128;
    return b.map(function (x, n) { return (n === 4 || n === 6 || n === 8 || n === 10 ? '-' : '') + (x + 256).toString(16).slice(1); }).join('');
  }
  // Trinh duyet chan luu: ma tam cua trang (mem).
  function read() { try { return JSON.parse(localStorage.getItem(KEY)) || mem; } catch (e) { return mem; } }
  function write(x) { mem = x; try { localStorage.setItem(KEY, JSON.stringify(x)); } catch (e) { /* bi chan */ } return x; }

  // ---- Nguon cua lan mo trang nay. Trang truoc la chinh web minh = khach van dang di trong web, khong phai nguon.
  var q = new URLSearchParams(location.search), ref = (/^[a-z][a-z0-9+.-]*:\/\/([^\/?#:]+)/i.exec(document.referrer) || [])[1] || '';
  var bare = function (h) { return h.toLowerCase().replace(/^www\./, ''); }, inside = ref && bare(ref) === bare(location.hostname);
  var from = { ref: inside ? '' : bare(ref).slice(0, 80), us: q.get('utm_source') || '', um: q.get('utm_medium') || '', uc: q.get('utm_campaign') || '', ad: q.has('gclid') || q.has('gbraid') || q.has('wbraid') ? 1 : 0 };
  ['us', 'um', 'uc'].forEach(function (k) { from[k] = from[k].slice(0, 60); });
  var nav = (window.performance && performance.getEntriesByType && performance.getEntriesByType('navigation')[0] || {}).type;
  // Tai lai trang va nut quay lai van giu dia chi gioi thieu cu -> khong phai mot lan vao moi.
  var arrive = !inside && nav !== 'reload' && nav !== 'back_forward' && !!(from.ref || from.us || from.ad);
  /** Luot hien tai. Luot moi: nghi qua 30 phut, hoac vua vao lai tu noi khac. Khach chua roi web (trang van mo, bam link trong web) thi giu nguon cu. */
  function visit(fresh) {
    var x = read(), old = x && x.c && x.v ? x : null;
    if (old && !fresh && now() - old.t < IDLE && old.t <= now()) { old.t = now(); return write(old); }
    var keep = old && (inside || started), src = keep ? old : from;
    return write({ c: old ? old.c : uuid(), v: uuid(), t: now(), ref: src.ref, us: src.us, um: src.um, uc: src.uc, ad: src.ad });
  }
  var started = 0;
  visit(arrive); started = 1;

  var ua = navigator.userAgent, device = /iPad|Tablet|PlayBook|Silk/i.test(ua) || /Android/i.test(ua) && !/Mobi/i.test(ua) || /Macintosh/.test(ua) && navigator.maxTouchPoints > 1 ? 'Tablet'
    : /Mobi|iPhone|iPod|Android/i.test(ua) ? 'Mobile' : 'Desktop';
  function send(kinds) {
    var x = visit(), body = JSON.stringify({ k: kinds, c: x.c, v: x.v, p: V.p, n: B.getAttribute('data-visit'), l: B.getAttribute('data-lang'), ref: x.ref, us: x.us, um: x.um, uc: x.uc, ad: x.ad, d: device });
    try { if (navigator.sendBeacon && navigator.sendBeacon('/api/visit', body)) return; } catch (e) { /* thu cach duoi */ }
    try { fetch('/api/visit', { method: 'POST', body: body, keepalive: true }).catch(function () {}); } catch (e) { /* bo qua */ }
  }

  // ---- Xem trang: ghi o thao tac that dau tien, moi lan mo trang mot lan (30/12: bo cach "nhin 5 giay", khong tinh cuon dung mot minh; may tu dong
  // mo trang roi de yen hoac cuon bang ma). Chuot: hai lan o hai cho khac nhau, vi trinh duyet tu bao mot lan khi trang hien ra duoi con tro dung yen.
  var at = '', wait = 0, touched = now();
  function view() { if (!seen) { seen = 1; send(['View']); } }
  function act(e) {
    if (!e.isTrusted) return;
    if (e.type === 'mousemove') { var was = at; at = e.screenX + ',' + e.screenY; if (!was || was === at) return; }
    var a = !seen && e.target && e.target.closest && e.target.closest('a[href]');
    if (a && kind(a)) wait = wait || setTimeout(view, 700); // sap bam lien he: cho de View va lien he di chung mot goi
    else view();
    if (now() - touched > 6e4) { touched = now(); visit(); } // con dang doc thi luot chua nghi
  }
  ['mousemove', 'wheel', 'touchstart', 'keydown', 'mousedown', 'click'].forEach(function (t) { window.addEventListener(t, act, { capture: true, passive: true }); });
  // Quay lai trang con giu trong bo nho dem cua trinh duyet = mo lai trang mot lan nua, cho thao tac moi.
  window.addEventListener('pageshow', function (e) { if (e.persisted) { seen = 0; at = ''; clearTimeout(wait); wait = 0; } });

  // ---- Lien he. So trong bai viet hoac trang dia diem co the la cua benh vien, quan an: chi tinh khi trung mot so cua Property Plus o phan chung cua trang.
  var FOREIGN = '.prose,.el__info';
  function id(h) { var d = h.replace(/\D/g, ''); return d.length > 8 ? d.slice(-9) : h.toLowerCase().split('?')[0]; }
  function kind(a) {
    var h = a.href || '', k = /^tel:\s*\+?\d/i.test(h) ? 'Phone' : /^mailto:.+@/i.test(h) ? 'Email' : /^https?:\/\/([\w-]+\.)*zalo\.me\//i.test(h) ? 'Zalo'
      : /^https?:\/\/(([\w-]+\.)*line\.me|lin\.ee)\//i.test(h) ? 'Line' : /^https?:\/\/(www\.)?(m\.me|messenger\.com)\//i.test(h) ? 'Messenger' : '';
    if (!k || !a.closest(FOREIGN)) return k;
    return [].some.call(document.links, function (l) { return id(l.href) === id(h) && !l.closest(FOREIGN); }) ? k : '';
  }
  V.add = function (x) { // x: link khach vua bam, hoac 'Form'
    var k = x === 'Form' ? x : kind(x);
    if (!k || now() - (last[k] || 0) < 3000) return; // bam dup
    last[k] = now();
    var first = !seen; seen = 1; clearTimeout(wait);
    send(first ? ['View', k] : [k]);
  };
  V.q.splice(0).forEach(function (x) { V.add(x); }); // truoc view(): bam lien he ngay thi View va lien he di chung mot goi
  if (V.e) view();
})();
