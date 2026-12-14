import { darken, lighten, mix, rgba } from '../kit/colors';
import { linearGradient, radialGradient, shades, shape } from '../kit/draw';
import type { Ctx2D, Vec2 } from '../kit/types';
import { INK } from './settle-geom';
import { drawIcon } from './town-civic-icons';
import type { IconKind } from './town-civic-icons';
import { compose, paintSolid } from './town-civic';
import type { Box, FaceCtx, FaceSpec, Site, WallSpec } from './town-civic';

/** Openings and attachments of a wall: windows, doors, awnings, signs, steps. All wall details work in the wall's own frame. */

export type Arch = 'rect' | 'round' | 'point';

/** Trace a closed opening whose lower left corner is (x, z); arches take the top `w / 2` (round) or `0.8 w` (pointed). */
export function openingPath(ctx: Ctx2D, arch: Arch, x: number, z: number, w: number, h: number): void {
  ctx.beginPath();
  if (arch === 'rect') {
    ctx.rect(x, z, w, h);
    return;
  }
  const top = z + h;
  if (arch === 'round') {
    const r = w / 2;
    const spring = Math.max(z + h * 0.35, top - r);
    ctx.moveTo(x, z);
    ctx.lineTo(x, spring);
    ctx.ellipse(x + r, spring, r, Math.max(0.01, top - spring), 0, Math.PI, 0, true);
    ctx.lineTo(x + w, z);
    ctx.closePath();
    return;
  }
  const spring = Math.max(z + h * 0.3, top - w * 0.8);
  const knee = Math.max(spring, top - w * 0.2);
  ctx.moveTo(x, z);
  ctx.lineTo(x, spring);
  ctx.quadraticCurveTo(x + w * 0.08, knee, x + w / 2, top);
  ctx.quadraticCurveTo(x + w * 0.92, knee, x + w, spring);
  ctx.lineTo(x + w, z);
  ctx.closePath();
}

/* ------------------------------------------------------------------------------------ */
/* Windows                                                                               */
/* ------------------------------------------------------------------------------------ */

export interface WinOpts {
  arch?: Arch;
  /** 0 = dark glass, 1 = warm lamplight. */
  glow?: number;
  frame?: string;
  /** Shutter colour. They stand open beside the window, or cover it when `closed`. */
  shutters?: string;
  closed?: boolean;
  sill?: string | boolean;
  /** Colour of a stone hood above the window. */
  hood?: string;
  mullion?: 'cross' | 'bar' | 'grid' | 'lead';
  /** Flower colour of a window box. */
  box?: string;
  curtain?: string;
  /** Coloured panes of church glass. */
  stained?: readonly string[];
  w?: number;
  h?: number;
  dy?: number;
}

const WOOD_DARK = '#4a3426';

function planksPanel(f: FaceCtx, x: number, z: number, w: number, h: number, color: string): void {
  const { ctx } = f;
  const c = f.tone(color);
  const t = shades(c);
  ctx.fillStyle = linearGradient(ctx, x, z + h, x + w, z, [mix(c, t.highlight, 0.12), mix(c, t.deep, 0.12)]);
  ctx.fillRect(x, z, w, h);
  ctx.strokeStyle = rgba(t.deep, 0.55);
  ctx.lineWidth = 0.4;
  ctx.beginPath();
  for (let px = x + 1.15; px < x + w - 0.4; px += 1.25) {
    ctx.moveTo(px, z);
    ctx.lineTo(px, z + h);
  }
  ctx.stroke();
  ctx.fillStyle = rgba(t.deep, 0.42);
  ctx.fillRect(x, z + h * 0.2, w, 0.7);
  ctx.fillRect(x, z + h * 0.74, w, 0.7);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.55;
  ctx.strokeRect(x, z, w, h);
}

