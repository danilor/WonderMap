import { softBlob } from '../../kit/draw';
import type { Vec2 } from '../../kit/types';
import { addBurntGround } from '../../parts/burnt-ground';
import { drawClawMarks } from '../../parts/claw-marks';
import { drawHoard } from '../../parts/dragon-hoard';
import { DRAGON_SKINS } from '../../parts/dragon-skin';
import { drawSleepingDragon } from '../../parts/dragon-sleeper';
import { SOOT, drawLairCrag, sootTongue } from '../../parts/lair-crag';
import { drawDragonSkull, drawRibcage } from '../../parts/nature-bones';
import { INK } from '../../parts/nature-common';
import { LAVA, SMOKE, drawLavaRiver, drawPlume } from '../../parts/relief-fire';
import { addRuinWall, addTower } from '../../parts/settle-castle';
import { K, STONE } from '../../parts/settle-geom';
import type { Stage } from '../../parts/settle-geom';
import { landmark } from '../../parts/settle-land';
import { addRocks, addRubble } from '../../parts/settle-props';
import { addEmbers } from '../../parts/settle-ruin';
import { drawBreach, drawBrokenCrown } from '../../parts/tower-damage';
import { drawDeadTree } from '../../parts/tree';

/** Dragon's Lair: four ways to tell the traveller that something large, hot and fond of gold lives here. */

/** Painting order of the screen-space pieces (larger = farther away, as in the isometric scenes). */
const FAR = 10;
const MID = 0;
const NEAR = -10;
const SKY = -1e6;
const GROUND = 1e6;

const ROCK = { tan: '#8f7860', umber: '#8a5f4a' } as const;
const EMBER = '#d9962f';
const CHARRED_BARK = '#3a3029';
const CHARRED_LEAF = '#2c2420';
const FIRELIGHT = '#ff8a2a';

/** Isometric ground coordinates of a point of the sprite, so that scenery can be placed by where it appears. */
function ground(st: Stage, x: number, y: number): Vec2 {
  const [ox, oy] = st.iso(0, 0);
  const across = (x - ox) / K;
  const depth = 2 * (oy - y);
  return [(depth + across) / 2, (depth - across) / 2];
}

const PLUME = { drift: 6, r0: 1.9, r1: 3.8, puffs: 4, lw: 0.8 } as const;

interface PlumeSpec {
  x: number;
  y: number;
  rise: number;
  /** Strength of the lava light under the smoke. */
  glow?: number;
}

/** A thin column of ash-grey smoke that is painted over everything else. */
function plume(st: Stage, p: PlumeSpec): void {
  const { ctx, rand, scene } = st;
  scene.add(SKY, () => {
    drawPlume(ctx, rand, { x: p.x, y: p.y, rise: p.rise, drift: PLUME.drift, r0: PLUME.r0, r1: PLUME.r1, puffs: PLUME.puffs, tones: SMOKE.ash, lw: PLUME.lw, underglow: p.glow });
  });
}

/* ------------------------------------------------------------------------------------ */
/* Scorched crag                                                                         */
/* ------------------------------------------------------------------------------------ */

function den(st: Stage): void {
  const { ctx, rand, scene } = st;
  addBurntGround(st, 66, 90, 58, 15);
  scene.add(FAR, () => {
    drawLairCrag(ctx, rand, {
      cx: 62,
      baseY: 82,
      w: 96,
      h: 64,
      rock: ROCK.tan,
      ledges: 2,
      mouth: { at: -0.15, w: 30, h: 27, glow: EMBER },
      soot: 4,
      claws: 1,
    });
  });
  scene.add(MID, () => drawRibcage(ctx, { x: 14, y: 91, len: 22, h: 12, ribs: 4, rand }));
  scene.add(NEAR + 1, () => drawHoard(ctx, rand, { x: 56, y: 93, w: 42, h: 16, heirlooms: ['crown'], spill: 4 }));
  scene.add(NEAR, () => drawDragonSkull(ctx, { x: 82, y: 82, s: 0.55 }));
  plume(st, { x: 68, y: 24, rise: 12 });
}

/* ------------------------------------------------------------------------------------ */
/* Volcanic lair                                                                         */
/* ------------------------------------------------------------------------------------ */

const STREAM: readonly Vec2[] = [[66, 84], [68, 91], [63, 97], [53, 100], [42, 102]];
const STREAM_WIDTHS = [6, 6, 7, 8, 9];

function volcano(st: Stage): void {
  const { ctx, rand, scene } = st;
  addBurntGround(st, 66, 95, 54, 13);
  scene.add(FAR, () => {
    drawLairCrag(ctx, rand, {
      cx: 64,
      baseY: 88,
      w: 64,
      h: 68,
      rock: STONE.basalt,
      boxy: 3.8,
      ledges: 3,
      mouth: { at: 0.05, w: 24, h: 26, glow: LAVA.hot, eyes: LAVA.core, arch: 0.9 },
      soot: 3,
      cracks: 5,
      claws: 1,
    });
  });
  scene.add(MID, () => drawLavaRiver(ctx, rand, STREAM, STREAM_WIDTHS));
  for (const [x, y] of [[22, 92], [110, 96]] as const) {
    scene.add(MID, () => drawDeadTree(ctx, { cx: x, baseY: y, w: 13, h: 22, leaf: CHARRED_LEAF, trunk: CHARRED_BARK, ink: INK, rand }));
  }
  scene.add(NEAR, () => drawRibcage(ctx, { x: 82, y: 101, len: 20, h: 10, ribs: 4, rand }));
  const [eu, ev] = ground(st, 46, 103);
  addEmbers(st, eu, ev, 6, 7);
  plume(st, { x: 66, y: 25, rise: 10, glow: 0.7 });
}

