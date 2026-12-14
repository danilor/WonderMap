import { softBlob } from '../kit/draw';
import { darken, disc, inkEllipse, inkLine, inkPoly, lighten, litBall, rgba, sideFill, thin } from './town-people-ink';
import { CLOTH, GOLD, LEATHER } from './town-people-palette';
import type { PropKind } from './town-people-types';
import { acc, col } from './town-people-tools';
import type { PropFn } from './town-people-tools';

const ball: PropFn = (g, p) => {
  const c = col(p, CLOTH.madder);
  litBall(g, 0, 0, 2.5, 2.5, c);
  thin(g, [[-2.2, 0.2], [-1, -0.8], [1.1, -0.8], [2.2, 0.2]], acc(p, CLOTH.cream), 0.7, 0.95);
};

const hoop: PropFn = (g, p) => {
  const wood = col(p, '#b88a52');
  inkLine(g, [[0, 0], [3.8, 1.6]], 1.5, '#7a5230', { edge: g.lw * 0.5, shade: false });
  const ring: Array<readonly [number, number]> = [];
  for (let i = 0; i <= 20; i++) ring.push([6.4 + Math.cos(i * 0.314) * 4.6, 1.2 + Math.sin(i * 0.314) * 4.6]);
  inkLine(g, ring, 1.9, wood, { edge: g.lw * 0.55, shade: false });
};

const pinwheel: PropFn = (g, p) => {
  inkLine(g, [[0, 3], [0, -6.6]], 1.4, '#8a6a44', { edge: g.lw * 0.5, shade: false });
  const colors = [col(p, CLOTH.madder), acc(p, CLOTH.sky), CLOTH.saffron, CLOTH.moss];
  const tips: Array<readonly [number, number]> = [[-3.4, -9.4], [3.2, -10.4], [3.4, -3.6], [-3.2, -4.2]];
  tips.forEach((t, i) => inkPoly(g, [[0, -7.0], t, i % 2 ? [t[0] * 0.4, t[1] + (i < 2 ? -2.6 : 2.6)] : [t[0] * 0.4 + 0.2, t[1] + (i < 2 ? -2.2 : 2.2)]], colors[i]!, 0.2, g.lw * 0.6));
  disc(g, 0, -7.0, 0.6, GOLD);
};

const loaf: PropFn = (g, p) => {
  const crust = col(p, '#d99a48');
  g.ctx.save();
  g.ctx.rotate(-0.22);
  inkEllipse(g, 0, 0, 4.3, 2.0, sideFill(g.ctx, crust, -4.3, 4.3));
  for (const x of [-2.2, 0, 2.2]) thin(g, [[x - 0.6, -1.1], [x + 0.6, 0.9]], darken(crust, 0.4), 0.55, 0.9);
  thin(g, [[-3.2, -0.9], [-1.4, -1.5]], lighten(crust, 0.55), 0.4, 0.8);
  g.ctx.restore();
};

const fish: PropFn = (g, p) => {
  const body = col(p, '#7fa6c4');
  inkPoly(g, [[3.4, 0], [5.9, -2.0], [5.4, 0], [5.9, 2.0]], darken(body, 0.15), 0.3, g.lw * 0.7);
  inkPoly(g, [[-4.6, 0.2], [-2.8, -1.9], [1.6, -1.9], [3.6, 0], [1.6, 1.9], [-2.8, 1.9]], sideFill(g.ctx, body, -4.6, 3.6), 1.3);
  thin(g, [[-3.6, 0.6], [2.4, 0.6]], lighten(body, 0.6), 0.45, 0.8);
  disc(g, -3.1, -0.3, 0.38, '#1b1410');
  thin(g, [[-1.8, -1.2], [-1.6, 1.2]], darken(body, 0.35), 0.35, 0.6);
};

const fruit: PropFn = (g, p) => {
  const c = col(p, CLOTH.madder);
  for (const [x, y, r, tone] of [[-2.2, 0.5, 1.7, c], [0.8, -0.2, 1.8, acc(p, CLOTH.moss)], [2.9, 0.9, 1.6, c]] as const) {
    litBall(g, x, y, r, r, tone);
    thin(g, [[x, y - r + 0.2], [x + 0.5, y - r - 0.5]], '#4a5a2a', 0.4);
  }
};

const flowers: PropFn = (g, p) => {
  for (const [dx, tone] of [[-1.8, col(p, CLOTH.rose)], [0, CLOTH.saffron], [1.8, acc(p, CLOTH.lavender)]] as const) {
    thin(g, [[0, 2.2], [dx * 0.8, -1.4]], '#4f7a3a', 0.55);
    litBall(g, dx, -2.1 - Math.abs(dx) * -0.3, 1.25, 1.25, tone);
  }
  inkPoly(g, [[-1.4, 1.4], [1.4, 1.4], [0.9, 3.0], [-0.9, 3.0]], CLOTH.cream, 0.3, g.lw * 0.6);
};

