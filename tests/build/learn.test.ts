import { describe, expect, it } from 'vitest';
import { page } from './dist';

describe('learn pages', () => {
  it('lists lessons in order with clean addresses', () => {
    const links = page('/learn/coding/').querySelectorAll('.groups a').map(a => a.getAttribute('href'));
    expect(links).toEqual(['/learn/coding/two-sum/', '/learn/coding/valid-parentheses/']);
  });

  it('shows the question first and folds the walkthrough away', () => {
    const lesson = page('/learn/coding/two-sum/');
    expect(lesson.querySelector('.question')!.text).toContain('add up to the target');
    const steps = lesson.querySelectorAll('details.step');
    expect(steps).toHaveLength(4);
    expect(steps.every(s => !s.hasAttribute('open'))).toBe(true);
  });

  it('draws the system diagrams', () => {
    expect(page('/learn/system-design/url-shortener/').querySelectorAll('.flow .node').length).toBeGreaterThan(4);
  });
});
