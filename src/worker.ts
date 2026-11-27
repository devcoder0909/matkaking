import {
  getLiveResultsPayload,
  handleResultsRequest,
  type LiveResultsEnv,
} from './lib/results-service.ts';
import type { MarketResult } from './lib/results-parser.ts';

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

function formatIstDate(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  const safe = Number.isNaN(d.getTime()) ? new Date() : d;
  return safe.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatIstTime(iso?: string): string {
  if (!iso) return 'Unavailable';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Unavailable';
  return (
    d.toLocaleTimeString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }) + ' IST'
  );
}

function statusTextLabel(status: MarketResult['status'], stale: boolean): string {
  if (stale && status !== 'waiting') return 'Cached';
  if (status === 'live') return 'Live';
  if (status === 'closed') return 'Declared';
  return 'Waiting';
}

function hydrateHtmlResponse(
  assetRes: Response,
  payload: Awaited<ReturnType<typeof getLiveResultsPayload>>['payload']
): Response {
  const headers = new Headers(assetRes.headers);
  headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  headers.set('CDN-Cache-Control', 'no-store');
  headers.set('Pragma', 'no-cache');
  headers.set('Expires', '0');

  if (assetRes.status !== 200 || !payload || !Array.isArray(payload.results)) {
    const outRes = new Response(assetRes.body, {
      status: assetRes.status,
      statusText: assetRes.statusText,
      headers,
    });
    if (assetRes.status === 200) {
      const todayIst = formatIstDate();
      return new HTMLRewriter()
        .on('#result-date-global, #detail-date', {
          element(el) {
            el.setInnerContent(todayIst);
          },
        })
        .transform(outRes);
    }
    return outRes;
  }

  const bySlug = new Map<string, MarketResult>(payload.results.map((r) => [r.slug, r]));
  const dateText = formatIstDate(payload.lastSync || payload.checkedAt);
  const syncTimeText = payload.lastSync ? formatIstTime(payload.lastSync) : 'Unavailable';
  const sourceModText = payload.sourceLastModified
    ? formatIstTime(payload.sourceLastModified)
    : 'Not provided by source';
  const stale = Boolean(payload.stale);

  headers.set('X-Edge-Hydrated', '1');
  headers.set('X-Result-Source', payload.source);

  const responseForRewrite = new Response(assetRes.body, {
    status: assetRes.status,
    statusText: assetRes.statusText,
    headers,
  });

  return new HTMLRewriter()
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
        const effectiveStatus = stale && item.status === 'live' ? 'waiting' : item.status;
        el.setAttribute('data-status', effectiveStatus);
        el.setInnerContent(
          `<span class="status-dot" aria-hidden="true"></span><span class="status-text">${statusTextLabel(item.status, stale)}</span>`,
          { html: true }
        );
      },
    })
    .on('[data-dm]', {
      element(el) {
        el.setInnerContent(dateText);
      },
    })
    .on('[data-um]', {
      element(el) {
        el.setInnerContent(
          payload.lastSync ? `${stale ? 'Cached ' : 'Synced '}${syncTimeText}` : 'Awaiting source'
        );
      },
    })
    .on('#result-date-global, #detail-date', {
      element(el) {
        el.setInnerContent(dateText);
      },
    })
    .on('#last-sync', {
      element(el) {
        el.setInnerContent(syncTimeText);
      },
    })
    .on('#detail-sync', {
      element(el) {
        el.setInnerContent(
          payload.lastSync
            ? `${syncTimeText}${stale ? ' (Cached Fallback — retrying)' : ' (Auto-sync every 60s)'}`
            : 'Unavailable — auto-retrying in 60s'
        );
      },
    })
    .on('#source-modified', {
      element(el) {
        el.setInnerContent(sourceModText);
      },
    })
    .on('#sync-state', {
      element(el) {
        if (payload.source === 'unavailable') {
          el.setAttribute('data-state', 'stale');
          el.setInnerContent('Source Unavailable (60s retry)');
        } else if (stale) {
          el.setAttribute('data-state', 'stale');
          el.setInnerContent('Cached Fallback (60s retry)');
        } else {
          el.setAttribute('data-state', 'fresh');
          el.setInnerContent('Verified Sync · 60s Auto');
        }
      },
    })
    .on('#sync-bar, [data-detail-market]', {
      element(el) {
        el.setAttribute('data-edge-synced', '1');
        if (payload.lastSync) {
          el.setAttribute('data-synced-at', payload.lastSync);
        }
      },
    })
    .transform(responseForRewrite);
}

export default {
  async fetch(request: Request, env: WorkerEnv, ctx: ExecutionCtx): Promise<Response> {
    const url = new URL(request.url);

    // Canonical www -> non-www 301 redirect if reached through Worker
    if (url.hostname.startsWith('www.')) {
      const target = new URL(request.url);
      target.hostname = url.hostname.slice(4);
      return Response.redirect(target.toString(), 301);
    }

    // Legacy or canonical consolidation redirects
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

    const assetRes = await env.ASSETS.fetch(request);
    const contentType = assetRes.headers.get('content-type') || '';

    if (!contentType.includes('text/html') || (request.method !== 'GET' && request.method !== 'HEAD')) {
      return assetRes;
    }

    // Avoid upstream fetches on 404/3xx HTML; enforce no-store headers immediately
    if (assetRes.status !== 200) {
      return hydrateHtmlResponse(assetRes, null);
    }

    // Hydrate HTML at the edge using warm 45s cache (<1ms CPU) or up to 2.0s bounded cold sync
    const { payload } = await getLiveResultsPayload(
      url.origin,
      env,
      (p) => ctx.waitUntil(p),
      { maxWaitMs: 2000 }
    );

    return hydrateHtmlResponse(assetRes, payload);
  },
};
