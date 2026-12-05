import { describe, expect, it } from 'vitest';
import { TOPIC_BLURBS, TOPIC_KEYS, TOPIC_LABELS, topicLabel } from '../../src/lib/topics';

describe('topics', () => {
  it('has the eight fixed topics in order', () => {
    expect(TOPIC_KEYS).toEqual(['history', 'world', 'ideas', 'science', 'technology', 'cinema', 'books', 'nonsense']);
  });

  it('labels every topic', () => {
    expect(Object.keys(TOPIC_LABELS)).toHaveLength(8);
    expect(topicLabel('cinema')).toBe('Cinema');
  });

  it('gives every topic its blurb', () => {
    expect(TOPIC_BLURBS.nonsense).toBe('Stupid things, taken seriously');
    expect(TOPIC_BLURBS.world).toBe('News and global events, slightly after the fact');
  });
});
