import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: process.env.SITE_URL || 'https://tasca-jarana.pages.dev',
  output: 'static',
  trailingSlash: 'ignore',
  integrations: [
    sitemap({
      filter: (page) => !/\/(disenos|lab)\/?$/.test(page),
    }),
  ],
  build: { inlineStylesheets: 'auto' },
});
