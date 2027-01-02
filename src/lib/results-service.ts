import {
  getWaitingResults,
  parseSourceHtml,
  validateResultsPayload,
  type LuckyNumberData,
  type MarketResult,
} from './results-parser.ts';
import type { TelegramEnv } from './telegram-service.ts';

export interface LiveResultsEnv extends TelegramEnv {
  SOURCE_URL?: string;
  SECONDARY_SOURCE_URL?: string;
  TERTIARY_SOURCE_URL?: string;
  CACHE_TTL?: string;
}

export interface ApiPayload {
  results: MarketResult[];
  lastSync: string;
  checkedAt: string;
  sourceLastModified: string;
  source: string;
  stale: boolean;
  count: number;
  matchedCount: number;
  luckyNumber?: LuckyNumberData;
}

interface StoredFallback {
  payload: ApiPayload;
  etag?: string;
  lastModified?: string;
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, If-None-Match, If-Modified-Since',
  'Access-Control-Max-Age': '86400',
};

const NO_CACHE_HEADERS: Record<string, string> = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  'CDN-Cache-Control': 'no-store',
  Pragma: 'no-cache',
  Expires: '0',
};

const DEFAULT_SOURCES = [
  'https://dpbossss.com/',
  'https://dpbossss.net/',
  'https://dpbosssattamatka.com/',
];

const UPSTREAM_TIMEOUT_MS = 4500;
const FALLBACK_TTL_SECONDS = 21600; // 6 hours

// Module-level request deduplication inside a single Worker isolate
let inflightRefresh: Promise<ApiPayload> | null = null;

function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS_HEADERS,
      ...NO_CACHE_HEADERS,
      ...extraHeaders,
    },
  });
}

async function fetchUpstreamHtml(
  url: string,
  conditional?: { etag?: string; lastModified?: string }
): Promise<
  | { kind: 'modified'; html: string; etag?: string; lastModified?: string }
  | { kind: 'not-modified'; lastModified?: string; etag?: string }
> {
  const headers: Record<string, string> = {
    'User-Agent': 'SattaMatkaResultBot/1.0 (+https://sattamatkaresult.online/)',
    Accept: 'text/html,application/xhtml+xml',
  };

  if (conditional?.etag) headers['If-None-Match'] = conditional.etag;
  if (conditional?.lastModified) headers['If-Modified-Since'] = conditional.lastModified;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    // Bypass Worker intermediate fetch cache (cf.cacheTtl=0) so refreshes read live source freshness
    const fetchOpts: Record<string, unknown> = {
      method: 'GET',
      headers,
      signal: controller.signal,
      cf: { cacheTtl: 0, cacheEverything: false },
    };

    const res = await fetch(url, fetchOpts as RequestInit);

    if (res.status === 304) {
      return {
        kind: 'not-modified',
        etag: res.headers.get('ETag') || conditional?.etag,
        lastModified: res.headers.get('Last-Modified') || conditional?.lastModified,
      };
    }

    if (res.status === 429 || res.status === 403) {
      throw new Error(`Upstream rate/access block HTTP ${res.status}`);
    }

    if (!res.ok) {
      throw new Error(`Upstream HTTP ${res.status}`);
    }

    const html = await res.text();
    return {
      kind: 'modified',
      html,
      etag: res.headers.get('ETag') || undefined,
      lastModified: res.headers.get('Last-Modified') || undefined,
    };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchSourceWithRetry(
  url: string,
  conditional?: { etag?: string; lastModified?: string }
) {
  try {
    return await fetchUpstreamHtml(url, conditional);
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('429') || msg.includes('403')) {
      throw err;
    }
    await new Promise((r) => setTimeout(r, 250));
    return await fetchUpstreamHtml(url, conditional);
  }
}

function getCacheApi(): Cache | undefined {
  try {
    return (caches as unknown as { default?: Cache }).default;
  } catch {
    return undefined;
  }
}

async function readFallbackCache(
  cache: Cache | undefined,
  fallbackReq: Request
): Promise<StoredFallback | null> {
  if (!cache) return null;
  try {
    const match = await cache.match(fallbackReq);
    if (!match) return null;
    return (await match.json()) as StoredFallback;
  } catch {
    return null;
  }
}

