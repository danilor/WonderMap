import { mix as mixColor } from '../kit/colors';
import { shades } from '../kit/draw';
import { catmullRom, ribbon } from '../kit/shapes';
import type { Vec2 } from '../kit/types';
import { quadPts } from './nature-common';
import { INK, type Marking, type Pen, bead, child, eye, fillPoly, leaf, oval, paintMass, scaled, sticker, stroke } from './town-animals';
import { horn } from './town-animals-heads';
import { shadow } from './town-animals-small';

export type BirdKind = 'hen' | 'rooster' | 'chick' | 'duckling' | 'goose' | 'duck' | 'crow' | 'pigeon';
export type BirdPose = 'stand' | 'walk' | 'peck' | 'alert' | 'sit' | 'sleep';

interface Beak {
  len: number;
  h: number;
  hook?: number;
  /** A broad bill (ducks, geese). */
  flat?: boolean;
}

/** Wings and tails are placed in the frame of the body: the origin is its middle, +x runs towards the head. */
interface Wing {
  at: Vec2;
  angle: number;
  len: number;
  wid: number;
}

interface Tail extends Wing {
  count: number;
  spread: number;
}

/** The proportions of one kind of bird. Local units face right, the ground is y = 0, up is negative. */
interface Build {
  rx: number;
  ry: number;
  /** Height of the middle of the body above the ground when it stands. */
  lift: number;
  /** The front of the body is raised by this angle. */
  tilt: number;
  chest: number;
  taper: number;
  /** How far the rear end of the body curves up. */
  rise: number;
  /** Neck thickness at the shoulder and under the head. */
  neck: readonly [number, number];
  /** Length of the neck when it stretches to the ground. */
  reach: number;
  head: number;
  /** The head when it stands, the extra rise when it is alert, and how the neck bows forward. */
  at: Vec2;
  up: Vec2;
  bend: Vec2;
  hips: readonly [number, number];
  leg: number;
  toe: number;
  web: boolean;
  step: number;
  beak: Beak;
  wing: Wing;
  tail: Tail;
}

const HEN: Build = {
  rx: 4.8,
  ry: 3.7,
  lift: 6,
  tilt: 0.1,
  chest: 0.12,
  taper: 0.45,
  rise: 0.55,
  neck: [3.1, 2.2],
  reach: 5.2,
  head: 1.9,
  at: [5.2, -10.6],
  up: [0.3, -1.6],
  bend: [0.5, 0],
  hips: [-1.5, 0.9],
  leg: 0.9,
  toe: 1.8,
  web: false,
  step: 1.7,
  beak: { len: 1.9, h: 1.5, hook: 0.2 },
  wing: { at: [1.8, -0.6], angle: 2.95, len: 5.4, wid: 3.4 },
  tail: { at: [-4.1, -1.6], angle: -2.35, len: 4.4, wid: 2.4, count: 3, spread: 0.75 },
};

const ROOSTER: Build = {
  ...HEN,
  rx: 5.3,
  ry: 3.9,
  lift: 7.2,
  tilt: 0.2,
  chest: 0.2,
  taper: 0.4,
  rise: 0.4,
  neck: [3.3, 2.2],
  reach: 6.2,
  at: [5.8, -13],
  up: [0.4, -1.4],
  bend: [0.7, 0],
  hips: [-1.6, 1],
  leg: 1,
  toe: 2.1,
  step: 1.9,
  beak: { len: 2.1, h: 1.6, hook: 0.25 },
  wing: { at: [1.8, -0.6], angle: 2.9, len: 5.8, wid: 3.8 },
  tail: { at: [-4.4, -1.6], angle: -2.2, len: 5.2, wid: 2.6, count: 3, spread: 1 },
};

const CHICK: Build = {
  rx: 3,
  ry: 2.6,
  lift: 3.6,
  tilt: 0.05,
  chest: 0.12,
  taper: 0.25,
  rise: 0.15,
  neck: [3.4, 2.8],
  reach: 1.8,
  head: 2.1,
  at: [2.8, -6],
  up: [0.2, -0.8],
  bend: [0.2, 0],
  hips: [-0.5, 0.8],
  leg: 0.6,
  toe: 1.1,
  web: false,
  step: 0.9,
  beak: { len: 1.2, h: 1 },
  wing: { at: [0.8, -0.3], angle: 2.9, len: 2.8, wid: 2 },
  tail: { at: [-2.6, -0.5], angle: -2.6, len: 1.8, wid: 1.4, count: 2, spread: 0.4 },
};

