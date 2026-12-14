import { rgba } from '../kit/colors';
import { line, linearGradient } from '../kit/draw';
import { TAU } from '../kit/math';
import type { Ctx2D } from '../kit/types';
import { addBox } from './settle-castle';
import { INK, archWindow, inFace, leftFace, rightFace } from './settle-geom';
import type { Face, Stage } from './settle-geom';

const DEFAULT_STONE = '#cfc7b3';
const DEFAULT_ROOF = '#67707e';
const NAVE_LENGTH = 20;
const NAVE_WIDTH = 11;
const NAVE_HEIGHT = 8.5;
const NAVE_ROOF = 6;
const ROOF_OVERHANG = 1.4;
const TOWER_SIZE = 7;
const TOWER_HEIGHT = 23;
const TOWER_ROOF = 11;
const TOWER_OVERHANG = 1.5;
const TOWER_ROW = 3.6;
/** The belfry openings sit this far below the tower's cornice. */
const BELFRY_DROP = 8;
const BELFRY_WIDTH = 2.4;
const BELFRY_HEIGHT = 4.8;
/** Decals are painted just after the box they sit on, which has the same depth. */
const DECAL_LIFT = 0.02;
const DOOR_WIDTH = 4.6;
const DOOR_HEIGHT = 7.2;
const WINDOW_WIDTH = 2.5;
const WINDOW_HEIGHT = 5.2;
const WINDOW_SILL = 2.6;
const DARK_GLASS = '#3b4552';
const ROSE_RADIUS = 1.5;
const ROSE_AT = 0.36;
const CROSS_HEIGHT = 5;
const CROSS_ARM = 1.5;
const CROSS_ARM_AT = 0.65;
const CROSS_WIDTH = 1.2;
const SIDE_WINDOWS = [0.22, 0.5, 0.78] as const;
const DOOR_WOOD = ['#5a3d22', '#7e5932'] as const;

export interface ChapelOpts {
  /** Nave length (along the ridge), width and wall height. */
  a?: number;
  b?: number;
  h?: number;
  stone?: string;
  roof?: string;
  /** A steeple at the far end of the nave. Default true. */
  tower?: boolean;
}

/** A plank door under a round arch, drawn on a wall face. */
function drawDoor(ctx: Ctx2D, f: Face, s: number, w: number, h: number): void {
  inFace(ctx, f, () => {
    const arch = (): void => {
      ctx.beginPath();
      ctx.moveTo(s - w / 2, 0);
      ctx.lineTo(s - w / 2, h - w / 2);
      ctx.arc(s, h - w / 2, w / 2, Math.PI, 0, false);
      ctx.lineTo(s + w / 2, 0);
      ctx.closePath();
    };
    ctx.save();
    arch();
    ctx.fillStyle = linearGradient(ctx, 0, 0, 0, h, DOOR_WOOD);
    ctx.fill();
    ctx.clip();
    ctx.strokeStyle = rgba('#2b2118', 0.55);
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    for (let x = s - w / 2 + w / 4; x < s + w / 2; x += w / 4) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    ctx.stroke();
    ctx.fillStyle = '#2b2118';
    for (const z of [h * 0.28, h * 0.62]) ctx.fillRect(s - w / 2, z, w, 0.7);
    ctx.restore();
    arch();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    ctx.stroke();
  });
}

function drawRose(ctx: Ctx2D, f: Face, s: number, z: number, r: number): void {
  inFace(ctx, f, () => {
    ctx.beginPath();
    ctx.arc(s, z, r, 0, TAU);
    ctx.fillStyle = DARK_GLASS;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.strokeStyle = rgba('#cfc7b3', 0.6);
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(s - r, z);
    ctx.lineTo(s + r, z);
    ctx.moveTo(s, z - r);
    ctx.lineTo(s, z + r);
    ctx.stroke();
  });
}

/** A small stone chapel: a gabled nave with its door towards the viewer's left and a steeple behind it. */
export function addChapel(st: Stage, u: number, v: number, o: ChapelOpts = {}): void {
  const { ctx, iso, scene } = st;
  const a = o.a ?? NAVE_LENGTH;
  const b = o.b ?? NAVE_WIDTH;
  const h = o.h ?? NAVE_HEIGHT;
  const stone = o.stone ?? DEFAULT_STONE;
  const roof = o.roof ?? DEFAULT_ROOF;
  const depth = u + v + (a + b) / 2;

  if (o.tower !== false) {
    const tu = u + a - TOWER_SIZE + TOWER_OVERHANG;
    const tv = v + (b - TOWER_SIZE) / 2;
    addBox(st, { u: tu, v: tv, a: TOWER_SIZE, b: TOWER_SIZE, h: TOWER_HEIGHT, stone, roof: { kind: 'pyramid', color: roof, h: TOWER_ROOF, over: 1 }, windows: false, row: TOWER_ROW });
    scene.add(tu + tv + TOWER_SIZE - DECAL_LIFT, () => {
      const z = TOWER_HEIGHT - BELFRY_DROP;
      archWindow(ctx, leftFace(iso, tu, tv, TOWER_SIZE), TOWER_SIZE / 2, z, BELFRY_WIDTH, BELFRY_HEIGHT, { glow: DARK_GLASS });
      archWindow(ctx, rightFace(iso, tu, tv), TOWER_SIZE / 2, z, BELFRY_WIDTH, BELFRY_HEIGHT, { glow: DARK_GLASS });
      const [x, y] = iso(tu + TOWER_SIZE / 2, tv + TOWER_SIZE / 2, TOWER_HEIGHT + TOWER_ROOF);
      line(ctx, [[x, y], [x, y - CROSS_HEIGHT]], INK, CROSS_WIDTH);
      line(ctx, [[x - CROSS_ARM, y - CROSS_HEIGHT * CROSS_ARM_AT], [x + CROSS_ARM, y - CROSS_HEIGHT * CROSS_ARM_AT]], INK, CROSS_WIDTH);
    });
  }

  addBox(st, { u, v, a, b, h, stone, roof: { kind: 'gable', color: roof, h: NAVE_ROOF, ridge: 'u', over: ROOF_OVERHANG }, windows: false });
  scene.add(depth - DECAL_LIFT, () => {
    const front = leftFace(iso, u, v, b);
    drawDoor(ctx, front, b / 2, DOOR_WIDTH, DOOR_HEIGHT);
    drawRose(ctx, front, b / 2, h + NAVE_ROOF * ROSE_AT, ROSE_RADIUS);
    const side = rightFace(iso, u, v);
    for (const k of SIDE_WINDOWS) archWindow(ctx, side, a * k, WINDOW_SILL, WINDOW_WIDTH, WINDOW_HEIGHT, { glow: DARK_GLASS });
  });
}
