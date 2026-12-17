import storyMarkdown from '../../../../STORY.md?raw';
import { parseStory } from './parseStory';

/** A picture of STORY.md: where the browser finds it and, when the build could read it, how large it is in pixels. */
export interface Picture {
  url: string;
  width?: number;
  height?: number;
}

/**
 * The pictures STORY.md shows, found by the path the Markdown gives them. Only these files are bundled: a glob over all
 * of docs/images would also ship the README's other screenshots and the fan-tribute maps, which the Legend never uses.
 * A picture added to STORY.md from anywhere else has to be listed here, and in .dockerignore (storyContent.test.ts
 * fails until both are done). `?picture` is made by `vite.config.ts` and brings the size along with the URL.
 */
const pictures = import.meta.glob(['../../../../docs/story/*.{jpg,jpeg,png,webp}', '../../../../docs/images/{aldoria,home,editor-detail}.jpg'], {
  query: '?picture',
  import: 'default',
  eager: true,
}) as Record<string, Picture>;

const bundled = new Map(Object.entries(pictures).map(([file, picture]) => [file.replace(/^(?:\.\.\/)+/, ''), picture]));

/** The Legend, read from STORY.md at build time. Editing that file is all it takes to change the page. */
export const story = parseStory(storyMarkdown);

/** The picture that STORY.md links by this path, or `undefined` when no such file is bundled. */
export function pictureAt(src: string): Picture | undefined {
  return bundled.get(src.replace(/^\.\//, ''));
}
