import { describe, expect, it } from 'vitest';

/**
 * The title screen has to open without the art. `@wondermap/illustrations` runs every symbol file as soon as something
 * imports it, which is most of the app's JavaScript, so nothing that loads at start may import it: use `/themes` or
 * `/fonts`, or load the module on demand. This follows the imports that run at start and none of the dynamic ones.
 */
const sources = import.meta.glob(['./**/*.{ts,tsx}', '!./**/*.test.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

const ENTRY = './main.tsx';
const ART = '@wondermap/illustrations';

/** `import … from 'x'`, `import 'x'` and `export … from 'x'`, but not the type-only forms, which leave no import behind. */
const STATIC_IMPORT = /^(?:import|export)(?!\s+type\b)\s+(?:[^'";]*?\sfrom\s*)?['"]([^'"]+)['"]/gm;

function importsOf(file: string): string[] {
  return [...sources[file]!.matchAll(STATIC_IMPORT)].map((match) => match[1]!);
}

/** The file a relative import points at, as a key of `sources`. */
function resolve(from: string, specifier: string): string | undefined {
  const parts = from.split('/').slice(0, -1);
  for (const part of specifier.split('/')) {
    if (part === '..') parts.pop();
    else if (part !== '.') parts.push(part);
  }
  const base = parts.join('/');
  return [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`].find((key) => key in sources);
}

/** Every file that runs when `entry` loads, each with the file that first imported it. */
function filesFrom(entry: string): Map<string, string | null> {
  const found = new Map<string, string | null>([[entry, null]]);
  const queue = [entry];
  for (let file = queue.shift(); file; file = queue.shift()) {
    for (const specifier of importsOf(file)) {
      const target = specifier.startsWith('.') ? resolve(file, specifier) : undefined;
      if (target && !found.has(target)) {
        found.set(target, file);
        queue.push(target);
      }
    }
  }
  return found;
}

/** `main.tsx → App.tsx → …`, for the message of a failure. */
function chain(found: Map<string, string | null>, file: string): string {
  const names: string[] = [];
  for (let at: string | null | undefined = file; at; at = found.get(at)) names.unshift(at.slice(2));
  return names.join(' → ');
}

describe('what the app loads at start', () => {
  const found = filesFrom(ENTRY);

  it('reaches the library page, so this test can see it', () => {
    expect(found.has('./pages/HomePage.tsx')).toBe(true);
  });

  it('leaves the studio, the art gallery and the Legend to load on demand', () => {
    expect(found.has('./pages/EditorPage.tsx')).toBe(false);
    expect(found.has('./pages/GalleryPage.tsx')).toBe(false);
    expect(found.has('./pages/StoryPage.tsx')).toBe(false);
  });

  it('does not import the art', () => {
    const offenders = [...found.keys()].filter((file) => importsOf(file).includes(ART)).map((file) => chain(found, file));
    expect(offenders, `Import "${ART}/themes" or "${ART}/fonts" instead, or load the file on demand (TECH.md, 5.6)`).toEqual([]);
  });

  it('loads the random world dialog, its preview and its generator on demand', () => {
    // They are sized for the title screen's first paint: the title screen only fetches them when it is idle or asked.
    for (const file of ['./pages/home/RandomWorldDialog.tsx', './generator/preview.ts', './generator/index.ts', './generator/generate.ts', './generator/MapBuilder.ts']) {
      expect(found.has(file), `${file} must be loaded with import()`).toBe(false);
    }
  });

  it('keeps the generator out of the random world dialog until a world is made', () => {
    // The dialog draws previews with the art-free stage 1; making the world brings in the catalogue.
    expect(importsOf('./pages/home/RandomWorldDialog.tsx')).toContain('../../generator/preview');
    expect(importsOf('./pages/home/RandomWorldDialog.tsx')).not.toContain('../../generator');
    expect(importsOf('./generator/preview.ts')).not.toContain(ART);
  });
});

describe('what the Legend page loads', () => {
  it('is text and pictures, so it never imports the art', () => {
    const legend = filesFrom('./pages/StoryPage.tsx');
    expect(legend.has('./pages/story/storyContent.ts'), 'this test cannot see where the page gets its story').toBe(true);
    const offenders = [...legend.keys()].filter((file) => importsOf(file).includes(ART)).map((file) => chain(legend, file));
    expect(offenders, `The Legend opens as a light page: it must not import "${ART}" (TECH.md, 5.6)`).toEqual([]);
  });
});
