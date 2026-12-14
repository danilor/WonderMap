import { rgba } from '../kit/colors';
import { definePathStyle } from '../kit/define';
import { clamp } from '../kit/math';
import { edge, hairline, lanes, lay, noise1, pathWidth, plankRow, sampler, scatter, strokePath, toner } from '../parts/town-ground';

const PALE = ['#cdc5b2', '#c1b9a5', '#d6cfbc', '#b9b19d'];
const COPING = ['#736e65', '#67625a', '#7d786e'];
const MORTAR = '#8c8678';

export default definePathStyle({
  id: 'quay',
  name: 'Stone Quay',
  icon: 'tsunami',
  width: 40,
  minWidth: 16,
  maxWidth: 100,
  order: 100,
  maps: ['town'],
  blurb: 'A harbour edge of pale flagstones with a dark kerb, bollards and mooring rings: the water lies to the left of the line',
  under({ ctx, points, widths, theme, rand, scale }) {
    const line = lay(points);
    if (!line) return;
    const tone = toner(theme);
    const w = pathWidth(widths, 40);
    const kb = clamp(w * 0.1, 2.6, 5);
    for (const [width, alpha] of [[17, 0.045], [14, 0.055], [11, 0.065], [8.5, 0.075], [6, 0.085], [3.4, 0.095]] as const) {
      const shade = edge(line.t, -(w / 2 + width / 2 - 0.6), line.all);
      strokePath(ctx, shade.path, { color: rgba(tone('#10202c'), alpha), width, cap: 'butt' });
    }
    const land = edge(line.t, w / 2, line.all);
    strokePath(ctx, land.path, { color: rgba(tone('#463f33'), 0.5), width: hairline(scale, 1.3), cap: 'butt' });
    const kerb = edge(line.t, -(w / 2 - kb / 2), line.all);
    strokePath(ctx, kerb.path, { color: tone('#38342e'), width: kb + 0.6, cap: 'butt' });
    plankRow(ctx, kerb.path, kerb.length, rand.fork('coping'), {
      width: kb,
      gap: 0.8,
      length: [kb * 1.7, kb * 3.2],
      tones: COPING.map(tone),
      shade: tone('#2a2723'),
      light: tone('#a8a295'),
    });
  },
  draw({ ctx, points, widths, theme, rand }) {
    const line = lay(points);
    if (!line) return;
    const tone = toner(theme);
    const w = pathWidth(widths, 40);
    const { t } = line;
    const kb = clamp(w * 0.1, 2.6, 5);
    const sw = w - kb;
    const mid = kb / 2;
    strokePath(ctx, edge(t, mid, line.all).path, { color: tone(MORTAR), width: sw, cap: 'butt' });
    const slab = clamp(w * 0.55, 14, 34);
    const rows = lanes(sw, 12.5);
    rows.offsets.forEach((o, i) => {
      const e = edge(t, mid + o, line.all);
      plankRow(ctx, e.path, e.length, rand.fork(`row${i}`), {
        width: rows.pitch - 0.9,
        gap: 0.9,
        length: [slab * 0.7, slab * 1.3],
        tones: PALE.map(tone),
        shade: tone('#847e70'),
        light: tone('#f2ecdd'),
      });
    });
    const damp = edge(t, -(w / 2 - kb - 1.4), line.all);
    strokePath(ctx, damp.path, { color: rgba(tone('#55684f'), 0.24), width: 2.8, dash: scatter(rand.fork('damp'), damp.length, [16, 54], [8, 36]) });
    [-0.22, 0.2].forEach((at, i) => {
      const wobble = noise1(rand.fork(`wobble${i}`), t.length, 9);
      const e = edge(t, (s) => w * (at + 0.08 * wobble(s)), line.all);
      strokePath(ctx, e.path, { color: rgba(tone('#5f594e'), 0.55), width: 0.7, cap: 'butt', dash: scatter(rand.fork(`crack${i}`), e.length, [2, 6], [34, 110]) });
    });
    const drift = noise1(rand.fork('drift'), t.length, 13);
    const moss = edge(t, (s) => w * (0.05 + 0.3 * drift(s)), line.all);
    strokePath(ctx, moss.path, { color: rgba(tone('#8a9a66'), 0.7), width: 1.5, dash: scatter(rand.fork('lichen'), moss.length, [0.01, 0.01], [14, 46]) });

    const rb = clamp(w * 0.07, 2, 4.2);
    const reach = w / 2 - kb - rb - 1.6;
    const gap = clamp(w * 1.5, 38, 76);
    const margin = Math.min(w * 0.6, t.length / 3);
    const jitter = rand.fork('bollards');
    const posts: number[] = [];
    for (let s = margin; s <= t.length - margin; s += gap * jitter.range(0.85, 1.15)) posts.push(s);
    const at = sampler(t);
    const shadow = new Path2D();
    const body = new Path2D();
    const rim = new Path2D();
    const lit = new Path2D();
    const iron = new Path2D();
    const sheen = new Path2D();
    const ringR = clamp(rb * 0.55, 1.3, 2.4);
    posts.forEach((s, i) => {
      const p = at(s);
      const x = p.x - p.nx * reach;
      const y = p.y - p.ny * reach;
      shadow.moveTo(x + 0.9 + rb, y + 1.2);
      shadow.ellipse(x + 0.9, y + 1.2, rb * 1.05, rb * 0.9, 0, 0, Math.PI * 2);
      body.moveTo(x + rb, y);
      body.arc(x, y, rb, 0, Math.PI * 2);
      rim.moveTo(x + rb * 0.7, y);
      rim.arc(x, y, rb * 0.7, 0, Math.PI * 2);
      lit.moveTo(x - rb * 0.3 + rb * 0.28, y - rb * 0.35);
      lit.ellipse(x - rb * 0.3, y - rb * 0.35, rb * 0.28, rb * 0.22, 0, 0, Math.PI * 2);
      const half = ((posts[i + 1] ?? s + gap) + s) / 2;
      if (half < t.length - margin) {
        const q = at(half);
        const rx = q.x - q.nx * (w / 2 - kb - 3.2);
        const ry = q.y - q.ny * (w / 2 - kb - 3.2);
        iron.moveTo(rx + ringR, ry);
        iron.arc(rx, ry, ringR, 0, Math.PI * 2);
        sheen.moveTo(rx - 0.3 + ringR, ry - 0.3);
        sheen.arc(rx - 0.3, ry - 0.3, ringR, 0, Math.PI * 2);
      }
    });
    ctx.save();
    ctx.fillStyle = rgba(tone('#2a261f'), 0.35);
    ctx.fill(shadow);
    ctx.fillStyle = tone('#34332f');
    ctx.fill(body);
    ctx.strokeStyle = rgba(tone('#8d8b83'), 0.8);
    ctx.lineWidth = 0.7;
    ctx.stroke(rim);
    ctx.fillStyle = rgba(tone('#dcd9cf'), 0.85);
    ctx.fill(lit);
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = rgba(tone('#f2ecdd'), 0.5);
    ctx.stroke(sheen);
    ctx.strokeStyle = tone('#3a3935');
    ctx.stroke(iron);
    ctx.restore();
  },
});
