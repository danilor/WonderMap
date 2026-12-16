import { getTheme, labelStyleById, labelStyles } from '@wondermap/illustrations';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { TEXT_MIDDLE } from '../model/labelPath';
import type { LabelPathAnchor, MapLabel, MapPath } from '../model/types';
import { stubTextMeasuring } from '../testing/fakeDom';
import { labelBoost } from './labelBoost';
import { drawLabel, labelBounds, labelContains, labelGeometry, pathOfLabel, styleOfLabel } from './labels';

beforeAll(stubTextMeasuring);
afterAll(() => vi.unstubAllGlobals());

const theme = getTheme('wonder');
const label = (over: Partial<MapLabel> = {}): MapLabel => ({
  id: 'l',
  text: 'Aldoria',
  x: 400,
  y: 300,
  style: 'region',
  size: 40,
  rotation: 0,
  curve: 0,
  spacing: 0,
  color: null,
  ...over,
});

describe('styleOfLabel', () => {
  it('uses the style of the label, or the first style when it is unknown', () => {
    expect(styleOfLabel(label({ style: 'city' })).id).toBe('city');
    expect(styleOfLabel(label({ style: 'no-such-style' }))).toBe(labelStyles[0]);
  });
});

describe('labelGeometry (straight text)', () => {
  const style = labelStyleById.get('region')!;

  it('lays the letters out in a centred line', () => {
    const g = labelGeometry(label(), theme);
    const spacing = style.spacing * 40;
    const advance = 20; // the stub measures half the font size per letter
    expect(g.curved).toBe(false);
    expect(g.glyphs).toHaveLength(7);
    expect(g.width).toBeCloseTo(7 * advance + 6 * spacing, 6);
    expect(g.glyphs[0]!.x).toBeCloseTo(-g.glyphs[6]!.x, 6);
    expect(g.glyphs[0]!.x).toBeCloseTo(-g.width / 2 + advance / 2, 6);
    expect(g.glyphs.every((glyph) => glyph.y === 0 && glyph.angle === 0)).toBe(true);
    expect(g.glyphs.map((glyph) => glyph.ch).join('')).toBe(style.uppercase ? 'ALDORIA' : 'Aldoria');
  });

  it('scales with the font size and the extra letter spacing', () => {
    const small = labelGeometry(label({ size: 32 }), theme);
    const big = labelGeometry(label({ size: 64 }), theme);
    expect(big.width).toBeCloseTo(small.width * 2, 6);
    const loose = labelGeometry(label({ spacing: 0.5 }), theme);
    expect(loose.width - labelGeometry(label(), theme).width).toBeCloseTo(0.5 * 40 * 6, 6);
  });

  it('never goes below the minimum size', () => {
    expect(labelGeometry(label({ size: 1 }), theme).size).toBe(4);
  });

  it('follows the style for upper-casing, and the label for colour', () => {
    const upper = labelStyles.find((s) => s.uppercase)!;
    const lower = labelStyles.find((s) => !s.uppercase)!;
    expect(labelGeometry(label({ style: upper.id, text: 'Mixed Case' }), theme).text).toBe('MIXED CASE');
    expect(labelGeometry(label({ style: lower.id, text: 'Mixed Case' }), theme).text).toBe('Mixed Case');
    expect(labelGeometry(label({ color: '#123456' }), theme).color).toBe('#123456');
    expect(labelGeometry(label(), theme).color).toBe(style.color ?? theme.label.color);
  });

  it('handles empty text', () => {
    const g = labelGeometry(label({ text: '' }), theme);
    expect(g.glyphs).toEqual([]);
    expect(g.box.x1).toBeGreaterThan(g.box.x0);
  });

  it('has a box that covers the whole text and its halo', () => {
    const g = labelGeometry(label(), theme);
    expect(g.box.x0).toBeLessThan(-g.width / 2);
    expect(g.box.x1).toBeGreaterThan(g.width / 2);
    expect(g.box.y0).toBeLessThan(-40 * 0.8);
    expect(g.box.y1).toBeGreaterThan(40 * 0.25);
  });
});

