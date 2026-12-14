import { darken, disc, inkEllipse, inkPoly, litBall, rgba, shades, thin, mix, lighten } from './town-people-ink';
import { COVERS_HAIR, paintHat, paintHatBack } from './town-people-hats';
import type { HeadInfo } from './town-people-hats';
import { HAIR } from './town-people-palette';
import type { BeardStyle, Gfx, HairStyle, PersonSpec, Rig } from './town-people-types';

const EYE = '#2a1c16';

/** Hair behind the face: long locks, a bob, a bun. */
function hairBehind(g: Gfx, c: HeadInfo, style: HairStyle, color: string): void {
  const t = shades(color);
  const back = c.view === 'back';
  if (style === 'long') {
    inkPoly(g, [[-4.2, -1.5], [-4.7, 3.0], [-4.4, 6.2], [4.4, 6.2], [4.7, 3.0], [4.2, -1.5]], t.base, 1.3);
    thin(g, [[-3.2, 1.0], [-3.4, 5.4]], t.deep, 0.4, 0.5);
    thin(g, [[3.0, 1.0], [3.3, 5.4]], t.deep, 0.4, 0.5);
  } else if (style === 'bob') {
    inkPoly(g, [[-4.2, -1.5], [-4.8, 1.8], [-4.4, 3.9], [4.4, 3.9], [4.8, 1.8], [4.2, -1.5]], t.base, 1.2);
  } else if (style === 'ponytail') {
    inkPoly(g, [[3.2, -2.6], [5.6, -2.2], [6.2, 1.4], [5.5, 4.0], [4.6, 1.2], [3.6, -0.6]], t.base, 0.8);
    disc(g, 4.2, -2.1, 0.55, '#c8412f');
  } else if (style === 'braid' && !back) {
    for (let i = 0; i < 4; i++) inkEllipse(g, 3.9 + (i % 2) * 0.35, 1.8 + i * 1.5, 1.05, 1.0, i % 2 ? t.light : t.base);
    disc(g, 4.1, 7.8, 0.6, '#c8412f');
  } else if (style === 'pigtails') {
    for (const sx of [-1, 1]) {
      inkEllipse(g, sx * 4.7, 2.4, 1.3, 1.9, t.base, sx * 0.18);
      disc(g, sx * 4.2, 0.5, 0.55, '#c8412f');
    }
  }
}

/** The hair on top of the head. In the back view it covers the whole head. */
function hairFront(g: Gfx, c: HeadInfo, style: HairStyle, color: string, skin: string): void {
  if (style === 'bald') return;
  const t = shades(color);
  const f = c.f;
  const fill = darken(color, 0.04);
  if (c.view === 'back') {
    litBall(g, 0, 0, 4.0, 3.7, color);
    for (const x of [-2, 0.1, 2.1]) thin(g, [[x, -3.3 + Math.abs(x) * 0.3], [x * 1.12, 2.4]], t.shade, 0.45, 0.55);
    if (style === 'bun') litBall(g, 0, -4.4, 1.7, 1.5, color);
    if (style === 'tonsure') inkEllipse(g, 0, -1.4, 2.5, 1.9, skin);
    return;
  }
  if (style === 'tonsure') {
    inkPoly(g, [[-4.1, 0.9], [-4.2, -1.6], [-2.8, -3.8], [0, -4.3], [2.8, -3.8], [4.2, -1.6], [4.1, 0.9], [3.2, -0.4], [2.9, -1.8], [-2.9, -1.8], [-3.2, -0.4]], fill, 1.1);
    inkEllipse(g, 0, -2.8, 2.7, 1.5, skin, 0, g.lw * 0.7);
    return;
  }
  const crown: Array<readonly [number, number]> = [[-4.0, 1.5 * f + 0.3], [-4.05, -1.8], [-2.7, -3.9], [0, -4.4], [2.7, -3.9], [4.05, -1.8], [3.95, 0.1]];
  const fringe: Array<readonly [number, number]> =
    style === 'bob' || style === 'long' || style === 'pigtails'
      ? [[3.1, -1.4 - f * 0.8], [1.2, -2.7], [-0.6, -2.6], [-2.4, -1.9], [-3.2, -0.6 + f * 0.4]]
      : [[3.2, -1.1 - f * 0.9], [2.1, -2.3], [0.4, -1.8], [-1.3, -2.5], [-3.2, -1.2 + f * 0.4]];
  if (style === 'curly') {
    inkPoly(g, [...crown, ...fringe], fill, 1.1);
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (1.02 + i * 0.16);
      litBall(g, Math.cos(a) * 3.7, -0.4 + Math.sin(a) * 3.5, 1.45, 1.4, color);
    }
    inkPoly(g, [...crown.slice(1, 6), ...fringe.slice(0, 4)], fill, 1, g.lw * 0.01);
  } else {
    inkPoly(g, [...crown, ...fringe], fill, 1.3);
    if (style === 'bun') litBall(g, 0.2, -4.7, 1.8, 1.6, color);
    thin(g, [[-1.8, -3.6], [1.4, -3.4]], t.highlight, 0.5, 0.6);
  }
}

function brows(g: Gfx, c: HeadInfo, color: string, elder: boolean): void {
  const col = elder ? '#d8d6d0' : darken(color, 0.1);
  for (const sx of [-1, 1]) {
    const x = sx * 1.55 + c.f;
    thin(g, [[x - 0.75, -0.55 + sx * 0.08], [x + 0.75, -0.65 - sx * 0.08]], col, 0.45, 0.9);
  }
}

