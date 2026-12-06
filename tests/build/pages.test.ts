import { describe, expect, it } from 'vitest';
import { SITE } from '../../src/config';
import { url } from '../../src/lib/url';
import { htmlFiles, page } from './dist';

const text = (el: { textContent: string } | null) => el?.textContent.replace(/\s+/g, ' ').trim() ?? '';

describe('home', () => {
  const home = page('/');

  it('shows the site name in the masthead', () => {
    expect(text(home.querySelector('.masthead h1'))).toBe('Eat My Puke');
  });

  it('dates the issue from the published entries', () => {
    const d = text(home.querySelector('.dateline'));
    expect(d).toContain('No. 14');
    expect(d).toContain('2 Dec 2026');
  });

  it('lists every published entry and no drafts', () => {
    expect(home.querySelectorAll('main article')).toHaveLength(14);
    expect(home.textContent).not.toContain('An unfinished draft');
  });

  it('splits the masthead: tagline box above the name box, dateline running beside them', () => {
    const [boxes, dateline] = home.querySelector('.masthead')!.children;
    const [top, name] = boxes.children;
    expect(boxes.classList.contains('mast-boxes')).toBe(true);
    expect(text(top)).toBe(SITE.tagline);
    expect(name.querySelector('h1')).not.toBeNull();
    expect(dateline.classList.contains('dateline')).toBe(true);
  });

  it('sets the epigraph under the masthead, linking to About', () => {
    const epigraph = home.querySelector('.masthead + .epigraph')!;
    expect(text(epigraph)).toContain(SITE.epigraph.line);
    expect(text(epigraph.querySelector('.epigraph-punch'))).toBe(SITE.epigraph.punch);
    expect(epigraph.querySelector('a')!.getAttribute('href')).toBe(url('about/'));
  });

  it('keeps same-day notes in a stable order with their own anchors', () => {
    const ids = home.querySelectorAll('article[id]').map(a => a.id);
    expect(ids.indexOf('2026-11-21-2')).toBeGreaterThanOrEqual(0);
    expect(ids.indexOf('2026-11-21-2')).toBeLessThan(ids.indexOf('2026-11-21'));
  });

  it('prints every paragraph of a multi-paragraph note', () => {
    expect(page('/').querySelector('#2026-11-21-2')!.querySelectorAll('.note-body p')).toHaveLength(2);
  });
});

describe('notes', () => {
  it('links each note\'s date to its own anchor, with no separate "Note" label', () => {
    const notes = page('notes').querySelectorAll('main article');
    expect(notes).toHaveLength(7);
    for (const n of notes) {
      expect(n.querySelector('.side a.permalink time')).not.toBeNull();
      expect(n.querySelector('a.permalink')!.getAttribute('href')).toBe(url(`notes/#${n.id}`));
      expect(n.querySelector('.kind')).toBeNull();
    }
  });
});

describe('notes without a date', () => {
  it('take the date from their filename', () => {
    const note = page('notes').querySelector('article#2026-11-12-0915')!;
    expect(note.querySelector('time')!.getAttribute('datetime')).toBe('2026-11-12');
  });
});

describe('essay', () => {
  const essay = page('essays/why-empires');

  it('shows the title, long date and reading time', () => {
    expect(text(essay.querySelector('h1'))).toBe('Why every empire thinks it is the exception');
    expect(text(essay.querySelector('.essay-head .side'))).toMatch(/2 December 2026.*min read/);
  });

  it('builds images pasted in Obsidian (relative, with spaces in the name)', () => {
    const img = essay.querySelector('.prose img')!;
    expect(img.getAttribute('alt')).toBe('A red square');
    expect(img.getAttribute('src')!.startsWith(url('_astro/'))).toBe(true);
  });

  it('tags the essay with its topic once, at the top', () => {
    expect(essay.querySelector('.essay-head .topic')!.getAttribute('href')).toBe(url('topics/history/'));
    expect(essay.querySelector('.filed')).toBeNull();
  });
});

describe('archive', () => {
  it('groups essays by year, newest first', () => {
    const archive = page('essays');
    expect(archive.querySelectorAll('.year').map(text)).toEqual(['2026', '2025']);
    expect(text(archive.querySelector('.row .value'))).toBe('2 Dec');
  });
});

describe('topics', () => {
  const topics = page('topics');
  const row = (label: string) => topics.querySelectorAll('.row').find(r => text(r.querySelector('.name')).startsWith(label))!;

  it('lists all eight topics with entry counts', () => {
    expect(topics.querySelectorAll('.row')).toHaveLength(8);
    expect(topics.querySelector('.side-label')).toBeNull();
    expect(text(row('History').querySelector('.value'))).toBe('2 entries');
    expect(text(row('World').querySelector('.value'))).toBe('1 entry');
  });

  it('builds a page per topic', () => {
    const nonsense = page('topics/nonsense');
    expect(text(nonsense.querySelector('h1'))).toBe('Nonsense');
    expect(nonsense.querySelectorAll('main article')).toHaveLength(2);
    expect(nonsense.querySelectorAll('main article .topic')).toHaveLength(0);
  });
});

describe('every page', () => {
  it('builds about and 404', () => {
    expect(text(page('about').querySelector('h1'))).toBe('About');
    expect(text(page('about').querySelector('main .epigraph-punch'))).toBe(SITE.epigraph.punch);
    expect(text(page('404.html').querySelector('h1'))).toBe('Page not found');
  });

  it('pours the 404 illustration into the red heading block', () => {
    const lost = page('404.html').querySelector('main.lost')!;
    const art = lost.querySelector('svg.sick')!;
    expect(art.getAttribute('aria-hidden')).toBe('true');
    expect(text(lost.querySelector('.splash h1'))).toBe('Page not found');
    expect(lost.querySelector('.splash')!.previousElementSibling).toBe(art);
  });

  it.each(htmlFiles())('%s keeps internal links under the base path', file => {
    const doc = page(file);
    const refs = [...doc.querySelectorAll('a[href]').map(a => a.getAttribute('href')!), ...doc.querySelectorAll('[src]').map(e => e.getAttribute('src')!), ...doc.querySelectorAll('link[href]').map(l => l.getAttribute('href')!)];
    const internal = refs.filter(r => !/^(https?:|mailto:|#|data:)/.test(r));
    for (const r of internal) expect(r.startsWith(url('')), r).toBe(true);
  });

  it('pairs the mascot with the name in the top bar, linking home', () => {
    const wordmark = page('notes').querySelector('.topbar .wordmark')!;
    expect(wordmark.getAttribute('href')).toBe(url(''));
    expect(wordmark.querySelector('svg.mascot')!.getAttribute('aria-hidden')).toBe('true');
    expect(text(wordmark)).toBe(SITE.name);
  });

  it('hides the edition toggle until its script runs, and guards storage access', () => {
    const home = page('/');
    expect(home.querySelector('#edition-toggle')!.hasAttribute('hidden')).toBe(true);
    expect(home.querySelector('head script')!.textContent).toContain('try');
  });
});
