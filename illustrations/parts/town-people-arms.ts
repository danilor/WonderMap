import { darken, disc, inkEllipse, inkLine, inkPoly, litBall, sideFill, thin } from './town-people-ink';
import { CLOTH, GOLD, LEATHER, STEEL } from './town-people-palette';
import { acc, col, steelLine } from './town-people-tools';
import type { PropFn } from './town-people-tools';
import type { PropKind } from './town-people-types';

/** A straight blade pointing up from the guard (origin), `len` long. */
const blade: PropFn = (g, p) => {
  const len = p.kind === 'sword' ? 14.5 : 6.4;
  const w = p.kind === 'sword' ? 1.5 : 1.2;
  inkPoly(g, [[0, -len], [w, -len * 0.84], [w, -0.8], [-w, -0.8], [-w, -len * 0.84]], sideFill(g.ctx, col(p, STEEL), -w, w), 0.5);
  thin(g, [[-w * 0.35, -len * 0.8], [-w * 0.35, -2]], '#ffffff', 0.35, 0.7);
};

const hilt = (g: Parameters<PropFn>[0], p: Parameters<PropFn>[1], guard: number, grip: number): void => {
  inkLine(g, [[-guard, -0.6], [guard, -0.6]], 1.7, acc(p, GOLD), { edge: g.lw * 0.55, shade: false });
  inkLine(g, [[0, -0.2], [0, grip]], 1.9, LEATHER, { edge: g.lw * 0.6, shade: false });
  disc(g, 0, grip + 0.5, 0.9, acc(p, GOLD));
};

const dagger: PropFn = (g, p, rig) => {
  blade(g, p, rig);
  hilt(g, p, 2.0, 2.0);
};

const sword: PropFn = (g, p, rig) => {
  blade(g, p, rig);
  hilt(g, p, 3.0, 2.6);
};

/** A scabbard at the left hip with the hilt up. Origin: the waist. */
const sheath: PropFn = (g, p, rig) => {
  g.ctx.save();
  g.ctx.translate(-rig.half * 0.95, 1.4);
  g.ctx.rotate(0.55);
  inkLine(g, [[0, -2.5], [0, 6.2]], 2.3, col(p, '#5a3a25'), { edge: g.lw * 0.75, shade: false });
  inkLine(g, [[0, 5.8], [0, 7.2]], 2.4, acc(p, GOLD), { edge: g.lw * 0.65, shade: false });
  inkLine(g, [[-1.9, -2.6], [1.9, -2.6]], 1.5, acc(p, GOLD), { edge: g.lw * 0.5, shade: false });
  inkLine(g, [[0, -2.8], [0, -5.2]], 1.8, LEATHER, { edge: g.lw * 0.6, shade: false });
  disc(g, 0, -5.8, 0.85, acc(p, GOLD));
  g.ctx.restore();
};

/** A round shield on the forearm: its centre sits just outside the hand. */
const shield: PropFn = (g, p) => {
  const c = col(p, CLOTH.madder);
  const rim = acc(p, '#e8e0cc');
  inkEllipse(g, -1.4, -1, 5.1, 5.1, rim);
  litBall(g, -1.4, -1, 3.9, 3.9, c);
  thin(g, [[-1.4, -4.7], [-1.4, 2.7]], rim, 0.8, 0.9);
  thin(g, [[-5.1, -1], [2.3, -1]], rim, 0.8, 0.9);
  litBall(g, -1.4, -1, 1.3, 1.3, '#c7ccd2');
};

const kite: PropFn = (g, p) => {
  const c = col(p, CLOTH.woad);
  const device = acc(p, '#e8e0cc');
  inkPoly(g, [[-5.4, -5.8], [3.8, -5.8], [4.0, 0], [2.8, 4.2], [-0.8, 8.0], [-4.4, 4.2], [-5.6, 0]], sideFill(g.ctx, c, -5.6, 4.0), 1.5);
  inkPoly(g, [[-1.8, -5.2], [0.2, -5.2], [0.2, 6.6], [-1.8, 6.6]], device, 0.2, g.lw * 0.5);
  inkPoly(g, [[-5.0, -1.9], [3.4, -1.9], [3.4, 0.0], [-5.0, 0.0]], device, 0.2, g.lw * 0.5);
  disc(g, -0.8, -0.9, 0.9, GOLD);
};

