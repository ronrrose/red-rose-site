import type { Page } from "@playwright/test";

/**
 * Plays a slow device: a frame callback that reaches for the results heading runs at once, before React has had
 * a chance to draw the results. That is the order a slow phone (or a busy CI runner) can produce, and it left
 * keyboard focus on the form. Every other frame callback runs as normal.
 *
 * Call it before the check returns its result. A page that moves focus only after the results are on screen
 * passes whether this is in place or not.
 */
export async function frameBeforeResults(page: Page) {
  await page.evaluate(() => {
    const next = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb: FrameRequestCallback) => {
      if (String(cb).includes("results-heading")) {
        cb(performance.now());
        return 0;
      }
      return next(cb);
    };
  });
}
