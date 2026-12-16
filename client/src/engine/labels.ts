import { fontCss, labelStyleById, labelStyles } from '@wondermap/illustrations';
import type { MapTheme, ResolvedLabelStyle } from '@wondermap/illustrations';
import type { MapLabel, MapPath, Rect } from '../model/types';
import { labelBoost } from './labelBoost';
import { pathIndex, trackOf } from './paths';
import { layoutOnPath } from './pathText';

/**
 * Map labels: straight or bent along a circular arc, with a soft halo so they stay readable on any terrain.
 * Layouts are measured once per label object (documents are immutable, so an edit makes a new object).
 *
 * `zoom` (screen px per map px) is optional everywhere. Only the live editor view passes it: a name is then enlarged
 * around its anchor while the map is zoomed out (see `labelBoost`), and its bounds and hit area grow with it.
 * Without it a label has its true size, which is what exports and the catalog use.
 *
 * A name can also follow a river or a road (`label.onPath`). It is then laid out on the drawn curve of that path, which
 * the caller passes as `path` (see `pathOfLabel`), and it keeps its true size at every zoom. A name whose path is not
 * given, or has no length, is drawn as a plain name at its own position.
 */

/** The text bends by up to this many radians over its full length at `curve = ±1`. */
const MAX_BEND = 2.4;

interface Glyph {
  ch: string;
  /** Centre of the glyph relative to the label anchor, before rotation. On a path: its place on the map. */
  x: number;
  y: number;
  /** Rotation along the arc or the path. */
  angle: number;
  /** Advance width. */
  w: number;
}

export interface LabelGeometry {
  key: string;
  text: string;
  font: string;
  size: number;
  spacingPx: number;
  width: number;
  color: string;
  halo: string;
  haloWidth: number;
  glyphs: Glyph[];
  curved: boolean;
  /** The glyphs already stand on the map, laid along `path`. */
  onPath: boolean;
  /** The path the glyphs were laid on, to know when a changed path makes the layout stale. */
  path: MapPath | undefined;
  /** Local (unrotated) bounds relative to the anchor. On a path: bounds on the map. */
  box: Rect;
}

/** How far a letter reaches above and below its baseline, as shares of the font size. */
const REACH_UP = 0.82;
const REACH_DOWN = 0.28;

let measureCtx: CanvasRenderingContext2D | null = null;
let fontsEpoch = 0;
const cache = new WeakMap<MapLabel, LabelGeometry>();
const fontListeners = new Set<() => void>();

if (typeof document !== 'undefined' && document.fonts) {
  document.fonts.addEventListener('loadingdone', () => {
    fontsEpoch++;
    fontListeners.forEach((fn) => fn());
  });
}

/** Called when web fonts finish loading, so labels measured with a fallback font can be redrawn. */
export function onFontsLoaded(fn: () => void): () => void {
  fontListeners.add(fn);
  return () => fontListeners.delete(fn);
}

function measurer(): CanvasRenderingContext2D {
  if (!measureCtx) {
    const c = document.createElement('canvas');
    c.width = c.height = 1;
    measureCtx = c.getContext('2d')!;
  }
  return measureCtx;
}

export function styleOfLabel(label: MapLabel): ResolvedLabelStyle {
  return labelStyleById.get(label.style) ?? labelStyles[0]!;
}

/** The path a name follows, if it follows one that exists. */
export function pathOfLabel(label: MapLabel, paths: readonly MapPath[]): MapPath | undefined {
  return label.onPath ? pathIndex(paths).get(label.onPath.pathId) : undefined;
}

/** Bounds and hit boxes of a letter standing on a path: its advance plus the gap to the next letter, and the full height of the type. */
function letterBox(glyph: Glyph, size: number, gap: number, pad: number): { halfWidth: number; up: number; down: number } {
  return { halfWidth: Math.max(glyph.w, size * 0.3) / 2 + gap / 2 + pad, up: size * REACH_UP + pad, down: size * REACH_DOWN + pad };
}

