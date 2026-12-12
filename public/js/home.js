// Trang chu: ban do man hinh dau (ghim moi toa nha, tai sau qua /api/pins) + o tim 3 truong chuyen sang trang tim can.
(function () {
  'use strict';
  var lang = document.body.getAttribute('data-lang') || 'en';
  var PHOTO = 'https://app.propertyplus.com.vn/back4resi/Photos/';

  // ---- O tim: chon quan -> trang khu vuc cua quan do (URL SEO), giu phong ngu / ngan sach trong query.
  var form = document.querySelector('[data-hsearch]');
  if (form) form.addEventListener('submit', function (e) {
    var sel = form.querySelector('select[name="district"]');
    var opt = sel && sel.options[sel.selectedIndex];
    var href = opt && opt.getAttribute('data-href');
    var q = new URLSearchParams();
    new FormData(form).forEach(function (v, k) { if (v && k !== 'district') q.set(k, v); });
    if (href) { e.preventDefault(); location.href = href + (href.indexOf('?') >= 0 ? '&' : (q.toString() ? '?' : '')) + q.toString(); return; }
    if (!sel || !sel.value) { e.preventDefault(); location.href = form.getAttribute('action') + (q.toString() ? '?' + q.toString() : ''); }
  });

  // ---- Ban do
  var el = document.getElementById('hmap');
  if (!el || !window.L || !window.PPMap) return;
  var small = window.matchMedia('(max-width: 1024px)').matches;
  var coarse = window.matchMedia('(pointer: coarse)').matches;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var T = PPMap.T;
  // Anh nen tinh .hero__poster (LCP, tools/home-poster.mjs): go khi lop nen that tai xong; Esri loi -> giu anh lam ban do tam.
  // 12/12: giao dien sang -> manh Esri Light Gray tai xong TRUOC lan ve dau: anh nen bi go khi chua kip ve, LCP thanh 1 manh ban do;
  // va du anh nen la LCP, Lighthouse van tinh 36 manh ban do (bat dau truoc LCP) vao LCP -> mobile 5,8-6,5 s, diem 67-73.
  // Nay: tao ban do ngay (ghim hien ngay) nhung CHUA tai manh nen; chi tai khi trinh duyet bao anh nen da ve (LCP) - toi da 1,5 s.
  // Anh nen trong y het ban do nen nguoi xem khong thay khac. Lop nen tai xong -> go anh nen.
  var poster = el.querySelector('.hero__poster');
  var map = PPMap.create(el, { center: [21.058, 105.826], zoom: 14, scrollWheelZoom: false, dragging: !(small && coarse), touchZoom: true, zoomPosition: 'topright', zoomSnap: 0.25, tiles: !poster });
  if (poster) {
    var tilesOn = false;
    var startTiles = function () {
      if (tilesOn) return;
      tilesOn = true;
      PPMap.setStyle(map);
      var base = (map._ppTiles || [])[0];
      if (base) base.once('load', function () { poster.remove(); }); else poster.remove();
    };
    try {
      new PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { if (e.element && poster.contains(e.element)) startTiles(); }); })
        .observe({ type: 'largest-contentful-paint', buffered: true });
    } catch (e) { startTiles(); }
    setTimeout(startTiles, 1500); // trinh duyet khong bao LCP (Safari) / anh nen khong phai LCP
  }

  // 4/12: trang chu khong de tim can -> ban do chi tao khong khi. Du lieu nhung san trong #hmap-pins:
  //   pins = ~18 toa cao cap theo thu tu uu tien (luxury Admin truoc), districts = moi quan (toa do giua, so can, gia tu).
  // 3 kieu de chu chon (nut "Thu kieu", ?hero=lantern|district|spotlight, nho trong localStorage 'pp-home-hero'):
  //   lantern   - moi toa con can = 1 dom sang vang nho, chi vai toa cao cap nhat co ten (cach xa nhau, khong vach noi);
  //   district  - dom sang + ten quan, so can, gia tu (bam vao -> trang quan);
  //   spotlight - dom sang + 1 toa tieu bieu kem the anh, tu chuyen toa sau vai giay.
  // Khong co #hmap-pins (loi du lieu) -> che do cu: moi toa qua /api/pins, gom cum, mo san 1 the noi.
  var data = null;
  try { var pe = document.getElementById('hmap-pins'); data = pe ? JSON.parse(pe.textContent || '{}') : null; } catch (e) { data = null; }
  var homePins = data && data.pins && data.pins.length ? data.pins : null;
  var districts = (data && data.districts) || [];
  var MODES = ['lantern', 'district', 'spotlight'];
  var mode = 'lantern';
  try {
    var qm = new URLSearchParams(location.search).get('hero');
    if (MODES.indexOf(qm) >= 0) { mode = qm; localStorage.setItem('pp-home-hero', qm); }
    else if (MODES.indexOf(localStorage.getItem('pp-home-hero')) >= 0) mode = localStorage.getItem('pp-home-hero');
  } catch (e) { /* che do rieng tu */ }
  var AUTO_OPEN = !homePins; // che do cu: mo san the noi 1 toa tieu bieu
  // Nua be rong / chieu cao nhan tren diem neo (nhan ten + gia ~200 x 50px; nhan gia ~90 x 30px).
  var LW = homePins ? (small ? 70 : 104) : 46, LH = homePins ? 60 : 34;

  // Lop chu (cot trai tren may tinh, tam day duoi tren dien thoai) che mot phan ban do: tinh vung bi che theo toa do ban do.
  var panel = document.querySelector('.hero__panel');
  var cover = null;
  function measure() {
    if (!panel) { cover = null; return; }
    var m = el.getBoundingClientRect(), r = panel.getBoundingClientRect();
    cover = { l: r.left - m.left - 8, t: r.top - m.top - (small ? 74 : 8), r: r.right - m.left + 8, b: r.bottom - m.top + 8, w: m.width, h: m.height };
    // May tinh: lop mo toi .hero::before (90deg) con dam > ~40% den 80% be rong -> ghim o day bi mo.
    var hero = el.closest('.hero');
    cover.fade = !small && hero ? (parseFloat(getComputedStyle(hero, '::before').width) || 0) * 0.8 : 0;
    // O dieu khien Leaflet + nut Thu kieu: nhan khong duoc nam de len.
    var ctl = Array.prototype.slice.call(el.querySelectorAll('.leaflet-control'));
    var sw = document.querySelector('.herosw'); if (sw) ctl.push(sw);
    cover.ctrls = ctl.map(function (n) { var q = n.getBoundingClientRect(); return { l: q.left - m.left, r: q.right - m.left, t: q.top - m.top, b: q.bottom - m.top }; });
  }
  measure();
  var freeL = function () { return cover && !small ? Math.max(cover.r, cover.fade || 0) : 0; };
  var lake = L.latLngBounds([21.03, 105.805], [21.085, 105.848]);
  function frame() {
    measure();
    var target = homePins ? L.latLngBounds(homePins.map(function (p) { return [p.lat, p.lng]; })) : lake;
    var tl = homePins ? [LW, LH + 16] : [16, 16], br = homePins ? [LW + 24, 40] : [16, 16];
    if (cover && small) br = [br[0], Math.max(16, cover.h - cover.t + 8)];
    else if (cover) tl = [freeL() + (homePins ? LW : 16), homePins ? LH + 16 : 24];
    map.fitBounds(target, { paddingTopLeft: tl, paddingBottomRight: br, animate: false, maxZoom: 15 });
  }
  frame();
  var layer = null, touched = false;
  // Chi tinh thao tac cua khach (fitBounds/flyTo cua trang cung phat zoomstart).
  ['pointerdown', 'wheel', 'keydown'].forEach(function (ev) { el.addEventListener(ev, function () { touched = true; stopTour(); }, { passive: true }); });
  function remeasure() {
    var before = cover && cover.t + ':' + cover.r;
    measure();
    if (cover && before !== cover.t + ':' + cover.r && !touched) { frame(); render(); } else if (layer) layer.redraw();
  }
  var rT = null;
  window.addEventListener('resize', function () { clearTimeout(rT); rT = setTimeout(remeasure, 150); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);
  if (panel && window.ResizeObserver) new ResizeObserver(function () { clearTimeout(rT); rT = setTimeout(remeasure, 100); }).observe(panel);
  // An ghim nam duoi lop chu (dien thoai: ca dai mo dan 96px phia tren tam chu) hoac sat mep.
  var hidden = function (pt) {
    if (cover && (pt.x < LW || pt.x > cover.w - LW || pt.y < LH || pt.y > cover.h - 18)) return true;
    if (cover && cover.fade && pt.x < cover.fade + (homePins ? LW : 40)) return true;
    if (cover && cover.ctrls.some(function (c) { return pt.x > c.l - LW && pt.x < c.r + LW && pt.y > c.t - 20 && pt.y < c.b + LH; })) return true;
    return !!cover && pt.x > cover.l && pt.x < cover.r && pt.y > cover.t && pt.y < cover.b;
  };
  // Hop nhan (toa do khung ban do) khong duoc de len lop chu, vung mo, mep hay nut.
  var blocked = function (q) {
    if (!cover) return false;
    if (q.l < 6 || q.t < 6 || q.r > cover.w - 6 || q.b > cover.h - 22) return true;
    if (cover.fade && q.l < cover.fade) return true;
    if (q.r > cover.l && q.l < cover.r && q.b > cover.t && q.t < cover.b) return true;
    return cover.ctrls.some(function (c) { return q.r > c.l - 6 && q.l < c.r + 6 && q.b > c.t - 6 && q.t < c.b + 6; });
  };
  var hits = function (a, list) { return list.some(function (o) { return a.l < o.r && o.l < a.r && a.t < o.b && o.t < a.b; }); };
  var grow = function (b, g) { return { l: b.l - g, r: b.r + g, t: b.t - g, b: b.b + g }; };

  var byId = {};
  var extra = function (pid) { var p = byId[pid]; return { photo: p && p.ph ? (/^https?:/.test(p.ph) ? p.ph : PHOTO + p.ph) : '' }; };

  if (!homePins) {
    // ---------- Che do cu (khong co du lieu nhung san)
    fetch('/api/pins?lang=' + lang, { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : { pins: [] }; })
      .then(function (j) {
        var pins = j.pins || [];
        pins.forEach(function (p) { byId[p.id] = p; });
        measure();
        layer = PPMap.pinLayer(map, pins, { gapX: small ? 104 : 148, gapY: small ? 46 : 62, mask: hidden, maskPopup: true, padTopLeft: cover && !small ? [cover.r + 16, 40] : null, extra: extra });
        if (AUTO_OPEN && !small) {
          var sig = Array.prototype.map.call(document.querySelectorAll('[data-sig-pid]'), function (n) { return Number(n.getAttribute('data-sig-pid')); });
          var size = map.getSize();
          var roomy = function (pid) {
            var p = byId[pid]; if (!p) return false;
            var pt = map.latLngToContainerPoint([p.lat, p.lng]);
            return !hidden(pt) && pt.x > (cover ? cover.r + 170 : 170) && pt.x < size.x - 180 && pt.y > 320 && pt.y < size.y - 48;
          };
          var pick = sig.filter(roomy)[0] || pins.filter(function (p) { return roomy(p.id); }).sort(function (x, y) { return (y.n || 0) - (x.n || 0); }).map(function (p) { return p.id; })[0];
          if (pick) layer.solo(pick);
          if (pick) layer.open(pick, true);
        }
      })
      .catch(function () { /* ban do van hien, chi thieu ghim */ });
    return;
  }

  homePins.forEach(function (p) { byId[p.id] = p; });
  layer = PPMap.pinLayer(map, [], { cluster: false, range: true, names: 'always', mask: hidden, avoid: blocked, padTopLeft: freeL() ? [freeL() + 16, 40] : null, extra: extra });

  // ---------- Dom sang: moi toa con can trong (tai sau qua /api/pins), ve tren canvas, khong bam duoc.
  var dotPane = map.createPane('dots');
  dotPane.style.zIndex = 440; dotPane.style.pointerEvents = 'none';
  var dotR = L.canvas({ pane: 'dots', padding: 0.4 });
  // 12/12: dom sang chi la trang tri, ~36 KB JSON -> tai tre (site.js ppAfterLoad: load + 1 s / lan cham dau), khong tinh vao LCP.
  (window.ppAfterLoad || function (f) { setTimeout(f, 1500); })(function () {
    fetch('/api/pins?lang=' + lang, { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : { pins: [] }; })
      .then(function (j) {
        (j.pins || []).forEach(function (p) {
          if (!p.lat || !p.lng) return;
          L.circleMarker([p.lat, p.lng], { renderer: dotR, pane: 'dots', radius: 7, stroke: false, fillColor: '#E4B866', fillOpacity: 0.12, interactive: false }).addTo(map);
          L.circleMarker([p.lat, p.lng], { renderer: dotR, pane: 'dots', radius: 2.3, stroke: false, fillColor: '#F3D99B', fillOpacity: 0.9, interactive: false }).addTo(map);
        });
      })
      .catch(function () { /* chi thieu dom sang */ });
  });

  // ---------- Kieu "Den Ho Tay": chon vai toa co ten, cach nhau rong, khong de len nhau (uoc luong hop nhan bang canvas).
  var cx = document.createElement('canvas').getContext('2d');
  var ff = getComputedStyle(document.body).fontFamily;
  function labelBox(p) {
    cx.font = '600 12px ' + ff; var wn = Math.min(220, cx.measureText(p.name).width);
    var w = Math.max(wn, 84) + 28, h = 50, pt = map.latLngToContainerPoint([p.lat, p.lng]);
    return { l: pt.x - w / 2, r: pt.x + w / 2, t: pt.y - h - 6, b: pt.y };
  }
  function lantern() {
    var max = small ? 4 : 6, gap = small ? 14 : 34, boxes = [], out = [];
    homePins.forEach(function (p) {
      if (out.length >= max) return;
      var b = labelBox(p);
      if (blocked(b) || hits(grow(b, gap), boxes)) return;
      out.push(p); boxes.push(b);
    });
    layer.setPins(out);
  }

  // ---------- Kieu "Khu vuc": ten quan + so can + gia tu tai toa do giua cua quan; quan nhieu can uu tien, bo nhan de len nhau.
  var dLayer = L.layerGroup();
  function districtMode() {
    layer.setPins([]);
    dLayer.clearLayers().addTo(map);
    var boxes = [], mc = el.getBoundingClientRect();
    // Chi quan co tu 30 can (quan vai can nhu Long Bien khong dai dien cho dong cao cap); va cham tinh theo khoi chu, khong tinh quang mo.
    districts.filter(function (d) { return d.n >= 30; }).sort(function (a, b) { return b.n - a.n; }).forEach(function (d) {
      if (boxes.length >= (small ? 5 : 8)) return;
      var meta = d.n + T(' căn', d.n === 1 ? ' home' : ' homes', '件') + (d.min ? ' · ' + T('từ ', 'from ', '') + PPMap.usdShort(d.min) + (lang === 'ja' ? '〜' : '') : '');
      var html = '<a class="dlabel" href="' + PPMap.esc(d.href) + '"><span class="dlabel__n">' + PPMap.esc(d.name) + '</span><span class="dlabel__m">' + PPMap.esc(meta) + '</span></a>';
      var mk = L.marker([d.lat, d.lng], { icon: L.divIcon({ className: 'dlabel-wrap', html: html, iconSize: [0, 0] }), keyboard: false }).addTo(dLayer);
      var a = mk.getElement() && mk.getElement().querySelector('.dlabel');
      if (!a) return;
      var rn = a.querySelector('.dlabel__n').getBoundingClientRect(), rm = a.querySelector('.dlabel__m').getBoundingClientRect();
      var b = { l: Math.min(rn.left, rm.left) - mc.left, r: Math.max(rn.right, rm.right) - mc.left, t: rn.top - mc.top, b: rm.bottom - mc.top };
      if (blocked(b) || hits(grow(b, small ? 10 : 22), boxes)) { dLayer.removeLayer(mk); return; }
      boxes.push(b);
    });
  }

  // ---------- Kieu "Tam diem": 1 toa tieu bieu + the anh, tu chuyen toa (dung khi khach re chuot vao ban do hay keo/phong to).
  var tourT = null, tourI = 0, hoverMap = false;
  var tourList = homePins.filter(function (p) { return p.lux; }).slice(0, 6);
  if (!tourList.length) tourList = homePins.slice(0, 6);
  function stopTour() { clearTimeout(tourT); tourT = null; }
  function showStop(i, animate) {
    var p = tourList[i % tourList.length];
    layer.setPins([p]);
    measure();
    var z = 15, size = map.getSize();
    // Dat toa vao giua vung trong (may tinh: ben phai lop chu; dien thoai: tren tam chu), the noi mo phia tren ghim.
    var fx = small ? size.x / 2 : (freeL() + size.x) / 2;
    var fy = small ? Math.max(380, (cover ? cover.t : size.y) - 30) : size.y * 0.78;
    var pp = map.project([p.lat, p.lng], z);
    var c = map.unproject(pp.subtract(L.point(fx - size.x / 2, fy - size.y / 2)), z);
    // Dien thoai: the anh (~400px) cao hon vung ban do tren tam chu -> chi hien nhan ten + gia, cham vao moi mo the.
    var go = function () { if (mode === 'spotlight' && !small) layer.open(p.id, true); };
    if (animate && !still) { map.once('moveend', go); map.flyTo(c, z, { duration: 1.4 }); }
    else { map.setView(c, z, { animate: false }); go(); }
  }
  function tour() {
    stopTour();
    if (still || touched) return;
    tourT = setTimeout(function () { if (!hoverMap && !touched && mode === 'spotlight') { tourI++; showStop(tourI, true); } tour(); }, 7000);
  }
  el.addEventListener('pointerenter', function () { hoverMap = true; });
  el.addEventListener('pointerleave', function () { hoverMap = false; });

  function render() {
    if (!homePins) return; // che do cu: lop ghim tu ve lai
    stopTour();
    map.closePopup();
    if (mode !== 'district') dLayer.remove();
    if (mode === 'lantern') lantern();
    else if (mode === 'district') districtMode();
    else { showStop(tourI, false); tour(); }
  }
  function setMode(m) {
    mode = m;
    try { localStorage.setItem('pp-home-hero', m); } catch (e) { /* bo qua */ }
    Array.prototype.forEach.call(document.querySelectorAll('[data-hero-set]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-hero-set') === m)); });
    document.body.setAttribute('data-hero', m);
    if (m !== 'spotlight') frame();
    render();
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-hero-set]'), function (b) {
    b.addEventListener('click', function () { touched = false; setMode(b.getAttribute('data-hero-set')); });
  });
  setMode(mode);
})();
