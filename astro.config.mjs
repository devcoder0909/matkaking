import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { handleResultsRequest } from './src/lib/results-service.ts';

function localLiveResultsDevPlugin() {
  const attachMiddleware = (server) => {
    server.middlewares.use('/api/results.json', async (req, res) => {
      try {
        const origin = `http://${req.headers.host || 'localhost:4321'}`;
        const webReq = new Request(`${origin}${req.originalUrl || '/api/results.json'}`, {
          method: req.method || 'GET',
        });
        const webRes = await handleResultsRequest(webReq, {});
        res.statusCode = webRes.status;
        webRes.headers.forEach((value, key) => {
          res.setHeader(key, value);
        });
        const buf = Buffer.from(await webRes.arrayBuffer());
        res.end(buf);
      } catch (err) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: 'Local live proxy error' }));
      }
    });
  };

  return {
    name: 'local-live-results-api',
    configureServer: attachMiddleware,
    configurePreviewServer: attachMiddleware,
  };
}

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
    plugins: [localLiveResultsDevPlugin()],
    build: {
      cssMinify: true,
      minify: true,
    },
  },
});
