// Email-safe building blocks for the Red Rose signature set.
// Tables, inline styles, fixed image sizes and solid fills only, so Outlook for Windows,
// Outlook on the web, Apple Mail, Gmail and phones all draw the same thing.

import { ASSET_BASE, color, font, company, doors, servicesHeading, disclaimer, procurement, tagged } from "./brand.mjs";

export const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// A sender is either CodeTwo placeholders (filled per person from Microsoft Entra ID when an
// email is sent) or a real person's values for previews.
export const codetwoSender = {
  mode: "codetwo",
  name: "{Display name}",
  title: "{Title}",
  email: "{E-mail}",
  mobile: "{Mobile}",
  credential: "{CustomAttribute1}",
  // CodeTwo swaps placeholders inside image addresses too, so each person's photo is
  // hosted as First.Last.png and picked up automatically.
  photo: `${ASSET_BASE}/people/{First name}.{Last name}.png`,
};

export const ron = {
  mode: "preview",
  name: "Ron Rose",
  title: "Founder & Chief Technology Officer",
  email: "rrose@redrosetechnologies.com",
  mobile: "",
  credential: "HIPAA Security Specialist",
  photo: `${ASSET_BASE}/people/Ron.Rose.png`,
};

const isCodetwo = (p) => p.mode === "codetwo";
const asset = (name) => `${ASSET_BASE}/${name}`;
const T = `font-family:${font.text};`;
const D = `font-family:${font.display};`;
const RESET = "mso-line-height-rule:exactly;";

// Marks an element CodeTwo has to insert from its editor (Photo, One-click survey, QR code,
// conditional placeholders). In previews the same slot gets a realistic stand-in.
function slot(sender, name, previewHtml, note) {
  if (isCodetwo(sender)) {
    return `<!-- CODETWO: ${note} -->{${name}}`;
  }
  return previewHtml;
}

// Wraps an optional row so the CodeTwo editor's "Remove if blank" can be applied to it.
function optional(sender, value, html) {
  if (isCodetwo(sender)) return `<!-- CODETWO: select this line and apply Remove if blank -->${html}`;
  return value ? html : "";
}

export function table(inner, style = "", extra = "") {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" ${extra} style="border-collapse:collapse;${style}">${inner}</table>`;
}

// Fluid on phones, capped at `w` px everywhere else (600 by default, CARD_W for the brand
// cards). Outlook for Windows ignores max-width, so it gets a fixed wrapper through a
// conditional comment.
export function fluid(inner, style = "", w = 600) {
  return `<!--[if mso]><table role="presentation" width="${w}" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->${table(
    inner,
    `width:100%;max-width:${w}px;${style}`,
    'width="100%"',
  )}<!--[if mso]></td></tr></table><![endif]-->`;
}

// Columns that sit side by side on a laptop and stack on a phone (Ron, 2026-12-11: "It needs to
// be dynamic"). There is no media query to lean on: Outlook drops <style> blocks, and when
// CodeTwo inserts a signature it also strips width from divs and vertical-align from tables,
// which is why the v2 inline-block divs arrived as one tall strip. What it keeps, checked in
// Outlook on the web and in Microsoft's own editor library (roosterjs), is display, width and
// max-width on a table. So each column is a table set to display:inline-table, width:100% and
// max-width of the column's size: side by side while the columns fit, each one the full width
// of the card once they don't. An inline table sits on the baseline of its first row, so every
// column opens with the same 1px row and the columns line up along their tops without
// vertical-align. `w` includes the column's right padding; `gap` is the space under each column,
// which separates them once they stack. Outlook for Windows ignores inline-table and gets real
// cells through the conditional table. Each line of columns also starts about one line of the
// mail app's own text below its top (the columns sit on that text's baseline), so the padding
// around a flow() is FLOW_LIFT smaller than it looks.
export const FLOW_LIFT = 12;
const FLOW_SPACER = `<tr><td style="font-size:1px;line-height:1px;">&nbsp;</td></tr>`;
export function flow(cols, gap = 0) {
  const mso = (html) => `<!--[if mso]>${html}<![endif]-->`;
  return (
    mso(`<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>`) +
    cols
      .map(
        (c) =>
          `${mso(`<td width="${c.w}" valign="top">`)}${table(
            `${FLOW_SPACER}<tr><td style="padding:0 0 ${gap}px 0;">${c.html}</td></tr>`,
            `display:inline-table;width:100%;max-width:${c.w}px;`,
          )}${mso("</td>")}`,
      )
      .join("") +
    mso("</tr></table>")
  );
}

