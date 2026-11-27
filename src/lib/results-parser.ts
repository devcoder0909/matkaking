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

  // Match if stripped of punctuation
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
 * - Partial open:    "479-0" or "479-0*-***" -> open=479, jodi=0*, close=***, status=live
 * - Loading/waiting: "Loading...", "***-**-***" -> open=***, jodi=**, close=***, status=waiting
 */
export function parseResultValue(rawValue: string): ParsedNumbers | null {
  const cleaned = normalizeText(rawValue);
  if (!cleaned) return null;

  if (cleaned.includes('LOADING') || cleaned === '***-**-***' || cleaned === '***-**') {
    return {
      open: '***',
      jodi: '**',
      close: '***',
      raw: '***-**-***',
      status: 'waiting',
    };
  }

  // Full 3-part pattern: 459-80-460 or 459-8*-*** or ***-**-***
  const fullMatch = cleaned.match(/^([0-9*]{3})\s*[-–—]\s*([0-9*]{2})\s*[-–—]\s*([0-9*]{3})$/);
  if (fullMatch) {
    const [, open, jodi, close] = fullMatch;
    if (open === '***' && close === '***') {
      return { open: '***', jodi: '**', close: '***', raw: '***-**-***', status: 'waiting' };
    }
    if (open !== '***' && close === '***') {
      return { open, jodi, close: '***', raw: `${open}-${jodi}-***`, status: 'live' };
    }
    if (/^\d{3}$/.test(open) && /^\d{2}$/.test(jodi) && /^\d{3}$/.test(close)) {
      return { open, jodi, close, raw: `${open}-${jodi}-${close}`, status: 'closed' };
    }
    return null;
  }

  // Partial open-declared pattern observed on dpbossss.com: "479-0", "468-8", "179-7"
  const partialMatch = cleaned.match(/^(\d{3})\s*[-–—]\s*(\d)$/);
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
    /<div[^>]*>\s*<h4[^>]*>([\s\S]{1,120}?)<\/h4>\s*<span[^>]*>([\s\S]{1,120}?)<\/span>\s*<p[^>]*>([\s\S]{1,120}?)<\/p>/gi;
  let cm: RegExpExecArray | null;
  while ((cm = cardRegex.exec(html)) !== null) {
    const meta = resolveMarket(cm[1]);
    if (!meta) continue;
    const nums = parseResultValue(cm[2]);
    if (!nums) continue;

    const existing = bySlug.get(meta.slug);
    // If live ticker already recorded it, keep live-ticker flag and prefer closed/more complete result
    if (existing) {
      if (existing.status === 'waiting' && nums.status !== 'waiting') {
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

  // Return all 188 markets in canonical catalog order, filling unmatched with safe waiting placeholder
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
