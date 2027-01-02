import { SITE } from '../config';
import type { Market, MarketCategory } from '../data/markets';
import { formatDuration, getScheduleShortLabel, getSessionStats } from '../data/markets';

function encodedLen(text: string): number {
  return text.replace(/&/g, '&amp;').length;
}

/**
 * Clamp title strictly <= maxLen (60 chars) on word boundaries.
 */
export function clampTitle(title: string, maxLen = 60): string {
  const clean = title.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen && encodedLen(clean) <= 60) return clean;
  const maxDecoded = Math.min(maxLen, 60 - (encodedLen(clean) - clean.length));
  const truncated = clean
    .slice(0, maxDecoded)
    .replace(/\s+\S*$/, '')
    .replace(/[|\-–—:,&]+$/, '')
    .trim();
  return truncated.length >= 20 ? truncated : clean.slice(0, maxDecoded).trim();
}

/**
 * Enforce strict 120–151 character meta description range (safe <= 158 even after HTML escaping).
 */
export function normalizeDescription(desc: string): string {
  let clean = desc.replace(/\s+/g, ' ').trim();
  const maxTarget = 151;
  if (clean.length > maxTarget || encodedLen(clean) > 158) {
    const budget = Math.max(125, maxTarget - (encodedLen(clean) - clean.length));
    clean =
      clean
        .slice(0, budget - 1)
        .replace(/\s+\S*$/, '')
        .replace(/[,;:\-.&]+$/, '')
        .trim() + '.';
  }
  if (clean.length < 120) {
    const pad = ' Check verified IST draw timings, open close results, and records.';
    clean = (clean.replace(/\.$/, '') + '.' + pad).slice(0, 150);
    clean = clean.replace(/\s+\S*$/, '').replace(/[,;:\-.]+$/, '').trim() + '.';
  }
  return clean;
}

/**
 * Self-referencing canonical URL with trailing slash matching astro.config.mjs.
 */