// The colour goes on the <a> itself: Outlook rewrites links when it inserts a signature and
// drops colour set only on a span inside, so mail apps fell back to link blue (Ron, 2026-12-11).
function link(href, text, style) {
  if (!/(^|;)\s*color:/.test(style) && /<img /.test(text) === false) throw new Error(`link without a colour: ${href}`);
  return `<a href="${esc(href)}" style="text-decoration:none;${style}">${text}</a>`;
}

// A button that keeps its fill in Outlook for Windows (the cell carries the colour). A label given
// as two lines breaks at that point and nowhere else, so a long label stays inside a narrow column.
export function button(href, label, { bg = color.red, fg = color.white, border = bg } = {}) {
  const text = Array.isArray(label) ? label.map(esc).join("<br>") : esc(label);
  return table(
    `<tr><td bgcolor="${bg}" style="background:${bg};border:1px solid ${border};border-radius:6px;padding:9px 16px;mso-padding-alt:9px 16px;">${link(
      href,
      `${text}&nbsp;&rarr;`,
      `${T}${RESET}font-size:13px;line-height:16px;font-weight:700;color:${fg};display:inline-block;white-space:nowrap;`,
    )}</td></tr>`,
    "border-collapse:separate;",
  );
}

// The booking button: a conditional placeholder in CodeTwo, so Ron's emails book into his
// Roam lobby and everyone else's open the contact form.
export function bookingButtonRon(onDark = false) {
  return button(company.booking, "Book a 30-min strategy call", onDark ? { bg: color.white, fg: color.ink } : {});
}
export function bookingButtonTeam(onDark = false) {
  // two lines: "Book a complimentary IT checkup" on one line (228px) is wider than the card's
  // 193px action column and pushed it under the other two (Ron, 2026-12-12)
  return button(tagged("/contact", "book-checkup"), ["Book a complimentary", "IT checkup"], onDark ? { bg: color.white, fg: color.ink } : {});
}
function booking(sender, onDark = false) {
  return slot(
    sender,
    onDark ? "Booking button on dark" : "Booking button",
    bookingButtonRon(onDark),
    `conditional placeholder "${onDark ? "Booking button on dark" : "Booking button"}" (sender is Ron Rose: snippets/booking-button-ron${onDark ? "-dark" : ""}.html; everyone else: snippets/booking-button-team${onDark ? "-dark" : ""}.html)`,
  );
}

// Rose's tour is her 28-second intro: how Red Rose secures practices, keeps them on top of
// HIPAA and automates the busywork (public/rose/rose-house.vtt). The line says what it covers.
function meetRose(onDark = false) {
  const ink = onDark ? color.white : color.ink;
  const sub = onDark ? color.cardMuted : color.muted;
  const href = tagged("/?rose=play", "meet-rose");
  return table(
    `<tr><td valign="top" style="padding:2px 10px 0 0;">${link(
      href,
      `<img src="${asset(onDark ? "rose-thumb-dark.png" : "rose-thumb.png")}" width="36" height="36" alt="Play Rose's 28-second video" style="display:block;width:36px;height:36px;border:0;">`,
      "",
    )}</td><td valign="top" style="${T}${RESET}font-size:12px;line-height:17px;color:${sub};">${link(
      href,
      "Meet Rose, our AI-generated host",
      `font-weight:700;color:${ink};`,
    )}<br>A 28-second video on how we secure your practice and keep you on top of HIPAA</td></tr>`,
  );
}

