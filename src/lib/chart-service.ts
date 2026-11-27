import type { LiveResultsEnv } from './results-service.ts';

export interface ChartResponse {
  html: string;
  cached: boolean;
  available: boolean;
}

const DEFAULT_CHART_ORIGINS = [
  'https://dpbossss.com',
  'https://dpbossss.net',
  'https://dpbosssattamatka.com',
];

const CHART_TTL_SECONDS = 1800; // 30 minutes PoP edge cache for historical weekly tables
const CHART_FALLBACK_SECONDS = 86400; // 24 hours fallback
const CHART_TIMEOUT_MS = 3500;

const inflightCharts = new Map<string, Promise<ChartResponse>>();

function getCacheApi(): Cache | undefined {
  try {
    return (caches as unknown as { default?: Cache }).default;
  } catch {
    return undefined;
  }
}

/**
 * Extract only the weekly chart <table> and sanitize away all scripts, links,
 * banners, ads, and external attributes so it renders cleanly as a native table.
 */
export function sanitizeChartTableHtml(
  rawHtml: string,
  type: 'jodi' | 'panel'
): string | null {
  const tableMatch =
    rawHtml.match(/<table[^>]*class=["'][^"']*chart-table[^"']*["'][^>]*>[\s\S]*?<\/table>/i) ||
    rawHtml.match(/<table[^>]*class=["'][^"']*panel-chart[^"']*["'][^>]*>[\s\S]*?<\/table>/i) ||
    rawHtml.match(/<table[\s\S]*?<\/table>/i);

  if (!tableMatch) return null;

  let tbl = tableMatch[0];

  // Strip dangerous or unwanted blocks completely
  tbl = tbl.replace(/<(script|style|iframe|object|embed|noscript|form|button|input)[^>]*>[\s\S]*?<\/\1>/gi, '');
  // Remove <a> tags while keeping inner cell digits/text
  tbl = tbl.replace(/<\/?a\b[^>]*>/gi, '');
  // Remove comments
  tbl = tbl.replace(/<!--[\s\S]*?-->/g, '');

  // Strictly normalize opening tags and allowlist attributes (colspan, rowspan, class="r" only)
  tbl = tbl.replace(/<(\/?)([a-zA-Z0-9]+)([^>]*)>/g, (_full, slash: string, tagRaw: string, attrsRaw: string) => {
    const tag = tagRaw.toLowerCase();
    if (!['table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'br'].includes(tag)) {
      return '';
    }
    if (slash) {
      return `</${tag}>`;
    }
    if (tag === 'br') {
      return '<br>';
    }
    if (tag === 'table') {
      return `<table class="native-chart-table native-chart--${type}">`;
    }
    const attrs: string[] = [];
    if (tag === 'th' || tag === 'td') {
      const colspanMatch = attrsRaw.match(/\bcolspan\s*=\s*["']?(\d+)["']?/i);
      if (colspanMatch) attrs.push(`colspan="${colspanMatch[1]}"`);
      const rowspanMatch = attrsRaw.match(/\browspan\s*=\s*["']?(\d+)["']?/i);
      if (rowspanMatch) attrs.push(`rowspan="${rowspanMatch[1]}"`);
      const classMatch = attrsRaw.match(/\bclass\s*=\s*["']([^"']*)["']/i);
      if (classMatch && /\br\b/i.test(classMatch[1])) {
        attrs.push('class="r"');
      }
    }
    return attrs.length > 0 ? `<${tag} ${attrs.join(' ')}>` : `<${tag}>`;
  });

  // Guard against empty placeholder or malformed tables without rows
  if (!/<t[dh]\b/i.test(tbl) || tbl.length < 80) {
    return null;
  }

  return tbl.replace(/\s{2,}/g, ' ').trim();
}

async function fetchChartFromOrigins(
  origins: string[],
  type: 'jodi' | 'panel',
  chartSlug: string
): Promise<string | null> {
  const pathPrefix = type === 'jodi' ? 'jodi-chart-record' : 'panel-chart-record';

  for (const base of origins) {
    const cleanBase = base.replace(/\/+$/, '');
    const targetUrl = `${cleanBase}/${pathPrefix}/${chartSlug}.php`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), CHART_TIMEOUT_MS);

    try {
      const res = await fetch(targetUrl, {
        method: 'GET',
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; SattaMatkaResult/1.0)',
          Accept: 'text/html,application/xhtml+xml',
        },
        signal: controller.signal,
        cf: { cacheTtl: 0, cacheEverything: false },
      } as RequestInit);

      if (!res.ok) continue;
      const html = await res.text();
      const cleaned = sanitizeChartTableHtml(html, type);
      if (cleaned) return cleaned;
    } catch {
      // Try secondary origin cleanly
    } finally {
      clearTimeout(timer);
    }
  }

  return null;
}

function resolveChartOrigins(env: LiveResultsEnv): string[] {
  const list = [env.SOURCE_URL, env.SECONDARY_SOURCE_URL, env.TERTIARY_SOURCE_URL]
    .filter((u): u is string => Boolean(u))
    .map((u) => {
      try {
        return new URL(u).origin;
      } catch {
        return '';
      }
    })
    .filter(Boolean);
  return list.length > 0 ? list : DEFAULT_CHART_ORIGINS;
}

export async function getNativeChartHtml(
  origin: string,
  env: LiveResultsEnv,
  type: 'jodi' | 'panel',
  chartSlug: string,
  waitUntil?: (p: Promise<unknown>) => void,
  maxWaitMs?: number
): Promise<ChartResponse> {
  if (!/^[a-z0-9-]+$/.test(chartSlug)) {
    return { html: '', cached: false, available: false };
  }

  const cache = getCacheApi();
  const primaryKey = new Request(`${origin}/__internal/chart-${type}-${chartSlug}-v1.html`, {
    method: 'GET',
  });
  const fallbackKey = new Request(`${origin}/__internal/chart-${type}-${chartSlug}-fallback.html`, {
    method: 'GET',
  });

  if (cache) {
    try {
      const hit = await cache.match(primaryKey);
      if (hit) {
        return { html: await hit.text(), cached: true, available: true };
      }
    } catch {
      // Fall through to fetch
    }
  }

  let fallbackHtml = '';
  if (cache) {
    try {
      const fb = await cache.match(fallbackKey);
      if (fb) fallbackHtml = await fb.text();
    } catch {
      fallbackHtml = '';
    }
  }

  const flightKey = `${type}:${chartSlug}`;
  let inflight = inflightCharts.get(flightKey);
  if (!inflight) {
    const origins = resolveChartOrigins(env);
    inflight = (async (): Promise<ChartResponse> => {
      const tableHtml = await fetchChartFromOrigins(origins, type, chartSlug);
      if (tableHtml) {
        if (cache) {
          const putPrimary = cache.put(
            primaryKey,
            new Response(tableHtml, {
              headers: {
                'Content-Type': 'text/html; charset=utf-8',
                'Cache-Control': `public, max-age=${CHART_TTL_SECONDS}`,
              },
            })
          );
          const putFallback = cache.put(
            fallbackKey,
            new Response(tableHtml, {
              headers: {
                'Content-Type': 'text/html; charset=utf-8',
                'Cache-Control': `public, max-age=${CHART_FALLBACK_SECONDS}`,
              },
            })
          );
          if (waitUntil) {
            waitUntil(putPrimary);
            waitUntil(putFallback);
          }
        }
        return { html: tableHtml, cached: false, available: true };
      }
      if (fallbackHtml) {
        return { html: fallbackHtml, cached: true, available: true };
      }
      return { html: '', cached: false, available: false };
    })().finally(() => {
      inflightCharts.delete(flightKey);
    });
    inflightCharts.set(flightKey, inflight);
  }

  if (maxWaitMs && maxWaitMs > 0) {
    if (waitUntil) waitUntil(inflight);
    const winner = await Promise.race<ChartResponse | 'timeout'>([
      inflight,
      new Promise<'timeout'>((resolve) => setTimeout(() => resolve('timeout'), maxWaitMs)),
    ]);
    if (winner === 'timeout') {
      return fallbackHtml
        ? { html: fallbackHtml, cached: true, available: true }
        : { html: '', cached: false, available: false };
    }
    return winner;
  }

  return await inflight;
}

export async function handleChartApiRequest(
  request: Request,
  env: LiveResultsEnv,
  waitUntil?: (p: Promise<unknown>) => void
): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method not allowed', { status: 405 });
  }

  const url = new URL(request.url);
  const typeParam = url.searchParams.get('type');
  const slugParam = (url.searchParams.get('slug') || '').trim().toLowerCase();

  if ((typeParam !== 'jodi' && typeParam !== 'panel') || !/^[a-z0-9-]+$/.test(slugParam)) {
    return new Response('<p class="chart-empty">Chart record unavailable.</p>', {
      status: 400,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      },
    });
  }

  const result = await getNativeChartHtml(url.origin, env, typeParam, slugParam, waitUntil);
  const body = result.available
    ? result.html
    : '<p class="chart-empty">Historical chart record is updating. Please check again shortly.</p>';

  return new Response(request.method === 'HEAD' ? null : body, {
    status: result.available ? 200 : 503,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      'CDN-Cache-Control': 'no-store',
    },
  });
}
