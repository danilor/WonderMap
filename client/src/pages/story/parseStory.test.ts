import { describe, expect, it } from 'vitest';
import { parseInline, parseStory } from './parseStory';

const SAMPLE = [
  '# The Title',
  '',
  '![The hero](docs/a.jpg)',
  '',
  '*The hero, in italics.*',
  '',
  '## I. First part',
  '',
  'One line',
  'and the next.',
  '',
  'Words with **strong** and *soft* turns.',
  '',
  '## Plain part',
  '',
  '![Alone](docs/b.jpg)',
  '*Caption right below.*',
  '',
  '![Bare](docs/c.jpg)',
  '',
  'A real paragraph.',
].join('\n');

describe('parseStory', () => {
  const story = parseStory(SAMPLE);

  it('reads the title and what stands between it and the first part', () => {
    expect(story.title).toBe('The Title');
    expect(story.intro).toEqual([{ type: 'figure', src: 'docs/a.jpg', alt: 'The hero', caption: [{ text: 'The hero, in italics.' }] }]);
  });

  it('starts a part at every heading and splits off a Roman numeral', () => {
    expect(story.parts.map((part) => [part.numeral, part.title])).toEqual([
      ['I', 'First part'],
      [null, 'Plain part'],
    ]);
  });

  it('joins the lines of a paragraph with a space and finds strong and emphasised words', () => {
    expect(story.parts[0]!.blocks).toEqual([
      { type: 'paragraph', spans: [{ text: 'One line and the next.' }] },
      {
        type: 'paragraph',
        spans: [{ text: 'Words with ' }, { text: 'strong', strong: true }, { text: ' and ' }, { text: 'soft', em: true }, { text: ' turns.' }],
      },
    ]);
  });

  it('takes an italic line right under a picture as its caption, and a picture without one as it is', () => {
    expect(story.parts[1]!.blocks).toEqual([
      { type: 'figure', src: 'docs/b.jpg', alt: 'Alone', caption: [{ text: 'Caption right below.' }] },
      { type: 'figure', src: 'docs/c.jpg', alt: 'Bare', caption: null },
      { type: 'paragraph', spans: [{ text: 'A real paragraph.' }] },
    ]);
  });

  it('reads Windows and Unix line endings alike, and a byte order mark', () => {
    expect(parseStory(SAMPLE.replaceAll('\n', '\r\n'))).toEqual(story);
    expect(parseStory(`\uFEFF${SAMPLE}`)).toEqual(story);
  });

  it('ends a heading at its line and does not need a blank line after it', () => {
    const tight = parseStory('# T\n## A part\nText right below.');
    expect(tight.parts).toEqual([{ numeral: null, title: 'A part', blocks: [{ type: 'paragraph', spans: [{ text: 'Text right below.' }] }] }]);
  });

  it('turns a second top-level heading into a part, so nothing is dropped', () => {
    const doubled = parseStory('# One\n\nIntro.\n\n# Two\n\nBody.');
    expect(doubled.title).toBe('One');
    expect(doubled.parts.map((part) => part.title)).toEqual(['Two']);
  });

  it('leaves Markdown it does not know as plain text for the content test to find', () => {
    const odd = parseStory('# T\n\n### Deeper\n\n- an item\n\n[a link](https://example.com)');
    const texts = odd.intro.map((block) => (block.type === 'paragraph' ? block.spans.map((span) => span.text).join('') : ''));
    expect(texts).toEqual(['### Deeper', '- an item', '[a link](https://example.com)']);
  });

  it('keeps a caption that is not all italic as a paragraph', () => {
    const mixed = parseStory('# T\n\n![A](a.jpg)\n\n*Some* of it only.');
    expect(mixed.intro.map((block) => block.type)).toEqual(['figure', 'paragraph']);
  });

  it('is empty for empty input', () => {
    expect(parseStory('')).toEqual({ title: '', intro: [], parts: [] });
  });
});

describe('parseInline', () => {
  it('leaves a lone or spaced asterisk alone', () => {
    expect(parseInline('2 * 3 * 4')).toEqual([{ text: '2 * 3 * 4' }]);
    expect(parseInline('an *unfinished one')).toEqual([{ text: 'an *unfinished one' }]);
  });

  it('puts emphasis inside strong', () => {
    expect(parseInline('**a *b* c**')).toEqual([
      { text: 'a ', strong: true },
      { text: 'b', strong: true, em: true },
      { text: ' c', strong: true },
    ]);
  });

  it('keeps quotes and punctuation inside emphasis', () => {
    expect(parseInline('*"Begin with the sea." Then go.*')).toEqual([{ text: '"Begin with the sea." Then go.', em: true }]);
  });
});
