import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse, type HTMLElement } from 'node-html-parser';

export const DIST = join(import.meta.dirname, '../../dist-test');

/** Parses a built page: "notes" → dist/notes/index.html, "404.html" or "rss.xml" → that file. */
export function page(path: string): HTMLElement {
  const clean = path.replace(/^\/+|\/+$/g, '');
  const file = /\.(html|xml)$/.test(clean) ? clean : join(clean, 'index.html');
  return parse(readFileSync(join(DIST, file), 'utf8'));
}

export function htmlFiles(dir = DIST): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(d =>
    d.isDirectory() ? htmlFiles(join(dir, d.name)) : d.name.endsWith('.html') ? [relative(DIST, join(dir, d.name))] : [],
  );
}
