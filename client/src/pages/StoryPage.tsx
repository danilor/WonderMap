import { Fragment, useEffect } from 'react';
import type { ReactNode } from 'react';
import type { Span, StoryBlock } from './story/parseStory';
import { pictureAt, story } from './story/storyContent';
import '../styles/story.css';

const partId = (index: number) => `story-part-${index + 1}`;

/** Scrolls a part to the top of the page; the page is its own scroll container, so `#fragment` links are taken by the router. */
function goToPart(index: number) {
  const part = document.getElementById(partId(index));
  if (!part) return;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  part.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  part.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
}

function Spans({ spans }: { spans: Span[] }) {
  return (
    <>
      {spans.map((span, i) => {
        let node: ReactNode = span.text;
        if (span.em) node = <em>{node}</em>;
        if (span.strong) node = <strong>{node}</strong>;
        return <Fragment key={i}>{node}</Fragment>;
      })}
    </>
  );
}

/** A paragraph, or a picture with its caption. `lede` gives a paragraph its drop cap; `eager` loads a picture at once. */
function Block({ block, lede = false, eager = false }: { block: StoryBlock; lede?: boolean; eager?: boolean }) {
  if (block.type === 'paragraph') {
    return (
      <p className={lede ? 'story-lede' : undefined}>
        <Spans spans={block.spans} />
      </p>
    );
  }
  const picture = pictureAt(block.src);
  return (
    <figure className="story-figure" data-testid="story-figure">
      {picture && (
        // The size lets the browser keep the room of a picture that is still on its way, so nothing shifts when it arrives.
        <img src={picture.url} width={picture.width} height={picture.height} alt={block.alt} loading={eager ? 'eager' : 'lazy'} decoding="async" />
      )}
      {block.caption && (
        <figcaption>
          <Spans spans={block.caption} />
        </figcaption>
      )}
    </figure>
  );
}

/**
 * The Legend (`#/story`): the text and pictures of STORY.md, laid out as a long read. The file is the one source; this
 * page and GitHub show the same words (see `story/storyContent.ts`).
 */
export function StoryPage() {
  useEffect(() => {
    document.title = `${story.title || 'The Legend'} · WonderMap`;
    return () => {
      document.title = 'WonderMap';
    };
  }, []);

  return (
    <div className="story" data-testid="story">
      <header className="story-bar">
        <a href="#/" className="story-brand wm-display">
          WonderMap
        </a>
        <span className="story-bar-label">The Legend</span>
        <a href="#/" className="btn btn-outline-light btn-sm ms-auto" data-testid="story-back">
          <i className="bi bi-arrow-left me-2" />
          My maps
        </a>
      </header>

      <main className="story-main">
        <div className="story-hero">
          <h1 className="story-title">{story.title}</h1>
          {story.intro.map((block, i) => (
            <Block key={i} block={block} eager />
          ))}
          {story.parts.length > 1 && (
            <nav aria-label="The parts of the Legend">
              <ol className="story-contents">
                {story.parts.map((part, i) => (
                  <li key={i}>
                    <button type="button" className="story-contents-item" onClick={() => goToPart(i)}>
                      {part.numeral && <span className="story-contents-numeral">{part.numeral}</span>} <span>{part.title}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </nav>
          )}
        </div>

        {story.parts.map((part, i) => {
          const firstParagraph = part.blocks.findIndex((block) => block.type === 'paragraph');
          return (
            <section key={i} id={partId(i)} className="story-part" aria-labelledby={`${partId(i)}-title`} data-testid="story-part">
              <div className="story-part-head">
                <h2 id={`${partId(i)}-title`} tabIndex={-1}>
                  {part.numeral && <span className="story-numeral">{part.numeral}</span>} {part.title}
                </h2>
                <span className="story-rule" aria-hidden="true">
                  <i />
                </span>
              </div>
              {part.blocks.map((block, j) => (
                <Block key={j} block={block} lede={j === firstParagraph} />
              ))}
            </section>
          );
        })}

        <footer className="story-end">
          <span className="story-rule" aria-hidden="true">
            <i />
          </span>
          <a href="#/" className="btn btn-primary btn-lg">
            <i className="bi bi-compass me-2" />
            Back to My maps
          </a>
        </footer>
      </main>
    </div>
  );
}
