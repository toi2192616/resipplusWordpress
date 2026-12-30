// Dung chung moi trang: menu (dien thoai + mega), danh sach da luu (localStorage), form dat lich / tu van.
(function () {
  'use strict';
  document.documentElement.classList.add('js');
  // CSS khong chan hien thi (font tieu de tieng Nhat tu Google): tai voi media="print" roi bat len o day.
  document.querySelectorAll('link[data-async-css]').forEach(function (l) { l.media = 'all'; });
  // Anh the (can, toa...) tai loi -> con o nen cua khung "..__ph", dung nhu can chua co anh (viec 86, 30/12/2026). Mot cho cho moi trang, ca the
  // tao sau (can da luu, ban do). Anh da loi truoc khi tep nay chay: complete ma khong co be rong (bo qua anh hoan con o data-pp-src). Khong goi
  // them yeu cau nao. Bo anh cua trang can, trang toa: public/js/detail.js.
  (function () {
    function box(im) { return im.tagName === 'IMG' && im.parentNode && /__ph(\s|$)/.test(im.parentNode.className); }
    function bad(im) {
      if (box(im)) { im.style.visibility = 'hidden'; im.parentNode.classList.add('is-noimg'); return; }
      if (im.tagName !== 'IMG' || !im.parentNode || !im.closest('.el__list')) return;
      var s = document.createElement('span'); s.className = 'el__ph'; s.setAttribute('aria-hidden', 'true'); // o nen cua noi chua co anh
      im.parentNode.replaceChild(s, im);
    }
    document.addEventListener('error', function (e) { bad(e.target); }, true);
    document.addEventListener('load', function (e) { if (box(e.target)) { e.target.style.visibility = ''; e.target.parentNode.classList.remove('is-noimg'); } }, true);
    document.querySelectorAll('[class*="__ph"] > img, .el__list img').forEach(function (im) {
      if (im.complete && !im.naturalWidth && im.hasAttribute('src') && !im.hasAttribute('data-pp-src')) bad(im); // ca src="" (can chua co anh)
    });
  })();
  // Anh hoan (layout.mjs deferImgs): nap 1 giay sau "load" hoac ngay lan dau nguoi dung cuon/cham/bam phim; sau do trinh duyet
  // van tu tai luoi theo vi tri cuon (anh giu loading="lazy"). window.ppLoadImgs(el) nap ngay anh trong 1 vung (vd. mo popup).
  (function () {
    var done = 0;
    function ld(im) {
      var s = im.getAttribute('data-pp-srcset'); if (s) { im.srcset = s; im.removeAttribute('data-pp-srcset'); }
      im.src = im.getAttribute('data-pp-src'); im.removeAttribute('data-pp-src');
    }
    window.ppLoadImgs = function (root) { (root || document).querySelectorAll('img[data-pp-src]').forEach(ld); };
    // 12/12: viec khong can cho man hinh dau (vd. dom sang trang tri tren ban do trang chu) chay cung moc voi anh hoan:
    // 1 giay sau "load" hoac lan dau nguoi dung cuon/cham/bam phim. Chay truoc LCP thi Lighthouse tinh ca vao LCP.
    var later = [], fired = 0;
    window.ppAfterLoad = function (cb) { if (fired) cb(); else later.push(cb); };
    function fire() { if (fired) return; fired = 1; later.splice(0).forEach(function (cb) { try { cb(); } catch (x) { /* bo qua */ } }); }
    if (document.readyState === 'complete') setTimeout(fire, 1000);
    else window.addEventListener('load', function () { setTimeout(fire, 1000); }, { once: true });
    ['scroll', 'wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (t) { window.addEventListener(t, fire, { once: true, passive: true }); });
    function go() { if (done) return; done = 1; window.ppLoadImgs(document); }
    if (!document.querySelector('img[data-pp-src]')) return;
    if (document.readyState === 'complete') setTimeout(go, 1000);
    else window.addEventListener('load', function () { setTimeout(go, 1000); }, { once: true });
    ['scroll', 'wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (t) { window.addEventListener(t, go, { once: true, passive: true }); });
  })();
  // O tim ten toa nha / dia chi (viec 36, src/search.mjs): chi khi khach bam vao o moi tai js/search.js + css/search.css (goi y).
  // Nhan Enter hoac bam nut khi da go chu -> trang ket qua /buildings?q= ; chua go -> form chay nhu cu.
  document.addEventListener('focusin', function (e) {
    var root = e.target.matches && e.target.matches('[data-qf] input') && e.target.closest('[data-qf]');
    if (!root || root.hasAttribute('data-on')) return;
    root.setAttribute('data-on', '');
    var left = 2, ok = function () { if (!--left && window.ppSearch) window.ppSearch(root); };
    var c = document.createElement('link'); c.rel = 'stylesheet'; c.href = root.getAttribute('data-css'); c.onload = ok; document.head.appendChild(c);
    var j = document.createElement('script'); j.src = root.getAttribute('data-js'); j.onload = ok; document.head.appendChild(j);
    c.onerror = j.onerror = function () { root.removeAttribute('data-on'); }; // mang loi: lan bam sau thu lai
  });
  document.addEventListener('submit', function (e) {
    var root = e.target.querySelector && e.target.querySelector('[data-qf]'), v = root && root.querySelector('input').value.trim();
    if (!v) return;
    e.preventDefault(); e.stopImmediatePropagation();
    (window.ppGo || function (u) { location.href = u; })(root.getAttribute('data-list') + '?q=' + encodeURIComponent(v));
  }, true);
  // Ban do Google van phong o chan trang (13/12/2026): iframe ~500 KB chi gan khi chan trang cach man hinh ~300px, va khong som hon
  // moc ppAfterLoad (1 giay sau "load" / lan dau tuong tac) -> khong anh huong LCP. Khong JS: van con link mo Google Maps.
  (function () {
    // 13/12: moi khung [data-gmap] (chan trang + ban do vi tri trang Easy living), moi khung nap rieng khi toi gan.
    var boxes = [].slice.call(document.querySelectorAll('[data-gmap]'));
    if (!boxes.length || !('IntersectionObserver' in window)) return;
    window.ppAfterLoad(function () {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          var box = e.target;
          io.unobserve(box);
          var f = document.createElement('iframe');
          f.src = box.getAttribute('data-gmap'); f.title = box.getAttribute('data-gmap-title') || 'Google Maps'; f.loading = 'lazy';
          f.referrerPolicy = 'no-referrer-when-downgrade'; f.setAttribute('allowfullscreen', '');
          box.appendChild(f); box.classList.add('is-on');
        });
      }, { rootMargin: '300px 0px' });
      boxes.forEach(function (b) { io.observe(b); });
    });
  })();
  // Ban do nam duoi trang (layout map:'lazy', 9/12/2026 - giong theme WP pplusLoadWhenVisible): Leaflet + map-core.js (~150 KB)
  // va manh ban do chi tai khi khung ban do con cach man hinh ~400px. ppMapWhenNear(el, init) -> ham "now()" de tai ngay
  // (vd. bam nut tien ich truoc khi cuon toi ban do). Trang ban do o man hinh dau (map:true) da co san Leaflet -> init ngay.
  (function () {
    var urls = (document.body.getAttribute('data-map-js') || '').split(' ').filter(Boolean), wait = null;
    function libs(cb) {
      if (window.L && window.PPMap) return cb();
      if (!wait) {
        wait = [];
        var i = 0;
        (function next() {
          if (i >= urls.length) { var q = wait; wait = 'done'; q.forEach(function (f) { f(); }); return; }
          var s = document.createElement('script'); s.src = urls[i++]; s.onload = next;
          s.onerror = function () { wait = null; }; // loi mang: lan cuon/bam sau thu lai
          document.head.appendChild(s);
        })();
      }
      if (wait === 'done') cb(); else if (wait) wait.push(cb);
    }
    window.ppMapWhenNear = function (el, init) {
      var started = 0, io = null;
      function now(after) {
        libs(function () {
          if (!started) { started = 1; if (io) { io.disconnect(); io = null; } init(); }
          if (typeof after === 'function') after();
        });
      }
      if (!urls.length || !('IntersectionObserver' in window)) { now(); return now; }
      io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) now(); }, { rootMargin: '400px 0px' });
      io.observe(el);
      return now;
    };
  })();
  var lang = document.body.getAttribute('data-lang') || 'en';
  var T = function (vi, en, ja) { return lang === 'vi' ? vi : lang === 'ja' ? ja : en; };

  // ---- Menu
  var burger = document.querySelector('.hdr__burger');
  if (burger) burger.addEventListener('click', function () {
    var on = !document.body.classList.contains('nav-open');
    document.body.classList.toggle('nav-open', on);
    burger.setAttribute('aria-expanded', String(on));
    burger.setAttribute('aria-label', on ? T('Đóng menu', 'Close menu', 'メニューを閉じる') : T('Mở menu', 'Open menu', 'メニューを開く'));
  });
  document.querySelectorAll('.has-mega').forEach(function (li) {
    var btn = li.querySelector('.nav__caret');
    var hoverable = window.matchMedia('(hover: hover) and (min-width: 1025px)');
    var t = null;
    function set(on) { li.classList.toggle('is-open', on); btn.setAttribute('aria-expanded', String(on)); }
    btn.addEventListener('click', function () { set(!li.classList.contains('is-open')); });
    li.addEventListener('mouseenter', function () { if (hoverable.matches) { clearTimeout(t); set(true); } });
    li.addEventListener('mouseleave', function () { if (hoverable.matches) t = setTimeout(function () { set(false); }, 160); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && li.classList.contains('is-open')) { set(false); btn.focus(); } });
    document.addEventListener('click', function (e) { if (!li.contains(e.target) && hoverable.matches) set(false); });
  });

  // ---- Chuyen vien tu van: nut noi goc phai -> bang goi / email / chat
  var cc = document.querySelector('[data-cc]');
  if (cc) {
    var ccBtn = cc.querySelector('.cc__btn'), ccPanel = cc.querySelector('.cc__panel'), ccX = cc.querySelector('.cc__x');
    var ccTimer = null;
    var ccOpen = function (on) {
      clearTimeout(ccTimer);
      ccBtn.setAttribute('aria-expanded', String(on));
      if (on) {
        ccPanel.hidden = false;
        requestAnimationFrame(function () { requestAnimationFrame(function () { cc.classList.add('is-open'); }); });
        setTimeout(function () { ccX.focus({ preventScroll: true }); }, 60);
      } else {
        cc.classList.remove('is-open');
        ccTimer = setTimeout(function () { ccPanel.hidden = true; }, 260);
      }
    };
    ccBtn.addEventListener('click', function () { ccOpen(ccBtn.getAttribute('aria-expanded') !== 'true'); });
    ccX.addEventListener('click', function () { ccOpen(false); ccBtn.focus(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && cc.classList.contains('is-open')) { ccOpen(false); ccBtn.focus(); } });
    document.addEventListener('click', function (e) { if (cc.classList.contains('is-open') && !cc.contains(e.target)) ccOpen(false); });
    // Trong gio lam viec (gio Ha Noi, T2-T6 8:30-17:30): cham xanh "dang truc".
    var now = new Date(Date.now() + 7 * 3600e3), day = now.getUTCDay(), mins = now.getUTCHours() * 60 + now.getUTCMinutes();
    if (day >= 1 && day <= 5 && mins >= 510 && mins < 1050) {
      cc.classList.add('is-live');
      var st = cc.querySelector('[data-cc-status]');
      if (st) st.textContent = T('Đang trong giờ làm việc – gọi là có người nghe máy', 'We are in the office now – call and a person will answer', 'ただいま営業時間中です。お電話は担当者が直接お受けいたします');
    }
    // Trang chu tren dien thoai: an nut khi ban do dau trang dang chiem man hinh, hien sau khi cuon.
    if (document.body.classList.contains('pg-home')) {
      var away = function () { cc.classList.toggle('is-away', window.innerWidth <= 1024 && window.scrollY < window.innerHeight * 0.6); };
      away();
      window.addEventListener('scroll', away, { passive: true });
      window.addEventListener('resize', away);
    }
  }

  // ---- Danh sach da luu: id can ho trong localStorage (khong gui di dau)
  var KEY = 'pp-resi-saved';
  function saved() { try { return JSON.parse(localStorage.getItem(KEY) || '[]').filter(function (x) { return x > 0; }); } catch (e) { return []; } }
  function store(a) { try { localStorage.setItem(KEY, JSON.stringify(a.slice(0, 40))); } catch (e) { /* che do rieng tu */ } paint(); }
  function paint() {
    var a = saved();
    document.querySelectorAll('[data-fav-n]').forEach(function (el) { el.textContent = a.length; el.hidden = !a.length; });
    document.querySelectorAll('[data-save]').forEach(function (b) {
      var on = a.indexOf(Number(b.getAttribute('data-save'))) >= 0;
      b.setAttribute('aria-pressed', String(on));
      var l = b.querySelector('[data-save-label]');
      if (l) l.textContent = on ? T('Đã lưu', 'Saved', '保存済み') : T('Lưu căn này', 'Save', '保存する');
    });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-save]');
    if (!b) return;
    var id = Number(b.getAttribute('data-save')), a = saved(), i = a.indexOf(id);
    if (i >= 0) a.splice(i, 1); else a.unshift(id);
    store(a);
  });
  // 16/12/2026: web WordPress cu luu yeu thich o khoa 'listApartmentFavourite' ([{ IdFavourite, apartmentId, ... }], chia theo bo suu tap
  // 'ListFavourite'). Cung ten mien nen doc duoc -> chuyen 1 lan sang danh sach moi (gop, bo trung, giu thu tu); KHONG xoa khoa cu.
  (function migrateOld() {
    try {
      if (localStorage.getItem('pp-resi-saved-migrated')) return;
      localStorage.setItem('pp-resi-saved-migrated', '1');
      var old = JSON.parse(localStorage.getItem('listApartmentFavourite') || '[]');
      if (!Array.isArray(old) || !old.length) return;
      var a = saved();
      old.forEach(function (o) { var id = Number(o && o.apartmentId); if (id > 0 && a.indexOf(id) < 0) a.push(id); });
      localStorage.setItem(KEY, JSON.stringify(a.slice(0, 40)));
    } catch (e) { /* che do rieng tu / du lieu cu hong */ }
  })();
  window.PPSaved = { get: saved, set: store };
  paint();

  // ---- Nguon khach (22/12/2026): lan dau vao site trong phien, nho vao sessionStorage ten mien gioi thieu, trang vao dau tien (khong query),
  // utm_source/medium/campaign va CO / KHONG co ma nhap quang cao Google (khong luu ma). Khong cookie, khong gui di dau cho toi khi khach
  // gui form: khi do kem vao truong LeadSource, may chu kiem lai roi ghi 1 dong cuoi noi dung yeu cau (src/lead-source.mjs).
  (function () {
    try {
      if (sessionStorage.getItem('pp-src')) return;
      var q = new URLSearchParams(location.search), ref = '';
      try { var r = document.referrer ? new URL(document.referrer) : null; if (r && r.hostname && r.hostname !== location.hostname) ref = r.hostname; } catch (e) { /* referrer la */ }
      var pick = function (k) { return (q.get(k) || '').slice(0, 60); };
      sessionStorage.setItem('pp-src', JSON.stringify({ ref: ref.slice(0, 80), land: location.pathname.slice(0, 300), us: pick('utm_source'), um: pick('utm_medium'), uc: pick('utm_campaign'), ad: q.has('gclid') || q.has('gbraid') || q.has('wbraid') ? 1 : 0 }));
    } catch (e) { /* che do rieng tu / bi chan luu tru: khong ghi nguon */ }
  })();
  window.ppLeadSource = function () { try { return JSON.parse(sessionStorage.getItem('pp-src') || 'null'); } catch (e) { return null; } };

  // ---- Viec 83 (30/12/2026): ghi luot xem trang va luot lien he cho Admin. <body data-visit-js> chi co tren web that (src/visit-log.mjs).
  // js/visit-log.js tai sau khi trang xong 1 giay; link khach bam truoc luc do thi giu lai trong q,
  // e = da co thao tac that (isTrusted). Cuon khong tinh: ma cung cuon duoc.
  (function () {
    var js = document.body.getAttribute('data-visit-js'), v;
    if (!js || window.top !== window) return;
    v = window.ppVisit = { p: location.pathname, q: [], add: function (x) { v.q.push(x); } };
    document.addEventListener('click', function (e) { var a = e.isTrusted && e.target.closest && e.target.closest('a[href]'); if (a) v.add(a); }, true);
    ['wheel', 'touchstart', 'keydown', 'mousedown', 'click'].forEach(function (t) { window.addEventListener(t, function (e) { if (e.isTrusted) v.e = 1; }, { capture: true, passive: true }); });
    window.ppAfterLoad(function () { var s = document.createElement('script'); s.src = js; document.head.appendChild(s); });
  })();

  // ---- Do chuyen doi (12/12, port pplusTrackFormSuccess cua theme WP Resi): form gui THANH CONG -> nap an trang cam on
  // /Apartment/IssueLeaseApartmentSuccses trong iframe = 1 luot xem trang that cung site; GTM trong iframe ban su kien GA4 + chuyen doi
  // Google Ads theo trigger cu (khong phai sua GTM). <body data-conv> chi co khi GTM bat -> server test/local khong dem gia.
  // Chi goi khi form GUI THAT (j.ok && !j.dryRun): PP_LIVE_FORMS chua bat thi lead khong toi Admin -> khong dem chuyen doi Google Ads.
  window.ppTrackConversion = function () {
    try {
      if (window.ppVisit) window.ppVisit.add('Form'); // viec 83
      var u = document.body.getAttribute('data-conv');
      if (!u) return;
      var fr = document.createElement('iframe');
      fr.src = u; fr.title = ''; fr.setAttribute('aria-hidden', 'true'); fr.setAttribute('tabindex', '-1');
      fr.style.cssText = 'position:absolute;width:0;height:0;border:0;visibility:hidden';
      document.body.appendChild(fr);
      setTimeout(function () { if (fr.parentNode) fr.parentNode.removeChild(fr); }, 20000);
    } catch (e) { /* do dem khong duoc lam hong form */ }
  };

  // ---- Form dat lich / tu van -> /api/advise (server mac dinh chay thu, khong gui lead that)
  document.querySelectorAll('form[data-advise]').forEach(function (f) {
    var msg = f.querySelector('.vform__msg'), btn = f.querySelector('button[type="submit"]');
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var body = {}; new FormData(f).forEach(function (v, k) { body[k] = String(v); });
      // Link cho chuyen vien bam mo duoc: o an chi co duong dan (/en/contact) -> lay dia chi day du cua trang dang xem (giu ?pp=1, bo #).
      if (!/^https?:\/\//.test(body.FavoriteLink || '')) body.FavoriteLink = location.origin + location.pathname + location.search;
      body.LeadSource = window.ppLeadSource();
      f.querySelectorAll('[aria-invalid]').forEach(function (el) { el.removeAttribute('aria-invalid'); });
      btn.disabled = true; btn.classList.add('is-busy');
      fetch('/api/advise?lang=' + lang, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          msg.hidden = false; msg.textContent = (j.message || '') + (j.ok && j.dryRun ? T(' (Bản chạy thử: chưa gửi tới chuyên viên.)', ' (Test mode: not sent to a consultant.)', '（テスト版のため、担当者には送信されておりません。）') : '');
          msg.className = 'vform__msg ' + (j.ok ? 'is-ok' : 'is-err');
          if (j.ok) { f.reset(); if (!j.dryRun) window.ppTrackConversion(); }
          else if (j.field) { var el = f.querySelector('[name="' + j.field + '"]'); if (el) { el.setAttribute('aria-invalid', 'true'); el.focus(); } }
        })
        .catch(function () { msg.hidden = false; msg.className = 'vform__msg is-err'; msg.textContent = T('Chưa gửi được. Vui lòng thử lại hoặc gọi cho chúng tôi.', 'This did not send. Please try again or call us.', '送信できませんでした。再度お試しいただくか、お電話ください。'); })
        .then(function () { btn.disabled = false; btn.classList.remove('is-busy'); });
    });
  });

  // ---- Muc luc bai viet (8/12): neo nam trong bai dang dong (<details>) hoac dang thu gon (.clamp, detail.js)
  // -> mo ra truoc, de trinh duyet cuon dung toi tieu de (bam muc luc, link chia se co #neo, nut Back/Forward).
  var reveal = function (id) {
    var el = null;
    try { el = id && document.getElementById(decodeURIComponent(id)); } catch (e) { return null; }
    if (!el) return null;
    for (var p = el.parentElement; p; p = p.parentElement) {
      if (p.tagName === 'DETAILS' && !p.open) p.open = true;
      if (p.classList && p.classList.contains('is-clamped')) {
        var more = p.nextElementSibling;
        if (more && more.classList.contains('clamp-btn')) more.click(); else p.classList.remove('is-clamped');
      }
    }
    return el;
  };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (a && a.getAttribute('href').length > 1) reveal(a.getAttribute('href').slice(1)); // de trinh duyet tu cuon (hanh vi mac dinh)
  });
  var onHash = function () { var el = location.hash.length > 1 && reveal(location.hash.slice(1)); if (el) el.scrollIntoView(); };
  window.addEventListener('hashchange', onHash);
  // Lan tai dau: doi detail.js thu gon bai xong (script defer chay sau) roi moi mo + cuon.
  if (location.hash.length > 1) window.addEventListener('load', onHash);
})();
