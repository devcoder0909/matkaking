import { MARKETS_CATALOG } from '../data/markets-catalog.ts';
import type { MarketMeta, MarketResult } from './results-parser.ts';

export interface KVNamespaceLike {
  get(key: string, type?: 'text' | 'json'): Promise<unknown>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
}

export interface TelegramEnv {
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHANNEL_ID?: string;
  TELEGRAM_STATE_KV?: KVNamespaceLike;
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
const KV_TTL_SECONDS = 86400; // 24 hours
const inMemoryPublished = new Map<string, string>();

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function toIstParts(timestampIso: string): {
  dateStr: string;
  displayDate: string;
  minutes: number;
  isoDay: number;
} {
  const ms = Date.parse(timestampIso);
  const baseMs = Number.isFinite(ms) ? ms : Date.now();
  const ist = new Date(baseMs + 330 * 60_000);
  const dateStr = ist.toISOString().slice(0, 10);
  const displayDate = `${String(ist.getUTCDate()).padStart(2, '0')} ${MONTHS[ist.getUTCMonth()]} ${ist.getUTCFullYear()}`;
  const minutes = ist.getUTCHours() * 60 + ist.getUTCMinutes();
  const jsDay = ist.getUTCDay();
  const isoDay = jsDay === 0 ? 7 : jsDay;
  return { dateStr, displayDate, minutes, isoDay };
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

export function formatTelegramMessage(
  item: MarketResult,
  meta: TelegramMarketMeta,
  timestampIso = new Date().toISOString()
): string {
  const title = escapeHtml(meta.name.toUpperCase());
  const timing = escapeHtml(`${meta.openTimeDisplay} – ${meta.closeTimeDisplay} IST`);
  const { displayDate } = toIstParts(timestampIso);
  const resultStr = `${item.open} - ${item.jodi} - ${item.close}`;
  const resUrl = `${SITE_URL}/${meta.slug}-result/`;

  if (item.status === 'live') {
    return [
      `🔴 <b>LIVE RESULT — ${title}</b>`,
      `📅 <i>${displayDate} · ${timing}</i>`,
      ``,
      `━━━━━━━━━━━━━━━━━━`,
      `🎯 <b>OPEN:</b>  <code>${resultStr}</code>`,
      `━━━━━━━━━━━━━━━━━━`,
      ``,
      `⏳ <i>Close result &amp; live updates on our website!</i>`,
      `🌐 <a href="${resUrl}">Visit SattaMatkaResult.online</a>`,
    ].join('\n');
  }

  return [
    `✅ <b>DECLARED RESULT — ${title}</b>`,
    `📅 <i>${displayDate} · ${timing}</i>`,
    ``,
    `━━━━━━━━━━━━━━━━━━`,
    `🏆 <b>FINAL:</b>  <code>${resultStr}</code>`,
    `━━━━━━━━━━━━━━━━━━`,
    ``,
    `📊 <i>Check today's full panel &amp; weekly jodi charts:</i>`,
    `🌐 <a href="${resUrl}">Visit SattaMatkaResult.online</a>`,
  ].join('\n');
}

export function buildTelegramReplyMarkup(item: MarketResult, meta: TelegramMarketMeta) {
  const resUrl = `${SITE_URL}/${meta.slug}-result/`;
  const chartSlug = meta.chartSlug || meta.slug;
  const jodiUrl = `${SITE_URL}/jodi-chart/${chartSlug}/`;
  const panelUrl = `${SITE_URL}/panel-chart/${chartSlug}/`;
  const primaryLabel =
    item.status === 'live' ? '🔥 Watch Live Close on Site' : '✅ View Full Result & History';

  return {
    inline_keyboard: [
      [{ text: primaryLabel, url: resUrl }],
      [
        { text: '📊 Jodi Chart', url: jodiUrl },
        { text: '📈 Panel Chart', url: panelUrl },
      ],
    ],
  };
}

export async function publishTelegramUpdates(
  env: TelegramEnv,
  results: MarketResult[],
  timestampIso: string
): Promise<number> {
  const token = env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = env.TELEGRAM_CHANNEL_ID?.trim();
  if (!token || !chatId) return 0;

  const { dateStr } = toIstParts(timestampIso);
  const kvKey = `tg-state:${dateStr}`;
  let state: Record<string, string> = {};

  if (env.TELEGRAM_STATE_KV) {
    try {
      const stored = (await env.TELEGRAM_STATE_KV.get(kvKey, 'json')) as Record<string, string> | null;
      if (stored && typeof stored === 'object') {
        state = { ...stored };
      }
    } catch {
      state = {};
    }
  }

  let sentCount = 0;

  for (const item of results) {
    const check = isTelegramEligibleResult(item, timestampIso);
    if (!check.eligible) continue;

    const meta = catalogBySlug.get(item.slug);
    if (!meta) continue;

    const memKey = `${dateStr}:${item.slug}`;
    const prevSig = state[item.slug] || inMemoryPublished.get(memKey);
    if (prevSig === check.signature) continue;
    if (item.status === 'live' && prevSig?.startsWith('closed:')) continue;

    try {
      const apiUrl = `https://api.telegram.org/bot${token}/sendMessage`;
      const tgRes = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: formatTelegramMessage(item, meta, timestampIso),
          parse_mode: 'HTML',
          disable_web_page_preview: true,
          reply_markup: buildTelegramReplyMarkup(item, meta),
        }),
      });

      if (tgRes.ok) {
        sentCount++;
        state[item.slug] = check.signature;
        inMemoryPublished.set(memKey, check.signature);
      }
    } catch {
      // Non-fatal: continue processing remaining eligible markets
    }
  }

  if (sentCount > 0 && env.TELEGRAM_STATE_KV) {
    try {
      await env.TELEGRAM_STATE_KV.put(kvKey, JSON.stringify(state), {
        expirationTtl: KV_TTL_SECONDS,
      });
    } catch {
      // Non-fatal
    }
  }

  return sentCount;
}

/**
 * Fast IST window guard for Cloudflare Cron Triggers so off-hours ticks
 * consume ~0ms CPU, 0 subrequests, and 0 KV reads.
 */
export function isTelegramCronWindow(timestampIso = new Date().toISOString()): boolean {
  const { minutes } = toIstParts(timestampIso);
  // 09:35 AM IST (575) through 03:15 PM IST (915) covers all 8 selected markets
  return minutes >= 575 && minutes <= 915;
}