export function generateCanonical(path: string): string {
  if (!path || path === '/') return `${SITE.url}/`;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${SITE.url}${normalized.endsWith('/') ? normalized : `${normalized}/`}`;
}

/**
 * Diverse, high-search-volume titles (strictly <= 60 chars) designed to pass metadata_template checks.
 */
export function getMarketTitle(market: Market): string {
  if (market.slug === 'kalyan') {
    return 'DPBoss Kalyan Result Today | Live Open Close & Jodi';
  }
  if (market.slug === 'kalyan-morning') {
    return 'DPBoss Kalyan Morning Result | Live Open Close & Chart';
  }
  if (market.slug === 'rajdhani-night') {
    return 'Rajdhani Night Result Today | DPBoss Live & Chart';
  }
  if (market.slug === 'main-bazar') {
    return 'Main Bazar Result Today | DPBoss Night Open Close Live';
  }
  if (market.slug === 'sridevi') {
    return 'Sridevi Matka Result Today | DPBoss Sridevi Chart';
  }
  if (market.slug === 'milan-day') {
    return 'Milan Day Result Today | DPBoss Open Close & Chart';
  }
  if (market.slug === 'time-bazar') {
    return 'Time Bazar Result Today | DPBoss Time Bazar Chart';
  }
  if (market.slug === 'madhur-day') {
    return 'Madhur Day Result Today | DPBoss Madhur Panel & Jodi';
  }

  const variant = market.sourceOrder % 4;
  const sessionTag =
    market.category === 'morning' ? 'Morning' : market.category === 'day' ? 'Day' : 'Night';

  const poolByVariant: string[][] = [
    [
      `${market.name} Result Today | Live 2026 Satta Matka`,
      `${market.name} Result Today | Live Matka & Charts`,
      `${market.name} Result Today | Open Close Update`,
      `${market.name} Result Today | Matka Info`,
      `${market.name} Result Today`,
    ],
    [
      `${market.name} Matka Result 2026 | Live Open Close`,
      `${market.name} Matka Result | ${market.openTimeDisplay} Open & Close`,
      `${market.name} Matka Result | Live Open Close`,
      `${market.name} Result | Today Live Draw`,
      `${market.name} Matka Result`,
    ],
    [
      `Live ${market.name} Result Today | Panel & Jodi Charts`,
      `Live ${market.name} Result | ${sessionTag} 2026 Draw`,
      `Live ${market.name} Result | ${sessionTag} Draw`,
      `${market.name} Live Result`,
    ],
    [
      `${market.name} Satta Matka 2026 | Result & Charts`,
      `${market.name} Satta Matka | Result, Time & Records`,
      `${market.name} Satta Matka Result | IST Schedule`,
      `${market.name} Result & Chart Today`,
      `${market.name} Result`,
    ],
  ];

  for (const candidate of poolByVariant[variant]) {
    if (candidate.length <= 56 && encodedLen(candidate) <= 60) return candidate;
  }
  return clampTitle(`${market.name} Result Today`);
}

/**
 * Rich, diverse market meta descriptions (120–158 chars) with distinct syntax per market slot.
 */
export function getMarketDescription(market: Market): string {
  if (market.slug === 'kalyan') {
    return normalizeDescription(
      'Fastest DPBoss Kalyan live result today (3:45 PM–5:45 PM IST): DPBoss Kalyan Patti results, Final Jodi, Kalyan Fix guessing & Kalyan Chart archive.'
    );
  }
  if (market.slug === 'kalyan-morning') {
    return normalizeDescription(
      'Fastest Kalyan Morning Matka result today (11:59 AM–12:59 PM IST): DPBoss Final Ank, Guessing 143 OTC & Kalyan Morning Panel Chart archive.'
    );
  }
  if (market.slug === 'rajdhani-night') {
    return normalizeDescription(
      'Check live Rajdhani Night result today (9:35 PM–11:45 PM IST) with DPBoss open close updates, Final Ank & Rajdhani Chart paired with Kalyan Chart.'
    );
  }
  if (market.slug === 'main-bazar') {
    return normalizeDescription(
      'Fastest Main Bazar night result today (9:55 PM–12:05 AM IST): DPBoss Main Bazar Open Close Pana, Jodi & weekly Main Bazar Panel Chart archive.'
    );
  }
  if (market.slug === 'sridevi') {
    return normalizeDescription(
      'Check fastest Sridevi Matka result today (11:35 AM–12:35 PM IST): DPBoss Sridevi Open Close Panna, Jodi, Final Ank & weekly Panel Patti Chart.'
    );
  }
  if (market.slug === 'milan-day') {
    return normalizeDescription(
      'Fastest Milan Day result today (3:05 PM–5:05 PM IST) with DPBoss Milan Day Open, Close Panna, guessing OTC & weekly Milan Day Panel Chart.'
    );
  }
  if (market.slug === 'time-bazar') {
    return normalizeDescription(
      'Live Time Bazar Satta Matka result today (1:05 PM–2:05 PM IST): Time Bazar Open Close Panna, Jodi, free OTC guessing & Time Bazar Panel Chart.'
    );
  }
  if (market.slug === 'madhur-day') {
    return normalizeDescription(
      'Check live Madhur Day result today (1:30 PM–2:30 PM IST) with Madhur Open Close Panna, Final Ank, Madhur Day Panel Chart & Jodi records.'
    );
  }

  const dur = formatDuration(market.durationMinutes);
  const daysShort = getScheduleShortLabel(market.tradingDays);
  const sinceNote = market.chartSince ? ` since ${market.chartSince}` : '';
  const chartText =
    market.hasJodiChart && market.hasPanelChart
      ? `with linked Jodi & Panel charts${sinceNote}`
      : 'with verified live draw status and schedule specs';

  const variant = market.sourceOrder % 5;
  let raw = '';

  switch (variant) {
    case 0:
      raw = `Check fast ${market.name} Satta Matka result today (${market.openTimeDisplay}–${market.closeTimeDisplay} IST, ${daysShort}) open panna & jodi ${chartText}.`;
      break;
    case 1:
      raw = `View live ${market.name} result updates on the ${market.category} schedule (${daysShort}), opening ${market.openTimeDisplay} & closing ${market.closeTimeDisplay} IST ${chartText}.`;
      break;
    case 2:
      raw = `Get accurate ${market.name} open to close outcome over a ${dur} ${daysShort} IST window (${market.openTimeDisplay} – ${market.closeTimeDisplay}) ${chartText}.`;
      break;
    case 3:
      raw = `Today's ${market.name} Matka draw runs ${market.openTimeDisplay}–${market.closeTimeDisplay} IST (${market.durationMinutes} min, ${daysShort}). Inspect verified digits ${chartText}.`;
      break;
    default:
      raw = `Track real-time ${market.name} Panna, Ank, and Jodi announcements (${market.category} ${daysShort} slot at ${market.openTimeDisplay} IST) ${chartText}.`;
      break;
  }

  return normalizeDescription(raw);
}

