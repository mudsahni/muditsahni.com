import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('../../src/styles/tokens.css', import.meta.url), 'utf8');

/** Returns the custom properties declared in the first block whose selector ends with `selector {`. */
function block(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`No block for ${selector}`);
  const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start));
  return Object.fromEntries([...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const day = block(':root');
const night = block(':root[data-edition="night"]');
const media = block(':root:not([data-theme="light"]):not([data-edition="day"])');

describe.each([['day', day], ['night', night]])('%s edition contrast', (_, t) => {
  it.each(['--ink', '--ink-muted', '--accent'])('%s on paper is at least 4.5:1', token => {
    expect(contrast(t[token], t['--paper'])).toBeGreaterThanOrEqual(4.5);
  });

  it('on-accent text on the accent block is at least 4.5:1', () => {
    expect(contrast(t['--on-accent'], t['--accent'])).toBeGreaterThanOrEqual(4.5);
  });
});

it('system dark mode uses the same colours as the night edition', () => {
  expect(media).toEqual(night);
});
