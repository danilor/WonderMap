import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { StoryBlock, StoryFigure } from './story/parseStory';
import { story } from './story/storyContent';
import { StoryPage } from './StoryPage';

const html = renderToStaticMarkup(createElement(StoryPage));
const count = (pattern: RegExp) => html.match(pattern)?.length ?? 0;
const figuresIn = (blocks: StoryBlock[]) => blocks.filter((block): block is StoryFigure => block.type === 'figure');
const body = story.parts.flatMap((part) => part.blocks);

describe('StoryPage', () => {
  it('shows the title of the story as the one top-level heading', () => {
    expect(count(/<h1[ >]/g)).toBe(1);
    expect(html).toContain(`>${story.title}</h1>`);
  });

  it('makes a section, with its heading and a drop cap, of every part', () => {
    expect(count(/<section /g)).toBe(story.parts.length);
    expect(count(/<h2[ >]/g)).toBe(story.parts.length);
    expect(count(/class="story-lede"/g)).toBe(story.parts.length);
    story.parts.forEach((part, i) => {
      expect(html).toContain(`id="story-part-${i + 1}"`);
      expect(html).toContain(part.title);
    });
  });

  it('lists the parts in a contents with a button each', () => {
    expect(count(/class="story-contents-item"/g)).toBe(story.parts.length);
  });

  it('prints every paragraph', () => {
    const paragraphs = [...story.intro, ...body].filter((block) => block.type === 'paragraph');
    expect(count(/<p[ >]/g)).toBe(paragraphs.length);
  });

  it('prints every picture with its caption, and loads only the opening ones at once', () => {
    const opening = figuresIn(story.intro);
    const all = [...opening, ...figuresIn(body)];
    expect(count(/<figure /g)).toBe(all.length);
    expect(count(/<img /g)).toBe(all.length);
    expect(count(/<figcaption>/g)).toBe(all.filter((figure) => figure.caption).length);
    expect(count(/loading="eager"/g)).toBe(opening.length);
    expect(count(/loading="lazy"/g)).toBe(all.length - opening.length);
  });

  it('gives every picture its size, so the room for it is kept while it is on its way', () => {
    expect(count(/<img [^>]*\bwidth="\d+" height="\d+"/g)).toBe(count(/<img /g));
  });

  it('prints nothing that is not there', () => {
    expect(html).not.toMatch(/undefined|NaN|\[object/);
  });
});
