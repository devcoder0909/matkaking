import { MARKETS_CATALOG } from '../data/markets-catalog.ts';

export interface MarketMeta {
  name: string;
  sourceName: string;
  slug: string;
  openTime: string;
  closeTime: string;
  openTimeDisplay: string;
  closeTimeDisplay: string;
  category: 'morning' | 'day' | 'night';
}

export interface MarketResult {
  market: string;
  name: string;
  slug: string;
  open: string;
  jodi: string;
  close: string;
  raw: string;
  openTime: string;
  closeTime: string;
  timestamp: string;
  status: 'live' | 'waiting' | 'closed';
  isLiveTicker: boolean;
}

const MARKETS: MarketMeta[] = MARKETS_CATALOG as unknown as MarketMeta[];

const BY_SOURCE_NAME = new Map<string, MarketMeta>(
  MARKETS.map((m) => [m.sourceName.toUpperCase(), m])
);

const BY_SLUG = new Map<string, MarketMeta>(MARKETS.map((m) => [m.slug, m]));

const STATUS_RANK: Record<'waiting' | 'live' | 'closed', number> = {
  waiting: 1,
  live: 2,
  closed: 3,
};

/** Strip HTML tags/entities and normalize spacing + uppercase */
export function normalizeText(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&[^;\s]+;/g, ' ')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase();
}

