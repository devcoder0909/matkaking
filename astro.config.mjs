import fs from 'node:fs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { handleResultsRequest, getLiveResultsPayload } from './src/lib/results-service.ts';
import { handleChartApiRequest } from './src/lib/chart-service.ts';
import { getPredictionsPayload } from './src/lib/prediction-service.ts';

const STATIC_LASTMOD = JSON.parse(
  fs.readFileSync(new URL('./src/data/static-lastmod.json', import.meta.url), 'utf8')
);
const todayIstDate = new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);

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
      serialize(item) {
        const pathname = new URL(item.url).pathname;
        const lastmod = STATIC_LASTMOD[pathname] || todayIstDate;
        return {
          url: item.url,
          lastmod,
        };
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
