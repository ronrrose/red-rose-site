/*
 * The accessibility button for the redesigned pages (home, /managed-it, /studio,
 * /ai-clinics, /credits). It is the same in-house widget the classic pages render
 * from components/AccessibilityWidget.tsx: the blue eye button bottom left, the same
 * five settings, and the same saved settings (localStorage "a11y-settings"), so a
 * choice made on one page holds on every page.
 *
 * These pages set type in px through the kit's --t-* tokens, so "Font size" scales
 * those tokens instead of the root font size.
 */
const KEY = 'a11y-settings';
const DEFAULTS = { fontSize: 100, highContrast: false, reduceMotion: false, screenReader: false, contentStructure: false };
const TOKENS = ['--t-label', '--t-small', '--t-body', '--t-lead', '--t-card', '--t-h3', '--t-h2', '--t-h1', '--t-stat',
  '--ly-h1', '--ly-h1-xl', '--ly-h1-mega', '--ly-h1-col', '--ly-h1-quiet', '--ly-h1-side', '--ly-h1-word', '--ly-lead'];
const root = document.documentElement;

const ICON = {
  eye: '<path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  reset: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  vol: '<path d="M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6A1.4 1.4 0 0 1 5.4 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.4a1.4 1.4 0 0 1 1 .4l3.4 3.4a.7.7 0 0 0 1.2-.5z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.4 18.4a9 9 0 0 0 0-12.7"/>',
  mute: '<path d="M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6A1.4 1.4 0 0 1 5.4 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.4a1.4 1.4 0 0 1 1 .4l3.4 3.4a.7.7 0 0 0 1.2-.5z"/><line x1="22" x2="16" y1="9" y2="15"/><line x1="16" x2="22" y1="9" y2="15"/>',
};
const svg = (name, size) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICON[name]}</svg>`;

const CSS = `
#a11y-widget { font-family: var(--font-text, system-ui, sans-serif); }
#a11y-widget .a11y-fab { position: fixed; left: 16px; bottom: calc(16px + env(safe-area-inset-bottom, 0px)); z-index: 9999; width: 44px; height: 44px; border: 0; border-radius: 50%;
  display: grid; place-items: center; background: #4a6cf7; color: #fff; cursor: pointer; box-shadow: 0 10px 15px -3px rgb(74 108 247 / .3);
  transition: background-color .2s cubic-bezier(.22,1,.36,1), box-shadow .2s cubic-bezier(.22,1,.36,1), transform .2s cubic-bezier(.22,1,.36,1); }
#a11y-widget .a11y-fab:hover { background: #3b5de7; box-shadow: 0 10px 15px -3px rgb(74 108 247 / .5); }
#a11y-widget .a11y-fab:active { transform: scale(.96); }
/* a two-tone focus ring, visible on the white page and on the dark bands alike */
#a11y-widget .a11y-fab:focus-visible { outline: 2px solid #fff; outline-offset: 2px; box-shadow: 0 0 0 5px #1a0306; }
/* long addresses wrap instead of pushing the page sideways at large text sizes */
footer a[href^="mailto:"] { overflow-wrap: anywhere; }
/* While the phone menu is open it owns the screen, so the button steps aside (it sat on the menu's main button). */
body:has(.nav__toggle[aria-expanded="true"]) #a11y-widget { display: none; }
/* On phones the page ends with room to spare, so the last footer links clear this button and Rose. */
@media (max-width: 639px) { body { padding-bottom: 72px; } }
#a11y-widget button:focus-visible, #a11y-widget input:focus-visible { outline: 2px solid #1a0306; outline-offset: 2px; }
#a11y-widget .a11y-panel { position: fixed; left: 16px; bottom: calc(72px + env(safe-area-inset-bottom, 0px)); z-index: 9999; width: 320px; max-width: 90vw; box-sizing: border-box;
  background: #fff; color: #1a0306; border: 1px solid #e4dede; border-radius: 16px; padding: 20px; font-size: 14px; line-height: 1.4;
  box-shadow: 0 25px 50px -12px rgb(26 3 6 / .25); }