function faceFeatures(g: Gfx, c: HeadInfo, spec: PersonSpec, skin: string): void {
  const f = c.f;
  const t = shades(skin);
  const eyeR = (spec.headSize ?? 1) > 1.1 ? 0.7 : 0.6;
  disc(g, -1.5 + f, 0.7, f ? eyeR * 0.85 : eyeR, EYE);
  disc(g, 1.5 + f, 0.7, eyeR, EYE);
  disc(g, 1.7 + f, 0.45, 0.2, 'rgba(255,255,255,0.8)');
  disc(g, -1.3 + f, 0.45, 0.2, 'rgba(255,255,255,0.8)');
  disc(g, f * 1.15, 1.7, 0.5, rgba(t.deep, 0.5));
  if (spec.blush) {
    for (const sx of [-1, 1]) disc(g, sx * 2.5 + f, 2.0, 0.85, rgba('#e0605a', 0.38));
  }
  if (spec.mouth === 'open') {
    inkEllipse(g, f * 0.9, 2.75, 0.95, 0.8, '#7a2a2a', 0, g.lw * 0.6);
    disc(g, f * 0.9, 3.0, 0.45, '#d9707a');
  } else if (!spec.mask) {
    thin(g, [[-0.9 + f, 2.5], [f * 0.9, 2.95], [0.9 + f, 2.5]], darken(skin, 0.45), 0.4, 0.85);
  }
}

function beardOf(g: Gfx, c: HeadInfo, style: BeardStyle, color: string): void {
  const f = c.f;
  const t = shades(color);
  if (style === 'stubble') {
    inkPoly(g, [[-3.5, 0.9], [-2.4, 3.4], [0, 4.0], [2.4, 3.4], [3.5, 0.9], [2.6, 1.9], [0, 2.3], [-2.6, 1.9]], rgba(color, 0.5), 1, g.lw * 0.05);
  } else if (style === 'short') {
    inkPoly(g, [[-3.7, 0.6], [-3.2, 3.4], [0, 4.7], [3.2, 3.4], [3.7, 0.6], [2.6, 1.8], [1.0 + f, 2.2], [-1.0 + f, 2.2], [-2.6, 1.8]], t.base, 1.1);
  } else if (style === 'long') {
    inkPoly(g, [[-3.9, 0.4], [-3.6, 4.2], [-1.8, 7.0], [0.6, 8.6], [2.4, 6.8], [3.8, 4.0], [3.9, 0.4], [2.6, 1.8], [1.0 + f, 2.2], [-1.0 + f, 2.2], [-2.6, 1.8]], t.base, 1.2);
    thin(g, [[-1.6, 4.0], [-1.0, 7.2]], t.shade, 0.4, 0.6);
    thin(g, [[1.4, 4.0], [1.5, 6.8]], t.shade, 0.4, 0.6);
  } else if (style === 'goatee') {
    inkPoly(g, [[-1.4, 3.0], [1.4, 3.0], [1.0, 5.2], [0, 6.0], [-1.0, 5.2]], t.base, 0.7);
  } else {
    inkPoly(g, [[-2.6 + f, 2.0], [-0.1 + f, 1.7], [2.6 + f, 2.0], [3.0 + f, 2.8], [1.2 + f, 2.5], [-1.2 + f, 2.5], [-3.0 + f, 2.8]], t.base, 0.5, g.lw * 0.8);
  }
}

export function paintHead(g: Gfx, spec: PersonSpec, rig: Rig): void {
  const { ctx } = g;
  const hs = spec.headSize ?? 1;
  const view = spec.view ?? 'front';
  const hat = spec.hat;
  const style = spec.hairStyle ?? 'short';
  const hair = spec.hair ?? HAIR.brown;
  const covered = hat ? COVERS_HAIR.has(hat.kind) : false;
  const c: HeadInfo = { view, f: rig.face, hair };
  ctx.save();
  ctx.translate(rig.head[0], rig.head[1]);
  ctx.scale(hs, hs);
  const h: Gfx = { ...g, lw: g.lw / hs };

  if (hat) paintHatBack(h, hat);
  if (!covered) hairBehind(h, c, style, hair);

  if (hat?.kind === 'greathelm') {
    paintHat(h, c, hat);
    ctx.restore();
    return;
  }

  inkEllipse(h, -3.85, 0.6, 0.75, 1.0, mix(spec.skin, '#000000', 0.08));
  inkEllipse(h, 3.85, 0.6, 0.75, 1.0, mix(spec.skin, '#000000', 0.16));
  if (view === 'back') {
    litBall(h, 0, 0, 3.9, 3.6, hat?.kind === 'hood' ? mix(spec.skin, '#000000', 0.5) : spec.skin);
    if (!covered || hat?.kind !== 'hood') hairFront(h, c, style, hair, spec.skin);
  } else {
    litBall(h, 0, 0, 3.9, 3.6, spec.skin);
    faceFeatures(h, c, spec, spec.skin);
    brows(h, c, hair, (spec.stoop ?? 0) > 0.5 || hair === HAIR.white);
    if (spec.mask) {
      inkPoly(h, [[-3.9, 0.9], [-1.4, 1.3], [0, 1.0], [1.4, 1.3], [3.9, 0.9], [3.5, 3.0], [1.6, 4.3], [-1.6, 4.3], [-3.5, 3.0]], spec.mask, 0.8);
      thin(h, [[-2.4, 2.4], [2.4, 2.4]], lighten(spec.mask, 0.25), 0.4, 0.5);
    } else if (spec.beard) {
      beardOf(h, c, spec.beard, spec.beardColor ?? hair);
    }
    if (!covered) hairFront(h, c, style, hair, spec.skin);
  }
  if (hat) paintHat(h, c, hat);
  ctx.restore();
}