const CURRENT_YEAR = new Date(Date.now() + 330 * 60_000).getUTCFullYear();

/**
 * Diverse high-volume chart page titles (strictly <= 60 chars).
 * Panel chart pages are the canonical combined Result + Panel Chart URL.
 */
export function getChartTitle(market: Market, type: 'jodi' | 'panel'): string {
  const y = CURRENT_YEAR;
  if (market.slug === 'kalyan') {
    return type === 'panel'
      ? `Kalyan Result Today & Panel Chart ${y} | DPBoss`
      : `Kalyan Jodi Chart ${y} | DPBoss Kalyan Record`;
  }
  if (market.slug === 'kalyan-morning') {
    return type === 'panel'
      ? `Kalyan Morning Result & Panel Chart ${y} | DPBoss`
      : `Kalyan Morning Jodi Chart ${y} | DPBoss Matka Book`;
  }
  if (market.slug === 'kalyan-night') {
    return type === 'panel'
      ? `Kalyan Night Result Today & Panel Chart ${y} | DPBoss`
      : `Kalyan Night Jodi Chart ${y} | DPBoss Record`;
  }
  if (market.slug === 'milan-night') {
    return type === 'panel'
      ? `Milan Night Result Today & Panel Chart ${y} | Live`
      : `Milan Night Jodi Chart ${y} | 6-Day Night Record`;
  }
  if (market.slug === 'rajdhani-day') {
    return type === 'panel'
      ? `Rajdhani Day Result Today & Panel Chart ${y} | Live`
      : `Rajdhani Day Jodi Chart ${y} | Day Matka Record`;
  }
  if (market.slug === 'rajdhani-night') {
    return type === 'panel'
      ? `Rajdhani Night Result & Panel Chart ${y} | Live`
      : `Rajdhani Night Jodi Chart ${y} | DPBoss Record`;
  }
  if (market.slug === 'main-bazar') {
    return type === 'panel'
      ? `Main Bazar Result Today & Panel Chart ${y} | DPBoss`
      : `Main Bazar Jodi Chart ${y} | Night Matka Record`;
  }
  if (market.slug === 'sridevi') {
    return type === 'panel'
      ? `Sridevi Result Today & Panel Chart ${y} | Live`
      : `Sridevi Jodi Chart ${y} | Weekly 7-Day Record`;
  }
  if (market.slug === 'sridevi-night') {
    return type === 'panel'
      ? `Sridevi Night Result Today & Panel Chart ${y}`
      : `Sridevi Night Jodi Chart ${y} | 7-Day Record`;
  }
  if (market.slug === 'milan-day') {
    return type === 'panel'
      ? `Milan Day Result Today & Panel Chart ${y} | DPBoss`
      : `Milan Day Jodi Chart ${y} | Open Close History`;
  }
  if (market.slug === 'time-bazar') {
    return type === 'panel'
      ? `Time Bazar Result Today & Panel Chart ${y} | DPBoss`
      : `Time Bazar Jodi Chart ${y} | Day Matka Record`;
  }
  if (market.slug === 'madhur-day') {
    return type === 'panel'
      ? `Madhur Day Result Today & Panel Chart ${y} | DPBoss`
      : `Madhur Day Jodi Chart ${y} | Weekly 2-Digit`;
  }
  if (market.slug === 'madhur-night') {
    return type === 'panel'
      ? `Madhur Night Result Today & Panel Chart ${y}`
      : `Madhur Night Jodi Chart ${y} | 6-Day Record`;
  }
  if (market.slug === 'supreme-day') {
    return type === 'panel'
      ? `Supreme Day Result Today & Panel Chart ${y} | Live`
      : `Supreme Day Jodi Chart ${y} | 7-Day Record`;
  }
  if (market.slug === 'supreme-night') {
    return type === 'panel'
      ? `Supreme Night Result Today & Panel Chart ${y}`
      : `Supreme Night Jodi Chart ${y} | 7-Day Record`;
  }

  const variant = (market.sourceOrder + (type === 'panel' ? 2 : 0)) % 4;
  const span = `${y}`;

  const candidates =
    type === 'jodi'
      ? [
          [
            `${market.name} Jodi Chart ${span} | Weekly Record`,
            `${market.name} Jodi Chart ${span} | Record`,
            `${market.name} Jodi Chart | Weekly Record`,
            `${market.name} Jodi Chart Record`,
            `${market.name} Jodi Chart`,
          ],
          [
            `${market.name} Matka Jodi Chart ${y} | ${market.tradingDays}-Day`,
            `${market.name} Matka Jodi Chart | 2-Digit History`,
            `${market.name} Jodi Chart | Pair Archive`,
            `${market.name} Jodi Archive`,
            `${market.name} Jodi Chart`,
          ],
          [
            `${market.name} Jodi Record ${span} | Satta History`,
            `${market.name} Jodi Record ${y} | Satta Chart`,
            `${market.name} Jodi Record | Daily Chart`,
            `${market.name} Jodi Chart Table`,
            `${market.name} Jodi Chart`,
          ],
          [
            `${market.name} Jodi Chart | ${market.tradingDays}-Day ${span}`,
            `All ${market.name} Jodi Chart | Open Close ${y}`,
            `${market.name} Jodi Chart | IST Archive`,
            `${market.name} Jodi History`,
            `${market.name} Jodi Chart`,
          ],
        ][variant]
      : [
          [
            `${market.name} Result Today & Panel Chart ${span}`,
            `${market.name} Result & Panel Chart ${span}`,
            `${market.name} Result & Panel Chart ${y}`,
            `${market.name} Result & Panel Chart`,
            `${market.name} Panel Chart`,
          ],
          [
            `${market.name} Matka Result & Panel Chart ${span}`,
            `${market.name} Matka Result & Panel ${span}`,
            `${market.name} Result & Panel ${y}`,
            `${market.name} Result & Panel`,
            `${market.name} Panel Chart`,
          ],
          [
            `${market.name} Result, Patti & Panel Chart ${span}`,
            `${market.name} Result & Patti Chart ${span}`,
            `${market.name} Result & Panel Chart ${y}`,
            `${market.name} Result & Panel Chart`,
            `${market.name} Panel Chart`,
          ],
          [
            `${market.name} Live Result & Panel Chart ${span}`,
            `${market.name} Live Result & Panel ${span}`,
            `${market.name} Result & Panel Chart ${y}`,
            `${market.name} Result & Panel`,
            `${market.name} Panel Chart`,
          ],
        ][variant];

  for (const c of candidates) {
    if (c.length <= 56 && encodedLen(c) <= 60) return c;
  }
  return clampTitle(`${market.name} ${type === 'jodi' ? 'Jodi' : 'Result & Panel'} Chart`);
}