#a11y-widget .a11y-panel[hidden] { display: none; }
#a11y-widget .a11y-head { display: flex; align-items: center; justify-content: space-between; margin: 0 0 16px; }
#a11y-widget .a11y-head h2 { margin: 0; font: 700 16px/1.3 var(--font-text, system-ui, sans-serif); letter-spacing: 0; color: #1a0306; }
#a11y-widget .a11y-x { width: 32px; height: 32px; display: grid; place-items: center; border: 0; border-radius: 8px; background: none; color: #5c4a4b; cursor: pointer; }
#a11y-widget .a11y-x:hover { background: #f2f0f0; color: #1a0306; }
#a11y-widget .a11y-size { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
#a11y-widget .a11y-size label { font-weight: 500; color: #3d2a2b; }
#a11y-widget .a11y-size output { width: 40px; text-align: right; font-size: 12px; font-weight: 600; color: #8b1a1a; }
#a11y-widget .a11y-size span { display: flex; align-items: center; gap: 8px; }
#a11y-widget input[type=range] { width: 96px; accent-color: #4a6cf7; }
#a11y-widget .a11y-list { display: grid; gap: 12px; margin-bottom: 20px; }
#a11y-widget .a11y-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 28px; }
#a11y-widget .a11y-check { display: flex; align-items: center; gap: 12px; font-weight: 500; color: #3d2a2b; cursor: pointer; }
#a11y-widget .a11y-check input { width: 16px; height: 16px; margin: 0; accent-color: #4a6cf7; }
#a11y-widget .a11y-read { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border: 0; border-radius: 8px; font-family: inherit; font-size: 12px; font-weight: 500; line-height: 1.4; color: #3451d1; background: rgb(74 108 247 / .1); cursor: pointer; }
#a11y-widget .a11y-read:hover { background: rgb(74 108 247 / .2); }
#a11y-widget .a11y-read[hidden] { display: none; }
#a11y-widget .a11y-reset { width: 100%; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 10px 16px; border: 1px solid #e4dede; border-radius: 12px;
  background: #fff; color: #3d2a2b; font-family: inherit; font-size: 14px; font-weight: 500; line-height: 1.4; cursor: pointer; }
