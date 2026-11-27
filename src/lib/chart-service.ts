import type { LiveResultsEnv } from './results-service.ts';

export interface ChartResponse {
  html: string;
  cached: boolean;
  available: boolean;
  hasMoreArchive: boolean;
  isFull: boolean;
  totalRows: number;
  shownRows: number;
  daysCount: number;
}

const DEFAULT_CHART_ORIGINS = [
  'https://dpbossss.com',
  'https://dpbossss.net',
  'https://dpbosssattamatka.com',
];

const CHART_TTL_SECONDS = 60; // 60s internal PoP cache matching live result cadence
const CHART_FALLBACK_SECONDS = 86400; // 24h fallback
const CHART_TIMEOUT_MS = 3800;
const LONG_CHART_RECENT_ROWS = 208; // ~4 latest years of weekly rows for fast default view

const inflightCharts = new Map<string, Promise<ChartResponse>>();

function getCacheApi(): Cache | undefined {
  try {
    return (caches as unknown as { default?: Cache }).default;
  } catch {
    return undefined;
  }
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

function buildNormalizedThead(type: 'jodi' | 'panel', daysCount: number): string {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].slice(0, daysCount);
  if (type === 'panel') {
    return `<thead><tr><th>Date</th>${days.map((d) => `<th colspan="3">${d}</th>`).join('')}</tr></thead>`;
  }
  return `<thead><tr>${days.map((d) => `<th>${d}</th>`).join('')}</tr></thead>`;
}

