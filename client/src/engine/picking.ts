import { getTheme } from '@wondermap/illustrations';
import type { ItemKind, ItemRef, LayerId, MapDocument, MapSymbol, Rect } from '../model/types';
import { blockedLayers, layerOfPath, layerOfSymbol } from './layers';
import { labelBounds, labelContains, pathOfLabel } from './labels';
import { distanceToPath, pathGeometry } from './paths';
import { defOf, intersects, orderSymbols, symbolBounds, symbolHit, symbolPaintBounds } from './symbols';

/**
 * Finding things on the map: under the cursor, inside a rectangle, and their bounds.
 * `zoom` (screen px per map px) is optional and only matters for names, which the live view enlarges while zoomed out
 * (see `labelBoost`): pass the camera's zoom so that what you can click is what you can see.
 *
 * Items on a layer that is hidden or locked are never found: you can neither see nor work on them.
 */

const ALL_KINDS: readonly ItemKind[] = ['symbol', 'path', 'label'];

/** Items under a point from top-most to bottom-most. `slop` (map px) makes small things easier to hit. */
export function pickStack(doc: MapDocument, x: number, y: number, slop: number, kinds: readonly ItemKind[] = ALL_KINDS, zoom?: number): ItemRef[] {
  const theme = getTheme(doc.themeId);
  const out: ItemRef[] = [];
  const order = orderSymbols(doc.symbols);
  const blocked = blockedLayers(doc);
  const wantSymbols = kinds.includes('symbol');

  if (kinds.includes('label') && !blocked.has('labels')) {
    for (let i = doc.labels.length - 1; i >= 0; i--) {
      const l = doc.labels[i]!;
      if (labelContains(l, theme, x, y, slop, zoom, pathOfLabel(l, doc.paths))) out.push({ kind: 'label', id: l.id });
    }
  }
  const symbolsOf = (list: readonly MapSymbol[], layer: LayerId) => {
    if (blocked.has(layer)) return;
    for (let i = list.length - 1; i >= 0; i--) {
      const s = list[i]!;
      const def = defOf(s);
      if (def && symbolHit(s, def, theme, x, y, slop)) out.push({ kind: 'symbol', id: s.id });
    }
  };
  if (wantSymbols) {
    symbolsOf(order.air, 'air');
    symbolsOf(order.landmarks, 'landmarks');
    symbolsOf(order.objects, 'objects');
  }
  if (kinds.includes('path')) {
    for (let i = doc.paths.length - 1; i >= 0; i--) {
      const p = doc.paths[i]!;
      if (blocked.has(layerOfPath(p))) continue;
      const b = pathGeometry(p).bounds;
      if (x < b.x0 - slop || x > b.x1 + slop || y < b.y0 - slop || y > b.y1 + slop) continue;
      if (distanceToPath(p, x, y) <= p.width / 2 + slop) out.push({ kind: 'path', id: p.id });
    }
  }
  if (wantSymbols) symbolsOf(order.ground, 'ground');
  return out;
}

export function pickAt(doc: MapDocument, x: number, y: number, slop: number, kinds?: readonly ItemKind[], zoom?: number): ItemRef | null {
  return pickStack(doc, x, y, slop, kinds, zoom)[0] ?? null;
}

/** Everything touched by a circle (used by the eraser). */
export function pickInCircle(doc: MapDocument, x: number, y: number, radius: number, kinds: readonly ItemKind[] = ALL_KINDS, zoom?: number): ItemRef[] {
  const theme = getTheme(doc.themeId);
  const out: ItemRef[] = [];
  const blocked = blockedLayers(doc);
  const box: Rect = { x0: x - radius, y0: y - radius, x1: x + radius, y1: y + radius };
  if (kinds.includes('label') && !blocked.has('labels')) {
    for (const l of doc.labels) {
      const path = pathOfLabel(l, doc.paths);
      if (intersects(labelBounds(l, theme, zoom, path), box) && labelContains(l, theme, x, y, radius, zoom, path)) out.push({ kind: 'label', id: l.id });
    }
  }
  if (kinds.includes('symbol')) {
    for (const s of doc.symbols) {
      const def = defOf(s);
      if (!def || blocked.has(layerOfSymbol(s))) continue;
      if (intersects(symbolPaintBounds(s, def), box) && symbolHit(s, def, theme, x, y, radius)) out.push({ kind: 'symbol', id: s.id });
    }
  }
  if (kinds.includes('path')) {
    for (const p of doc.paths) {
      if (blocked.has(layerOfPath(p))) continue;
      if (intersects(pathGeometry(p).bounds, box) && distanceToPath(p, x, y) <= p.width / 2 + radius) out.push({ kind: 'path', id: p.id });
    }
  }
  return out;
}

