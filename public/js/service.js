// Trang Dich vu / Chu nha: video (chi tai YouTube khi bam), form dang ky dich vu, form dang ky cho thue (kem anh, thu nho truoc khi gui).
(function () {
  'use strict';
  var lang = document.body.getAttribute('data-lang') || 'en';
  var T = function (vi, en, ja) { return lang === 'vi' ? vi : lang === 'ja' ? ja : en; };

  // ---- Video: thay anh bia bang khung YouTube khi bam (khong nap YouTube truoc)
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-yt]');
    if (!b) return;
    var ph = b.querySelector('.vid__ph');
    var f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(b.getAttribute('data-yt')) + '?autoplay=1&rel=0';
    f.title = b.getAttribute('aria-label') || 'Video';
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    ph.innerHTML = '';
    ph.appendChild(f);
    b.classList.add('is-playing');
    b.removeAttribute('data-yt');
  });

  // ---- Anh can ho (form chu nha): thu ve canh dai 1600px, JPEG 0.82 -> base64 (giong PhotoList cua ban goc nhung nhe hon nhieu)
  var photos = [];
  var MAX = 10;
  function shrink(file) {
    return new Promise(function (ok) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var s = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight));
        var c = document.createElement('canvas');
        c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        ok(c.toDataURL('image/jpeg', 0.82));
      };
      im.onerror = function () { URL.revokeObjectURL(url); ok(null); };
      im.src = url;
    });
  }
  function paintThumbs(list) {
    list.innerHTML = photos.map(function (src, i) {
      return '<li><img src="' + src + '" alt=""><button type="button" data-rm="' + i + '" aria-label="' + T('Bỏ ảnh', 'Remove photo', '写真を削除') + ' ' + (i + 1) + '">×</button></li>';
    }).join('');
  }
  function addFiles(files, list) {
    var arr = Array.prototype.filter.call(files || [], function (f) { return /^image\//.test(f.type); }).slice(0, MAX - photos.length);
    Promise.all(arr.map(shrink)).then(function (out) {
      out.forEach(function (s) { if (s) photos.push(s); });
      paintThumbs(list);
    });
  }
  document.querySelectorAll('[data-drop]').forEach(function (zone) {
    var input = zone.querySelector('[data-photos]'), list = zone.parentNode.querySelector('[data-thumbs]');
    input.addEventListener('change', function () { addFiles(input.files, list); input.value = ''; });
    ['dragenter', 'dragover'].forEach(function (ev) { zone.addEventListener(ev, function (e) { e.preventDefault(); zone.classList.add('is-over'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { zone.addEventListener(ev, function (e) { e.preventDefault(); zone.classList.remove('is-over'); }); });
    zone.addEventListener('drop', function (e) { addFiles(e.dataTransfer && e.dataTransfer.files, list); });
    list.addEventListener('click', function (e) {
      var b = e.target.closest('[data-rm]');
      if (!b) return;
      photos.splice(Number(b.getAttribute('data-rm')), 1);
      paintThumbs(list);
    });
  });

  // ---- Gui form
  document.querySelectorAll('form[data-sform]').forEach(function (f) {
    var kind = f.getAttribute('data-sform');
    var msg = f.querySelector('.vform__msg'), btn = f.querySelector('button[type="submit"]');
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var body = {};
      new FormData(f).forEach(function (v, k) { if (typeof v === 'string') body[k] = v; });
      body.DongYDieuKhoan = !!f.querySelector('[name="DongYDieuKhoan"]:checked');
      if (kind === 'svc') {
        body.InputPrice = Array.prototype.map.call(f.querySelectorAll('[data-svc-name]'), function (el) {
          // Gui chu dang hien (vd "Có", "01 buổi/ tuần"), khong gui ma 1/0: server gom thanh doan chu gui cho chuyen vien.
          var v = el.tagName === 'SELECT' ? ((el.options[el.selectedIndex] || {}).text || '') : el.value;
          return { name: el.getAttribute('data-svc-name'), type: Number(el.getAttribute('data-svc-type')) || 0, value: v };
        });
        body.FavoriteLink = location.origin + location.pathname + location.search;
      } else {
        body.IsNegotiatePrice = !!f.querySelector('[name="IsNegotiatePrice"]:checked');
        body.PhotoList = photos.slice();
        body.FavoriteLink = location.href;
      }
      body.LeadSource = window.ppLeadSource ? window.ppLeadSource() : null; // nguon khach (site.js, 22/12)
      f.querySelectorAll('[aria-invalid]').forEach(function (el) { el.removeAttribute('aria-invalid'); });
      btn.disabled = true; btn.classList.add('is-busy');
      fetch((kind === 'svc' ? '/api/svc-register' : '/api/owner-register') + '?lang=' + lang, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          msg.hidden = false; msg.textContent = j.message || '';
          msg.className = 'vform__msg ' + (j.ok ? 'is-ok' : 'is-err');
          if (j.ok) { f.reset(); photos = []; f.querySelectorAll('[data-thumbs]').forEach(paintThumbs); if (!j.dryRun && window.ppTrackConversion) window.ppTrackConversion(); }
          else if (j.field) { var el = f.querySelector('[name="' + j.field + '"]'); if (el) { el.setAttribute('aria-invalid', 'true'); el.focus(); } }
        })
        .catch(function () { msg.hidden = false; msg.className = 'vform__msg is-err'; msg.textContent = T('Chưa gửi được. Vui lòng thử lại hoặc gọi cho chúng tôi.', 'This did not send. Please try again or call us.', '送信できませんでした。再度お試しいただくか、お電話ください。'); })
        .then(function () { btn.disabled = false; btn.classList.remove('is-busy'); });
    });
  });
})();
