import { definePathStyle } from '../kit/define';
import { WALL } from '../parts/building';
import { BLOCK, COURSE, MERLON, WALL_H } from '../parts/town-fortify';
import { drawStoneWall } from '../parts/upright-stone';

export default definePathStyle({
  id: 'wall.stone',
  name: 'Town wall',
  icon: 'bricks',
  // The path is as wide as the wall is thick: 30 px of ground look 18 px deep on the screen, the width of the wall walk.
  width: 30,
  minWidth: 20,
  maxWidth: 44,
  order: 110,
  straight: true,
  piece: 72,
  rise: WALL_H + MERLON.h + 14,
  maps: ['town'],
  blurb: 'A crenellated stone wall with a wall walk. Bends become round piers.',
  draw: (p) => drawStoneWall(p, { stone: WALL.stone, height: WALL_H, merlon: MERLON, course: COURSE, block: BLOCK, weather: 0.4 }),
});