/** Everything whose box overlaps `rect` (marquee selection). */
export function pickInRect(doc: MapDocument, rect: Rect, kinds: readonly ItemKind[] = ALL_KINDS, zoom?: number): ItemRef[] {
  const theme = getTheme(doc.themeId);
  const out: ItemRef[] = [];
  const blocked = blockedLayers(doc);
  if (kinds.includes('symbol')) {
    for (const s of doc.symbols) {
      const def = defOf(s);
      if (!def || blocked.has(layerOfSymbol(s))) continue;
      const b = symbolBounds(s, def);
      // The anchor is the symbol's "position": mostly-empty corners of a big box should not catch the marquee.
      if (intersects(b, rect) && s.x >= rect.x0 - (b.x1 - b.x0) * 0.25 && s.x <= rect.x1 + (b.x1 - b.x0) * 0.25) out.push({ kind: 'symbol', id: s.id });
    }
  }
  if (kinds.includes('path')) {
    for (const p of doc.paths) {
      if (blocked.has(layerOfPath(p))) continue;
      const g = pathGeometry(p);
      if (intersects(g.bounds, rect) && g.points.some(([px, py]) => px >= rect.x0 && px <= rect.x1 && py >= rect.y0 && py <= rect.y1)) out.push({ kind: 'path', id: p.id });
    }
  }
  if (kinds.includes('label') && !blocked.has('labels')) {
    for (const l of doc.labels) {
      if (intersects(labelBounds(l, theme, zoom, pathOfLabel(l, doc.paths)), rect)) out.push({ kind: 'label', id: l.id });
    }
  }
  return out;
}

export function boundsOfItem(doc: MapDocument, ref: ItemRef, zoom?: number): Rect | null {
  switch (ref.kind) {
    case 'symbol': {
      const s = doc.symbols.find((item) => item.id === ref.id);
      const def = s && defOf(s);
      return s && def ? symbolBounds(s, def) : null;
    }
    case 'label': {
      const l = doc.labels.find((item) => item.id === ref.id);
      return l ? labelBounds(l, getTheme(doc.themeId), zoom, pathOfLabel(l, doc.paths)) : null;
    }
    case 'path': {
      const p = doc.paths.find((item) => item.id === ref.id);
      return p ? pathGeometry(p).bounds : null;
    }
  }
}

export function unionBounds(rects: readonly Rect[]): Rect | null {
  if (!rects.length) return null;
  return rects.reduce((a, b) => ({ x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) }));
}

/** The bounds of each of the items, in the order given; items that are gone or have no art are left out. Stays fast for selections of thousands. */
export function boundsOfEach(doc: MapDocument, refs: readonly ItemRef[], zoom?: number): Rect[] {
  const theme = getTheme(doc.themeId);
  const index = <T extends { id: string }>(kind: ItemKind, list: readonly T[]) =>
    new Map<string, T>(refs.some((r) => r.kind === kind) ? list.map((item): [string, T] => [item.id, item]) : []);
  const symbols = index('symbol', doc.symbols);
  const labels = index('label', doc.labels);
  const paths = index('path', doc.paths);
  const out: Rect[] = [];
  for (const ref of refs) {
    let b: Rect | null = null;
    if (ref.kind === 'symbol') {
      const s = symbols.get(ref.id);
      const def = s && defOf(s);
      b = s && def ? symbolBounds(s, def) : null;
    } else if (ref.kind === 'label') {
      const l = labels.get(ref.id);
      b = l ? labelBounds(l, theme, zoom, pathOfLabel(l, doc.paths)) : null;
    } else {
      const p = paths.get(ref.id);
      b = p ? pathGeometry(p).bounds : null;
    }
    if (b) out.push(b);
  }
  return out;
}

export function boundsOfItems(doc: MapDocument, refs: readonly ItemRef[], zoom?: number): Rect | null {
  return unionBounds(boundsOfEach(doc, refs, zoom));
}