function resolveMarket(rawName: string): MarketMeta | null {
  const norm = normalizeText(rawName);
  if (!norm) return null;

  const exact = BY_SOURCE_NAME.get(norm);
  if (exact) return exact;

  const alpha = norm.replace(/[^A-Z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
  const byAlpha = BY_SOURCE_NAME.get(alpha);
  if (byAlpha) return byAlpha;

  return null;
}

export interface ParsedNumbers {
  open: string;
  jodi: string;
  close: string;
  raw: string;
  status: 'live' | 'waiting' | 'closed';
}

/**
 * Parse and validate all observed Satta Matka source formats:
 * - Full declared:   "459-80-460" -> open=459, jodi=80, close=460, status=closed
 * - Partial open:    "479-0", "479-0*", "479-0-***", "479-0*-***", "479-**-***" -> status=live
 * - Loading/waiting: "Loading...", "Wait", "***-**-***" -> open=***, jodi=**, close=***, status=waiting
 */
export function parseResultValue(rawValue: string): ParsedNumbers | null {
  const cleaned = normalizeText(rawValue);
  if (!cleaned) return null;

  if (
    cleaned.includes('LOADING') ||
    cleaned === 'WAIT' ||
    cleaned === 'RESULT WAIT' ||
    cleaned === '***-**-***' ||
    cleaned === '***-**' ||
    cleaned === '***'
  ) {
    return {
      open: '***',
      jodi: '**',
      close: '***',
      raw: '***-**-***',
      status: 'waiting',
    };
  }

  // Full 3-part pattern: 459-80-460, 459-8*-***, 459-8-***, 459-**-***, ***-**-***
  const fullMatch = cleaned.match(/^([0-9*]{3})\s*[-–—]\s*([0-9*]{1,2})\s*[-–—]\s*([0-9*]{3})$/);
  if (fullMatch) {
    const [, open, rawJodi, close] = fullMatch;
    const jodi = rawJodi.length === 1 ? (/^\d$/.test(rawJodi) ? `${rawJodi}*` : '**') : rawJodi;

    if (open === '***' && close === '***') {
      return { open: '***', jodi: '**', close: '***', raw: '***-**-***', status: 'waiting' };
    }
    if (/^\d{3}$/.test(open) && close === '***') {
      return { open, jodi, close: '***', raw: `${open}-${jodi}-***`, status: 'live' };
    }
    if (/^\d{3}$/.test(open) && /^\d{2}$/.test(jodi) && /^\d{3}$/.test(close)) {
      return { open, jodi, close, raw: `${open}-${jodi}-${close}`, status: 'closed' };
    }
    return null;
  }

  // Partial open-declared pattern: "479-0" or "479-0*"
  const partialMatch = cleaned.match(/^(\d{3})\s*[-–—]\s*(\d)\*?$/);
  if (partialMatch) {
    const [, open, openDigit] = partialMatch;
    const jodi = `${openDigit}*`;
    return {
      open,
      jodi,
      close: '***',
      raw: `${open}-${jodi}-***`,
      status: 'live',
    };
  }

  return null;
}

/**
 * Parse source HTML from dpbossss.com / dpbossss.net / dpbosssattamatka.com.
 * Extracts both live ticker (<div class="lv-mc">) and full market cards (<h4>+<span>+<p>).
 */
export function parseSourceHtml(html: string, timestamp: string): {
  results: MarketResult[];
  matchedCount: number;
} {
  const bySlug = new Map<string, MarketResult>();

  // 1. Parse live ticker section (<span class="h8">NAME</span><span class="h9">VAL</span>)
  const tickerRegex =
    /<span[^>]*class=["'][^"']*\bh8\b[^"']*["'][^>]*>([\s\S]{1,120}?)<\/span>\s*<span[^>]*class=["'][^"']*\bh9\b[^"']*["'][^>]*>([\s\S]{1,120}?)<\/span>/gi;
  let tm: RegExpExecArray | null;
  while ((tm = tickerRegex.exec(html)) !== null) {
    const meta = resolveMarket(tm[1]);
    if (!meta) continue;
    const nums = parseResultValue(tm[2]);
    if (!nums) continue;

    const existing = bySlug.get(meta.slug);
    if (existing && STATUS_RANK[existing.status] >= STATUS_RANK[nums.status]) {
      continue;
    }

    bySlug.set(meta.slug, {
      market: meta.sourceName,
      name: meta.name,
      slug: meta.slug,
      open: nums.open,
      jodi: nums.jodi,
      close: nums.close,
      raw: nums.raw,
      openTime: meta.openTimeDisplay,
      closeTime: meta.closeTimeDisplay,
      timestamp,
      status: nums.status,
      isLiveTicker: true,
    });
  }

  // 2. Parse main market cards (<div><h4>MARKET</h4><span>RESULT</span><p>OPEN CLOSE</p>...</div>)
  const cardRegex =
    /<div[^>]*>[\s\S]{0,60}?<h4[^>]*>([\s\S]{1,120}?)<\/h4>[\s\S]{0,60}?<span[^>]*>([\s\S]{1,120}?)<\/span>[\s\S]{0,60}?<p[^>]*>([\s\S]{1,120}?)<\/p>/gi;
  let cm: RegExpExecArray | null;
  while ((cm = cardRegex.exec(html)) !== null) {
    const meta = resolveMarket(cm[1]);
    if (!meta) continue;
    const nums = parseResultValue(cm[2]);
    if (!nums) continue;

    const existing = bySlug.get(meta.slug);
    if (existing) {
      // Upgrade if main board has more complete status (e.g. closed > live > waiting)
      if (STATUS_RANK[nums.status] > STATUS_RANK[existing.status]) {
        bySlug.set(meta.slug, {
          ...existing,
          open: nums.open,
          jodi: nums.jodi,
          close: nums.close,
          raw: nums.raw,
          status: nums.status,
        });
      }
      continue;
    }

    bySlug.set(meta.slug, {
      market: meta.sourceName,
      name: meta.name,
      slug: meta.slug,
      open: nums.open,
      jodi: nums.jodi,
      close: nums.close,
      raw: nums.raw,
      openTime: meta.openTimeDisplay,
      closeTime: meta.closeTimeDisplay,
      timestamp,
      status: nums.status,
      isLiveTicker: false,
    });
  }

  const matchedCount = bySlug.size;

  const ordered: MarketResult[] = MARKETS.map((meta) => {
    const found = bySlug.get(meta.slug);
    if (found) return found;
    return {
      market: meta.sourceName,
      name: meta.name,
      slug: meta.slug,
      open: '***',
      jodi: '**',
      close: '***',
      raw: '***-**-***',
      openTime: meta.openTimeDisplay,
      closeTime: meta.closeTimeDisplay,
      timestamp: '',
      status: 'waiting',
      isLiveTicker: false,
    };
  });

  return { results: ordered, matchedCount };
}

export function getWaitingResults(): MarketResult[] {
  return MARKETS.map((meta) => ({
    market: meta.sourceName,
    name: meta.name,
    slug: meta.slug,
    open: '***',
    jodi: '**',
    close: '***',
    raw: '***-**-***',
    openTime: meta.openTimeDisplay,
    closeTime: meta.closeTimeDisplay,
    timestamp: '',
    status: 'waiting',
    isLiveTicker: false,
  }));
}

export function validateResultsPayload(results: MarketResult[]): boolean {
  if (!Array.isArray(results) || results.length === 0) return false;
  for (const r of results) {
    if (!BY_SLUG.has(r.slug)) return false;
    if (!/^(\d{3}|\*{3})$/.test(r.open)) return false;
    if (!/^(\d{2}|\d\*|\*{2})$/.test(r.jodi)) return false;
    if (!/^(\d{3}|\*{3})$/.test(r.close)) return false;
    if (!['live', 'waiting', 'closed'].includes(r.status)) return false;
  }
  return true;
}