describe('labelGeometry (curved text)', () => {
  it('bends the letters along an arc: ends lower than the middle for a positive curve', () => {
    const g = labelGeometry(label({ curve: 1 }), theme);
    const first = g.glyphs[0]!;
    const middle = g.glyphs[3]!;
    const last = g.glyphs[6]!;
    expect(g.curved).toBe(true);
    expect(middle.x).toBeCloseTo(0, 6);
    expect(middle.y).toBeCloseTo(0, 6);
    expect(middle.angle).toBeCloseTo(0, 6);
    expect(first.y).toBeGreaterThan(0);
    expect(last.y).toBeCloseTo(first.y, 6);
    expect(last.angle).toBeGreaterThan(1.0);
    expect(last.angle).toBeLessThan(1.2 + 1e-9); // curve = 1 bends the text by 2.4 rad in total
    expect(first.angle).toBeCloseTo(-last.angle, 6);
  });

  it('bends the other way for a negative curve and less for a gentle one', () => {
    const up = labelGeometry(label({ curve: -1 }), theme);
    const gentle = labelGeometry(label({ curve: 0.3 }), theme);
    const full = labelGeometry(label({ curve: 1 }), theme);
    expect(up.glyphs[0]!.y).toBeLessThan(0);
    expect(up.glyphs[6]!.angle).toBeLessThan(0);
    expect(gentle.glyphs[0]!.y).toBeLessThan(full.glyphs[0]!.y);
    expect(gentle.glyphs[0]!.y).toBeGreaterThan(0);
  });

  it('keeps tiny curves and single letters straight', () => {
    expect(labelGeometry(label({ curve: 0.005 }), theme).curved).toBe(false);
    expect(labelGeometry(label({ curve: 1, text: 'X' }), theme).curved).toBe(false);
  });

  it('has a box that contains every letter', () => {
    const g = labelGeometry(label({ curve: 1 }), theme);
    for (const glyph of g.glyphs) {
      expect(glyph.x).toBeGreaterThan(g.box.x0);
      expect(glyph.x).toBeLessThan(g.box.x1);
      expect(glyph.y).toBeGreaterThan(g.box.y0);
      expect(glyph.y).toBeLessThan(g.box.y1);
    }
  });
});

describe('labelGeometry cache', () => {
  it('measures once per label object and again for an edited copy or another theme', () => {
    const l = label();
    const g = labelGeometry(l, theme);
    expect(labelGeometry(l, theme)).toBe(g);
    expect(labelGeometry({ ...l, text: 'Other' }, theme)).not.toBe(g);
    expect(labelGeometry(l, getTheme('parchment'))).not.toBe(g);
  });
});

describe('labelBounds and labelContains', () => {
  it('puts the box around the anchor', () => {
    const l = label();
    const { box } = labelGeometry(l, theme);
    expect(labelBounds(l, theme)).toEqual({ x0: 400 + box.x0, y0: 300 + box.y0, x1: 400 + box.x1, y1: 300 + box.y1 });
  });

  it('turns the box with the label', () => {
    const l = label({ rotation: Math.PI / 2 });
    const { box } = labelGeometry(l, theme);
    const b = labelBounds(l, theme);
    expect(b.x1 - b.x0).toBeCloseTo(box.y1 - box.y0, 6);
    expect(b.y1 - b.y0).toBeCloseTo(box.x1 - box.x0, 6);
  });

  it('hits the text but not the empty map around it, and `slop` makes it easier', () => {
    const l = label();
    const { width } = labelGeometry(l, theme);
    expect(labelContains(l, theme, 400, 300)).toBe(true);
    expect(labelContains(l, theme, 400 + width / 2 - 2, 295)).toBe(true);
    expect(labelContains(l, theme, 400 + width / 2 + 30, 300)).toBe(false);
    expect(labelContains(l, theme, 400 + width / 2 + 30, 300, 40)).toBe(true);
    expect(labelContains(l, theme, 400, 100)).toBe(false);
  });

  it('hits along the rotated axis of a rotated label', () => {
    const l = label({ rotation: Math.PI / 2 });
    const { width } = labelGeometry(l, theme);
    expect(labelContains(l, theme, 400, 300 + width / 2 - 5)).toBe(true);
    expect(labelContains(l, theme, 400 + width / 2 - 5, 300)).toBe(false);
  });
});

