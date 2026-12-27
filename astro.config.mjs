import { execSync } from 'node:child_process';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { handleResultsRequest, getLiveResultsPayload } from './src/lib/results-service.ts';
import { handleChartApiRequest } from './src/lib/chart-service.ts';
import { getPredictionsPayload } from './src/lib/prediction-service.ts';

const STATIC_ROUTE_SOURCES = {
  '/about/': 'src/pages/about.astro',
  '/disclaimer/': 'src/pages/disclaimer.astro',
  '/privacy/': 'src/pages/privacy.astro',
  '/terms/': 'src/pages/terms.astro',
  '/how-to-read-matka-result/': 'src/pages/how-to-read-matka-result.astro',
  '/matka-panna-patti-chart/': 'src/pages/matka-panna-patti-chart.astro',
  '/jodi-chart-vs-panel-chart/': 'src/pages/jodi-chart-vs-panel-chart.astro',
  '/kalyan-chart-vs-rajdhani-night-chart/': 'src/pages/kalyan-chart-vs-rajdhani-night-chart.astro',
  '/free-matka-chart-portal-comparison/': 'src/pages/free-matka-chart-portal-comparison.astro',
};

const todayIstDate = new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);
const staticLastModCache = new Map();

function getStaticLastMod(pathname) {
  if (staticLastModCache.has(pathname)) return staticLastModCache.get(pathname);
  const srcFile = STATIC_ROUTE_SOURCES[pathname];
  let dateStr = todayIstDate;
  if (srcFile) {
    try {
      const iso = execSync(`git log -1 --format=%cs -- "${srcFile}"`, {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) dateStr = iso;
    } catch {
      // Fallback to today's IST date if git history is unavailable in CI
    }
  }
  staticLastModCache.set(pathname, dateStr);
  return dateStr;
}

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
        const lastmod = STATIC_ROUTE_SOURCES[pathname]
          ? getStaticLastMod(pathname)
          : todayIstDate;
        return {
          url: item.url,
          lastmod,
        };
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
