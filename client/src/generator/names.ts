import { combineSeed, createRng } from '@wondermap/illustrations/kit';
import type { Rng } from '@wondermap/illustrations/kit';

/**
 * Names for a generated world, made up from the seed. Every world has a main tongue and a second one, so that its
 * places sound like they belong together; the lands, seas and wilds are named in plain English around them
 * ("The Whispering Wood"), the way the names on a hand-drawn map often are.
 */

export type NameKind =
  | 'world'
  | 'land'
  | 'isle'
  | 'sea'
  | 'mountains'
  | 'forest'
  | 'desert'
  | 'swamp'
  | 'tundra'
  | 'river'
  | 'lake'
  | 'city'
  | 'town'
  | 'village'
  | 'castle'
  | 'port'
  | 'landmark';

export interface Namer {
  /** A name that no earlier call returned (as far as the tongues allow). `asset` tells which landmark a name is for. */
  name(kind: NameKind, asset?: string): string;
}

/** A tongue builds words from syllables that already sound right, so that any pair of them makes a name. */
interface Tongue {
  starts: readonly string[];
  middles: readonly string[];
  endings: readonly string[];
}

const TONGUES: readonly Tongue[] = [
  {
    starts: ['Bran', 'Dag', 'Eir', 'Fen', 'Gor', 'Hal', 'Jarl', 'Kar', 'Lund', 'Mor', 'Nor', 'Ost', 'Rag', 'Sig', 'Sten', 'Tor', 'Ulf', 'Val', 'Vik', 'Skar', 'Thor', 'Gunn', 'Bor', 'Rol', 'Frey', 'Sol', 'Ask', 'Brim', 'Kald', 'Vol', 'Strand', 'Eld'],
    middles: ['a', 'i', 'o', 'e', 'an', 'ar', 'er', 'or', 'en', 'el', 'al', 'in', 'ul'],
    endings: ['dal', 'heim', 'gard', 'mark', 'vik', 'by', 'ness', 'fell', 'berg', 'holm', 'stad', 'fors', 'vald', 'mund', 'dor', 'sund'],
  },
  {
    starts: ['Ael', 'Ar', 'Cal', 'Cel', 'Eil', 'El', 'Fael', 'Gal', 'Il', 'Ith', 'Lor', 'Lun', 'Mel', 'Nim', 'Nev', 'Sil', 'Sy', 'Tal', 'Thal', 'Van', 'Vael', 'Eth', 'Mir', 'Lis', 'Cir', 'Ela', 'Ola', 'Ana', 'Iri', 'Ami', 'Tha', 'Fen'],
    middles: ['a', 'i', 'o', 'e', 'an', 'ar', 'el', 'il', 'or', 'ael', 'ith', 'ri', 'li'],
    endings: ['iel', 'wen', 'dor', 'ion', 'anor', 'ithil', 'lond', 'las', 'wyn', 'alis', 'eth', 'orn', 'indel', 'ariel', 'ean', 'ara', 'ora', 'essa'],
  },
  {
    starts: ['Aur', 'Cas', 'Cor', 'Dal', 'Dem', 'Fab', 'Gal', 'Hel', 'Iul', 'Lav', 'Mar', 'Nov', 'Oct', 'Pol', 'Rav', 'Sal', 'Tar', 'Ver', 'Zen', 'Ant', 'Bel', 'Cyr', 'Lys', 'Tyr', 'Pel', 'Cal', 'Sar', 'Ter', 'Mel', 'Pan', 'Ion'],
    middles: ['a', 'i', 'o', 'e', 'an', 'ar', 'el', 'on', 'ul', 'ol', 'it', 'am'],
    endings: ['ium', 'ia', 'polis', 'ona', 'ara', 'is', 'on', 'ica', 'entum', 'anum', 'ora', 'ea', 'ene', 'os'],
  },
  {
    starts: ['Aber', 'Bal', 'Bryn', 'Car', 'Dun', 'Glen', 'Inver', 'Kil', 'Lan', 'Mor', 'Nan', 'Pen', 'Strath', 'Tre', 'Craig', 'Dal', 'Drum', 'Gwyn', 'Llan', 'Rhos', 'Tyn', 'Ard', 'Bren', 'Cil', 'Eil', 'Fin', 'Gar', 'Kin', 'Lis', 'Mal', 'Ben', 'Cor'],
    middles: ['a', 'i', 'o', 'e', 'an', 'ar', 'en', 'er', 'on', 'al', 'in', 'wyn'],
    endings: ['more', 'mor', 'nagh', 'dun', 'wick', 'wyn', 'bryn', 'garth', 'loch', 'ness', 'don', 'ar', 'an', 'ach', 'aig', 'rig', 'ven', 'wen'],
  },
  {
    starts: ['Ab', 'Amr', 'Bar', 'Dar', 'Far', 'Hab', 'Jah', 'Kar', 'Kha', 'Mar', 'Nas', 'Qas', 'Rab', 'Sah', 'Tar', 'Zar', 'Zan', 'Ish', 'Sam', 'Tab', 'Bas', 'Sul', 'Nef', 'Mah', 'Zul', 'Tam', 'Ras', 'Hal', 'Jab', 'Kad'],
    middles: ['a', 'i', 'u', 'ar', 'am', 'an', 'ir', 'al', 'ad', 'ak', 'ur'],
    endings: ['abad', 'ar', 'esh', 'ir', 'um', 'ara', 'azar', 'ahn', 'ek', 'ul', 'iya', 'ra', 'mir', 'sheh', 'ban', 'dun', 'kand', 'stan'],
  },
];