const cheese: PropFn = (g, p) => {
  const c = col(p, '#e8c14c');
  inkPoly(g, [[-3.4, 1.4], [3.6, 1.4], [3.6, -1.4]], sideFill(g.ctx, c, -3.4, 3.6), 0.5);
  inkPoly(g, [[-3.4, 1.4], [3.6, 1.4], [3.6, 2.8], [-3.4, 2.8]], darken(c, 0.12), 0.3, g.lw * 0.8);
  disc(g, 1.2, 0.8, 0.45, darken(c, 0.4));
  disc(g, -0.6, 2.1, 0.35, darken(c, 0.45));
};

const mug: PropFn = (g, p) => {
  const c = col(p, '#9a7448');
  inkLine(g, [[1.6, -0.9], [3.2, -0.4], [3.0, 1.0], [1.5, 1.3]], 1.5, c, { edge: g.lw * 0.5, shade: false });
  inkPoly(g, [[-1.8, -2.0], [1.8, -2.0], [1.6, 1.8], [-1.6, 1.8]], sideFill(g.ctx, c, -1.8, 1.8), 0.4);
  thin(g, [[-1.7, -0.2], [1.7, -0.2]], '#5a4630', 0.4, 0.8);
  inkEllipse(g, 0, -2.0, 1.9, 0.9, acc(p, '#f4efe0'), 0, g.lw * 0.7);
};

const goblet: PropFn = (g, p) => {
  const c = col(p, GOLD);
  inkLine(g, [[0, -0.4], [0, 2.6]], 1.4, c, { edge: g.lw * 0.5, shade: false });
  inkEllipse(g, 0, 2.9, 1.8, 0.7, c, 0, g.lw * 0.7);
  inkPoly(g, [[-2.0, -3.2], [2.0, -3.2], [1.0, 0], [-1.0, 0]], sideFill(g.ctx, c, -2, 2), 0.5);
  inkEllipse(g, 0, -3.2, 2.0, 0.7, acc(p, '#7a1f2e'), 0, g.lw * 0.6);
};

const purse: PropFn = (g, p) => {
  const c = col(p, LEATHER);
  inkPoly(g, [[-1.0, -0.6], [1.0, -0.6], [2.8, 1.4], [2.7, 4.0], [0, 5.2], [-2.7, 4.0], [-2.8, 1.4]], sideFill(g.ctx, c, -2.8, 2.8), 1.5);
  thin(g, [[-1.5, 0.3], [1.5, 0.3]], acc(p, '#e8d8b0'), 0.7, 0.95);
  disc(g, -0.7, 2.6, 0.45, rgba('#ffffff', 0.35));
  disc(g, 2.6, -1.8, 0.5, '#f4cf4a');
  disc(g, 3.4, -0.8, 0.35, '#fff4b8');
};

const coin: PropFn = (g, p) => {
  litBall(g, 0, -1.5, 1.6, 1.6, col(p, '#f1c93f'));
  disc(g, 2.4, -3.4, 0.4, '#fff4b8');
};

const rope: PropFn = (g, p) => {
  const c = col(p, '#c9a56a');
  const ring = (cy: number): Array<readonly [number, number]> => {
    const pts: Array<readonly [number, number]> = [];
    for (let i = 0; i <= 18; i++) pts.push([Math.cos(i * 0.349) * 3.6, cy + Math.sin(i * 0.349) * 2.5]);
    return pts;
  };
  inkLine(g, [[2.4, 1.8], [3.6, 4.6], [2.6, 7.4], [3.4, 9.6]], 1.4, c, { edge: g.lw * 0.55, shade: false });
  inkLine(g, ring(1.5), 2.2, darken(c, 0.2), { edge: g.lw * 0.7, shade: false });
  inkLine(g, ring(0), 2.2, c, { edge: g.lw * 0.7, shade: false });
  for (const a of [0.2, 1.2, 2.2, 3.5, 4.5, 5.5]) thin(g, [[Math.cos(a) * 3.0, Math.sin(a) * 2.1 - 0.7], [Math.cos(a + 0.35) * 4.2, Math.sin(a + 0.35) * 2.9 + 0.5]], darken(c, 0.5), 0.35, 0.9);
};

const rod: PropFn = (g, p) => {
  inkLine(g, [[0, 9], [0.6, -2], [3.2, -12], [6.8, -16.4]], 1.6, col(p, '#8a6a3a'), { edge: g.lw * 0.5, shade: false });
  thin(g, [[6.8, -16.4], [9.4, -9.4], [9.4, -2.4]], '#e8e4d8', 0.3, 0.9);
  litBall(g, 9.4, -1.6, 1.1, 1.1, CLOTH.madder);
};

const net: PropFn = (g, p) => {
  const c = col(p, '#9a8a62');
  inkLine(g, [[0, 9.5], [0, -8]], 2.0, '#8a6a3a', { edge: g.lw * 0.65, shade: false });
  const ring: Array<readonly [number, number]> = [];
  for (let i = 0; i <= 20; i++) ring.push([Math.cos(i * 0.314) * 5, -10.4 + Math.sin(i * 0.314) * 3.2]);
  inkPoly(g, ring, rgba(c, 0.55), 0.3, g.lw * 0.9);
  for (let i = -3; i <= 3; i++) {
    thin(g, [[i * 1.3, -13.2], [i * 1.3, -7.6]], darken(c, 0.4), 0.3, 0.7);
  }
  for (const y of [-12, -10.4, -8.8]) thin(g, [[-4.6, y], [4.6, y]], darken(c, 0.4), 0.3, 0.7);
};