const GOOSE: Build = {
  rx: 8.2,
  ry: 4.8,
  lift: 6.8,
  tilt: 0.1,
  chest: 0.18,
  taper: 0.5,
  rise: 0.45,
  neck: [3.2, 2.2],
  reach: 10,
  head: 2.2,
  at: [9.8, -17],
  up: [0.6, -1.8],
  bend: [1.4, 0.2],
  hips: [-2.2, 1.6],
  leg: 1.2,
  toe: 3,
  web: true,
  step: 2.6,
  beak: { len: 3.5, h: 2.1, flat: true },
  wing: { at: [2.4, -0.8], angle: 2.98, len: 9, wid: 5.4 },
  tail: { at: [-7.2, -2], angle: -2.9, len: 3.4, wid: 2.4, count: 3, spread: 0.5 },
};

const DUCK: Build = {
  rx: 6,
  ry: 3.4,
  lift: 4.4,
  tilt: 0.12,
  chest: 0.22,
  taper: 0.5,
  rise: 0.6,
  neck: [3, 2.2],
  reach: 5,
  head: 2.1,
  at: [6.2, -8.6],
  up: [0.2, -1.1],
  bend: [0.7, 0],
  hips: [-1.4, 1.4],
  leg: 1,
  toe: 2.4,
  web: true,
  step: 1.9,
  beak: { len: 3, h: 1.7, flat: true },
  wing: { at: [1.4, -0.6], angle: 2.98, len: 5.8, wid: 3.4 },
  tail: { at: [-5.4, -2.2], angle: -2.6, len: 3.2, wid: 2, count: 3, spread: 0.5 },
};

const CROW: Build = {
  rx: 4.6,
  ry: 2.9,
  lift: 4.9,
  tilt: 0.18,
  chest: 0.2,
  taper: 0.5,
  rise: 0.15,
  neck: [2.8, 2.3],
  reach: 4.6,
  head: 2,
  at: [4.9, -8.1],
  up: [0.4, -1.3],
  bend: [0.4, 0],
  hips: [-1, 1],
  leg: 0.8,
  toe: 1.7,
  web: false,
  step: 1.5,
  beak: { len: 3.9, h: 2.5, hook: 0.35 },
  wing: { at: [1.4, -0.4], angle: 2.98, len: 6.2, wid: 3.4 },
  tail: { at: [-3.9, -0.5], angle: 2.85, len: 4.8, wid: 2.4, count: 3, spread: 0.45 },
};

const PIGEON: Build = {
  rx: 4.5,
  ry: 3.1,
  lift: 4.4,
  tilt: 0.14,
  chest: 0.32,
  taper: 0.5,
  rise: 0.25,
  neck: [2.7, 1.9],
  reach: 4,
  head: 1.6,
  at: [4.9, -7.6],
  up: [0.2, -1],
  bend: [0.5, 0],
  hips: [-0.9, 0.9],
  leg: 0.8,
  toe: 1.6,
  web: false,
  step: 1.4,
  beak: { len: 1.5, h: 1 },
  wing: { at: [1.2, -0.5], angle: 2.98, len: 5.6, wid: 3.4 },
  tail: { at: [-4, -0.9], angle: 2.9, len: 4.2, wid: 2.4, count: 3, spread: 0.4 },
};

const BUILDS: Record<BirdKind, Build> = {
  hen: HEN,
  rooster: ROOSTER,
  chick: CHICK,
  duckling: { ...CHICK, web: true, toe: 1.4, beak: { len: 1.8, h: 1.1, flat: true } },
  goose: GOOSE,
  duck: DUCK,
  crow: CROW,
  pigeon: PIGEON,
};

