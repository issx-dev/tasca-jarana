import { defineConfig } from 'astro/config';

export default defineConfig({
  site: process.env.SITE_URL || 'https://tasca-jarana.pages.dev',
  output: 'static',
});