async function refreshFromSources(
  sources: string[],
  fallbackData: StoredFallback | null,
  cache: Cache | undefined,
  fallbackReq: Request,
  waitUntil?: (p: Promise<unknown>) => void
): Promise<ApiPayload> {
  const checkedAt = new Date().toISOString();

  for (let i = 0; i < sources.length; i++) {
    const sourceUrl = sources[i];
    const useConditional =
      i === 0 && fallbackData && fallbackData.payload.source === sources[0]
        ? { etag: fallbackData.etag, lastModified: fallbackData.lastModified }
        : undefined;

    try {
      const outcome = await fetchSourceWithRetry(sourceUrl, useConditional);

      if (outcome.kind === 'not-modified' && fallbackData) {
        const refreshed: ApiPayload = {
          ...fallbackData.payload,
          checkedAt,
          sourceLastModified: outcome.lastModified || fallbackData.payload.sourceLastModified,
          stale: false,
        };
        if (cache && waitUntil) {
          const updatedFallback: StoredFallback = {
            payload: refreshed,
            etag: outcome.etag || fallbackData.etag,
            lastModified: outcome.lastModified || fallbackData.lastModified,
          };
          waitUntil(
            cache.put(
              fallbackReq,
              new Response(JSON.stringify(updatedFallback), {
                headers: {
                  'Content-Type': 'application/json',
                  'Cache-Control': `public, max-age=${FALLBACK_TTL_SECONDS}`,
                },
              })
            )
          );
        }
        return refreshed;
      }

      if (outcome.kind === 'modified') {
        const now = new Date().toISOString();
        const parsed = parseSourceHtml(outcome.html, now);

        if (parsed.matchedCount >= 20 && validateResultsPayload(parsed.results)) {
          const payload: ApiPayload = {
            results: parsed.results,
            lastSync: now,
            checkedAt,
            sourceLastModified: outcome.lastModified || '',
            source: sourceUrl,
            stale: false,
            count: parsed.results.length,
            matchedCount: parsed.matchedCount,
            ...(parsed.luckyNumber ? { luckyNumber: parsed.luckyNumber } : {}),
          };

          if (cache && waitUntil) {
            const storeObj: StoredFallback = {
              payload,
              etag: outcome.etag,
              lastModified: outcome.lastModified,
            };
            waitUntil(
              cache.put(
                fallbackReq,
                new Response(JSON.stringify(storeObj), {
                  headers: {
                    'Content-Type': 'application/json',
                    'Cache-Control': `public, max-age=${FALLBACK_TTL_SECONDS}`,
                  },
                })
              )
            );
          }

          return payload;
        }
      }
    } catch {
      // Fall through to next configured source
    }
  }

  if (fallbackData) {
    return {
      ...fallbackData.payload,
      checkedAt,
      source: 'cached-fallback',
      stale: true,
    };
  }

  const waiting = getWaitingResults();
  return {
    results: waiting,
    lastSync: '',
    checkedAt,
    sourceLastModified: '',
    source: 'unavailable',
    stale: true,
    count: waiting.length,
    matchedCount: 0,
  };
}

function resolveSources(env: LiveResultsEnv): string[] {
  return [
    env.SOURCE_URL || DEFAULT_SOURCES[0],
    env.SECONDARY_SOURCE_URL || DEFAULT_SOURCES[1],
    env.TERTIARY_SOURCE_URL || DEFAULT_SOURCES[2],
  ].filter(Boolean);
}

/**
 * Shared edge retrieval used both by /api/results.json and HTMLRewriter SSR hydration.
 * Maintains a short internal PoP upstream sync lock (45-60s) while keeping HTTP responses uncached.
 */
