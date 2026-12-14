import { rgba } from '../kit/colors';
import { ellipse, shades } from '../kit/draw';
import type { Ctx2D, Rng } from '../kit/types';

const MOSS = '#6f9d42';

/** A cushion of moss: a few overlapping lumps, lit from the top left. Centred on the point where it clings. */
export function drawMoss(ctx: Ctx2D, rand: Rng, x: number, y: number, rx: number, ry: number, color = MOSS): void {
  const tones = shades(color);
  const lumps = Math.max(2, Math.round(rx / 1.6));
  for (let i = 0; i < lumps; i++) {
    const t = lumps === 1 ? 0.5 : i / (lumps - 1);
    const lx = x + (t - 0.5) * rx * 1.7 + rand.range(-0.4, 0.4);
    const lr = rx * rand.range(0.28, 0.42);
    const ly = y - rand.range(0, ry * 0.5);
    ellipse(ctx, lx, ly, lr, lr * (ry / rx + 0.35), { fill: i % 2 ? tones.base : tones.shade });
  }
  for (let i = 0; i < lumps; i++) {
    const t = lumps === 1 ? 0.5 : i / (lumps - 1);
    ellipse(ctx, x + (t - 0.5) * rx * 1.5, y - ry * 0.55 - rand.range(0, 0.6), rx * 0.14, ry * 0.2, { fill: rgba(tones.highlight, 0.8) });
  }
}
