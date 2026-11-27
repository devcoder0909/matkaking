import {
  getWaitingResults,
  parseSourceHtml,
  validateResultsPayload,
  type MarketResult,
} from './results-parser.ts';

export interface LiveResultsEnv {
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
    const res = await fetch(url, {
      method: 'GET',
      headers,
      signal: controller.signal,
    });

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
    // Do not retry explicit rate-limit / block responses
    if (msg.includes('429') || msg.includes('403')) {
      throw err;
    }
    await new Promise((r) => setTimeout(r, 300));
    return await fetchUpstreamHtml(url, conditional);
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
    // Only send conditional headers to primary source when matching primary cache
    const useConditional =
      i === 0 && fallbackData && fallbackData.payload.source === sources[0]
        ? { etag: fallbackData.etag, lastModified: fallbackData.lastModified }
        : undefined;

    try {
      const outcome = await fetchSourceWithRetry(sourceUrl, useConditional);

      if (outcome.kind === 'not-modified' && fallbackData) {
        // Source unchanged: preserve original lastSync and result timestamps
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

        // Sanity guard: require at least 20 matched markets and valid structure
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

  // All sources failed or returned invalid data: fallback to last verified cache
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
  const cacheTtl = Math.max(30, parseInt(env.CACHE_TTL || '60', 10) || 60);

  let cache: Cache | undefined;
  try {
    cache = (caches as unknown as { default?: Cache }).default;
  } catch {
    cache = undefined;
  }

  const canonicalCacheUrl = `${url.origin}/api/results.json`;
  const cacheKey = new Request(canonicalCacheUrl, { method: 'GET' });
  const fallbackKey = new Request(`${canonicalCacheUrl}?__fallback=1`, { method: 'GET' });

  // 1. Check short-lived edge cache
  if (cache) {
    const cached = await cache.match(cacheKey);
    if (cached) {
      const etag = cached.headers.get('ETag');
      if (etag && request.headers.get('If-None-Match') === etag) {
        return new Response(null, {
          status: 304,
          headers: { ...CORS_HEADERS, ETag: etag, 'X-Cache': 'HIT' },
        });
      }
      if (request.method === 'HEAD') {
        return new Response(null, { status: 200, headers: cached.headers });
      }
      const hit = new Response(cached.body, cached);
      hit.headers.set('X-Cache', 'HIT');
      return hit;
    }
  }

  const sources = [
    env.SOURCE_URL || DEFAULT_SOURCES[0],
    env.SECONDARY_SOURCE_URL || DEFAULT_SOURCES[1],
    env.TERTIARY_SOURCE_URL || DEFAULT_SOURCES[2],
  ].filter(Boolean);

  const fallbackData = await readFallbackCache(cache, fallbackKey);

  // 2. Request deduplication across concurrent misses in this isolate
  if (!inflightRefresh) {
    inflightRefresh = refreshFromSources(sources, fallbackData, cache, fallbackKey, waitUntil).finally(
      () => {
        inflightRefresh = null;
      }
    );
  }

  const payload = await inflightRefresh;
  const weakEtag = `W/"${payload.lastSync || 'none'}-${payload.matchedCount}-${payload.stale ? 's' : 'f'}"`;

  const responseTtl = payload.stale ? 20 : cacheTtl;
  const headers: Record<string, string> = {
    'Cache-Control': `public, max-age=30, s-maxage=${responseTtl}, stale-while-revalidate=120`,
    ETag: weakEtag,
    'X-Cache': 'MISS',
    'X-Result-Source': payload.source,
  };

  if (request.headers.get('If-None-Match') === weakEtag) {
    return new Response(null, { status: 304, headers: { ...CORS_HEADERS, ...headers } });
  }

  const res =
    request.method === 'HEAD'
      ? new Response(null, {
          status: 200,
          headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS_HEADERS, ...headers },
        })
      : jsonResponse(payload, 200, headers);

  // Only populate primary short cache when not HEAD
  if (cache && request.method === 'GET' && waitUntil) {
    waitUntil(cache.put(cacheKey, res.clone()));
  }

  return res;
}
