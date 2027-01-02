import {
  getLiveResultsPayload,
  handleResultsRequest,
  type LiveResultsEnv,
} from './lib/results-service.ts';
import {
  isTelegramCronWindow,
  publishMorningPredictionsDigest,
  publishTelegramUpdates,
} from './lib/telegram-service.ts';
import { getPredictionsPayload } from './lib/prediction-service.ts';
import {
  getNativeChartHtml,
  handleChartApiRequest,
  type ChartResponse,
} from './lib/chart-service.ts';
import type { MarketResult } from './lib/results-parser.ts';
import { MARKETS_CATALOG } from './data/markets-catalog.ts';
import { RETIRED_SLUGS } from './data/retired-slugs.ts';
import {
  buildManualChartResponse,
  changeAdminPin,
  getManualBackup,
  getManualMarket,
  mutateManualTable,
  restoreManualBackup,
  updateManualMarket,
  verifyAdminPin,
  type ManualMarketEnv,
} from './lib/manual-markets-service.ts';
import {
  buildManualHomeCardHtml,
  renderManualAdminPage,
} from './lib/manual-admin-html.ts';
import type { ManualMarketConfig, ManualTableRow } from './lib/manual-markets-service.ts';

interface AssetsFetcher {
  fetch(request: Request): Promise<Response>;
}

interface WorkerEnv extends LiveResultsEnv, ManualMarketEnv {
  ASSETS: AssetsFetcher;
}

interface ExecutionCtx {
  waitUntil(promise: Promise<unknown>): void;
}

interface RewriterElement {
  getAttribute(name: string): string | null;
  setAttribute(name: string, value: string): void;
  setInnerContent(content: string, options?: { html?: boolean }): void;
  prepend?(content: string, options?: { html?: boolean }): void;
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
  if (status === 'closed') return 'DECLARED';
  return 'WAITING';
}

function buildLiveCardHtml(item: MarketResult): string {
  const m = catalogBySlug.get(item.slug);
  const name = escapeHtml(m?.name || item.name || item.market);
  const timeRange = m ? `${m.openTimeDisplay} – ${m.closeTimeDisplay}` : '';
  const jodiLink =
    m?.hasJodiChart && m.chartSlug ? `<a class="rc-chip" href="/jodi-chart/${m.chartSlug}/">Jodi</a>` : '';
  const panelLink =
    m?.hasPanelChart && m.chartSlug ? `<a class="rc-chip" href="/panel-chart/${m.chartSlug}/">Panel</a>` : '';

  return `<article class="rc rc--live" data-market="${item.slug}" data-category="${m?.category || ''}" data-search="${name.toLowerCase()}"><div class="rc-head"><div class="rc-title-col"><a class="rc-name" href="/panel-chart/${item.slug}/">${name}</a>${timeRange ? `<span class="rc-time">${timeRange}</span>` : ''}</div><span class="status-indicator" data-sm="${item.slug}" data-status="live"><span class="status-dot" aria-hidden="true"></span><span class="status-text">LIVE</span></span></div><div class="rc-body"><a class="rc-num" href="/panel-chart/${item.slug}/" data-rv="${item.slug}" aria-live="polite"><span class="res-open">${item.open}</span><span>-</span><span class="res-jodi">${item.jodi}</span><span>-</span><span class="res-close">${item.close}</span></a><div class="rc-chips">${jodiLink}${panelLink}</div></div></article>`;
}

type CacheProfile = 'live' | 'manual' | 'static';

const CSP_POLICY =
  "default-src 'self'; object-src 'none'; script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self' https://www.google-analytics.com https://cloudflareinsights.com; font-src 'self' data:; frame-ancestors 'self'; base-uri 'self'; form-action 'self'";

function applySecurityHeaders(headers: Headers): void {
  headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  headers.set('Content-Security-Policy', CSP_POLICY);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'SAMEORIGIN');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
}

