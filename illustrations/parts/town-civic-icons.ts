import type { Ctx2D } from '../kit/types';
import { INK } from './settle-geom';

/**
 * Small pictograms for shop signs: pictures only, never letters.
 * They are drawn in a y-up frame with the origin in the middle and a unit box of 1×1 (scaled by `s`).
 */
export type IconKind =
  | 'mug' | 'tankard' | 'horseshoe' | 'anvil' | 'pretzel' | 'loaf' | 'wheat' | 'scales' | 'sack' | 'bottle' | 'spool'
  | 'ham' | 'key' | 'crown' | 'cog' | 'star' | 'barrel' | 'fish' | 'bell' | 'cheese' | 'mortar' | 'leaf' | 'apple' | 'moon' | 'shield';

interface Pen {
  ctx: Ctx2D;
  lw: number;
  ink: string;
  /** Fill the current path and outline it. */
  fill(color: string): void;
  /** Stroke the current path as an inked band `width` thick. */
  band(color: string, width: number): void;
}

type Painter = (p: Pen) => void;

const poly = (ctx: Ctx2D, pts: ReadonlyArray<readonly [number, number]>): void => {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.closePath();
};

const oval = (ctx: Ctx2D, x: number, y: number, rx: number, ry: number): void => {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
};

const ICONS: Record<IconKind, Painter> = {
  mug: ({ ctx, fill, band }) => {
    ctx.beginPath();
    ctx.arc(0.27, -0.02, 0.17, -Math.PI / 2, Math.PI / 2, false);
    band('#8a6a2f', 0.1);
    poly(ctx, [[-0.3, -0.4], [0.22, -0.4], [0.2, 0.2], [-0.28, 0.2]]);
    fill('#e3a73a');
    poly(ctx, [[-0.2, -0.3], [-0.12, -0.3], [-0.13, 0.12], [-0.2, 0.12]]);
    ctx.fillStyle = 'rgba(255,240,180,0.55)';
    ctx.fill();
    for (const [x, y, r] of [[-0.2, 0.26, 0.13], [0, 0.31, 0.16], [0.17, 0.25, 0.11]] as const) {
      oval(ctx, x, y, r, r * 0.92);
      fill('#fff8e4');
    }
  },
  tankard: ({ ctx, fill, band, lw, ink }) => {
    ctx.beginPath();
    ctx.arc(0.27, -0.04, 0.16, -Math.PI / 2, Math.PI / 2, false);
    band('#7d8794', 0.1);
    poly(ctx, [[-0.3, -0.42], [0.22, -0.42], [0.25, 0.14], [-0.3, 0.14]]);
    fill('#a9b2bd');
    poly(ctx, [[-0.3, -0.12], [0.24, -0.12], [0.24, -0.05], [-0.3, -0.05]]);
    fill('#7d8794');
    poly(ctx, [[-0.34, 0.14], [0.29, 0.14], [0.24, 0.26], [-0.3, 0.26]]);
    fill('#c9d0d8');
    poly(ctx, [[0.16, 0.26], [0.32, 0.36], [0.3, 0.4], [0.12, 0.3]]);
    fill('#7d8794');
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw;
  },
  horseshoe: ({ ctx, band }) => {
    ctx.beginPath();
    ctx.moveTo(-0.27, -0.4);
    ctx.lineTo(-0.28, -0.02);
    ctx.arc(0, -0.02, 0.28, Math.PI, 0, true);
    ctx.lineTo(0.27, -0.4);
    band('#6c7480', 0.17);
    ctx.fillStyle = '#1d160c';
    for (const [x, y] of [[-0.27, -0.2], [-0.24, 0.12], [-0.1, 0.26], [0.1, 0.26], [0.24, 0.12], [0.27, -0.2]] as const) ctx.fillRect(x - 0.025, y - 0.025, 0.05, 0.05);
  },
  anvil: ({ ctx, fill }) => {
    poly(ctx, [[-0.45, 0.2], [0.3, 0.2], [0.3, 0.08], [0.12, 0.02], [0.14, -0.14], [0.28, -0.4], [-0.3, -0.4], [-0.16, -0.14], [-0.16, 0.02], [-0.42, 0.08]]);
    fill('#7b838f');
    poly(ctx, [[-0.12, 0.2], [0.3, 0.2], [0.3, 0.14], [-0.12, 0.14]]);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fill();
  },
  pretzel: ({ ctx, band }) => {
    ctx.beginPath();
    ctx.moveTo(-0.3, -0.34);
    ctx.bezierCurveTo(-0.5, 0.0, -0.3, 0.4, 0, 0.3);
    ctx.bezierCurveTo(0.3, 0.4, 0.5, 0.0, 0.3, -0.34);
    band('#a8672a', 0.15);
    ctx.beginPath();
    ctx.moveTo(-0.28, 0.0);
    ctx.bezierCurveTo(-0.1, -0.12, 0.1, -0.18, 0.3, -0.34);
    ctx.moveTo(0.28, 0.0);
    ctx.bezierCurveTo(0.1, -0.12, -0.1, -0.18, -0.3, -0.34);
    band('#c98539', 0.12);
    ctx.fillStyle = '#fff4d8';
    for (const [x, y] of [[-0.36, 0.14], [-0.2, 0.3], [0.18, 0.3], [0.36, 0.14], [0, -0.06]] as const) ctx.fillRect(x - 0.025, y - 0.025, 0.05, 0.05);
  },
  loaf: ({ ctx, fill }) => {
    oval(ctx, 0, -0.04, 0.46, 0.27);
    fill('#d8943f');
    ctx.strokeStyle = '#8a5a22';
    ctx.lineWidth = 0.06;
    ctx.beginPath();
    for (const x of [-0.24, -0.02, 0.2]) {
      ctx.moveTo(x - 0.08, -0.12);
      ctx.lineTo(x + 0.08, 0.08);
    }
    ctx.stroke();
  },
  wheat: ({ ctx, fill, band }) => {
    ctx.beginPath();
    ctx.moveTo(0, -0.46);
    ctx.lineTo(0, 0.3);
    band('#c8a24a', 0.07);
    for (let i = 0; i < 4; i++) {
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * 0.07, 0.34 - i * 0.14);
        ctx.rotate(-side * 0.5);
        oval(ctx, 0, 0, 0.07, 0.13);
        fill('#e6c35a');
        ctx.restore();
      }
    }
    oval(ctx, 0, 0.44, 0.065, 0.12);
    fill('#e6c35a');
  },
  scales: ({ ctx, fill, band, lw, ink }) => {
    ctx.beginPath();
    ctx.moveTo(0, -0.42);
    ctx.lineTo(0, 0.38);
    band('#3a3f47', 0.08);
    ctx.beginPath();
    ctx.moveTo(-0.42, 0.28);
    ctx.lineTo(0.42, 0.28);
    band('#3a3f47', 0.06);
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw;
    ctx.beginPath();
    for (const x of [-0.4, 0.4]) {
      ctx.moveTo(x, 0.28);
      ctx.lineTo(x - 0.15, -0.1);
      ctx.moveTo(x, 0.28);
      ctx.lineTo(x + 0.15, -0.1);
    }
    ctx.stroke();
    for (const x of [-0.4, 0.4]) {
      ctx.beginPath();
      ctx.arc(x, -0.1, 0.19, Math.PI, 0, true);
      ctx.closePath();
      fill('#e0b64a');
    }
    oval(ctx, 0, -0.42, 0.07, 0.07);
    fill('#e0b64a');
  },
  sack: ({ ctx, fill, band }) => {
    ctx.beginPath();
    ctx.moveTo(-0.14, 0.3);
    ctx.bezierCurveTo(-0.5, 0.0, -0.5, -0.42, 0, -0.42);
    ctx.bezierCurveTo(0.5, -0.42, 0.5, 0.0, 0.14, 0.3);
    ctx.closePath();
    fill('#d6bb82');
    poly(ctx, [[-0.2, 0.28], [0.2, 0.28], [0.3, 0.44], [0.08, 0.36], [-0.08, 0.36], [-0.3, 0.44]]);
    fill('#d6bb82');
    ctx.beginPath();
    ctx.moveTo(-0.15, 0.3);
    ctx.lineTo(0.15, 0.3);
    band('#8a4a2c', 0.07);
  },
  bottle: ({ ctx, fill }) => {
    ctx.beginPath();
    ctx.arc(0, -0.15, 0.3, 0, Math.PI * 2);
    fill('#5fbf7a');
    poly(ctx, [[-0.09, 0.1], [0.09, 0.1], [0.09, 0.34], [-0.09, 0.34]]);
    fill('#9ed8b0');
    poly(ctx, [[-0.12, 0.34], [0.12, 0.34], [0.1, 0.46], [-0.1, 0.46]]);
    fill('#b8804a');
    ctx.beginPath();
    ctx.arc(0, -0.15, 0.29, Math.PI + 0.3, Math.PI * 2 - 0.3, false);
    ctx.closePath();
    ctx.fillStyle = 'rgba(30,110,70,0.5)';
    ctx.fill();
    oval(ctx, -0.12, -0.04, 0.06, 0.09);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fill();
  },
  spool: ({ ctx, fill, band }) => {
    poly(ctx, [[-0.2, -0.4], [0.2, -0.4], [0.2, -0.3], [-0.2, -0.3]]);
    fill('#b8804a');
    poly(ctx, [[-0.2, 0.3], [0.2, 0.3], [0.2, 0.4], [-0.2, 0.4]]);
    fill('#b8804a');
    poly(ctx, [[-0.16, -0.3], [0.16, -0.3], [0.16, 0.3], [-0.16, 0.3]]);
    fill('#c43c3c');
    ctx.beginPath();
    for (let y = -0.24; y < 0.3; y += 0.1) {
      ctx.moveTo(-0.16, y);
      ctx.lineTo(0.16, y + 0.05);
    }
    band('rgba(120,20,20,0.7)', 0.02);
    ctx.beginPath();
    ctx.moveTo(0.1, 0.4);
    ctx.bezierCurveTo(0.3, 0.5, 0.5, 0.3, 0.4, 0.1);
    band('#c43c3c', 0.04);
  },
  ham: ({ ctx, fill }) => {
    ctx.beginPath();
    ctx.moveTo(-0.45, -0.02);
    ctx.bezierCurveTo(-0.4, 0.34, 0.1, 0.34, 0.3, 0.12);
    ctx.bezierCurveTo(0.42, -0.08, 0.3, -0.34, 0.0, -0.34);
    ctx.bezierCurveTo(-0.3, -0.34, -0.5, -0.2, -0.45, -0.02);
    fill('#c9605a');
    poly(ctx, [[0.28, 0.12], [0.44, 0.22], [0.5, 0.14], [0.4, 0.02]]);
    fill('#f3e8d0');
    oval(ctx, -0.12, 0.0, 0.2, 0.12);
    ctx.fillStyle = 'rgba(255,200,190,0.45)';
    ctx.fill();
  },
  key: ({ ctx, fill }) => {
    oval(ctx, -0.22, 0.14, 0.2, 0.2);
    fill('#e0b64a');
    oval(ctx, -0.22, 0.14, 0.08, 0.08);
    ctx.fillStyle = '#1d160c';
    ctx.fill();
    poly(ctx, [[-0.08, 0.1], [0.42, -0.4], [0.5, -0.32], [0.04, 0.18]]);
    fill('#e0b64a');
    poly(ctx, [[0.2, -0.22], [0.3, -0.12], [0.2, -0.04], [0.12, -0.14]]);
    fill('#e0b64a');
  },
  crown: ({ ctx, fill }) => {
    poly(ctx, [[-0.42, -0.3], [-0.46, 0.22], [-0.24, 0.02], [-0.1, 0.3], [0, 0.04], [0.1, 0.3], [0.24, 0.02], [0.46, 0.22], [0.42, -0.3]]);
    fill('#e8bf42');
    poly(ctx, [[-0.42, -0.3], [0.42, -0.3], [0.42, -0.18], [-0.42, -0.18]]);
    fill('#c99a2e');
    for (const [x, c] of [[-0.24, '#c43c3c'], [0, '#3c7ac4'], [0.24, '#c43c3c']] as const) {
      oval(ctx, x, -0.24, 0.05, 0.05);
      ctx.fillStyle = c;
      ctx.fill();
    }
  },
  cog: ({ ctx, fill }) => {
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r = i % 2 ? 0.34 : 0.46;
      const a2 = a + Math.PI / 16;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.lineTo(Math.cos(a2) * r, Math.sin(a2) * r);
    }
    ctx.closePath();
    fill('#8c96a3');
    oval(ctx, 0, 0, 0.15, 0.15);
    ctx.fillStyle = '#1d160c';
    ctx.fill();
  },
  star: ({ ctx, fill }) => {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? 0.2 : 0.47;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    fill('#f0c93c');
  },
  barrel: ({ ctx, fill, band }) => {
    ctx.beginPath();
    ctx.moveTo(-0.28, 0.4);
    ctx.bezierCurveTo(-0.5, 0.15, -0.5, -0.15, -0.28, -0.4);
    ctx.lineTo(0.28, -0.4);
    ctx.bezierCurveTo(0.5, -0.15, 0.5, 0.15, 0.28, 0.4);
    ctx.closePath();
    fill('#b27a43');
    for (const y of [-0.24, 0.24]) {
      ctx.beginPath();
      ctx.moveTo(-0.44, y);
      ctx.lineTo(0.44, y);
      band('#4b4f58', 0.07);
    }
    ctx.beginPath();
    ctx.moveTo(0, -0.4);
    ctx.lineTo(0, 0.4);
    band('rgba(60,36,16,0.45)', 0.025);
  },
  fish: ({ ctx, fill }) => {
    ctx.beginPath();
    ctx.moveTo(-0.46, 0);
    ctx.bezierCurveTo(-0.25, 0.3, 0.15, 0.3, 0.28, 0);
    ctx.bezierCurveTo(0.15, -0.3, -0.25, -0.3, -0.46, 0);
    fill('#7fb2d6');
    poly(ctx, [[0.24, 0], [0.5, 0.24], [0.44, 0], [0.5, -0.24]]);
    fill('#5f93b8');
    oval(ctx, -0.3, 0.05, 0.04, 0.04);
    ctx.fillStyle = '#1d160c';
    ctx.fill();
  },
  bell: ({ ctx, fill }) => {
    ctx.beginPath();
    ctx.moveTo(-0.42, -0.28);
    ctx.bezierCurveTo(-0.3, -0.2, -0.28, 0.1, -0.2, 0.28);
    ctx.bezierCurveTo(-0.1, 0.46, 0.1, 0.46, 0.2, 0.28);
    ctx.bezierCurveTo(0.28, 0.1, 0.3, -0.2, 0.42, -0.28);
    ctx.closePath();
    fill('#e0b64a');
    oval(ctx, 0, -0.36, 0.1, 0.09);
    fill('#7d5a22');
  },
  cheese: ({ ctx, fill }) => {
    poly(ctx, [[-0.46, -0.2], [0.46, -0.2], [0.46, 0.0], [-0.46, 0.0]]);
    fill('#e6c04d');
    poly(ctx, [[-0.46, 0.0], [0.46, 0.0], [0.1, 0.3]]);
    fill('#f3d96d');
    for (const [x, y] of [[-0.3, -0.1], [-0.05, -0.12], [0.25, -0.08], [0.0, 0.08]] as const) {
      oval(ctx, x, y, 0.06, 0.05);
      ctx.fillStyle = '#b8902a';
      ctx.fill();
    }
  },
  mortar: ({ ctx, fill }) => {
    poly(ctx, [[-0.42, 0.0], [0.42, 0.0], [0.3, -0.34], [0.18, -0.4], [-0.18, -0.4], [-0.3, -0.34]]);
    fill('#9aa0a8');
    poly(ctx, [[0.0, -0.02], [0.1, 0.0], [0.38, 0.46], [0.28, 0.5]]);
    fill('#d6c9a8');
    oval(ctx, 0, 0, 0.42, 0.07);
    fill('#6e747c');
  },
  leaf: ({ ctx, fill, band }) => {
    ctx.beginPath();
    ctx.moveTo(-0.4, -0.4);
    ctx.bezierCurveTo(-0.5, 0.2, -0.1, 0.5, 0.4, 0.4);
    ctx.bezierCurveTo(0.5, -0.1, 0.1, -0.5, -0.4, -0.4);
    ctx.closePath();
    fill('#5faa4e');
    ctx.beginPath();
    ctx.moveTo(-0.4, -0.4);
    ctx.lineTo(0.28, 0.28);
    band('#2f6a2c', 0.045);
  },
  apple: ({ ctx, fill, band }) => {
    ctx.beginPath();
    ctx.moveTo(0, 0.26);
    ctx.bezierCurveTo(-0.2, 0.42, -0.5, 0.2, -0.42, -0.1);
    ctx.bezierCurveTo(-0.36, -0.42, -0.1, -0.46, 0, -0.34);
    ctx.bezierCurveTo(0.1, -0.46, 0.36, -0.42, 0.42, -0.1);
    ctx.bezierCurveTo(0.5, 0.2, 0.2, 0.42, 0, 0.26);
    fill('#d04a3c');
    ctx.beginPath();
    ctx.moveTo(0, 0.26);
    ctx.lineTo(0.03, 0.46);
    band('#5a3a1c', 0.06);
    oval(ctx, 0.14, 0.36, 0.13, 0.07);
    fill('#5faa4e');
  },
  moon: ({ ctx, fill }) => {
    ctx.beginPath();
    ctx.arc(0, 0, 0.42, Math.PI * 0.32, Math.PI * 1.68, false);
    ctx.bezierCurveTo(-0.2, -0.25, -0.2, 0.25, 0.22, 0.38);
    ctx.closePath();
    fill('#f0d98a');
  },
  shield: ({ ctx, fill }) => {
    ctx.beginPath();
    ctx.moveTo(-0.38, 0.4);
    ctx.lineTo(0.38, 0.4);
    ctx.lineTo(0.38, -0.05);
    ctx.quadraticCurveTo(0.34, -0.3, 0, -0.46);
    ctx.quadraticCurveTo(-0.34, -0.3, -0.38, -0.05);
    ctx.closePath();
    fill('#4d6fa0');
    poly(ctx, [[-0.06, 0.4], [0.06, 0.4], [0.06, -0.42], [-0.06, -0.42]]);
    fill('#e0b64a');
    poly(ctx, [[-0.38, 0.1], [0.38, 0.1], [0.38, 0.22], [-0.38, 0.22]]);
    fill('#e0b64a');
  },
};

/** Draw an icon in the current y-up frame, centred on the origin and `s` units wide. */
export function drawIcon(ctx: Ctx2D, kind: IconKind, s: number, ink = INK): void {
  const lw = Math.max(0.05, 0.85 / s);
  ctx.save();
  ctx.scale(s, s);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const pen: Pen = {
    ctx,
    lw,
    ink,
    fill(color) {
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = lw;
      ctx.stroke();
    },
    band(color, width) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = width + lw * 2;
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    },
  };
  ICONS[kind](pen);
  ctx.restore();
}

/** An icon on a flat screen-space spot (y points down there, so the frame is flipped). */
export function iconAt(ctx: Ctx2D, kind: IconKind, x: number, y: number, s: number, ink = INK): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, -1);
  drawIcon(ctx, kind, s, ink);
  ctx.restore();
}
