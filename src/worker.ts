import {
  getLiveResultsPayload,
  handleResultsRequest,
  type LiveResultsEnv,
} from './lib/results-service.ts';
import { getNativeChartHtml, handleChartApiRequest } from './lib/chart-service.ts';
import type { MarketResult } from './lib/results-parser.ts';
import { MARKETS_CATALOG } from './data/markets-catalog.ts';

interface AssetsFetcher {
  fetch(request: Request): Promise<Response>;
}

interface WorkerEnv extends LiveResultsEnv {
  ASSETS: AssetsFetcher;
}

interface ExecutionCtx {
  waitUntil(promise: Promise<unknown>): void;
}

interface RewriterElement {
  getAttribute(name: string): string | null;
  setAttribute(name: string, value: string): void;
  setInnerContent(content: string, options?: { html?: boolean }): void;
}

declare class HTMLRewriter {
  on(
    selector: string,
    handlers: { element?: (element: RewriterElement) => void }
  ): HTMLRewriter;
  transform(response: Response): Response;
}

const catalogBySlug = new Map(MARKETS_CATALOG.map((m) => [m.slug, m]));

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function statusTextLabel(status: MarketResult['status']): string {
  if (status === 'live') return 'LIVE';
  if (status === 'closed') return 'RESULT';
  return 'WAIT';
}

function buildLiveCardHtml(item: MarketResult): string {
  const m = catalogBySlug.get(item.slug);
  const name = escapeHtml(m?.name || item.name || item.market);
  const timeRange = m ? `${m.openTimeDisplay} – ${m.closeTimeDisplay}` : '';
  const jodiLink =
    m?.hasJodiChart && m.chartSlug ? `<a class="rc-chip" href="/jodi-chart/${m.chartSlug}/">Jodi</a>` : '';
  const panelLink =
    m?.hasPanelChart && m.chartSlug ? `<a class="rc-chip" href="/panel-chart/${m.chartSlug}/">Panel</a>` : '';

  return `<article class="rc rc--live" data-market="${item.slug}" data-category="${m?.category || ''}" data-search="${name.toLowerCase()}"><div class="rc-top"><a class="rc-name" href="/${item.slug}-result/">${name}</a><div class="rc-right">${timeRange ? `<span class="rc-time">${timeRange}</span>` : ''}<span class="status-indicator" data-sm="${item.slug}" data-status="live"><span class="status-dot" aria-hidden="true"></span><span class="status-text">LIVE</span></span></div></div><div class="rc-bot"><a class="rc-num" href="/${item.slug}-result/" data-rv="${item.slug}" aria-live="polite"><span class="res-open">${item.open}</span><span>-</span><span class="res-jodi">${item.jodi}</span><span>-</span><span class="res-close">${item.close}</span></a><div class="rc-chips">${jodiLink}${panelLink}</div></div></article>`;
}

