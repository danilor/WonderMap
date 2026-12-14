import { rgba } from '../kit/colors';
import { ellipse, line, shape } from '../kit/draw';
import type { Vec2 } from '../kit/types';
import { INK, WOOD, inFace, leftFace, shadowOf } from './settle-geom';
import type { Stage } from './settle-geom';

/** A soldiers' weapon rack. Positions are grid coordinates like the other `settle-*` parts. */

const STEEL = '#cfd6da';
const SHIELD_FIELD = '#efe3c6';
const POST_HEIGHT = 9;
const BARS = [2.6, 6] as const;
const BAR_OVERHANG = 0.6;
const SPEAR_HEIGHT = 15;
const SPEAR_FRONT = 1.4;
const SPEAR_LEAN = 0.9;
/** How far the tips draw together over the feet, so the spears do not stand like a fence. */
const SPEAR_CONVERGE = 0.3;
/** Share of the rack taken by the spears; the shields hang on the rest so neither hides the other. */
const SPEAR_SPAN = 0.5;
const HEAD_LENGTH = 3;
const HEAD_HALF_WIDTH = 0.95;
const PENNANT_LENGTH = 3.6;
const SHIELD_RADIUS = 2.3;
const SHIELD_CENTRE = 4.4;

export interface WeaponRackOpts {
  /** Length along v. */
  len?: number;
  spears?: number;
  /** One round shield hangs on the rack for every colour listed. */
  shields?: readonly string[];
  /** Colour of the pennants on every other spear; omit for bare spears. */
  pennant?: string;
}

/** A rack with spears standing in front of its lower end; its lit face looks towards -u. */
export function addWeaponRack(st: Stage, u: number, v: number, o: WeaponRackOpts = {}): void {
  const { ctx, iso, scene } = st;
  const len = o.len ?? 12;
  const count = o.spears ?? 3;
  const shields = o.shields ?? [];
  const spearSpan = len * (shields.length > 0 ? SPEAR_SPAN : 1);
  const P = (t: number, z: number, du = 0): Vec2 => iso(u + du, v + t, z);
  scene.shadow(shadowOf([iso(u, v), iso(u, v + len)], POST_HEIGHT, 0.5));
  scene.add(u + v + len / 2, () => {
    const post = (t: number): void => {
      line(ctx, [P(t, 0), P(t, POST_HEIGHT)], INK, 2.6);
      line(ctx, [P(t, 0), P(t, POST_HEIGHT)], WOOD.base, 1.4);
    };
    post(len);
    for (const z of BARS) {
      line(ctx, [P(-BAR_OVERHANG, z), P(len + BAR_OVERHANG, z)], INK, 2.2);
      line(ctx, [P(-BAR_OVERHANG, z), P(len + BAR_OVERHANG, z)], WOOD.light, 1.1);
    }
    // The face's x axis starts at the far end of the rack.
    inFace(ctx, leftFace(iso, u, v, len), () => {
      shields.forEach((color, i) => {
        const x = (len * (1 - SPEAR_SPAN) * (i + 0.5)) / shields.length;
        ellipse(ctx, x, SHIELD_CENTRE, SHIELD_RADIUS, SHIELD_RADIUS, { fill: color, stroke: INK, width: 0.8 });
        ctx.fillStyle = rgba(SHIELD_FIELD, 0.9);
        for (const a of [0, Math.PI]) {
          ctx.beginPath();
          ctx.moveTo(x, SHIELD_CENTRE);
          ctx.arc(x, SHIELD_CENTRE, SHIELD_RADIUS * 0.88, a, a + Math.PI / 2);
          ctx.closePath();
          ctx.fill();
        }
        ellipse(ctx, x, SHIELD_CENTRE, SHIELD_RADIUS * 0.3, SHIELD_RADIUS * 0.3, { fill: STEEL, stroke: INK, width: 0.5 });
      });
    });
    for (let i = 0; i < count; i++) {
      const t = (spearSpan * (i + 0.5)) / count;
      const lean = i % 2 ? SPEAR_LEAN : -SPEAR_LEAN;
      const foot = P(t, 0, -SPEAR_FRONT);
      const tip = P(t + (spearSpan / 2 - t) * SPEAR_CONVERGE, SPEAR_HEIGHT, -SPEAR_FRONT + lean);
      line(ctx, [foot, tip], INK, 1.9);
      line(ctx, [foot, tip], WOOD.light, 0.9);
      const [x, y] = tip;
      shape(ctx, [[x, y - HEAD_LENGTH], [x + HEAD_HALF_WIDTH, y - 0.9], [x, y + 0.3], [x - HEAD_HALF_WIDTH, y - 0.9]], { fill: STEEL, stroke: INK, width: 0.5 });
      if (o.pennant && i % 2) shape(ctx, [[x, y + 0.7], [x + PENNANT_LENGTH, y + 1.8], [x, y + 2.9]], { fill: o.pennant, stroke: INK, width: 0.4 });
    }
    post(0);
  });
}
