// Email-safe building blocks for the Red Rose signature set.
// Tables, inline styles, fixed image sizes and solid fills only, so Outlook for Windows,
// Outlook on the web, Apple Mail, Gmail and phones all draw the same thing.

import { ASSET_BASE, color, font, company, doors, disclaimer, procurement, tagged } from "./brand.mjs";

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

// Fluid on phones, capped at 600px everywhere else. Outlook for Windows ignores max-width,
// so it gets a fixed 600px wrapper through a conditional comment.
export function fluid(inner, style = "") {
  return `<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->${table(
    inner,
    `width:100%;max-width:600px;${style}`,
    'width="100%"',
  )}<!--[if mso]></td></tr></table><![endif]-->`;
}

// Columns that sit side by side when there is room and stack on phones, with no media query.
// Outlook for Windows gets a fixed table from conditional comments.
export function columns(cols, gap = 0) {
  const mso = (html) => `<!--[if mso]>${html}<![endif]-->`;
  let out = mso(`<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>`);
  cols.forEach((c, i) => {
    out += mso(`<td width="${c.w}" valign="${c.valign || "top"}">`);
    const width = c.fill ? `width:100%;max-width:${c.w}px;` : `width:${c.w}px;`;
    out += `<div style="display:inline-block;vertical-align:${c.valign || "top"};${width}${i < cols.length - 1 && gap ? "" : ""}">${c.html}</div>`;
    out += mso(`</td>`);
  });
  out += mso(`</tr></table>`);
  return `<div style="font-size:0;line-height:0;">${out}</div>`;
}

function link(href, text, style) {
  return `<a href="${esc(href)}" style="text-decoration:none;${style}">${text}</a>`;
}

