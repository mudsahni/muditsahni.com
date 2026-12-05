import { describe, expect, it } from 'vitest';
import { url } from '../../src/lib/url';

describe('url', () => {
  it('prefixes the base path with exactly one slash', () => {
    expect(url('/')).toBe('/muditsahni.com/');
    expect(url('essays/x/')).toBe('/muditsahni.com/essays/x/');
    expect(url('/rss.xml')).toBe('/muditsahni.com/rss.xml');
  });
});
