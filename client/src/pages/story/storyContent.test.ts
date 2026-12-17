import { describe, expect, it } from 'vitest';
import dockerignore from '../../../../.dockerignore?raw';
import dockerfile from '../../../../Dockerfile?raw';
import type { Span, StoryBlock, StoryFigure } from './parseStory';
import { pictureAt, story } from './storyContent';

const text = (spans: Span[]) => spans.map((span) => span.text).join('');
const blocks = (): StoryBlock[] => [...story.intro, ...story.parts.flatMap((part) => part.blocks)];
const figures = () => blocks().filter((block): block is StoryFigure => block.type === 'figure');

/** Everything the page prints as text. */
function shownText(): string[] {
  const texts = [story.title, ...story.parts.map((part) => part.title)];
  for (const block of blocks()) {
    if (block.type === 'paragraph') texts.push(text(block.spans));
    else if (block.caption) texts.push(text(block.caption));
  }
  return texts;
}

describe('the Legend that STORY.md tells', () => {
  it('has a title and parts that each have something to read', () => {
    expect(story.title).not.toBe('');
    expect(story.parts.length).toBeGreaterThan(0);
    for (const part of story.parts) {
      expect(part.title, 'a part needs a name').not.toBe('');
      expect(
        part.blocks.some((block) => block.type === 'paragraph'),
        `"${part.title}" has no paragraph`,
      ).toBe(true);
    }
  });

  it('shows every picture it links, each with a description and a caption', () => {
    for (const figure of figures()) {
      expect(pictureAt(figure.src)?.url, `${figure.src} is not bundled: list it in the glob of storyContent.ts`).toBeTypeOf('string');
      expect(figure.alt, `${figure.src} needs a description between its [brackets]`).not.toBe('');
      expect(figure.caption, `${figure.src} needs an italic caption in the paragraph right after it`).not.toBeNull();
    }
  });

  it('knows how large every picture is, so the page can keep its room before it has loaded', () => {
    for (const figure of figures()) {
      const { width, height } = pictureAt(figure.src) ?? {};
      expect(width, `${figure.src} has no width: is it a JPEG, PNG or WebP that pictureSize.ts reads?`).toBeGreaterThan(0);
      expect(height, `${figure.src} has no height`).toBeGreaterThan(0);
    }
  });

  it('leaves no Markdown on the page as stray symbols', () => {
    // Lists, quotes, links, code, deeper headings and _underscore_ emphasis are not read by parseStory.ts: teach it first.
    const MARKUP = /!\[|\]\(|\*|`|^#|^>\s|^[-+]\s|^\d+[.)]\s|^-{3,}$|(?:^|[\s(])_[^\s_][^_]*_(?:$|[\s.,;:!?)])/;
    expect(shownText().filter((line) => MARKUP.test(line))).toEqual([]);
  });
});

describe('the Docker image', () => {
  // The client bundles STORY.md and its pictures, so the build in the image needs them: STORY.md is read with ?raw (a
  // missing file fails the build), but a missing picture would only leave a hole in the page.
  const allowed = dockerignore
    .split(/\r?\n/)
    .filter((line) => line.startsWith('!'))
    .map((line) => line.slice(1).trim());
  const reaches = (file: string) => allowed.some((entry) => file === entry || file.startsWith(`${entry}/`));

  it('is built with STORY.md and every picture in it', () => {
    for (const file of ['STORY.md', ...figures().map((figure) => figure.src.replace(/^\.\//, ''))]) {
      expect(reaches(file), `.dockerignore has to let in ${file}`).toBe(true);
    }
  });

  it('copies them into the build stage before the build runs', () => {
    const build = dockerfile.search(/^RUN npm run build/m);
    expect(build).toBeGreaterThan(-1);
    for (const copy of [/^COPY STORY\.md /m, /^COPY docs /m]) {
      expect(dockerfile.search(copy), `the Dockerfile needs a line like ${copy}`).toBeGreaterThan(-1);
      expect(dockerfile.search(copy), `${copy} has to come before the build`).toBeLessThan(build);
    }
  });
});
