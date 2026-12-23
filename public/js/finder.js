// Trang tim can: bo loc doi ket qua khong tai lai trang (/api/finder), ghim ban do <-> danh sach lien ket, chuyen ban do/danh sach tren dien thoai.
(function () {
  'use strict';
  var root = document.querySelector('[data-finder]');
  if (!root || !window.L || !window.PPMap) return;
  document.documentElement.classList.add('js');
  var lang = document.body.getAttribute('data-lang') || 'en';
  var data = JSON.parse(document.getElementById('finder-data').textContent || '{}');
  var PHOTO = 'https://app.propertyplus.com.vn/back4resi/Photos/';
  var base = root.getAttribute('data-base');
  var scope = root.getAttribute('data-scope') || '';
  var form = root.querySelector('[data-filters]');
  var results = root.querySelector('[data-results]');
  var sum = root.querySelector('[data-sum]');
  var panel = root.querySelector('.finder__panel');
  var mapEl = document.getElementById('fmap');
  var mobile = window.matchMedia('(max-width: 1024px)');

  // Kieu hien thi (thu 4/12): 'dusk' = ban do toi + khung giay; 'day' = ban do sang + khung toi. Script dau trang da gan class tren body.
  var style = document.body.classList.contains('style-day') ? 'day' : (document.body.getAttribute('data-map-style') === 'day' ? 'day' : 'dusk'); // giao dien sang: luon nen sang
  // 9/12/2026 (giong theme WP: ban do mobile chi tai khi bam nut "Ban do"): dien thoai an ban do sau nut "Ban do" nhung
  // khung van du kich thuoc (visibility:hidden) nen Leaflet van tai manh ban do, gianh bang thong voi anh danh sach -> chi tai khi mo.
  var map = PPMap.create(mapEl, { center: data.center, zoom: data.zoom, style: style, zoomSnap: 0.25, tiles: !mobile.matches });
  function tiles() { if (!map._ppStyle) PPMap.setStyle(map, style); }
  var photoOf = function (pid) { var p = byId[pid]; return p && p.ph ? (/^https?:/.test(p.ph) ? p.ph : PHOTO + p.ph) : ''; };
  var byId = {};
  function index(pins) { byId = {}; pins.forEach(function (p) { byId[p.id] = p; }); }
  index(data.pins || []);

  function plateOf(pid) { return results.querySelector('.plate[data-pid="' + pid + '"]'); }
  function setHot(pid) {
    results.querySelectorAll('.plate.is-hot').forEach(function (el) { if (String(el.getAttribute('data-pid')) !== String(pid)) el.classList.remove('is-hot'); });
    if (pid != null) { var el = plateOf(pid); if (el) el.classList.add('is-hot'); }
  }
  // Re vao ghim -> danh sach chay toi toa do ngay (tre 120ms de khong giat khi chuot luot qua nhieu ghim).
  // Le trong khi fit: nhan gia khong bi cat o mep, khong nam duoi nut Kieu (tren) / ghi chu + nut Danh sach (duoi, dien thoai).
  function fitMap() { layer.fit(0.03, mobile.matches ? [[48, 70], [48, 150]] : [[64, 76], [64, 84]]); }
  var scrollT = null;
  function revealPlate(pid) {
    clearTimeout(scrollT);
    if (pid == null || mobile.matches) return;
    scrollT = setTimeout(function () { var el = plateOf(pid); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 120);
  }
  var layer = PPMap.pinLayer(map, data.pins || [], {
    // Dien thoai: 24 nhan khoang gia (~100px) khong vua khung 390px -> chi hien gia tu; cham/re vao thi hien du ten + khoang gia.
    range: function () { return !mobile.matches; }, names: true, cluster: false, padTopLeft: [16, 72],
    extra: function (pid) { var p = byId[pid]; return { photo: photoOf(pid), meta: '' }; },
    onHover: function (pid) { setHot(pid); revealPlate(pid); },
    onClick: function (pid) {
      // Toa co trong trang danh sach hien tai (may tinh): cuon toi + sang len, van mo the noi.
      var el = plateOf(pid);
      if (el && !mobile.matches) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); setHot(pid); }
      return false;
    },
  });
  if (data.fit && (data.pins || []).length) fitMap();
  if (mobile.addEventListener) mobile.addEventListener('change', function () { layer.redraw(); }); // xoay may / doi co cua so: doi nhan day du <-> gon

  // Danh sach -> ghim
  results.addEventListener('mouseover', function (e) { var el = e.target.closest('.plate'); if (el) layer.highlight(Number(el.getAttribute('data-pid'))); });
  results.addEventListener('mouseleave', function () { layer.highlight(null); });
  results.addEventListener('focusin', function (e) { var el = e.target.closest('.plate'); if (el) layer.highlight(Number(el.getAttribute('data-pid'))); });

  // Mo thang trang /page/N (H1 co so trang, link ve trang dau, khong co bai viet): doi so theo trang dang xem; bo loc moi = lai tu trang 1.
  var pgNo = root.querySelector('[data-pgno]'), first = root.querySelector('[data-first]');
  var title0 = pgNo ? document.title.replace(pgNo.textContent, '') : '';
  function setPage(n) {
    if (!pgNo) return;
    var now = n > 1 ? PPMap.T(' – Trang ' + n, ' – Page ' + n, '（' + n + 'ページ目）') : '';
    document.title = title0 + now; pgNo.textContent = now;
    pgNo.hidden = n < 2; if (first) first.hidden = n < 2;
  }

  // ---- Bo loc
  function qsFromForm() {
    var fd = new FormData(form), q = new URLSearchParams();
    fd.forEach(function (v, k) {
      if (!v || k === 'q') return; // q: o tim ten toa nha (search.js), khong phai bo loc
      if (k === 'sort' && v === '2') return;
      if (k === 'district' && scope) return; // trang khu vuc: quan da co dinh trong URL
      if (k === 'budget') { var ab = String(v).split('-'); if (ab[0]) q.set('price_from', ab[0]); if (ab[1]) q.set('price_to', ab[1]); return; }
      q.set(k, v);
    });
    return q;
  }
  var ctrl = null;
  function run(pushUrl) {
    var q = qsFromForm();
    var pageUrl = base + (q.toString() ? '?' + q : '');
    var api = new URLSearchParams(q); api.set('lang', lang); api.set('base', base); if (scope) api.set('scope', scope);
    if (ctrl) ctrl.abort();
    ctrl = new AbortController();
    results.classList.add('is-loading');
    results.setAttribute('aria-busy', 'true');
    fetch('/api/finder?' + api, { signal: ctrl.signal })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) {
        results.innerHTML = j.html; sum.textContent = j.summary;
        index(j.pins || []); layer.setPins(j.pins || []);
        if ((j.pins || []).length) fitMap(); // ban do = cac toa cua trang dang xem
        if (pushUrl) history.pushState({ q: q.toString() }, '', pageUrl);
        setPage(1);
        panel.scrollTo({ top: Math.max(0, form.offsetTop - 12), behavior: 'smooth' });
      })
      .catch(function (e) { if (e.name !== 'AbortError') { sum.textContent = PPMap.T('Chưa tải được kết quả. Vui lòng thử lại.', 'Results did not load. Please try again.', '結果を読み込めませんでした。再度お試しください。'); } })
      .then(function () { results.classList.remove('is-loading'); results.removeAttribute('aria-busy'); });
  }
  form.addEventListener('change', function (e) {
    var sel = e.target;
    if (sel.name === 'q') return;
    if (sel.name === 'district' && sel.hasAttribute('data-nav')) {
      // Doi quan = sang trang quan do (URL SEO), giu cac bo loc khac.
      var opt = sel.options[sel.selectedIndex], href = opt && opt.getAttribute('data-href');
      if (href) { var q = qsFromForm(); q.delete('district'); location.href = href + (q.toString() ? '?' + q : ''); return; }
    }
    run(true);
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); run(true); });
  window.addEventListener('popstate', function () { if (!window.ppSheet) location.reload(); }); // ppSheet: nut Quay lai chi dong khung tim (search.js)

  // Phan trang trong danh sach: tai bang JS, giu ban do
  results.addEventListener('click', function (e) {
    var a = e.target.closest('.pager a');
    if (!a) return;
    var u = new URL(a.href, location.href);
    var m = u.pathname.match(/\/page\/(\d+)$/);
    if (pgNo && !m) return; // dang o trang /page/N ma ve trang dau: mo han trang dau de co du bai viet
    e.preventDefault();
    var api = new URLSearchParams(u.search); api.set('lang', lang); api.set('base', base); if (scope) api.set('scope', scope); if (m) api.set('page', m[1]);
    results.classList.add('is-loading');
    fetch('/api/finder?' + api).then(function (r) { return r.json(); }).then(function (j) {
      results.innerHTML = j.html; history.pushState({}, '', u.pathname + u.search); setPage(m ? Number(m[1]) : 1);
      index(j.pins || []); layer.setPins(j.pins || []); if ((j.pins || []).length) fitMap();
      panel.scrollTo({ top: Math.max(0, form.offsetTop - 12), behavior: 'smooth' });
      if (mobile.matches) window.scrollTo({ top: 0, behavior: 'smooth' });
    }).catch(function () { location.href = a.href; }).then(function () { results.classList.remove('is-loading'); });
  });

  // ---- Nut thu kieu hien thi (de chon phong cach; luu tren trinh duyet)
  root.querySelectorAll('[data-style-set]').forEach(function (b) {
    b.setAttribute('aria-pressed', String(b.getAttribute('data-style-set') === style));
    b.addEventListener('click', function () {
      style = b.getAttribute('data-style-set');
      document.body.classList.toggle('style-day', style === 'day');
      try { localStorage.setItem('pp-finder-style', style); } catch (e) { /* trinh duyet chan luu */ }
      root.querySelectorAll('[data-style-set]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      PPMap.setStyle(map, style);
    });
  });

  // ---- Dien thoai: chuyen ban do / danh sach
  var tog = root.querySelector('[data-view-toggle]');
  tog.addEventListener('click', function () {
    var on = !document.body.classList.contains('show-map');
    document.body.classList.toggle('show-map', on);
    tog.setAttribute('aria-pressed', String(on));
    if (on) { tiles(); setTimeout(function () { map.invalidateSize(); }, 30); }
  });
  mobile.addEventListener('change', function () { document.body.classList.remove('show-map'); if (!mobile.matches) tiles(); setTimeout(function () { map.invalidateSize(); }, 30); });
})();