// One line each, no T / E / W letters: a lone "T" was picked up by mail apps as a link (Ron, 2026-12-11).
function contactRows(sender, onDark = false) {
  const ink = onDark ? color.white : color.ink;
  const sub = onDark ? color.cardMuted : color.muted;
  const line = (html) => `<div style="${T}${RESET}font-size:13px;line-height:20px;color:${ink};">${html}</div>`;
  return [
    line(`${link(company.phoneHref, company.phone, `color:${ink};`)} <span style="color:${sub};">call or text</span>`),
    optional(sender, sender.mobile, line(`${esc(sender.mobile)} <span style="color:${sub};">mobile</span>`)),
    line(link(`mailto:${sender.email}`, esc(sender.email), `color:${ink};`)),
    line(link(tagged("/", "web-link"), company.web, `color:${ink};`)),
  ].join("");
}

function nameBlock(sender, onDark = false) {
  const ink = onDark ? color.white : color.ink;
  const label = onDark ? color.cardAccent : color.red;
  const sub = onDark ? color.cardMuted : color.muted;
  return [
    `<div style="${D}${RESET}font-size:24px;line-height:28px;font-weight:700;color:${ink};">${esc(sender.name)}</div>`,
    `<div style="${T}${RESET}font-size:12px;line-height:16px;font-weight:700;letter-spacing:0.5px;color:${label};padding:4px 0 0 0;">${esc(sender.title)}</div>`,
    optional(
      sender,
      sender.credential,
      `<div style="${T}${RESET}font-size:12px;line-height:16px;color:${sub};padding:2px 0 0 0;">${esc(sender.credential)}</div>`,
    ),
    `<div style="${D}${RESET}font-size:15px;line-height:20px;font-weight:700;color:${ink};padding:8px 0 0 0;">${company.name}</div>`,
    `<div style="${T}${RESET}font-size:13px;line-height:18px;color:${sub};">${company.tagline}</div>`,
  ].join("");
}

function photo(sender, size = 96) {
  return `<img src="${esc(sender.photo)}" width="${size}" height="${size}" alt="${esc(sender.name)}" style="display:block;width:${size}px;height:${size}px;border:0;border-radius:12px;">`;
}

// The three services as a short list, one line each on a desktop. A three-column row was
// squeezed to one word a line on phones (Ron, 2026-12-11). Shield carries its starting price,
// so no Shield banner is needed under the card.
function doorsBlock(onDark = false) {
  const ink = onDark ? color.white : color.ink;
  const sub = onDark ? color.cardMuted : color.muted;
  const label = onDark ? color.cardAccent : color.red;
  const rows = doors
    .map(
      (d, i) =>
        `<tr><td valign="top" width="76" style="width:76px;padding:0 10px ${i < doors.length - 1 ? 8 : 0}px 0;${T}${RESET}font-size:13px;line-height:19px;font-weight:700;white-space:nowrap;">${link(
          tagged(d.path, `door-${d.key}`),
          `${d.short}&nbsp;&rarr;`,
          `color:${label};font-weight:700;`,
        )}</td><td valign="top" style="padding:0 0 ${i < doors.length - 1 ? 8 : 0}px 0;${T}${RESET}font-size:13px;line-height:19px;color:${sub};">${d.line}${
          d.offer ? ` <span style="color:${ink};font-weight:700;white-space:nowrap;">${d.offer}</span>` : ""
        }</td></tr>`,
    )
    .join("");
  const heading = table(
    `<tr><td valign="middle" style="padding:0 10px 0 0;"><img src="${asset("crest-tile.png")}" width="32" height="32" alt="Red Rose crest" style="display:block;width:32px;height:32px;border:0;"></td><td valign="middle" style="${D}${RESET}font-size:14px;line-height:18px;font-weight:700;color:${ink};">${servicesHeading}</td></tr>`,
  );
  return `${heading}<div style="font-size:12px;line-height:12px;">&nbsp;</div>${table(rows, "width:100%;", 'width="100%"')}`;
}

