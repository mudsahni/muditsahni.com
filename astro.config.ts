import { defineConfig } from 'astro/config';
import { SITE } from './src/config';
import { rehypeLesson } from './src/lib/rehype-lesson';
import { rehypeSidenotes } from './src/lib/rehype-sidenotes';

export default defineConfig({
  site: SITE.url,
  base: SITE.base,
  trailingSlash: 'always',
  // Fixture builds for the tests go to their own folder so they never mix with the real site.
  outDir: process.env.CONTENT_DIR ? './dist-test' : './dist',
  markdown: {
    // Lessons draw ```flow blocks as diagrams, so the highlighter leaves them alone.
    syntaxHighlight: { type: 'shiki', excludeLangs: ['math', 'flow'] },
    rehypePlugins: [rehypeSidenotes, rehypeLesson],
  },
});