function glass(f: FaceCtx, x: number, z: number, w: number, h: number, glow: number, stained?: readonly string[]): void {
  const { ctx } = f;
  const dim = f.lit ? 0 : 0.14;
  const top = mix(mix('#6f8da3', '#1b2736', dim + 0.2), '#ffe08a', glow);
  const bottom = mix(mix('#2a3a4a', '#0f1824', dim), '#f08a32', glow);
  ctx.fillStyle = linearGradient(ctx, x, z + h, x, z, [top, bottom]);
  ctx.fillRect(x - 0.5, z - 0.5, w + 1, h + 1);
  if (stained) {
    const cols = Math.max(2, Math.round(w / 2.6));
    const rows = Math.max(3, Math.round(h / 3.2));
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        ctx.fillStyle = rgba(f.tone(stained[(i * 2 + j * 3) % stained.length]!), 0.62 + 0.3 * glow);
        ctx.fillRect(x + (i * w) / cols + 0.2, z + (j * h) / rows + 0.2, w / cols - 0.4, h / rows - 0.4);
      }
    }
  }
  if (glow > 0) {
    ctx.fillStyle = radialGradient(ctx, x + w / 2, z + h * 0.45, 0, Math.max(w, h) * 0.7, [rgba('#fff6cc', 0.75 * glow), rgba('#fff6cc', 0)]);
    ctx.fillRect(x - 0.5, z - 0.5, w + 1, h + 1);
  } else {
    ctx.fillStyle = rgba('#e8f2ff', f.lit ? 0.3 : 0.16);
    ctx.beginPath();
    ctx.moveTo(x, z + h * 0.62);
    ctx.lineTo(x + w * 0.45, z + h);
    ctx.lineTo(x + w * 0.75, z + h);
    ctx.lineTo(x, z + h * 0.2);
    ctx.closePath();
    ctx.fill();
  }
}

function mullions(f: FaceCtx, kind: NonNullable<WinOpts['mullion']>, x: number, z: number, w: number, h: number, color: string): void {
  const { ctx } = f;
  ctx.strokeStyle = color;
  ctx.lineWidth = kind === 'lead' ? 0.4 : 0.85;
  ctx.beginPath();
  if (kind === 'lead') {
    for (let k = -4; k <= 4; k++) {
      ctx.moveTo(x + w / 2 + k * (w / 3.2) - h / 2, z);
      ctx.lineTo(x + w / 2 + k * (w / 3.2) + h / 2, z + h);
      ctx.moveTo(x + w / 2 + k * (w / 3.2) + h / 2, z);
      ctx.lineTo(x + w / 2 + k * (w / 3.2) - h / 2, z + h);
    }
  } else {
    if (kind !== 'bar') {
      const cols = kind === 'grid' ? 2 : 1;
      for (let i = 1; i <= cols; i++) {
        ctx.moveTo(x + (w * i) / (cols + 1), z);
        ctx.lineTo(x + (w * i) / (cols + 1), z + h);
      }
    }
    const rows = kind === 'grid' ? 2 : 1;
    for (let i = 1; i <= rows; i++) {
      ctx.moveTo(x, z + (h * i) / (rows + 1) + (kind === 'cross' ? h * 0.1 : 0));
      ctx.lineTo(x + w, z + (h * i) / (rows + 1) + (kind === 'cross' ? h * 0.1 : 0));
    }
  }
  ctx.stroke();
}

