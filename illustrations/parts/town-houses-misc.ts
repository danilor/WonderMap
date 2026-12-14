import { rgba } from '../kit/colors';
import { ellipse } from '../kit/draw';
import type { Vec2 } from '../kit/types';
import type { Extra } from './town-houses-extras';
import { INK } from './town-houses-geom';
import type { Iso } from './town-houses-geom';
import { paintSmoke } from './town-houses-volume';

/** Odd pieces for shacks and ruins: crooked stove pipes. */

export interface StovepipeSpec {
  /** Foot of the pipe on the roof of block `on`. */
  u: number;
  v: number;
  on?: number;
  /** Height above the roof. */
  h?: number;
  /** Sideways steps of the pipe in px, from the bottom up (the pipe leans and kinks). */
  kinks?: readonly number[];
  color?: string;
  smoke?: number;
}

/** A thin iron pipe that sticks out of a roof, bent and with a rain hat. */
export function stovepipe(spec: StovepipeSpec): Extra {
  return ({ rig, rand, vols }) => {
    const z0 = vols[spec.on ?? 0]!.height(spec.u, spec.v);
    const h = spec.h ?? 16;
    const kinks = spec.kinks ?? [1.5, -2];
    const color = spec.color ?? '#6b6f73';
    const puffs = spec.smoke ?? 0;
    const top = (iso: Iso): Vec2 => {
      const b = iso(spec.u, spec.v, z0);
      return [b[0] + kinks.reduce((s, k) => s + k, 0), b[1] - h];
    };
    rig.add({
      box: { u0: spec.u - 2, u1: spec.u + 2, v0: spec.v - 2, v1: spec.v + 2, z0, z1: z0 + h + 3 },
      reach: puffs ? (iso) => [[top(iso)[0] + 12, top(iso)[1] - 19]] : undefined,
      paint(ctx, iso) {
        const rnd = rand.fork('pipe');
        const b = iso(spec.u, spec.v, z0);
        const pts: Vec2[] = [[b[0], b[1] + 1]];
        let x = b[0];
        kinks.forEach((k, i) => {
          x += k;
          pts.push([x, b[1] - (h * (i + 1)) / kinks.length]);
        });
        const stroke = (dx: number, width: number, c: string): void => {
          ctx.strokeStyle = c;
          ctx.lineWidth = width;
          ctx.lineJoin = 'round';
          ctx.lineCap = 'butt';
          ctx.beginPath();
          pts.forEach(([px, py], i) => (i ? ctx.lineTo(px + dx, py) : ctx.moveTo(px + dx, py)));
          ctx.stroke();
        };
        stroke(0, 4.4, rgba(INK, 0.92));
        stroke(0, 3, color);
        stroke(-0.8, 0.9, rgba('#d3d6d8', 0.7));
        stroke(0.9, 0.8, rgba('#2c2f32', 0.55));
        const t = pts[pts.length - 1]!;
        for (const f of [0.35, 0.65]) {
          const y = b[1] - h * f;
          ctx.fillStyle = rgba('#25282b', 0.7);
          ctx.fillRect(b[0] + kinks[0]! * f * 1.4 - 2.3, y, 4.6, 0.9);
        }
        ellipse(ctx, t[0], t[1] - 0.4, 3.8, 1.5, { fill: '#4c5054', stroke: INK, width: 0.6 });
        ellipse(ctx, t[0], t[1] - 1.1, 2, 0.8, { fill: '#17130f' });
        if (puffs) paintSmoke(ctx, t[0], t[1] - 2, rnd.fork('smoke'), puffs);
      },
    });
  };
}
