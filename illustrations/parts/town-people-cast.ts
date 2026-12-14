import { defineSymbol } from '../kit/define';
import type { SymbolDef } from '../kit/types';
import { drawPerson } from './town-people';
import { castFor } from './town-people-palette';
import type { Cast } from './town-people-palette';
import type { BeardStyle, HairStyle, HatSpec, Layer, PersonSpec, Pose, PoseName, PropSpec } from './town-people-types';

/** The part of a variant that a role tabulates: how the figure stands, what it wears on the head and holds. */
export interface Look {
  pose: PoseName | Pose;
  hair: HairStyle;
  beard?: BeardStyle;
  hat?: HatSpec;
  items?: readonly PropSpec[];
  layers?: readonly Layer[];
  /** Looks to the right (the symbol's flip turns it); the default faces the viewer. */
  side?: boolean;
}

/** Everything of a spec that comes straight from the cast and a look; the role adds the outfit. */
export function lookSpec(c: Cast, look: Look): Omit<PersonSpec, 'outfit'> {
  return {
    skin: c.skin,
    hair: c.hair,
    hairStyle: look.hair,
    beard: look.beard,
    hat: look.hat,
    pose: look.pose,
    view: look.side ? 'side' : 'front',
    items: look.items,
  };
}

export interface PersonSymbol {
  id: string;
  name: string;
  size: readonly [number, number];
  /** The feet; default `[0.5, 0.92]`. */
  anchor?: readonly [number, number];
  variants: number;
  order: number;
  tags: readonly string[];
  /** The look of variant `c.v`: skin, hair and cloth colours come from the cast, the rest is the role's. */
  person(c: Cast): PersonSpec;
}

/** One `people` symbol: a single figure drawn by `drawPerson`, centred on its anchor so a flip mirrors it in place. */
export function personSymbol(d: PersonSymbol): SymbolDef {
  const anchor = d.anchor ?? [0.5, 0.92];
  return defineSymbol({
    id: d.id,
    name: d.name,
    category: 'people',
    size: d.size,
    anchor,
    variants: d.variants,
    layer: 'object',
    order: d.order,
    tags: ['person', 'people', 'figure', 'npc', ...d.tags],
    placement: 'land',
    draw({ ctx, w, h, rand, variant }) {
      drawPerson(ctx, rand, d.person(castFor(d.id, variant, rand)), w * anchor[0], h * anchor[1]);
    },
  });
}
