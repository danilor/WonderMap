import { defineSymbol } from '../../kit/define';
import { drawSpider, SPIDER_SIZE } from '../../parts/creature-spider';
import type { SpiderLook } from '../../parts/creature-spider';
import { drawWebSpider } from '../../parts/creature-spider-web';
import type { WebLook } from '../../parts/creature-spider-web';
import { makePen } from '../../parts/ship-types';

const WIDOW: SpiderLook = {
  head: '#38364a',
  body: '#2a2937',
  leg: '#3d3b50',
  eye: '#ff5a36',
  mark: { kind: 'hourglass', color: '#d3281c' },
  gloss: 0.9,
  legWidth: 4,
  thorax: [86, 58, 17.5, 14],
  abdomen: [46, 38, 27, 24, 0.12, 0.2],
  near: [
    { foot: [132, 78], lift: 30, bias: 0.6 },
    { foot: [114, 91], lift: 40, bias: 0.5 },
    { foot: [44, 91], lift: 18, bias: 0.4 },
    { foot: [12, 84], lift: 8, bias: 0.5 },
  ],
  far: [
    { foot: [120, 70], lift: 30, bias: 0.55 },
    { foot: [98, 83], lift: 42, bias: 0.45 },
    { foot: [38, 82], lift: 26, bias: 0.4 },
    { foot: [6, 76], lift: 14, bias: 0.5 },
  ],
};

const TARANTULA: SpiderLook = {
  head: '#8a6240',
  body: '#76512f',
  leg: '#8d6a45',
  eye: '#f3d34a',
  knee: '#e0913d',
  fur: '#b88a58',
  mark: { kind: 'chevron', color: '#4d3320' },
  mirror: true,
  legWidth: 5.2,
  thorax: [84, 62, 19, 15],
  abdomen: [48, 54, 23, 20, 0.05, 0.1],
  near: [
    { foot: [130, 78], lift: 14, bias: 0.55 },
    { foot: [114, 90], lift: 22, bias: 0.45 },
    { foot: [44, 90], lift: 16, bias: 0.45 },
    { foot: [10, 80], lift: 10, bias: 0.5 },
  ],
  far: [
    { foot: [120, 70], lift: 14, bias: 0.55 },
    { foot: [100, 82], lift: 24, bias: 0.45 },
    { foot: [36, 82], lift: 18, bias: 0.45 },
    { foot: [6, 72], lift: 10, bias: 0.5 },
  ],
};

const JUNGLE: SpiderLook = {
  head: '#c9a93c',
  body: '#d8bd48',
  leg: '#7ea03c',
  band: '#2f4a22',
  eye: '#d4ff4a',
  mark: { kind: 'stripes', color: '#2e4a24' },
  gloss: 0.35,
  legWidth: 3,
  thorax: [87, 58, 15, 12.2],
  abdomen: [50, 44, 28, 17, 0, 0.5],
  near: [
    { foot: [130, 82], lift: 42, bias: 0.5 },
    { foot: [116, 92], lift: 50, bias: 0.45 },
    { foot: [40, 92], lift: 44, bias: 0.4 },
    { foot: [8, 84], lift: 34, bias: 0.5 },
  ],
  far: [
    { foot: [124, 72], lift: 40, bias: 0.5 },
    { foot: [104, 84], lift: 48, bias: 0.45 },
    { foot: [30, 84], lift: 42, bias: 0.4 },
    { foot: [4, 74], lift: 30, bias: 0.5 },
  ],
};

const WEB: WebLook = { head: '#5b4180', body: '#75509c', leg: '#503a6e', eye: '#d8ff3a', spot: '#eadcff' };

const LOOKS: SpiderLook[] = [WIDOW, TARANTULA, JUNGLE];

/** Four giant spiders: a black widow, a furry tarantula, a banded jungle spider and a purple one in its web. */
const spider = defineSymbol({
  id: 'creature.spider',
  name: 'Giant Spider',
  category: 'creatures',
  size: SPIDER_SIZE,
  anchor: [0.5, 0.9],
  order: 33,
  tags: ['spider', 'arachnid', 'monster', 'web', 'tarantula', 'widow', 'creature', 'legs'],
  placement: 'land',
  rotatable: false,
  layer: 'object',
  variants: 4,
  draw({ ctx, rand, variant }) {
    const pen = makePen(ctx, rand);
    if (variant % 4 === 3) drawWebSpider(pen, WEB);
    else drawSpider(pen, LOOKS[variant % 4]!);
  },
});

export default spider;