// The wide cards' lower band: the heading and Rose's video on one line, then the three services
// side by side, so the card reads across the email instead of down it (Ron, 2026-12-11). On a
// phone each piece takes its own line.
const BAND_GAP = 2;
function servicesBand() {
  const ink = color.white;
  const sub = color.cardMuted;
  const label = color.cardAccent;
  const heading = table(
    `<tr><td valign="middle" style="padding:0 10px 0 0;"><img src="${asset("crest-tile.png")}" width="32" height="32" alt="Red Rose crest" style="display:block;width:32px;height:32px;border:0;"></td><td valign="middle" style="${D}${RESET}font-size:15px;line-height:20px;font-weight:700;color:${ink};">${servicesHeading}</td></tr>`,
  );
  const top = flow(
    [
      { w: CARD_INNER - ROSE_W, html: `<div style="padding:0 ${CARD_PAD}px 0 0;">${heading}</div>` },
      { w: ROSE_W, html: meetRose(true) },
    ],
    BAND_GAP,
  );
  const col = Math.floor(CARD_INNER / doors.length);
  const cells = doors.map((d, i) => ({
    w: i < doors.length - 1 ? col : CARD_INNER - col * (doors.length - 1),
    html: `<div style="padding:0 ${i < doors.length - 1 ? 24 : 0}px 0 0;"><div style="${T}${RESET}font-size:14px;line-height:20px;font-weight:700;">${link(
      tagged(d.path, `door-${d.key}`),
      `${d.short}&nbsp;&rarr;`,
      `color:${label};font-weight:700;`,
    )}</div><div style="${T}${RESET}font-size:13px;line-height:19px;color:${sub};padding:4px 0 0 0;">${d.line}</div>${
      d.offer ? `<div style="${T}${RESET}font-size:13px;line-height:19px;color:${ink};font-weight:700;padding:2px 0 0 0;">${d.offer}</div>` : ""
    }</div>`,
  }));
  return `${top}<div style="border-top:1px solid #4A2227;font-size:1px;line-height:1px;margin:${14 - BAND_GAP}px 0 ${14 - FLOW_LIFT}px 0;">&nbsp;</div>${flow(cells, BAND_GAP)}`;
}

function trustLine(onDark = false) {
  const sub = onDark ? color.cardMuted : color.muted;
  const ink = onDark ? color.white : color.ink;
  return `<div style="${T}${RESET}font-size:11px;line-height:17px;color:${sub};"><span style="color:${ink};font-weight:700;">${company.microsoft}</span> &nbsp;|&nbsp; <span style="color:${ink};font-weight:700;">${company.anthropic}</span></div><div style="${T}${RESET}font-size:11px;line-height:17px;color:${sub};">${company.place} &nbsp;|&nbsp; ${company.reach}</div>`;
}

const hr = (c = color.hairline) =>
  `<tr><td style="padding:0;"><div style="border-top:1px solid ${c};font-size:1px;line-height:1px;">&nbsp;</div></td></tr>`;

// Option A: the light executive signature for new emails to people outside Red Rose.
export function signatureLight(sender) {
  const top = flow([
    { w: 112, html: `<div style="padding:0 16px 14px 0;">${photo(sender)}</div>` },
    {
      w: 480,
      html: `<div style="border-left:2px solid ${color.red};padding:0 0 0 16px;">${nameBlock(sender)}<div style="font-size:12px;line-height:12px;">&nbsp;</div>${contactRows(
        sender,
      )}<div style="font-size:14px;line-height:14px;">&nbsp;</div>${booking(sender)}<div style="font-size:12px;line-height:12px;">&nbsp;</div>${meetRose()}</div>`,
    },
  ]);
  return fluid(
    `<tr><td style="padding:0 0 16px 0;">${top}</td></tr>${hr()}<tr><td style="padding:14px 0 14px 0;">${doorsBlock()}</td></tr>${hr()}<tr><td style="padding:12px 0 0 0;">${trustLine()}</td></tr>`,
    `color:${color.ink};`,
  );
}