async function goneResponse(origin: string, env: WorkerEnv): Promise<Response> {
  const notFoundAsset = await env.ASSETS.fetch(new Request(`${origin}/404.html`));
  const headers = new Headers(notFoundAsset.headers);
  headers.set('Content-Type', 'text/html; charset=utf-8');
  headers.set('Cache-Control', 'public, max-age=3600');
  headers.delete('CDN-Cache-Control');
  headers.delete('Pragma');
  headers.delete('Expires');
  headers.set('X-Robots-Tag', 'noindex');
  applySecurityHeaders(headers);
  return new Response(notFoundAsset.body, {
    status: 410,
    statusText: 'Gone',
    headers,
  });
}

function hydrateHtmlResponse(
  assetRes: Response,
  payload: Awaited<ReturnType<typeof getLiveResultsPayload>>['payload'],
  nativeChart?: ChartResponse | null,
  manualCardHtml?: string | null,
  manualDetail?: { config: ManualMarketConfig; table: ManualTableRow[] } | null,
  manualLiveCardHtml?: string | null,
  cacheProfile: CacheProfile = 'live'
): Response {
  const headers = new Headers(assetRes.headers);
  if (assetRes.status !== 200) {
    headers.set('Cache-Control', 'private, no-cache, must-revalidate');
    headers.set('CDN-Cache-Control', 'no-store');
  } else if (cacheProfile === 'manual') {
    headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
    headers.set('CDN-Cache-Control', 'no-store');
  } else if (cacheProfile === 'static') {
    headers.set('Cache-Control', 'public, max-age=3600, s-maxage=86400');
    headers.set('CDN-Cache-Control', 'public, max-age=86400');
  } else {
    headers.set('Cache-Control', 'public, max-age=0, s-maxage=30, stale-while-revalidate=60');
    headers.set('CDN-Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
  }
  headers.delete('Pragma');
  headers.delete('Expires');
  applySecurityHeaders(headers);

  if (assetRes.status !== 200) {
    return new Response(assetRes.body, {
      status: assetRes.status,
      statusText: assetRes.statusText,
      headers,
    });
  }

  let rewriter = new HTMLRewriter();
  let modified = false;

  if (manualCardHtml) {
    rewriter = rewriter.on('#manual-first-grid', {
      element(el) {
        if (el.prepend) {
          el.prepend(manualCardHtml, { html: true });
        }
      },
    });
    modified = true;
  }

  if (manualDetail) {
    const { config } = manualDetail;
    const statusLabel =
      config.status === 'live' ? 'LIVE' : config.status === 'closed' ? 'DECLARED' : 'WAITING';
    const statusDot =
      config.status === 'live' ? '<span class="status-dot" aria-hidden="true"></span>' : '';
    const rangeLabel = `${config.openTimeDisplay} – ${config.closeTimeDisplay} IST`;
    const resHtml = `<span class="res-open">${escapeHtml(config.open)}</span><span>-</span><span class="res-jodi">${escapeHtml(config.jodi)}</span><span>-</span><span class="res-close">${escapeHtml(config.close)}</span>`;
    const lotNum = (config.lotteryNumber || '***').trim();
    const showLottery = /^\d{3}$/.test(lotNum);
    const lotMeta = `${config.lotteryTimeDisplay || '08:00 PM'} IST${config.lotteryDate ? ` · ${config.lotteryDate}` : ''}`;

    rewriter = rewriter
      .on('#manual-lottery-bar', {
        element(el) {
          el.setAttribute('class', showLottery ? 'lottery-bar' : 'lottery-bar is-hidden');
        },
      })
      .on('#manual-lottery-num', {
        element(el) {
          el.setInnerContent(lotNum);
        },
      })
      .on('#manual-lottery-meta', {
        element(el) {
          el.setInnerContent(lotMeta);
        },
      })
      .on('#manual-lottery-status', {
        element(el) {
          el.setAttribute('data-status', showLottery ? 'closed' : 'waiting');
          el.setInnerContent(
            showLottery
              ? '<span class="lottery-bar__dot" aria-hidden="true"></span><span class="status-text">DECLARED</span>'
              : '<span class="status-text">WAITING</span>',
            { html: true }
          );
        },
      })
      .on('#manual-subtitle', {
        element(el) {
          el.setInnerContent(`Featured DAY Market · ${config.tradingDays} · Open & Close Live Updates`);
        },
      })
      .on('#manual-open-time-cell', {
        element(el) {
          el.setInnerContent(`${config.openTimeDisplay} IST`);
        },
      })
      .on('#manual-close-time-cell', {
        element(el) {
          el.setInnerContent(`${config.closeTimeDisplay} IST`);
        },
      })
      .on('#manual-open-short', {
        element(el) {
          el.setInnerContent(config.openTimeDisplay);
        },
      })
      .on('#manual-close-short', {
        element(el) {
          el.setInnerContent(config.closeTimeDisplay);
        },
      })
      .on('#manual-days-cell', {
        element(el) {
          el.setInnerContent(config.tradingDays);
        },
      })
      .on('#manual-time-range, #manual-spec-time', {
        element(el) {
          el.setInnerContent(rangeLabel);
        },
      })
      .on(`[data-chart-live-card="${config.slug}"]`, {
        element(el) {
          el.setAttribute('class', config.status === 'live' ? 'chart-live-bar rc--live' : 'chart-live-bar');
        },
      })
      .on(`[data-sm="${config.slug}"]`, {
        element(el) {
          el.setAttribute('data-status', config.status);
          el.setInnerContent(`${statusDot}<span class="status-text">${statusLabel}</span>`, { html: true });
        },
      })
      .on(`[data-rv="${config.slug}"]`, {
        element(el) {
          el.setInnerContent(resHtml, { html: true });
        },
      });
    modified = true;
  }

  if (nativeChart && nativeChart.available && nativeChart.html) {
    headers.set('X-Chart-SSR', '1');
    rewriter = rewriter
      .on('#native-chart-mount', {
        element(el) {
          el.setAttribute('data-chart-ssr', '1');
          el.setAttribute('data-has-more', nativeChart.hasMoreArchive ? '1' : '0');
          el.setAttribute('data-is-full', nativeChart.isFull ? '1' : '0');
          el.setInnerContent(nativeChart.html, { html: true });
        },
      })
      .on('#btn-toggle-full-chart, #btn-toggle-full-chart-bottom', {
        element(el) {
          if (nativeChart.hasMoreArchive) {
            el.setAttribute('class', 'btn btn--outline');
            el.setInnerContent(
              nativeChart.isFull
                ? 'Show Latest Years Only'
                : 'Show Full Chart (Old Years)'
            );
          } else {
            el.setAttribute('class', 'btn is-hidden');
          }
        },
      })
      .on('#chart-range-meta', {
        element(el) {
          const spanLabel = nativeChart.isFull
            ? `Full Archive (${nativeChart.shownRows} weeks · ${nativeChart.daysCount} Days)`
            : nativeChart.hasMoreArchive
            ? `Latest Years (${nativeChart.shownRows} weeks · ${nativeChart.daysCount} Days)`
            : `${nativeChart.shownRows} weeks · ${nativeChart.daysCount} Days`;
          el.setInnerContent(spanLabel);
        },
      });
    modified = true;
  }

  if (payload && Array.isArray(payload.results)) {
    const bySlug = new Map<string, MarketResult>(payload.results.map((r) => [r.slug, r]));
    const liveItems = payload.results.filter((r) => r.status === 'live');
    headers.set('X-Edge-Hydrated', '1');

    rewriter = rewriter
      .on('[data-market]', {
        element(el) {
          const slug = el.getAttribute('data-market');
          if (!slug) return;
          const item = bySlug.get(slug);
          if (!item) return;
          const m = catalogBySlug.get(slug);
          const classes = ['rc'];
          if (m?.featured) classes.push('rc--featured');
          if (item.status === 'live') classes.push('rc--live');
          el.setAttribute('class', classes.join(' '));
        },
      })
      .on('[data-chart-live-card]', {
        element(el) {
          const slug = el.getAttribute('data-chart-live-card');
          if (!slug) return;
          const item = bySlug.get(slug);
          if (!item) return;
          el.setAttribute('class', item.status === 'live' ? 'chart-live-bar rc--live' : 'chart-live-bar');
        },
      })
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
          const lbl = statusTextLabel(item.status);
          const dot = item.status === 'live' ? '<span class="status-dot" aria-hidden="true"></span>' : '';
          el.setInnerContent(`${dot}<span class="status-text">${lbl}</span>`, { html: true });
        },
      })
      .on('#live-results-grid', {
        element(el) {
          const filterCat = el.getAttribute('data-live-cat');
          const scoped = filterCat
            ? liveItems.filter((item) => catalogBySlug.get(item.slug)?.category === filterCat)
            : liveItems;
          const includeManualLive = Boolean(manualLiveCardHtml) && (!filterCat || filterCat === 'day');
          const liveHtml =
            (includeManualLive ? manualLiveCardHtml! : '') +
            scoped.map(buildLiveCardHtml).join('');

          if (!liveHtml) {
            el.setInnerContent(
              '<p class="live-empty">No mid-draw LIVE markets right now. Active Morning, Day &amp; Night markets appear below.</p>',
              { html: true }
            );
          } else {
            el.setInnerContent(liveHtml, { html: true });
          }
        },
      })
      .on('#live-count-badge', {
        element(el) {
          const filterCat = el.getAttribute('data-live-cat');
          const baseCount = filterCat
            ? liveItems.filter((item) => catalogBySlug.get(item.slug)?.category === filterCat).length
            : liveItems.length;
          const includeManualLive = Boolean(manualLiveCardHtml) && (!filterCat || filterCat === 'day');
          const count = baseCount + (includeManualLive ? 1 : 0);
          if (count > 0) {
            el.setAttribute('class', 'live-badge');
            el.setInnerContent(`${count} LIVE`);
          } else {
            el.setAttribute('class', 'live-badge live-badge--idle');
            el.setInnerContent('SCHEDULED');
          }
        },
      })
      .on('#golden-ank-display', {
        element(el) {
          if (payload.luckyNumber?.goldenAnk) {
            el.setInnerContent(escapeHtml(payload.luckyNumber.goldenAnk));
          }
        },
      })
      .on('#final-ank-track', {
        element(el) {
          const list = payload.luckyNumber?.finalAnk;
          if (!list || list.length === 0) return;
          const itemsHtml = list
            .map((entry) => {
              const href = entry.slug ? `/panel-chart/${entry.slug}/` : '/matka-guessing/';
              return `<a class="final-ank-item" href="${href}"><span>${escapeHtml(entry.market)}</span><span>-</span><span class="final-ank-digit">${escapeHtml(entry.digit)}</span></a>`;
            })
            .join('');
          el.setInnerContent(itemsHtml + itemsHtml, { html: true });
        },
      })
      .on('#final-ank-table-body', {
        element(el) {
          const list = payload.luckyNumber?.finalAnk;
          if (!list || list.length === 0) return;
          const rowsHtml = list
            .filter((entry) => /^\d$/.test(entry.digit))
            .map((entry) => {
              const active = entry.slug && catalogBySlug.has(entry.slug) ? catalogBySlug.get(entry.slug) : null;
              const cut = String((Number(entry.digit) + 5) % 10);
              const marketCell = active
                ? `<a href="/panel-chart/${active.slug}/"><strong>${escapeHtml(entry.market)}</strong></a>`
                : `<strong>${escapeHtml(entry.market)}</strong>`;
              const resultCell = active
                ? `<a href="/panel-chart/${active.slug}/">Live</a>`
                : '—';
              const chartCell = active?.chartSlug
                ? `<a href="/jodi-chart/${active.chartSlug}/">Jodi</a> · <a href="/panel-chart/${active.chartSlug}/">Panel</a>`
                : '—';
              return `<tr><td>${marketCell}</td><td style="font-family:var(--font-mono);font-size:1.05rem;font-weight:800;color:var(--brand);">${escapeHtml(entry.digit)}</td><td style="font-family:var(--font-mono);font-weight:700;">${cut}</td><td>${resultCell}</td><td>${chartCell}</td></tr>`;
            })
            .join('');
          if (rowsHtml) el.setInnerContent(rowsHtml, { html: true });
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

    // Canonical http -> https and www -> apex 301 redirect
    const cfVisitor = request.headers.get('cf-visitor') || '';
    const isPlainHttp =
      url.protocol === 'http:' ||
      request.headers.get('x-forwarded-proto') === 'http' ||
      cfVisitor.includes('"http"');
    if (
      (url.hostname === 'sattamatkaresult.online' || url.hostname === 'www.sattamatkaresult.online') &&
      (isPlainHttp || url.hostname.startsWith('www.'))
    ) {
      const target = new URL(request.url);
      target.protocol = 'https:';
      target.hostname = 'sattamatkaresult.online';
      return Response.redirect(target.toString(), 301);
    }

    // Consolidate legacy /sitemap.xml alias to canonical sitemap index
    if (url.pathname === '/sitemap.xml') {
      return Response.redirect(`${url.origin}/sitemap-index.xml`, 301);
    }

    // Canonical market & legacy path redirects / 410s
    const isActiveMarketSlug = (slug: string): boolean =>
      catalogBySlug.has(slug) || slug === 'mh13-main-bazar';

    if (url.pathname === '/kalyan-day-result' || url.pathname === '/kalyan-day-result/') {
      return Response.redirect(`${url.origin}/panel-chart/kalyan/`, 301);
    }
    if (url.pathname === '/golden-ank-today' || url.pathname === '/golden-ank-today/') {
      return Response.redirect(`${url.origin}/golden-ank/`, 301);
    }
    if (
      url.pathname === '/stories' ||
      url.pathname === '/stories/' ||
      url.pathname.startsWith('/stories/')
    ) {
      return goneResponse(url.origin, env);
    }
    if (url.pathname.startsWith('/market/') || url.pathname.startsWith('/entity/')) {
      const slug = url.pathname
        .replace(/^\/(?:market|entity)\//, '')
        .replace(/\/+$/, '');
      if (slug && /^[a-z0-9-]+$/.test(slug)) {
        if (isActiveMarketSlug(slug)) {
          return Response.redirect(`${url.origin}/panel-chart/${slug}/`, 301);
        }
        return goneResponse(url.origin, env);
      }
    }

    // Consolidate active /<slug>-result/ pages into canonical /panel-chart/<slug>/ (1-hop 301)
    const activeResultMatch = url.pathname.match(/^\/([a-z0-9-]+)-result\/?$/);
    const activeResultSlug = activeResultMatch?.[1];
    if (activeResultSlug && isActiveMarketSlug(activeResultSlug)) {
      return Response.redirect(`${url.origin}/panel-chart/${activeResultSlug}/`, 301);
    }

    // Retired market/chart URLs return 410 Gone so search engines drop them promptly
    const retiredMatch = url.pathname.match(
      /^\/(?:(?:jodi|panel)-chart\/([a-z0-9-]+)|([a-z0-9-]+)-result)\/?$/
    );
    const retiredSlug = retiredMatch?.[1] || retiredMatch?.[2];
    if (retiredSlug && RETIRED_SLUGS.has(retiredSlug)) {
      return goneResponse(url.origin, env);
    }

    if (url.pathname === '/api/results.json') {
      return handleResultsRequest(request, env, (p) => ctx.waitUntil(p));
    }

    if (url.pathname === '/api/chart.html') {
      const chartSlug = url.searchParams.get('slug') || '';
      const chartType = url.searchParams.get('type') === 'panel' ? 'panel' : 'jodi';
      if (chartSlug === 'mh13-main-bazar') {
        const manual = await getManualMarket(env, 'mh13-main-bazar');
        const chart = buildManualChartResponse(chartType, manual.table);
        return new Response(chart.html, {
          status: 200,
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
          },
        });
      }
      return handleChartApiRequest(request, env, (p) => ctx.waitUntil(p));
    }

    if (url.pathname === '/api/predictions.json') {
      const { payload } = await getLiveResultsPayload(
        url.origin,
        env,
        (p) => ctx.waitUntil(p),
        { maxWaitMs: 2500 }
      );
      const predPayload = await getPredictionsPayload(
        env,
        payload?.results || [],
        payload?.checkedAt || new Date().toISOString()
      );
      return new Response(JSON.stringify(predPayload), {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
          'CDN-Cache-Control': 'no-store',
        },
      });
    }

    // Manual market admin page
    if (url.pathname === '/admin/mh13-main-bazar' || url.pathname === '/admin/mh13-main-bazar/') {
      return new Response(renderManualAdminPage('mh13-main-bazar', 'MH13 MAIN BAZAR'), {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
          'X-Robots-Tag': 'noindex, nofollow',
        },
      });
    }

    // Manual market APIs
    if (url.pathname.startsWith('/api/manual/mh13-main-bazar')) {
      const slug = 'mh13-main-bazar';
      const jsonHeaders = {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        'X-Robots-Tag': 'noindex, nofollow',
      };

      if (url.pathname === `/api/manual/${slug}` && request.method === 'GET') {
        const data = await getManualMarket(env, slug);
        return new Response(JSON.stringify(data), { status: 200, headers: jsonHeaders });
      }

      if (!(await verifyAdminPin(request, env, slug))) {
        return new Response(JSON.stringify({ error: 'Invalid or missing 4-digit PIN' }), {
          status: 401,
          headers: jsonHeaders,
        });
      }

      if (url.pathname === `/api/manual/${slug}/verify` && request.method === 'POST') {
        return new Response(JSON.stringify({ ok: true }), { status: 200, headers: jsonHeaders });
      }

      if (url.pathname === `/api/manual/${slug}/backup` && request.method === 'GET') {
        const backup = await getManualBackup(env, slug);
        const day = backup.exportedAt.slice(0, 10);
        return new Response(JSON.stringify(backup, null, 2), {
          status: 200,
          headers: {
            ...jsonHeaders,
            'Content-Disposition': `attachment; filename="${slug}-backup-${day}.json"`,
          },
        });
      }

      try {
        if (url.pathname === `/api/manual/${slug}/pin` && request.method === 'POST') {
          const body = (await request.json()) as { currentPin?: string; newPin?: string };
          await changeAdminPin(env, slug, body.currentPin, body.newPin);
          return new Response(JSON.stringify({ ok: true }), { status: 200, headers: jsonHeaders });
        }

        if (url.pathname === `/api/manual/${slug}/restore` && request.method === 'POST') {
          const body = (await request.json()) as {
            fromLastBackup?: boolean;
            config?: Record<string, unknown>;
            table?: unknown;
          };
          const data = await restoreManualBackup(env, slug, body);
          return new Response(JSON.stringify(data), { status: 200, headers: jsonHeaders });
        }

        if (url.pathname === `/api/manual/${slug}/update` && request.method === 'POST') {
          const body = (await request.json()) as Record<string, unknown>;
          const data = await updateManualMarket(env, slug, body);
          return new Response(JSON.stringify(data), { status: 200, headers: jsonHeaders });
        }

        if (url.pathname === `/api/manual/${slug}/table` && request.method === 'POST') {
          const body = (await request.json()) as {
            action: 'add' | 'edit' | 'delete';
            id?: string;
            date?: string;
            open?: string;
            jodi?: string;
            close?: string;
          };
          const data = await mutateManualTable(env, slug, body.action, body);
          return new Response(JSON.stringify(data), { status: 200, headers: jsonHeaders });
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Invalid request';
        return new Response(JSON.stringify({ error: msg }), { status: 400, headers: jsonHeaders });
      }

      return new Response(JSON.stringify({ error: 'Not found' }), { status: 404, headers: jsonHeaders });
    }

    const assetRes = await env.ASSETS.fetch(request);
    if (assetRes.status === 307) {
      const loc = assetRes.headers.get('location');
      if (loc === `${url.pathname}/` || loc === `${url.pathname}/${url.search}`) {
        return Response.redirect(`${url.origin}${url.pathname}/${url.search}`, 301);
      }
    }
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

      if (chartSlug === 'mh13-main-bazar') {
        const manual = await getManualMarket(env, 'mh13-main-bazar');
        const manualChart = buildManualChartResponse(chartType, manual.table);
        return hydrateHtmlResponse(assetRes, null, manualChart, null, manual, null, 'manual');
      }

      const fullMode = url.searchParams.get('full') === '1';

      const [nativeChart, resultsOutcome] = await Promise.all([
        getNativeChartHtml(
          url.origin,
          env,
          chartType,
          chartSlug,
          fullMode,
          (p) => ctx.waitUntil(p),
          2200
        ),
        getLiveResultsPayload(url.origin, env, (p) => ctx.waitUntil(p), { maxWaitMs: 2000 }),
      ]);

      return hydrateHtmlResponse(assetRes, resultsOutcome.payload, nativeChart);
    }

    const needsResults =
      url.pathname === '/' ||
      url.pathname === '/golden-ank/' ||
      url.pathname === '/final-ank/' ||
      url.pathname === '/markets/' ||
      url.pathname === '/morning-markets/' ||
      url.pathname === '/day-markets/' ||
      url.pathname === '/night-markets/';

    if (!needsResults) {
      return hydrateHtmlResponse(assetRes, null, null, null, null, null, 'static');
    }

    const [{ payload }, manual] = await Promise.all([
      getLiveResultsPayload(
        url.origin,
        env,
        (p) => ctx.waitUntil(p),
        { maxWaitMs: 2000 }
      ),
      url.pathname === '/' ? getManualMarket(env, 'mh13-main-bazar') : Promise.resolve(null),
    ]);

    const manualCardHtml = manual ? buildManualHomeCardHtml(manual.config) : null;
    const manualLiveCardHtml =
      manual && manual.config.status === 'live' ? manualCardHtml : null;
    return hydrateHtmlResponse(assetRes, payload, null, manualCardHtml, null, manualLiveCardHtml);
  },

  async scheduled(_event: unknown, env: WorkerEnv, ctx: ExecutionCtx): Promise<void> {
    if (!isTelegramCronWindow()) return;
    if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHANNEL_ID) return;
    const { payload } = await getLiveResultsPayload(
      'https://sattamatkaresult.online',
      env,
      (p) => ctx.waitUntil(p)
    );
    const results = payload && !payload.stale && payload.matchedCount >= 20 ? payload.results : [];
    const predPayload = await getPredictionsPayload(
      env,
      results,
      payload?.checkedAt || new Date().toISOString()
    );
    await publishMorningPredictionsDigest(env, predPayload);
    if (results.length > 0 && payload) {
      await publishTelegramUpdates(env, results, payload.checkedAt, predPayload.predictions);
    }
  },
};
