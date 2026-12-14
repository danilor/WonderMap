import type { Ctx2D, Rng, Vec2 } from '../kit/types';

/** What every painter of a figure needs: the context, the seeded generator and the ink. */
export interface Gfx {
  ctx: Ctx2D;
  rand: Rng;
  ink: string;
  /** Width of the ink line around a filled shape. */
  lw: number;
}

/** Sides are the ones on the screen: `L` is the lit (left) side. */
export type Side = 'L' | 'R';

export type HairStyle = 'bald' | 'short' | 'curly' | 'long' | 'bob' | 'bun' | 'braid' | 'ponytail' | 'tonsure' | 'pigtails';
export type BeardStyle = 'stubble' | 'short' | 'long' | 'moustache' | 'goatee';

export type HatKind =
  | 'straw'
  | 'cap'
  | 'beret'
  | 'hood'
  | 'bonnet'
  | 'scarf'
  | 'bandana'
  | 'headband'
  | 'helm'
  | 'kettle'
  | 'plumed'
  | 'greathelm'
  | 'pointed'
  | 'mitre'
  | 'hennin'
  | 'crown'
  | 'feathered'
  | 'oilskin'
  | 'turban';

export interface HatSpec {
  kind: HatKind;
  color?: string;
  /** Band, plume, feather, jewel… */
  accent?: string;
}

export type PropKind =
  | 'staff'
  | 'crook'
  | 'spear'
  | 'pitchfork'
  | 'rake'
  | 'scythe'
  | 'pickaxe'
  | 'hammer'
  | 'tongs'
  | 'plank'
  | 'sack'
  | 'basket'
  | 'bucket'
  | 'yoke'
  | 'sheaf'
  | 'bowl'
  | 'crutch'
  | 'ball'
  | 'hoop'
  | 'pinwheel'
  | 'loaf'
  | 'fish'
  | 'fruit'
  | 'flowers'
  | 'cheese'
  | 'mug'
  | 'purse'
  | 'coin'
  | 'lute'
  | 'flute'
  | 'rod'
  | 'net'
  | 'rope'
  | 'dagger'
  | 'sword'
  | 'sheath'
  | 'shield'
  | 'kite'
  | 'bow'
  | 'quiver'
  | 'book'
  | 'scroll'
  | 'censer'
  | 'lantern'
  | 'orb'
  | 'spark'
  | 'goblet'
  | 'fan';

export interface PropSpec {
  kind: PropKind;
  /** The hand that holds it (default `R`), or where it is worn: on the `belt` or the `back`. */
  hand?: Side | 'belt' | 'back';
  color?: string;
  accent?: string;
  /** Tilt in radians, clockwise from upright. */
  tilt?: number;
  /** A bow with the string pulled back and an arrow nocked. */
  drawn?: boolean;
}

export type PoseName =
  | 'stand'
  | 'walk'
  | 'talk'
  | 'wave'
  | 'carry'
  | 'hips'
  | 'cheer'
  | 'pray'
  | 'hold'
  | 'guard'
  | 'swing'
  | 'offer'
  | 'point'
  | 'crouch'
  | 'sit'
  | 'run'
  | 'salute'
  | 'aim'
  | 'lift'
  | 'play'
  | 'yoke';

/** Where the limbs go. Hands are offsets from their shoulder, feet from the hip (`[x, lift]`). */
export interface Pose {
  handL: Vec2;
  handR: Vec2;
  footL: Vec2;
  footR: Vec2;
  /** Sideways push of the elbows and knees (px, positive = outward). */
  elbowL?: number;
  elbowR?: number;
  kneeL?: number;
  kneeR?: number;
  /** The upper body leans forward (px). */
  lean?: number;
  /** The hips sink towards the ground (px): crouching, sitting. */
  sink?: number;
}

export type Layer =
  | { kind: 'belt'; color: string }
  | { kind: 'rope'; color: string }
  | { kind: 'apron'; color: string }
  | { kind: 'stripes'; color: string }
  | { kind: 'tabard'; color: string; emblem?: string; mark?: 'cross' | 'chevron' | 'disc' | 'bar' | 'diamond' }
  | { kind: 'stole'; color: string }
  | { kind: 'collar'; color: string }
  | { kind: 'cape'; color: string; lining?: string }
  | { kind: 'mantle'; color: string; fur?: string }
  | { kind: 'split'; color: string }
  | { kind: 'patches'; color: string };

export type OutfitKind = 'tunic' | 'dress' | 'robe' | 'armor' | 'doublet';

export interface Outfit {
  kind: OutfitKind;
  /** The main cloth. */
  body: string;
  /** Hem, cuffs and collar accents. */
  trim?: string;
  /** Trousers or hose (tunic, armor and doublet show the legs). */
  legs?: string;
  boots?: string;
  /** Default `long`. */
  sleeves?: 'long' | 'short' | 'bare';
  /** Drawn over the garment, in order (the cape goes behind). */
  layers?: readonly Layer[];
}

export interface PersonSpec {
  skin: string;
  outfit: Outfit;
  hair?: string;
  hairStyle?: HairStyle;
  beard?: BeardStyle;
  /** Defaults to the hair colour. */
  beardColor?: string;
  hat?: HatSpec;
  pose?: PoseName | Pose;
  /** Where the face looks: `front` (default), `side` (towards the right, flip to turn it) or `back`. */
  view?: 'front' | 'side' | 'back';
  items?: readonly PropSpec[];
  /** 1 is an adult (24 px tall); children are about 0.72. */
  size?: number;
  /** Head size relative to the body: children have big heads. */
  headSize?: number;
  /** Bent forward with age, 0..1. */
  stoop?: number;
  /** Width of the body: 0.9 slim, 1.2 stocky. */
  girth?: number;
  /** An open mouth: calling out or singing. */
  mouth?: 'open';
  /** Cloth over the lower face (a bandit's mask), in this colour. */
  mask?: string;
  /** Rosy cheeks. */
  blush?: boolean;
  /** `false` leaves out the ground shadow: a crowd paints all of its shadows first (`personShadow`). */
  shadow?: boolean;
}

/** The skeleton of a figure in its own frame: feet at `[0, 0]`, y grows downward, an adult stands 24 px tall. */
export interface Rig {
  head: Vec2;
  shoulderL: Vec2;
  shoulderR: Vec2;
  elbowL: Vec2;
  elbowR: Vec2;
  handL: Vec2;
  handR: Vec2;
  hipL: Vec2;
  hipR: Vec2;
  kneeL: Vec2;
  kneeR: Vec2;
  footL: Vec2;
  footR: Vec2;
  /** Horizontal shift of the face features. */
  face: number;
  /** Half the width of the shoulders. */
  half: number;
  waist: Vec2;
  hipY: number;
}
