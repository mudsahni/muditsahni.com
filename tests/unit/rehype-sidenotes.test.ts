import rehypeStringify from 'rehype-stringify';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';
import { describe, expect, it } from 'vitest';
import { rehypeSidenotes } from '../../src/lib/rehype-sidenotes';

const render = (md: string, withPlugin = true) => {
  const processor = unified().use(remarkParse).use(remarkGfm).use(remarkRehype);
  if (withPlugin) processor.use(rehypeSidenotes);
  return String(processor.use(rehypeStringify).processSync(md));
};
const asides = (html: string) => html.match(/<aside class="sidenote"[\s\S]*?<\/aside>/g) ?? [];

describe('rehypeSidenotes', () => {
  it('puts a sidenote right after the paragraph that references it', () => {
    const html = render('Text.[^1]\n\n[^1]: Gibbon.');
    expect(asides(html)).toHaveLength(1);
    expect(html).toMatch(/<\/p>\s*<aside class="sidenote"/);
    expect(asides(html)[0]).toContain('<span class="sidenote-number">1</span>');
    expect(asides(html)[0]).toContain('Gibbon.');
  });

  it('leaves out the back-link arrow and keeps the footnotes section', () => {
    const html = render('Text.[^1]\n\n[^1]: Gibbon.');
    expect(asides(html)[0]).not.toContain('↩');
    expect(asides(html)[0]).not.toContain('data-footnote-backref');
    expect(html).toContain('data-footnotes');
  });

  it('places a sidenote referenced from a list after the whole list', () => {
    const html = render('- item[^1]\n- other\n\n[^1]: Note.');
    expect(html).toMatch(/<\/ul>\s*<aside class="sidenote"/);
    expect(html).not.toMatch(/<ul>(?:(?!<\/ul>)[^])*<aside/);
  });

  it('adds one sidenote for a footnote referenced twice', () => {
    const html = render('A[^1]\n\nB[^1]\n\n[^1]: Once.');
    expect(asides(html)).toHaveLength(1);
    expect(html.indexOf('<aside')).toBeLessThan(html.indexOf('<p>B'));
  });

  it('leaves documents without footnotes unchanged', () => {
    const md = '# Title\n\nJust prose, no notes.';
    expect(render(md)).toBe(render(md, false));
  });

  it('numbers sidenotes in reference order', () => {
    const html = render('A[^b]\n\nB[^a]\n\n[^a]: Second.\n[^b]: First.');
    expect(asides(html).map(a => a.match(/sidenote-number">(\d+)/)![1])).toEqual(['1', '2']);
  });
});
