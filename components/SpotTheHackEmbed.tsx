/**
 * "Can you spot the hack?" on the 404 page (Ron, 2026-12-10: every 404 should
 * load the security game; 2026-12-12: "put the game on the 404 page").
 *
 * The game is a self-contained page at /games/spot-the-hack.html, shown here
 * in a lazy frame, so none of its code ships with the rest of the site. The
 * root not-found renders into every page's payload, so this stays plain
 * server markup plus a short listener that sizes the frame to the game (the
 * game posts its height). Without the listener the frame still works; it just
 * scrolls inside itself. Text colors inherit, so it reads on either 404.
 */
export const GAME_SRC = "/games/spot-the-hack.html";

const CSS = `
  .sth { width: min(1180px, 100%); margin: 64px auto 0; text-align: center; }
  .sth h2 { margin: 0 0 8px; font-size: clamp(24px, 4vw, 30px); line-height: 1.2; text-wrap: balance; }
  .sth p { margin: 0 auto 24px; max-width: 40rem; font-size: 17px; line-height: 1.55; color: inherit; text-wrap: pretty; }
  .sth iframe { display: block; width: 100%; height: 1200px; border: 0; border-radius: 20px; background: #f6f2fb; }
  .sth .sth-alt { margin: 16px 0 0; font-size: 15px; }
  .sth .sth-alt a { color: inherit; font-weight: 600; text-decoration: underline; text-underline-offset: 3px; display: inline-block; min-height: 24px; }
  .sth .sth-alt a:focus-visible { outline: 3px solid currentColor; outline-offset: 3px; }
  @media (max-width: 820px) { .sth iframe { height: 2600px; } }
`;

const SIZE_SCRIPT = `addEventListener("message",function(e){var d=e.data;if(e.origin!==location.origin||!d||d.type!=="spot-the-hack:height")return;var f=document.getElementById("spot-the-hack");if(f)f.style.height=Math.max(640,Math.min(4000,d.h|0))+"px"});`;

export default function SpotTheHackEmbed() {
  return (
    <section className="sth" aria-labelledby="sth-title">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <h2 id="sth-title">While you are here: can you spot the hack?</h2>
      <p>
        Real scams land on a phone. Trust it or flag it. If one already got you,
        our team fixes it.
      </p>
      <iframe
        id="spot-the-hack"
        src={GAME_SRC}
        title="Can you spot the hack? A scam-spotting game"
        loading="lazy"
        allow="clipboard-write"
      />
      <p className="sth-alt">
        <a href={GAME_SRC}>Open the game on its own page</a>
      </p>
      <script dangerouslySetInnerHTML={{ __html: SIZE_SCRIPT }} />
    </section>
  );
}
