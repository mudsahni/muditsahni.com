import { defineConfig } from 'astro/config';
import { SITE } from './src/config';
import { rehypeSidenotes } from './src/lib/rehype-sidenotes';

export default defineConfig({
  site: SITE.url,
  base: SITE.base,
  trailingSlash: 'always',
  // Fixture builds for the tests go to their own folder so they never mix with the real site.
  outDir: process.env.CONTENT_DIR ? './dist-test' : './dist',
  markdown: {
    rehypePlugins: [rehypeSidenotes],
  },
});
