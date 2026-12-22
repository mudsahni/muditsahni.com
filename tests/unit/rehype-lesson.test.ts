import rehypeStringify from 'rehype-stringify';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';
import { VFile } from 'vfile';
import { describe, expect, it } from 'vitest';
import { rehypeLesson } from '../../src/lib/rehype-lesson';

const render = (value: string, path = 'src/content/learn/coding/01-two-sum.md') =>
  String(unified().use(remarkParse).use(remarkRehype).use(rehypeLesson).use(rehypeStringify)
    .processSync(new VFile({ value, path })));

const steps = '## One\n\na\n\n## Two\n\nb\n\n## Three\n\nc\n\n## Four\n\nd\n';

describe('rehypeLesson', () => {
  it('shows the question and keeps every step closed', () => {
    const html = render(`Find it.\n\n${steps}`);
    expect(html).toMatch(/^<div class="question"><p>Find it.<\/p>/);
    expect(html.match(/<details class="step">/g)).toHaveLength(4);
    expect(html).not.toContain('open');
  });

  it('draws flow blocks as boxes and labelled arrows', () => {
    const html = render(steps + '\n```flow\nPhone -(sends)-> API -> Store\n```\n');
    expect(html.match(/class="node"/g)).toHaveLength(3);
    expect(html).toContain('<small>sends</small>');
    expect(html).not.toContain('<pre>');
  });

  it('refuses a lesson with a missing step', () => {
    expect(() => render('## One\n\na')).toThrow('exactly four');
  });

  it('leaves essays alone', () => {
    expect(render('## One\n\na', 'src/content/essays/one.md')).toBe('<h2>One</h2>\n<p>a</p>');
  });
});
