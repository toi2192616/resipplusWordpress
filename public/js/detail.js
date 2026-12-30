// Trang toa nha / can ho: hop xem anh (dialog, phim mui ten, vuot), ban do quanh nha (toa nha + tien ich, danh sach <-> diem),
// thu gon bai viet dai.
(function () {
  'use strict';
  var lang = document.body.getAttribute('data-lang') || 'en';
  var T = function (vi, en, ja) { return lang === 'vi' ? vi : lang === 'ja' ? ja : en; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var ICON = {
    close: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    prev: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>',
    next: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>',
  };

  /* ---------------- Hop xem anh */
  var gal = document.querySelector('[data-gallery]');
  if (gal) {
    var photos = JSON.parse((gal.querySelector('[data-gal-data]') || {}).textContent || '[]');
    var dlg = null, cur = 0, img, cap, n, opener = null, onScreen = null;

    /* Anh tai loi: bo khoi bo anh, don o, so "Xem n anh" va thu tu khi phong to theo so anh con lai; o lon lay anh ke tiep; het anh
       thi con o nen (viec 86, 30/12/2026). Chi biet anh loi khi trinh duyet tai no, khong goi them yeu cau de do. */
    var grid = gal.querySelector('.gal__grid'), vbase = gal.querySelector('.gal__vbase img'), baseP = vbase ? photos[0] : null;
    Array.prototype.forEach.call(grid.querySelectorAll('.gal__a'), function (a) { a.parentNode.ppP = photos[Number(a.getAttribute('data-i'))]; });
    function tile(p) {
      var li = document.createElement('li'); li.className = 'gal__i'; li.ppP = p;
      li.innerHTML = '<a class="gal__a"><img width="400" height="300" loading="lazy" decoding="async"></a>';
      li.firstChild.href = p.s; var im = li.querySelector('img'); im.alt = p.a || ''; im.src = p.s;
      return li;
    }
    function paint() {
      var video = grid.querySelector('.gal__i--video');
      var have = Array.prototype.slice.call(grid.querySelectorAll('.gal__i:not(.gal__i--video)'));
      var keep = photos.slice(0, video ? 4 : 5).map(function (p) { return have.filter(function (li) { return li.ppP === p; })[0] || tile(p); });
      have.forEach(function (li) { if (keep.indexOf(li) < 0) li.remove(); });
      keep.forEach(function (li, i) {
        if (!li.parentNode) grid.appendChild(li);
        var a = li.querySelector('.gal__a'), im = a.querySelector('img');
        a.setAttribute('data-i', i);
        a.setAttribute('aria-label', T('Mở ảnh ' + (i + 1), 'Open photo ' + (i + 1), '写真' + (i + 1) + 'を開く'));
        if (!i && !video && im.getAttribute('src') !== li.ppP.s) { im.loading = 'eager'; im.src = li.ppP.s; } // len o lon thi dung ban lon
      });
      var count = keep.length + (video ? 1 : 0);
      if (!count) grid.innerHTML = '<li class="gal__i"></li>';
      grid.className = 'gal__grid gal__grid--' + (count || 1);
      var all = gal.querySelector('[data-gal-open]');
      if (all && photos.length > 1) all.querySelector('span').textContent = T('Xem ' + photos.length + ' ảnh', 'All ' + photos.length + ' photos', '写真' + photos.length + '枚');
      else if (all) all.remove();
      if (vbase && photos.indexOf(baseP) < 0) { // anh nen duoi o video
        baseP = photos[0];
        var source = vbase.parentNode.querySelector('source'); if (source) source.remove();
        if (baseP) { vbase.alt = baseP.a || ''; vbase.src = baseP.s; } else { vbase.closest('.gal__v').classList.remove('has-base'); vbase.parentNode.remove(); vbase = null; }
      }
    }
    function drop(p) {
      var k = photos.indexOf(p); if (k < 0) return;
      photos.splice(k, 1);
      paint();
      if (!dlg || !dlg.open) return;
      if (!photos.length) dlg.close();
      else if (p === onScreen) show(k);
      else { cur = photos.indexOf(onScreen); n.textContent = (cur + 1) + ' / ' + photos.length; }
    }
    function broken(im) {
      var a = im.tagName === 'IMG' && im.closest('.gal__a'), p = a ? a.parentNode.ppP : im === vbase ? baseP : null;
      if (p) drop(p);
    }
    gal.addEventListener('error', function (e) { broken(e.target); }, true);
    Array.prototype.forEach.call(gal.querySelectorAll('.gal__a img, .gal__vbase img'), function (im) { if (im.complete && !im.naturalWidth && im.getAttribute('src')) broken(im); });
    function build() {
      dlg = document.createElement('dialog');
      dlg.className = 'lbx';
      dlg.setAttribute('aria-label', T('Ảnh', 'Photos', '写真'));
      dlg.innerHTML = '<figure class="lbx__fig"><img alt=""></figure><div class="lbx__cap"><span class="lbx__t"></span><span class="lbx__n"></span></div>' +
        '<button type="button" class="lbx__btn lbx__close" aria-label="' + T('Đóng', 'Close', '閉じる') + '">' + ICON.close + '</button>' +
        '<button type="button" class="lbx__btn lbx__prev" aria-label="' + T('Ảnh trước', 'Previous photo', '前の写真') + '">' + ICON.prev + '</button>' +
        '<button type="button" class="lbx__btn lbx__next" aria-label="' + T('Ảnh sau', 'Next photo', '次の写真') + '">' + ICON.next + '</button>';
      document.body.appendChild(dlg);
      img = dlg.querySelector('img'); cap = dlg.querySelector('.lbx__t'); n = dlg.querySelector('.lbx__n');
      img.addEventListener('error', function () { drop(onScreen); });
      dlg.querySelector('.lbx__close').addEventListener('click', function () { dlg.close(); });
      dlg.querySelector('.lbx__prev').addEventListener('click', function () { show(cur - 1); });
      dlg.querySelector('.lbx__next').addEventListener('click', function () { show(cur + 1); });
      dlg.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1); });
      dlg.addEventListener('close', function () { document.body.style.overflow = ''; if (opener) opener.focus(); });
      dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.classList.contains('lbx__fig')) dlg.close(); });
      var x0 = null;
      dlg.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
      dlg.addEventListener('touchend', function (e) { if (x0 == null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1)); x0 = null; });
    }
    function show(i) {
      cur = (i + photos.length) % photos.length;
      var p = onScreen = photos[cur];
      img.src = p.s; img.alt = p.a || '';
      cap.textContent = p.c || p.a || '';
      n.textContent = (cur + 1) + ' / ' + photos.length;
      [-1, 1].forEach(function (d) { var q = photos[(cur + d + photos.length) % photos.length]; if (q) { var im = new Image(); im.onerror = function () { drop(q); }; im.src = q.s; } });
    }
    function open(i, from) {
      if (!photos.length || typeof HTMLDialogElement !== 'function') return;
      if (!dlg) build();
      opener = from || null;
      show(i || 0);
      dlg.showModal();
      document.body.style.overflow = 'hidden';
    }
    gal.addEventListener('click', function (e) {
      var a = e.target.closest('.gal__a');
      if (a) { if (typeof HTMLDialogElement !== 'function') return; e.preventDefault(); open(Number(a.getAttribute('data-i')) || 0, a); return; }
      var b = e.target.closest('[data-gal-open]');
      if (b) open(0, b);
    });
  }

  /* ---------------- O video du an / can (o dau thu vien anh): bam moi nap trinh phat.
     May tinh: phat ngay trong o (link data-yt). Dien thoai (<= 1024px): link data-yt-m, mo toan man hinh
     de video doc (Shorts) hien du lon; dong lai la tat video. */
  var vbtn = document.querySelector('.gal__v[data-yt]');
  if (vbtn) {
    // Video khong co anh bia lon (maxresdefault) thi YouTube tra anh xam 120x90 => doi sang hqdefault
    // 12/12: co anh nen (.has-base) thi anh bia YouTube chi hien (.is-yt) khi da tai xong va khong phai anh xam 120x90.
    var vimg = vbtn.querySelector('.gal__vyt') || vbtn.querySelector('img');
    var fixThumb = function () {
      if (vimg.naturalWidth && vimg.naturalWidth < 200 && vimg.getAttribute('data-fallback')) { vimg.src = vimg.getAttribute('data-fallback'); vimg.removeAttribute('data-fallback'); return; }
      if (vimg.naturalWidth >= 200) vbtn.classList.add('is-yt');
    };
    if (vimg.complete) fixThumb();
    vimg.addEventListener('load', fixThumb);
    vimg.addEventListener('error', function () { if (vimg.getAttribute('data-fallback')) { vimg.src = vimg.getAttribute('data-fallback'); vimg.removeAttribute('data-fallback'); } });
    var small = window.matchMedia('(max-width: 1024px)');
    var frame = function (id) {
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) + '?autoplay=1&rel=0&playsinline=1';
      f.title = vbtn.getAttribute('data-title') || vbtn.getAttribute('aria-label') || 'Video';
      f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
      f.setAttribute('allowfullscreen', '');
      return f;
    };
    var vdlg = null;
    vbtn.addEventListener('click', function () {
      var idM = vbtn.getAttribute('data-yt-m') || vbtn.getAttribute('data-yt');
      if (small.matches && typeof HTMLDialogElement === 'function') {
        if (!vdlg) {
          vdlg = document.createElement('dialog');
          vdlg.className = 'lbx vbx';
          vdlg.setAttribute('aria-label', vbtn.getAttribute('data-title') || vbtn.getAttribute('aria-label') || 'Video');
          vdlg.innerHTML = '<div class="vbx__in"></div><button type="button" class="lbx__btn lbx__close" aria-label="' + T('Đóng', 'Close', '閉じる') + '">' + ICON.close + '</button>';
          document.body.appendChild(vdlg);
          vdlg.querySelector('.lbx__close').addEventListener('click', function () { vdlg.close(); });
          vdlg.addEventListener('close', function () { vdlg.querySelector('.vbx__in').innerHTML = ''; document.body.style.overflow = ''; vbtn.focus(); });
        }
        vdlg.querySelector('.vbx__in').appendChild(frame(idM));
        vdlg.showModal();
        document.body.style.overflow = 'hidden';
        return;
      }
      var f = frame(small.matches ? idM : vbtn.getAttribute('data-yt'));
      vbtn.parentNode.replaceChild(f, vbtn);
      f.focus();
    });
  }

  /* ---------------- 12/12: thanh nut co dinh day man hinh (<= 1024px). Hien khi the gia trong trang da cuon qua (nam tren man hinh),
     an khi the gia hoac khoi "Dat lich xem" dang hien. inert khi an de nut khong nhan focus. */
  var mbar = document.querySelector('[data-mbar]');
  var mcard = document.querySelector('.dside--mobile .dcard');
  if (mbar && mcard) {
    // Do vi tri moi lan cuon (gop 1 lan / khung hinh), khong dung IntersectionObserver: nhay mot phat qua han the gia
    // (link neo, vuot nhanh) thi IntersectionObserver khong bao gi -> thanh khong hien.
    var mq = window.matchMedia('(max-width: 1024px)');
    var vsec = document.getElementById('viewing');
    var busy = false;
    var syncBar = function () {
      busy = false;
      var vh = window.innerHeight, v = vsec && vsec.getBoundingClientRect();
      var on = mq.matches && mcard.getBoundingClientRect().bottom <= 0 && !(v && v.top < vh && v.bottom > 0);
      if (on === mbar.classList.contains('is-on')) return;
      mbar.classList.toggle('is-on', on);
      document.body.classList.toggle('mbar-on', on);
      if (on) mbar.removeAttribute('inert'); else mbar.setAttribute('inert', '');
    };
    var queue = function () { if (!busy) { busy = true; requestAnimationFrame(syncBar); } };
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    queue();
  }

  /* ---------------- Ban do quanh toa nha */
  var nd = document.getElementById('near-data');
  var el = document.getElementById('nmap');
  // 9/12/2026: ban do nam duoi trang -> Leaflet + manh ban do chi tai khi cuon toi gan (site.js ppMapWhenNear).
  if (nd && el && window.ppMapWhenNear) {
    var D = JSON.parse(nd.textContent || '{}');
    var me = D.me, list = D.near || [];
    var coarse = window.matchMedia('(pointer: coarse)').matches;
    var map = null, tip = null, marks = [], btns = document.querySelectorAll('[data-near]');
    var load = window.ppMapWhenNear(el, function () {
      map = PPMap.create(el, { center: [me.lat, me.lng], zoom: 16, scrollWheelZoom: false, dragging: !coarse, zoomPosition: 'topright' });
      L.marker([me.lat, me.lng], { icon: L.divIcon({ className: 'pin-wrap', html: '<div class="me-pin">' + esc(me.name) + '</div>', iconSize: [0, 0] }), interactive: false, keyboard: false, zIndexOffset: 5000 }).addTo(map);
      tip = L.popup({ className: 'fac-tip', closeButton: false, offset: [0, -8], autoPanPadding: [30, 30] });
      list.forEach(function (f, i) {
        var m = L.marker([f.lat, f.lng], { icon: L.divIcon({ className: 'pin-wrap', html: '<button type="button" class="fac fac--' + (f.c || 'svc') + '" aria-label="' + esc(f.n + ', ' + f.l + ', ' + f.w) + '"></button>', iconSize: [0, 0] }), keyboard: false });
        m.on('click', function () { on(i, false); });
        m.addTo(map); marks.push(m);
      });
      var pts = list.filter(function (f) { return !f.far; }).slice(0, 18).map(function (f) { return [f.lat, f.lng]; }); pts.push([me.lat, me.lng]);
      map.fitBounds(L.latLngBounds(pts), { padding: [36, 36], maxZoom: 16, animate: false });
    });
    function on(i, pan) {
      var f = list[i]; if (!f || !map) return;
      marks.forEach(function (m, j) { m.setZIndexOffset(j === i ? 1000 : 0); var e = m.getElement && m.getElement(); if (e) { var b = e.querySelector('.fac'); if (b) b.classList.toggle('is-on', j === i); } });
      btns.forEach(function (b) { b.classList.toggle('is-on', Number(b.getAttribute('data-near')) === i); });
      // 12/12: bam diem tren ban do -> cuon dong tuong ung trong danh sach (chi khi danh sach tu cuon rieng, tuc may tinh; khong keo ca trang)
      var lst = document.querySelector('.near__list'), row = lst && lst.querySelector('[data-near="' + i + '"]');
      if (!pan && row && lst.scrollHeight > lst.clientHeight + 4) lst.scrollTop += row.getBoundingClientRect().top - lst.getBoundingClientRect().top - (lst.clientHeight - row.offsetHeight) / 2;
      tip.setLatLng([f.lat, f.lng]).setContent('<b>' + esc(f.n) + '</b>' + esc(f.l) + ' · ' + esc(f.w) + (f.a ? '<br>' + esc(f.a) : '')).openOn(map);
      if (pan) map.panTo([f.lat, f.lng], { animate: true });
    }
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var i = Number(b.getAttribute('data-near'));
        if (window.matchMedia('(max-width: 1024px)').matches) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
        load(function () { on(i, true); }); // ban do chua tai (chua cuon toi) -> tai ngay roi moi chi diem
      });
      b.addEventListener('mouseenter', function () {
        var i = Number(b.getAttribute('data-near'));
        marks.forEach(function (m, j) { var e = m.getElement && m.getElement(); if (e) { var x = e.querySelector('.fac'); if (x) x.classList.toggle('is-on', j === i); } });
      });
    });
  }

  /* ---------------- Thu gon bai viet dai */
  document.querySelectorAll('[data-clamp]').forEach(function (box) {
    if (box.scrollHeight < 560) return;
    box.classList.add('is-clamped');
    // Muc luc (nav.toc) ngay truoc bai: bam vao muc -> site.js bo thu gon roi cuon toi tieu de.
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'btn btn--line btn--sm clamp-btn';
    b.textContent = T('Đọc tiếp', 'Read more', '続きを読む');
    b.setAttribute('aria-expanded', 'false');
    b.addEventListener('click', function () {
      var open = box.classList.toggle('is-clamped');
      b.setAttribute('aria-expanded', String(!open));
      b.textContent = open ? T('Đọc tiếp', 'Read more', '続きを読む') : T('Thu gọn', 'Show less', '閉じる');
    });
    box.after(b);
  });
})();