const ADJECTIVES: Record<'sea' | 'mountains' | 'forest' | 'desert' | 'swamp' | 'tundra' | 'river' | 'lake' | 'landmark', readonly string[]> = {
  sea: ['Silver', 'Sapphire', 'Emerald', 'Silent', 'Stormy', 'Grey', 'Turquoise', 'Sunless', 'Restless', 'Gilded', 'Endless', 'Shrouded'],
  mountains: ['Misty', 'Grey', 'Black', 'Iron', 'Storm', 'Shattered', 'Frozen', 'Crimson', 'Howling', 'Broken', 'Sleeping', 'White'],
  forest: ['Whispering', 'Silent', 'Ancient', 'Dark', 'Green', 'Verdant', 'Shrouded', 'Weeping', 'Lonely', 'Autumn', 'Twilight', 'Hollow'],
  desert: ['Burning', 'Golden', 'Red', 'Scorched', 'Endless', 'Parched', 'Whispering', 'Shifting', 'Barren', 'Dead'],
  swamp: ['Grey', 'Weeping', 'Dismal', 'Drowned', 'Sunken', 'Rotting', 'Misty', 'Black', 'Forgotten'],
  tundra: ['Frozen', 'White', 'Pale', 'Silent', 'Howling', 'Bitter', 'Barren', 'Winter'],
  river: ['Silver', 'Swift', 'Winding', 'Slow', 'Quiet', 'Amber', 'Bright', 'Cold', 'Grey'],
  lake: ['Mirror', 'Silver', 'Still', 'Glass', 'Deep', 'Lonely', 'Moon', 'Sleeping'],
  landmark: ['Ancient', 'Silent', 'Forgotten', 'Weeping', 'Lonely', 'Shattered', 'Sunken', 'Hollow', 'Black', 'Pale'],
};

