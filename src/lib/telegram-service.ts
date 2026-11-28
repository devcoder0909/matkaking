import { MARKETS_CATALOG } from '../data/markets-catalog.ts';
import type { MarketMeta, MarketResult } from './results-parser.ts';

export interface TelegramEnv {
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHANNEL_ID?: string;
}

export const TELEGRAM_ALLOWED_SLUGS = new Set<string>([
  'kalyan-morning',
  'milan-morning',
  'sridevi',
  'main-bazar-morning',
  'madhuri',
  'sridevi-morning',
  'maharani',
  'karnataka-day',
]);

type TelegramMarketMeta = MarketMeta & { chartSlug?: string | null };

const catalogBySlug = new Map<string, TelegramMarketMeta>(
  MARKETS_CATALOG.map((m) => [m.slug, m as TelegramMarketMeta])
);

const SITE_URL = 'https://sattamatkaresult.online';
const DEDUP_TTL_SECONDS = 72000; // 20 hours (covers full IST day cycle)
const inMemoryPublished = new Map<string, string>();

interface CacheStorageLike {
  default: {
    match(request: Request | string): Promise<Response | undefined>;
    put(request: Request | string, response: Response): Promise<void>;
  };
}

function getCacheApi() {
  try {
    const cs = (globalThis as unknown as { caches?: CacheStorageLike }).caches;
    return cs?.default ?? null;
  } catch {
    return null;
  }
}

function toIstParts(timestampIso: string): { dateStr: string; minutes: number; isoDay: number } {
  const ms = Date.parse(timestampIso);
  const baseMs = Number.isFinite(ms) ? ms : Date.now();
  const ist = new Date(baseMs + 330 * 60_000);
  const dateStr = ist.toISOString().slice(0, 10);
  const minutes = ist.getUTCHours() * 60 + ist.getUTCMinutes();
  const jsDay = ist.getUTCDay();
  const isoDay = jsDay === 0 ? 7 : jsDay;
  return { dateStr, minutes, isoDay };
}

