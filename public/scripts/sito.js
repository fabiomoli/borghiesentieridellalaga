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

  // ESC chiude
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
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
})();