function boxOfLetters(glyphs: readonly Glyph[], size: number, gap: number, pad: number): Rect {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const g of glyphs) {
    const { halfWidth, up, down } = letterBox(g, size, gap, pad);
    const cos = Math.cos(g.angle);
    const sin = Math.sin(g.angle);
    for (const [cx, cy] of [
      [-halfWidth, -up],
      [halfWidth, -up],
      [halfWidth, down],
      [-halfWidth, down],
    ] as const) {
      const x = g.x + cx * cos - cy * sin;
      const y = g.y + cx * sin + cy * cos;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  return glyphs.length ? { x0, y0, x1, y1 } : { x0: -4, y0: -4, x1: 4, y1: 4 };
}

export function labelGeometry(label: MapLabel, theme: MapTheme, path?: MapPath): LabelGeometry {
  const key = `${theme.id}|${fontsEpoch}`;
  const track = label.onPath && path ? trackOf(path) : null;
  const laidOn = track ? path : undefined;
  const hit = cache.get(label);
  if (hit && hit.key === key && hit.path === laidOn) return hit;

  const style = styleOfLabel(label);
  const text = style.uppercase ? label.text.toUpperCase() : label.text;
  const size = Math.max(4, label.size);
  const font = fontCss(style.font, size, style.weight, style.italic);
  const spacingPx = (style.spacing + label.spacing) * size;
  const ctx = measurer();
  ctx.font = font;
  ctx.letterSpacing = '0px';

  const chars = Array.from(text);
  const advances: number[] = [];
  let prefix = '';
  let prev = 0;
  for (const ch of chars) {
    prefix += ch;
    const w = ctx.measureText(prefix).width;
    advances.push(w - prev);
    prev = w;
  }
  const width = prev + Math.max(0, chars.length - 1) * spacingPx;

  const halo = style.halo ?? theme.label.halo;
  const haloWidth = style.haloWidth * (size / style.size);
  const pad = haloWidth / 2 + 2;
  const base = {
    key,
    text,
    font,
    size,
    spacingPx,
    width,
    color: label.color ?? style.color ?? theme.label.color,
    halo,
    haloWidth,
    path: laidOn,
  };

  if (track) {
    const { glyphs: placed } = layoutOnPath(track, advances, spacingPx, size, label.onPath!.t, label.onPath!.offset);
    const glyphs = placed.map((g, i): Glyph => ({ ch: chars[i]!, x: g.x, y: g.y, angle: g.angle, w: advances[i]! }));
    const geometry: LabelGeometry = { ...base, glyphs, curved: false, onPath: true, box: boxOfLetters(glyphs, size, Math.max(0, spacingPx), pad) };
    cache.set(label, geometry);
    return geometry;
  }

  const glyphs: Glyph[] = [];
  const curved = Math.abs(label.curve) > 0.01 && chars.length > 1;
  const radius = curved ? width / (Math.abs(label.curve) * MAX_BEND) : Infinity;
  let cursor = -width / 2;
  for (let i = 0; i < chars.length; i++) {
    const w = advances[i]!;
    const centre = cursor + w / 2;
    cursor += w + spacingPx;
    if (!curved) {
      glyphs.push({ ch: chars[i]!, x: centre, y: 0, angle: 0, w });
      continue;
    }
    const phi = centre / radius;
    const dir = label.curve > 0 ? 1 : -1;
    glyphs.push({ ch: chars[i]!, x: radius * Math.sin(phi), y: dir * radius * (1 - Math.cos(phi)), angle: dir * phi, w });
  }

  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  const reachUp = size * REACH_UP;
  const reachDown = size * REACH_DOWN;
  for (const g of glyphs) {
    const half = (advances[0] ?? size) / 2;
    const r = Math.max(half, size * 0.4);
    x0 = Math.min(x0, g.x - r);
    x1 = Math.max(x1, g.x + r);
    y0 = Math.min(y0, g.y - Math.max(reachUp, r));
    y1 = Math.max(y1, g.y + reachDown + r * 0.4);
  }
  if (!glyphs.length) {
    x0 = y0 = -4;
    x1 = y1 = 4;
  }
  if (!curved && glyphs.length) {
    x0 = -width / 2;
    x1 = width / 2;
    y0 = -reachUp;
    y1 = reachDown;
  }

  const geometry: LabelGeometry = { ...base, glyphs, curved, onPath: false, box: { x0: x0 - pad, y0: y0 - pad, x1: x1 + pad, y1: y1 + pad } };
  cache.set(label, geometry);
  return geometry;
}

/** Axis-aligned bounds of the rotated label in map space. */
export function labelBounds(label: MapLabel, theme: MapTheme, zoom?: number, path?: MapPath): Rect {
  const { box, size, onPath } = labelGeometry(label, theme, path);
  if (onPath) return box;
  const k = labelBoost(size, zoom);
  const cos = Math.cos(label.rotation);
  const sin = Math.sin(label.rotation);
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const [cx, cy] of [
    [box.x0, box.y0],
    [box.x1, box.y0],
    [box.x1, box.y1],
    [box.x0, box.y1],
  ] as const) {
    const x = label.x + k * (cx * cos - cy * sin);
    const y = label.y + k * (cx * sin + cy * cos);
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  return { x0, y0, x1, y1 };
}

export function labelContains(label: MapLabel, theme: MapTheme, x: number, y: number, slop = 0, zoom?: number, path?: MapPath): boolean {
  const g = labelGeometry(label, theme, path);
  if (g.onPath) {
    const pad = g.haloWidth / 2 + 2;
    const gap = Math.max(0, g.spacingPx);
    return g.glyphs.some((glyph) => {
      const cos = Math.cos(glyph.angle);
      const sin = Math.sin(glyph.angle);
      const lx = (x - glyph.x) * cos + (y - glyph.y) * sin;
      const ly = (y - glyph.y) * cos - (x - glyph.x) * sin;
      const { halfWidth, up, down } = letterBox(glyph, g.size, gap, pad);
      return Math.abs(lx) <= halfWidth + slop && ly >= -up - slop && ly <= down + slop;
    });
  }
  const { box, size } = g;
  const k = labelBoost(size, zoom);
  const cos = Math.cos(-label.rotation);
  const sin = Math.sin(-label.rotation);
  const dx = x - label.x;
  const dy = y - label.y;
  const lx = dx * cos - dy * sin;
  const ly = dx * sin + dy * cos;
  return lx >= box.x0 * k - slop && lx <= box.x1 * k + slop && ly >= box.y0 * k - slop && ly <= box.y1 * k + slop;
}

const supportsSpacing = typeof CanvasRenderingContext2D !== 'undefined' && 'letterSpacing' in CanvasRenderingContext2D.prototype;

export function drawLabel(ctx: CanvasRenderingContext2D, label: MapLabel, theme: MapTheme, zoom?: number, path?: MapPath): void {
  const g = labelGeometry(label, theme, path);
  if (!g.glyphs.length) return;
  ctx.save();
  if (!g.onPath) {
    ctx.translate(label.x, label.y);
    if (label.rotation) ctx.rotate(label.rotation);
    const k = labelBoost(g.size, zoom);
    if (k !== 1) ctx.scale(k, k);
  }
  ctx.font = g.font;
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;

  const whole = !g.onPath && !g.curved && (g.spacingPx === 0 || supportsSpacing);
  if (whole) {
    if (supportsSpacing) ctx.letterSpacing = `${g.spacingPx}px`;
    ctx.textAlign = 'left';
    const x = -g.width / 2;
    if (g.haloWidth > 0) {
      ctx.strokeStyle = g.halo;
      ctx.lineWidth = g.haloWidth;
      ctx.strokeText(g.text, x, 0);
    }
    ctx.fillStyle = g.color;
    ctx.fillText(g.text, x, 0);
  } else {
    ctx.textAlign = 'center';
    for (const pass of [0, 1]) {
      if (pass === 0 && g.haloWidth <= 0) continue;
      if (pass === 0) {
        ctx.strokeStyle = g.halo;
        ctx.lineWidth = g.haloWidth;
      } else {
        ctx.fillStyle = g.color;
      }
      for (const glyph of g.glyphs) {
        if (glyph.ch === ' ') continue;
        ctx.save();
        ctx.translate(glyph.x, glyph.y);
        if (glyph.angle) ctx.rotate(glyph.angle);
        if (pass === 0) ctx.strokeText(glyph.ch, 0, 0);
        else ctx.fillText(glyph.ch, 0, 0);
        ctx.restore();
      }
    }
  }
  ctx.restore();
}