function parseHHMM(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

/**
 * Checks if current IST time is inside a market's active Telegram publishing window:
 * - live: openTime - 20m .. closeTime + 35m
 * - closed (newly declared today): closeTime - 15m .. closeTime + 45m
 * Prevents re-posting yesterday's carry-over declared results before today's draw opens.
 */
export function isTelegramWindowActive(
  meta: MarketMeta,
  status: 'live' | 'closed',
  timestampIso: string
): boolean {
  const { minutes: nowMin, isoDay } = toIstParts(timestampIso);
  const days = meta.tradingDays ?? 7;
  if (isoDay > days) return false;

  const openMin = parseHHMM(meta.openTime);
  const closeMin = parseHHMM(meta.closeTime);

  if (status === 'live') {
    return nowMin >= openMin - 20 && nowMin <= closeMin + 35;
  }
  return nowMin >= closeMin - 15 && nowMin <= closeMin + 45;
}

export function isTelegramEligibleResult(
  item: MarketResult,
  timestampIso: string
): { eligible: boolean; signature: string } {
  if (!TELEGRAM_ALLOWED_SLUGS.has(item.slug)) {
    return { eligible: false, signature: '' };
  }
  const meta = catalogBySlug.get(item.slug);
  if (!meta) {
    return { eligible: false, signature: '' };
  }

  if (item.status === 'live') {
    if (!/^\d{3}$/.test(item.open)) return { eligible: false, signature: '' };
    if (!item.isLiveTicker && !isTelegramWindowActive(meta, 'live', timestampIso)) {
      return { eligible: false, signature: '' };
    }
    const sig = `live:${item.open}-${item.jodi}-${item.close}`;
    return { eligible: true, signature: sig };
  }

  if (item.status === 'closed') {
    if (!/^\d{3}$/.test(item.open) || !/^\d{2}$/.test(item.jodi) || !/^\d{3}$/.test(item.close)) {
      return { eligible: false, signature: '' };
    }
    if (!isTelegramWindowActive(meta, 'closed', timestampIso)) {
      return { eligible: false, signature: '' };
    }
    const sig = `closed:${item.open}-${item.jodi}-${item.close}`;
    return { eligible: true, signature: sig };
  }

  return { eligible: false, signature: '' };
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function formatTelegramMessage(item: MarketResult, meta: TelegramMarketMeta): string {
  const title = escapeHtml(meta.name.toUpperCase());
  const timing = escapeHtml(`${meta.openTimeDisplay} – ${meta.closeTimeDisplay} IST`);
  const resultStr = `${item.open}-${item.jodi}-${item.close}`;
  const resUrl = `${SITE_URL}/${meta.slug}-result/`;
  const jodiUrl = `${SITE_URL}/jodi-chart/${meta.chartSlug || meta.slug}/`;
  const panelUrl = `${SITE_URL}/panel-chart/${meta.chartSlug || meta.slug}/`;

  if (item.status === 'live') {
    return [
      `🔴 <b>${title} — LIVE OPEN RESULT</b>`,
      ``,
      `🎯 <b>Open:</b> <code>${resultStr}</code>`,
      `🕒 <b>Timing:</b> ${timing}`,
      ``,
      `🔗 <a href="${resUrl}">Live Result</a> · <a href="${jodiUrl}">Jodi Chart</a> · <a href="${panelUrl}">Panel Chart</a>`,
    ].join('\n');
  }

  return [
    `✅ <b>${title} — DECLARED RESULT</b>`,
    ``,
    `🏆 <b>Result:</b> <code>${resultStr}</code>`,
    `🕒 <b>Timing:</b> ${timing}`,
    ``,
    `🔗 <a href="${resUrl}">Full Result</a> · <a href="${jodiUrl}">Jodi Chart</a> · <a href="${panelUrl}">Panel Chart</a>`,
  ].join('\n');
}

export async function publishTelegramUpdates(
  origin: string,
  env: TelegramEnv,
  results: MarketResult[],
  timestampIso: string
): Promise<number> {
  const token = env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = env.TELEGRAM_CHANNEL_ID?.trim();
  if (!token || !chatId) return 0;

  const { dateStr } = toIstParts(timestampIso);
  const cache = getCacheApi();
  let sentCount = 0;

  for (const item of results) {
    const check = isTelegramEligibleResult(item, timestampIso);
    if (!check.eligible) continue;

    const meta = catalogBySlug.get(item.slug);
    if (!meta) continue;

    const memKey = `${dateStr}:${item.slug}`;
    if (inMemoryPublished.get(memKey) === check.signature) continue;

    const cacheKey = new Request(
      `${origin}/__internal/tg-pub-${item.slug}-${dateStr}.json`,
      { method: 'GET' }
    );

    if (cache) {
      try {
        const hit = await cache.match(cacheKey);
        if (hit) {
          const prev = (await hit.json()) as { signature?: string };
          if (prev?.signature === check.signature) {
            inMemoryPublished.set(memKey, check.signature);
            continue;
          }
        }
      } catch {
        // Proceed to send check
      }
    }

    try {
      const apiUrl = `https://api.telegram.org/bot${token}/sendMessage`;
      const tgRes = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: formatTelegramMessage(item, meta),
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        }),
      });

      if (tgRes.ok) {
        sentCount++;
        inMemoryPublished.set(memKey, check.signature);
        if (cache) {
          await cache.put(
            cacheKey,
            new Response(JSON.stringify({ signature: check.signature, sentAt: timestampIso }), {
              headers: {
                'Content-Type': 'application/json',
                'Cache-Control': `public, max-age=${DEDUP_TTL_SECONDS}`,
              },
            })
          );
        }
      }
    } catch {
      // Non-fatal: do not disrupt result responses if Telegram API blips
    }
  }

  return sentCount;
}

/**
 * Fast IST window guard for Cloudflare Cron Triggers so off-hours ticks
 * consume ~0ms CPU and 0 subrequests.
 */
export function isTelegramCronWindow(timestampIso = new Date().toISOString()): boolean {
  const { minutes } = toIstParts(timestampIso);
  // 09:35 AM IST (575) through 03:15 PM IST (915) covers all 8 selected markets
  return minutes >= 575 && minutes <= 915;
}