const spark: PropFn = (g, p) => {
  const glow = acc(p, '#8fe3ff');
  softBlob(g.ctx, 0, -2.6, 7.5, 7.5, glow, 0.6);
  litBall(g, 0, -2.6, 2.1, 2.1, glow);
  disc(g, -0.7, -3.3, 0.6, 'rgba(255,255,255,0.92)');
  for (const [x, y] of [[3.4, -6.2], [-3.6, -5.0], [2.6, 0.2]] as const) {
    thin(g, [[x - 1.1, y], [x + 1.1, y]], '#ffffff', 0.5, 0.9);
    thin(g, [[x, y - 1.1], [x, y + 1.1]], '#ffffff', 0.5, 0.9);
  }
};

const lantern: PropFn = (g, p) => {
  const glow = acc(p, '#ffc65a');
  softBlob(g.ctx, 0, 3.2, 7, 7, glow, 0.5);
  thin(g, [[0, 0], [0, 1.2]], '#4a3a2a', 0.5);
  inkPoly(g, [[-1.8, 1.2], [1.8, 1.2], [2.0, 5.4], [-2.0, 5.4]], rgba(glow, 0.9), 0.3, g.lw * 0.8);
  inkPoly(g, [[-2.2, 0.6], [2.2, 0.6], [1.8, 1.4], [-1.8, 1.4]], col(p, '#4a4a4f'), 0.3, g.lw * 0.7);
  inkPoly(g, [[-2.2, 5.4], [2.2, 5.4], [2.0, 6.2], [-2.0, 6.2]], col(p, '#4a4a4f'), 0.3, g.lw * 0.7);
  disc(g, 0, 3.4, 0.8, '#fff6c8');
};

const censer: PropFn = (g, p) => {
  const c = col(p, GOLD);
  thin(g, [[0, 0], [1.0, 5.0]], '#8a7a4a', 0.5);
  litBall(g, 1.1, 6.3, 1.8, 1.7, c);
  thin(g, [[0.2, 6.2], [2.0, 6.2]], '#5a4a1a', 0.35, 0.8);
  thin(g, [[1.4, 4.2], [2.6, 2.4], [1.4, 0.6], [2.4, -1.4]], rgba('#ffffff', 0.7), 0.9, 0.75);
};

const book: PropFn = (g, p) => {
  const c = col(p, '#8e2f2f');
  inkPoly(g, [[-3.4, -3.6], [3.4, -3.6], [3.4, 3.4], [-3.4, 3.4]], sideFill(g.ctx, c, -3.4, 3.4), 0.5);
  inkPoly(g, [[-3.6, 3.0], [3.4, 3.0], [3.4, 3.9], [-3.6, 3.9]], '#f1e8d0', 0.2, g.lw * 0.6);
  thin(g, [[-2.2, -2.4], [2.2, -2.4], [2.2, 1.8], [-2.2, 1.8], [-2.2, -2.4]], acc(p, GOLD), 0.4, 0.9);
  disc(g, 0, -0.3, 0.7, acc(p, GOLD));
};

const scroll: PropFn = (g, p) => {
  const c = col(p, '#efe2bd');
  inkPoly(g, [[-4.6, -1.6], [4.6, -1.6], [4.6, 1.6], [-4.6, 1.6]], c, 0.6);
  inkEllipse(g, -4.6, 0, 0.9, 1.6, darken(c, 0.12), 0, g.lw * 0.7);
  inkEllipse(g, 4.6, 0, 0.9, 1.6, darken(c, 0.2), 0, g.lw * 0.7);
  inkPoly(g, [[-0.9, -1.8], [0.9, -1.8], [0.9, 1.8], [-0.9, 1.8]], acc(p, CLOTH.madder), 0.2, g.lw * 0.6);
};

const fan: PropFn = (g, p) => {
  const a = col(p, CLOTH.rose);
  const b = acc(p, CLOTH.cream);
  for (let i = 0; i < 5; i++) {
    const ang = -2.4 + i * 0.4;
    const x = Math.cos(ang) * 5.4;
    const y = Math.sin(ang) * 5.4;
    inkPoly(g, [[0, 0], [x, y], [Math.cos(ang + 0.4) * 5.4, Math.sin(ang + 0.4) * 5.4]], i % 2 ? b : a, 0.2, g.lw * 0.6);
  }
};

export const GOODS_PROPS: Partial<Record<PropKind, PropFn>> = {
  ball,
  hoop,
  pinwheel,
  loaf,
  fish,
  fruit,
  flowers,
  cheese,
  mug,
  goblet,
  purse,
  coin,
  rope,
  rod,
  net,
  lantern,
  spark,
  censer,
  book,
  scroll,
  fan,
};
