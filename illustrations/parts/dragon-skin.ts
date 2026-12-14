/** Colours of one kind of dragon, shared by the flying dragon and the sleeper in the lair. */
export interface DragonSkin {
  /** Scales on the back. */
  body: string;
  /** Pale throat and belly. */
  belly: string;
  /** Wing membrane. */
  membrane: string;
  /** How opaque the membrane is: frost wings are translucent. */
  membraneAlpha: number;
  /** Finger bones of the wings. */
  bone: string;
  /** Horns, spines and claws. */
  horn: string;
  eye: string;
  /** Glow of embers or frost along the veins and in the maw. */
  glow?: string;
}

export const DRAGON_SKINS = {
  red: { body: '#b8372b', belly: '#ecca8a', membrane: '#d8603f', membraneAlpha: 1, bone: '#8a2b25', horn: '#eedcae', eye: '#ffd23a' },
  green: { body: '#3f8a52', belly: '#dfe29a', membrane: '#79ab52', membraneAlpha: 1, bone: '#2f6a3e', horn: '#e2d8a2', eye: '#f6e44e' },
  frost: { body: '#6f9fd2', belly: '#e9f5fc', membrane: '#a5d3ee', membraneAlpha: 0.8, bone: '#4f7fb5', horn: '#f3fbff', eye: '#7aeaff', glow: '#b8f2ff' },
  ember: { body: '#3a343e', belly: '#7a5048', membrane: '#52333b', membraneAlpha: 1, bone: '#2a2328', horn: '#9a8574', eye: '#ffa22e', glow: '#ff7a1c' },
  gold: { body: '#cfa23c', belly: '#f4e3a2', membrane: '#b87a30', membraneAlpha: 1, bone: '#7a4a22', horn: '#6d4727', eye: '#e8452c' },
} as const satisfies Record<string, DragonSkin>;
