import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { blossom, crownFit, drift, footGrass, fruit, groundSnow, paintCrown, pointOn, treeShadow, type LeafPalette } from './town-garden';
import { drawTrunk, growLimbs, insideLobes, knothole, paintLimbs, snowLimbs, type Limb, type TrunkSpec } from './town-garden-trunk';
import type { Lobe } from './nature-common';

/** What a tree carries besides its leaves, and how much of the crown is in leaf. */
export interface TreeLook {
  leaf: LeafPalette;
  /** 1 = full crown, below 0.8 = thin crown with the limbs showing, 0 = bare. */
  leaves: number;
  snow?: boolean;
  blossom?: { petals: readonly string[]; count: number; r?: number };
  fruit?: { color: string; alt?: string; count: number; r?: number; fallen?: number };
  /** Petals or leaves in the air around the crown. */
  fall?: { colors: readonly string[]; count: number };
  /** Petals or leaves lying under the tree. */
  litter?: { colors: readonly string[]; count: number };
}

export interface BroadleafPlan {
  x: number;
  baseY: number;
  /** Lobes of the full crown; a thin crown grows its leaf clusters inside them. */
  lobes: Lobe[];
  /** Typical lobe radius. */
  size: number;
  trunk: Omit<TrunkSpec, 'rand' | 'x' | 'baseY' | 'inkW'>;
  look: TreeLook;
  /** Half width of the cast shadow. */
  shadow: number;
  /** Main limbs shown under a leafy crown. */
  limbs?: number;
  /** How widely the limbs fan out (radians). */
  fan?: number;
  knot?: boolean;
  inkW?: number;
}

function skeleton(rand: Rng, plan: BroadleafPlan, spine: readonly Vec2[], depth: number): Limb[] {
  const box = crownFit(plan.lobes);
  const inside = insideLobes(plan.lobes, 1.02);
  const count = plan.limbs ?? 4;
  const bare = plan.look.leaves <= 0;
  const out: Limb[] = [];
  for (let i = 0; i < count; i++) {
    const fan = count === 1 ? 0 : i / (count - 1) - 0.5;
    // Outer limbs leave the trunk lower down, so the fork is not a single point.
    const idx = Math.round((spine.length - 1) * (1 - 0.2 * Math.abs(fan) * 2 * rand.range(0.6, 1)));
    out.push(
      ...growLimbs({
        rand,
        from: spine[idx]!,
        angle: -Math.PI / 2 + fan * (plan.fan ?? 1.7) + rand.range(-0.12, 0.12),
        length: box.ry * 0.78,
        width: plan.trunk.w1 * (bare ? 0.82 : 0.6),
        depth,
        kids: 2,
        spread: 0.7,
        shrink: 0.78,
        lift: 0.3,
        inside,
      }),
    );
  }
  return out;
}

/** Leaf clusters on the ends of the outer limbs: a thin crown that lets the branches show through. */
function clusters(rand: Rng, limbs: readonly Limb[], plan: BroadleafPlan): Lobe[] {
  const box = crownFit(plan.lobes);
  const outer = Math.max(...limbs.map((l) => l.level)) - 1;
  const out: Lobe[] = [];
  for (const l of limbs) {
    if (l.level < outer || !rand.chance(0.35 + 0.65 * plan.look.leaves)) continue;
    const tip = l.pts[l.pts.length - 1]!;
    const r = plan.size * rand.range(0.62, 0.9);
    // Pulled towards the middle so the cluster does not stick out of the crown's outline.
    const pull = (r * 0.4) / (Math.hypot(box.x - tip[0], box.y - tip[1]) || 1);
    out.push({ x: tip[0] + (box.x - tip[0]) * pull, y: tip[1] + (box.y - tip[1]) * pull, rx: r, ry: r * 0.9 });
  }
  return out;
}

function decorate(ctx: Ctx2D, rand: Rng, plan: BroadleafPlan, kept: readonly Lobe[]): void {
  const { look } = plan;
  const box = crownFit(plan.lobes);
  if (look.fruit && kept.length > 0) {
    const f = look.fruit;
    for (let i = 0; i < f.count; i++) {
      const [x, y] = pointOn(rand, kept, 0.8);
      fruit(ctx, x, y, f.r ?? 2.6, f.alt && rand.chance(0.4) ? f.alt : f.color);
    }
    for (let i = 0; i < (f.fallen ?? 0); i++) {
      fruit(ctx, plan.x + rand.range(-0.8, 0.8) * plan.shadow, plan.baseY + rand.range(1, 5), (f.r ?? 2.6) * 0.9, f.alt && rand.chance(0.4) ? f.alt : f.color);
    }
  }
  if (look.blossom && kept.length > 0) {
    const b = look.blossom;
    for (let i = 0; i < b.count; i++) {
      const [x, y] = pointOn(rand, kept, 0.86);
      blossom(ctx, x, y, b.r ?? 2.3, rand.pick(b.petals));
    }
  }
  if (look.fall) drift(ctx, rand, { x: box.x, y: box.y + box.ry * 0.7, rx: box.rx * 1.05, ry: (plan.baseY - box.y) * 0.6 }, look.fall.count, look.fall.colors, 1.8);
}

/** Draws a broadleaf tree: shadow, roots and trunk, limbs, the crown of leaf lobes and the extras (fruit, blossom, snow). */
export function drawBroadleaf(ctx: Ctx2D, rand: Rng, plan: BroadleafPlan): void {
  const { look, x, baseY } = plan;
  const inkW = plan.inkW ?? 1.5;
  treeShadow(ctx, x, baseY, plan.shadow);
  if (look.snow) groundSnow(ctx, rand, x + 1, baseY + 1, plan.shadow * 0.85, 5);
  if (look.litter) drift(ctx, rand, { x, y: baseY + 2.5, rx: plan.shadow * 0.85, ry: 4.5 }, look.litter.count, look.litter.colors, 1.9);

  const spine = drawTrunk(ctx, { rand, x, baseY, inkW, ...plan.trunk });
  if (plan.knot) {
    const p = spine[Math.round((spine.length - 1) * 0.26)]!;
    knothole(ctx, p[0] + 1, p[1], plan.trunk.w0 * 0.2, plan.trunk.w0 * 0.3, plan.trunk.color);
  }

  const leafy = look.leaves > 0;
  const thin = leafy && look.leaves < 0.8;
  let limbs: Limb[] = [];
  if (!leafy || thin || plan.limbs !== undefined) {
    limbs = skeleton(rand, plan, spine, leafy && !thin ? 2 : 3);
    paintLimbs(ctx, limbs, plan.trunk.color, inkW);
    if (look.snow) snowLimbs(ctx, rand, limbs);
  }

  const crown = !leafy ? [] : thin ? clusters(rand, limbs, plan) : plan.lobes;
  paintCrown(ctx, crown, { leaf: look.leaf, rand, inkW });
  decorate(ctx, rand, plan, crown);
  if (!look.snow) footGrass(ctx, rand, x, baseY, plan.trunk.w0 * 0.9);
}
