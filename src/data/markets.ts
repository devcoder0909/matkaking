import marketsData from './markets.json';

export type MarketCategory = 'morning' | 'day' | 'night';

export interface Market {
  name: string;
  sourceName: string;
  slug: string;
  openTime: string;
  closeTime: string;
  openTimeDisplay: string;
  closeTimeDisplay: string;
  durationMinutes: number;
  overnight: boolean;
  category: MarketCategory;
  featured: boolean;
  hasJodiChart: boolean;
  hasPanelChart: boolean;
  chartSlug: string | null;
  sourceOrder: number;
  tradingDays: 5 | 6 | 7;
  chartSince?: number | null;
}

export function getScheduleDaysLabel(days: 5 | 6 | 7 = 7): string {
  if (days === 5) return 'Monday – Friday (5 Days)';
  if (days === 6) return 'Monday – Saturday (6 Days)';
  return 'Monday – Sunday (7 Days)';
}

export function getScheduleShortLabel(days: 5 | 6 | 7 = 7): string {
  if (days === 5) return 'Mon–Fri (5d)';
  if (days === 6) return 'Mon–Sat (6d)';
  return 'Mon–Sun (7d)';
}

export interface MarketResult {
  market: string;
  name?: string;
  slug: string;
  open: string;
  jodi: string;
  close: string;
  raw?: string;
  openTime?: string;
  closeTime?: string;
  timestamp: string;
  status: 'live' | 'waiting' | 'closed';
  isLiveTicker?: boolean;
}

export interface LiveResultsPayload {
  results: MarketResult[];
  lastSync: string;
  checkedAt: string;
  sourceLastModified: string;
  source: string;
  stale: boolean;
  count: number;
}

export const markets: Market[] = marketsData as Market[];

const marketsBySlug = new Map<string, Market>(markets.map((m) => [m.slug, m]));

export function toSortMinutes(openTime: string): number {
  const [h, m] = openTime.split(':').map(Number);
  const mins = h * 60 + m;
  // Morning begins around 05:00 IST; treat 00:00-04:59 as late night
  return mins < 300 ? mins + 1440 : mins;
}

export const marketsChronological: Market[] = [...markets].sort(
  (a, b) => toSortMinutes(a.openTime) - toSortMinutes(b.openTime) || a.sourceOrder - b.sourceOrder
);

const chronoIndexBySlug = new Map<string, number>(
  marketsChronological.map((m, idx) => [m.slug, idx])
);

const MORNING_PRIORITY_SLUGS = [
  'kalyan-morning',
  'milan-morning',
  'sridevi',
  'madhur-morning',
  'madhuri',
  'sridevi-morning',
  'maharani',
  'karnataka-day',
];
const morningPriorityRank = new Map<string, number>(
  MORNING_PRIORITY_SLUGS.map((slug, idx) => [slug, idx])
);

const categoryGroupedCache: Record<MarketCategory, Market[]> = {
  morning: marketsChronological
    .filter((m) => m.category === 'morning')
    .sort((a, b) => {
      const ra = morningPriorityRank.get(a.slug);
      const rb = morningPriorityRank.get(b.slug);
      if (ra !== undefined && rb !== undefined) return ra - rb;
      if (ra !== undefined) return -1;
      if (rb !== undefined) return 1;
      return 0;
    }),
  day: marketsChronological.filter((m) => m.category === 'day'),
  night: marketsChronological.filter((m) => m.category === 'night'),
};

export function getMarketBySlug(slug: string): Market | undefined {
  return marketsBySlug.get(slug);
}

export function getFeaturedMarkets(): Market[] {
  return markets.filter((m) => m.featured);
}

export function getMarketsByCategory(category: MarketCategory): Market[] {
  return categoryGroupedCache[category];
}

export function getMarketsGrouped(): Record<MarketCategory, Market[]> {
  return categoryGroupedCache;
}

export function getJodiChartMarkets(): Market[] {
  return markets.filter((m) => m.hasJodiChart && m.chartSlug);
}

export function getPanelChartMarkets(): Market[] {
  return markets.filter((m) => m.hasPanelChart && m.chartSlug);
}

export const categoryLabels: Record<MarketCategory, string> = {
  morning: 'Morning Markets',
  day: 'Day Markets',
  night: 'Night Markets',
};

export function getSessionPath(category: MarketCategory): string {
  return `/${category}-markets/`;
}

export interface SessionStats {
  category: MarketCategory;
  label: string;
  url: string;
  total: number;
  withCharts: number;
  overnightCount: number;
  featuredCount: number;
  earliestOpen: string;
  latestClose: string;
  shortestDuration: number;
  longestDuration: number;
  featuredSample: Market[];
}

export function getSessionStats(category: MarketCategory): SessionStats {
  const list = getMarketsByCategory(category);
  const durations = list.map((m) => m.durationMinutes);
  return {
    category,
    label: categoryLabels[category],
    url: getSessionPath(category),
    total: list.length,
    withCharts: list.filter((m) => m.hasJodiChart).length,
    overnightCount: list.filter((m) => m.overnight).length,
    featuredCount: list.filter((m) => m.featured).length,
    earliestOpen: list[0]?.openTimeDisplay || '—',
    latestClose: list[list.length - 1]?.closeTimeDisplay || '—',
    shortestDuration: Math.min(...durations),
    longestDuration: Math.max(...durations),
    featuredSample: list.filter((m) => m.featured),
  };
}

