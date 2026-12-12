// Renders the hosted signature images into public/email/v1 with headless Chrome.
//
//   EMAIL_FONTS_DIR=/path/to/red-hat-woff2 node scripts/email-signatures/assets.mjs
//
// EMAIL_FONTS_DIR holds the site's two latin Red Hat files (Display, Text), as served
// under /_next/static/media on the live site. Without it the banners fall back to Arial.
// Images are 2x their display size so they stay sharp on phones and retina screens.

import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync, existsSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { color } from "./brand.mjs";

const ROOT = resolve(new URL("../..", import.meta.url).pathname);
const OUT = join(ROOT, "public/email/v1");
const PUB = join(ROOT, "public");
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const FONTS = process.env.EMAIL_FONTS_DIR || "";
if (!FONTS || !existsSync(FONTS)) console.warn("EMAIL_FONTS_DIR is not set: banner text will render in Arial, not Red Hat.");
const WORK = join(tmpdir(), `rr-email-assets-${process.pid}`);
mkdirSync(WORK, { recursive: true });
mkdirSync(join(OUT, "people"), { recursive: true });

const fontFaces = () => {
  if (!FONTS || !existsSync(FONTS)) return "";
  const files = readdirSync(FONTS).filter((f) => f.endsWith(".woff2"));
  // The Display file is the one used for headings on the live site (c609...), Text the other.
  const display = files.find((f) => f.startsWith("c609")) || files[0];
  const text = files.find((f) => f !== display) || files[0];
  return `@font-face{font-family:"Red Hat Display";font-weight:300 900;src:url("file://${join(FONTS, display)}") format("woff2");}
@font-face{font-family:"Red Hat Text";font-weight:300 700;src:url("file://${join(FONTS, text)}") format("woff2");}`;
};

const page = (w, h, body, css = "") => `<!doctype html><html><head><meta charset="utf-8"><style>
${fontFaces()}
html,body{margin:0;padding:0;background:transparent;width:${w}px;height:${h}px;overflow:hidden;}
*{box-sizing:border-box;}
.d{font-family:"Red Hat Display",Arial,sans-serif;} .t{font-family:"Red Hat Text",Arial,sans-serif;}
${css}</style></head><body>${body}</body></html>`;

function shoot(name, w, h, html, { jpg = false, quality = 84, dir = OUT } = {}) {
  // ONLY=people/Ron.Rose.png renders just that file and leaves the others as they are.
  if (process.env.ONLY && !process.env.ONLY.split(",").includes(name)) return;
  const src = join(WORK, `${name.replace(/\//g, "_")}.html`);
  writeFileSync(src, html);
  const png = join(WORK, `${name.replace(/\//g, "_")}.png`);
  execFileSync(
    CHROME,
    [
      "--headless=new",
      "--disable-gpu",
      "--hide-scrollbars",
      "--allow-file-access-from-files",
      "--force-device-scale-factor=2",
      "--default-background-color=00000000",
      `--window-size=${w},${h}`,
      `--screenshot=${png}`,
      `file://${src}`,
    ],
    { stdio: "ignore" },
  );
  mkdirSync(dir, { recursive: true });
  const dest = join(dir, name);
  if (jpg) {
    execFileSync("sips", ["-s", "format", "jpeg", "-s", "formatOptions", String(quality), png, "--out", dest], { stdio: "ignore" });
  } else {
    execFileSync("cp", [png, dest]);
  }
  console.log("wrote", name);
}

const img = (p) => `file://${join(PUB, p)}`;

// Headshot: 176 x 176 on the v2 brand card (Ron, 2026-12-11), rounded corners baked in so Outlook
// shows them too. Smaller places (option A, 96) scale the same file down.
// Source: Ron's headshot in the brand red blazer and black shirt on the Red Rose swirl backdrop
// (scripts/email-signatures/source, 1024 x 1024; the 2048 master lives in the Brand Kit).
const SRC = join(ROOT, "scripts/email-signatures/source");
shoot(
  "people/Ron.Rose.png",
  176,
  176,
  page(176, 176, `<div style="width:176px;height:176px;border-radius:16px;overflow:hidden;background:${color.ink};"><img src="file://${join(SRC, "ron-rose-red-1024.jpg")}" style="width:277px;height:auto;margin:-44px 0 0 -92px;display:block;"></div>`),
);

// Crest tile: the Red Rose crest on an oxblood square (the silver line art vanishes on white).
shoot(
  "crest-tile.png",
  32,
  32,
  page(
    32,
    32,
    `<div style="width:32px;height:32px;border-radius:8px;background:${color.ink};display:flex;align-items:center;justify-content:center;"><img src="${img("img/shield-crest-h112.png")}" style="height:26px;width:auto;display:block;"></div>`,
  ),
);

// Rose thumbnail with a play badge, for light and dark backgrounds.
for (const [name, ring] of [
  ["rose-thumb.png", color.red],
  ["rose-thumb-dark.png", "#FFFFFF"],
]) {
  shoot(
    name,
    36,
    36,
    page(
      36,
      36,
      `<div style="position:relative;width:36px;height:36px;">
  <div style="width:36px;height:36px;border-radius:50%;border:2px solid ${ring};overflow:hidden;background:${color.ink};"><img src="${img("img/rose-bust.png")}" style="width:46px;height:auto;margin:-2px 0 0 -7px;display:block;"></div>
  <div style="position:absolute;right:-1px;bottom:-1px;width:15px;height:15px;border-radius:50%;background:${ring};display:flex;align-items:center;justify-content:center;">
    <div style="width:0;height:0;border-top:3.5px solid transparent;border-bottom:3.5px solid transparent;border-left:5.5px solid ${ring === "#FFFFFF" ? color.ink : "#FFFFFF"};margin-left:1.5px;"></div>
  </div></div>`,
    ),
  );
}

