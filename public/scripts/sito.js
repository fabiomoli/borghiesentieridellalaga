(function () {
  // Sottomenu toggle
  document.querySelectorAll('[data-submenu]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('a')) return;
      var id = btn.getAttribute('data-submenu');
      var sm = document.getElementById(id);
      if (!sm) return;
      var open = sm.classList.contains('open');
      document.querySelectorAll('.sidebar__submenu').forEach(function (x) { x.classList.remove('open'); });
      document.querySelectorAll('[data-submenu]').forEach(function (b) {
        b.setAttribute('aria-expanded', 'false');
        var ch = b.querySelector('.chevron'); if (ch) ch.classList.remove('open');
      });
      if (!open) {
        sm.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
        var ch = btn.querySelector('.chevron'); if (ch) ch.classList.add('open');
      }
    });
  });

  // Apri il sottomenu del link attivo
  var attivo = document.querySelector('.sidebar__nav a.nav-active');
  if (attivo) {
    var sm = attivo.closest('.sidebar__submenu');
    if (sm) {
      sm.classList.add('open');
      var btn = document.querySelector('[data-submenu="' + sm.id + '"]');
      if (btn) { btn.setAttribute('aria-expanded', 'true'); var ch = btn.querySelector('.chevron'); if (ch) ch.classList.add('open'); }
    }
  }
})();