function hydrateHtmlResponse(
  assetRes: Response,
  payload: Awaited<ReturnType<typeof getLiveResultsPayload>>['payload'],
  nativeChart?: { html: string; available: boolean } | null
): Response {
  const headers = new Headers(assetRes.headers);
  headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  headers.set('CDN-Cache-Control', 'no-store');
  headers.set('Pragma', 'no-cache');
  headers.set('Expires', '0');

  if (assetRes.status !== 200) {
    return new Response(assetRes.body, {
      status: assetRes.status,
      statusText: assetRes.statusText,
      headers,
    });
  }

  let rewriter = new HTMLRewriter();
  let modified = false;

  if (nativeChart && nativeChart.available && nativeChart.html) {
    headers.set('X-Chart-SSR', '1');
    rewriter = rewriter.on('#native-chart-mount', {
      element(el) {
        el.setAttribute('data-chart-ssr', '1');
        el.setInnerContent(nativeChart.html, { html: true });
      },
    });
    modified = true;
  }

  if (payload && Array.isArray(payload.results)) {
    const bySlug = new Map<string, MarketResult>(payload.results.map((r) => [r.slug, r]));
    const liveItems = payload.results.filter((r) => r.status === 'live');
    headers.set('X-Edge-Hydrated', '1');

    rewriter = rewriter
      .on('[data-rv]', {
        element(el) {
          const slug = el.getAttribute('data-rv');
          if (!slug) return;
          const item = bySlug.get(slug);
          if (!item) return;
          el.setInnerContent(
            `<span class="res-open">${item.open}</span><span>-</span><span class="res-jodi">${item.jodi}</span><span>-</span><span class="res-close">${item.close}</span>`,
            { html: true }
          );
        },
      })
      .on('[data-sm]', {
        element(el) {
          const slug = el.getAttribute('data-sm');
          if (!slug) return;
          const item = bySlug.get(slug);
          if (!item) return;
          el.setAttribute('data-status', item.status);
          el.setInnerContent(
            `<span class="status-dot" aria-hidden="true"></span><span class="status-text">${statusTextLabel(item.status)}</span>`,
            { html: true }
          );
        },
      })
      .on('#live-results-grid', {
        element(el) {
          const filterCat = el.getAttribute('data-live-cat');
          const scoped = filterCat
            ? liveItems.filter((item) => catalogBySlug.get(item.slug)?.category === filterCat)
            : liveItems;

          if (scoped.length === 0) {
            el.setInnerContent(
              '<p class="live-empty">No mid-draw Open results active right now. Scheduled Morning, Day &amp; Night markets update live below.</p>',
              { html: true }
            );
          } else {
            el.setInnerContent(scoped.map(buildLiveCardHtml).join(''), { html: true });
          }
        },
      })
      .on('#live-count-badge', {
        element(el) {
          const filterCat = el.getAttribute('data-live-cat');
          const count = filterCat
            ? liveItems.filter((item) => catalogBySlug.get(item.slug)?.category === filterCat).length
            : liveItems.length;
          el.setInnerContent(count > 0 ? `${count} LIVE` : 'SCHEDULED');
        },
      })
      .on('#live-hydrate-root', {
        element(el) {
          el.setAttribute('data-edge-hydrated', '1');
          if (payload.checkedAt) {
            el.setAttribute('data-checked-at', payload.checkedAt);
          }
        },
      });
    modified = true;
  }

  const outRes = new Response(assetRes.body, {
    status: assetRes.status,
    statusText: assetRes.statusText,
    headers,
  });

  return modified ? rewriter.transform(outRes) : outRes;
}

export default {
  async fetch(request: Request, env: WorkerEnv, ctx: ExecutionCtx): Promise<Response> {
    const url = new URL(request.url);

    // Canonical www -> non-www 301 redirect
    if (url.hostname.startsWith('www.')) {
      const target = new URL(request.url);
      target.hostname = url.hostname.slice(4);
      return Response.redirect(target.toString(), 301);
    }

    // Canonical market redirects
    if (url.pathname === '/kalyan-day-result' || url.pathname === '/kalyan-day-result/') {
      return Response.redirect(`${url.origin}/kalyan-result/`, 301);
    }
    if (url.pathname.startsWith('/market/')) {
      const slug = url.pathname.replace(/^\/market\//, '').replace(/\/+$/, '');
      if (slug && /^[a-z0-9-]+$/.test(slug)) {
        return Response.redirect(`${url.origin}/${slug}-result/`, 301);
      }
    }

    if (url.pathname === '/api/results.json') {
      return handleResultsRequest(request, env, (p) => ctx.waitUntil(p));
    }

    if (url.pathname === '/api/chart.html') {
      return handleChartApiRequest(request, env, (p) => ctx.waitUntil(p));
    }

    const assetRes = await env.ASSETS.fetch(request);
    const contentType = assetRes.headers.get('content-type') || '';

    if (!contentType.includes('text/html') || (request.method !== 'GET' && request.method !== 'HEAD')) {
      return assetRes;
    }

    if (assetRes.status !== 200) {
      return hydrateHtmlResponse(assetRes, null, null);
    }

    const chartMatch = url.pathname.match(/^\/(jodi|panel)-chart\/([a-z0-9-]+)\/$/);
    if (chartMatch) {
      const chartType = chartMatch[1] as 'jodi' | 'panel';
      const chartSlug = chartMatch[2];
      const nativeChart = await getNativeChartHtml(
        url.origin,
        env,
        chartType,
        chartSlug,
        (p) => ctx.waitUntil(p),
        2200
      );
      return hydrateHtmlResponse(assetRes, null, nativeChart);
    }

    // Only fetch/hydrate live results on pages that display result cards or detail boxes
    const needsResults =
      url.pathname === '/' ||
      url.pathname === '/markets/' ||
      url.pathname === '/morning-markets/' ||
      url.pathname === '/day-markets/' ||
      url.pathname === '/night-markets/' ||
      url.pathname.endsWith('-result/');

    if (!needsResults) {
      return hydrateHtmlResponse(assetRes, null, null);
    }

    const { payload } = await getLiveResultsPayload(
      url.origin,
      env,
      (p) => ctx.waitUntil(p),
      { maxWaitMs: 2000 }
    );

    return hydrateHtmlResponse(assetRes, payload, null);
  },
};