// Banners: 600 x 150 in the email. Photo on the left, oxblood panel with the message on the right.
const bannerCss = `
.b{position:relative;width:600px;height:150px;background:${color.ink};overflow:hidden;display:flex;}
.ph{position:relative;width:252px;height:150px;flex:none;}
.ph img{width:100%;height:100%;object-fit:cover;display:block;}
.ph:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(26,3,6,0) 55%,${color.ink} 100%);}
.tx{flex:1;padding:18px 64px 16px 8px;display:flex;flex-direction:column;justify-content:center;}
.k{font-size:9.5px;letter-spacing:1.6px;text-transform:uppercase;font-weight:700;color:${color.cardAccent};}
.h{font-size:19px;line-height:23px;font-weight:700;color:#fff;margin-top:5px;letter-spacing:-0.1px;}
.s{font-size:11.5px;line-height:16px;color:${color.cardMuted};margin-top:5px;}
.c{margin-top:10px;display:inline-flex;align-self:flex-start;background:#fff;color:${color.ink};font-size:11px;font-weight:700;padding:6px 11px;border-radius:5px;}
.rule{position:absolute;left:0;top:0;bottom:0;width:4px;background:${color.red};}
.crest{position:absolute;right:16px;top:14px;height:30px;opacity:.9;}
`;
const banner = (name, photo, pos, kicker, head, sub, cta) =>
  shoot(
    name,
    600,
    150,
    page(
      600,
      150,
      `<div class="b"><div class="rule"></div><div class="ph"><img src="${img(photo)}" style="object-position:${pos};"></div><div class="tx"><div class="k t">${kicker}</div><div class="h d">${head}</div><div class="s t">${sub}</div><div class="c t">${cta}&nbsp;&rarr;</div></div><img class="crest" src="${img("img/shield-crest-h112.png")}"></div>`,
      bannerCss,
    ),
    { jpg: true },
  );

banner("banner-shield.jpg", "assets/img/photo-shield-hero-a-960.jpg", "55% 50%", "Red Rose Shield", "Managed IT and security for medical and dental practices", "Priced after a complimentary IT checkup", "See Shield plans");
banner("banner-labs.jpg", "assets/img/photo-labs-band-960.jpg", "70% 50%", "Red Rose Labs", "Four assistants, side by side, live", "Claude, ChatGPT, Gemini and Copilot on your own work", "Book a live AI demo");
banner("banner-studio.jpg", "assets/img/photo-estate-band-960.jpg", "60% 60%", "Red Rose Studio", "Websites, search listings and marketing for practices", "Connected with your IT and security services", "Talk to Red Rose Studio");

// Meet Rose: her still on the left, a play button, and the AI-generated label in the copy.
shoot(
  "banner-rose.jpg",
  600,
  150,
  page(
    600,
    150,
    `<div class="b"><div class="rule"></div><div class="ph" style="background:radial-gradient(120% 90% at 40% 30%,#3a1418 0%,${color.ink} 70%);"><img src="${img("img/rose-still.png")}" style="object-fit:cover;object-position:50% 8%;"><div style="position:absolute;left:96px;top:51px;width:48px;height:48px;border-radius:50%;background:rgba(255,255,255,.92);display:flex;align-items:center;justify-content:center;z-index:2;"><div style="width:0;height:0;border-top:9px solid transparent;border-bottom:9px solid transparent;border-left:14px solid ${color.ink};margin-left:4px;"></div></div></div><div class="tx"><div class="k t">Meet Rose, our AI-generated host</div><div class="h d">A 28-second video on how we secure your practice</div><div class="s t">And keep you on top of HIPAA, with captions</div><div class="c t">Play the video&nbsp;&rarr;</div></div><img class="crest" src="${img("img/shield-crest-h112.png")}"></div>`,
    bannerCss,
  ),
  { jpg: true },
);

// Client quote: Dr. Gangi's words exactly as on the homepage, with the site's result note.
shoot(
  "banner-quote.jpg",
  600,
  150,
  page(
    600,
    150,
    `<div class="b" style="padding:18px 22px 16px 26px;flex-direction:column;justify-content:center;"><div class="rule"></div>
<div class="k t">From a client</div>
<div class="d" style="font-size:17px;line-height:22px;font-weight:700;color:#fff;margin-top:6px;max-width:470px;">&ldquo;Ron looked at what we were spending and found $75,000 a year in savings.&rdquo;</div>
<div class="t" style="font-size:11.5px;line-height:16px;color:${color.cardMuted};margin-top:6px;">Dr. Yudancy Gangi, DMD, Gangi Dental Care, Bradenton. One client's reported result.</div>
<div class="c t" style="margin-top:9px;">Book a complimentary IT checkup&nbsp;&rarr;</div>
<img class="crest" src="${img("img/shield-crest-h112.png")}" style="height:56px;top:47px;right:24px;"></div>`,
    bannerCss,
  ),
  { jpg: true },
);

// Preview-only stand-in for CodeTwo's QR Code image placeholder (CodeTwo draws the real one).
shoot(
  "qr-standin.png",
  72,
  72,
  page(
    72,
    72,
    `<div class="t" style="width:72px;height:72px;border-radius:8px;background:#fff;border:2px dashed ${color.cardAccent};display:flex;flex-direction:column;align-items:center;justify-content:center;color:${color.ink};text-align:center;"><div style="font-size:15px;font-weight:700;letter-spacing:1px;">QR</div><div style="font-size:8px;line-height:10px;margin-top:2px;">drawn by<br>CodeTwo</div></div>`,
  ),
  { dir: join(ROOT, "docs/email-signatures/preview") },
);

rmSync(WORK, { recursive: true, force: true });
