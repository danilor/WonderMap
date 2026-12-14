import { collect } from './collect';
import type { Exports } from './collect';
import type { FrameDef, MapTheme } from './kit/types';

/**
 * Themes and frames, discovered by folder like the rest of the art (see catalog.ts). They are kept apart from it because
 * the library page needs a theme to create or open a map, and it must not have to load every symbol for that.
 * Everything here is also exported by the package's main entry, so only that page imports this file directly.
 */
const themeModules = import.meta.glob<Exports<MapTheme>>(['./themes/*.ts', '!./**/*.test.ts'], { eager: true, import: 'default' });
const frameModules = import.meta.glob<Exports<FrameDef>>(['./frames/*.ts', '!./**/*.test.ts'], { eager: true, import: 'default' });

export const themes: readonly MapTheme[] = collect<MapTheme>(themeModules, 'theme');
export const themeById: ReadonlyMap<string, MapTheme> = new Map(themes.map((t) => [t.id, t]));

export const frames: readonly FrameDef[] = collect<FrameDef>(frameModules, 'frame');
export const frameById: ReadonlyMap<string, FrameDef> = new Map(frames.map((f) => [f.id, f]));

for (const t of themes) {
  if (!frameById.has(t.frame)) throw new Error(`Theme "${t.id}" references unknown frame "${t.frame}"`);
}

export const DEFAULT_THEME_ID = 'wonder';

export function getTheme(id: string | undefined): MapTheme {
  return (id ? themeById.get(id) : undefined) ?? themeById.get(DEFAULT_THEME_ID) ?? themes[0]!;
}

export function getFrame(id: string | undefined): FrameDef {
  return (id ? frameById.get(id) : undefined) ?? frameById.get('none') ?? frames[0]!;
}