export interface BirdLook {
  kind: BirdKind;
  pose?: BirdPose;
  body: string;
  /** Underside and chest, where they differ from the back. */
  belly?: string;
  breast?: string;
  /** Head and neck, and a ring or collar round the neck. */
  head?: string;
  neck?: string;
  ring?: string;
  collar?: string;
  wing?: string;
  wingTip?: string;
  /** Dark bars across the wing (pigeons) or a bright stripe (the mallard's mirror). */
  bars?: string;
  tail?: string;
  tailTip?: string;
  beak?: string;
  legs?: string;
  /** Colour of the iris. The default is a plain black bead. */
  eye?: string;
  comb?: string;
  /** Long arching tail feathers of a rooster. */
  plume?: readonly [string, string];
  marks?: Marking;
  /** A light line along the back of dark birds. */
  sheen?: string;
  /** Beak open: crowing, honking. */
  call?: boolean;
  /** Wings raised. */
  flap?: boolean;
  /** A nest of straw under a sitting bird. */
  nest?: string;
  /** Standing on a post or a stump. */
  perch?: 'post' | 'stump';
  size?: number;
}

const rot = (v: Vec2, a: number): Vec2 => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];
const mix = (a: Vec2, b: Vec2, t: number): Vec2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const shift = (v: Vec2, d: Vec2, k: number): Vec2 => [v[0] + d[0] * k, v[1] + d[1] * k];

/** A neck-coloured sleeve that grows out of a point on the shoulder, so that the colour fades into the body. */
function sleeve(base: readonly Vec2[], widths: readonly number[], from: number, spread: number): Vec2[] {
  const part = base.slice(from);
  return ribbon(part, part.map((_, i) => (widths[from + i] ?? 0) * spread * Math.min(1, 0.15 + i / Math.max(2, part.length * 0.5))));
}

/** The silhouette of the body in its own frame: a full chest, a slim end that curves up into the tail. */
function bodyOutline(b: Build): Vec2[] {
  const out: Vec2[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const front = Math.max(0, c);
    const rear = Math.max(0, -c);
    out.push([c * b.rx, s * b.ry * (1 + b.chest * front) * (1 - b.taper * rear * rear) - b.rise * b.ry * rear * rear]);
  }
  return out;
}

interface Stance {
  c: Vec2;
  tilt: number;
  head: Vec2;
  hang: number;
  bend: Vec2;
  turned: boolean;
  sitting: boolean;
  legs: { hip: Vec2; foot: Vec2 }[];
}

/** Where the head, the body and the feet are in each pose. */
function stanceOf(b: Build, pose: BirdPose): Stance {
  const sitting = pose === 'sit' || pose === 'sleep';
  const lift = sitting ? b.ry * 0.82 : pose === 'peck' ? b.lift - b.ry * 0.3 : b.lift;
  const tilt = pose === 'peck' ? -0.55 : sitting ? 0.05 : pose === 'walk' ? b.tilt - 0.06 : b.tilt;
  const c: Vec2 = [0, -lift];
  const shoulder = (): Vec2 => {
    const [x, y] = rot([b.rx * 0.42, -b.ry * 0.3], -tilt);
    return [c[0] + x, c[1] + y];
  };
  const drop = b.lift - lift;
  let head: Vec2 = [b.at[0], b.at[1] + drop];
  let hang = 0.12;
  let bend = b.bend;
  let turned = false;
  if (pose === 'alert') {
    head = [head[0] + b.up[0], head[1] + b.up[1]];
    hang = -0.05;
  } else if (pose === 'walk') {
    head = [head[0] + 0.5, head[1] + 0.2];
  } else if (pose === 'peck') {
    const s = shoulder();
    const gy = -b.head * 0.62;
    const sn = Math.max(-1, Math.min(1, (gy - s[1]) / b.reach));
    head = [s[0] + b.reach * Math.sqrt(1 - sn * sn), gy];
    hang = Math.asin(sn) * 0.9 + 0.3;
    bend = [0, -1];
  } else if (pose === 'sit') {
    head = [head[0] - 0.4, head[1]];
  } else if (pose === 'sleep') {
    const [x, y] = rot([b.rx * 0.36, -b.ry * 0.8], -tilt);
    head = [c[0] + x, c[1] + y];
    hang = 0.25;
    bend = [0.3, 0.6];
    turned = true;
  }
  const hipY = c[1] + b.ry * 0.5;
  const legs = sitting
    ? []
    : b.hips.map((x, i) => {
        const far = i === 0;
        if (pose === 'walk') return { hip: [x, hipY] as Vec2, foot: [x + (far ? b.step : -b.step), far ? -0.8 : 0] as Vec2 };
        if (pose === 'peck') return { hip: [x, hipY] as Vec2, foot: [x + (far ? -0.7 : 0.7), 0] as Vec2 };
        return { hip: [x, hipY] as Vec2, foot: [x, 0] as Vec2 };
      });
  return { c, tilt, head, hang, bend, turned, sitting, legs };
}

