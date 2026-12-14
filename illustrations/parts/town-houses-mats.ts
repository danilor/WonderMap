import type { RoofMat } from './town-houses-roofs';

/** Roof materials and a few colours shared by the house symbols. */

export const thatch = (color = '#c9a45c'): RoofMat => ({ kind: 'thatch', color });
export const tile = (color: string, alt?: string, moss?: number): RoofMat => ({ kind: 'tile', color, alt, moss });
export const slate = (color = '#68727e', moss?: number): RoofMat => ({ kind: 'slate', color, moss });
export const shingle = (color = '#8a6a45', moss?: number): RoofMat => ({ kind: 'shingle', color, moss });
export const turf = (color = '#6f8f46'): RoofMat => ({ kind: 'turf', color });
export const sheet = (color = '#8a8f93'): RoofMat => ({ kind: 'sheet', color });

/** Window frames and trim. */
export const WHITE = '#f1e8d4';
export const BROWN = '#7b5c3a';
export const GREEN = '#5d7f5c';
export const BLUE = '#4f6f8f';
export const RED = '#9b3f34';
