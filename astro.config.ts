import { defineConfig } from 'astro/config';
import { SITE } from './src/config';
import { rehypeSidenotes } from './src/lib/rehype-sidenotes';

export default defineConfig({
  site: SITE.url,
  base: SITE.base,
  trailingSlash: 'always',
  markdown: {
    rehypePlugins: [rehypeSidenotes],
  },
});
