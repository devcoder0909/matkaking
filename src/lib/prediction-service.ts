import { MARKETS_CATALOG } from '../data/markets-catalog.ts';
import { getAllPannaGroups } from '../utils/panna-math.ts';
import type { MarketMeta, MarketResult } from './results-parser.ts';
import type { KVNamespaceLike } from './telegram-service.ts';

export const PREDICTION_SLUGS = [
  'kalyan-morning',
  'milan-morning',
  'sridevi',
  'main-bazar-morning',
  'madhuri',
  'sridevi-morning',
  'maharani',
  'karnataka-day',
] as const;

export const PREDICTION_SLUG_SET = new Set<string>(PREDICTION_SLUGS);

export interface PredictionEnv {
  SOURCE_URL?: string;
  SECONDARY_SOURCE_URL?: string;
  TELEGRAM_STATE_KV?: KVNamespaceLike;
}

export interface MarketPrediction {
  slug: string;
  name: string;
  chartSlug: string;
  openTimeDisplay: string;
  closeTimeDisplay: string;
  tradingDays: 5 | 6 | 7;
  status: 'waiting' | 'live' | 'closed';
  liveResult: string;
  otc: string[];
  jodis: string[];
  pannas: string[];
  lockedOpenAnk: string | null;
  closeAnks: string[];
  closeJodis: string[];
  closePannas: string[];
  hitBadge: 'JODI HIT' | 'OTC HIT' | null;
  sampleDraws: number;
  basisNote: string;
}

export interface PredictionsPayload {
  dateStr: string;
  generatedAt: string;
  source: 'historical-charts' | 'catalog-baseline';
  predictions: MarketPrediction[];
}

type PredictionCatalogMeta = MarketMeta & {
  name: string;
  openTimeDisplay: string;
  closeTimeDisplay: string;
  chartSlug?: string | null;
};

const catalogBySlug = new Map<string, PredictionCatalogMeta>(
  MARKETS_CATALOG.map((m) => [m.slug, m as PredictionCatalogMeta])
);

interface HistoricalDraw {
  weekdayIdx: number; // 0=Mon..6=Sun
  jodi: string;
  openAnk: number;
  closeAnk: number;
}

function getIstDateInfo(timestampIso = new Date().toISOString()): {
  dateStr: string;
  weekdayIdx: number;
} {
  const ms = Date.parse(timestampIso);
  const ist = new Date((Number.isFinite(ms) ? ms : Date.now()) + 330 * 60_000);
  const dateStr = ist.toISOString().slice(0, 10);
  const jsDay = ist.getUTCDay(); // 0=Sun..6=Sat
  const weekdayIdx = jsDay === 0 ? 6 : jsDay - 1; // 0=Mon..6=Sun
  return { dateStr, weekdayIdx };
}

function deterministicSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pickPannasForAnks(anks: number[], seedNum: number, count: number): string[] {
  const groups = getAllPannaGroups();
  const out: string[] = [];
  const used = new Set<string>();
  for (let round = 0; round < 3 && out.length < count; round++) {
    for (let i = 0; i < anks.length && out.length < count; i++) {
      const grp = groups[anks[i] % 10];
      const pool = round % 2 === 0 ? grp.single : grp.double;
      if (!pool.length) continue;
      const idx = (seedNum + round * 7 + i * 3) % pool.length;
      const candidate = pool[idx];
      if (!used.has(candidate)) {
        used.add(candidate);
        out.push(candidate);
      }
    }
  }
  return out;
}

/**
 * Extracts recent valid 2-digit Jodis from an upstream Jodi chart HTML page.
 * Scans only the tail ~12KB of the chart table for <1ms CPU execution.
 */
export function extractRecentDrawsFromJodiHtml(rawHtml: string, maxRows = 45): HistoricalDraw[] {
  const lower = rawHtml.toLowerCase();
  let tIdx = lower.indexOf('chart-table');
  if (tIdx === -1) tIdx = lower.indexOf('panel-chart');
  const tStart = tIdx !== -1 ? lower.lastIndexOf('<table', tIdx) : lower.indexOf('<table');
  if (tStart === -1) return [];
  const tEnd = lower.indexOf('</table>', tStart);
  const tableEnd = tEnd !== -1 ? tEnd : rawHtml.length;
  const sliceStart = Math.max(tStart, tableEnd - 18000);
  const tail = rawHtml.slice(sliceStart, tableEnd);

  const trParts = tail.split(/<tr\b[^>]*>/i).slice(1);
  const recentRows = trParts.slice(-maxRows);
  const draws: HistoricalDraw[] = [];

  for (const row of recentRows) {
    if (!/<td\b/i.test(row)) continue;
    const tds = row.match(/<td\b[^>]*>[\s\S]*?(?=<td\b|<\/tr>|$)/gi);
    if (!tds || tds.length < 5) continue;
    for (let d = 0; d < Math.min(7, tds.length); d++) {
      const txt = tds[d].replace(/<[^>]+>/g, '').replace(/&nbsp;/gi, '').trim();
      if (/^\d{2}$/.test(txt)) {
        draws.push({
          weekdayIdx: d,
          jodi: txt,
          openAnk: Number(txt[0]),
          closeAnk: Number(txt[1]),
        });
      }
    }
  }
  return draws;
}