// Option B: the oxblood brand card, wide on a laptop and stacked on a phone (Ron, 2026-12-11).
// v2 put the photo and QR in a left column beside the details, but those columns were divs
// Outlook flattened, so the card arrived as one tall strip with the right half of the email
// empty. Now it runs across: photo, then who and how to reach, then the booking button and the
// QR; below, the three services side by side with Rose's video beside their heading; credentials
// under the card. Each of those is a flow() column, so on a phone they fall into one column in
// the same order, each the full width of the card.
export const CARD_W = 760;
export const CARD_PHOTO = 176;
export const CARD_QR = 100;
const CARD_PAD = 24;
export const CARD_INNER = CARD_W - CARD_PAD * 2;
const ROSE_W = 300;
const ACT_W = 250;

function saveContact(qr, line = "Save my contact") {
  return table(
    `<tr><td valign="middle" style="padding:0 12px 0 0;">${table(
      `<tr><td bgcolor="${color.white}" style="background:${color.white};border-radius:8px;padding:6px;">${qr}</td></tr>`,
      "border-collapse:separate;",
    )}</td><td valign="middle" style="${T}${RESET}font-size:11px;line-height:16px;color:${color.cardMuted};"><span style="color:${color.white};font-weight:700;">${line}</span><br>Scan with your phone's camera</td></tr>`,
  );
}

const TOP_GAP = 4;
function wideCard(left, actions) {
  const top = flow([...left, { w: ACT_W, html: actions }], TOP_GAP);
  const inner = `<tr><td bgcolor="${color.ink}" style="background:${color.ink};border-radius:14px 14px 0 0;padding:${22 - FLOW_LIFT}px ${CARD_PAD}px ${22 - TOP_GAP}px ${CARD_PAD}px;">${top}</td></tr><tr><td bgcolor="${color.cardSurface}" style="background:${color.cardSurface};border-radius:0 0 14px 14px;padding:${18 - FLOW_LIFT}px ${CARD_PAD}px ${20 - BAND_GAP}px ${CARD_PAD}px;">${servicesBand()}</td></tr><tr><td style="padding:12px 2px 0 2px;">${trustLine()}</td></tr>`;
  return fluid(inner, "", CARD_W);
}

export function signatureCard(sender) {
  const qr = slot(
    sender,
    "QR Code image",
    `<img src="qr-standin.png" width="${CARD_QR}" height="${CARD_QR}" alt="QR code slot: CodeTwo draws a vCard QR here" style="display:block;width:${CARD_QR}px;height:${CARD_QR}px;border:0;">`,
    `insert the QR Code image placeholder (${CARD_QR} x ${CARD_QR}, vCard with Display name, Title, Company, Phone, E-mail, Web page)`,
  );
  const photoW = CARD_PHOTO + CARD_PAD;
  return wideCard(
    [
      { w: photoW, html: `<div style="padding:0 ${CARD_PAD}px 0 0;">${photo(sender, CARD_PHOTO)}</div>` },
      { w: CARD_INNER - photoW - ACT_W, html: `<div style="padding:0 ${CARD_PAD}px 0 0;">${nameBlock(sender, true)}<div style="font-size:12px;line-height:12px;">&nbsp;</div>${contactRows(sender, true)}</div>` },
    ],
    `${booking(sender, true)}<div style="font-size:18px;line-height:18px;">&nbsp;</div>${saveContact(qr)}`,
  );
}

// Replies and forwards: two lines, so long threads stay readable.
const SEP = `&nbsp;&nbsp;|&nbsp;`;
const nowrap = (html) => `<span style="white-space:nowrap;">${html}</span>`;