function footOf(p: Pen, [x, y]: Vec2, b: Build, color: string): void {
  if (b.web) {
    sticker(p, [[x - 0.5, y - 0.5], [x + b.toe, y + 0.1], [x + b.toe * 0.85, y + 0.95], [x - 0.6, y + 0.7]], color, { relief: 0.3, line: 0.75 });
    return;
  }
  const toes: Vec2[] = [[b.toe, 0.05], [b.toe * 0.8, -0.6], [b.toe * 0.75, 0.8]];
  for (const [dx, dy] of toes) stroke(p, [[x, y - 0.15], [x + dx, y + dy]], INK, 1.5);
  for (const [dx, dy] of toes) stroke(p, [[x, y - 0.15], [x + dx, y + dy]], color, 0.6);
}

function legOf(p: Pen, hip: Vec2, foot: Vec2, b: Build, color: string): void {
  horn(p, [hip, mix(hip, foot, 0.5), foot], b.leg, b.leg * 0.9, color);
  footOf(p, foot, b, color);
}

/** A bill: broad for ducks and geese, short and hooked for the rest. `open` drops the lower half. */
function billOf(hp: Pen, b: Build, color: string, open: boolean): void {
  const { len, h, hook = 0, flat = false } = b.beak;
  const x0 = b.head * 0.55;
  const t = shades(color);
  const upper: Vec2[] = flat
    ? [[x0, -h * 0.5], [x0 + len * 0.55, -h * 0.52], [x0 + len * 0.95, -h * 0.3], [x0 + len, h * 0.05], [x0 + len * 0.55, h * 0.14], [x0, h * 0.14]]
    : [[x0, -h * 0.5], [x0 + len * 0.55, -h * 0.4], [x0 + len, hook * h * 0.4], [x0 + len * 0.5, h * 0.12], [x0, h * 0.14]];
  if (!open) {
    const closed: Vec2[] = flat
      ? [[x0, -h * 0.5], [x0 + len * 0.55, -h * 0.52], [x0 + len * 0.95, -h * 0.3], [x0 + len, h * 0.08], [x0 + len * 0.9, h * 0.38], [x0 + len * 0.5, h * 0.5], [x0, h * 0.5]]
      : [[x0, -h * 0.5], [x0 + len * 0.55, -h * 0.4], [x0 + len, hook * h * 0.4], [x0 + len * 0.55, h * 0.4], [x0, h * 0.5]];
    paintMass(hp, [closed], {
      base: color,
      relief: 0.7,
      line: 0.9,
      belly: -1,
      detail: () => stroke(hp, [[x0 + len * 0.14, h * 0.1], [x0 + len * 0.9, h * 0.1 + (flat ? 0.04 : 0.1)]], t.deep, 0.35, 0.8),
    });
    return;
  }
  const hinge = child(hp, x0, h * 0.1, 0.55);
  const mouth = child(hp, x0, h * 0.1, 0);
  fillPoly(mouth, [[0, 0], [len * 0.95, -0.1], [len * 0.7, h * 0.8]], '#7a2a28');
  sticker(hinge, [[0, 0], [len * 0.9, -h * 0.05], [len * (flat ? 0.98 : 0.8), h * 0.22], [len * 0.4, h * 0.4], [0, h * 0.4]], color, { relief: 0.5, line: 0.85 });
  const up = child(hp, x0, h * 0.1, -0.18);
  sticker(up, upper.map(([x, y]) => [x - x0, y - h * 0.1] as Vec2), color, { relief: 0.7, line: 0.9 });
}

