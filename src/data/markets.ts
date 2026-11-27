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

function toSortMinutes(openTime: string): number {
  const [h, m] = openTime.split(':').map(Number);
  const mins = h * 60 + m;
  // Morning begins around 05:00 IST; treat 00:00-04:59 as late night
  return mins < 300 ? mins + 1440 : mins;
}

export const marketsChronological: Market[] = [...markets].sort(
  (a, b) => toSortMinutes(a.openTime) - toSortMinutes(b.openTime) || a.sourceOrder - b.sourceOrder
);

export function getMarketBySlug(slug: string): Market | undefined {
  return marketsBySlug.get(slug);
}

export function getFeaturedMarkets(): Market[] {
  return markets.filter((m) => m.featured);
}

export function getMarketsByCategory(category: MarketCategory): Market[] {
  return marketsChronological.filter((m) => m.category === category);
}

export function getMarketsGrouped(): Record<MarketCategory, Market[]> {
  return {
    morning: getMarketsByCategory('morning'),
    day: getMarketsByCategory('day'),
    night: getMarketsByCategory('night'),
  };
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
  return `/${slug}-result/`;
}

/** Chronological previous and next markets in draw schedule */
export function getAdjacentMarkets(slug: string): { prev: Market; next: Market } {
  const idx = marketsChronological.findIndex((m) => m.slug === slug);
  const len = marketsChronological.length;
  const safeIdx = idx === -1 ? 0 : idx;
  return {
    prev: marketsChronological[(safeIdx - 1 + len) % len],
    next: marketsChronological[(safeIdx + 1) % len],
  };
}

/** Markets in the same category with closest opening times */
export function getRelatedMarkets(market: Market, limit = 6): Market[] {
  const targetMins = toSortMinutes(market.openTime);
  return markets
    .filter((m) => m.slug !== market.slug && m.category === market.category)
    .sort((a, b) => {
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
