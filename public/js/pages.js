// Trang tinh: ban do van phong (lien he), danh sach da luu (goi /api/units), loc ten toa nha (danh sach toa nha).
(function () {
  'use strict';
  var lang = document.body.getAttribute('data-lang') || 'en';
  var T = function (vi, en, ja) { return lang === 'vi' ? vi : lang === 'ja' ? ja : en; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var usd = function (n) { n = Number(n) || 0; return n ? '$' + Math.round(n).toLocaleString('en-US') : ''; };

  /* ---------- Ban do van phong */
  var om = document.getElementById('omap'), od = document.getElementById('office-data');
  if (om && od && window.L && window.PPMap) {
    var o = JSON.parse(od.textContent || '{}');
    var coarse = window.matchMedia('(pointer: coarse)').matches;
    var map = PPMap.create(om, { center: [o.lat, o.lng], zoom: 16, scrollWheelZoom: false, dragging: !coarse });
    L.marker([o.lat, o.lng], { icon: L.divIcon({ className: 'pin-wrap', html: '<div class="me-pin">' + esc(o.name) + '</div>', iconSize: [0, 0] }), interactive: false, keyboard: false }).addTo(map);
  }

  /* ---------- Du an cua chung toi: ban do cac du an, bam ghim -> cuon toi the du an */
  var ym = document.getElementById('ours-map'), yd = document.getElementById('ours-data');
  if (ym && yd && window.L && window.PPMap) {
    var pins = JSON.parse(yd.textContent || '{}').pins || [];
    var ymap = PPMap.create(ym, { center: [21.03, 105.82], zoom: 12, scrollWheelZoom: false, dragging: !window.matchMedia('(pointer: coarse)').matches });
    var marks = [];
    var pts = pins.map(function (x) {
      var mk = L.marker([x.lat, x.lng], { icon: L.divIcon({ className: 'pin-wrap', html: '<div class="me-pin">' + esc(x.n) + '</div>', iconSize: [0, 0] }), keyboard: false, title: x.n }).addTo(ymap);
      mk.on('click', function () { var c = document.getElementById('p-' + x.id); if (!c) return; c.scrollIntoView({ behavior: 'smooth', block: 'center' }); c.classList.add('is-hot'); setTimeout(function () { c.classList.remove('is-hot'); }, 1600); });
      marks.push(mk);
      return [x.lat, x.lng];
    });
    // Du an gan nhau (vd. IPH canh Metropolis): nhan trung nhau -> lat nhan sau xuong duoi diem ghim.
    var declutter = function () {
      var placed = [];
      marks.forEach(function (m) {
        var e = m.getElement() && m.getElement().querySelector('.me-pin'); if (!e) return;
        e.classList.remove('is-down');
        var hit = function (r) { return placed.some(function (p) { return r.left < p.right && r.right > p.left && r.top < p.bottom && r.bottom > p.top; }); };
        if (hit(e.getBoundingClientRect())) e.classList.add('is-down');
        placed.push(e.getBoundingClientRect());
      });
    };
    if (pts.length > 1) ymap.fitBounds(L.latLngBounds(pts), { padding: [80, 48] }); // ngang rong hon: nhan ten nam giua diem ghim
    declutter();
    ymap.on('zoomend', declutter);
  }

  /* ---------- Danh sach da luu */
  var fav = document.querySelector('[data-fav]');
  if (fav && window.PPSaved) {
    var listEl = fav.querySelector('[data-fav-list]'), emptyEl = fav.querySelector('[data-fav-empty]'), sendEl = fav.querySelector('[data-fav-send]');
    var render = function (items) {
      if (!items.length) { listEl.innerHTML = ''; emptyEl.hidden = false; sendEl.hidden = true; return; }
      emptyEl.hidden = true; sendEl.hidden = false;
      listEl.innerHTML = '<ul class="urows">' + items.map(function (u) {
        var beds = u.beds ? T(u.beds + ' phòng ngủ', u.beds + ' bedroom' + (u.beds > 1 ? 's' : ''), u.beds + 'LDK') : T('Studio', 'Studio', 'スタジオ');
        return '<li class="fav__i"><a class="urow" href="' + esc(u.path) + '">' +
          '<span class="urow__ph">' + (u.photo ? '<img src="' + esc(u.photo) + '" alt="" width="120" height="90" loading="lazy">' : '') + '</span>' +
          '<span class="urow__b"><span class="urow__t">' + esc(u.project) + '</span><span class="urow__m">' + esc([beds, u.area ? u.area + ' m²' : '', u.floor ? T('Tầng ', 'Floor ', '') + u.floor + (lang === 'ja' ? '階' : '') : '', u.district].filter(Boolean).join(' · ')) + '</span></span>' +
          '<span class="urow__p num">' + (u.price ? usd(u.price) + (u.priceTo > u.price ? ' – ' + usd(u.priceTo) : '') + '<small>' + T('/tháng', '/month', '/月') + '</small>' : '') + '</span></a>' +
          '<button type="button" class="fav__rm" data-rm="' + u.id + '" aria-label="' + esc(T('Bỏ lưu ', 'Remove ', '削除：') + u.project) + '">' + T('Bỏ', 'Remove', '削除') + '</button></li>';
      }).join('') + '</ul>';
      // Ten + tang + ID (khong dan URL day du: o loi nhan gioi han 1.500 ky tu, chuyen vien tra ID tren Admin).
      var lines = items.map(function (u) { return '- ' + u.project + (u.floor ? T(', tầng ', ', floor ', '、') + u.floor + (lang === 'ja' ? '階' : '') : '') + ' (ID ' + u.id + ')'; }).join('\n');
      var ta = sendEl.querySelector('textarea');
      if (ta && !ta.value) ta.value = (T('Tôi muốn xem các căn sau:\n', 'I would like to view these homes:\n', '以下の物件の内見を希望いたします：\n') + lines).slice(0, 1500);
    };
    var load = function () {
      var ids = window.PPSaved.get();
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