/** The first half of a compound name ("Thornbury") and the last halves of the names of towns, castles and harbours. */
const HEADS = ['Iron', 'Storm', 'Frost', 'Grey', 'Black', 'Stone', 'Raven', 'Dragon', 'Wolf', 'Snow', 'Sun', 'Moon', 'Star', 'Oak', 'Ash', 'Thorn', 'Elder', 'Hawk', 'Bear', 'Fox', 'Silver', 'Gold', 'Red', 'White', 'Green', 'Wind', 'Shadow', 'Cinder'];
const TOWN_TAILS = ['ford', 'ton', 'wick', 'bury', 'stead', 'field', 'bridge', 'dale', 'wood', 'gate', 'combe', 'thorpe', 'worth', 'well', 'hall'];
const HOLD_TAILS = ['hold', 'watch', 'guard', 'crag', 'wall', 'rock', 'spire'];
const HARBOUR_TAILS = ['haven', 'port', 'harbour', 'quay', 'mouth', 'wharf'];
const PEAK_TAILS = ['peak', 'spine', 'crown', 'fang', 'horn', 'tooth', 'watch', 'crag', 'fell', 'tor'];
const SEA_OF = ['Storms', 'Sorrows', 'Whispers', 'Glass', 'Stars', 'Shadows', 'Mists', 'Tides', 'Bones'];

/** What a name is made of: words from the tongues of the world and from plain English. */
interface Parts {
  /** A full word of the tongue, such as "Branadal". */
  word(): string;
  /** A short word to use as a name inside a longer one ("Bran Sea", "Lake Silwen"). */
  short(): string;
  pick<T>(list: readonly T[]): T;
}

type Pattern = (p: Parts) => string;

function adjective(kind: keyof typeof ADJECTIVES): (p: Parts) => string {
  return (p) => p.pick(ADJECTIVES[kind]);
}

const PATTERNS: Record<Exclude<NameKind, 'landmark'>, Pattern[]> = {
  world: [(p) => p.word(), (p) => p.word(), (p) => `The Realm of ${p.word()}`, (p) => `The Lands of ${p.word()}`, (p) => `The Kingdom of ${p.word()}`],
  land: [(p) => p.word()],
  isle: [(p) => `Isle of ${p.short()}`, (p) => `${p.short()} Isle`, (p) => `The ${p.pick(ADJECTIVES.sea)} Isle`],
  sea: [
    (p) => `The ${adjective('sea')(p)} Sea`,
    (p) => `${p.short()} Sea`,
    (p) => `Sea of ${p.pick(SEA_OF)}`,
    (p) => `The ${p.short()} Gulf`,
    (p) => `${p.short()} Bay`,
    (p) => `The ${adjective('sea')(p)} Deep`,
  ],
  mountains: [
    (p) => `The ${adjective('mountains')(p)} Mountains`,
    (p) => `${p.short()} Mountains`,
    (p) => `The ${p.pick(HEADS)}${p.pick(PEAK_TAILS)} Mountains`,
    (p) => `${p.short()} Range`,
    (p) => `The ${adjective('mountains')(p)} Peaks`,
  ],
  forest: [
    (p) => `The ${adjective('forest')(p)} Wood`,
    (p) => `${p.short()}wood`,
    (p) => `${p.short()} Forest`,
    (p) => `The ${adjective('forest')(p)} Weald`,
    (p) => `The ${p.pick(HEADS)} Woods`,
    (p) => `${p.short()} Thicket`,
  ],
  desert: [
    (p) => `The ${adjective('desert')(p)} Sands`,
    (p) => `${p.short()} Desert`,
    (p) => `The ${adjective('desert')(p)} Waste`,
    (p) => `The Sands of ${p.short()}`,
    (p) => `${p.short()} Dunes`,
  ],
  swamp: [
    (p) => `The ${adjective('swamp')(p)} Mire`,
    (p) => `${p.short()} Marsh`,
    (p) => `The Fens of ${p.short()}`,
    (p) => `The ${adjective('swamp')(p)} Fen`,
    (p) => `${p.short()} Bog`,
  ],
  tundra: [(p) => `The ${adjective('tundra')(p)} Wastes`, (p) => `The ${p.short()} Steppe`, (p) => `The ${adjective('tundra')(p)} Reach`, (p) => `${p.short()} Barrens`],
  river: [(p) => `${p.short()} River`, (p) => `River ${p.short()}`, (p) => `The ${adjective('river')(p)} Water`, (p) => `${p.short()} Water`],
  lake: [(p) => `Lake ${p.short()}`, (p) => `${p.short()} Water`, (p) => `The ${adjective('lake')(p)} Mere`, (p) => `${p.short()} Mere`],
  city: [(p) => p.word(), (p) => p.word(), (p) => p.short() + p.pick(TOWN_TAILS)],
  town: [(p) => p.word(), (p) => p.short() + p.pick(TOWN_TAILS), (p) => p.pick(HEADS) + p.pick(TOWN_TAILS), (p) => p.word()],
  village: [(p) => p.short(), (p) => p.pick(HEADS) + p.pick(TOWN_TAILS), (p) => p.short() + p.pick(TOWN_TAILS), (p) => `Little ${p.short()}`, (p) => `${p.short()}'s Rest`],
  castle: [
    (p) => `${p.short()} Keep`,
    (p) => `Castle ${p.short()}`,
    (p) => p.short() + p.pick(HOLD_TAILS),
    (p) => `Fort ${p.short()}`,
    (p) => p.pick(HEADS) + p.pick(HOLD_TAILS),
  ],
  port: [(p) => `Port ${p.short()}`, (p) => p.short() + p.pick(HARBOUR_TAILS), (p) => `${p.short()} Harbour`, (p) => p.pick(HEADS) + p.pick(HARBOUR_TAILS), (p) => `${p.short()}'s Landing`],
};

