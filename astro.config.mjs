import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { handleResultsRequest, getLiveResultsPayload } from './src/lib/results-service.ts';
import { handleChartApiRequest } from './src/lib/chart-service.ts';
import { getPredictionsPayload } from './src/lib/prediction-service.ts';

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
        res.end(JSON.stringify({ error: 'Local live API error' }));
      }
    });

    server.middlewares.use('/api/chart.html', async (req, res) => {
      try {
        const origin = `http://${req.headers.host || 'localhost:4321'}`;
        const webReq = new Request(`${origin}${req.originalUrl || '/api/chart.html'}`, {
          method: req.method || 'GET',
        });
        const webRes = await handleChartApiRequest(webReq, {});
        res.statusCode = webRes.status;
        webRes.headers.forEach((value, key) => {
          res.setHeader(key, value);
        });
        const buf = Buffer.from(await webRes.arrayBuffer());
        res.end(buf);
      } catch (err) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end('<p class="chart-empty">Chart temporarily unavailable.</p>');
      }
    });

    server.middlewares.use('/api/predictions.json', async (req, res) => {
      try {
        const origin = `http://${req.headers.host || 'localhost:4321'}`;
        const { payload } = await getLiveResultsPayload(origin, {}, undefined, { maxWaitMs: 2500 });
        const predPayload = await getPredictionsPayload({}, payload?.results || []);
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.end(JSON.stringify(predPayload));
      } catch {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: 'Prediction API unavailable' }));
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
        const u = item.url;
        item.lastmod = new Date().toISOString();
        if (u === 'https://sattamatkaresult.online/') {
          item.changefreq = 'always';
          item.priority = 1.0;
        } else if (
          u.endsWith('/markets/') ||
          u.endsWith('/matka-guessing/') ||
          u.endsWith('/morning-markets/') ||
          u.endsWith('/day-markets/') ||
          u.endsWith('/night-markets/') ||
          u.endsWith('/satta-matka-time-table/') ||
          u.endsWith('/jodi-chart/') ||
          u.endsWith('/panel-chart/') ||
          u.endsWith('/matka-panna-patti-chart/') ||
          u.endsWith('/how-to-read-matka-result/')
        ) {
          item.changefreq = 'daily';
          item.priority = 0.9;
        } else if (u.endsWith('-result/')) {
          item.changefreq = 'daily';
          item.priority = 0.85;
        } else if (u.includes('/jodi-chart/') || u.includes('/panel-chart/')) {
          item.changefreq = 'daily';
          item.priority = 0.75;
        } else {
          item.changefreq = 'monthly';
          item.priority = 0.4;
        }
        return item;
      },
    }),
    {
      name: 'sitemap-xml-alias',
      hooks: {
        'astro:build:done': async ({ dir }) => {
          const fs = await import('node:fs');
          const path = await import('node:path');
          const { fileURLToPath } = await import('node:url');
          const distPath = fileURLToPath(dir);
          const src = path.join(distPath, 'sitemap-index.xml');
          const dest = path.join(distPath, 'sitemap.xml');
          if (fs.existsSync(src)) {
            fs.copyFileSync(src, dest);
          }
        },
      },
    },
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
