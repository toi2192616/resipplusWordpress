// Ban do dung chung (Leaflet): nen Esri Dark Gray nhuom xanh dem (CSS .dusk), lop nhan rieng, ghim gia, cum ghim tu viet
// (khong plugin) va the noi (popup .lift). LUU Y san xuat: can nha cung cap tile co giay phep phu hop.
window.PPMap = (function () {
  'use strict';
  var ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/';
  var ATTR = 'Tiles &copy; Esri &mdash; Esri, HERE, Garmin, <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">&copy; OpenStreetMap contributors</a>'; // ghi nguon ca nen ban do lan dia diem quanh toa lay tu OSM (viec 80)
  var lang = document.body.getAttribute('data-lang') || 'en';
  var T = function (vi, en, ja) { return lang === 'vi' ? vi : lang === 'ja' ? ja : en; };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function usd(n) { n = Number(n) || 0; return n ? '$' + Math.round(n).toLocaleString('en-US') : ''; }
  function usdShort(n) { n = Number(n) || 0; if (!n) return ''; if (n < 1000) return '$' + Math.round(n); var k = Math.round(n / 100) / 10; return '$' + String(k).replace(/\.0$/, '') + 'k'; }

  /* vnd:start - so tien dong quy doi tham khao, chi ban VI (<body data-fx="ty gia">). PHAI giong vndText() ban 'vi' trong src/fx.mjs: test/fx.test.mjs so hai ban. */
  var FX = Number(document.body.getAttribute('data-fx')) || 0;
  function vndMil(u) { var x = (Number(u) || 0) * FX / 1e6; if (!(x > 0)) return 0; return x < 9.95 ? Math.max(0.1, Math.round(x * 10) / 10) : Math.round(x); }
  function vnd(lo, hi, short) {
    if (!FX) return '';
    var a = vndMil(lo), b = vndMil(hi);
    if (!a) { a = b; b = 0; }
    if (!a) return '';
    var n = function (v) { return v.toLocaleString('vi-VN'); };
    return 'khoảng ' + n(a) + (b > a ? ' – ' + n(b) : '') + ' triệu' + (short ? '' : ' đồng');
  }
  /* vnd:end */

  // Kieu nen mac dinh: <body data-map-style="day"> khi bat giao dien sang (src/theme.mjs, 12/12), con lai 'dusk' nhu cu.
  var DEF = document.body.getAttribute('data-map-style') === 'day' ? 'day' : 'dusk';

  function create(el, opts) {
    opts = opts || {};
    el.classList.add(DEF);
    var map = L.map(el, { zoomControl: false, zoomSnap: opts.zoomSnap || 0.5, wheelPxPerZoomLevel: 100, scrollWheelZoom: opts.scrollWheelZoom !== false, dragging: opts.dragging !== false, touchZoom: opts.touchZoom !== false, attributionControl: true, minZoom: 10, maxZoom: 18 })
      .setView(opts.center || [21.045, 105.82], opts.zoom || 13);
    if (opts.zoomControl !== false) L.control.zoom({ position: opts.zoomPosition || 'topright', zoomInTitle: T('Phóng to', 'Zoom in', '拡大'), zoomOutTitle: T('Thu nhỏ', 'Zoom out', '縮小') }).addTo(map);
    map.createPane('labels');
    map.getPane('labels').classList.add('leaflet-labels-pane');
    map.getPane('labels').style.zIndex = 450;
    map.getPane('labels').style.pointerEvents = 'none';
    // opts.tiles === false: chua tai manh ban do (ban do dang an, vd. trang tim can tren dien thoai) - goi setStyle() khi hien.
    if (opts.tiles !== false) setStyle(map, opts.style);
    // 12/12: chua tai manh -> van hien san dong ghi cong Esri; neu khong, dong chu xuat hien luc tai manh lam o ghi cong dai ra
    // (Lighthouse do CLS 0.011 o trang chu). Leaflet dem so lan them cung 1 chuoi nen lop manh them sau khong doi gi.
    else map.attributionControl.addAttribution(ATTR);
    return map;
  }

  // 2 kieu nen: 'dusk' = Esri Dark Gray nhuom xanh dem (mac dinh), 'day' = Esri Light Gray (thu 4/12: ban do sang + khung danh sach toi).
  var STYLES = { dusk: ['World_Dark_Gray_Base', 'World_Dark_Gray_Reference'], day: ['World_Light_Gray_Base', 'World_Light_Gray_Reference'] };
  function setStyle(map, style) {
    style = STYLES[style] ? style : DEF;
    if (map._ppStyle === style) return;
    var el = map.getContainer();
    el.classList.toggle('dusk', style === 'dusk');
    el.classList.toggle('day', style === 'day');
    (map._ppTiles || []).forEach(function (l) { map.removeLayer(l); });
    map._ppTiles = [
      L.tileLayer(ESRI + STYLES[style][0] + '/MapServer/tile/{z}/{y}/{x}', { maxZoom: 18, attribution: ATTR }).addTo(map),
      L.tileLayer(ESRI + STYLES[style][1] + '/MapServer/tile/{z}/{y}/{x}', { maxZoom: 18, pane: 'labels' }).addTo(map),
    ];
    map._ppStyle = style;
  }

  // o.range: nhan "$1.5k–5.1k" (thap nhat – cao nhat cua toa); co the la ham (vd. tat tren dien thoai, nhan chi con gia tu).
  // o.names: ghim dang sang (lien ket voi danh sach) hien them dong ten toa + luon hien du khoang gia; 'always' = moi ghim deu co ten.
  function rangeShort(lo, hi) { return hi && hi > lo ? usdShort(lo) + '–' + usdShort(hi).slice(1) : usdShort(lo); }
  function pinIcon(p, hot, o) {
    o = o || {};
    var named = o.names === 'always' || (hot && o.names); // 'always': trang chu, ten luon hien
    var ranged = (named || (typeof o.range === 'function' ? o.range() : o.range)) && p.max && p.max > p.p;
    var detail = (ranged ? usd(p.p) + ' – ' + usd(p.max) : T('từ ', 'from ', '') + usd(p.p) + (lang === 'ja' ? '〜' : '')) + (p.n > 1 ? ' · ' + p.n + T(' căn', ' homes', '件') : '');
    var vis = ranged ? rangeShort(p.p, p.max) : usdShort(p.p) + (p.n > 1 ? '·' + p.n : '');
    // Nhan doc man hinh phai CHUA chu dang hien tren ghim (ten + "$1.9k–4.2k") roi moi toi chi tiet (Lighthouse label-content-name-mismatch).
    var label = esc((named ? p.name + ' ' + vis : vis + ' ' + p.name) + ', ' + detail);
    var price = ranged ? esc(rangeShort(p.p, p.max)) : esc(usdShort(p.p)) + (p.n > 1 ? '<small>·' + p.n + '</small>' : '');
    var html = '<button type="button" class="pin' + (hot ? ' is-hot' : '') + (named ? ' pin--named' : '') + '" data-pid="' + p.id + '" aria-label="' + label + '">' +
      (named ? '<span class="pin__name">' + esc(p.name) + '</span> ' : '') + '<span class="pin__p">' + price + '</span></button>';
    return L.divIcon({ className: 'pin-wrap', html: html, iconSize: [0, 0] });
  }

  var ARROW = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';
  function span(r, unit) { return r ? (r[0] === r[1] ? r[0] : r[0] + '–' + r[1]) + unit : ''; }
  function bedsText(b) {
    if (!b) return '';
    if (!b[1]) return T('Studio', 'Studio', 'スタジオ');
    return lang === 'ja' ? span(b, 'LDK') : span(b, T(' phòng ngủ', b[1] > 1 ? ' bedrooms' : ' bedroom', ''));
  }

  function liftHtml(p, extra) {
    extra = extra || {};
    var range = p.max && p.max !== p.p ? usd(p.p) + ' – ' + usd(p.max) : usd(p.p);
    var facts = [bedsText(p.b), span(p.a, ' m²')].filter(Boolean).join(' · ');
    var dong = vnd(p.p, p.max);
    return '<div class="lift__card">' +
      (extra.photo ? '<a class="lift__ph" href="' + esc(p.url) + '" tabindex="-1"><img src="' + esc(extra.photo) + '" alt="" width="400" height="300"></a>' : '') +
      '<div class="lift__b"><span class="lift__p">' + range + '<small>' + T('/tháng', '/month', '/月') + '</small></span>' +
      (dong ? '<span class="lift__vnd">' + dong + '</span>' : '') +
      '<span class="lift__n">' + esc(p.name) + '</span>' +
      (facts ? '<span class="lift__f">' + esc(facts) + '</span>' : '') +
      '<span class="lift__m">' + (extra.meta ? esc(extra.meta) + ' · ' : '') + p.n + T(' căn đang trống', p.n === 1 ? ' home available' : ' homes available', '件の空室') + '</span>' +
      '<span class="lift__near" data-near-for="' + p.id + '" aria-live="polite"></span>' +
      '<a class="lift__go" href="' + esc(p.url) + '">' + T('Xem tòa nhà', 'View building', '建物を見る') + ARROW + '</a></div></div>';
  }

  // Sieu thi gan nhat (tai khi mo the, nho lai theo toa) - "khoanh khac" cua trang: gia tren mat ho + may phut di bo.
  var nearCache = {};
  // done(): goi sau khi dong sieu thi duoc chen (the cao them ~40px, mo rong len tren) de lop ghim tinh lai vung bi che.
  function fillNear(pid, root, done) {
    var put = function (m) {
      var el = root && root.querySelector('[data-near-for="' + pid + '"]');
      if (el && m) { el.innerHTML = '<span class="lift__nk">' + (m.type === 13 ? T('Chợ gần nhất', 'Nearest market', '最寄りの市場') : m.type === 102 ? T('Trung tâm thương mại gần nhất', 'Nearest shopping mall', '最寄りのショッピングモール') : T('Siêu thị gần nhất', 'Nearest supermarket', '最寄りのスーパー')) + '</span>' + esc(m.name) + ' · ' + esc(m.walk); if (done) done(); }
    };
    if (pid in nearCache) { put(nearCache[pid]); return; }
    fetch('/api/near?lang=' + lang + '&pid=' + pid, { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : { market: null }; })
      .then(function (j) { nearCache[pid] = j.market || null; put(nearCache[pid]); })
      .catch(function () { /* the van du thong tin */ });
  }

  /**
   * Lop ghim co gom cum theo khoang cach man hinh (chu nhat opts.gapX x opts.gapY px). pins: [{id,lat,lng,p,n,name,url}].
   * opts.onHover(pid|null), opts.onClick(pid) -> tra true de chan the noi mac dinh, opts.extra(pid) -> {photo, meta}.
   */
  function pinLayer(map, pins, opts) {
    opts = opts || {};
    var layer = L.layerGroup().addTo(map);
    var markers = {}, hot = null, popup = L.popup({ className: 'lift', closeButton: true, autoPan: true, autoPanPadding: [40, 40], autoPanPaddingTopLeft: opts.padTopLeft || null, offset: [0, -30], maxWidth: 300 });
    var byId = {}; pins.forEach(function (p) { byId[p.id] = p; });
    var canHover = window.matchMedia('(hover: hover)').matches;
    var closeT = null, openPid = null, ghost = null;
    // opts.maskPopup: an ghim nam duoi the noi dang mo (trang chu, the mo san). Hop the noi tinh theo toa do khung ban do.
    function popRect() {
      var el = opts.maskPopup && openPid != null && map.hasLayer(popup) && popup.getElement();
      if (!el) return null;
      var c = map.getContainer().getBoundingClientRect(), r = el.getBoundingClientRect();
      return { l: r.left - c.left - 46, r: r.right - c.left + 46, t: r.top - c.top - 6, b: r.bottom - c.top + 34 };
    }

    function openLift(p) {
      clearTimeout(closeT);
      var same = openPid === p.id && map.hasLayer(popup);
      openPid = p.id;
      popup.setLatLng([p.lat, p.lng]).setContent(liftHtml(p, opts.extra ? opts.extra(p.id) : null));
      if (!map.hasLayer(popup)) popup.openOn(map);
      highlight(p.id); // ghim dang mo the: to vang
      if (opts.maskPopup && !same) draw();
      fillNear(p.id, popup.getElement(), opts.maskPopup && !same ? function () { if (openPid === p.id) draw(); } : null);
    }
    map.on('popupclose', function (e) {
      if (e.popup !== popup) return;
      var was = openPid; openPid = null;
      if (hot === was) highlight(null);
      if (opts.maskPopup) draw();
    });
    function highlight(pid) {
      if (hot === pid) return;
      var prev = hot; hot = pid;
      [prev, pid].forEach(function (id) {
        var mk = id != null && markers[id];
        if (!mk || !byId[id]) return; // toa khong con trong danh sach hien tai
        if (mk._cluster) { var ce = mk.getElement && mk.getElement(), cb = ce && ce.querySelector('.clu'); if (cb) cb.classList.toggle('is-hot', hot === id && !opts.names); }
        else { mk.setIcon(pinIcon(byId[id], hot === id, opts)); placeOff(mk); }
      });
      // opts.names: toa nam trong cum -> tam hien 1 ghim rieng (ten + khoang gia) dung vi tri toa, de len tren cum.
      if (ghost) { map.removeLayer(ghost); ghost = null; }
      var hm = pid != null && markers[pid], hp = byId[pid];
      if (opts.names && hm && hm._cluster && hp) ghost = L.marker([hp.lat, hp.lng], { icon: pinIcon(hp, true, opts), interactive: false, keyboard: false, zIndexOffset: 2000 }).addTo(map);
    }
    // opts.cluster === false (trang tim can, 24 toa/trang): khong gom cum. Nhan nao de len nhan da dat thi day lech len/xuong/ngang
    // (thu tu = thu tu danh sach, toa gia cao giu cho truoc), them vach mo + cham vang noi ve dung vi tri toa.
    function declutter() {
      var placed = [], mc = map.getContainer().getBoundingClientRect();
      // opts.avoid(rect theo toa do khung ban do) -> true = cho do bi che (lop chu, mep, nut): khong dat nhan vao.
      var bad = function (q) { return opts.avoid ? opts.avoid({ l: q.l - mc.left, r: q.r - mc.left, t: q.t - mc.top, b: q.b - mc.top }) : false; };
      pins.forEach(function (p) {
        var mk = markers[p.id]; if (!mk || mk._cluster) return;
        mk._ppOff = null; placeOff(mk);
        var el = mk.getElement && mk.getElement(), b = el && el.querySelector('.pin'); if (!b) return;
        var r = b.getBoundingClientRect(), s = r.height + 4, sx = r.width / 2 + 4, pick = null;
        var cands = [];
        [0, 1, -1, 2, -2].forEach(function (kx) { [0, -1, 1, -2, 2, -3, 3].forEach(function (ky) { cands.push([kx * sx, ky * s]); }); });
        cands.sort(function (a, b) { return Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]); });
        for (var i = 0; i < cands.length && !pick; i++) {
          var c = cands[i], q = { l: r.left + c[0] - 2, r: r.right + c[0] + 2, t: r.top + c[1] - 2, b: r.bottom + c[1] + 2 };
          if (!placed.some(function (o) { return q.l < o.r && o.l < q.r && q.t < o.b && o.t < q.b; }) && !bad(q)) pick = { c: c, q: q };
        }
        if (!pick) pick = { c: [0, 0], q: { l: r.left, r: r.right, t: r.top, b: r.bottom } };
        placed.push(pick.q);
        if (pick.c[0] || pick.c[1]) { mk._ppOff = { dx: pick.c[0], dy: pick.c[1] }; placeOff(mk); }
      });
    }
    function placeOff(mk) {
      var el = mk.getElement && mk.getElement(); if (!el) return;
      var b = el.querySelector('.pin'), o = mk._ppOff;
      if (mk._ppLead) { layer.removeLayer(mk._ppLead); mk._ppLead = null; }
      if (!b) return;
      b.style.left = o ? o.dx + 'px' : ''; b.style.top = o ? o.dy + 'px' : '';
      b.classList.toggle('pin--off', !!o);
      if (!o) return;
      // Vach + cham nam o shadowPane (duoi markerPane): khong bao gio de len nhan cua toa khac.
      var tx = o.dx, ty = o.dy - b.offsetHeight / 2;
      var html = '<i class="pin__lead" style="width:' + Math.hypot(tx, ty).toFixed(1) + 'px;transform:rotate(' + (Math.atan2(ty, tx) * 180 / Math.PI).toFixed(1) + 'deg)"></i>';
      mk._ppLead = L.marker(mk.getLatLng(), { icon: L.divIcon({ className: 'lead-wrap', html: html, iconSize: [0, 0] }), pane: 'shadowPane', interactive: false, keyboard: false }).addTo(layer);
    }
    // Gom cum tham lam theo khoang cach man hinh (hinh chu nhat gapX x gapY) de 2 nhan khong de len nhau.
    // Hat giong = toa nhieu can nhat; cum dat tai hat giong. opts.gapX/gapY (px); opts.mask(containerPoint) -> true = an (nam duoi lop chu).
    function draw() {
      layer.clearLayers(); markers = {};
      if (ghost) { map.removeLayer(ghost); ghost = null; }
      var z = map.getZoom();
      var gx = opts.gapX || 96, gy = opts.gapY || 44, mask = opts.mask, seeds = [], near = [], pr = popRect();
      // Khoang cach hinh chu nhat (Chebyshev): nhan gia rong <= gx, cao 26px va ghim le neo cao hon cum 18px -> gy >= 44 thi 2 nhan khong bao gio cham nhau.
      var d2 = function (a, b) { return Math.max(Math.abs(a.x - b.x) / gx, Math.abs(a.y - b.y) / gy); };
      // opts.solo: 1 toa luon hien rieng (the noi mo san). Toa nam sat no nhap vao cum gan nhat de so dem van du.
      var solo = opts.solo != null && byId[opts.solo] ? byId[opts.solo] : null;
      var soloPt = solo && z < 16 ? map.project([solo.lat, solo.lng], z) : null;
      pins.slice().sort(function (a, b) { return (b.n || 0) - (a.n || 0) || a.id - b.id; }).forEach(function (p) {
        if (solo && p.id === solo.id) return;
        var pt = map.project([p.lat, p.lng], z);
        if (z < 16 && opts.cluster !== false) {
          if (soloPt && d2(pt, soloPt) < 1) { near.push({ p: p, pt: pt }); return; }
          for (var i = 0; i < seeds.length; i++) if (d2(pt, seeds[i].pt) < 1) { seeds[i].g.push(p); return; }
        }
        seeds.push({ pt: pt, g: [p] });
      });
      near.forEach(function (o) {
        var best = null, bd = Infinity;
        seeds.forEach(function (s) { var d = d2(o.pt, s.pt); if (d < bd && d2(s.pt, soloPt) >= 1) { bd = d; best = s; } });
        if (best) best.g.push(o.p); else seeds.push({ pt: o.pt, g: [o.p] });
      });
      if (solo) seeds.push({ pt: soloPt || map.project([solo.lat, solo.lng], z), g: [solo] });
      seeds.forEach(function (s) {
        var g = s.g;
        var cp = (mask || pr) && map.latLngToContainerPoint([g[0].lat, g[0].lng]);
        if (mask && mask(cp)) return;
        if (pr && cp.x > pr.l && cp.x < pr.r && cp.y > pr.t && cp.y < pr.b && !g.some(function (q) { return q.id === openPid; })) return;
        if (g.length === 1) {
          var p = g[0];
          var m = L.marker([p.lat, p.lng], { icon: pinIcon(p, hot === p.id, opts), keyboard: false, riseOnHover: true });
          m.on('click', function () { if (!(opts.onClick && opts.onClick(p.id))) openLift(p); });
          if (canHover) {
            m.on('mouseover', function () { opts.onHover && opts.onHover(p.id); openLift(p); });
            m.on('mouseout', function () { opts.onHover && opts.onHover(null); });
          }
          markers[p.id] = m; m.addTo(layer);
        } else {
          var min = Infinity, max = 0;
          g.forEach(function (p) { if (p.p && p.p < min) min = p.p; if ((p.max || p.p) > max) max = p.max || p.p; });
          var lat = g[0].lat, lng = g[0].lng; // cum dat tai ghim hat giong: giu khoang cach toi thieu giua cac nhan
          var html = '<button type="button" class="clu" aria-label="' + g.length + T(' tòa nhà, giá từ ', ' buildings, from ', '棟、') + usd(min) + (lang === 'ja' ? '〜' : '') + '"><span class="clu__n">' + g.length + '</span>' + (opts.range ? esc(rangeShort(min, max)) : esc(usdShort(min)) + (lang === 'ja' ? '〜' : '+')) + '</button>';
          var c = L.marker([lat, lng], { icon: L.divIcon({ className: 'clu-wrap', html: html, iconSize: [0, 0] }), keyboard: false });
          c.on('click', function () { var b = L.latLngBounds(g.map(function (p) { return [p.lat, p.lng]; })); map.flyToBounds(b.pad(0.35), { maxZoom: Math.min(18, z + 2.5), duration: 0.6 }); });
          c.addTo(layer);
          g.forEach(function (p) { markers[p.id] = c; c._cluster = true; });
        }
      });
      if (opts.cluster === false) declutter();
      if (hot != null) { var h = hot; hot = null; highlight(h); } // ve lai cum/ghim rieng cho toa dang sang
    }
    map.on('zoomend', draw);
    if (opts.mask) map.on('moveend', draw);
    draw();

    // Keyboard: Enter/Space tren ghim (button trong divIcon)
    map.getContainer().addEventListener('keydown', function (e) {
      var b = e.target.closest && e.target.closest('.pin');
      if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); var p = byId[b.getAttribute('data-pid')]; if (p) openLift(p); }
    });

    return {
      // Dong the noi TRUOC khi doi danh sach: popupclose -> highlight(null) can byId cu de ve lai ghim dang sang.
      setPins: function (list) { map.closePopup(); highlight(null); pins = list; byId = {}; pins.forEach(function (p) { byId[p.id] = p; }); draw(); },
      highlight: highlight,
      open: function (pid, noPan) { var p = byId[pid]; if (p) { if (!noPan) map.panTo([p.lat, p.lng], { animate: true }); openLift(p); } },
      // px = [[trai, tren], [phai, duoi]]: chua cho nhan gia (rong ~100px) o mep khung + cac nut/ghi chu de len ban do.
      fit: function (pad, px) { if (!pins.length) return; map.fitBounds(L.latLngBounds(pins.map(function (p) { return [p.lat, p.lng]; })).pad(pad || 0.08), { maxZoom: 16, paddingTopLeft: px && px[0], paddingBottomRight: px && px[1] }); },
      pins: function () { return pins; },
      single: function (pid) { var mk = markers[pid]; return !!(mk && !mk._cluster); },
      solo: function (pid) { opts.solo = pid; draw(); },
      redraw: function () { draw(); },
    };
  }

  return { create: create, setStyle: setStyle, pinLayer: pinLayer, esc: esc, usd: usd, usdShort: usdShort, T: T };
})();