/**
 * Computes deterministic, multi-factor statistical OTC, Jodi, Panna, and Live Close projections.
 */
export function computeMarketPrediction(
  slug: string,
  draws: HistoricalDraw[],
  liveItem: MarketResult | undefined,
  timestampIso = new Date().toISOString()
): MarketPrediction {
  const meta = catalogBySlug.get(slug)!;
  const { dateStr, weekdayIdx } = getIstDateInfo(timestampIso);
  const seed = deterministicSeed(`${dateStr}:${slug}`);

  const scores = new Array<number>(10).fill(0);
  const lastSeenIdx = new Array<number>(10).fill(-1);
  const transitionCounts = Array.from({ length: 10 }, () => new Array<number>(10).fill(0));
  const sameDayCounts = new Array<number>(10).fill(0);
  const recentCounts = new Array<number>(10).fill(0);

  if (draws.length > 0) {
    const total = draws.length;
    for (let i = 0; i < total; i++) {
      const dr = draws[i];
      lastSeenIdx[dr.openAnk] = i;
      lastSeenIdx[dr.closeAnk] = i;
      transitionCounts[dr.openAnk][dr.closeAnk] += 1;

      if (dr.weekdayIdx === weekdayIdx) {
        sameDayCounts[dr.openAnk] += 1;
        sameDayCounts[dr.closeAnk] += 1;
      }
      if (i >= total - 14) {
        recentCounts[dr.openAnk] += 1;
        recentCounts[dr.closeAnk] += 1;
      }
    }

    const lastDraw = draws[total - 1];
    const cutAnk = (lastDraw.closeAnk + 5) % 10;
    const finalAnk = (lastDraw.openAnk + lastDraw.closeAnk) % 10;

    for (let d = 0; d < 10; d++) {
      const gap = lastSeenIdx[d] === -1 ? total : total - 1 - lastSeenIdx[d];
      const weekdayScore = sameDayCounts[d] * 3.5;
      const hotScore = recentCounts[d] * 2.5;
      const gapScore = Math.min(gap, 20) * 1.4;
      const formulaBonus = (d === cutAnk ? 4.5 : 0) + (d === finalAnk ? 4.0 : 0);
      scores[d] = weekdayScore + hotScore + gapScore + formulaBonus + ((seed + d) % 7) * 0.01;
    }
  } else {
    // Deterministic baseline when no upstream chart was fetched yet
    for (let d = 0; d < 10; d++) {
      scores[d] = ((seed >> (d % 16)) & 0xff) + d * 0.1;
    }
  }

  const rankedDigits = Array.from({ length: 10 }, (_, d) => d).sort((a, b) => scores[b] - scores[a]);
  const otcAnks = rankedDigits.slice(0, 4);
  const otc = otcAnks.map(String);

  // Build top 6 Jodis pairing top Open candidates with top historical Close transitions
  const jodis: string[] = [];
  const jodiSet = new Set<string>();
  for (let i = 0; i < otcAnks.length && jodis.length < 6; i++) {
    const o = otcAnks[i];
    const closeRanked = Array.from({ length: 10 }, (_, c) => c).sort((a, b) => {
      const ta = transitionCounts[o][a] * 3 + (otcAnks.includes(a) ? 2 : 0) + scores[a] * 0.1;
      const tb = transitionCounts[o][b] * 3 + (otcAnks.includes(b) ? 2 : 0) + scores[b] * 0.1;
      return tb - ta;
    });
    for (let k = 0; k < 2 && jodis.length < 6; k++) {
      const pair = `${o}${closeRanked[k]}`;
      if (!jodiSet.has(pair)) {
        jodiSet.add(pair);
        jodis.push(pair);
      }
    }
  }

  const pannas = pickPannasForAnks(otcAnks, seed, 6);

  const status = liveItem?.status || 'waiting';
  const liveResult = liveItem ? `${liveItem.open}-${liveItem.jodi}-${liveItem.close}` : '***-**-***';

  let lockedOpenAnk: string | null = null;
  let closeAnks: string[] = [];
  let closeJodis: string[] = [];
  let closePannas: string[] = [];

  if (status === 'live' && liveItem && /^\d/.test(liveItem.jodi)) {
    const openDigit = Number(liveItem.jodi[0]);
    lockedOpenAnk = String(openDigit);
    const closeRanked = Array.from({ length: 10 }, (_, c) => c).sort((a, b) => {
      const ta = transitionCounts[openDigit][a] * 4 + scores[a] * 0.25;
      const tb = transitionCounts[openDigit][b] * 4 + scores[b] * 0.25;
      return tb - ta;
    });
    const topClose = closeRanked.slice(0, 4);
    closeAnks = topClose.map(String);
    closeJodis = topClose.map((c) => `${openDigit}${c}`);
    closePannas = pickPannasForAnks(topClose, seed + openDigit, 4);
  }

  let hitBadge: MarketPrediction['hitBadge'] = null;
  if (status === 'closed' && liveItem && /^\d{2}$/.test(liveItem.jodi)) {
    if (jodis.includes(liveItem.jodi)) {
      hitBadge = 'JODI HIT';
    } else if (otc.includes(liveItem.jodi[0]) || otc.includes(liveItem.jodi[1])) {
      hitBadge = 'OTC HIT';
    }
  }

  return {
    slug,
    name: meta.name,
    chartSlug: meta.chartSlug || meta.slug,
    openTimeDisplay: meta.openTimeDisplay,
    closeTimeDisplay: meta.closeTimeDisplay,
    tradingDays: meta.tradingDays ?? 7,
    status,
    liveResult,
    otc,
    jodis,
    pannas,
    lockedOpenAnk,
    closeAnks,
    closeJodis,
    closePannas,
    hitBadge,
    sampleDraws: draws.length,
    basisNote:
      draws.length > 0
        ? `Analyzed ${draws.length} historical draws (weekday cycle, gap & Final Ank)`
        : 'Baseline mathematical 220-Panna & Final Ank projection',
  };
}

