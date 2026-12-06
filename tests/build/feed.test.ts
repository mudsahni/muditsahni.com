import { describe, expect, it } from 'vitest';
import { SITE } from '../../src/config';
import { url } from '../../src/lib/url';
import { page } from './dist';

describe('essay sidenotes', () => {
  it('renders both footnotes of the empires essay as sidenotes', () => {
    const asides = page('essays/why-empires').querySelectorAll('aside.sidenote');
    expect(asides).toHaveLength(2);
    expect(asides[1].textContent).toContain('silver wash');
  });
});

describe('rss feed', () => {
  const feed = page('rss.xml');
  const items = feed.querySelectorAll('item');
  const absolute = (path: string) => new URL(url(path), SITE.url).href;

  it('has every published entry and no drafts', () => {
    expect(items).toHaveLength(14);
    expect(feed.textContent).not.toContain('An unfinished draft');
  });

  it('titles notes by topic and date and links them to their anchor', () => {
    const note = items.find(i => i.querySelector('guid')!.textContent === absolute('notes/#2026-11-21'));
    expect(note).toBeDefined();
    expect(note!.querySelector('title')!.textContent).toBe('Note: Nonsense, 21 November 2026');
    // Same-day notes share a title, so each needs its own link.
    const guids = items.map(i => i.querySelector('guid')!.textContent);
    expect(new Set(guids).size).toBe(guids.length);
  });

  it('links essays with absolute URLs and uses the dek as description', () => {
    const essay = items.find(i => i.querySelector('title')!.textContent === 'Why every empire thinks it is the exception')!;
    expect(essay.querySelector('guid')!.textContent).toBe(absolute('essays/why-empires/'));
    expect(essay.querySelector('description')!.textContent).toBe('On Rome, Britain, and whoever is next.');
  });
});