#a11y-widget .a11y-reset:hover { background: #f7f5f5; }
html.a11y-high-contrast { --p-ink: #000; --p-muted: #1a1a1a; --p-accent: #6e0000; --p-action: #6e0000; --p-surface: #fff;
  --p-inv-bg: #000; --p-inv-surface: #111; --p-inv-ink: #fff; --p-inv-muted: #fff; }
html.a11y-high-contrast img, html.a11y-high-contrast video { filter: contrast(1.1); }
html.a11y-reduce-motion *, html.a11y-reduce-motion *::before, html.a11y-reduce-motion *::after {
  animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }
html.a11y-content-structure h1, html.a11y-content-structure h2, html.a11y-content-structure h3,
html.a11y-content-structure h4, html.a11y-content-structure h5, html.a11y-content-structure h6 { outline: 2px dashed #8b1a1a !important; outline-offset: 4px; }
html.a11y-content-structure a { text-decoration: underline !important; text-underline-offset: 3px; }
html.a11y-content-structure main { outline: 3px solid #8b1a1a !important; outline-offset: 4px; }
@media print { #a11y-widget { display: none; } }
`;

function load() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ...DEFAULTS }; }
}
function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode */ } }

function scaleType(pct) {
  TOKENS.forEach((t) => root.style.removeProperty(t));
  if (pct === 100) return;
  // Some tokens are clamp() formulas, so measure each one as rendered at this width.
  const probe = document.createElement('span');
  probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none';
  document.body.appendChild(probe);
  const sizes = TOKENS.map((t) => { probe.style.fontSize = `var(${t})`; return parseFloat(getComputedStyle(probe).fontSize); });
  probe.remove();
  TOKENS.forEach((t, i) => { if (sizes[i]) root.style.setProperty(t, `${Math.round(sizes[i] * pct) / 100}px`); });
}

function apply(s) {
  scaleType(s.fontSize);
  root.classList.toggle('a11y-high-contrast', s.highContrast);
  root.classList.toggle('a11y-reduce-motion', s.reduceMotion);
  root.classList.toggle('a11y-screen-reader', s.screenReader);
  root.classList.toggle('a11y-content-structure', s.contentStructure);
}

function pageText() {
  const main = document.querySelector('main') || document.body;
  const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const el = node.parentElement;
      if (!el || ['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(el.tagName)) return NodeFilter.FILTER_REJECT;
      if (el.closest('#a11y-widget, [aria-hidden="true"]')) return NodeFilter.FILTER_REJECT;
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden') return NodeFilter.FILTER_REJECT;
      return node.textContent.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    },
  });
  const parts = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) parts.push(n.textContent.trim());
  return parts.join('. ').replace(/\.{2,}/g, '.').replace(/\s+/g, ' ');
}

function mount() {
  if (document.getElementById('a11y-widget')) return;
  const style = document.createElement('style');
  style.id = 'a11y-widget-css';
  style.textContent = CSS;
  document.head.appendChild(style);

  let s = load();
  apply(s);

  const box = document.createElement('div');
  box.id = 'a11y-widget';
  box.innerHTML = `
    <button type="button" class="a11y-fab" aria-label="Open accessibility options" aria-expanded="false" aria-controls="a11y-panel">${svg('eye', 20)}</button>
    <div class="a11y-panel" id="a11y-panel" role="dialog" aria-label="Accessibility options" aria-modal="false" hidden>
      <div class="a11y-head"><h2>Accessibility</h2><button type="button" class="a11y-x" aria-label="Close accessibility options">${svg('x', 16)}</button></div>
      <div class="a11y-size"><label for="a11y-font-size">Font size</label><span><output for="a11y-font-size"></output><input id="a11y-font-size" type="range" min="90" max="150" step="5"></span></div>
      <div class="a11y-list">
        <label class="a11y-check"><input type="checkbox" data-k="highContrast">High contrast</label>
        <label class="a11y-check"><input type="checkbox" data-k="reduceMotion">Reduce motion</label>
        <div class="a11y-row"><label class="a11y-check"><input type="checkbox" data-k="screenReader">Screen reader</label><button type="button" class="a11y-read" hidden></button></div>
        <label class="a11y-check"><input type="checkbox" data-k="contentStructure">Content structure</label>
      </div>
      <button type="button" class="a11y-reset">${svg('reset', 16)}Reset all</button>
    </div>`;
  document.body.appendChild(box);

  const fab = box.querySelector('.a11y-fab');
  const panel = box.querySelector('.a11y-panel');
  const range = box.querySelector('#a11y-font-size');
  const out = box.querySelector('output');
  const read = box.querySelector('.a11y-read');
  const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
  let speaking = false;

  const setOpen = (open) => {
    panel.hidden = !open;
    fab.setAttribute('aria-expanded', String(open));
    fab.setAttribute('aria-label', open ? 'Close accessibility options' : 'Open accessibility options');
    if (open) range.focus();
  };
  const paintRead = () => {
    read.hidden = !s.screenReader || !synth;
    read.innerHTML = speaking ? `${svg('mute', 14)}Stop` : `${svg('vol', 14)}Read`;
    read.setAttribute('aria-label', speaking ? 'Stop reading' : 'Start reading page');
  };
  const sync = () => {
    range.value = String(s.fontSize);
    out.textContent = `${s.fontSize}%`;
    box.querySelectorAll('input[data-k]').forEach((i) => { i.checked = !!s[i.dataset.k]; });
    paintRead();
  };
  const update = (k, v) => { s = { ...s, [k]: v }; save(s); apply(s); sync(); };

  const stop = () => { if (synth) synth.cancel(); speaking = false; paintRead(); };
  const start = () => {
    if (!synth) return;
    synth.cancel();
    const text = pageText();
    if (!text) return;
    const chunks = [];
    let cur = '';
    for (const sentence of text.match(/[^.!?]+[.!?]+/g) || [text]) {
      if ((cur + sentence).length > 180) { if (cur) chunks.push(cur.trim()); cur = sentence; } else cur += sentence;
    }
    if (cur.trim()) chunks.push(cur.trim());
    let i = 0;
    speaking = true; paintRead();
    const next = () => {
      if (i >= chunks.length) { speaking = false; paintRead(); return; }
      const u = new SpeechSynthesisUtterance(chunks[i]);
      u.rate = 0.95; u.lang = 'en-US';
      u.onend = () => { i += 1; next(); };
      u.onerror = () => { speaking = false; paintRead(); };
      synth.speak(u);
    };
    next();
  };

  fab.addEventListener('click', () => setOpen(panel.hidden));
  box.querySelector('.a11y-x').addEventListener('click', () => { setOpen(false); fab.focus(); });
  range.addEventListener('input', () => update('fontSize', Number(range.value)));
  box.querySelectorAll('input[data-k]').forEach((i) => i.addEventListener('change', () => {
    update(i.dataset.k, i.checked);
    if (i.dataset.k === 'screenReader') { if (i.checked) start(); else stop(); }
  }));
  read.addEventListener('click', () => (speaking ? stop() : start()));
  box.querySelector('.a11y-reset').addEventListener('click', () => { stop(); s = { ...DEFAULTS }; save(s); apply(s); sync(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { setOpen(false); fab.focus(); } });
  document.addEventListener('mousedown', (e) => { if (!panel.hidden && !box.contains(e.target)) setOpen(false); });
  // Never sit on another control: on phones, Rose's card on the home page reaches the bottom left corner,
  // so when it scrolls under the button the button steps up above it.
  const avoid = [...document.querySelectorAll('.rose__bubble, [data-a11y-avoid]')];
  if (avoid.length) {
    let queued = false;
    const dodge = () => {
      queued = false;
      // offsetTop/Left ignore the transform (and its transition), so this is where the button rests
      const a = { left: fab.offsetLeft, top: fab.offsetTop, right: fab.offsetLeft + fab.offsetWidth, bottom: fab.offsetTop + fab.offsetHeight };
      let lift = 0;
      for (const el of avoid) {
        const c = el.getBoundingClientRect();
        if (a.left < c.right && a.right > c.left && a.top < c.bottom + 8 && a.bottom > c.top - 8) lift = Math.max(lift, a.bottom - c.top + 12);
      }
      fab.style.transform = lift ? `translateY(${-Math.round(lift)}px)` : '';
      panel.style.transform = fab.style.transform;
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(dodge); } };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    dodge();
  }
  let w = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; scaleType(s.fontSize); } });
  addEventListener('pagehide', () => { if (synth) synth.cancel(); });
  sync();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
else mount();
