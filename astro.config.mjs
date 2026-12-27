import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://siteshnaik.github.io',
  base: '/sitesh-dev',
  trailingSlash: 'always',
  integrations: [sitemap({ filter: (page) => !/\/(factory|original)\//.test(page) })],
  devToolbar: { enabled: false },
});