function cleanRowMarkup(rawRow: string): string {
  let row = rawRow.replace(/<(script|style|iframe|object|embed|noscript|form|button|input)[^>]*>[\s\S]*?<\/\1>/gi, '');
  row = row.replace(/<!--[\s\S]*?-->/g, '');

  // Ensure any unclosed <td> / <th> in malformed upstream trailing weeks is cleanly terminated
  const hasTh = /<th\b/i.test(row) && !/<td\b/i.test(row);
  if (hasTh) {
    row = row.replace(/<th([^>]*)>([\s\S]*?)(?:<\/th>|(?=<th\b|<\/tr>|$))/gi, (_m, thAttrs: string, innerRaw: string) => {
      const colspanMatch = thAttrs.match(/\bcolspan\s*=\s*["']?(\d+)["']?/i);
      const rowspanMatch = thAttrs.match(/\browspan\s*=\s*["']?(\d+)["']?/i);
      const cleanInner = innerRaw.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
      const attrs: string[] = [];
      if (colspanMatch) attrs.push(`colspan="${colspanMatch[1]}"`);
      if (rowspanMatch) attrs.push(`rowspan="${rowspanMatch[1]}"`);
      return `<th${attrs.length ? ' ' + attrs.join(' ') : ''}>${cleanInner}</th>`;
    });
  } else {
    row = row.replace(/<td([^>]*)>([\s\S]*?)(?:<\/td>|(?=<td\b|<\/tr>|$))/gi, (_m, tdAttrs: string, innerRaw: string) => {
      const hasRedAttr =
        /\bclass\s*=\s*["'][^"']*\br\b[^"']*["']/i.test(tdAttrs) ||
        /\bclass\s*=\s*["'][^"']*\br\b[^"']*["']/i.test(innerRaw) ||
        /color\s*:\s*(red|#ff00|#cb20|#d904|#e21b)/i.test(tdAttrs + innerRaw);

      const colspanMatch = tdAttrs.match(/\bcolspan\s*=\s*["']?(\d+)["']?/i);
      const rowspanMatch = tdAttrs.match(/\browspan\s*=\s*["']?(\d+)["']?/i);

      const cleanInner = innerRaw
        .replace(/<br\s*\/?>/gi, '[[BR]]')
        .replace(/<[^>]+>/g, '')
        .replace(/\[\[BR\]\]/g, '<br>')
        .replace(/\s+/g, ' ')
        .trim();

      const attrs: string[] = [];
      if (colspanMatch) attrs.push(`colspan="${colspanMatch[1]}"`);
      if (rowspanMatch) attrs.push(`rowspan="${rowspanMatch[1]}"`);
      if (hasRedAttr) attrs.push('class="r"');

      return `<td${attrs.length ? ' ' + attrs.join(' ') : ''}>${cleanInner}</td>`;
    });
  }

  // Preserve only clean <tr> wrapper containing sanitized cell elements
  const innerCells = row.replace(/<\/?tr[^>]*>/gi, '').trim();
  return `<tr>${innerCells}</tr>`;
}

/**
 * Splits a <tbody> or <table> chunk by opening <tr...> tags rather than requiring closing </tr>,
 * so live current-week rows on upstream chart pages that omit the final </tr> before </tbody>
 * are preserved intact.
 */
function extractRawTableRows(fragmentHtml: string): string[] {
  const cleaned = fragmentHtml
    .replace(/<\/?tbody[^>]*>/gi, '')
    .replace(/<\/?table[^>]*>/gi, '');
  const parts = cleaned.split(/<tr\b[^>]*>/i);
  const rows: string[] = [];
  for (let i = 1; i < parts.length; i++) {
    const body = parts[i].replace(/<\/tr>[\s\S]*$/i, '').trim();
    if (body && /<(td|th)\b/i.test(body)) {
      rows.push(`<tr>${body}</tr>`);
    }
  }
  return rows;
}

export interface SanitizedChartResult {
  html: string;
  hasMoreArchive: boolean;
  totalRows: number;
  shownRows: number;
  daysCount: number;
  isFull: boolean;
}

/**
 * Extracts exact chart rows & column structure (5-day, 6-day, or 7-day), fixes
 * misaligned upstream <thead> headers when tbody has more days (e.g. Sun missing in header),
 * and serves either recent ~4 years or complete full archive cleanly.
 */
export function sanitizeChartTableHtml(
  rawHtml: string,
  type: 'jodi' | 'panel',
  full: boolean
): SanitizedChartResult | null {
  const tableMatch =
    rawHtml.match(/<table[^>]*class=["'][^"']*chart-table[^"']*["'][^>]*>[\s\S]*?<\/table>/i) ||
    rawHtml.match(/<table[^>]*class=["'][^"']*panel-chart[^"']*["'][^>]*>[\s\S]*?<\/table>/i) ||
    rawHtml.match(/<table[\s\S]*?<\/table>/i);

  if (!tableMatch) return null;

  const rawTable = tableMatch[0];
  const hasUpstreamFullBtn = /full_chart/i.test(rawHtml);

  const theadRaw = rawTable.match(/<thead[\s\S]*?<\/thead>/i)?.[0] || '';
  const tbodyRaw = rawTable.match(/<tbody[\s\S]*?(?:<\/tbody>|<\/table>|$)/i)?.[0] || rawTable;

  const rawRows = extractRawTableRows(tbodyRaw);
  // Filter out any duplicate header-only row accidentally placed inside tbody when no <thead> existed
  const dataRowsRaw = theadRaw
    ? rawRows
    : rawRows.filter((r, idx) => idx > 0 || !/<th\b/i.test(r));

  if (dataRowsRaw.length === 0) return null;

  const cleanedRowsRaw = dataRowsRaw.map(cleanRowMarkup).filter((r) => /<td\b/i.test(r));
  const totalRows = cleanedRowsRaw.length;
  if (totalRows === 0) return null;

  // Detect exact weekday column count (5, 6, or 7 days) directly from data rows
  let maxTds = 0;
  for (let i = 0; i < Math.min(cleanedRowsRaw.length, 20); i++) {
    const tdMatches = cleanedRowsRaw[i].match(/<td\b/gi);
    if (tdMatches && tdMatches.length > maxTds) maxTds = tdMatches.length;
  }

  let daysCount = type === 'panel' ? Math.round((maxTds - 1) / 3) : maxTds;
  if (daysCount < 5 || daysCount > 7) {
    const thCount = (theadRaw.match(/<th\b/gi) || []).length;
    daysCount = type === 'panel' ? Math.max(5, Math.min(7, thCount - 1)) : Math.max(5, Math.min(7, thCount));
  }

  // Pad trailing partial week rows (e.g. current week Mon–Fri out of Mon–Sun) so grid stays rectangular
  const expectedColCount = type === 'panel' ? 1 + daysCount * 3 : daysCount;
  const cleanedRows = cleanedRowsRaw.map((rowHtml) => {
    const tdCount = (rowHtml.match(/<td\b/gi) || []).length;
    const hasColspan = /\bcolspan\s*=/i.test(rowHtml);
    if (!hasColspan && tdCount > 0 && tdCount < expectedColCount) {
      const missing = expectedColCount - tdCount;
      return rowHtml.replace(/<\/tr>$/i, `${'<td></td>'.repeat(missing)}</tr>`);
    }
    return rowHtml;
  });

  // Check if source thead day count matches detected tbody day count
  const headerThCount = (theadRaw.match(/<th\b/gi) || []).length;
  const expectedThCount = type === 'panel' ? daysCount + 1 : daysCount;
  const cleanThead =
    theadRaw && headerThCount === expectedThCount
      ? `<thead>${cleanRowMarkup(theadRaw.replace(/<\/?thead[^>]*>/gi, ''))}</thead>`
      : buildNormalizedThead(type, daysCount);

  // If long chart and default (!full) view requested, slice to latest ~4 years (~208 weeks)
  let rowsToRender = cleanedRows;
  let hasMoreArchive = hasUpstreamFullBtn;

  if (!full && totalRows > LONG_CHART_RECENT_ROWS + 20) {
    rowsToRender = cleanedRows.slice(-LONG_CHART_RECENT_ROWS);
    hasMoreArchive = true;
  }

  const shownRows = rowsToRender.length;
  const tableHtml = `<table class="native-chart-table native-chart--${type} native-chart--${daysCount}d" data-days="${daysCount}" data-has-more="${hasMoreArchive ? '1' : '0'}" data-is-full="${full ? '1' : '0'}" data-total-rows="${totalRows}" data-shown-rows="${shownRows}">${cleanThead}<tbody>${rowsToRender.join('')}</tbody></table>`;

  return {
    html: tableHtml,
    hasMoreArchive,
    totalRows,
    shownRows,
    daysCount,
    isFull: full,
  };
}

async function fetchChartFromOrigins(
  origins: string[],
  type: 'jodi' | 'panel',
  chartSlug: string,
  full: boolean
): Promise<SanitizedChartResult | null> {
  const pathPrefix = type === 'jodi' ? 'jodi-chart-record' : 'panel-chart-record';
  const query = full ? '?full_chart' : '';

  for (const base of origins) {
    const cleanBase = base.replace(/\/+$/, '');
    const targetUrl = `${cleanBase}/${pathPrefix}/${chartSlug}.php${query}`;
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
      const cleaned = sanitizeChartTableHtml(html, type, full);
      if (cleaned) return cleaned;
    } catch {
      // Fall back to next configured origin
    } finally {
      clearTimeout(timer);
    }
  }

  return null;
}

export async function getNativeChartHtml(
  origin: string,
  env: LiveResultsEnv,
  type: 'jodi' | 'panel',
  chartSlug: string,
  full = false,
  waitUntil?: (p: Promise<unknown>) => void,
  maxWaitMs?: number
): Promise<ChartResponse> {
  if (!/^[a-z0-9-]+$/.test(chartSlug)) {
    return {
      html: '',
      cached: false,
      available: false,
      hasMoreArchive: false,
      isFull: full,
      totalRows: 0,
      shownRows: 0,
      daysCount: 6,
    };
  }

  const modeKey = full ? 'full' : 'recent';
  const cache = getCacheApi();
  const primaryKey = new Request(`${origin}/__internal/chart-${type}-${chartSlug}-${modeKey}-v3.json`, {
    method: 'GET',
  });
  const fallbackKey = new Request(`${origin}/__internal/chart-${type}-${chartSlug}-${modeKey}-fb-v3.json`, {
    method: 'GET',
  });

  if (cache) {
    try {
      const hit = await cache.match(primaryKey);
      if (hit) {
        const data = (await hit.json()) as SanitizedChartResult;
        return { ...data, cached: true, available: Boolean(data.html) };
      }
    } catch {
      // Cache miss or invalid entry
    }
  }

  let fallbackData: SanitizedChartResult | null = null;
  if (cache) {
    try {
      const fb = await cache.match(fallbackKey);
      if (fb) fallbackData = (await fb.json()) as SanitizedChartResult;
    } catch {
      fallbackData = null;
    }
  }

  const flightKey = `${type}:${chartSlug}:${modeKey}`;
  let inflight = inflightCharts.get(flightKey);
  if (!inflight) {
    const origins = resolveChartOrigins(env);
    inflight = (async (): Promise<ChartResponse> => {
      const parsed = await fetchChartFromOrigins(origins, type, chartSlug, full);
      if (parsed) {
        if (cache) {
          const jsonStr = JSON.stringify(parsed);
          const putPrimary = cache.put(
            primaryKey,
            new Response(jsonStr, {
              headers: {
                'Content-Type': 'application/json; charset=utf-8',
                'Cache-Control': `public, max-age=${CHART_TTL_SECONDS}`,
              },
            })
          );
          const putFallback = cache.put(
            fallbackKey,
            new Response(jsonStr, {
              headers: {
                'Content-Type': 'application/json; charset=utf-8',
                'Cache-Control': `public, max-age=${CHART_FALLBACK_SECONDS}`,
              },
            })
          );
          if (waitUntil) {
            waitUntil(putPrimary);
            waitUntil(putFallback);
          }
        }
        return { ...parsed, cached: false, available: true };
      }
      if (fallbackData) {
        return { ...fallbackData, cached: true, available: true };
      }
      return {
        html: '',
        cached: false,
        available: false,
        hasMoreArchive: false,
        isFull: full,
        totalRows: 0,
        shownRows: 0,
        daysCount: 6,
      };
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
      return fallbackData
        ? { ...fallbackData, cached: true, available: true }
        : {
            html: '',
            cached: false,
            available: false,
            hasMoreArchive: false,
            isFull: full,
            totalRows: 0,
            shownRows: 0,
            daysCount: 6,
          };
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
  const full = url.searchParams.get('full') === '1';

  if ((typeParam !== 'jodi' && typeParam !== 'panel') || !/^[a-z0-9-]+$/.test(slugParam)) {
    return new Response('<p class="chart-empty">Chart record unavailable.</p>', {
      status: 400,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      },
    });
  }

  const result = await getNativeChartHtml(url.origin, env, typeParam, slugParam, full, waitUntil);
  const body = result.available
    ? result.html
    : '<p class="chart-empty">Historical chart record is updating. Please check again shortly.</p>';

  return new Response(request.method === 'HEAD' ? null : body, {
    status: result.available ? 200 : 503,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      'CDN-Cache-Control': 'no-store',
      'X-Chart-Days': String(result.daysCount),
      'X-Chart-Has-More': result.hasMoreArchive ? '1' : '0',
      'X-Chart-Full': result.isFull ? '1' : '0',
    },
  });
}
