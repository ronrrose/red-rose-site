# Red Rose email brand guide

How Red Rose Technologies looks and sounds at the bottom of every email. It covers the
signature set in this folder, the rotating banners, and the rules for anyone who adds to them.

Source of truth: `scripts/email-signatures/brand.mjs` (colours, copy, links) and `parts.mjs`
(layout). Change those, run the build, never hand-edit the generated HTML.

```bash
node scripts/email-signatures/build.mjs
```

```bash
EMAIL_FONTS_DIR=/path/to/red-hat-woff2 node scripts/email-signatures/assets.mjs
```

## 1. The set

| File | When it is used | What it shows |
|---|---|---|
| `10-new-external-light` | Option A, the light alternative (kept for client demos) | Photo, name, title, credential, contact rows, booking button, Meet Rose, the three connected services, trust line |
| `11-new-external-card` | New emails to outside addresses (option B, chosen 2026-12-10; wide and dynamic layout 2026-12-11) | An oxblood card up to 760px wide that reads across on a laptop and stacks on a phone: the 176px photo; name, title, credential, phone, email and web; then the booking button with the "Save my contact" QR beside its caption. Below, "Three connected services to support you" with Meet Rose beside the heading and the three services side by side (no prices since 2026-12-11), so no banner is needed |
| `15-info-new` | New emails sent from info@ | The brand card with the crest and "Client team" in place of a person, info@, the hours, the complimentary IT checkup button, Meet Rose, the three connected services (Shield's price included) and a "Save our contact" QR |
| `20-replies-and-forwards` | Every reply and forward | Two lines: who, how to reach us, book a call |
| `25-info-replies` | Replies and forwards sent from info@ | Crest, "Client team", main line, info@, site, hours, book a complimentary IT checkup |
| `30-internal` | Mail between people at Red Rose | Name, title, email, Roam office, Team star badge when it is your month |
| `40-shield-help-desk` | Shield team replies to clients | Reply signature plus a one-click "How did we do?" survey |
| `50` to `54` banners | Scheduled, one at a time | Shield, Labs, Studio, Meet Rose, client quote |
| `60-government-buyers` | Recipient is a government domain | A companion card under the brand card: UEI, CAGE and NAICS set large, Microsoft Partner, reseller line |
| `70-disclaimer` | Every external email, always last | Red Rose confidentiality notice |
| `80-autoreply-info` | info@ outside business hours | Plain reply that a team member will reach out, the hours, the main line, a booking link, signed with the info@ reply |

In Outlook (client-side) mode the same pieces come combined into whole signatures, in
`codetwo/outlook/`. Previews of each, filled in for Ron, are in `preview/`. Open
`preview/index.html` in a browser.

## 2. Colour

The site's own tokens, checked against WCAG 2.2 AA (4.5:1 for text). Measured ratios:

| Token | Hex | Used for | On white | On surface `#F2F0F0` | On ink `#1A0306` |
|---|---|---|---|---|---|
| ink | `#1A0306` | Names, body text, card background | 19.82 | 17.46 | n/a |
| red | `#8B1A1A` | Titles, labels, buttons, the rule beside the name | 9.29 | 8.18 | n/a |
| muted | `#6E5B5C` | Secondary lines, the notice | 6.34 | 5.58 | n/a |
| surface | `#F2F0F0` | Survey panel, government block, team star badge | n/a | n/a | n/a |
| hairline | `#E6DEDE` | Dividers, survey button borders | n/a | n/a | n/a |
| cardSurface | `#280F12` | The lower band of the brand card | 17.99 (white text) | n/a | n/a |
| cardMuted | `#C9B9BA` | Secondary text on the card | n/a | n/a | 10.51 (9.54 on cardSurface) |
| cardAccent | `#F3C3C0` | Kickers and titles on the card and banners | n/a | n/a | 12.63 (11.46 on cardSurface) |

White on red (the booking button) is 9.29. Every pair in the set clears 4.5:1; the lowest is
muted on surface at 5.58.

Rules:
- Red is for one thing per block: a title, a label or the button. Never red body text.
- Never the old bright red `#E13434` in email. It fails on white for small text.
- Backgrounds are flat colour. No gradients in live HTML (banners are images, so they may).

## 3. Type

| Role | Family | Size / line | Weight |
|---|---|---|---|
| Name | Red Hat Display | 24 / 28 | 700 |
| Title | Red Hat Text, uppercase, 1.5px tracking | 11 / 16 | 700 |
| Company | Red Hat Display | 15 / 20 | 700 |
| Body and contact rows | Red Hat Text | 13 / 20 | 400 |
| Small print, trust line, notice | Red Hat Text | 11 to 12 / 17 | 400 |

Every family has a fallback stack: `'Red Hat Display', Arial, Helvetica, sans-serif`.
Most mail apps do not load web fonts in a signature, so live text shows in Arial for most
readers. That is expected and the layout is sized for it. The banners carry Red Hat as part of
the image, which is where the brand type shows everywhere.

Sentence case for everything except the small uppercase labels (title, door names, kickers).

## 4. Layout

- The brand cards (option B, the info@ card, the government block) and the notice are up to
  760px wide; option A and the small signatures up to 600px. 760px is about the widest that
  still fits a laptop's reading pane without sideways scrolling.
- The cards are dynamic (Ron, 2026-12-11): wide on a laptop, one column on a phone, in between
  in a narrow window. Columns come from `flow()` in `parts.mjs`: each is a table with
  `display:inline-table; width:100%; max-width:<column>px`, opening with the same 1px row.
  They sit side by side while they fit and stack, each the width of the card, once they don't.
  No media query is involved, because Outlook drops `<style>` blocks.
- Never build columns from `display:inline-block` divs. When CodeTwo inserts a signature,
  Outlook strips `width` from divs and `vertical-align` from tables, so the v2 card arrived as
  one tall strip with half the email empty. `display`, `width` and `max-width` on tables
  survive. This was checked in Outlook on the web (compose and the saved draft) and in roosterjs,
  the editor library Outlook is built on. The shared first row lines the columns up along their
  tops in place of `vertical-align`.
- Each row of columns starts about one line of the mail app's own text below its top, because
  the columns sit on that text's baseline. The padding around a `flow()` is `FLOW_LIFT` smaller
  to make up for it.
- Don't rely on `text-transform`: Outlook strips it too, so titles show as typed.
- Outlook for Windows ignores `max-width`; it gets fixed-width tables through conditional
  comments.
- Spacing steps: 4, 8, 10, 12, 14, 16 px. Blocks are separated by a 1px hairline with 14px
  either side.
- Tables, inline styles and `bgcolor` attributes only. No `<style>` blocks, no CSS classes:
  most mail apps strip them.
- Buttons are bulletproof: the colour sits on the table cell, so a button still reads as a
  button when images are off.

## 5. Images

All hosted on the site, under a versioned folder: `https://www.redrosetechnologies.com/email/v1/`.

| Image | Shown at | File size on disk | Notes |
|---|---|---|---|
| `people/First.Last.png` | 176 x 176 on the card (96 in option A) | 352 x 352 | Rounded corners baked in, head and shoulders, 16px radius |
| `crest-tile.png` | 32 x 32 (28 in replies) | 64 x 64 | Crest on an ink tile, because the silver crest disappears on white |
| `rose-thumb.png` | 36 x 36 | 72 x 72 | Red ring and play badge, for light backgrounds |
| `rose-thumb-dark.png` | 36 x 36 | 72 x 72 | White ring, for the brand card |
| `banner-*.jpg` | 600 x 150 | 1200 x 300 | 60 to 100 KB, photo left, message right, crest top right |

Rules:
- Every image has `alt`, `width` and `height`. Banner alt text repeats every word on the banner,
  so a reader with images off gets the whole message.
- Never overwrite a published image once signatures are live. Changing an image means a new
  folder (`v2`), because mail apps and proxies cache images for a long time and old emails
  still point at `v1`. Before the first signed email goes out, `v1` may still change.
- People photos are named exactly as CodeTwo builds the name: `{First name}.{Last name}.png`,
  matching Entra ID, for example `Ron.Rose.png`.
- Photos come from the site's graded set or a real shoot. No stock people.
- The look for people photos: brand red jacket, black shirt, a red rose, on the Red Rose
  swirl backdrop, cropped head and shoulders with the rose in the lower corner. `Ron.Rose.png`
  is his headshot with the outfit and backdrop changed to this look (face unchanged); the source
  is `scripts/email-signatures/source/ron-rose-red-1024.jpg`.

## 6. Dark mode

Mail apps darken signatures in different ways. The set is built to survive the harshest one,
full colour inversion:
- Logos and the crest sit on their own ink tile, so they never vanish on a dark background.
- No transparent PNG relies on a white page behind it.
- The brand card (option B) is already dark, so it changes least.
- Text colours keep their contrast when inverted (checked in the preview gallery, right column).

## 7. Words

Copy comes from the live site, word for word. Do not write new claims in a signature.

- Main line: 941-206-4709, written `call or text`. No other number in a shared template.
- "A member from our team will reach out to you shortly." Never "Ron will call you back".
- "Verified in Anthropic's Cyber Verification Program (Defense Access)", exactly.
- "Microsoft Partner (ID 6963034)".
- Prices: none for now (Ron took the Shield price down 2026-12-11). Shield reads "Priced after a complimentary IT checkup" where a line is needed.
- Offers say "complimentary" (Ron, 2026-12-12: the audience is high-end, and the other word reads like a promotion). Since 2026-12-13 the word "free" is never used anywhere, with no exceptions: Ron, "Free is low cost. We're talking to executives here." Reword idioms ("you are welcome to call", "consumer AI tools").
- Rose is always "our AI-generated host". Never imply she is a person.
- The client quote is Dr. Gangi's words exactly, with "One client's reported result".
- No em dashes or en dashes. Commas, colons and full stops do the work.
- Buttons are a verb and a thing: "Book a 30-min strategy call", "See Shield plans",
  "Play the video".

## 8. Links and tracking

Every link to the site carries UTM tags so the site's analytics shows what the signature sends:
`utm_source=email-signature`, `utm_medium=email`, `utm_campaign` (the rule or banner) and
`utm_content` (which link). Phone links use `tel:+19412064709`. The booking button goes to
Roam (`ro.am/ronrose/meeting`) for Ron and to the site's contact page for everyone else.

## 9. Accessibility

- Text contrast 4.5:1 or better everywhere (section 2).
- Body text 13px or larger; small print never under 11px.
- Link text says where it goes. No "click here".
- Nothing important lives only in an image.
- Tap targets on phones: the booking button is 36px tall with room around it.

## 10. Do and don't

Do:
- Keep one photo, one button and at most one banner per email. The brand card carries Shield's
  price itself, so the default new-email signatures run without a banner (Ron, 2026-12-11).
- Set the colour on every link's own `<a>` tag. Colour set only on a span inside a link is
  dropped by Outlook when it inserts the signature, and the link turns blue.
- Call Studio, Shield and Labs "three connected services", not "three teams behind one front
  door", which read as unclear. Say what Rose's video covers whenever it is linked.
- Let the reply signature carry long threads; the full signature is for first contact.
- Retire a banner after its campaign. Keep the rotation to five or fewer.

Don't:
- Add social icons, quotes, awards or badges that are not in this guide.
- Put client names, patient details or anything under HIPAA into a signature or banner.
- Change a template in the CodeTwo editor without changing the source here as well.
