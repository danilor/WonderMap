import { definePathStyle } from '../kit/define';
import { WOODS } from '../parts/town-fortify-wood';
import { drawPalisade } from '../parts/upright-palisade';

const HEIGHT = 40;

export default definePathStyle({
  id: 'wall.palisade',
  name: 'Palisade',
  icon: 'grip-vertical',
  // The path is as wide as the logs are thick.
  width: 8,
  minWidth: 5,
  maxWidth: 12,
  order: 112,
  straight: true,
  piece: 60,
  rise: HEIGHT + 12,
  maps: ['town'],
  blurb: 'A wall of sharpened logs, lashed together. Taller posts mark where it turns or ends.',
  draw: (p) => drawPalisade(p, { woods: [WOODS.oak, WOODS.oak, WOODS.dark, WOODS.grey], height: HEIGHT, jitter: 2.5, tip: 4.2, lashings: [0.26, 0.62] }),
});
