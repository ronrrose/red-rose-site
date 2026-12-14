// Contrast check for text that axe cannot judge: text on gradients, on photos, and gradient text.
// axe marks those "needs review" because it cannot tell what colour sits behind the letters.
// This script measures the real pixels instead. Read-only: it loads pages, scrolls and takes
// screenshots. It never clicks, types or submits.
//
// How it measures: for every text element axe could not decide, it screenshots the element as
// rendered (A), then again with that element's text made transparent (B). Pixels that change
// are letter pixels; B holds the real background under them. Contrast is computed per letter
// pixel (the 30% most covered, so anti-aliased edges do not count), with WCAG relative
// luminance. The 10th percentile must reach 4.5:1, or 3:1 for large text (24px, or 18.66px bold).
//
// Usage:
//   npm run contrast                                   whole site from its sitemap, production
//   npm run contrast -- --base http://localhost:3000   a local build (next build && next start)
//   npm run contrast -- --pages /,/studio,/dental      only these paths
//   npm run contrast -- --self-test                    prove it catches known failures first
// Options: --out <dir> (default: system temp folder), --workers <n> (default 4).
// Set PW_CHANNEL=chrome to use the installed Chrome instead of Playwright's Chromium.
// Exit code 1 when any text fails, so it can gate a release.
import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};
const SELF_TEST = args.includes("--self-test");
const BASE = opt("base", "https://www.redrosetechnologies.com").replace(/\/+$/, "");
const OUT = opt("out", path.join(os.tmpdir(), "rrt-contrast"));
const WORKERS = Math.max(1, parseInt(opt("workers", "4"), 10) || 4);
const VIEWPORTS = [
  { name: "1440", width: 1440, height: 900, isMobile: false, hasTouch: false },
  { name: "390", width: 390, height: 844, isMobile: true, hasTouch: true },
];