describe('names enlarged while zoomed out', () => {
  // A 20 px name at 40% is 8 px on screen, so it is drawn 1.5 times larger to reach READABLE_PX.
  const small = (over: Partial<MapLabel> = {}) => label({ size: 20, ...over });
  const ZOOM = 0.4;
  const BOOST = labelBoost(20, ZOOM);

  it('has a real boost to test with', () => {
    expect(BOOST).toBeCloseTo(1.5, 6);
  });

  it('keeps the true bounds at 100% and when no zoom is given', () => {
    const l = small();
    expect(labelBounds(l, theme, 1)).toEqual(labelBounds(l, theme));
    expect(labelBounds(l, theme, undefined)).toEqual(labelBounds(l, theme));
    expect(labelBounds(l, theme, 2)).toEqual(labelBounds(l, theme));
  });

  it('grows the bounds around the anchor', () => {
    const l = small();
    const { box } = labelGeometry(l, theme);
    const b = labelBounds(l, theme, ZOOM);
    expect(b.x0).toBeCloseTo(400 + box.x0 * BOOST, 6);
    expect(b.x1).toBeCloseTo(400 + box.x1 * BOOST, 6);
    expect(b.y0).toBeCloseTo(300 + box.y0 * BOOST, 6);
    expect(b.y1).toBeCloseTo(300 + box.y1 * BOOST, 6);
  });

  it('grows a rotated label around its anchor as well', () => {
    const l = small({ rotation: Math.PI / 2 });
    const plain = labelBounds(l, theme);
    const b = labelBounds(l, theme, ZOOM);
    expect(b.x1 - b.x0).toBeCloseTo((plain.x1 - plain.x0) * BOOST, 6);
    expect(b.y1 - b.y0).toBeCloseTo((plain.y1 - plain.y0) * BOOST, 6);
    expect(b.x0 - 400).toBeCloseTo((plain.x0 - 400) * BOOST, 6);
    expect(b.y0 - 300).toBeCloseTo((plain.y0 - 300) * BOOST, 6);
  });

  it('is hit where the enlarged name is drawn, not only where the true name is', () => {
    const l = small();
    const { box } = labelGeometry(l, theme);
    const between = 400 + box.x1 * ((1 + BOOST) / 2);
    expect(labelContains(l, theme, between, 300)).toBe(false);
    expect(labelContains(l, theme, between, 300, 0, ZOOM)).toBe(true);
    expect(labelContains(l, theme, 400 + box.x1 * (BOOST + 0.1), 300, 0, ZOOM)).toBe(false);
  });

  it('draws the name scaled around its anchor, and unscaled for exports', () => {
    const scaled = recordingContext();
    drawLabel(scaled, small(), theme, ZOOM);
    expect(scaled.scale).toHaveBeenCalledTimes(1);
    expect(scaled.scale).toHaveBeenCalledWith(BOOST, BOOST);
    expect(scaled.translate.mock.invocationCallOrder[0]).toBeLessThan(scaled.scale.mock.invocationCallOrder[0]!);

    const exported = recordingContext();
    drawLabel(exported, small(), theme);
    expect(exported.scale).not.toHaveBeenCalled();
    const near = recordingContext();
    drawLabel(near, small(), theme, 1);
    expect(near.scale).not.toHaveBeenCalled();
  });
});