export function signatureReply(sender) {
  const ink = color.ink;
  return table(
    `<tr><td valign="top" style="padding:2px 10px 0 0;"><img src="${asset("crest-tile.png")}" width="28" height="28" alt="Red Rose crest" style="display:block;width:28px;height:28px;border:0;"></td><td valign="top" style="${T}${RESET}font-size:13px;line-height:19px;color:${color.muted};"><span style="${D}font-weight:700;color:${ink};">${esc(sender.name)}</span>${SEP}${esc(sender.title)}<br>${company.name}<br>${nowrap(
      `${link(company.phoneHref, company.phone, `color:${ink};`)}${SEP}`,
    )} ${nowrap(`${link(tagged("/", "reply-web"), company.web, `color:${ink};`)}${SEP}`)} ${nowrap(
      link(company.booking, "Book a call&nbsp;&rarr;", `color:${color.red};font-weight:700;`),
    )}</td></tr>`,
    "max-width:600px;",
  );
}

export function teamStarBadge() {
  return table(
    `<tr><td bgcolor="${color.surface}" style="background:${color.surface};border-radius:6px;padding:6px 10px;${T}${RESET}font-size:12px;line-height:16px;color:${color.ink};"><span style="color:${color.red};font-weight:700;">&#9733; Team star this month.</span> Thank them with a W!N in Roam.</td></tr>`,
  );
}

// Inside Red Rose: name, how to reach me, and a slot for team recognition.
export function signatureInternal(sender, { star = false } = {}) {
  const badge = slot(
    sender,
    "Team star badge",
    star ? teamStarBadge() : "",
    'conditional placeholder "Team star badge" (sender is a member of the Team Star group gets snippets/team-star.html, default: empty). Wrap with Remove if blank',
  );
  return table(
    `<tr><td style="${T}${RESET}font-size:13px;line-height:19px;color:${color.muted};padding:0 0 6px 0;"><span style="${D}font-weight:700;color:${color.ink};">${esc(sender.name)}</span> &nbsp;|&nbsp; ${esc(
      sender.title,
    )}<br>${link(`mailto:${sender.email}`, esc(sender.email), `color:${color.ink};`)} &nbsp;|&nbsp; Find me in our Roam office</td></tr><tr><td>${badge}</td></tr>`,
    "max-width:600px;",
  );
}

