import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://sattamatkaresult.online',
  trailingSlash: 'always',
  integrations: [
    sitemap({
      filter: (page) => !page.endsWith('/404/') && !page.endsWith('/404.html'),
      changefreq: 'daily',
      priority: 0.7,
      serialize(item) {
        if (item.url === 'https://sattamatkaresult.online/') {
          item.changefreq = 'always';
          item.priority = 1.0;
        } else if (item.url.endsWith('-result/')) {
          item.changefreq = 'daily';
          item.priority = 0.8;
        }
        return item;
      },
    }),
  ],
  build: {
    inlineStylesheets: 'always',
  },
  compressHTML: true,
  vite: {
    build: {
      cssMinify: true,
      minify: true,
    },
  },
});
