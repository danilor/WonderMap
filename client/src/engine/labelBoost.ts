/**
 * Names stay readable when the map is zoomed out. A name of 22 px is 8 px high when the whole map is in view, too
 * small to read, so the editor enlarges it. Exports never do: they draw every name at its true size.
 */

/** How high (screen px) a name is at least drawn once the map is far away. */
export const READABLE_PX = 12;
/** From this zoom up, names have their true size, so what you set in the Inspector is what you see. */
export const NEAR_ZOOM = 1;
/** At this zoom and below, the full `READABLE_PX` applies. Between the two it fades in, so nothing jumps while zooming. */
export const FAR_ZOOM = 0.5;
/** Names grow at most this many times. Zoomed far out, small names fade away instead of piling up on each other. */
export const MAX_BOOST = 2;

/**
 * The factor (≥ 1) by which a name of font size `size` (map px) is enlarged around its anchor at `zoom` (screen px per
 * map px). 1 when `zoom` is unknown, which is how exports and tests ask for the true size.
 */
export function labelBoost(size: number, zoom: number | undefined): number {
  if (zoom === undefined || !(zoom > 0) || zoom >= NEAR_ZOOM) return 1;
  const fade = Math.min(1, (NEAR_ZOOM - zoom) / (NEAR_ZOOM - FAR_ZOOM));
  return Math.min(MAX_BOOST, Math.max(1, (READABLE_PX * fade) / (size * zoom)));
}
