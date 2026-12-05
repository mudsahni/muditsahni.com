import { describe, expect, it } from 'vitest';
import { SITE } from '../../src/config';
import { url } from '../../src/lib/url';

const base = SITE.base.replace(/\/+$/, '');

describe('url', () => {
  it('prefixes the base path with exactly one slash', () => {
    expect(url('/')).toBe(`${base}/`);
    expect(url('essays/x/')).toBe(`${base}/essays/x/`);
    expect(url('/rss.xml')).toBe(`${base}/rss.xml`);
  });

  it('never doubles or drops the slash after the base', () => {
    expect(url('notes/')).not.toContain('//');
    expect(url('notes/').startsWith('/')).toBe(true);
  });
});