// Help desk replies from the Shield team, with a one-click survey.
export function signatureHelpDesk(sender) {
  const survey = slot(
    sender,
    "One-click survey",
    `<div style="font-size:0;line-height:0;">${["Poor", "Fair", "Good", "Great", "Excellent"]
      .map(
        (l, i) =>
          `<a href="#" style="text-decoration:none;display:inline-block;vertical-align:top;margin:0 6px 6px 0;background:${color.white};border:1px solid ${color.hairline};border-radius:6px;padding:6px 9px;${T}${RESET}font-size:12px;line-height:16px;color:${color.ink};"><span style="color:${color.red};font-weight:700;">${i + 1}&nbsp;&#9733;</span>&nbsp;${l}</a>`,
      )
      .join("")}</div>`,
    "insert the One-click survey (5-point, labels Poor, Fair, Good, Great, Excellent). Results land in CodeTwo Insights",
  );
  return fluid(
    `<tr><td style="padding:0 0 14px 0;">${signatureReply(sender)}</td></tr><tr><td bgcolor="${color.surface}" style="background:${color.surface};border-radius:10px;padding:14px 16px;"><div style="${D}${RESET}font-size:14px;line-height:20px;font-weight:700;color:${color.ink};">How did we do on this request?</div><div style="${T}${RESET}font-size:12px;line-height:17px;color:${color.muted};padding:0 0 10px 0;">One click tells the Shield team. It takes a second.</div>${survey}<div style="${T}${RESET}font-size:12px;line-height:17px;color:${color.muted};padding:4px 0 0 0;">Something down right now? Call ${link(
      company.phoneHref,
      company.phone,
      `color:${color.ink};font-weight:700;`,
    )} or reply to this email.</div></td></tr>`,
  );
}

export function bannerBlock(b, w = 600) {
  return fluid(
    `<tr><td style="padding:14px 0 0 0;">${link(
      tagged(b.path, `banner-${b.key}`, `banner-${b.key}`),
      `<img src="${asset(b.file)}" width="${w}" height="${w / 4}" alt="${esc(b.alt)}" style="display:block;width:100%;max-width:${w}px;height:auto;border:0;border-radius:10px;">`,
      "",
    )}</td></tr>`,
    "",
    w,
  );
}

// Government buyers: a companion card under option B, added only when a recipient is on a
// .gov, .mil or state domain. The registration numbers are set large so a contracting officer
// can copy them straight into a vendor file.
export function governmentBlock() {
  const stat = (l, v, w) => ({
    w,
    html: `<div style="padding:0 16px 12px 0;"><div style="${T}${RESET}font-size:11px;line-height:16px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:${color.cardAccent};">${l}</div><div style="${D}${RESET}font-size:16px;line-height:22px;font-weight:700;color:${color.white};">${v}</div></div>`,
  });
  const ids = flow([stat("UEI", procurement.uei, 200), stat("CAGE", procurement.cage, 140), stat("NAICS", procurement.naics, CARD_INNER - 340)]);
  return fluid(
    `<tr><td style="padding:14px 0 0 0;">${table(
      `<tr><td bgcolor="${color.ink}" style="background:${color.ink};border-radius:14px 14px 0 0;padding:14px ${CARD_PAD}px 12px ${CARD_PAD}px;${D}${RESET}font-size:15px;line-height:20px;font-weight:700;color:${color.white};">For government buyers<br><span style="${T}font-size:12px;line-height:17px;font-weight:400;color:${color.cardMuted};">Our registration details, ready for your vendor file.</span></td></tr><tr><td bgcolor="${color.cardSurface}" style="background:${color.cardSurface};border-radius:0 0 14px 14px;padding:${16 - FLOW_LIFT}px ${CARD_PAD}px 6px ${CARD_PAD}px;">${ids}<div style="border-top:1px solid #4A2227;font-size:1px;line-height:1px;margin:0 0 10px 0;">&nbsp;</div><div style="${T}${RESET}font-size:12px;line-height:18px;color:${color.cardMuted};padding:0 0 10px 0;"><span style="color:${color.white};font-weight:700;">${company.microsoft}</span> &nbsp;|&nbsp; ${procurement.reseller}</div></td></tr>`,
      "width:100%;border-collapse:separate;",
      'width="100%"',
    )}</td></tr>`,
    "",
    CARD_W,
  );
}

export function disclaimerBlock() {
  return fluid(
    `<tr><td style="padding:14px 0 0 0;${T}${RESET}font-size:10px;line-height:15px;color:${color.muted};">${esc(disclaimer).replace(
      "Red Rose Technologies Confidentiality Notice:",
      `<span style="font-weight:700;">Red Rose Technologies Confidentiality Notice:</span>`,
    )}</td></tr>`,
    "",
    CARD_W,
  );
}

// Autoresponder (cloud rule): the reply someone gets when they write to info@ after hours.
// info@: the company mailbox. Same brand card as option B, with the crest and the team in place
// of a person, so a reply from info@ looks as finished as one from Ron. CodeTwo applies it when
// info@ is in the From field (Outlook mode needs "match the From field" switched on).
const infoSender = { mode: "codetwo" };

export function signatureInfoCard(preview = false) {
  const s = preview ? { mode: "preview" } : infoSender;
  const qr = slot(
    s,
    "QR Code image",
    `<img src="qr-standin.png" width="${CARD_QR}" height="${CARD_QR}" alt="QR code slot: CodeTwo draws a vCard QR here" style="display:block;width:${CARD_QR}px;height:${CARD_QR}px;border:0;">`,
    `insert the QR Code image placeholder (${CARD_QR} x ${CARD_QR}, vCard: ${company.name}, ${company.phone}, ${company.info}, ${company.web})`,
  );
  const line = (html) => `<div style="${T}${RESET}font-size:13px;line-height:20px;color:${color.white};">${html}</div>`;
  const head = table(
    `<tr><td valign="top" style="padding:2px 12px 0 0;"><img src="${asset("crest-tile.png")}" width="32" height="32" alt="Red Rose crest" style="display:block;width:32px;height:32px;border:0;"></td><td valign="top"><div style="${D}${RESET}font-size:24px;line-height:28px;font-weight:700;color:${color.white};">${company.name}</div><div style="${T}${RESET}font-size:12px;line-height:16px;font-weight:700;letter-spacing:0.5px;color:${color.cardAccent};padding:4px 0 0 0;">Client team</div><div style="${T}${RESET}font-size:13px;line-height:18px;color:${color.cardMuted};padding:6px 0 0 0;">${company.tagline}</div></td></tr>`,
  );
  const reach = [
    line(`${link(company.phoneHref, company.phone, `color:${color.white};`)} <span style="color:${color.cardMuted};">call or text</span>`),
    line(link(`mailto:${company.info}`, company.info, `color:${color.white};`)),
    line(link(tagged("/", "info-web-link"), company.web, `color:${color.white};`)),
    line(`<span style="color:${color.cardMuted};">${company.hours}</span>`),
  ].join("");
  const headW = 244;
  return wideCard(
    [
      { w: headW, html: `<div style="padding:0 ${CARD_PAD}px 0 0;">${head}</div>` },
      { w: CARD_INNER - headW - ACT_W, html: `<div style="padding:0 ${CARD_PAD}px 0 0;">${reach}</div>` },
    ],
    `${bookingButtonTeam(true)}<div style="font-size:18px;line-height:18px;">&nbsp;</div>${saveContact(qr, "Save our contact")}`,
  );
}

export function signatureInfoReply() {
  const ink = color.ink;
  return table(
    `<tr><td valign="top" style="padding:2px 10px 0 0;"><img src="${asset("crest-tile.png")}" width="28" height="28" alt="Red Rose crest" style="display:block;width:28px;height:28px;border:0;"></td><td valign="top" style="${T}${RESET}font-size:13px;line-height:19px;color:${color.muted};"><span style="${D}font-weight:700;color:${ink};">${company.name}</span>${SEP}Client team<br>${nowrap(
      `${link(company.phoneHref, company.phone, `color:${ink};`)}${SEP}`,
    )} ${nowrap(`${link(`mailto:${company.info}`, company.info, `color:${ink};`)}${SEP}`)} ${nowrap(link(tagged("/", "info-reply-web"), company.web, `color:${ink};`))}<br>${nowrap(
      `${company.hoursShort}${SEP}`,
    )} ${nowrap(link(tagged("/contact", "info-reply-checkup"), "Book a complimentary IT checkup&nbsp;&rarr;", `color:${color.red};font-weight:700;`))}</td></tr>`,
    "max-width:600px;",
  );
}

export function autoreplyBody() {
  const p = (html) => `<p style="${T}${RESET}font-size:14px;line-height:21px;color:${color.ink};margin:0 0 12px 0;">${html}</p>`;
  return `${p("Thank you for writing to Red Rose Technologies.")}${p(
    "A member from our team will reach out to you shortly.",
  )}${p(`Our hours are ${company.hours}.`)}${p(
    `If something is down or you think you have been hacked, call ${link(company.phoneHref, company.phone, `color:${color.red};font-weight:700;`)} now.`,
  )}${p(`To pick a time yourself, ${link(company.booking, "book a 30-minute call", `color:${color.red};font-weight:700;`)}.`)}`;
}