/** Names of landmarks, by the start of the id of the symbol. The first matching entry counts. */
const LANDMARK_PATTERNS: ReadonlyArray<readonly [prefix: string, patterns: Pattern[]]> = [
  ['landmark.temple', [(p) => `Temple of ${p.short()}`, (p) => `${p.short()} Temple`]],
  ['landmark.shrine', [(p) => `${p.short()} Shrine`, (p) => `The ${p.pick(ADJECTIVES.landmark)} Shrine`]],
  ['landmark.standing-stones', [(p) => `The ${p.short()} Stones`, (p) => `The ${p.pick(ADJECTIVES.landmark)} Stones`]],
  ['landmark.obelisk', [(p) => `${p.short()} Obelisk`, (p) => `The ${p.pick(ADJECTIVES.landmark)} Obelisk`]],
  ['landmark.monolith', [(p) => `${p.short()} Monolith`, (p) => `The ${p.pick(ADJECTIVES.landmark)} Monolith`]],
  ['landmark.lighthouse', [(p) => `${p.short()} Light`, (p) => `Beacon of ${p.short()}`]],
  ['landmark.graveyard', [(p) => `${p.short()} Barrows`, (p) => `The ${p.pick(ADJECTIVES.landmark)} Graves`]],
  ['landmark.dragon-lair', [(p) => `${p.short()}'s Lair`, (p) => `The ${p.pick(ADJECTIVES.landmark)} Lair`]],
  ['landmark.ruined-columns', [(p) => `The ${p.pick(ADJECTIVES.landmark)} Columns`, (p) => `${p.short()} Ruins`]],
  ['landmark.battlefield', [(p) => `Field of ${p.short()}`, (p) => `The ${p.pick(ADJECTIVES.landmark)} Field`]],
  ['landmark.wizard-tower', [(p) => `Tower of ${p.short()}`, (p) => `The ${p.pick(ADJECTIVES.landmark)} Tower`]],
  ['landmark.', [(p) => `${p.short()} Watch`, (p) => `The ${p.pick(ADJECTIVES.landmark)} Tower`, (p) => `${p.short()} Tower`]],
  ['volcano.', [(p) => `Mount ${p.short()}`, (p) => `${p.short()} Fire`]],
  ['desert.pyramid', [(p) => `Tombs of ${p.short()}`, (p) => `${p.short()} Tombs`]],
  ['desert.oasis', [(p) => `${p.short()} Oasis`, (p) => `The ${p.pick(ADJECTIVES.desert)} Oasis`]],
  ['cave.mine', [(p) => `${p.short()} Mine`, (p) => `${p.short()} Delve`]],
  ['cave.', [(p) => `${p.short()} Caves`, (p) => `The ${p.pick(ADJECTIVES.landmark)} Cave`]],
  ['ice.', [(p) => `${p.short()} Hold`, (p) => `The ${p.pick(ADJECTIVES.tundra)} Hold`]],
  ['swamp.', [(p) => `${p.short()} Hollow`, (p) => `The ${p.pick(ADJECTIVES.swamp)} Hut`]],
];

