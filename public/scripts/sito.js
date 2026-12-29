(function () {
  'use strict';

  // ── Toggle sidebar mobile (event delegation: robusto a re-render) ──
  document.addEventListener('click', function (e) {
    // Hamburger
    if (e.target.closest && e.target.closest('#hamburger')) {
      var sb = document.getElementById('sidebar');
      var ov = document.getElementById('overlay');
      if (!sb) { console.warn('[sito] #sidebar mancante'); return; }
      var open = !sb.classList.contains('open');
      sb.classList.toggle('open', open);
      if (ov) ov.classList.toggle('active', open);
      var hb = document.getElementById('hamburger');
      if (hb) hb.setAttribute('aria-expanded', String(open));
      return;
    }
    // Overlay: chiudi
    if (e.target.closest && e.target.closest('#overlay')) {
      var sb2 = document.getElementById('sidebar');
      var ov2 = document.getElementById('overlay');
      if (sb2) sb2.classList.remove('open');
      if (ov2) ov2.classList.remove('active');
      var hb2 = document.getElementById('hamburger');
      if (hb2) hb2.setAttribute('aria-expanded', 'false');
      return;
    }
  });

  // ESC chiude lightbox (se aperta) oppure sidebar
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      var lb = document.getElementById('bslg-loc-lb');
      if (lb && lb.classList.contains('bslg-open')) {
        lb.classList.remove('bslg-open');
        return;
      }
      var sb = document.getElementById('sidebar');
      var ov = document.getElementById('overlay');
      if (sb) sb.classList.remove('open');
      if (ov) ov.classList.remove('active');
    }
  });

  // ── Sottomenu sidebar ──
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-submenu]');
    if (!btn) return;
    if (e.target.closest('a')) return; // il click sul link naviga, non toggla
    var id = btn.getAttribute('data-submenu');
    var sm = document.getElementById(id);
    if (!sm) return;
    var wasOpen = sm.classList.contains('open');
    document.querySelectorAll('.sidebar__submenu').forEach(function (x) { x.classList.remove('open'); });
    document.querySelectorAll('[data-submenu]').forEach(function (b) {
      b.setAttribute('aria-expanded', 'false');
      var ch = b.querySelector('.chevron'); if (ch) ch.classList.remove('open');
    });
    if (!wasOpen) {
      sm.classList.add('open');
      btn.setAttribute('aria-expanded', 'true');
      var ch = btn.querySelector('.chevron'); if (ch) ch.classList.add('open');
    }
  });

  // Apri il sottomenu del link attivo (nav-active)
  document.addEventListener('DOMContentLoaded', function () {
    var attivo = document.querySelector('.sidebar__nav a.nav-active');
    if (!attivo) return;
    var sm = attivo.closest('.sidebar__submenu');
    if (!sm) return;
    sm.classList.add('open');
    var btn = document.querySelector('[data-submenu="' + sm.id + '"]');
    if (btn) {
      btn.setAttribute('aria-expanded', 'true');
      var ch = btn.querySelector('.chevron'); if (ch) ch.classList.add('open');
    }
  });

  // ── Barra "In questa pagina" (.bsl-nav): toggle mobile ──
  document.addEventListener('click', function (ev) {
    var nav = document.querySelector('.bsl-nav');
    if (!nav) return;
    var btn = ev.target.closest && ev.target.closest('.bsl-nav-btn');
    if (btn) {
      var open = nav.classList.toggle('bsl-open');
      btn.setAttribute('aria-expanded', String(open));
      return;
    }
    if ((ev.target.closest && ev.target.closest('.bsl-nav a')) || !nav.contains(ev.target)) {
      nav.classList.remove('bsl-open');
      var navBtn = nav.querySelector('.bsl-nav-btn');
      if (navBtn) navBtn.setAttribute('aria-expanded', 'false');
    }
  });

  // ── Scroll dolce sui link delle sezioni (#bsl-sez-*) ──
  document.addEventListener('click', function (e) {
    var link = e.target.closest && e.target.closest('.bsl-nav-menu a');
    if (!link) return;
    var targetId = link.getAttribute('href');
    if (!targetId || targetId.charAt(0) !== '#') return;
    var dest = document.querySelector(targetId);
    if (!dest) return;
    e.preventDefault();
    e.stopPropagation();
    dest.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(function () {
      if (history.replaceState) history.replaceState(null, null, targetId);
    }, 300);
  });

  // ── Lightbox immagini con data-full ──
  var lbEl = null;
  function ottimizzaImmagine(url, w) {
    if (!url || String(url).indexOf('data:') === 0) return url;
    if (url.indexOf('res.cloudinary.com') >= 0 && url.indexOf('/upload/') >= 0) {
      return url.replace('/upload/', '/upload/w_' + w + ',c_limit,f_auto,q_auto/');
    }
    return 'https://wsrv.nl/?url=' + encodeURIComponent(url) + '&w=' + w + '&output=webp&q=80&default=' + encodeURIComponent(url);
  }
  function assicuraLightbox() {
    if (lbEl) return lbEl;
    lbEl = document.createElement('div');
    lbEl.id = 'bslg-loc-lb';
    var img = document.createElement('img');
    var spinner = document.createElement('div');
    spinner.className = 'bslg-lb-spinner';
    lbEl.appendChild(img);
    lbEl.appendChild(spinner);
    lbEl.addEventListener('click', function () { lbEl.classList.remove('bslg-open'); });
    document.body.appendChild(lbEl);
    return lbEl;
  }
  window.apriLightbox = function (url) {
    if (!url) return;
    var lb = assicuraLightbox();
    var img = lb.firstChild;
    var vw = window.innerWidth || 1200;
    var dpr = window.devicePixelRatio || 1;
    var w = Math.min(2400, Math.max(1200, Math.round(vw * dpr)));
    var target = ottimizzaImmagine(url, w);

    lb.classList.add('bslg-open');
    if (img.getAttribute('data-loaded') === target) return;

    img.removeAttribute('data-loaded');
    img.removeAttribute('src');
    img.alt = '';
    lb.classList.add('bslg-loading');

    var pre = new Image();
    pre.onload = function () {
      img.src = target;
      img.setAttribute('data-loaded', target);
      lb.classList.remove('bslg-loading');
    };
    pre.onerror = function () {
      img.src = url;
      img.setAttribute('data-loaded', url);
      lb.classList.remove('bslg-loading');
    };
    pre.src = target;
  };
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || t.nodeType !== 1) return;
    var a = t.closest && t.closest('a[href]');
    if (a) {
      var href = a.getAttribute('href');
      if (href && href.charAt(0) !== '#') return;
    }
    var node = t.closest && t.closest('[data-full]');
    if (!node) return;
    ev.preventDefault();
    window.apriLightbox(node.getAttribute('data-full'));
  });
})();