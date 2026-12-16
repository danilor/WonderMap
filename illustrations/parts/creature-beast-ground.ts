import { shades } from '../kit/draw';
import type { Vec2 } from '../kit/types';
import { type Pen, paintMass, stroke } from './town-animals';

const BLADES = 9;

/** A low grassy rise `rx` wide and `height` tall, standing on the ground line y = 0 of the pen frame. */
export function knoll(p: Pen, rx: number, height: number, grass: string): void {
  const dome: Vec2[] = Array.from({ length: 13 }, (_, i) => {
    const t = (Math.PI * i) / 12;
    return [-rx * Math.cos(t), -height * Math.sin(t)];
  });
  const { highlight, deep } = shades(grass);
  paintMass(p, [[...dome, [rx * 0.55, 1.6], [-rx * 0.55, 1.6]]], { base: grass, belly: -height * 0.3, relief: 0.9, line: 1 });
  const rand = p.rand.fork('knoll');
  for (let i = 0; i < BLADES; i++) {
    const x = rx * (-0.78 + (1.56 * i) / (BLADES - 1)) + rand.range(-1, 1);
    const top = -height * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2));
    const lean = rand.range(-0.8, 0.8);
    stroke(p, [[x, top + 1], [x + lean, top - rand.range(1.6, 3)]], i % 2 ? highlight : deep, 0.8, 0.9);
  }
}
