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
  tradingDays?: 5 | 6 | 7;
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

function toMinutesHHMM(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
}

function isTradingWeekday(tradingDays: 5 | 6 | 7 = 7, istDayOfWeek: number): boolean {
  // istDayOfWeek: 0=Sun, 1=Mon, ..., 5=Fri, 6=Sat
  if (tradingDays === 5) return istDayOfWeek >= 1 && istDayOfWeek <= 5;
  if (tradingDays === 6) return istDayOfWeek >= 1 && istDayOfWeek <= 6;
  return true;
}

/**
 * Checks if timestamp (converted to IST UTC+05:30) falls within a market's active draw window
 * (-20m before Open to +35m after Close) on a valid trading day.
 */
export function isWithinLiveWindow(meta: MarketMeta, timestampIso: string): boolean {
  const parsedMs = Date.parse(timestampIso);
  if (!Number.isFinite(parsedMs)) return true;
  const ist = new Date(parsedMs + 330 * 60 * 1000);
  const istMins = ist.getUTCHours() * 60 + ist.getUTCMinutes();
  const istDay = ist.getUTCDay();
  const prevDay = (istDay + 6) % 7;
  const days = meta.tradingDays || 7;

  const openMin = toMinutesHHMM(meta.openTime);
  const closeMin = toMinutesHHMM(meta.closeTime);
  const openEdge = openMin - 20;

  if (closeMin <= openMin) {
    // Overnight schedule (e.g. 21:55 -> 00:05)
    const endOvernight = closeMin + 1440 + 35;
    if (istMins >= openEdge) {
      return isTradingWeekday(days, istDay);
    }
    if (istMins < 360) {
      const adj = istMins + 1440;
      return adj >= openEdge && adj <= endOvernight && isTradingWeekday(days, prevDay);
    }
    return false;
  }

  const closeEdge = closeMin + 35;
  if (closeEdge > 1440 && istMins < 120) {
    // Late evening closing spillover slightly past midnight IST (e.g. 23:45 + 35m = 00:20)
    return istMins + 1440 <= closeEdge && isTradingWeekday(days, prevDay);
  }
  return istMins >= openEdge && istMins <= closeEdge && isTradingWeekday(days, istDay);
}

export interface LuckyNumberEntry {
  market: string;
  slug: string;
  digit: string;
}

export interface LuckyNumberData {
  goldenAnk: string;
  finalAnk: LuckyNumberEntry[];
}

function extractLuckyNumber(html: string): LuckyNumberData | undefined {
  const gMatch = html.match(/<h4[^>]*>\s*Golden\s*Ank\s*<\/h4>\s*<p[^>]*>([\s\S]{1,80}?)<\/p>/i);
  const fMatch = html.match(
    /<h4[^>]*>\s*Final\s*Ank\s*<\/h4>[\s\S]{0,120}?<p[^>]*>([\s\S]{1,3500}?)<\/p>/i
  );
  const goldenAnk = gMatch
    ? gMatch[1].replace(/<[^>]+>/g, '').replace(/\s+/g, '').trim()
    : '';
  const finalAnk: LuckyNumberEntry[] = [];
  if (fMatch) {
    const rawLines = fMatch[1]
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
      .split(/\n/);
    for (const line of rawLines) {
      const m = line.match(/^\s*(.+?)\s*-\s*(\d)\s*$/);
      if (!m) continue;
      const meta = resolveMarket(m[1]);
      finalAnk.push({
        market: meta ? meta.name.toUpperCase() : m[1].replace(/\s+/g, ' ').trim().toUpperCase(),
        slug: meta ? meta.slug : '',
        digit: m[2],
      });
    }
  }
  if (!goldenAnk && finalAnk.length === 0) return undefined;
  return { goldenAnk, finalAnk };
}

/**
 * Parse source HTML from dpbossss.com / dpbossss.net / dpbosssattamatka.com.
 * Extracts both live ticker (<div class="lv-mc">) and full market cards (<h4>+<span>+<p>).
 */
export function parseSourceHtml(html: string, timestamp: string): {
  results: MarketResult[];
  matchedCount: number;
  luckyNumber?: LuckyNumberData;
} {
  const bySlug = new Map<string, MarketResult>();

  // 1. Parse live ticker section strictly scoped inside <div class="lv-mc">...</div>
  const lvSectionMatch = html.match(/<div[^>]*class=["'][^"']*\blv-mc\b[^"']*["'][^>]*>([\s\S]{0,8000}?)<\/div>/i);
  const lvHtml = lvSectionMatch ? lvSectionMatch[1] : '';
  if (lvHtml) {
    const tickerRegex =
      /<span[^>]*class=["'][^"']*\bh8\b[^"']*["'][^>]*>([\s\S]{1,120}?)<\/span>\s*<span[^>]*class=["'][^"']*\bh9\b[^"']*["'][^>]*>([\s\S]{1,120}?)<\/span>/gi;
    let tm: RegExpExecArray | null;
    while ((tm = tickerRegex.exec(lvHtml)) !== null) {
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

    // A partial open value outside <div class="lv-mc"> AND outside its active IST draw window
    // (e.g. held open-only past midnight or on an off day) must NOT trigger LIVE state.
    const effectiveStatus =
      nums.status === 'live' && !isWithinLiveWindow(meta, timestamp) ? 'closed' : nums.status;

    const existing = bySlug.get(meta.slug);
    if (existing) {
      // Upgrade if main board has more complete status (e.g. closed > live > waiting)
      if (STATUS_RANK[effectiveStatus] > STATUS_RANK[existing.status]) {
        bySlug.set(meta.slug, {
          ...existing,
          open: nums.open,
          jodi: nums.jodi,
          close: nums.close,
          raw: nums.raw,
          status: effectiveStatus,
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
      status: effectiveStatus,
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

  const luckyNumber = extractLuckyNumber(html);
  return { results: ordered, matchedCount, luckyNumber };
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