function combOf(hp: Pen, r: number, tall: number, color: string): void {
  const t = tall;
  sticker(
    hp,
    [[-0.85 * r, -0.3 * r], [-0.9 * r, -(1 + 0.45 * t) * r], [-0.4 * r, -(0.85 + 0.1 * t) * r], [-0.05 * r, -(1.15 + 0.65 * t) * r], [0.35 * r, -(0.9 + 0.1 * t) * r], [0.7 * r, -(1.05 + 0.45 * t) * r], [0.8 * r, -0.3 * r]],
    color,
    { relief: 0.6, line: 0.85 },
  );
}

function strawNest(p: Pen, rx: number, color: string, front: boolean): void {
  const t = shades(color);
  const ring = oval(0, -1, rx, 2, 16);
  if (!front) {
    paintMass(p, [ring], {
      base: color,
      relief: 0.7,
      belly: -1,
      detail: () => {
        for (let i = 0; i < 9; i++) stroke(p, [[-rx * 0.9 + i * rx * 0.22, -1.6], [-rx * 0.7 + i * rx * 0.22, 0.2]], t.deep, 0.35, 0.55);
      },
    });
    return;
  }
  const lower = oval(0, -1, rx, 2, 16).slice(0, 9);
  paintMass(p, [[...lower, [-rx * 0.6, -1.9], [0, -2.2], [rx * 0.6, -1.9]]], {
    base: color,
    relief: 0.8,
    belly: -1,
    detail: () => {
      for (let i = 0; i < 8; i++) stroke(p, [[-rx * 0.85 + i * rx * 0.24, -0.6], [-rx * 0.7 + i * rx * 0.24, 0.9]], t.deep, 0.35, 0.6);
    },
  });
}

const PERCH = { post: { h: 5, w: 3.6, color: '#8a6a44' }, stump: { h: 4, w: 5.6, color: '#9a7448' } } as const;

function perchOf(p: Pen, kind: 'post' | 'stump'): void {
  const { h, w, color } = PERCH[kind];
  const t = shades(color);
  paintMass(p, [[[-w / 2, 0.4], [-w / 2, -h], [w / 2, -h], [w / 2, 0.4]]], {
    base: color,
    belly: -1,
    relief: 0.9,
    detail: () => {
      stroke(p, [[-w * 0.15, -h + 0.5], [-w * 0.2, 0]], t.deep, 0.4, 0.5);
      stroke(p, [[w * 0.2, -h + 1], [w * 0.22, 0]], t.deep, 0.4, 0.4);
    },
  });
  fillPoly(p, oval(0, -h, w / 2, w * 0.2, 12), t.light);
  stroke(p, [[-w * 0.3, -h], [0, -h + w * 0.12], [w * 0.3, -h]], t.shade, 0.4, 0.6);
}

