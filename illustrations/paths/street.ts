import { rgba } from '../kit/colors';
import { definePathStyle } from '../kit/define';
import { clamp } from '../kit/math';
import { edge, halo, hairline, lanes, lay, pathWidth, polyLength, polyline, ring, slice, stoneRow, strokePath, toner } from '../parts/town-ground';

const INK = '#2a2015';
const MORTAR = '#4d453a';
const KERB = ['#b9b1a1', '#aaa292', '#c4bcab'];
const COBBLES = ['#a39b8c', '#948c7e', '#b0a898', '#857d70'];
const WORN = '#e4dcc8';
const PITCH = 5.8;

const kerbWidth = (w: number): number => clamp(w * 0.12, 2.6, 5.2);

export default definePathStyle({
  id: 'street',
  name: 'Cobbled Street',
  icon: 'bricks',
  width: 30,
  minWidth: 14,
  maxWidth: 80,
  order: 60,
  maps: ['town'],
  blurb: 'A cobbled street with a kerb of larger stones; crossings and junctions merge',
  under({ ctx, points, widths, theme, rand, scale }) {
    const line = lay(points);
    if (!line) return;
    const tone = toner(theme);
    const w = pathWidth(widths, 30);
    const k = kerbWidth(w);
    halo(ctx, line.path, tone(INK), { width: w, spread: 4.5, alpha: 0.22, dx: 1, dy: 1.5 });
    strokePath(ctx, line.path, { color: tone(MORTAR), width: w + hairline(scale, 1.2) });
    const outline = ring(line.t, line.all, w / 2 - k / 2);
    stoneRow(ctx, polyline(outline, true), polyLength([...outline, outline[0]!]), rand.fork('kerb'), {
      width: k - 0.5,
      joint: 0.9,
      length: [k * 1.5, k * 2.8],
      tones: KERB.map(tone),
      shade: tone('#4a4136'),
      light: tone('#dad2c0'),
      bevel: 0.45,
    });
  },
  draw({ ctx, points, widths, theme, rand }) {
    const w = pathWidth(widths, 30);
    const wi = w - 2 * kerbWidth(w);
    const line = lay(points, wi / 2 + PITCH * 1.6);
    if (!line) return;
    const tone = toner(theme);
    const span = line.t.length - 2 * line.lead;
    const core = slice(line, line.lead, line.lead + span);
    if (!core) return;
    ctx.save();
    ctx.clip(polyline(ring(core.t, core.all, wi / 2), true));
    strokePath(ctx, core.path, { color: tone(MORTAR), width: wi + 2 });
    const rows = lanes(wi, PITCH);
    rows.offsets.forEach((o, i) => {
      const side = edge(line.t, o, line.all);
      stoneRow(ctx, side.path, side.length, rand.fork(`row${i}`), {
        width: rows.pitch - 0.8,
        joint: 0.8,
        length: [rows.pitch * 1.1, rows.pitch * 1.6],
        tones: COBBLES.map(tone),
        shade: tone('#3d362d'),
        light: tone('#cdc5b3'),
        bevel: 0.5,
      });
    });
    [
      [0.74, 0.8, 0.05],
      [0.5, 1.05, 0.06],
      [0.28, 1.3, 0.07],
    ].forEach(([share, inset, alpha]) => {
      const worn = slice(line, line.lead + w * inset!, line.lead + span - w * inset!);
      if (worn && span > w * inset! * 2.4) strokePath(ctx, worn.path, { color: rgba(tone(WORN), alpha!), width: wi * share!, cap: 'butt' });
    });
    ctx.restore();
  },
});