function windowBox(f: FaceCtx, x: number, z: number, w: number, flowers: string): void {
  const { ctx, rand } = f;
  const wood = f.tone('#7a5632');
  ctx.fillStyle = wood;
  ctx.fillRect(x - 0.6, z - 3.6, w + 1.2, 2.3);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.55;
  ctx.strokeRect(x - 0.6, z - 3.6, w + 1.2, 2.3);
  for (let px = x; px < x + w; px += 1.7) {
    ctx.fillStyle = f.tone('#4f8a3a');
    ctx.fillRect(px, z - 1.4, 1.5, rand.range(0.9, 1.9));
    ctx.fillStyle = f.tone(flowers);
    ctx.beginPath();
    ctx.arc(px + 0.7, z - 0.4 + rand.range(0, 1.1), 0.85, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A window of size `w × h` with its lower left corner at (x, z). */
export function windowAt(f: FaceCtx, x: number, z: number, w: number, h: number, o: WinOpts = {}): void {
  const { ctx } = f;
  const arch = o.arch ?? 'rect';
  const frame = f.tone(o.frame ?? WOOD_DARK);
  const pw = Math.max(1.8, w * 0.5);
  if (o.shutters && !o.closed) {
    planksPanel(f, x - pw - 0.6, z, pw, h, o.shutters);
    planksPanel(f, x + w + 0.6, z, pw, h, o.shutters);
  }
  if (o.hood) {
    ctx.fillStyle = f.tone(o.hood);
    ctx.fillRect(x - 1.3, z + h + 0.3, w + 2.6, 1.9);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.5;
    ctx.strokeRect(x - 1.3, z + h + 0.3, w + 2.6, 1.9);
  }
  openingPath(ctx, arch, x, z, w, h);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.1;
  ctx.stroke();
  ctx.strokeStyle = frame;
  ctx.lineWidth = 2.1;
  ctx.stroke();
  ctx.save();
  openingPath(ctx, arch, x, z, w, h);
  ctx.clip();
  glass(f, x, z, w, h, o.glow ?? 0, o.stained);
  if (o.curtain && (o.glow ?? 0) > 0) {
    ctx.fillStyle = f.tone(o.curtain);
    ctx.beginPath();
    ctx.moveTo(x, z + h);
    ctx.lineTo(x + w * 0.4, z + h);
    ctx.quadraticCurveTo(x + w * 0.1, z + h * 0.6, x + w * 0.08, z + h * 0.3);
    ctx.lineTo(x, z + h * 0.3);
    ctx.moveTo(x + w, z + h);
    ctx.lineTo(x + w * 0.6, z + h);
    ctx.quadraticCurveTo(x + w * 0.9, z + h * 0.6, x + w * 0.92, z + h * 0.3);
    ctx.lineTo(x + w, z + h * 0.3);
    ctx.fill();
  }
  if (o.mullion) mullions(f, o.mullion, x, z, w, h, frame);
  if (o.closed && o.shutters) {
    planksPanel(f, x - 0.2, z - 0.2, w / 2 + 0.2, h + 0.4, o.shutters);
    planksPanel(f, x + w / 2, z - 0.2, w / 2 + 0.2, h + 0.4, o.shutters);
    ctx.fillStyle = rgba('#1d160c', 0.75);
    for (const sx of [x + w * 0.25, x + w * 0.75]) ctx.fillRect(sx - 0.4, z + h * 0.66, 0.8, 1.7);
  }
  ctx.restore();
  ctx.strokeStyle = rgba(INK, 0.8);
  ctx.lineWidth = 0.45;
  openingPath(ctx, arch, x, z, w, h);
  ctx.stroke();
  if (o.sill) {
    const c = f.tone(typeof o.sill === 'string' ? o.sill : '#b9b3a4');
    ctx.fillStyle = c;
    ctx.fillRect(x - 1.2, z - 1.7, w + 2.4, 1.6);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.5;
    ctx.strokeRect(x - 1.2, z - 1.7, w + 2.4, 1.6);
  }
  if (o.box) windowBox(f, x, z - (o.sill ? 1.4 : 0), w, o.box);
}

/* ------------------------------------------------------------------------------------ */
/* Doors                                                                                 */
/* ------------------------------------------------------------------------------------ */

export interface DoorOpts {
  arch?: Arch;
  color?: string;
  /** Colour of the surround. */
  frame?: string;
  leaves?: 1 | 2;
  hinges?: boolean;
  /** 0..1: the doorway stands open on a warm lit room. */
  lit?: number;
  window?: boolean;
  studs?: boolean;
  w?: number;
  h?: number;
  z?: number;
}

/** A plank door whose lower left corner is (x, z), with iron straps, a ring and optional glazing. */
export function doorAt(f: FaceCtx, x: number, w: number, h: number, o: DoorOpts = {}): void {
  const { ctx } = f;
  const arch = o.arch ?? 'rect';
  const z = o.z ?? 0;
  const wood = f.tone(o.color ?? '#7a4b2a');
  const t = shades(wood);
  openingPath(ctx, arch, x, z, w, h);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = f.tone(o.frame ?? '#8c8579');
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.save();
  openingPath(ctx, arch, x, z, w, h);
  ctx.clip();
  ctx.fillStyle = '#1d160c';
  ctx.fillRect(x, z, w, h);
  const lit = o.lit ?? 0;
  if (lit > 0) {
    ctx.fillStyle = linearGradient(ctx, x, z + h, x, z, [mix('#ffd37a', '#1d160c', 0.35 - lit * 0.3), mix('#e8892f', '#1d160c', 0.4 - lit * 0.3)]);
    ctx.fillRect(x, z, w, h);
  }
  const leaves = o.leaves ?? 1;
  const leafW = lit > 0 ? w * 0.26 : w / leaves;
  for (let i = 0; i < (lit > 0 ? 1 : leaves); i++) {
    const lx = x + i * leafW;
    ctx.fillStyle = linearGradient(ctx, lx, z + h, lx + leafW, z, [mix(wood, t.highlight, 0.15), mix(wood, t.deep, 0.18)]);
    ctx.fillRect(lx, z, leafW, h);
    ctx.strokeStyle = rgba(t.deep, 0.6);
    ctx.lineWidth = 0.45;
    ctx.beginPath();
    for (let px = lx + 1.5; px < lx + leafW - 0.3; px += 1.55) {
      ctx.moveTo(px, z);
      ctx.lineTo(px, z + h);
    }
    ctx.stroke();
    if (o.hinges !== false) {
      ctx.fillStyle = f.tone('#2e3138');
      for (const hz of [0.22, 0.7]) {
        const sz = z + h * hz;
        ctx.fillRect(lx, sz, leafW * 0.7, 0.9);
        ctx.beginPath();
        ctx.arc(lx + leafW * 0.7, sz + 0.45, 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (o.studs) {
      ctx.fillStyle = f.tone('#3a3d44');
      for (let sx = lx + 2; sx < lx + leafW - 1; sx += 2.6) for (let sz = z + 2; sz < z + h * 0.8; sz += 3.2) ctx.fillRect(sx, sz, 0.7, 0.7);
    }
    if (lit === 0) {
      ctx.strokeStyle = f.tone('#cdb15a');
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.arc(i === 0 && leaves === 2 ? lx + leafW - 1.4 : lx + leafW - 1.6, z + h * 0.42, 0.9, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  if (o.window && lit === 0) {
    const gw = w / leaves / 2.2;
    glass(f, x + w / (2 * leaves) - gw / 2, z + h * 0.62, gw, h * 0.2, 0);
  }
  ctx.restore();
  ctx.strokeStyle = rgba(INK, 0.85);
  ctx.lineWidth = 0.5;
  openingPath(ctx, arch, x, z, w, h);
  ctx.stroke();
  if (leaves === 2 && lit === 0) {
    ctx.fillStyle = rgba(INK, 0.8);
    ctx.fillRect(x + w / 2 - 0.25, z, 0.5, h * 0.9);
  }
}

/* ------------------------------------------------------------------------------------ */
/* Facade grid                                                                           */
/* ------------------------------------------------------------------------------------ */

export interface FacadeSpec {
  /** Target bay width; use the same value in the wall's timber frame so windows sit between the posts. */
  bay: number;
  storeys: number;
  /** Content of column `col` on floor `row` (0 = ground floor); `n` is the number of columns. */
  cell?: (row: number, col: number, n: number) => WinOpts | 'door' | null;
  win?: WinOpts;
  door?: DoorOpts;
  /** Column of the door on the ground floor (negative counts from the right). */
  doorCol?: number | 'mid';
  /** Window size relative to the bay width and the storey height. */
  ww?: number;
  wh?: number;
  /** Lift of the ground floor (stone plinth). */
  base?: number;
  /** Extra painting after the openings. */
  extra?: FaceSpec;
}

export const levels = (h: number, storeys: number): number[] => Array.from({ length: storeys - 1 }, (_v, i) => (h * (i + 1)) / storeys);

export function facade(s: FacadeSpec): FaceSpec {
  const base: FaceSpec = {
    paint: (f) => {
      const n = Math.max(1, Math.round(f.len / s.bay));
      const bw = f.len / n;
      const sh = f.h / s.storeys;
      const col = s.doorCol === 'mid' ? Math.floor(n / 2) : s.doorCol === undefined ? -999 : (s.doorCol + n) % n;
      for (let row = 0; row < s.storeys; row++) {
        for (let c = 0; c < n; c++) {
          const cell = s.cell ? s.cell(row, c, n) : row === 0 && c === col ? 'door' : (s.win ?? {});
          if (!cell) continue;
          const cx = (c + 0.5) * bw;
          if (cell === 'door') {
            const dw = Math.min(s.door?.w ?? 10, bw * 0.84);
            const dh = s.door?.h ?? Math.min(sh * 0.78, 18);
            doorAt(f, cx - dw / 2, dw, dh, { ...s.door, z: (s.door?.z ?? 0) + (s.base ?? 0) });
            continue;
          }
          const w = cell.w ?? Math.min(bw * (s.ww ?? 0.5), 13);
          const h = cell.h ?? sh * (s.wh ?? 0.46);
          windowAt(f, cx - w / 2, row * sh + sh * 0.3 + (row === 0 ? (s.base ?? 0) : 0) + (cell.dy ?? 0), w, h, { ...s.win, ...cell });
        }
      }
    },
  };
  return compose(base, s.extra);
}

/** The column of the door in a face of length `len`, for placing steps or awnings next to it. */
export const doorX = (len: number, bay: number, col: number | 'mid'): number => {
  const n = Math.max(1, Math.round(len / bay));
  const c = col === 'mid' ? Math.floor(n / 2) : (col + n) % n;
  return (c + 0.5) * (len / n);
};

/* ------------------------------------------------------------------------------------ */
/* Awnings, signs, lanterns, hanging goods                                               */
/* ------------------------------------------------------------------------------------ */

export interface AwningOpts {
  x0: number;
  x1: number;
  /** Height of the fixing on the wall. */
  z: number;
  depth?: number;
  drop?: number;
  colors?: readonly [string, string];
  /** Width of one stripe. */
  stripe?: number;
  poles?: boolean;
}

export function awning(f: FaceCtx, o: AwningOpts): void {
  const { ctx } = f;
  const depth = o.depth ?? 9;
  const drop = o.drop ?? 6;
  const [c0, c1] = o.colors ?? ['#c8493b', '#f1e6cf'];
  const n = Math.max(2, Math.round((o.x1 - o.x0) / (o.stripe ?? 5)));
  const sw = (o.x1 - o.x0) / n;
  shape(ctx, [f.pt(o.x0, o.z, 0), f.pt(o.x1, o.z, 0), f.pt(o.x1, o.z - drop * 1.5, 0), f.pt(o.x0, o.z - drop * 1.5, 0)], { fill: rgba('#1d160c', 0.28) });
  if (o.poles !== false) {
    for (const x of [o.x0 + 0.6, o.x1 - 0.6]) {
      const top = f.pt(x, o.z - drop, depth);
      const foot = f.pt(x, 0, depth);
      shape(ctx, [top, foot], { stroke: INK, width: 2, closed: false });
      shape(ctx, [top, foot], { stroke: f.tone('#8a6a45'), width: 1, closed: false });
    }
  }
  for (let i = 0; i < n; i++) {
    const a = o.x0 + i * sw;
    const b = a + sw;
    const color = f.tone(i % 2 ? c1 : c0);
    const quad = [f.pt(a, o.z, 0), f.pt(b, o.z, 0), f.pt(b, o.z - drop, depth), f.pt(a, o.z - drop, depth)];
    const p0 = quad[0]!;
    const p3 = quad[3]!;
    shape(ctx, quad, { fill: linearGradient(ctx, p0[0], p0[1], p3[0], p3[1], [darken(color, 0.1), lighten(color, 0.04)]), stroke: INK, width: 0.7 });
    const e0 = f.pt(a, o.z - drop, depth);
    const e1 = f.pt(b, o.z - drop, depth);
    const mid: Vec2 = [(e0[0] + e1[0]) / 2, (e0[1] + e1[1]) / 2 + 2.6];
    ctx.beginPath();
    ctx.moveTo(e0[0], e0[1]);
    ctx.quadraticCurveTo(mid[0], mid[1] + 1.3, e1[0], e1[1]);
    ctx.closePath();
    ctx.fillStyle = darken(color, 0.06);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.6;
    ctx.stroke();
  }
}

export type BoardShape = 'rect' | 'round' | 'shield' | 'arch';

export interface SignOpts {
  icon: IconKind;
  board?: BoardShape;
  color?: string;
  rim?: string;
  /** Length of the iron arm. */
  arm?: number;
  /** Height of the board. */
  size?: number;
  /** Chain length. */
  chain?: number;
}

function boardPath(ctx: Ctx2D, shapeKind: BoardShape, w: number, h: number): void {
  ctx.beginPath();
  if (shapeKind === 'round') {
    ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  } else if (shapeKind === 'shield') {
    ctx.moveTo(0, h);
    ctx.lineTo(w, h);
    ctx.lineTo(w, h * 0.42);
    ctx.quadraticCurveTo(w * 0.9, h * 0.1, w / 2, 0);
    ctx.quadraticCurveTo(w * 0.1, h * 0.1, 0, h * 0.42);
    ctx.closePath();
  } else if (shapeKind === 'arch') {
    ctx.moveTo(0, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w, h * 0.7);
    ctx.ellipse(w / 2, h * 0.7, w / 2, h * 0.3, 0, 0, Math.PI, false);
    ctx.closePath();
  } else {
    ctx.rect(0, 0, w, h);
  }
}

/** A sign board standing out from the wall on an iron arm, drawn in the plane perpendicular to the wall. */
export function hangingSign(f: FaceCtx, x: number, z: number, o: SignOpts): void {
  const { ctx } = f;
  const arm = o.arm ?? 17;
  const bh = o.size ?? 11;
  const bw = arm - 4;
  const chain = o.chain ?? 3;
  const kind = o.board ?? 'rect';
  const w0 = f.pt(x, z, 0);
  const tip = f.pt(x, z, arm);
  const brace = f.pt(x, z - 6, 0);
  shape(ctx, [brace, f.pt(x, z - 0.8, arm * 0.62)], { stroke: INK, width: 2, closed: false });
  shape(ctx, [brace, f.pt(x, z - 0.8, arm * 0.62)], { stroke: '#4a4f58', width: 0.9, closed: false });
  shape(ctx, [w0, tip], { stroke: INK, width: 2.4, closed: false });
  shape(ctx, [w0, tip], { stroke: '#5a606a', width: 1.2, closed: false });
  shape(ctx, [tip, f.pt(x, z - 2.4, arm)], { stroke: INK, width: 2, closed: false });
  const o0 = f.pt(x, z - chain - bh, 2.2);
  const corners = [f.pt(x, z - chain, 2.2), f.pt(x, z - chain, 2.2 + bw)];
  const hooks = [f.pt(x, z, 2.2), f.pt(x, z, 2.2 + bw)];
  for (let i = 0; i < 2; i++) shape(ctx, [hooks[i]!, corners[i]!], { stroke: INK, width: 1, closed: false, dash: [1.2, 0.8] });
  ctx.save();
  ctx.transform(f.out[0], f.out[1], 0, -1, o0[0], o0[1]);
  const board = f.tone(o.color ?? '#e7d29b');
  boardPath(ctx, kind, bw, bh);
  ctx.fillStyle = linearGradient(ctx, 0, bh, bw, 0, [lighten(board, 0.06), darken(board, 0.08)]);
  ctx.fill();
  ctx.strokeStyle = f.tone(o.rim ?? '#5a3d26');
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.6;
  boardPath(ctx, kind, bw + 0.6, bh + 0.6);
  ctx.save();
  ctx.translate(-0.3, -0.3);
  ctx.stroke();
  ctx.restore();
  ctx.translate(bw / 2, bh * (kind === 'arch' ? 0.55 : 0.5));
  drawIcon(ctx, o.icon, Math.min(bw, bh) * 0.74);
  ctx.restore();
}

/** A cloth banner hanging flat on the wall: a pennant tail at the bottom and an optional icon. */
export function bannerAt(f: FaceCtx, x: number, z: number, w: number, h: number, color: string, trim: string, icon?: IconKind): void {
  const { ctx } = f;
  const c = f.tone(color);
  ctx.beginPath();
  ctx.moveTo(x, z + h);
  ctx.lineTo(x + w, z + h);
  ctx.lineTo(x + w, z + h * 0.18);
  ctx.lineTo(x + w / 2, z);
  ctx.lineTo(x, z + h * 0.18);
  ctx.closePath();
  ctx.fillStyle = linearGradient(ctx, x, z + h, x + w, z, [lighten(c, 0.05), darken(c, 0.1)]);
  ctx.fill();
  ctx.strokeStyle = f.tone(trim);
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.5;
  ctx.stroke();
  ctx.fillStyle = f.tone('#5a3d26');
  ctx.fillRect(x - 1, z + h, w + 2, 1.1);
  if (icon) {
    ctx.save();
    ctx.translate(x + w / 2, z + h * 0.52);
    drawIcon(ctx, icon, Math.min(w * 0.6, h * 0.34));
    ctx.restore();
  }
}

/** A small lantern with a glow, in screen space. */
export function lanternAt(ctx: Ctx2D, x: number, y: number, s = 1, glow = 1): void {
  ctx.fillStyle = radialGradient(ctx, x, y + 2.2 * s, 0, 8 * s, [rgba('#ffd27a', 0.5 * glow), rgba('#ffd27a', 0)]);
  ctx.fillRect(x - 8 * s, y - 6 * s, 16 * s, 16 * s);
  shape(ctx, [[x, y - 3.6 * s], [x, y - 1.2 * s]], { stroke: INK, width: 0.8, closed: false });
  shape(ctx, [[x - 2 * s, y - 1.2 * s], [x, y - 3 * s], [x + 2 * s, y - 1.2 * s]], { fill: '#3a3d44', stroke: INK, width: 0.6 });
  shape(ctx, [[x - 1.7 * s, y - 1.2 * s], [x + 1.7 * s, y - 1.2 * s], [x + 1.7 * s, y + 3 * s], [x - 1.7 * s, y + 3 * s]], { fill: mix('#ffe08a', '#f08a32', glow < 1 ? 0.6 : 0.3), stroke: INK, width: 0.6 });
  shape(ctx, [[x - 2 * s, y + 3 * s], [x + 2 * s, y + 3 * s], [x + 1.4 * s, y + 4 * s], [x - 1.4 * s, y + 4 * s]], { fill: '#3a3d44', stroke: INK, width: 0.5 });
}

export type Dangle = 'herbs' | 'garlic' | 'peppers' | 'ham' | 'sausage' | 'onion';

/** Things hanging from a line along the wall, in screen space (under the eaves, on a beam). */
export function hanging(f: FaceCtx, x0: number, x1: number, z: number, kind: Dangle, step = 3.4): void {
  const { ctx, rand } = f;
  const n = Math.max(1, Math.floor((x1 - x0) / step));
  const [a0, a1] = [f.pt(x0, z, 1.2), f.pt(x1, z, 1.2)];
  shape(ctx, [a0, a1], { stroke: INK, width: 1.4, closed: false });
  shape(ctx, [a0, a1], { stroke: f.tone('#7a5632'), width: 0.7, closed: false });
  for (let i = 0; i < n; i++) {
    const [px, py] = f.pt(x0 + (i + 0.5) * ((x1 - x0) / n), z, 1.6);
    const len = rand.range(4, 6.5);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.5;
    if (kind === 'herbs') {
      const col = rand.pick(['#5d9a4a', '#7fae52', '#8a6aa8', '#c9b24a']);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - 0.6, py + len);
      ctx.strokeStyle = '#5a4a2a';
      ctx.stroke();
      for (let k = 0; k < 5; k++) {
        ctx.fillStyle = f.tone(col);
        ctx.beginPath();
        ctx.ellipse(px - 0.3 + rand.range(-1.3, 1.3), py + 1.6 + k * (len / 5.5), 1.15, 0.85, rand.range(-0.8, 0.8), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (kind === 'ham' || kind === 'sausage') {
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px, py + 1.4);
      ctx.stroke();
      ctx.fillStyle = f.tone(kind === 'ham' ? '#c0605a' : '#9a4a3c');
      ctx.beginPath();
      ctx.ellipse(px, py + 1.4 + (kind === 'ham' ? 2.6 : 3.2), kind === 'ham' ? 2.2 : 1.2, kind === 'ham' ? 2.9 : 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      const col = kind === 'garlic' ? '#efe8d4' : kind === 'peppers' ? '#c8402f' : '#b9803c';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px, py + len);
      ctx.strokeStyle = '#5a4a2a';
      ctx.stroke();
      for (let k = 0; k < 3; k++) {
        ctx.fillStyle = f.tone(col);
        ctx.beginPath();
        ctx.arc(px + (k % 2 ? 0.9 : -0.9), py + 1.4 + k * 1.7, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

/* ------------------------------------------------------------------------------------ */
/* Balconies and open bays                                                               */
/* ------------------------------------------------------------------------------------ */

export interface BalconyOpts {
  depth?: number;
  color?: string;
  /** Height of the railing. */
  rail?: number;
}

/** A balcony with a railing standing out from the wall, in screen space. */
export function balcony(f: FaceCtx, x0: number, x1: number, z: number, o: BalconyOpts = {}): void {
  const { ctx } = f;
  const depth = o.depth ?? 8;
  const rail = o.rail ?? 6;
  const wood = f.tone(o.color ?? '#7a5636');
  const stroke = (pts: Vec2[], color: string, width: number): void => shape(ctx, pts, { stroke: color, width, closed: false });
  for (const x of [x0 + 1.4, x1 - 1.4]) {
    stroke([f.pt(x, z - 5.6, 0), f.pt(x, z - 0.6, depth * 0.85)], INK, 1.7);
    stroke([f.pt(x, z - 5.6, 0), f.pt(x, z - 0.6, depth * 0.85)], darken(wood, 0.1), 0.8);
  }
  shape(ctx, [f.pt(x0, z, depth), f.pt(x1, z, depth), f.pt(x1, z - 1.6, depth), f.pt(x0, z - 1.6, depth)], { fill: darken(wood, 0.22), stroke: INK, width: 0.6 });
  shape(ctx, [f.pt(x0, z, 0), f.pt(x1, z, 0), f.pt(x1, z, depth), f.pt(x0, z, depth)], { fill: lighten(wood, 0.05), stroke: INK, width: 0.7 });
  const post = (x: number, d: number): void => {
    stroke([f.pt(x, z, d), f.pt(x, z + rail, d)], INK, 1.5);
    stroke([f.pt(x, z, d), f.pt(x, z + rail, d)], wood, 0.7);
  };
  for (const x of [x0 + 0.7, x1 - 0.7]) for (let d = 0.8; d < depth - 1; d += 2.6) post(x, d);
  for (let x = x0 + 0.7; x < x1 - 0.6; x += 2.6) post(x, depth - 0.7);
  post(x1 - 0.7, depth - 0.7);
  const top = [f.pt(x0 + 0.7, z + rail, 0.8), f.pt(x0 + 0.7, z + rail, depth - 0.7), f.pt(x1 - 0.7, z + rail, depth - 0.7), f.pt(x1 - 0.7, z + rail, 0.8)];
  stroke(top, INK, 2);
  stroke(top, lighten(wood, 0.08), 1);
}

export interface BayOpts {
  z0?: number;
  /** Colour of the posts and the header beam. */
  post?: string;
  /** 0..1: the glow of a fire or lamps inside. */
  glow?: number;
}

/** An opening in a wall with a dark interior, posts and a header, in the wall's frame. */
export function openBay(f: FaceCtx, x0: number, x1: number, z1: number, o: BayOpts = {}): void {
  const { ctx } = f;
  const z0 = o.z0 ?? 0;
  const glow = o.glow ?? 0;
  const wood = f.tone(o.post ?? '#6a4a2e');
  ctx.fillStyle = linearGradient(ctx, 0, z1, 0, z0, [mix('#1d160c', '#4a3a2a', glow * 0.3), mix('#2c2118', '#6a3d1e', glow)]);
  ctx.fillRect(x0, z0, x1 - x0, z1 - z0);
  if (glow > 0) {
    ctx.fillStyle = radialGradient(ctx, (x0 + x1) / 2, z0 + 2, 0, (x1 - x0) * 0.6, [rgba('#ffb04a', 0.7 * glow), rgba('#ffb04a', 0)]);
    ctx.fillRect(x0, z0, x1 - x0, z1 - z0);
  }
  ctx.strokeStyle = rgba('#000000', 0.35);
  ctx.lineWidth = 0.4;
  ctx.beginPath();
  for (let x = x0 + 2.4; x < x1; x += 2.4) {
    ctx.moveTo(x, z0);
    ctx.lineTo(x, z1);
  }
  ctx.stroke();
  ctx.fillStyle = wood;
  ctx.fillRect(x0 - 0.4, z0, 1.9, z1 - z0);
  ctx.fillRect(x1 - 1.5, z0, 1.9, z1 - z0);
  ctx.fillRect(x0 - 0.4, z1 - 1.9, x1 - x0 + 0.8, 1.9);
  ctx.fillStyle = rgba('#fff1c8', 0.2);
  ctx.fillRect(x0 - 0.4, z1 - 0.5, x1 - x0 + 0.8, 0.5);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.6;
  ctx.strokeRect(x0 - 0.4, z0, x1 - x0 + 0.8, z1 - z0);
}

/* ------------------------------------------------------------------------------------ */
/* Steps                                                                                 */
/* ------------------------------------------------------------------------------------ */

/** Steps leading up to a door at local position `x` of a face. They stand in front of `vol`. */
export function stoop(site: Site, vol: Box, face: 'left' | 'right', x: number, w: number, depth: number, n = 3, wall: WallSpec = { kind: 'stone', color: '#b3ad9f', bay: 7 }, riser = 1.7): void {
  const { ctx, iso, rand } = site;
  const box = (d: number): Box => (face === 'right' ? { u: vol.u + x, v: vol.v - d, a: w, b: d } : { u: vol.u - d, v: vol.v + vol.b - x - w, a: d, b: w });
  site.add(box(depth), n * riser, () => {
    for (let i = 0; i < n; i++) paintSolid(ctx, iso, rand, box((depth * (n - i)) / n), 0, (i + 1) * riser, wall, lighten(wall.color, 0.14));
  });
}
