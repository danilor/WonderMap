import { line, shape } from '../kit/draw';
import type { Vec2 } from '../kit/types';
import { drawPrism } from './settle-castle';
import { INK } from './settle-geom';
import type { Stage } from './settle-geom';

const DEFAULT_HEIGHT = 5;
const BAR_GAP = 2.7;
const BAR_WIDTH = 0.95;
const RAIL_WIDTH = 0.85;
const RAIL_LOW = 0.16;
const RAIL_HIGH = 0.8;
const SPEAR_HALF = 0.85;
const SPEAR_LENGTH = 2.3;
const POST_WIDTH = 1.7;
const POST_EXTRA = 1;
const FINIAL_RADIUS = 1.25;
const PILLAR_HALF = 1.3;
const PILLAR_EXTRA = 2.6;
const PILLAR_CLEAR = PILLAR_HALF + 0.7;
const CAP_HEIGHT = 1.1;
const CAP_OVERHANG = 0.45;
const ARCH_RISE = 5;
const ARCH_WIDTH = 1.15;
const PILLAR_STONE = '#aaa497';

export interface IronFenceOpts {
  h?: number;
  /** Opening for a gate, as a distance range along the fence. It is framed by two stone pillars. */
  gate?: readonly [number, number];
  /** A wrought-iron arch over the gate. */
  arch?: boolean;
  stone?: string;
}

interface Node {
  s: number;
  kind: 'bar' | 'post' | 'pillar';
  /** Whether rails continue to the next node. */
  link: boolean;
}

const squareAround = (u: number, v: number, half: number): Vec2[] => [[u - half, v - half], [u + half, v - half], [u + half, v + half], [u - half, v + half]];

/** A wrought-iron fence of spear-topped bars along the line `p`-`q`, optionally with a gate framed by stone pillars. */
export function addIronFence(st: Stage, p: Vec2, q: Vec2, o: IronFenceOpts = {}): void {
  const { ctx, iso, scene } = st;
  const h = o.h ?? DEFAULT_HEIGHT;
  const stone = o.stone ?? PILLAR_STONE;
  const gate = o.gate;
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const n = Math.max(1, Math.round(L / BAR_GAP));
  const grid = (s: number): Vec2 => [p[0] + ((q[0] - p[0]) * s) / L, p[1] + ((q[1] - p[1]) * s) / L];
  const pillarTop = h + PILLAR_EXTRA;

  const nodes: Node[] = [];
  for (let i = 0; i <= n; i++) {
    const s = (L * i) / n;
    if (gate && s > gate[0] - PILLAR_CLEAR && s < gate[1] + PILLAR_CLEAR) continue;
    nodes.push({ s, kind: i === 0 || i === n ? 'post' : 'bar', link: true });
  }
  if (gate) nodes.push({ s: gate[0], kind: 'pillar', link: false }, { s: gate[1], kind: 'pillar', link: true });
  nodes.sort((a, b) => a.s - b.s);

  nodes.forEach((node, i) => {
    const [gu, gv] = grid(node.s);
    const [x, y] = iso(gu, gv);
    const next = nodes[i + 1];
    const link = node.link && next ? iso(...grid(next.s)) : null;
    scene.add(gu + gv, () => {
      if (link) for (const k of [RAIL_LOW, RAIL_HIGH]) line(ctx, [[x, y - h * k], [link[0], link[1] - h * k]], INK, RAIL_WIDTH, { cap: 'butt' });
      if (node.kind === 'pillar') {
        drawPrism(ctx, iso, { poly: squareAround(gu, gv, PILLAR_HALF), h: pillarTop, stone });
        drawPrism(ctx, iso, { poly: squareAround(gu, gv, PILLAR_HALF + CAP_OVERHANG), z0: pillarTop, h: CAP_HEIGHT, stone });
        const [bx, by] = iso(gu, gv, pillarTop + CAP_HEIGHT);
        shape(ctx, [[bx - FINIAL_RADIUS, by], [bx, by - FINIAL_RADIUS * 2], [bx + FINIAL_RADIUS, by]], { fill: stone, stroke: INK, width: 0.8 });
      } else if (node.kind === 'post') {
        line(ctx, [[x, y], [x, y - h - POST_EXTRA]], INK, POST_WIDTH, { cap: 'butt' });
        shape(ctx, [[x - FINIAL_RADIUS, y - h - POST_EXTRA], [x, y - h - POST_EXTRA - FINIAL_RADIUS * 2], [x + FINIAL_RADIUS, y - h - POST_EXTRA]], { fill: INK });
      } else {
        line(ctx, [[x, y], [x, y - h]], INK, BAR_WIDTH, { cap: 'butt' });
        shape(ctx, [[x - SPEAR_HALF, y - h], [x, y - h - SPEAR_LENGTH], [x + SPEAR_HALF, y - h]], { fill: INK });
      }
    });
  });

  if (gate && o.arch) {
    const [au, av] = grid(gate[0]);
    const [bu, bv] = grid(gate[1]);
    const pa = iso(au, av, pillarTop + CAP_HEIGHT);
    const pb = iso(bu, bv, pillarTop + CAP_HEIGHT);
    const lamp = iso((au + bu) / 2, (av + bv) / 2, pillarTop + CAP_HEIGHT + ARCH_RISE);
    scene.add(Math.min(au + av, bu + bv) - 0.5, () => {
      ctx.save();
      ctx.strokeStyle = INK;
      ctx.lineWidth = ARCH_WIDTH;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pa[0], pa[1]);
      ctx.quadraticCurveTo((pa[0] + pb[0]) / 2, Math.min(pa[1], pb[1]) - ARCH_RISE * 2, pb[0], pb[1]);
      ctx.stroke();
      ctx.restore();
      line(ctx, [[lamp[0], lamp[1] - FINIAL_RADIUS * 2.4], [lamp[0], lamp[1] - 0.4]], INK, BAR_WIDTH);
      line(ctx, [[lamp[0] - FINIAL_RADIUS, lamp[1] - FINIAL_RADIUS * 1.7], [lamp[0] + FINIAL_RADIUS, lamp[1] - FINIAL_RADIUS * 1.7]], INK, BAR_WIDTH);
    });
  }
}