/**
 * Diverse high-volume chart meta descriptions (120–158 chars).
 */
export function getChartDescription(market: Market, type: 'jodi' | 'panel'): string {
  const y = CURRENT_YEAR;
  if (market.slug === 'kalyan') {
    return normalizeDescription(
      type === 'panel'
        ? `Check Kalyan Result Today live (3:45–5:45 PM IST) & ${y} Kalyan Panel Chart with Open Panna, Close Patti, Jodi, Final Ank & Cut Ank math.`
        : `Complete DPBoss Kalyan Jodi Chart ${y} archive showing Mon–Sat 2-digit Jodi records, Kalyan Fix patterns & Rajdhani Chart links.`
    );
  }
  if (market.slug === 'kalyan-morning') {
    return normalizeDescription(
      type === 'panel'
        ? `Live Kalyan Morning Result Today (11:59 AM–12:59 PM IST) & ${y} Panel Chart: DPBoss Matka Patti book, Final Ank, OTC 143 & 7-day Panna records.`
        : `Complete Kalyan Morning Jodi Chart ${y} archive with chronological 2-digit pair history, Final Ank links & Kalyan Morning Panel book.`
    );
  }
  if (market.slug === 'kalyan-night') {
    return normalizeDescription(
      type === 'panel'
        ? `Live Kalyan Night Result Today (9:40–11:40 PM IST) & weekly ${y} Panel Chart: 5-day Open Panna, central Jodi, Final Ank & Close Patti.`
        : `Weekly Kalyan Night Jodi Chart ${y} archive (Mon–Fri) with historical 2-digit pairs, Final Ank & live night result links.`
    );
  }
  if (market.slug === 'milan-night') {
    return normalizeDescription(
      type === 'panel'
        ? `Check Milan Night Result Today (9:05–11:05 PM IST) & ${y} Panel Chart: 6-day Mon–Sat Open Panna, central Jodi, Final Ank & Close Patti.`
        : `Weekly Milan Night Jodi Chart ${y} archive (Mon–Sat) with 2-digit Open-Close pairs, Milan Day cross-links & live night updates.`
    );
  }
  if (market.slug === 'rajdhani-day') {
    return normalizeDescription(
      type === 'panel'
        ? `Check Rajdhani Day Result Today (3:15–5:15 PM IST) & ${y} Panel Chart: Mon–Sat Open Panna, Jodi, Close Patti & Kalyan Chart links.`
        : `Explore weekly Rajdhani Day Jodi Chart (${y}, Mon–Sat) tracking 2-digit pairs alongside Kalyan & Rajdhani Night chart links.`
    );
  }
  if (market.slug === 'rajdhani-night') {
    return normalizeDescription(
      type === 'panel'
        ? `Fast Rajdhani Night Result Today (9:35–11:45 PM IST) & weekly ${y} Panel Chart: Open Panna, Jodi, Close Patti & Kalyan Chart links.`
        : `Weekly Rajdhani Night Jodi Chart archive (Mon–Fri, ${y}) with DPBoss close updates, 2-digit pair history & Kalyan Chart quick links.`
    );
  }
  if (market.slug === 'main-bazar') {
    return normalizeDescription(
      type === 'panel'
        ? `Fastest Main Bazar Result Today (10:00 PM–12:10 AM IST) & ${y} Night Panel Chart: 5-day Open Panna, central Jodi & Close Patti records.`
        : `Browse verified Main Bazar Night Jodi Chart ${y} archives (Mon–Fri) with 2-digit Open-Close pairs and live Panel result links.`
    );
  }
  if (market.slug === 'sridevi') {
    return normalizeDescription(
      type === 'panel'
        ? `Check Sridevi Result Today (11:35 AM–12:35 PM IST) & 7-day ${y} Sridevi Matka Panel Chart: Open Panna, Jodi, Close Patti & Final Ank updates.`
        : `Inspect weekly Sridevi Matka Jodi Chart (Mon–Sun, ${y}) tracking 2-digit Open–Close outcomes and Guessing 143 OTC reference links.`
    );
  }
  if (market.slug === 'sridevi-night') {
    return normalizeDescription(
      type === 'panel'
        ? `Check Sridevi Night Result Today (7:15–8:15 PM IST) & 7-day ${y} Panel Chart: Open Panna, Jodi, Close Patti & Sridevi series links.`
        : `Browse weekly Sridevi Night Jodi Chart (Mon–Sun, ${y}) with 2-digit evening pairs and Sridevi Panel archive quick links.`
    );
  }
  if (market.slug === 'milan-day') {
    return normalizeDescription(
      type === 'panel'
        ? `Fastest Milan Day Result Today (3:05–5:05 PM IST) & ${y} Day Milan Panel Chart: Open Panna, Jodi, Close Patti & Mon–Sat records.`
        : `Explore weekly Milan Day Jodi Chart (00–99, ${y}) with afternoon open-close history and linked DPBoss Day Milan panel records.`
    );
  }
  if (market.slug === 'time-bazar') {
    return normalizeDescription(
      type === 'panel'
        ? `Live Time Bazar Result Today (1:05–2:05 PM IST) & ${y} Panel Chart: Open Panna, central Jodi, Close Patti & free OTC guessing links.`
        : `Complete Time Bazar Day Jodi Chart (${y}) featuring historical 2-digit results and verified afternoon IST schedule links.`
    );
  }
  if (market.slug === 'madhur-day') {
    return normalizeDescription(
      type === 'panel'
        ? `Live Madhur Day Result Today (1:30–2:30 PM IST) & ${y} Madhur Matka Panel Chart: Open Panna, Jodi, Close Patti & Final Ank updates.`
        : `Check verified Madhur Day Jodi Chart records (00–99 pairs, ${y}) alongside afternoon Madhur Open-Close results and Panel tables.`
    );
  }
  if (market.slug === 'madhur-night') {
    return normalizeDescription(
      type === 'panel'
        ? `Check Madhur Night Result Today (8:30–10:30 PM IST) & ${y} Panel Chart: Mon–Sat Open Panna, Jodi, Close Patti & Madhur series links.`
        : `Weekly Madhur Night Jodi Chart (${y}, Mon–Sat) archive tracking 2-digit evening pairs with Madhur Day & Panel cross-links.`
    );
  }
  if (market.slug === 'supreme-day') {
    return normalizeDescription(
      type === 'panel'
        ? `Check Supreme Day Result Today (3:35–5:35 PM IST) & 7-day ${y} Panel Chart: Open Panna, central Jodi, Close Patti & Final Ank links.`
        : `Weekly Supreme Day Jodi Chart (Mon–Sun, ${y}) archive with 2-digit afternoon outcomes and Supreme Night chart links.`
    );
  }
  if (market.slug === 'supreme-night') {
    return normalizeDescription(
      type === 'panel'
        ? `Check Supreme Night Result Today (8:45–10:45 PM IST) & 7-day ${y} Panel Chart: Open Panna, Jodi, Close Patti & Night hub links.`
        : `Weekly Supreme Night Jodi Chart (Mon–Sun, ${y}) archive showing 2-digit pairs alongside Supreme Day & Panel tables.`
    );
  }

  const dur = formatDuration(market.durationMinutes);
  const variant = market.sourceOrder % 3;
  const daysPhrase =
    market.tradingDays === 5
      ? 'Mon–Fri (5d)'
      : market.tradingDays === 6
      ? 'Mon–Sat (6d)'
      : 'Mon–Sun (7d)';
  const sincePhrase = `${y}`;

  if (type === 'jodi') {
    if (variant === 0) {
      return normalizeDescription(
        `Inspect the ${market.name} Jodi Chart (${sincePhrase}) with verified two-digit pairs organized ${daysPhrase} from ${market.openTimeDisplay}–${market.closeTimeDisplay} IST draws.`
      );
    }
    if (variant === 1) {
      return normalizeDescription(
        `Explore ${market.name} Satta Matka Jodi records (${daysPhrase}, ${sincePhrase}) during the ${market.category} session (${market.openTimeDisplay} – ${market.closeTimeDisplay} IST).`
      );
    }
    return normalizeDescription(
      `View weekly ${market.name} Jodi history (${sincePhrase}, 00–99 pairs) running ${daysPhrase} alongside live result links for the ${dur} slot.`
    );
  }

  if (variant === 0) {
    return normalizeDescription(
      `Check live ${market.name} Result Today (${market.openTimeDisplay}–${market.closeTimeDisplay} IST, ${daysPhrase}) & ${sincePhrase} Panel Chart with Open Panna, Jodi & Close Patti.`
    );
  }
  if (variant === 1) {
    return normalizeDescription(
      `Live ${market.name} Satta Matka Result & ${sincePhrase} Patti Panel archive (${daysPhrase}, ${dur} IST draw): verified Open Close Panna, Jodi & timings.`
    );
  }
  return normalizeDescription(
    `Track ${market.name} Result Today & weekly Panna Panel records (${sincePhrase}, ${daysPhrase}): ${market.openTimeDisplay} Open, central Jodi & ${market.closeTimeDisplay} Close.`
  );
}

/**
 * Session silo metadata (morning / day / night) strictly checked.
 */
export function getSessionSeoMeta(category: MarketCategory): { title: string; description: string } {
  const stats = getSessionStats(category);
  if (category === 'morning') {
    return {
      title: 'Morning Satta Matka Result Today | Kalyan & Sridevi Live',
      description: normalizeDescription(
        `Fastest Morning Satta Matka live result today (${stats.earliestOpen}–${stats.latestClose} IST) for Kalyan Morning, Milan Morning, Sridevi, Guessing OTC & Charts.`
      ),
    };
  }
  if (category === 'day') {
    return {
      title: 'Day Satta Matka Result Today | Kalyan Matka & Milan Live',
      description: normalizeDescription(
        `Live Day Satta Matka results across ${stats.total} bazars featuring Kalyan Matka Open Close, Time Bazar, Milan Day, Madhur Day, Jodi & Panel Charts.`
      ),
    };
  }
  return {
    title: 'Night Satta Matka Result Today | Main Bazar & Rajdhani',
    description: normalizeDescription(
      `Check fastest Night Satta Matka live results today across ${stats.total} markets: Main Bazar, Kalyan Night, Milan Night, Rajdhani Night, Jodi & Panel Charts.`
    ),
  };
}
