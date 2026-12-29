// Trang tinh: ban do van phong (lien he), danh sach da luu (goi /api/units), loc ten toa nha (danh sach toa nha).
(function () {
  'use strict';
  var lang = document.body.getAttribute('data-lang') || 'en';
  var T = function (vi, en, ja) { return lang === 'vi' ? vi : lang === 'ja' ? ja : en; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var usd = function (n) { n = Number(n) || 0; return n ? '$' + Math.round(n).toLocaleString('en-US') : ''; };

  /* ---------- Ban do van phong */
  var om = document.getElementById('omap'), od = document.getElementById('office-data');
  // 9/12/2026: ban do duoi trang -> Leaflet + manh ban do chi tai khi cuon toi gan (site.js ppMapWhenNear).
  if (om && od && window.ppMapWhenNear) window.ppMapWhenNear(om, function () {
    var o = JSON.parse(od.textContent || '{}');
    var coarse = window.matchMedia('(pointer: coarse)').matches;
    var map = PPMap.create(om, { center: [o.lat, o.lng], zoom: 16, scrollWheelZoom: false, dragging: !coarse });
    L.marker([o.lat, o.lng], { icon: L.divIcon({ className: 'pin-wrap', html: '<div class="me-pin">' + esc(o.name) + '</div>', iconSize: [0, 0] }), interactive: false, keyboard: false }).addTo(map);
  });

  /* ---------- Du an cua chung toi (phuong an A): danh sach du an <-> ban do lon (ghim ten + khoang gia, the noi nhu trang tim can) */
  var ym = document.getElementById('ours-map'), yd = document.getElementById('ours-data');
  var ylist = document.querySelector('[data-ours-list]');
  if (ym && yd && ylist && window.ppMapWhenNear) window.ppMapWhenNear(ym, function () {
    var ypins = JSON.parse(yd.textContent || '{}').pins || [];
    var ysmall = window.matchMedia('(max-width: 1024px)');
    var ymap = PPMap.create(ym, { center: [21.03, 105.82], zoom: 12, scrollWheelZoom: false, dragging: !window.matchMedia('(pointer: coarse)').matches });
    var yById = {}; ypins.forEach(function (x) { yById[x.id] = x; });
    var plateOf = function (pid) { return ylist.querySelector('.plate[data-pid="' + pid + '"]'); };
    var setHot = function (pid) {
      ylist.querySelectorAll('.plate.is-hot').forEach(function (el) { if (String(el.getAttribute('data-pid')) !== String(pid)) el.classList.remove('is-hot'); });
      var el = pid != null && plateOf(pid); if (el) el.classList.add('is-hot');
    };
    var ylayer = PPMap.pinLayer(ymap, ypins, {
      names: 'always', range: true, cluster: false, padTopLeft: [16, 16],
      // Nhan bi day lech (2 du an gan nhau) khong duoc ra ngoai mep khung / de len nut phong to (goc phai tren).
      avoid: function (q) { var w = ym.clientWidth, h = ym.clientHeight; return q.l < 6 || q.r > w - 6 || q.t < 6 || q.b > h - 22 || (q.r > w - 56 && q.t < 96); },
      extra: function (pid) { var x = yById[pid]; return { photo: x && x.ph, meta: '' }; },
      onHover: setHot,
      // Bam ghim: the noi + (may tinh) the du an ben trai sang len, cuon toi neu dang khuat.
      onClick: function (pid) { var el = plateOf(pid); if (el && !ysmall.matches) { setHot(pid); var r = el.getBoundingClientRect(); if (r.top < 80 || r.bottom > window.innerHeight) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } return false; },
    });
    // Le: nhan ten + khoang gia (~170px) nam giua diem ghim -> chua rong 2 ben de khong bi cat o mep khung.
    ylayer.fit(0.04, ysmall.matches ? [[70, 50], [70, 30]] : [[110, 70], [110, 40]]);
    ylist.addEventListener('mouseover', function (e) { var el = e.target.closest('.plate'); if (el) ylayer.highlight(Number(el.getAttribute('data-pid'))); });
    ylist.addEventListener('mouseleave', function () { ylayer.highlight(null); });
    ylist.addEventListener('focusin', function (e) { var el = e.target.closest('.plate'); if (el) ylayer.highlight(Number(el.getAttribute('data-pid'))); });
  });
  // Hang video dich vu: bam moi nap YouTube (giong trang Dich vu, chi trong trang nay de khong dung o video cua khung anh).
  document.querySelectorAll('.ours__vids .vid[data-yt]').forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.getAttribute('data-yt'); if (!id) return;
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) + '?autoplay=1&rel=0';
      f.title = b.getAttribute('aria-label') || 'Video';
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      var ph = b.querySelector('.vid__ph'); ph.innerHTML = ''; ph.appendChild(f);
      b.classList.add('is-playing'); b.removeAttribute('data-yt');
    });
  });

  /* ---------- Danh sach da luu
     ?ids=1,2 (10/12/2026): xem dung danh sach do (link chuyen vien nhan trong FavoriteLink) - chi xem, khong dung danh sach cua trinh duyet. */
  var fav = document.querySelector('[data-fav]');
  if (fav && window.PPSaved) {
    var listEl = fav.querySelector('[data-fav-list]'), emptyEl = fav.querySelector('[data-fav-empty]'), sendEl = fav.querySelector('[data-fav-send]');
    var sharedIds = (new URLSearchParams(location.search).get('ids') || '').split(',').map(function (x) { return parseInt(x, 10); }).filter(function (x) { return x > 0; }).slice(0, 40);
    var shared = sharedIds.length > 0;
    var render = function (items) {
      var noteEl = fav.querySelector('[data-fav-note]'); // dong chu thich ty gia (chi ban VI), an khi danh sach trong
      if (noteEl) noteEl.hidden = !items.length;
      if (!items.length) { listEl.innerHTML = ''; emptyEl.hidden = false; sendEl.hidden = true; return; }
      emptyEl.hidden = true; sendEl.hidden = false;
      listEl.innerHTML = '<ul class="urows">' + items.map(function (u) {
        var beds = u.beds ? T(u.beds + ' phòng ngủ', u.beds + ' bedroom' + (u.beds > 1 ? 's' : ''), u.beds + 'LDK') : u.studio ? T('Studio', 'Studio', 'スタジオ') : ''; // studio: may chu tinh (isStudio, src/util.mjs)
        var pp = u.pp ? '<span class="u__pp">PP</span>' : '';
        return '<li class="fav__i"><a class="urow" href="' + esc(u.path) + '">' +
          '<span class="urow__ph" aria-hidden="true">' + (u.photo ? '<img src="' + esc(u.photo) + '" alt="' + esc(u.alt) + '" width="120" height="90" loading="lazy">' : '') + '</span>' +
          '<span class="urow__b"><span class="urow__t">' + pp + esc(u.project) + '</span><span class="urow__m">' + esc([beds, u.area ? u.area + ' m²' : '', u.floor ? T('Tầng ', 'Floor ', '') + u.floor + (lang === 'ja' ? '階' : '') : '', u.district].filter(Boolean).join(' · ')) + '</span></span>' +
          '<span class="urow__p num">' + (u.price ? usd(u.price) + (u.priceTo > u.price ? ' – ' + usd(u.priceTo) : '') + '<small>' + T('/tháng', '/month', '/月') + '</small>' + (u.vnd ? '<span class="urow__vnd">' + esc(u.vnd) + '</span>' : '') : '') + '</span></a>' +
          (shared ? '' : '<button type="button" class="fav__rm" data-rm="' + u.id + '" aria-label="' + esc(T('Bỏ lưu ', 'Remove ', '削除：') + u.project) + '">' + T('Bỏ', 'Remove', '削除') + '</button>') + '</li>';
      }).join('') + '</ul>';
      // Ten + tang + ID (khong dan URL day du: o loi nhan gioi han 1.500 ky tu, chuyen vien tra ID tren Admin).
      var lines = items.map(function (u) { return '- ' + u.project + (u.floor ? T(', tầng ', ', floor ', '、') + u.floor + (lang === 'ja' ? '階' : '') : '') + ' (ID ' + u.id + ')'; }).join('\n');
      var ta = sendEl.querySelector('textarea');
      // defaultValue: sau khi gui, form.reset() khong xoa mat danh sach trong loi nhan
      if (ta && !ta.value) ta.value = ta.defaultValue = (T('Tôi muốn xem các căn sau:\n', 'I would like to view these homes:\n', '以下の物件の内見を希望いたします：\n') + lines).slice(0, 1500);
      // Link gui kem cho chuyen vien: mo ra dung danh sach nay (truoc day la /danh-sach-yeu-thich trong - danh sach nam o trinh duyet khach)
      var link = sendEl.querySelector('input[name="FavoriteLink"]');
      if (link) link.value = location.origin + location.pathname + '?ids=' + items.map(function (u) { return u.id; }).join(',');
    };
    var load = function () {
      var ids = shared ? sharedIds : window.PPSaved.get();
      if (!ids.length) { render([]); return; }
      fetch('/api/units?lang=' + lang + '&ids=' + ids.join(','))
        .then(function (r) { return r.json(); })
        .then(function (j) { render(j.items || []); })
        .catch(function () { listEl.innerHTML = '<p>' + T('Chưa tải được danh sách. Vui lòng thử lại.', 'The list did not load. Please try again.', 'リストを読み込めませんでした。再度お試しください。') + '</p>'; });
    };
    fav.addEventListener('click', function (e) {
      var b = e.target.closest('[data-rm]'); if (!b) return;
      var id = Number(b.getAttribute('data-rm'));
      window.PPSaved.set(window.PPSaved.get().filter(function (x) { return x !== id; }));
      var ta = sendEl.querySelector('textarea'); if (ta) ta.value = '';
      load();
    });
    load();
  }

  /* ---------- Loc ten toa nha */
  document.querySelectorAll('.newb__ph img').forEach(function (im) { im.addEventListener('error', function () { im.remove(); }); }); // anh hong: con o nen tron
  var q = document.querySelector('[data-bdir-q]');
  if (q) {
    var none = document.querySelector('[data-bdir-none]');
    var groups = Array.prototype.slice.call(document.querySelectorAll('[data-bdir-g]'));
    var norm = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd'); };
    q.addEventListener('input', function () {
      var v = norm(q.value.trim()), any = false;
      groups.forEach(function (g) {
        var shown = 0;
        g.querySelectorAll('li[data-name]').forEach(function (li) { var on = !v || norm(li.getAttribute('data-name')).indexOf(v) >= 0; li.hidden = !on; if (on) shown++; });
        g.hidden = !shown; if (shown) any = true;
      });
      none.hidden = any;
    });
  }
})();