/* ------------------------------------------------------------------------------------ */
/* Ruined keep                                                                           */
/* ------------------------------------------------------------------------------------ */

const KEEP = { x: 70, y: 88, r: 16, h: 54, rise: 13 } as const;
const KEEP_WALL = { reach: 26, h: 24, t: 4.2, ends: [24, 8] } as const;
const BREACH = { dx: 5, sill: 22, w: 12, h: 16 } as const;
/** Soot reaches up the tower from the breach to this far below the broken rim. */
const SOOT_GAP = 4;
const SOOT_STAIN = 0.4;
const KEEP_CLAWS = { dx: -9, rise: 17, length: 14, angle: 1.1 } as const;
/** Paints right after the tower, which `addTower` sorts at u + v - 4.5. */
const AFTER_TOWER = -4.5 - 0.01;

/** What the dragon did to the tower: broken crown, a hole burst through the wall, soot above it and claw scars. */
function wreckTower(st: Stage, u: number, v: number): void {
  const { ctx, rand, scene } = st;
  const [cx, cy] = st.iso(u, v);
  const top = cy - KEEP.h;
  const hole = { x: cx + BREACH.dx, y: cy - BREACH.sill };
  const reach = hole.y - BREACH.h - top - SOOT_GAP;
  scene.add(u + v + AFTER_TOWER, () => {
    drawBrokenCrown(ctx, rand, { cx, cy, r: KEEP.r, h: KEEP.h, rise: KEEP.rise, stone: STONE.gray });
    ctx.save();
    ctx.beginPath();
    ctx.rect(cx - KEEP.r + 1, top + SOOT_GAP, KEEP.r * 2 - 2, KEEP.h - SOOT_GAP);
    ctx.clip();
    drawClawMarks(ctx, { x: cx + KEEP_CLAWS.dx, y: cy - KEEP_CLAWS.rise, length: KEEP_CLAWS.length, angle: KEEP_CLAWS.angle });
    softBlob(ctx, hole.x, hole.y - BREACH.h * 0.8, BREACH.w * 0.95, BREACH.h * 0.95, SOOT, SOOT_STAIN);
    for (const across of [-0.32, 0.04, 0.34]) sootTongue(ctx, hole.x + across * BREACH.w, hole.y - BREACH.h, reach, BREACH.w * 0.24);
    ctx.restore();
    drawBreach(ctx, rand, { x: hole.x, y: hole.y, w: BREACH.w, h: BREACH.h, stone: STONE.gray, glow: FIRELIGHT });
  });
}

function keep(st: Stage): void {
  const { ctx, rand, scene } = st;
  const [u, v] = ground(st, KEEP.x, KEEP.y);
  addBurntGround(st, 66, 96, 56, 14);
  addRuinWall(st, { p: [u, v], q: [u - KEEP_WALL.reach, v + KEEP_WALL.reach], h: KEEP_WALL.h, t: KEEP_WALL.t, stone: STONE.gray, broken: 0.85, ends: [...KEEP_WALL.ends] });
  addTower(st, { u, v, r: KEEP.r, h: KEEP.h, stone: STONE.gray, top: 'broken', slits: 1 });
  wreckTower(st, u, v);
  const [ru, rv] = ground(st, 94, 92);
  addRubble(st, ru, rv, 7, 5, STONE.gray);
  const [ku, kv] = ground(st, 28, 91);
  addRocks(st, ku, kv, 3, 4, '#6f6a62');
  scene.add(NEAR + 1, () => drawHoard(ctx, rand, { x: 60, y: 101, w: 44, h: 16, heirlooms: ['chalice'], spill: 5 }));
  scene.add(NEAR, () => drawDragonSkull(ctx, { x: 96, y: 90, s: 0.5 }));
  scene.add(GROUND - 1, () => drawClawMarks(ctx, { x: 14, y: 100, length: 16, angle: 0.12 }));
  plume(st, { x: 66, y: 30, rise: 12 });
}

/* ------------------------------------------------------------------------------------ */
/* Sleeping dragon                                                                       */
/* ------------------------------------------------------------------------------------ */

function sleeper(st: Stage): void {
  const { ctx, rand, scene } = st;
  addBurntGround(st, 66, 94, 58, 15);
  scene.add(FAR, () => {
    drawLairCrag(ctx, rand, {
      cx: 66,
      baseY: 76,
      w: 104,
      h: 52,
      rock: ROCK.umber,
      ledges: 2,
      mouth: { at: 0, w: 52, h: 38, glow: EMBER },
      soot: 3,
    });
  });
  scene.add(MID, () => drawHoard(ctx, rand, { x: 66, y: 94, w: 86, h: 22, heirlooms: ['gems'], spill: 6 }));
  scene.add(NEAR, () => drawSleepingDragon(ctx, [66, 84], { skin: DRAGON_SKINS.red, horns: 'swept', tail: 'arrow' }));
}

export default landmark({
  id: 'landmark.dragon-lair',
  name: "Dragon's Lair",
  size: [132, 112],
  base: 0.86,
  order: 140,
  tags: ['dragon', 'lair', 'den', 'cave', 'hoard', 'treasure', 'scorched', 'bones', 'landmark'],
  builders: [den, volcano, keep, sleeper],
});
