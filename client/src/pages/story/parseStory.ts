/**
 * A small reader for the part of Markdown that STORY.md uses, so the Legend page shows the very file that GitHub shows
 * and the two cannot drift apart. It understands:
 *
 *   `# Title`            the first one names the story
 *   `## I. A part`       starts a part; a Roman numeral in front of the name is split off
 *   paragraphs           the lines up to a blank line, joined with spaces
 *   `![alt](path)`       a picture on a line of its own; an all-italic paragraph right after it is its caption
 *   `**strong**`, `*em*` inside paragraphs and captions (emphasis may sit inside strong, not the other way round)
 *
 * Everything else (lists, quotes, links, code, deeper headings) stays as plain text. `storyContent.test.ts` fails when
 * any of it turns up, so new markup has to be taught to this file and to the page on purpose instead of appearing on
 * screen as stray symbols.
 */

export interface Span {
  text: string;
  strong?: boolean;
  em?: boolean;
}

export interface StoryParagraph {
  type: 'paragraph';
  spans: Span[];
}

export interface StoryFigure {
  type: 'figure';
  /** The path as written in the Markdown, relative to the repository root. */
  src: string;
  alt: string;
  caption: Span[] | null;
}

export type StoryBlock = StoryParagraph | StoryFigure;

export interface StoryPart {
  /** `'IV'` for `## IV. The Ash-Scribe`, or `null` for a heading without one. */
  numeral: string | null;
  title: string;
  blocks: StoryBlock[];
}

export interface Story {
  title: string;
  /** What stands between the title and the first part, usually the opening picture. */
  intro: StoryBlock[];
  parts: StoryPart[];
}

const HEADING = /^(#{1,6})\s+(.+?)\s*$/;
const IMAGE = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)$/;
const NUMERAL = /^([IVXLCDM]+)\.\s+(.+)$/;
// An opening mark is followed, and a closing one preceded, by something that is not a space: `2 * 3 * 4` is no emphasis.
const EMPHASIS = /\*\*(?=\S)(.+?)(?<=\S)\*\*|\*(?=\S)(.+?)(?<=\S)\*/g;

/** Splits text into plain, strong and emphasised runs; marks that never close stay in the text. */
export function parseInline(text: string, inherited: { strong?: boolean; em?: boolean } = {}): Span[] {
  const spans: Span[] = [];
  let end = 0;
  for (const match of text.matchAll(EMPHASIS)) {
    if (match.index > end) spans.push({ text: text.slice(end, match.index), ...inherited });
    const [whole, strong, em] = match;
    spans.push(...(strong === undefined ? parseInline(em, { ...inherited, em: true }) : parseInline(strong, { ...inherited, strong: true })));
    end = match.index + whole.length;
  }
  if (end < text.length) spans.push({ text: text.slice(end), ...inherited });
  return spans;
}

/** Lines grouped into blocks: a blank line ends one, and a heading is always a block of its own. */
function splitBlocks(markdown: string): string[][] {
  const blocks: string[][] = [];
  let current: string[] = [];
  const flush = () => {
    if (current.length > 0) blocks.push(current);
    current = [];
  };
  for (const raw of markdown.split(/\r?\n/)) {
    const line = raw.trim();
    if (line === '') {
      flush();
    } else if (HEADING.test(line)) {
      flush();
      blocks.push([line]);
    } else {
      current.push(line);
    }
  }
  flush();
  return blocks;
}

/** Adds a paragraph, or, when it is all italic and follows a picture that has no caption yet, makes it that caption. */
function addText(blocks: StoryBlock[], text: string): void {
  const spans = parseInline(text);
  const previous = blocks.at(-1);
  if (previous?.type === 'figure' && previous.caption === null && spans.length > 0 && spans.every((span) => span.em)) {
    previous.caption = spans.map((span) => (span.strong ? { text: span.text, strong: true } : { text: span.text }));
  } else {
    blocks.push({ type: 'paragraph', spans });
  }
}

export function parseStory(markdown: string): Story {
  const story: Story = { title: '', intro: [], parts: [] };
  let blocks = story.intro;
  let titled = false;

  for (const lines of splitBlocks(markdown)) {
    const heading = lines.length === 1 ? HEADING.exec(lines[0]!) : null;
    if (heading) {
      const level = heading[1]!.length;
      const text = heading[2]!;
      if (level === 1 && !titled) {
        story.title = text;
        titled = true;
        continue;
      }
      if (level <= 2) {
        const numeral = NUMERAL.exec(text);
        const part: StoryPart = { numeral: numeral ? numeral[1]! : null, title: numeral ? numeral[2]! : text, blocks: [] };
        story.parts.push(part);
        blocks = part.blocks;
        continue;
      }
    }

    const image = IMAGE.exec(lines[0]!);
    if (image) {
      blocks.push({ type: 'figure', src: image[2]!, alt: image[1]!, caption: null });
      if (lines.length > 1) addText(blocks, lines.slice(1).join(' '));
    } else {
      addText(blocks, lines.join(' '));
    }
  }
  return story;
}