export function getTimeRange(market: Market): string {
  return `${market.openTimeDisplay} – ${market.closeTimeDisplay}`;
}

export function formatDuration(minutes: number): string {
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins} min`;
  if (mins === 0) return `${hrs} hr`;
  return `${hrs} hr ${mins} min`;
}

export function getMarketUrl(slug: string): string {
  return `/panel-chart/${slug}/`;
}

/** Extract root series token for grouping multi-session markets (e.g., Kalyan, Milan, Rajdhani) */
const SUFFIX_STOP_WORDS = new Set([
  'morning',
  'day',
  'night',
  'evening',
  'express',
  'special',
  'star',
  'super',
  'new',
  'old',
  'main',
  'bazar',
  'bazaar',
  'matka',
  'golden',
  'deluxe',
  'classic',
  'king',
  'queen',
  'raja',
  'rani',
]);

export function getMarketSeriesTokens(market: Market): string[] {
  const tokens = market.slug.split('-').filter((t) => t.length >= 3);
  const roots = tokens.filter((t) => !SUFFIX_STOP_WORDS.has(t));
  return roots.length > 0 ? roots : tokens.slice(0, 1);
}

/** Find markets belonging to the same named brand/series (e.g., Kalyan series, Milan series) */
export function getFamilySeriesMarkets(market: Market, limit = 6): Market[] {
  const myTokens = new Set(getMarketSeriesTokens(market));
  const scored: { market: Market; score: number }[] = [];

  for (const candidate of marketsChronological) {
    if (candidate.slug === market.slug) continue;
    const candidateTokens = getMarketSeriesTokens(candidate);
    let overlap = 0;
    for (const tok of candidateTokens) {
      if (myTokens.has(tok)) overlap += tok.length >= 5 ? 3 : 2;
    }
    if (overlap > 0) {
      scored.push({
        market: candidate,
        score: overlap + (candidate.featured ? 1 : 0),
      });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score || a.market.sourceOrder - b.market.sourceOrder)
    .slice(0, limit)
    .map((s) => s.market);
}

/** Chronological previous and next markets in draw schedule */
export function getAdjacentMarkets(slug: string): { prev: Market; next: Market } {
  const idx = chronoIndexBySlug.get(slug) ?? 0;
  const len = marketsChronological.length;
  return {
    prev: marketsChronological[(idx - 1 + len) % len],
    next: marketsChronological[(idx + 1) % len],
  };
}

export interface ChronologicalPosition {
  prev: Market[];
  next: Market[];
  rankAll: number;
  rankCategory: number;
  categoryTotal: number;
}

/** Multi-neighbor schedule circle guaranteeing strong inbound mesh & 0 orphans */
export function getChronologicalNeighbors(slug: string, count = 2): ChronologicalPosition {
  const idx = chronoIndexBySlug.get(slug) ?? 0;
  const len = marketsChronological.length;
  const current = marketsChronological[idx];
  const catList = getMarketsByCategory(current.category);
  const catIdx = catList.findIndex((m) => m.slug === slug);

  const prev: Market[] = [];
  const next: Market[] = [];
  for (let i = 1; i <= count; i++) {
    prev.push(marketsChronological[(idx - i + len) % len]);
    next.push(marketsChronological[(idx + i) % len]);
  }

  return {
    prev,
    next,
    rankAll: idx + 1,
    rankCategory: (catIdx === -1 ? 0 : catIdx) + 1,
    categoryTotal: catList.length,
  };
}

/** Concurrent markets opening within +/- windowMinutes of target market */
export function getConcurrentWindowMarkets(
  market: Market,
  windowMinutes = 35,
  limit = 4
): Market[] {
  const target = toSortMinutes(market.openTime);
  return marketsChronological
    .filter(
      (m) => m.slug !== market.slug && Math.abs(toSortMinutes(m.openTime) - target) <= windowMinutes
    )
    .sort((a, b) => {
      const diff =
        Math.abs(toSortMinutes(a.openTime) - target) -
        Math.abs(toSortMinutes(b.openTime) - target);
      if (diff !== 0) return diff;
      return Number(b.featured) - Number(a.featured);
    })
    .slice(0, limit);
}

/** Markets in the same category with closest opening times (weighted by popularity & family) */
export function getRelatedMarkets(market: Market, limit = 8): Market[] {
  const targetMins = toSortMinutes(market.openTime);
  const myTokens = new Set(getMarketSeriesTokens(market));

  return markets
    .filter((m) => m.slug !== market.slug && m.category === market.category)
    .sort((a, b) => {
      const famA = getMarketSeriesTokens(a).some((t) => myTokens.has(t)) ? 1 : 0;
      const famB = getMarketSeriesTokens(b).some((t) => myTokens.has(t)) ? 1 : 0;
      if (famA !== famB) return famB - famA;

      const diffA = Math.abs(toSortMinutes(a.openTime) - targetMins);
      const diffB = Math.abs(toSortMinutes(b.openTime) - targetMins);
      if (diffA !== diffB) return diffA - diffB;
      return Number(b.featured) - Number(a.featured);
    })
    .slice(0, limit);
}

export function getAllSlugs(): string[] {
  return markets.map((m) => m.slug);
}
