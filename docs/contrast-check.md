# Contrast check

`npm run contrast` measures the contrast of text that axe cannot judge on its own: text on gradients, text on photos, and gradient-filled text. axe marks those "needs review" because it cannot tell which colour sits behind the letters. The script measures the real pixels instead.

## Run it

```bash
npm run contrast -- --self-test
npm run contrast
npm run contrast -- --base http://localhost:3000 --pages /,/studio,/dental
```

- `--self-test` runs six control samples (four too faint, two readable) and fails if any is misjudged. Run it first after changing the script.
- With no options it reads `sitemap.xml` from production and checks every English page at 390 and 1440 wide.
- Set `PW_CHANNEL=chrome` to use the installed Chrome when Playwright's own Chromium is not installed.
- Exit code 1 means some text failed, so the command can gate a release. Full results go to `contrast-results.json` in the system temp folder (or `--out`).

## How it measures

For each element axe could not decide, the script takes two screenshots at 2x: the element as rendered, and the same element with its text made transparent. Pixels that change are letter pixels, and the second shot holds the real background under them. Contrast is computed for the 30% most covered letter pixels with WCAG relative luminance. The 10th percentile must reach 4.5:1, or 3:1 for large text (24 px, or 18.66 px bold). Videos are paused, motion is frozen, and fixed layers such as the header and the Rose dock are hidden only where they cover the text being measured.

## Result, December 14, 2026

Production, 40 pages (the sitemap, the home page, `/check-in` and the 404 page), at 390 and 1440 wide:

- 1,070 text elements needed review by axe. All 1,070 pass, and the lowest still clears the bar by 15%.
- Lowest reading: 5.17:1 against 4.5:1 needed, the 12 px scheduler note on `/contact` ("Opens our scheduler, run by Roam").
- Next lowest: 5.43:1, the gray "No contracts" bullets on the service pages, and 5.56:1, the small state labels on the `/ai-clinics` diagram.
- Gradient headings read 6.7:1 or better (the red "for operators" on `/about`).

Control test the same day: gray `#9a9a9a` on a white gradient measured 2.77:1 (WCAG value 2.8:1), and all six samples were judged correctly at both widths.