export function buildStaticBaselinePredictions(
  results: MarketResult[] = [],
  timestampIso = new Date().toISOString()
): PredictionsPayload {
  const { dateStr } = getIstDateInfo(timestampIso);
  const resMap = new Map(results.map((r) => [r.slug, r]));
  const predictions = PREDICTION_SLUGS.map((slug) =>
    computeMarketPrediction(slug, [], resMap.get(slug), timestampIso)
  );
  return {
    dateStr,
    generatedAt: timestampIso,
    source: 'catalog-baseline',
    predictions,
  };
}

async function fetchJodiHistoryForSlug(
  chartSlug: string,
  env: PredictionEnv
): Promise<HistoricalDraw[]> {
  const origins = [
    env.SOURCE_URL || 'https://dpbossss.com/',
    env.SECONDARY_SOURCE_URL || 'https://dpbossss.net/',
  ];
  for (const base of origins) {
    const url = `${base.replace(/\/+$/, '')}/jodi-chart-record/${chartSlug}.php`;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      }).finally(() => clearTimeout(timer));
      if (res.ok) {
        const html = await res.text();
        const draws = extractRecentDrawsFromJodiHtml(html, 45);
        if (draws.length >= 10) return draws;
      }
    } catch {
      // Try secondary source
    }
  }
  return [];
}

/**
 * Generates or loads today's historical-chart-backed predictions from KV,
 * and overlays current live Open/Close state dynamically.
 */
export async function getPredictionsPayload(
  env: PredictionEnv,
  liveResults: MarketResult[],
  timestampIso = new Date().toISOString(),
  forceChartRefresh = false
): Promise<PredictionsPayload> {
  const { dateStr } = getIstDateInfo(timestampIso);
  const kvKey = `tg-pred-data:${dateStr}`;
  const drawsBySlug: Record<string, HistoricalDraw[]> = {};
  let loadedFromKv = false;

  if (!forceChartRefresh && env.TELEGRAM_STATE_KV) {
    try {
      const cached = (await env.TELEGRAM_STATE_KV.get(kvKey, 'json')) as Record<
        string,
        HistoricalDraw[]
      > | null;
      if (cached && typeof cached === 'object' && Object.keys(cached).length >= 6) {
        Object.assign(drawsBySlug, cached);
        loadedFromKv = true;
      }
    } catch {
      loadedFromKv = false;
    }
  }

  if (!loadedFromKv) {
    await Promise.all(
      PREDICTION_SLUGS.map(async (slug) => {
        const meta = catalogBySlug.get(slug);
        if (!meta) return;
        const draws = await fetchJodiHistoryForSlug(meta.chartSlug || slug, env);
        if (draws.length > 0) drawsBySlug[slug] = draws;
      })
    );
    if (env.TELEGRAM_STATE_KV && Object.keys(drawsBySlug).length > 0) {
      try {
        await env.TELEGRAM_STATE_KV.put(kvKey, JSON.stringify(drawsBySlug), {
          expirationTtl: 86400,
        });
      } catch {
        // Non-fatal
      }
    }
  }

  const resMap = new Map(liveResults.map((r) => [r.slug, r]));
  const hasRealDraws = Object.keys(drawsBySlug).length > 0;
  const predictions = PREDICTION_SLUGS.map((slug) =>
    computeMarketPrediction(slug, drawsBySlug[slug] || [], resMap.get(slug), timestampIso)
  );

  return {
    dateStr,
    generatedAt: timestampIso,
    source: hasRealDraws ? 'historical-charts' : 'catalog-baseline',
    predictions,
  };
}