/** A bow held at its grip. When drawn, the string runs back to the other hand and an arrow points forward. */
const bow: PropFn = (g, p, rig) => {
  const wood = col(p, '#9a6a3a');
  const arc: Array<readonly [number, number]> = [];
  for (let i = 0; i <= 10; i++) {
    const y = -11.5 + i * 2.3;
    arc.push([-3.4 * (y / 11.5) ** 2 + 0.6, y]);
  }
  const other = (p.hand ?? 'R') === 'R' ? rig.handL : rig.handR;
  const mine = (p.hand ?? 'R') === 'R' ? rig.handR : rig.handL;
  const pull: [number, number] = [other[0] - mine[0], other[1] - mine[1]];
  thin(g, p.drawn ? [[-2.8, -11.5], pull, [-2.8, 11.5]] : [[-2.8, -11.5], [-2.8, 11.5]], '#efe6cf', 0.4, 0.95);
  inkLine(g, arc, 2.0, wood, { edge: g.lw * 0.65, shade: false });
  if (p.drawn) {
    steelLine(g, [pull, [7.4, pull[1]]], 1.1);
    inkPoly(g, [[7.8, pull[1]], [5.8, pull[1] - 1.5], [5.8, pull[1] + 1.5]], '#d8dde3', 0.2, g.lw * 0.5);
    thin(g, [pull, [pull[0] + 2.2, pull[1] - 1.3]], CLOTH.madder, 0.5);
    thin(g, [pull, [pull[0] + 2.2, pull[1] + 1.3]], CLOTH.madder, 0.5);
  }
};

/** Worn on the back: the top shows above the shoulder, with the arrows' feathers. Origin: the right shoulder. */
const quiver: PropFn = (g, p, rig) => {
  const c = col(p, '#7a4f2d');
  g.ctx.save();
  g.ctx.translate(-rig.half * 0.35, 1.6);
  g.ctx.rotate(0.28);
  for (const [x, f] of [[-1.0, CLOTH.madder], [0.4, CLOTH.cream], [1.6, CLOTH.madder]] as const) {
    inkLine(g, [[x, -4.6], [x, -1]], 1.2, '#cdb78a', { edge: g.lw * 0.45, shade: false });
    inkPoly(g, [[x - 0.7, -5.4], [x + 0.7, -5.4], [x + 0.5, -3.6], [x - 0.5, -3.6]], f, 0.2, g.lw * 0.4);
  }
  inkPoly(g, [[-2.4, -1], [2.4, -1], [2.0, 9.2], [-2.0, 9.2]], sideFill(g.ctx, c, -2.4, 2.4), 0.6);
  thin(g, [[-2.2, 1.2], [2.2, 1.2]], darken(c, 0.4), 0.4, 0.8);
  thin(g, [[-2.0, 7.8], [2.0, 7.8]], darken(c, 0.4), 0.4, 0.8);
  g.ctx.restore();
};

/** The body at the hand, the neck up the prop's axis: tilt it to rest the neck on the other hand. */
const lute: PropFn = (g, p) => {
  const wood = col(p, '#b9743a');
  inkLine(g, [[0, -1.5], [0, -11.5]], 2.0, '#6b4a2a', { edge: g.lw * 0.65, shade: false });
  inkPoly(g, [[-1.5, -11.2], [1.5, -11.2], [2.4, -13.2], [-0.8, -13.8]], '#4a3320', 0.4, g.lw * 0.7);
  litBall(g, 0, 2.2, 4.0, 4.7, wood);
  inkEllipse(g, 0, 1.6, 1.2, 1.2, '#2a1a10', 0, g.lw * 0.4);
  thin(g, [[-0.4, 1.6], [-0.4, -10.8]], '#efe6cf', 0.25, 0.8);
  thin(g, [[0.4, 1.6], [0.4, -10.8]], '#efe6cf', 0.25, 0.8);
  inkPoly(g, [[-1.8, 4.9], [1.8, 4.9], [1.8, 5.8], [-1.8, 5.8]], '#4a3320', 0.2, g.lw * 0.5);
  thin(g, [[-3.0, 2.8], [3.0, 2.8]], acc(p, CLOTH.cream), 0.3, 0.5);
};

/** A pipe held at the mouth: its upper end is the mouthpiece, tilt it to point it at the face. */
const flute: PropFn = (g, p) => {
  inkLine(g, [[0, -5.2], [0, 4.2]], 1.9, col(p, '#d8b36a'), { edge: g.lw * 0.6, shade: false });
  for (const y of [-1.4, 0.4, 2.2]) disc(g, 0, y, 0.3, '#3a2a1a');
  inkLine(g, [[0, -6.2], [0, -4.8]], 2.2, '#6b4a2a', { edge: g.lw * 0.6, shade: false });
};

export const ARMS_PROPS: Partial<Record<PropKind, PropFn>> = {
  dagger,
  sword,
  sheath,
  shield,
  kite,
  bow,
  quiver,
  lute,
  flute,
};