/** One bird: an ink outline round body, neck and head, soft light, a ground shadow, legs, wing, tail. */
export function drawBird(p0: Pen, o: BirdLook): void {
  const b = BUILDS[o.kind];
  const root = scaled(p0, o.size ?? 1);
  shadow(root, b.rx * 1.1, Math.max(1.3, b.ry * 0.5), 0.3);
  if (o.perch) perchOf(root, o.perch);
  const p = o.perch ? child(root, 0, -PERCH[o.perch].h) : root;
  const pose = o.pose ?? 'stand';
  const s = stanceOf(b, pose);
  const th = -s.tilt;
  const at = (x: number, y: number): Vec2 => {
    const [rx, ry] = rot([x, y], th);
    return [s.c[0] + rx, s.c[1] + ry];
  };
  const t = shades(o.body);
  const legColor = o.legs ?? '#e0902f';
  const hr = b.head;

  if (o.nest && s.sitting) strawNest(p, b.rx * 1.35, o.nest, false);
  s.legs.forEach((l) => legOf(p, l.hip, l.foot, b, l.foot[1] < -0.2 ? shades(legColor).light : legColor));

  // tail: a fan of feathers behind the body
  const tailBase = at(b.tail.at[0], b.tail.at[1]);
  const fan: Vec2[][] = [];
  for (let i = 0; i < b.tail.count; i++) {
    const m = b.tail.count === 1 ? 0 : i / (b.tail.count - 1) - 0.5;
    fan.push(leaf(tailBase, b.tail.angle + th + m * b.tail.spread, b.tail.len * (1 - Math.abs(m) * 0.25), b.tail.wid, 0.5));
  }
  const tailColor = o.tail ?? o.body;
  if (o.plume) {
    const [x, y] = tailBase;
    horn(p, quadPts([x, y], [x - 5.6, y - 8.2], [x - 9.6, y - 3.2], 8), 2.1, 0.6, o.plume[0]);
    horn(p, quadPts([x, y], [x - 3.2, y - 7.6], [x - 6.6, y - 2.4], 8), 1.9, 0.6, o.plume[1]);
    horn(p, quadPts([x, y], [x - 1.6, y - 6], [x - 3.6, y - 1], 7), 1.7, 0.5, o.plume[0]);
  }
  const tt = shades(tailColor);
  paintMass(p, fan, {
    base: tailColor,
    relief: 0.7,
    line: 0.9,
    belly: -1,
    marks: () => {
      if (o.tailTip) {
        const [tx, ty] = [tailBase[0] + Math.cos(b.tail.angle + th) * b.tail.len * 0.78, tailBase[1] + Math.sin(b.tail.angle + th) * b.tail.len * 0.78];
        fillPoly(p, oval(tx, ty, b.tail.len * 0.4, b.tail.len * 0.55, 8), o.tailTip);
      }
    },
    detail: () => {
      fan.forEach((f) => stroke(p, [f[0]!, f[2]!], tt.deep, 0.35, 0.45));
    },
  });

  // head, comb and bill are drawn in the frame of the head
  const hp = child(p, s.head[0], s.head[1], s.hang, s.turned);
  if (o.comb) {
    combOf(hp, hr, o.kind === 'rooster' ? 1.6 : 1, o.comb);
    if (!s.turned) sticker(hp, oval(hr * 0.72, hr * 0.95, hr * 0.38, hr * 0.62, 8), o.comb, { relief: 0.5, line: 0.8 });
  }
  if (!s.turned) billOf(hp, b, o.beak ?? '#e8b43c', !!o.call);

  // body + neck + head as one silhouette
  const shoulder = at(b.rx * 0.42, -b.ry * 0.3);
  const base = catmullRom([shoulder, shift(mix(shoulder, s.head, 0.35), s.bend, 0.9), shift(mix(shoulder, s.head, 0.7), s.bend, 0.6), s.head], 4);
  const widths = base.map((_, i) => b.neck[0] + (b.neck[1] - b.neck[0]) * (i / (base.length - 1)));
  const neck = ribbon(base, widths);
  const headPoly = oval(s.head[0], s.head[1], hr * 1.08, hr, 14, s.hang);
  const body = bodyOutline(b).map(([x, y]) => at(x, y));
  const headColor = o.head ?? o.neck ?? o.body;
  const neckColor = o.neck ?? headColor;
  const cut = o.ring ? Math.floor(base.length * 0.5) : 0;
  paintMass(p, [body, neck, headPoly], {
    base: o.body,
    belly: s.c[1] + b.ry * 0.25,
    relief: 0.85,
    marks: () => {
      if (o.belly) fillPoly(p, oval(...at(-b.rx * 0.05, b.ry * 0.85), b.rx * 1.05, b.ry * 0.5, 14, th), o.belly);
      if (o.breast) fillPoly(p, oval(...at(b.rx * 0.7, b.ry * 0.15), b.rx * 0.55, b.ry * 0.95, 12, th), o.breast);
      o.marks?.(p, { x0: s.c[0] - b.rx, y0: s.c[1] - b.ry, x1: s.c[0] + b.rx, y1: s.c[1] + b.ry }, 'body');
      if (neckColor !== o.body) fillPoly(p, sleeve(base, widths, cut, 1.5), neckColor);
      if (o.collar) fillPoly(p, sleeve(base.slice(0, Math.ceil(base.length * 0.6)), widths, 0, 1.6), o.collar);
      if (headColor !== o.body) fillPoly(p, headPoly, headColor);
      if (o.ring) {
        const i0 = Math.floor(base.length * 0.4);
        fillPoly(p, ribbon(base.slice(i0, cut + 1), widths.slice(i0, cut + 1).map((w) => w * 1.6)), o.ring);
      }
    },
    detail: () => {
      // the head sits in the brightest corner: tint it again so that dark heads stay dark
      fillPoly(p, headPoly, headColor, 0.5);
      if (o.sheen) stroke(p, [at(-b.rx * 0.6, -b.ry * 0.6), at(-b.rx * 0.1, -b.ry * 0.88), at(b.rx * 0.5, -b.ry * 0.85)], o.sheen, 0.6, 0.55);
      stroke(p, [at(-b.rx * 0.5, b.ry * 0.7), at(0, b.ry * 0.92), at(b.rx * 0.6, b.ry * 0.6)], t.deep, 0.5, 0.2);
    },
  });
  if (s.turned) billOf(hp, b, o.beak ?? '#e8b43c', false);

  // wings: folded ones get a soft outline, so that they read as a feather panel and not as a ring
  const wt = shades(o.wing ?? o.body);
  const wp: Pen = o.flap ? p : { ...p, ink: mixColor(INK, wt.deep, 0.55), inkW: p.inkW * 0.7 };
  const wingBase = at(b.wing.at[0], b.wing.at[1]);
  const wingAngle = o.flap ? -2.3 : b.wing.angle + th;
  const wingLen = b.wing.len * (o.flap ? 1.3 : 1);
  const wingWid = b.wing.wid * (o.flap ? 1.05 : 1);
  const wingPoly = leaf(wingBase, wingAngle, wingLen, wingWid, 0.4);
  // a raised wing spreads its flight feathers like fingers
  const fingerBase: Vec2 = [wingBase[0] + Math.cos(wingAngle) * wingLen * 0.5, wingBase[1] + Math.sin(wingAngle) * wingLen * 0.5];
  const fingers = o.flap ? [-0.55, -0.2, 0.15, 0.5].map((d) => leaf(fingerBase, wingAngle + d, wingLen * 0.62, wingWid * 0.4, 0.55)) : [];
  paintMass(wp, [wingPoly, ...fingers], {
    base: o.wing ?? o.body,
    relief: 0.8,
    line: 0.85,
    belly: -1,
    marks: () => {
      if (o.wingTip) fillPoly(p, leaf([wingBase[0] + Math.cos(wingAngle) * wingLen * 0.5, wingBase[1] + Math.sin(wingAngle) * wingLen * 0.5], wingAngle, wingLen * 0.6, wingWid * 1.2, 0.35), o.wingTip);
      if (o.bars) {
        for (const f of [0.34, 0.6]) {
          const [x, y] = [wingBase[0] + Math.cos(wingAngle) * wingLen * f, wingBase[1] + Math.sin(wingAngle) * wingLen * f];
          stroke(p, [[x - Math.sin(wingAngle) * wingWid * 0.5, y + Math.cos(wingAngle) * wingWid * 0.5], [x + Math.sin(wingAngle) * wingWid * 0.5, y - Math.cos(wingAngle) * wingWid * 0.5]], o.bars, 0.9);
        }
      }
    },
    detail: () => {
      for (const side of [-0.18, 0.2]) {
        const [x, y] = [wingBase[0] - Math.sin(wingAngle) * wingWid * side, wingBase[1] + Math.cos(wingAngle) * wingWid * side];
        stroke(p, [[x + Math.cos(wingAngle) * wingLen * 0.25, y + Math.sin(wingAngle) * wingLen * 0.25], [x + Math.cos(wingAngle) * wingLen * 0.8, y + Math.sin(wingAngle) * wingLen * 0.8]], wt.deep, 0.35, 0.5);
      }
    },
  });

  // eye
  const eyeR = hr * 0.34;
  if (pose === 'sleep') stroke(hp, [[hr * 0.1, -hr * 0.1], [hr * 0.45, hr * 0.1], [hr * 0.8, -hr * 0.1]], '#1b130d', 0.6);
  else {
    if (o.eye) bead(hp, hr * 0.42, -hr * 0.18, eyeR * 1.45, o.eye);
    eye(hp, hr * 0.44, -hr * 0.18, eyeR);
  }
  if (o.nest && s.sitting) strawNest(p, b.rx * 1.35, o.nest, true);
}
