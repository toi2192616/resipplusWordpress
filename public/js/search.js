// O tim ten toa nha / dia chi (viec 36): goi y khi go; dien thoai va may tinh bang mo khung tim toan man hinh, nut Quay lai cua may dong khung.
// site.js chi tai file nay (va css/search.css) khi khach bam vao o. HTML goi y do may chu dung san va da ma hoa (/api/search, src/search.mjs).
(function () {
  'use strict';
  var lang = document.body.getAttribute('data-lang') || 'en';
  var T = function (vi, en, ja) { return lang === 'vi' ? vi : lang === 'ja' ? ja : en; };
  var small = window.matchMedia('(max-width: 640px), (max-width: 1024px) and (pointer: coarse)');
  var CLOSE = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  var cache = {};

  function start(root) {
    if (root._qf) return;
    root._qf = 1;
    var box = root.querySelector('.qf__box'), wrap = root.querySelector('.qf__in'), inp = wrap.querySelector('input');
    var list = document.createElement('div'); list.className = 'qf__list'; list.hidden = true;
    var say = document.createElement('p'); say.className = 'sr'; say.setAttribute('role', 'status');
    var x = document.createElement('button'); x.type = 'button'; x.className = 'qf__x'; x.innerHTML = CLOSE; x.setAttribute('aria-label', T('Xóa chữ đã gõ', 'Clear', '入力を消去')); x.hidden = !inp.value;
    var close = document.createElement('button'); close.type = 'button'; close.className = 'qf__close'; close.textContent = T('Đóng', 'Close', '閉じる'); close.hidden = true;
    var old = wrap.querySelector('.qf__x'); if (old) old.remove();
    wrap.appendChild(x); box.appendChild(close); box.appendChild(list); root.appendChild(say);
    inp.setAttribute('role', 'combobox'); inp.setAttribute('aria-autocomplete', 'list'); inp.setAttribute('aria-expanded', 'false'); inp.setAttribute('aria-controls', 'qf-lb');

    var sheet = false, open = null, active = -1, timer = null, ctrl = null, raised = [], vv = window.visualViewport;
    var opts = function () { return Array.prototype.slice.call(list.querySelectorAll('[role="option"]')); };

    // ---- Danh sach goi y
    function pick(i) {
      var o = opts();
      o.forEach(function (el, k) { el.setAttribute('aria-selected', String(k === i)); });
      active = i;
      if (i < 0 || !o[i]) { inp.removeAttribute('aria-activedescendant'); return; }
      inp.setAttribute('aria-activedescendant', o[i].id);
      o[i].scrollIntoView({ block: 'nearest' });
    }
    // Cao toi day man hinh, hoac toi mep khung cat noi dung (man hinh dau trang chu overflow: hidden).
    function room() {
      if (sheet) { list.style.maxHeight = ''; return; }
      var end = window.innerHeight, bot = box.getBoundingClientRect().bottom, p = box.parentElement;
      for (; p && p !== document.body; p = p.parentElement) {
        if (p === open || !/hidden|clip/.test(getComputedStyle(p).overflowY)) continue;
        var b = p.getBoundingClientRect().bottom;
        if (b - bot < 340) { open = p; p.style.overflow = 'visible'; p.style.zIndex = '5'; } // khung thap: cho danh sach tran ra ngoai
        else end = Math.min(end, b);
      }
      list.style.maxHeight = Math.max(200, Math.min(560, end - bot - 18)) + 'px';
    }
    function hide() { if (open) { open.style.overflow = open.style.zIndex = ''; open = null; } list.hidden = true; inp.setAttribute('aria-expanded', 'false'); pick(-1); }
    function show(j) {
      list.innerHTML = j.html || '';
      active = -1; inp.removeAttribute('aria-activedescendant');
      if (!j.html) { hide(); say.textContent = ''; return; }
      list.hidden = false; list.scrollTop = 0; inp.setAttribute('aria-expanded', String(!!list.querySelector('[role="option"]')));
      room(); say.textContent = j.say || '';
    }
    function ask(now) {
      var v = inp.value.trim();
      x.hidden = !inp.value;
      clearTimeout(timer); if (ctrl) ctrl.abort();
      if (Array.from(v).length < 2 && v !== '湖') { /* mot chu Han co nghia: 湖 = view ho (viec 55) */ hide(); list.innerHTML = ''; say.textContent = ''; return; }
      if (cache[v]) { show(cache[v]); return; }
      timer = setTimeout(function () {
        ctrl = new AbortController();
        fetch('/api/search?lang=' + lang + '&q=' + encodeURIComponent(v), { signal: ctrl.signal, credentials: 'same-origin' })
          .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
          .then(function (j) { if (!j.pending) cache[v] = j; if (inp.value.trim() === v && (sheet || box.contains(document.activeElement))) show(j); })
          .catch(function (e) { if (e.name !== 'AbortError') hide(); }); // loi mang: khong goi y, nhan Enter van sang trang ket qua
      }, now ? 0 : 150);
    }

    // ---- Dien thoai: khung toan man hinh, cao theo phan con thay duoc phia tren ban phim
    function fit() { if (!sheet) return; box.style.height = (vv ? vv.height : window.innerHeight) + 'px'; box.style.top = (vv ? vv.offsetTop : 0) + 'px'; }
    function openSheet() {
      if (sheet) return;
      sheet = true; window.ppSheet = 1;
      root.style.minHeight = root.offsetHeight + 'px'; // giu cho trong bo loc, trang phia sau khong xe dich
      for (var p = box.parentElement; p && p !== document.body; p = p.parentElement) {
        var c = getComputedStyle(p);
        if (c.position !== 'static' && (c.zIndex !== 'auto' || c.isolation === 'isolate')) { raised.push([p, p.style.zIndex]); p.style.zIndex = '3000'; }
      }
      box.classList.add('is-sheet'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', root.querySelector('label').textContent);
      close.hidden = false; list.style.maxHeight = '';
      document.documentElement.classList.add('qf-lock');
      fit(); if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }
      history.pushState({ qf: 1 }, '');
    }
    function closeSheet() {
      if (!sheet) return;
      sheet = false; window.ppSheet = 0;
      box.classList.remove('is-sheet'); ['role', 'aria-modal', 'aria-label'].forEach(function (a) { box.removeAttribute(a); });
      box.style.height = box.style.top = root.style.minHeight = '';
      raised.forEach(function (r) { r[0].style.zIndex = r[1]; }); raised = [];
      close.hidden = true; document.documentElement.classList.remove('qf-lock');
      if (vv) { vv.removeEventListener('resize', fit); vv.removeEventListener('scroll', fit); }
      hide(); inp.blur();
    }
    window.addEventListener('popstate', closeSheet);
    window.addEventListener('pagehide', closeSheet); // trinh duyet giu trang trong bo nho: Quay lai thi thay trang binh thuong
    // Dang mo khung thi thay muc lich su cua khung bang trang moi -> Quay lai ve thang trang truoc, khong phai bam hai lan.
    window.ppGo = function (url) { if (sheet) location.replace(url); else location.href = url; };

    function focused() { if (small.matches) openSheet(); if (inp.value.trim() && list.hidden) ask(true); }
    inp.addEventListener('focus', focused);
    inp.addEventListener('click', focused);
    inp.addEventListener('input', function () { ask(false); });
    x.addEventListener('click', function () { inp.value = ''; ask(true); inp.focus(); });
    close.addEventListener('click', function () { history.back(); });
    inp.addEventListener('keydown', function (e) {
      if (e.isComposing || e.keyCode === 229) return; // dang go dau tieng Viet / chon chu Nhat
      var o = list.hidden ? [] : opts();
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (!o.length) { if (e.key === 'ArrowDown') ask(true); return; }
        e.preventDefault();
        var n = active + (e.key === 'ArrowDown' ? 1 : -1);
        pick(n >= o.length ? -1 : n < -1 ? o.length - 1 : n);
      } else if (e.key === 'Enter' && active >= 0 && o[active]) { e.preventDefault(); o[active].click(); }
      else if (e.key === 'Escape') { if (sheet) history.back(); else if (!list.hidden) { e.preventDefault(); hide(); } }
    });
    list.addEventListener('click', function (e) {
      var a = e.target.closest('a');
      if (!a || !sheet || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault(); window.ppGo(a.href);
    });
    box.addEventListener('focusout', function () { setTimeout(function () { if (!sheet && !box.contains(document.activeElement)) hide(); }, 0); });
    document.addEventListener('pointerdown', function (e) { if (!sheet && !box.contains(e.target)) hide(); });
    window.addEventListener('resize', function () { if (!list.hidden) room(); });
    if (document.activeElement === inp) focused();
  }
  window.ppSearch = start;
})();
