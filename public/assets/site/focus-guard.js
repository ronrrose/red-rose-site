/*
 * Focus guard (WCAG 2.2, 2.4.11 Focus Not Obscured), on every page.
 * The header is fixed at the top, and Rose (bottom right) and the accessibility button (bottom left) are fixed
 * at the bottom. When the keyboard moves focus to a control that one of them would cover, the page scrolls just
 * enough to show it. If Rose's card covers it and the page cannot scroll further, her card closes.
 * Added 2026-12-09 after the accessibility review of the local build.
 */
(function () {
  if (window.__rrFocusGuard) return;
  window.__rrFocusGuard = true;
  var GAP = 8;
  function fixedTop(el) {
    var bottom = 0;
    document.querySelectorAll('header, nav').forEach(function (h) {
      if (h.contains(el)) return;
      var cs = getComputedStyle(h);
      if (cs.position !== 'fixed' && cs.position !== 'sticky') return;
      var r = h.getBoundingClientRect();
      if (r.top <= 1 && r.height > 0 && r.height < innerHeight / 2) bottom = Math.max(bottom, r.bottom);
    });
    return bottom;
  }
  function coverers(el) {
    var list = [];
    document.querySelectorAll('[data-rose-dock].is-on .rose-dock__me, [data-rose-dock].is-on .rose-dock__say:not([hidden]), #a11y-widget .a11y-fab').forEach(function (w) {
      if (!w.contains(el) && !el.contains(w)) list.push(w);
    });
    return list;
  }
  function overlaps(a, b) { return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top; }
  document.addEventListener('focusin', function (e) {
    var el = e.target;
    if (!el || el === document.body || !el.getBoundingClientRect) return;
    if (el.closest && el.closest('[data-rose-dock], #a11y-widget')) return;
    requestAnimationFrame(function () {
      var r = el.getBoundingClientRect();
      if (!r.width && !r.height) return;
      var top = fixedTop(el);
      if (r.top < top + GAP) { window.scrollBy(0, r.top - top - GAP); return; }
      var cover = coverers(el).filter(function (w) { return overlaps(r, w.getBoundingClientRect()); });
      if (!cover.length) return;
      var wTop = Math.min.apply(null, cover.map(function (w) { return w.getBoundingClientRect().top; }));
      window.scrollBy(0, r.bottom - wTop + GAP);
      requestAnimationFrame(function () {
        var r2 = el.getBoundingClientRect();
        coverers(el).forEach(function (w) {
          if (!w.classList.contains('rose-dock__say') || !overlaps(r2, w.getBoundingClientRect())) return;
          w.hidden = true;
          var me = document.querySelector('[data-rose-dock] [data-dock-me]');
          if (me) me.setAttribute('aria-expanded', 'false');
        });
      });
    });
  });
})();