// A button that keeps its fill in Outlook for Windows (the cell carries the colour).
export function button(href, label, { bg = color.red, fg = color.white, border = bg } = {}) {
  return table(
    `<tr><td bgcolor="${bg}" style="background:${bg};border:1px solid ${border};border-radius:6px;padding:9px 16px;mso-padding-alt:9px 16px;">${link(
      href,
      `${esc(label)}&nbsp;&rarr;`,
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
  return button(tagged("/contact", "book-checkup"), "Book a free IT checkup", onDark ? { bg: color.white, fg: color.ink } : {});
}
function booking(sender, onDark = false) {
  return slot(
    sender,
    onDark ? "Booking button on dark" : "Booking button",
    bookingButtonRon(onDark),
    `conditional placeholder "${onDark ? "Booking button on dark" : "Booking button"}" (sender is Ron Rose: snippets/booking-button-ron${onDark ? "-dark" : ""}.html; everyone else: snippets/booking-button-team${onDark ? "-dark" : ""}.html)`,
  );
}

function meetRose(onDark = false) {
  const ink = onDark ? color.white : color.ink;
  const sub = onDark ? color.cardMuted : color.muted;
  return table(
    `<tr><td valign="middle" style="padding:0 8px 0 0;">${link(
      tagged("/?rose=play", "meet-rose"),
      `<img src="${asset(onDark ? "rose-thumb-dark.png" : "rose-thumb.png")}" width="36" height="36" alt="Play Rose's 28-second tour" style="display:block;width:36px;height:36px;border:0;">`,
      "",
    )}</td><td valign="middle" style="${T}${RESET}font-size:12px;line-height:16px;color:${sub};">${link(
      tagged("/?rose=play", "meet-rose"),
      `<span style="font-weight:700;color:${ink};">Meet Rose</span>`,
      "",
    )}<br>Our AI-generated host, 28-second tour</td></tr>`,
  );
}

function contactRows(sender, onDark = false) {
  const label = onDark ? color.cardAccent : color.red;
  const ink = onDark ? color.white : color.ink;
  const sub = onDark ? color.cardMuted : color.muted;
  const row = (l, html) =>
    `<tr><td style="${T}${RESET}font-size:11px;line-height:20px;font-weight:700;letter-spacing:1px;color:${label};padding:0 10px 0 0;" valign="top">${l}</td><td style="${T}${RESET}font-size:13px;line-height:20px;color:${ink};">${html}</td></tr>`;
  const rows = [
    row("T", `${link(company.phoneHref, company.phone, `color:${ink};`)} <span style="color:${sub};">(call or text)</span>`),
    optional(sender, sender.mobile, row("M", esc(sender.mobile))),
    row("E", link(`mailto:${sender.email}`, esc(sender.email), `color:${ink};`)),
    row("W", link(tagged("/", "web-link"), company.web, `color:${ink};`)),
  ];
  return table(rows.join(""));
}

function nameBlock(sender, onDark = false) {
  const ink = onDark ? color.white : color.ink;
  const label = onDark ? color.cardAccent : color.red;
  const sub = onDark ? color.cardMuted : color.muted;
  return [
    `<div style="${D}${RESET}font-size:24px;line-height:28px;font-weight:700;color:${ink};">${esc(sender.name)}</div>`,
    `<div style="${T}${RESET}font-size:11px;line-height:16px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:${label};padding:4px 0 0 0;">${esc(sender.title)}</div>`,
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

function doorsBlock(onDark = false) {
  const ink = onDark ? color.white : color.ink;
  const sub = onDark ? color.cardMuted : color.muted;
  const label = onDark ? color.cardAccent : color.red;
  const cells = doors
    .map(
      (d, i) =>
        `<td valign="top" width="33%" style="width:33%;padding:0 ${i < 2 ? 12 : 0}px 0 0;">${link(
          tagged(d.path, `door-${d.key}`),
          `<span style="${T}${RESET}display:block;font-size:11px;line-height:16px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:${label};">${d.short}&nbsp;&rarr;</span>`,
          "",
        )}<div style="${T}${RESET}font-size:12px;line-height:17px;color:${sub};padding:2px 0 0 0;">${d.line}</div></td>`,
    )
    .join("");
  const heading = table(
    `<tr><td valign="middle" style="padding:0 10px 0 0;"><img src="${asset("crest-tile.png")}" width="32" height="32" alt="Red Rose crest" style="display:block;width:32px;height:32px;border:0;"></td><td valign="middle" style="${D}${RESET}font-size:13px;line-height:18px;font-weight:700;color:${ink};">Three teams behind one front door</td></tr>`,
  );
  return `${heading}<div style="font-size:10px;line-height:10px;">&nbsp;</div>${table(`<tr>${cells}</tr>`, "width:100%;", 'width="100%"')}`;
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
  const top = columns([
    { w: 112, html: `<div style="padding:0 16px 14px 0;">${photo(sender)}</div>` },
    {
      w: 480,
      fill: true,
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

// Option B: the oxblood brand card.
export function signatureCard(sender) {
  const qr = slot(
    sender,
    "QR Code image",
    `<img src="qr-standin.png" width="64" height="64" alt="QR code slot: CodeTwo draws a vCard QR here" style="display:block;width:64px;height:64px;border:0;">`,
    "insert the QR Code image placeholder (64 x 64, vCard with Display name, Title, Company, Phone, E-mail, Web page)",
  );
  const head = columns([
    { w: 112, html: `<div style="padding:0 16px 14px 0;">${photo(sender)}</div>` },
    { w: 440, fill: true, html: `${nameBlock(sender, true)}<div style="font-size:12px;line-height:12px;">&nbsp;</div>${contactRows(sender, true)}` },
  ]);
  const actions = columns([
    { w: 272, valign: "middle", html: `<div style="padding:0 0 10px 0;">${booking(sender, true)}</div>` },
    { w: 260, valign: "middle", fill: true, html: `<div style="padding:0 0 10px 0;">${meetRose(true)}</div>` },
  ]);
  const inner = `<tr><td bgcolor="${color.ink}" style="background:${color.ink};border-radius:14px 14px 0 0;padding:20px 20px 16px 20px;">${head}<div style="font-size:14px;line-height:14px;">&nbsp;</div>${actions}</td></tr><tr><td bgcolor="${color.cardSurface}" style="background:${color.cardSurface};border-radius:0 0 14px 14px;padding:14px 20px 16px 20px;">${doorsBlock(
    true,
  )}<div style="border-top:1px solid #4A2227;font-size:1px;line-height:1px;margin:14px 0 12px 0;">&nbsp;</div>${table(
    `<tr><td valign="middle" style="padding:0 12px 0 0;">${qr}</td><td valign="middle" style="${T}${RESET}font-size:12px;line-height:17px;color:${color.cardMuted};"><span style="color:${color.white};font-weight:700;">Save my contact</span><br>Point your phone's camera here to add me to your contacts.</td></tr>`,
  )}</td></tr><tr><td style="padding:12px 2px 0 2px;">${trustLine()}</td></tr>`;
  return fluid(inner);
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

export function bannerBlock(b) {
  return fluid(
    `<tr><td style="padding:14px 0 0 0;">${link(
      tagged(b.path, `banner-${b.key}`, `banner-${b.key}`),
      `<img src="${asset(b.file)}" width="600" height="150" alt="${esc(b.alt)}" style="display:block;width:100%;max-width:600px;height:auto;border:0;border-radius:10px;">`,
      "",
    )}</td></tr>`,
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
  const ids = columns([stat("UEI", procurement.uei, 180), stat("CAGE", procurement.cage, 120), { ...stat("NAICS", procurement.naics, 250), fill: true }]);
  return fluid(
    `<tr><td style="padding:14px 0 0 0;">${table(
      `<tr><td bgcolor="${color.ink}" style="background:${color.ink};border-radius:14px 14px 0 0;padding:14px 20px 12px 20px;${D}${RESET}font-size:15px;line-height:20px;font-weight:700;color:${color.white};">For government buyers<br><span style="${T}font-size:12px;line-height:17px;font-weight:400;color:${color.cardMuted};">Our registration details, ready for your vendor file.</span></td></tr><tr><td bgcolor="${color.cardSurface}" style="background:${color.cardSurface};border-radius:0 0 14px 14px;padding:16px 20px 6px 20px;">${ids}<div style="border-top:1px solid #4A2227;font-size:1px;line-height:1px;margin:0 0 10px 0;">&nbsp;</div><div style="${T}${RESET}font-size:12px;line-height:18px;color:${color.cardMuted};padding:0 0 10px 0;"><span style="color:${color.white};font-weight:700;">${company.microsoft}</span> &nbsp;|&nbsp; ${procurement.reseller}</div></td></tr>`,
      "width:100%;border-collapse:separate;",
      'width="100%"',
    )}</td></tr>`,
  );
}

export function disclaimerBlock() {
  return fluid(
    `<tr><td style="padding:14px 0 0 0;${T}${RESET}font-size:10px;line-height:15px;color:${color.muted};">${esc(disclaimer).replace(
      "Red Rose Technologies Confidentiality Notice:",
      `<span style="font-weight:700;">Red Rose Technologies Confidentiality Notice:</span>`,
    )}</td></tr>`,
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
    `<img src="qr-standin.png" width="64" height="64" alt="QR code slot: CodeTwo draws a vCard QR here" style="display:block;width:64px;height:64px;border:0;">`,
    `insert the QR Code image placeholder (64 x 64, vCard: ${company.name}, ${company.phone}, ${company.info}, ${company.web})`,
  );
  const row = (l, html) =>
    `<tr><td style="${T}${RESET}font-size:11px;line-height:20px;font-weight:700;letter-spacing:1px;color:${color.cardAccent};padding:0 10px 0 0;" valign="top">${l}</td><td style="${T}${RESET}font-size:13px;line-height:20px;color:${color.white};">${html}</td></tr>`;
  const rows = table(
    [
      row("T", `${link(company.phoneHref, company.phone, `color:${color.white};`)} <span style="color:${color.cardMuted};">(call or text)</span>`),
      row("E", link(`mailto:${company.info}`, company.info, `color:${color.white};`)),
      row("W", link(tagged("/", "info-web-link"), company.web, `color:${color.white};`)),
      row("H", `${company.hours}`),
    ].join(""),
  );
  const head = `${table(
    `<tr><td valign="top" style="padding:2px 12px 0 0;"><img src="${asset("crest-tile.png")}" width="32" height="32" alt="Red Rose crest" style="display:block;width:32px;height:32px;border:0;"></td><td valign="top"><div style="${D}${RESET}font-size:24px;line-height:28px;font-weight:700;color:${color.white};">${company.name}</div><div style="${T}${RESET}font-size:11px;line-height:16px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:${color.cardAccent};padding:4px 0 0 0;">Client team</div><div style="${T}${RESET}font-size:13px;line-height:18px;color:${color.cardMuted};padding:6px 0 0 0;">${company.tagline}</div></td></tr>`,
  )}<div style="font-size:12px;line-height:12px;">&nbsp;</div>${rows}`;
  const actions = columns([
    { w: 272, valign: "middle", html: `<div style="padding:0 0 10px 0;">${bookingButtonTeam(true)}</div>` },
    { w: 260, valign: "middle", fill: true, html: `<div style="padding:0 0 10px 0;">${meetRose(true)}</div>` },
  ]);
  const inner = `<tr><td bgcolor="${color.ink}" style="background:${color.ink};border-radius:14px 14px 0 0;padding:20px 20px 16px 20px;">${head}<div style="font-size:14px;line-height:14px;">&nbsp;</div>${actions}</td></tr><tr><td bgcolor="${color.cardSurface}" style="background:${color.cardSurface};border-radius:0 0 14px 14px;padding:14px 20px 16px 20px;">${doorsBlock(
    true,
  )}<div style="border-top:1px solid #4A2227;font-size:1px;line-height:1px;margin:14px 0 12px 0;">&nbsp;</div>${table(
    `<tr><td valign="middle" style="padding:0 12px 0 0;">${qr}</td><td valign="middle" style="${T}${RESET}font-size:12px;line-height:17px;color:${color.cardMuted};"><span style="color:${color.white};font-weight:700;">Save our contact</span><br>Point your phone's camera here to add us to your contacts.</td></tr>`,
  )}</td></tr><tr><td style="padding:12px 2px 0 2px;">${trustLine()}</td></tr>`;
  return fluid(inner);
}

export function signatureInfoReply() {
  const ink = color.ink;
  return table(
    `<tr><td valign="top" style="padding:2px 10px 0 0;"><img src="${asset("crest-tile.png")}" width="28" height="28" alt="Red Rose crest" style="display:block;width:28px;height:28px;border:0;"></td><td valign="top" style="${T}${RESET}font-size:13px;line-height:19px;color:${color.muted};"><span style="${D}font-weight:700;color:${ink};">${company.name}</span>${SEP}Client team<br>${nowrap(
      `${link(company.phoneHref, company.phone, `color:${ink};`)}${SEP}`,
    )} ${nowrap(`${link(`mailto:${company.info}`, company.info, `color:${ink};`)}${SEP}`)} ${nowrap(link(tagged("/", "info-reply-web"), company.web, `color:${ink};`))}<br>${nowrap(
      `${company.hoursShort}${SEP}`,
    )} ${nowrap(link(tagged("/contact", "info-reply-checkup"), "Book a free IT checkup&nbsp;&rarr;", `color:${color.red};font-weight:700;`))}</td></tr>`,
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
