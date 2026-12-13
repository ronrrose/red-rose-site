/*
  photo-push - one photograph settles into its frame as the frame rises up the screen: from 1.12 at the
  bottom edge to 1 by the time it reaches the middle. Scrubbed to the scrollbar (it runs back when the
  visitor scrolls up). For the one picture beside a section's words, never a face cut by a tight crop.

    <div class="frame frame--photo" data-moment="photo-push"><picture>…<img class="frame__img" …></picture></div>

  It sets the image's own `scale` (not transform), so the hover zoom in motion.css still stacks on top, and
  the frame's clip keeps the box still: nothing beside it moves.
  opts: from 1.12 (the scale at the bottom edge), to 0.5 (the share of the frame's travel, from entering
        to leaving, by which it stands at 1).
  Reduced motion, no script, a card: the photograph at 1. It runs on a phone too (one picture, scale only).
*/
export const phone = true;
export default function (root, opts, lib) {
  const img = root.querySelector('.frame__img, img, video');
  if (!img) return {};
  if (lib.reduced()) { root.classList.add('is-done'); return {}; }
  const from = opts.from ?? 1.12, by = opts.to ?? 0.5;
  root.classList.add('mo-pp');
  const s = lib.scrub(root, p => {
    const k = lib.ease.out(lib.clamp(p / by));
    img.style.scale = String(lib.lerp(from, 1, k));
  }, { mode: 'view' });
  return { destroy() { s.destroy(); img.style.scale = ''; } };
}