describe('names on a path', () => {
  const river = (over: Partial<MapPath> = {}): MapPath => ({ id: 'p', style: 'river', points: [[100, 200], [700, 200]], width: 6, ...over });
  const onRiver = (anchor: Partial<LabelPathAnchor> = {}, over: Partial<MapLabel> = {}): MapLabel =>
    label({ x: 50, y: 50, onPath: { pathId: 'p', t: 0.5, offset: 0, ...anchor }, ...over });

  it('lays the letters along the line instead of around the anchor', () => {
    const path = river();
    const g = labelGeometry(onRiver(), theme, path);
    expect(g.onPath).toBe(true);
    expect(g.curved).toBe(false);
    expect(g.glyphs).toHaveLength(7);
    for (const glyph of g.glyphs) {
      expect(glyph.y).toBeCloseTo(200 + TEXT_MIDDLE * 40, 6);
      expect(glyph.angle).toBeCloseTo(0, 6);
    }
    const middle = g.glyphs.reduce((sum, glyph) => sum + glyph.x, 0) / g.glyphs.length;
    expect(middle).toBeCloseTo(400, 6);
    expect(g.glyphs[1]!.x - g.glyphs[0]!.x).toBeCloseTo(20 + labelStyleById.get('region')!.spacing * 40, 6);
  });

  it('turns the letters along a slanted line', () => {
    const g = labelGeometry(onRiver(), theme, river({ points: [[100, 100], [700, 500]] }));
    for (const glyph of g.glyphs) expect(glyph.angle).toBeCloseTo(Math.atan2(400, 600), 6);
  });

  it('keeps the name readable on a path drawn right to left', () => {
    const g = labelGeometry(onRiver(), theme, river({ points: [[700, 200], [100, 200]] }));
    expect(g.glyphs[0]!.x).toBeLessThan(g.glyphs[6]!.x);
    for (const glyph of g.glyphs) expect(Math.cos(glyph.angle)).toBeCloseTo(1, 6);
  });

  it('keeps the side offset and the travel', () => {
    const path = river();
    const centre = (g: ReturnType<typeof labelGeometry>) => g.glyphs.reduce((sum, glyph) => sum + glyph.x, 0) / g.glyphs.length;
    expect(labelGeometry(onRiver({ offset: 25 }), theme, path).glyphs[0]!.y).toBeCloseTo(200 + 25 + TEXT_MIDDLE * 40, 6);
    expect(centre(labelGeometry(onRiver({ t: 0 }), theme, path))).toBeLessThan(centre(labelGeometry(onRiver({ t: 1 }), theme, path)));
  });

  it('ignores the position, rotation and curve of the label', () => {
    const path = river();
    const plain = labelGeometry(onRiver(), theme, path).glyphs.map((g) => [g.x, g.y]);
    const moved = labelGeometry(onRiver({}, { x: 900, y: 900, rotation: 1, curve: 1 }), theme, path).glyphs.map((g) => [g.x, g.y]);
    expect(moved).toEqual(plain);
  });

  it('is a plain name when the path is missing or has no length', () => {
    expect(labelGeometry(onRiver(), theme).onPath).toBe(false);
    expect(labelGeometry(onRiver(), theme, river({ points: [[5, 5], [5, 5]] })).onPath).toBe(false);
    expect(labelGeometry(label(), theme, river()).onPath).toBe(false);
  });

  it('measures again when the path changes, and only then', () => {
    const l = onRiver();
    const path = river();
    const g = labelGeometry(l, theme, path);
    expect(labelGeometry(l, theme, path)).toBe(g);
    expect(labelGeometry(l, theme, river({ points: [[100, 300], [700, 300]] }))).not.toBe(g);
    expect(labelGeometry(l, theme)).not.toBe(g);
  });

  it('has bounds around the letters wherever the label itself was left', () => {
    const l = onRiver();
    const path = river();
    const b = labelBounds(l, theme, undefined, path);
    for (const glyph of labelGeometry(l, theme, path).glyphs) {
      expect(glyph.x).toBeGreaterThan(b.x0);
      expect(glyph.x).toBeLessThan(b.x1);
      expect(glyph.y).toBeGreaterThan(b.y0);
      expect(glyph.y).toBeLessThan(b.y1);
    }
    expect(b.y0).toBeGreaterThan(100);
    expect(labelBounds(l, theme, 0.3, path)).toEqual(b); // names on a path keep their size when zoomed out
  });

  it('is hit on its letters and nowhere else', () => {
    const l = onRiver();
    const path = river();
    expect(labelContains(l, theme, 400, 200, 0, undefined, path)).toBe(true);
    expect(labelContains(l, theme, 400, 200 + 200, 0, undefined, path)).toBe(false);
    expect(labelContains(l, theme, 50, 50, 0, undefined, path)).toBe(false);
    expect(labelContains(l, theme, 650, 200, 0, undefined, path)).toBe(false);
    expect(labelContains(l, theme, 650, 200, 400, undefined, path)).toBe(true);
  });

  it('draws every letter where the layout put it, without moving the whole drawing', () => {
    const path = river();
    const ctx = recordingContext();
    drawLabel(ctx, onRiver(), theme, 0.3, path);
    expect(ctx.scale).not.toHaveBeenCalled();
    const g = labelGeometry(onRiver(), theme, path);
    const first = ctx.translate.mock.calls[0]!;
    expect(first[0]).toBeCloseTo(g.glyphs[0]!.x, 6);
    expect(first[1]).toBeCloseTo(g.glyphs[0]!.y, 6);
    const passes = g.haloWidth > 0 ? 2 : 1;
    expect(ctx.translate).toHaveBeenCalledTimes(g.glyphs.length * passes);
    expect(ctx.fillText).toHaveBeenCalledTimes(g.glyphs.length);
  });

  it('finds the path of a name', () => {
    const paths = [river({ id: 'q' }), river()];
    expect(pathOfLabel(onRiver(), paths)).toBe(paths[1]);
    expect(pathOfLabel(onRiver({ pathId: 'nope' }), paths)).toBeUndefined();
    expect(pathOfLabel(label(), paths)).toBeUndefined();
  });
});

/** A canvas context that only remembers what a name asks of it. */
function recordingContext() {
  const ctx = {
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    scale: vi.fn(),
    strokeText: vi.fn(),
    fillText: vi.fn(),
  };
  return ctx as typeof ctx & CanvasRenderingContext2D;
}