const FALLBACK_LANDMARK: Pattern[] = [(p) => p.word()];

/** Names that ask for the main tongue of the world; the rest use either tongue. */
const MAIN_TONGUE = new Set<NameKind>(['world', 'land', 'city', 'river']);
const MAIN_SHARE = 0.7;

/** Share of the long words that get a syllable in the middle, and of the short ones that get an ending; short words are never shorter than this. */
const MIDDLE_SHARE = 0.35;
const SHORT_ENDING_SHARE = 0.4;
const MIN_SHORT = 4;

const MAX_ATTEMPTS = 24;

/** Rules of thumb for something pronounceable: no run of four consonants or three vowels, no stutter ("Vikvik"), and no English article ("The's Rest"). */
const UNPRONOUNCEABLE = /[^aeiouy]{4}|[aeiouy]{3}|(.{3,})\1|^(the|of|and)$/i;

/** Names to throw away whatever the syllables came to. */
const UNWANTED = /shit|fuck|cunt|dick|piss|cock|tits|nig|rape|sex|anus|arse|fag|slut|whor|bitch|crap|turd|wank|twat|damn|fart|penis|vagin|puss|nazi/i;

const VOWEL = /[aeiouy]/i;

/** Sticks two syllables together; when a vowel meets a vowel the first gives way. */
function join(a: string, b: string): string {
  const meet = VOWEL.test(a.charAt(a.length - 1)) && VOWEL.test(b.charAt(0));
  return (meet ? a.slice(0, -1) : a) + b.toLowerCase();
}

function makeWord(rng: Rng, tongue: Tongue, long: boolean): string {
  let word = '';
  for (let attempt = 0; attempt < 6; attempt++) {
    word = rng.pick(tongue.starts);
    if (long) {
      if (rng.chance(MIDDLE_SHARE)) word = join(word, rng.pick(tongue.middles));
      word = join(word, rng.pick(tongue.endings));
    } else if (word.length < MIN_SHORT || rng.chance(SHORT_ENDING_SHARE)) {
      word = join(word, rng.pick(tongue.middles));
    }
    if (!UNPRONOUNCEABLE.test(word)) break;
  }
  return word;
}

export function createNamer(seed: number): Namer {
  const rng = createRng(combineSeed(seed, 'names'));
  const main = rng.pick(TONGUES);
  const second = rng.pick(TONGUES.filter((t) => t !== main));
  const usedNames = new Set<string>();
  const usedStems = new Set<string>();

  function attempt(kind: NameKind, patterns: Pattern[]): { text: string; stems: string[] } {
    const tongue = MAIN_TONGUE.has(kind) || rng.chance(MAIN_SHARE) ? main : second;
    const stems: string[] = [];
    const parts: Parts = {
      word() {
        const stem = makeWord(rng, tongue, true);
        stems.push(stem);
        return stem;
      },
      short() {
        const stem = makeWord(rng, tongue, false);
        stems.push(stem);
        return stem;
      },
      pick: (list) => rng.pick(list),
    };
    return { text: rng.pick(patterns)(parts), stems };
  }

  return {
    name(kind, asset) {
      const patterns =
        kind === 'landmark' ? (LANDMARK_PATTERNS.find(([prefix]) => asset?.startsWith(prefix))?.[1] ?? FALLBACK_LANDMARK) : PATTERNS[kind];
      let made = attempt(kind, patterns);
      for (let tries = 1; tries < MAX_ATTEMPTS; tries++) {
        const taken = usedNames.has(made.text.toLowerCase()) || made.stems.some((s) => usedStems.has(s)) || UNWANTED.test(made.text);
        if (!taken) break;
        made = attempt(kind, patterns);
      }
      usedNames.add(made.text.toLowerCase());
      for (const stem of made.stems) usedStems.add(stem);
      return made.text;
    },
  };
}