const CONTROL_HTML = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Contrast control</title>
<style>body{font-family:Arial,sans-serif;margin:0;padding:40px}section{padding:30px;margin:20px 0}
.g1{background:linear-gradient(90deg,#fff,#eee)}.g2{background:linear-gradient(90deg,#f3c3c0,#f7d6d4)}
.clip{background:linear-gradient(90deg,#f0a0a0,#f8c8c8);-webkit-background-clip:text;background-clip:text;color:transparent;font-size:16px;font-weight:700}
.photo{background:linear-gradient(135deg,#7a7a7a,#b5b5b5 40%,#d0d0d0)}</style></head><body><main>
<section class="g1"><p data-expect="FAIL" style="color:#9a9a9a;font-size:16px">Gray on a white gradient</p></section>
<section class="g2"><p data-expect="FAIL" style="color:#fff;font-size:16px">White on a blush gradient</p></section>
<section class="g1"><p data-expect="FAIL" class="clip">Pale gradient text</p></section>
<section class="g1"><p data-expect="pass" style="color:#1a1a1a;font-size:16px">Dark text on a gradient</p></section>
<section class="photo"><p data-expect="FAIL" style="color:#ccc;font-size:16px">Light gray over a photo-like ground</p></section>
<section class="g1"><h2 data-expect="pass" style="color:#8a8a8a;font-size:28px;margin:0">Large gray heading</h2></section>
</main></body></html>`;

async function pageList() {
  const only = opt("pages", null);
  if (only) return only.split(",").map((p) => p.trim()).filter(Boolean);
  const res = await fetch(`${BASE}/sitemap.xml`);
  if (!res.ok) throw new Error(`sitemap.xml returned ${res.status}`);
  const xml = await res.text();
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((m) => new URL(m[1]).pathname.replace(/\/+$/, "") || "/")
    .filter((p) => !/^\/(es|fr|pt|zh)(\/|$)/.test(p));
  return [...new Set(["/", ...paths, "/this-page-does-not-exist"])];
}

// Decoding and per-pixel maths run in a blank page, so no image library is needed.
async function analyse(an, a, b) {
  return an.evaluate(async ([a64, b64]) => {
    const load = async (s) => {
      const img = new Image(); img.src = "data:image/png;base64," + s; await img.decode();
      const c = new OffscreenCanvas(img.naturalWidth, img.naturalHeight);
      const x = c.getContext("2d", { willReadFrequently: true });
      x.drawImage(img, 0, 0); return x.getImageData(0, 0, c.width, c.height).data;
    };
    const A = await load(a64), B = await load(b64);
    const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    const L = (d, o) => 0.2126 * lin(d[o]) + 0.7152 * lin(d[o + 1]) + 0.0722 * lin(d[o + 2]);
    const ratio = (o) => { const la = L(A, o), lb = L(B, o); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };
    const ds = [];
    for (let o = 0; o < A.length; o += 4) {
      const d = Math.max(Math.abs(A[o] - B[o]), Math.abs(A[o + 1] - B[o + 1]), Math.abs(A[o + 2] - B[o + 2]));
      if (d > 10) ds.push([d, o]);
    }
    if (!ds.length) return { glyphs: 0 };
    ds.sort((p, q) => q[0] - p[0]);
    const core = ds.slice(0, Math.max(5, Math.ceil(ds.length * 0.3)));
    const crs = core.map(([, o]) => ratio(o)).sort((p, q) => p - q);
    const pct = (p) => crs[Math.min(crs.length - 1, Math.floor(p * crs.length))];
    const p10 = pct(0.1);
    let rep = core[0][1], gap = Infinity;
    for (const [, o] of core) { const g = Math.abs(ratio(o) - p10); if (g < gap) { gap = g; rep = o; } }
    return { glyphs: ds.length, p05: pct(0.05), p10, p50: pct(0.5), fg: [A[rep], A[rep + 1], A[rep + 2]], bg: [B[rep], B[rep + 1], B[rep + 2]] };
  }, [a.toString("base64"), b.toString("base64")]);
}

async function settle(page) {
  await page.evaluate(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let y = 0; y < document.documentElement.scrollHeight; y += Math.floor(innerHeight * 0.7)) {
      window.scrollTo({ top: y, behavior: "instant" }); await sleep(120);
    }
    await sleep(500);
    window.scrollTo({ top: 0, behavior: "instant" });
    document.querySelectorAll("video").forEach((v) => { try { v.pause(); } catch {} });
    await document.fonts.ready;
  });
  await page.addStyleTag({ content: "*,*::before,*::after{transition:none!important;scroll-behavior:auto!important}" });
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; }); // freeze canvas and JS motion between the two shots
  await page.waitForTimeout(400);
}

async function measurePage(browser, an, url, vp) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 2, isMobile: vp.isMobile, hasTouch: vp.hasTouch, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  const out = [];
  try {
    await page.goto(url, { waitUntil: "load", timeout: 60000 });
    await page.waitForTimeout(1200);
    await settle(page);
    await page.evaluate(() => {
      window.__ccFixed = [...document.querySelectorAll("body *")].filter((n) => {
        const cs = getComputedStyle(n); return (cs.position === "fixed" || cs.position === "sticky") && parseInt(cs.zIndex, 10) >= 1;
      });
    });
    const axe = await new AxeBuilder({ page }).withRules(["color-contrast"]).analyze();
    const nodes = [];
    for (const v of axe.violations) for (const n of v.nodes) nodes.push({ src: "violation", target: n.target });
    for (const v of axe.incomplete) for (const n of v.nodes) nodes.push({ src: "needs review", target: n.target });
    for (const nd of nodes) {
      if (nd.target.length !== 1 || typeof nd.target[0] !== "string") continue; // inside an iframe or shadow root
      const sel = nd.target[0];
      const h = await page.$(sel);
      if (!h) continue;
      const info = await h.evaluate((el) => {
        el.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
        const cs = getComputedStyle(el);
        return { fs: parseFloat(cs.fontSize), fw: parseInt(cs.fontWeight, 10), clipText: (cs.webkitBackgroundClip || cs.backgroundClip) === "text", expect: el.dataset.expect || null, text: (el.innerText || "").replace(/\s+/g, " ").trim().slice(0, 90) };
      });
      await page.waitForTimeout(150);
      const box = await h.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, vw: innerWidth, vh: innerHeight }; });
      const x0 = Math.max(0, Math.floor(box.x) - 2), y0 = Math.max(0, Math.floor(box.y) - 2);
      const x1 = Math.min(box.vw, Math.ceil(box.x + box.w) + 2), y1 = Math.min(box.vh, Math.ceil(box.y + box.h) + 2);
      if (x1 - x0 < 2 || y1 - y0 < 2) continue;
      const clip = { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
      // Hide fixed or sticky layers (header, Rose dock) that sit over the text but are not part of it.
      await h.evaluate((el, c) => {
        window.__ccHidden = [];
        for (const n of window.__ccFixed || []) {
          if (n.contains(el)) continue;
          const r = n.getBoundingClientRect();
          if (r.right < c.x || r.left > c.x + c.width || r.bottom < c.y || r.top > c.y + c.height) continue;
          window.__ccHidden.push([n, n.style.visibility]); n.style.visibility = "hidden";
        }
      }, clip);
      const A = await page.screenshot({ clip, animations: "disabled" });
      await h.evaluate((el, clipText) => {
        el.__ccStyle = el.getAttribute("style");
        if (clipText) el.style.setProperty("visibility", "hidden", "important"); // gradient text: its background is the letters
        else {
          el.style.setProperty("color", "transparent", "important");
          el.style.setProperty("-webkit-text-fill-color", "transparent", "important");
          el.style.setProperty("text-shadow", "none", "important");
        }
      }, info.clipText);
      const B = await page.screenshot({ clip, animations: "disabled" });
      await h.evaluate((el) => {
        if (el.__ccStyle === null) el.removeAttribute("style"); else el.setAttribute("style", el.__ccStyle);
        for (const [n, v] of window.__ccHidden || []) n.style.visibility = v;
      });
      const m = await analyse(an, A, B);
      const large = info.fs >= 24 || (info.fs >= 18.66 && info.fw >= 700);
      const need = large ? 3 : 4.5;
      const verdict = !m.glyphs ? "no-glyphs" : m.p10 < need ? "FAIL" : m.p05 < need ? "edge" : "pass";
      out.push({ path: new URL(url).pathname, vp: vp.name, src: nd.src, sel, ...info, large, need, ...m, verdict });
    }
  } finally {
    await ctx.close();
  }
  return out;
}

async function run(tasks) {
  const results = [];
  const errors = [];
  async function worker() {
    while (tasks.length) {
      const { url, vp } = tasks.shift();
      for (let attempt = 1; attempt <= 2; attempt++) {
        // A fresh browser per page: long sessions of 2x screenshots can crash headless Chrome.
        const browser = await chromium.launch({ headless: true, ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}) });
        try {
          const an = await (await browser.newContext()).newPage();
          const r = await measurePage(browser, an, url, vp);
          results.push(...r);
          console.log(`${vp.name.padStart(4)} ${new URL(url).pathname}: ${r.length} measured`);
          break;
        } catch (e) {
          const msg = String(e.message || e).split("\n")[0];
          if (attempt === 2) { errors.push({ url, vp: vp.name, error: msg }); console.log(`${vp.name.padStart(4)} ${url}: ERROR ${msg}`); }
        } finally {
          try { await browser.close(); } catch {}
        }
      }
    }
  }
  await Promise.all(Array.from({ length: WORKERS }, worker));
  return { results, errors };
}

fs.mkdirSync(OUT, { recursive: true });
let tasks;
if (SELF_TEST) {
  const file = path.join(OUT, "contrast-control.html");
  fs.writeFileSync(file, CONTROL_HTML);
  tasks = VIEWPORTS.map((vp) => ({ url: "file://" + file, vp }));
} else {
  const paths = await pageList();
  tasks = VIEWPORTS.flatMap((vp) => paths.map((p) => ({ url: BASE + p, vp })));
}
const { results, errors } = await run(tasks);
fs.writeFileSync(path.join(OUT, "contrast-results.json"), JSON.stringify({ base: SELF_TEST ? "self-test" : BASE, at: new Date().toISOString(), results, errors }, null, 1));

if (SELF_TEST) {
  const wrong = results.filter((r) => r.expect && r.expect !== (r.verdict === "FAIL" ? "FAIL" : "pass"));
  const seen = results.filter((r) => r.expect).length;
  console.log(`self-test: ${seen} control samples measured, ${wrong.length} misjudged`);
  for (const r of wrong) console.log(`  misjudged: "${r.text}" at ${r.vp}: ${r.verdict} ${r.p10?.toFixed(2)}`);
  process.exit(wrong.length || seen < 12 ? 1 : 0);
}

const count = (v) => results.filter((r) => r.verdict === v).length;
console.log(`\nmeasured ${results.length} text elements on ${new Set(results.map((r) => r.path + "@" + r.vp)).size} page widths: ` +
  `${count("pass")} pass, ${count("edge")} edge, ${count("FAIL")} fail, ${count("no-glyphs")} unreadable, ${errors.length} page errors`);
const closest = [...results].filter((r) => r.p10).sort((a, b) => a.p10 / a.need - b.p10 / b.need).slice(0, 5);
for (const r of closest) console.log(`  closest: ${r.p10.toFixed(2)}:1 (needs ${r.need}) "${r.text.slice(0, 50)}" ${r.path} at ${r.vp}`);
for (const r of results.filter((x) => x.verdict !== "pass")) {
  console.log(`  ${r.verdict}: ${r.p10?.toFixed(2) ?? "-"}:1 (needs ${r.need}) text rgb(${r.fg}) on rgb(${r.bg}) "${r.text.slice(0, 50)}" ${r.path} at ${r.vp} ${r.sel}`);
}
console.log(`full results: ${path.join(OUT, "contrast-results.json")}`);
process.exit(count("FAIL") || count("no-glyphs") || errors.length ? 1 : 0);