export async function getLiveResultsPayload(
  origin: string,
  env: LiveResultsEnv,
  waitUntil?: (p: Promise<unknown>) => void,
  options?: { maxWaitMs?: number }
): Promise<{ payload: ApiPayload | null; cacheHit: boolean }> {
  const cacheTtl = Math.max(30, parseInt(env.CACHE_TTL || '45', 10) || 45);
  const cache = getCacheApi();
  const internalKey = new Request(`${origin}/__internal/live-results-v4.json`, { method: 'GET' });
  const fallbackKey = new Request(`${origin}/__internal/live-results-fallback-v4.json`, {
    method: 'GET',
  });

  if (cache) {
    try {
      const cached = await cache.match(internalKey);
      if (cached) {
        const data = (await cached.json()) as ApiPayload;
        return { payload: data, cacheHit: true };
      }
    } catch {
      // Proceed to refresh
    }
  }

  const fallbackData = await readFallbackCache(cache, fallbackKey);

  if (!inflightRefresh) {
    const sources = resolveSources(env);
    inflightRefresh = refreshFromSources(sources, fallbackData, cache, fallbackKey, waitUntil)
      .then((payload) => {
        if (cache && payload.source !== 'unavailable') {
          const edgeTtl = payload.stale ? 15 : cacheTtl;
          const cacheWrite = cache.put(
            internalKey,
            new Response(JSON.stringify(payload), {
              headers: {
                'Content-Type': 'application/json; charset=utf-8',
                'Cache-Control': `public, max-age=${edgeTtl}`,
              },
            })
          );
          if (waitUntil) waitUntil(cacheWrite);
        }
        return payload;
      })
      .finally(() => {
        inflightRefresh = null;
      });
  }

  if (options?.maxWaitMs && options.maxWaitMs > 0) {
    if (waitUntil) waitUntil(inflightRefresh);
    // Non-blocking SWR: serve last-verified cached payload immediately for HTML SSR
    // while refreshing upstream in the background so TTFB stays fast.
    if (fallbackData) {
      const lastSyncMs = fallbackData.payload.lastSync
        ? Date.parse(fallbackData.payload.lastSync)
        : NaN;
      const isStale = !Number.isFinite(lastSyncMs) || Date.now() - lastSyncMs > 10 * 60_000;
      return {
        payload: {
          ...fallbackData.payload,
          checkedAt: new Date().toISOString(),
          stale: isStale,
        },
        cacheHit: true,
      };
    }
    const raceWinner = await Promise.race<ApiPayload | 'timeout'>([
      inflightRefresh,
      new Promise<'timeout'>((resolve) => setTimeout(() => resolve('timeout'), options.maxWaitMs)),
    ]);

    if (raceWinner === 'timeout') {
      return { payload: null, cacheHit: false };
    }

    return { payload: raceWinner, cacheHit: false };
  }

  const payload = await inflightRefresh;
  return { payload, cacheHit: false };
}

export async function handleResultsRequest(
  request: Request,
  env: LiveResultsEnv,
  waitUntil?: (p: Promise<unknown>) => void
): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const url = new URL(request.url);
  const { payload, cacheHit } = await getLiveResultsPayload(url.origin, env, waitUntil);

  const safePayload: ApiPayload = payload ?? {
    results: getWaitingResults(),
    lastSync: '',
    checkedAt: new Date().toISOString(),
    sourceLastModified: '',
    source: 'unavailable',
    stale: true,
    count: 0,
    matchedCount: 0,
  };

  const weakEtag = `W/"${safePayload.lastSync || 'none'}-${safePayload.matchedCount}-${safePayload.stale ? 's' : 'f'}"`;

  const headers: Record<string, string> = {
    ...NO_CACHE_HEADERS,
    ETag: weakEtag,
    'X-Cache': cacheHit ? 'HIT' : 'LIVE',
  };

  // Keep upstream origin URLs private server-side so client payloads never expose source websites
  const publicPayload: ApiPayload = {
    ...safePayload,
    source: safePayload.stale ? 'cached' : 'live',
  };

  if (request.headers.get('If-None-Match') === weakEtag) {
    return new Response(null, { status: 304, headers: { ...CORS_HEADERS, ...headers } });
  }

  if (request.method === 'HEAD') {
    return new Response(null, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        ...CORS_HEADERS,
        ...headers,
      },
    });
  }

  return jsonResponse(publicPayload, 200, headers);
}
