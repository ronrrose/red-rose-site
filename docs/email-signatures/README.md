# Red Rose email signatures: CodeTwo runbook

Everything needed to put the Red Rose signature set live in CodeTwo Email Signatures 365, and
to show clients what CodeTwo can do on our own mail first.

- `codetwo/`: cloud (server-side) mode. One HTML file per stacked rule: body, then banner,
  then extra blocks, then the notice. Paste into each rule's editor in HTML source view.
- `codetwo/outlook/`: Outlook (client-side) mode. Each file is a whole signature (body, banner
  and notice together), because Outlook mode adds one signature per email.
- `codetwo/snippets/`: the values for the conditional placeholders.
- `preview/`: the same set filled in for Ron. Open `preview/index.html`.
- `BRAND-GUIDE.md`: colours, type, images, words and accessibility rules.
- Images: `public/email/v1/`, served from `https://www.redrosetechnologies.com/email/v1/`.

Ron chose option B, the brand card, for new external email (2026-12-10). Option A stays in
the set as the light alternative and as a demo for clients.

Rebuild after any change to `scripts/email-signatures/*.mjs`:

```bash
node scripts/email-signatures/build.mjs
```

```bash
npx vitest run tests/email-signatures.test.ts
```

## 1. Before anything goes live

1. Check the images load from the site (they shipped with PR #74).
2. For each person, in Microsoft 365:
   - Entra ID: Display name, Job title, Mobile (blank is fine: the row disappears). Ron's Job
     title: `Founder & Chief Technology Officer`.
   - Exchange Online custom attribute 1 (`{CustomAttribute1}`): a credential line, or blank.
     Ron: `HIPAA Security Specialist`. Set it in the Exchange admin center, or with
     `Set-Mailbox -CustomAttribute1`.
3. Add each person's photo as `public/email/v1/people/First.Last.png` (192 x 192), named
   exactly as Entra spells the first and last name.
4. Create two Microsoft 365 groups: `Team Star` (one member a month) and `Shield team`
   (whoever answers client tickets).
5. Wait for the CodeTwo Entra cache (it refreshes every 20 minutes) or refresh it by hand in
   the CodeTwo Admin Panel under the tenant's settings.

## 2. Features to switch on

All four are under Feature settings in the CodeTwo Admin Panel.

| Feature | Why |
|---|---|
| Outlook add-in | Signatures appear as people type, in Outlook desktop, web and mobile, and the add-in pane lets them pick another one with a click |
| One-click surveys | The Shield help desk "How did we do?" row. Results go to CodeTwo Insights (insights.codetwo.com) |
| Autoresponder | The info@ after-hours reply. Cloud only |
| Sent Items Update | Cloud mode only: the sender's Sent Items show the signature the recipient got |

## 3. Mode (decided 2026-12-10)

| | Outlook (client-side) add-in | Cloud (server-side) |
|---|---|---|
| Mail path | Mail never leaves Microsoft 365 for signing | Mail passes through CodeTwo's service to be signed |
| Works on | Outlook desktop, web, mobile | Every app and device, including phones' own mail apps |
| Sender sees the signature | Yes, while typing | Only with Sent Items Update on |
| How rules combine | One whole signature per email: `codetwo/outlook/` | Rules stack, each adding a part: `codetwo/` |
| Banner rotation | Cloned whole-signature rules with staggered Scheduler start dates | One small banner rule per week |
| Different block for government recipients | Picked by hand from the add-in pane | Automatic, by recipient domain |
| Message-property placeholders | No (only Display name and E-mail of the From field) | Yes |
| Autoresponder | Not available | Available |

Decided: Outlook add-in for everyone's signatures, info@ included, the same story we tell
healthcare clients (mail stays inside Microsoft 365). Cloud mode for the info@ autoresponder
only. Red Rose signed a BAA with CodeTwo as part of the partner agreement, so cloud mode is
cleared for mail that may carry patient information. For a full live demo of every feature
(stacked rules, recipient rules, Sent Items Update), cloud mode on one test mailbox shows the
most.

## 3a. info@, the company mailbox

Replies to people who write in go out from info@, with the company card instead of a person.

| Rule (Outlook mode) | Senders | Logic | Template |
|---|---|---|---|
| info@ new email | Email addresses: `info@redrosetechnologies.com` (not Selected senders) | Default for new messages | `codetwo/outlook/15-info-new.html` (no banner: the card carries Shield's price) |
| info@ replies and forwards | Same | Default for replies and forwards | `codetwo/outlook/25-info-replies.html` |

- Turn on "Change CodeTwo Outlook (client-side) signatures to match the email address in the
  From field" (tenant, Outlook add-in, Show advanced settings, General settings). Without it,
  a person sending from info@ gets their own signature.
- Everyone who answers info@ needs Send as or Send on behalf on the mailbox.
- Outlook desktop and web: the info@ signature appears when From is info@.
- Outlook for iPhone and Android remove the signature when From is changed to a shared
  mailbox. That is a Microsoft limit, not CodeTwo's. Answer info@ from a computer or the web
  when the signature matters.
- Do not also add cloud signature rules for info@: in cloud mode CodeTwo adds the mailbox's
  signature below the one Outlook already inserted, so the email would carry two.
- The autoresponder (`80-autoreply-info.html`) signs as the company and states the hours:
  Monday to Friday, 8am to 6pm Eastern, the same as the site, its schema and
  `tests/business-hours.test.ts`. Change all of them together.

## 4a. Rules in cloud mode (`codetwo/`), in order

Every rule except the last uses Logic: If this rule is applied, process the next rule on the
list; if it is not applied, process the next rule on the list. Order them with Move up and
Move down.

| # | Rule | Senders | Recipients | Scheduler | Template |
|---|---|---|---|---|---|
| 1 | New email, external | All Red Rose users, except the Shield team | Outside the organization | Off | `11-new-external-card.html` (option B, chosen; `10-new-external-light.html` is option A) |
| 2 | Replies and forwards | All Red Rose users, except the Shield team | Outside the organization | Off | `20-replies-and-forwards.html` |
| 3 | Internal | All Red Rose users | Inside the organization | Off | `30-internal.html` |
| 4 | Shield help desk | The `Shield team` group | Outside the organization | Off | `40-shield-help-desk.html` |
| 5 to 9 | Campaign banners | All Red Rose users | Outside the organization | One week each, in turn | `50` to `54-banner-*.html` |
| 10 | Government buyers | All Red Rose users | Domains ending `.gov`, `.mil`, and state domains | Off | `60-government-buyers.html` |
| 11 | Notice | All Red Rose users | Outside the organization | Off | `70-disclaimer.html` |
| 12 | info@ autoresponder | info@ | Anyone | Outside business hours (Mon to Fri, 8am to 6pm ET) | `80-autoreply-info.html` |

The cloud folder also holds `15-info-new.html` and `25-info-replies.html`, the info@ card and
reply as stacking parts, for a tenant that runs info@ in cloud mode instead (section 3a).

Exceptions go in the lower section of the Senders step. Clone rule 5 to make rules 6 to 9 so
the conditions carry over, then change only the Scheduler dates and the template.

## 4b. Rules in Outlook mode (`codetwo/outlook/`)

Since 2026-12-11 the default for new email is the brand card (wide on a laptop, stacked on a phone) with no banner under it
(`09-new-card.html`): Ron found the card plus a banner crowded, and the card now carries
Shield's price itself. The banner rotation below stays available for a campaign; when one runs,
switch its rules on in place of `09-new-card.html`, never alongside it.

| Rule | Senders | Scheduler | Logic | Template |
|---|---|---|---|---|
| New email (default) | All Red Rose users, except the Shield team | Off | Default for new messages | `09-new-card.html` (brand card, wide on a laptop and stacked on a phone, no banner) |
| New email, Shield banner | All Red Rose users, except the Shield team | Daily, every 5 days, starting day 1 | Default for new messages | `10-new-card-shield.html` (option B, chosen; the `-light-` files are option A) |
| New email, Labs banner | Same | Same, starting day 2 | Default for new messages | `11-new-card-labs.html` |
| New email, Studio banner | Same | Same, starting day 3 | Default for new messages | `12-new-card-studio.html` |
| New email, Meet Rose banner | Same | Same, starting day 4 | Default for new messages | `13-new-card-rose.html` |
| New email, client quote banner | Same | Same, starting day 5 | Default for new messages | `14-new-card-quote.html` |
| Replies and forwards | All Red Rose users, except the Shield team | Off | Default for replies and forwards | `20-replies-and-forwards.html` |
| Shield help desk | The `Shield team` group | Off | Default for new messages and for replies and forwards | `40-shield-help-desk.html` |
| Internal | All Red Rose users | Off | Not default: picked from the add-in pane | `30-internal.html` |
| Government buyers | All Red Rose users | Off | Not default: picked from the add-in pane | `60-government-buyers.html` |

This is the pattern in CodeTwo's own guide to rotating signatures in Outlook mode: one rule
per variant, cloned, each with the Daily pattern repeating every N days and a start date one
day later than the last.

## 5. Conditional placeholders

Create these in the editor (Placeholder menu, Conditional), then they resolve per sender:

| Placeholder | Condition | Value |
|---|---|---|
| `{Booking button}` | Sender is Ron Rose | `snippets/booking-button-ron.html` (Roam, 30-min strategy call) |
| | Everyone else (default) | `snippets/booking-button-team.html` (site contact page, complimentary IT checkup) |
| `{Booking button on dark}` | Same as above | The `-dark` versions, for the brand card |
| `{Team star badge}` | Sender is a member of `Team Star` | `snippets/team-star.html` |
| | Default | Empty, with Remove if blank |

Two more are inserted from the editor, not typed:
- `{QR Code image}` in the brand card: a vCard with Display name, Title, Company, Phone,
  E-mail and Web page, 100 x 100, under the photo. HTML signatures only.
- `{One-click survey}` in the help desk rule: 5-point, labels Poor, Fair, Good, Great,
  Excellent. In cloud mode a keyword can strip it from bulk messages.

Lines marked `<!-- CODETWO: select this line and apply Remove if blank -->` need Remove if
blank applied to the line below the note, so an empty Mobile or credential leaves no gap.

## 6. Tracking

Links carry UTM tags (`utm_source=email-signature`). In the site's analytics, filter by
source `email-signature` and break down by `utm_campaign` (which rule or banner) and
`utm_content` (which link). Survey scores are in CodeTwo Insights.

## 7. Go live and roll back

Go live:
1. Build the rules in the order above, all switched off.
2. Turn on rule 1 for Ron only, send test mail to a Gmail, an Outlook.com and an iPhone Mail
   address, and check light and dark mode on each.
3. Widen the senders to the team, then turn on the rest.

Roll back: switch the rules off in CodeTwo. Nothing in Microsoft 365 changes, and the previous
signatures come back as they were.

## 8. Open items for Ron

Settled 2026-12-10: Outlook add-in mode; the BAA with CodeTwo is signed; UEI, CAGE, NAICS and
the Microsoft Partner ID are Ron's own registrations; 941-206-4709 is the business line;
hours are Monday to Friday, 8am to 6pm Eastern.

Still open:
- No public Google Business Profile shows for the Florida company yet (only an unrelated
  Red Rose Technologies Ltd in the UK). A "Leave us a Google review" line waits until the
  profile is live and verified, with the same hours. No star ratings until there are real
  reviews to point to.
