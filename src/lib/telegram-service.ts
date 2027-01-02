import { MARKETS_CATALOG } from '../data/markets-catalog.ts';
import type { MarketMeta, MarketResult } from './results-parser.ts';
import type { MarketPrediction, PredictionsPayload } from './prediction-service.ts';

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
  'madhur-morning',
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
  timestampIso = new Date().toISOString(),
  prediction?: MarketPrediction
): string {
  const title = escapeHtml(meta.name.toUpperCase());
  const timing = escapeHtml(`${meta.openTimeDisplay} – ${meta.closeTimeDisplay} IST`);
  const { displayDate } = toIstParts(timestampIso);
  const resultStr = `${item.open} - ${item.jodi} - ${item.close}`;
  const resUrl = `${SITE_URL}/panel-chart/${meta.slug}/`;

  if (item.status === 'live') {
    const closeLine =
      prediction && prediction.closeAnks.length > 0
        ? [
            ``,
            `🔮 <b>Close Forecast:</b> <code>${prediction.closeAnks.join(' · ')}</code>`,
            `🎯 <b>Top Close Jodis:</b> <code>${prediction.closeJodis.join(', ')}</code>`,
          ]
        : [];

    return [
      `🔴 <b>LIVE RESULT — ${title}</b>`,
      `📅 <i>${displayDate} · ${timing}</i>`,
      ``,
      `━━━━━━━━━━━━━━━━━━`,
      `🎯 <b>OPEN:</b>  <code>${resultStr}</code>`,
      `━━━━━━━━━━━━━━━━━━`,
      ...closeLine,
      ``,
      `⏳ <i>Watch live close result &amp; full charts on our website!</i>`,
      `🌐 <a href="${resUrl}">Visit SattaMatkaResult.online</a>`,
    ].join('\n');
  }

  const hitText = prediction?.hitBadge ? ` (${prediction.hitBadge} ✅)` : '';
  return [
    `✅ <b>DECLARED RESULT — ${title}</b>${hitText}`,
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
  const resUrl = `${SITE_URL}/panel-chart/${meta.slug}/`;
  const chartSlug = meta.chartSlug || meta.slug;
  const jodiUrl = `${SITE_URL}/jodi-chart/${chartSlug}/`;
  const panelUrl = `${SITE_URL}/panel-chart/${chartSlug}/`;
  const guessingUrl = `${SITE_URL}/matka-guessing/`;
  const primaryLabel =
    item.status === 'live' ? '🔥 Watch Live Close & Guessing' : '✅ View Full Result & History';

  return {
    inline_keyboard: [
      [{ text: primaryLabel, url: item.status === 'live' ? guessingUrl : resUrl }],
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
  timestampIso: string,
  predictions: MarketPrediction[] = []
): Promise<number> {
  const token = env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = env.TELEGRAM_CHANNEL_ID?.trim();
  if (!token || !chatId) return 0;

  const predBySlug = new Map(predictions.map((p) => [p.slug, p]));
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
          text: formatTelegramMessage(item, meta, timestampIso, predBySlug.get(item.slug)),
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

export function isMorningDigestWindow(timestampIso = new Date().toISOString()): boolean {
  const { minutes } = toIstParts(timestampIso);
  // 09:38 AM IST (578) to 11:30 AM IST (690)
  return minutes >= 578 && minutes <= 690;
}

export async function publishMorningPredictionsDigest(
  env: TelegramEnv,
  payload: PredictionsPayload
): Promise<boolean> {
  const token = env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = env.TELEGRAM_CHANNEL_ID?.trim();
  if (!token || !chatId) return false;
  if (!isMorningDigestWindow(payload.generatedAt)) return false;

  const kvKey = `tg-pred-sent:${payload.dateStr}`;
  if (inMemoryPublished.get(kvKey) === '1') return false;

  if (env.TELEGRAM_STATE_KV) {
    try {
      const already = await env.TELEGRAM_STATE_KV.get(kvKey, 'text');
      if (already === '1') {
        inMemoryPublished.set(kvKey, '1');
        return false;
      }
    } catch {
      // Proceed
    }
  }

  const { displayDate } = toIstParts(payload.generatedAt);
  const lines = payload.predictions.map(
    (p) =>
      `🔹 <b>${escapeHtml(p.name)}</b> (${escapeHtml(p.openTimeDisplay)})\n    OTC: <code>${p.otc.join(' · ')}</code>  |  Top Jodi: <code>${p.jodis.slice(0, 3).join(', ')}</code>`
  );

  const text = [
    `🔮 <b>TODAY'S TOP 8 MORNING GUESSING &amp; GOLDEN ANK</b>`,
    `📅 <i>${displayDate} · DPBoss 143 &amp; Statistical Chart Analysis</i>`,
    ``,
    ...lines,
    ``,
    `🔥 <i>Unlock all 6 Jodis, Single/Double Pannas &amp; Live Close Lock:</i>`,
    `👉 <a href="${SITE_URL}/matka-guessing/">SattaMatkaResult.online/matka-guessing/</a>`,
  ].join('\n');

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
        reply_markup: {
          inline_keyboard: [
            [{ text: '🔮 View Full Pannas & Guessing', url: `${SITE_URL}/matka-guessing/` }],
            [
              { text: '🌐 Live Results', url: `${SITE_URL}/` },
              { text: '📊 Jodi & Panel Charts', url: `${SITE_URL}/jodi-chart/` },
            ],
            [
              {
                text: '🔍 Find Us on Google',
                url: 'https://www.google.com/search?q=site%3Asattamatkaresult.online+kalyan+guessing',
              },
            ],
          ],
        },
      }),
    });

    if (res.ok) {
      inMemoryPublished.set(kvKey, '1');
      if (env.TELEGRAM_STATE_KV) {
        await env.TELEGRAM_STATE_KV.put(kvKey, '1', { expirationTtl: KV_TTL_SECONDS });
      }
      return true;
    }
  } catch {
    // Non-fatal
  }
  return false;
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
