/*
 * Rose in the corner of the classic pages (about, contact, dental, security
 * reviews and the rest), so she is on every page of the site. The redesigned
 * pages carry their own copy of this dock in their markup (content/rose/*.html);
 * this is the same look and behaviour, self-contained because the classic pages
 * do not load the design kit. Rose is AI-generated and says so.
 */
(function () {
  if (document.querySelector('[data-rose-dock]')) return;

  var CSS = [
    '.rose-dock{position:fixed;z-index:40;right:24px;bottom:calc(24px + env(safe-area-inset-bottom,0px));display:flex;align-items:flex-end;gap:12px;pointer-events:none;',
    'opacity:0;transform:translateY(16px);transition:opacity .4s cubic-bezier(.22,1,.36,1),transform .5s cubic-bezier(.22,1,.36,1);font-family:inherit}',
    '.rose-dock.is-on{opacity:1;transform:none}.rose-dock.is-on>*{pointer-events:auto}.rose-dock:not(.is-on){visibility:hidden}.rose-dock__say{order:-1}',
    '.rose-dock__say{max-width:260px;padding:12px 14px;border-radius:16px 16px 4px 16px;background:#fff;color:#1a0306;font-size:15px;line-height:1.4;',
    'border:1px solid rgb(26 3 6/.08);box-shadow:0 14px 32px -16px rgb(26 3 6/.4);display:grid;gap:10px;margin-bottom:18px}',
    '.rose-dock__say[hidden],.rose-dock__acts[hidden]{display:none}.rose-dock__say p{margin:0}',
    '.rose-dock__tag{display:flex;align-items:center;gap:8px;font-size:12px;color:#6e5a5b}',
    '.rose-dock__tag::before{content:"";width:7px;height:7px;border-radius:50%;background:#8b1a1a}',
    '.rose-dock__acts{display:flex;flex-wrap:wrap;gap:8px}',
    '.rose-dock__btn{display:inline-flex;align-items:center;height:36px;padding:0 12px;border-radius:10px;font-size:14px;font-weight:600;text-decoration:none;',
    'transition:background-color .2s cubic-bezier(.22,1,.36,1),transform .2s cubic-bezier(.22,1,.36,1)}',
    '.rose-dock__btn:active{transform:scale(.98)}',
    '.rose-dock__btn--primary{background:#8b1a1a;color:#fff}.rose-dock__btn--primary:hover{background:#741515}',
    '.rose-dock__btn--secondary{background:#f2f0f0;color:#1a0306}.rose-dock__btn--secondary:hover{background:#e8e4e4}',
    '.rose-dock__btn:focus-visible,.rose-dock__close:focus-visible{outline:2px solid #8b1a1a;outline-offset:2px}',
    '.rose-dock__me{position:relative;width:96px;height:140px;border:0;padding:0;background:none;cursor:pointer;flex:none}',
    '.rose-dock__me::before{content:"";position:absolute;left:0;bottom:0;width:96px;height:96px;border-radius:50%;',
    'background:radial-gradient(circle at 50% 30%,#b12a2a,#5a0f12 70%,#1a0306);box-shadow:0 12px 28px -10px rgb(26 3 6/.55),inset 0 0 0 1px rgb(255 255 255/.12)}',
    '.rose-dock__me img{position:absolute;left:-6px;bottom:0;width:108px;height:140px;max-width:none;object-fit:cover;object-position:50% 0;',
    '-webkit-mask:radial-gradient(circle 48px at 50% calc(100% - 48px),#000 98%,transparent 100%),linear-gradient(#000,#000) top/100% 52% no-repeat;',
    'mask:radial-gradient(circle 48px at 50% calc(100% - 48px),#000 98%,transparent 100%),linear-gradient(#000,#000) top/100% 52% no-repeat}',
    '.rose-dock__me:hover img,.rose-dock__me:focus-visible img{transform:translateY(-2px);transition:transform .3s cubic-bezier(.22,1,.36,1)}',
    '.rose-dock__me:focus-visible{outline:2px solid #8b1a1a;outline-offset:4px;border-radius:50%}',
    '.rose-dock__close{position:absolute;right:-6px;top:34px;width:24px;height:24px;border-radius:50%;border:0;background:#fff;color:#1a0306;',
    'box-shadow:0 2px 8px rgb(26 3 6/.25);font-size:14px;line-height:24px;cursor:pointer;padding:0}',
    '@media (prefers-reduced-motion:reduce){.rose-dock{transition:opacity .2s;transform:none}}',
    '@media (max-width:1023px),(pointer:coarse){.rose-dock{right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px))}.rose-dock__say{max-width:min(200px,calc(100vw - 164px))}',
    '.rose-dock__me{width:56px;height:82px}.rose-dock__me::before{width:56px;height:56px}',
    '.rose-dock__me img{left:-3px;width:62px;height:82px;',
    '-webkit-mask:radial-gradient(circle 28px at 50% calc(100% - 28px),#000 98%,transparent 100%),linear-gradient(#000,#000) top/100% 52% no-repeat;',
    'mask:radial-gradient(circle 28px at 50% calc(100% - 28px),#000 98%,transparent 100%),linear-gradient(#000,#000) top/100% 52% no-repeat}',
    '.rose-dock__close{top:auto;bottom:36px;right:-8px}}',
    '@media print{.rose-dock{display:none}}',
  ].join('');

  function mount() {
    if (document.querySelector('[data-rose-dock]')) return;
    var style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    var dock = document.createElement('aside');
    dock.className = 'rose-dock';
    dock.setAttribute('aria-label', 'Rose, AI-generated host');
    dock.setAttribute('data-rose-dock', '');
    dock.innerHTML =
      '<button class="rose-dock__me" type="button" data-dock-me aria-expanded="false" aria-label="Talk to Rose">' +
        '<picture><source type="image/avif" srcset="/img/rose-bust-216.avif"><img src="/img/rose-bust.png" width="240" height="268" alt="" fetchpriority="low" decoding="async"></picture>' +
      '</button>' +
      '<div class="rose-dock__say" data-dock-say hidden>' +
        '<span class="rose-dock__tag">Rose, AI-generated host</span>' +
        '<p data-dock-line></p>' +
        '<div class="rose-dock__acts" data-dock-actions hidden>' +
          '<a class="rose-dock__btn rose-dock__btn--primary" href="/contact">Book a complimentary IT checkup</a>' +
          '<a class="rose-dock__btn rose-dock__btn--secondary" href="/?rose=play">Hear my tour</a>' +
        '</div>' +
      '</div>' +
      '<button class="rose-dock__close" type="button" data-dock-close aria-label="Hide Rose">&times;</button>';
    document.body.appendChild(dock);

    var still = function () { return matchMedia('(prefers-reduced-motion: reduce)').matches; };
    var say = dock.querySelector('[data-dock-say]'), dl = dock.querySelector('[data-dock-line]'),
        da = dock.querySelector('[data-dock-actions]'), me = dock.querySelector('[data-dock-me]');
    var hidden = false, ready = false, timer; // ready: her entrance, 1.2s after load
    function show(text, withActions, ms) {
      if (hidden) return;
      dl.textContent = text; da.hidden = !withActions; say.hidden = false; me.setAttribute('aria-expanded', 'true');
      clearTimeout(timer);
      if (!withActions) timer = setTimeout(function () { say.hidden = true; me.setAttribute('aria-expanded', 'false'); }, ms || 5000);
    }
    // Where Rose may sit (site audit, 2026-12-14). On the small-Rose screens she waits until the first screen has
    // scrolled away (or the end of a page too short to scroll that far), so she never covers its words and buttons;
    // on every screen she steps aside while her corner is over a form, so she never sits on a field, a checkbox or
    // a submit button. She comes back once the corner is clear. Under reduced motion she fades in without moving.
    const small = matchMedia('(max-width: 1023px), (pointer: coarse)');
    const overForm = () => {
      const r = me.getBoundingClientRect(), t = getComputedStyle(dock).transform, dy = t === 'none' ? 0 : new DOMMatrix(t).m42;
      return Array.from(document.forms).some(f => { const b = f.getBoundingClientRect();
        return b.width > 0 && b.height > 0 && r.left - 8 < b.right && r.right + 8 > b.left && r.top - dy - 8 < b.bottom && r.bottom - dy + 8 > b.top; });
    };
    let raf = 0;
    const place = () => {
      const on = ready && !hidden && (!small.matches || scrollY >= Math.min(innerHeight, document.documentElement.scrollHeight - innerHeight - 2)) && !overForm();
      if (!on && dock.classList.contains('is-on') && !say.hidden) { say.hidden = true; me.setAttribute('aria-expanded', 'false'); }
      dock.classList.toggle('is-on', on);
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; place(); }); };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    if (window.ResizeObserver) new ResizeObserver(queue).observe(document.body);
    // On a long reading page (privacy, terms, accessibility, the resources articles, the brand page) she is in the
    // corner but keeps her card closed until she is tapped: her greeting opened over the text there (audit, 2026-12-14).
    var reading = /^\/(?:en\/)?(?:privacy|terms|accessibility|brand|resources\/[^/]+)\/?$/.test(location.pathname);
    setTimeout(function () {
      ready = true; place();
      // On phones her greeting covered the hero's buttons (QA, 2026-12-09), and on an open iPhone Duo (669px)
      // it covered headings (2026-12-10): she speaks on her own only on a desktop-size screen with a mouse.
      if (reading || !dock.classList.contains('is-on')) return;
      if (!still() && matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)').matches) show("I'm Rose, Red Rose Technologies' AI-generated host. Tap me any time.", false, 6000);
    }, 1200);
    me.addEventListener('click', function () {
      if (say.hidden || da.hidden) show('Want a complimentary IT checkup, or a 28-second tour first?', true);
      else { say.hidden = true; me.setAttribute('aria-expanded', 'false'); }
    });
    dock.querySelector('[data-dock-close]').addEventListener('click', function () { hidden = true; dock.classList.remove('is-on'); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !say.hidden) { say.hidden = true; me.setAttribute('aria-expanded', 'false'); if (dock.contains(document.activeElement)) me.focus(); }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
