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

/**
 * Diverse high-volume chart page titles (strictly <= 60 chars).
 */
export function getChartTitle(market: Market, type: 'jodi' | 'panel'): string {
  if (market.slug === 'kalyan') {
    return type === 'panel'
      ? 'Kalyan Chart 2012–2026 | DPBoss Kalyan Panel & Patti'
      : 'Kalyan Jodi Chart 2012–2026 | DPBoss Kalyan Record';
  }
  if (market.slug === 'kalyan-morning') {
    return type === 'panel'
      ? 'Kalyan Morning Panel Chart | DPBoss Old Matka Record'
      : 'Kalyan Morning Jodi Chart | DPBoss Weekly Matka Book';
  }
  if (market.slug === 'kalyan-night') {
    return type === 'panel'
      ? 'Kalyan Night Panel Chart 2019–2026 | DPBoss Patti'
      : 'Kalyan Night Jodi Chart 2019–2026 | DPBoss Record';
  }
  if (market.slug === 'rajdhani-night') {
    return type === 'panel'
      ? 'Rajdhani Night Panel Chart | DPBoss & Kalyan Panel'
      : 'Rajdhani Night Jodi Chart | DPBoss Weekly Record';
  }
  if (market.slug === 'main-bazar') {
    return type === 'panel'
      ? 'Main Bazar Panel Chart Night | Weekly Patti Record'
      : 'Main Bazar Jodi Chart | Weekly Night Matka Record';
  }
  if (market.slug === 'sridevi') {
    return type === 'panel'
      ? 'Sridevi Matka Chart Panel | 7-Day Patti Archive'
      : 'Sridevi Jodi Chart | Weekly 7-Day Matka Record';
  }
  if (market.slug === 'milan-day') {
    return type === 'panel'
      ? 'Milan Day Panel Chart | Weekly Panna & Patti Table'
      : 'Milan Day Jodi Chart | Weekly Open Close History';
  }
  if (market.slug === 'time-bazar') {
    return type === 'panel'
      ? 'Time Bazar Panel Chart | Day Panna & Patti Record'
      : 'Time Bazar Jodi Chart | Day Satta Matka Record';
  }
  if (market.slug === 'madhur-day') {
    return type === 'panel'
      ? 'Madhur Day Panel Chart | Weekly Open Close Patti'
      : 'Madhur Day Jodi Chart | Weekly 2-Digit History';
  }

  const variant = (market.sourceOrder + (type === 'panel' ? 2 : 0)) % 4;
  const span = market.chartSince ? `${market.chartSince}–2026` : '2026';

  const candidates =
    type === 'jodi'
      ? [
          [
            `${market.name} Jodi Chart ${span} | Weekly Record`,
            `${market.name} Jodi Chart | Weekly Matka Record Table`,
            `${market.name} Jodi Chart | Weekly Record`,
            `${market.name} Jodi Chart Record`,
            `${market.name} Jodi Chart`,
          ],
          [
            `${market.name} Matka Jodi Chart | ${market.tradingDays}-Day History`,
            `${market.name} Matka Jodi Chart | 2-Digit History`,
            `${market.name} Jodi Chart | Pair Archive`,
            `${market.name} Jodi Archive`,
            `${market.name} Jodi Chart`,
          ],
          [
            `${market.name} Jodi Record ${span} | Satta History`,
            `${market.name} Jodi Record | Satta Matka History`,
            `${market.name} Jodi Record | Daily Chart`,
            `${market.name} Jodi Chart Table`,
            `${market.name} Jodi Chart`,
          ],
          [
            `${market.name} Jodi Chart | ${market.tradingDays}-Day Archive ${span}`,
            `All ${market.name} Jodi Chart | Open Close Archive`,
            `${market.name} Jodi Chart | IST Schedule`,
            `${market.name} Jodi History`,
            `${market.name} Jodi Chart`,
          ],
        ][variant]
      : [
          [
            `${market.name} Panel Chart ${span} | Panna Record`,
            `${market.name} Panel Chart | Panna & Patti Record`,
            `${market.name} Panel Chart | Panna Record`,
            `${market.name} Panel Chart Record`,
            `${market.name} Panel Chart`,
          ],
          [
            `${market.name} Patti Chart | ${market.tradingDays}-Day Panel History`,
            `${market.name} Patti Chart | Weekly Panel History`,
            `${market.name} Panel Chart | Weekly Archive`,
            `${market.name} Panel Table`,
            `${market.name} Panel Chart`,
          ],
          [
            `${market.name} Panel Record ${span} | Open Close Patti`,
            `${market.name} Panel Record | Open Close Panna`,
            `${market.name} Panel Record | Matka Chart`,
            `${market.name} Panna Chart`,
            `${market.name} Panel Chart`,
          ],
          [
            `${market.name} Satta Panel Chart | ${span} Table`,
            `${market.name} Satta Panel Chart | Historical Table`,
            `${market.name} Panel Chart | IST Archive`,
            `${market.name} Panel History`,
            `${market.name} Panel Chart`,
          ],
        ][variant];

  for (const c of candidates) {
    if (c.length <= 56 && encodedLen(c) <= 60) return c;
  }
  return clampTitle(`${market.name} ${type === 'jodi' ? 'Jodi' : 'Panel'} Chart`);
}

/**
 * Diverse high-volume chart meta descriptions (120–158 chars).
 */
export function getChartDescription(market: Market, type: 'jodi' | 'panel'): string {
  if (market.slug === 'kalyan') {
    return normalizeDescription(
      type === 'panel'
        ? 'Explore the old & 2012–2026 DPBoss Kalyan Panel Chart with weekly Open Panna, Jodi & Close Patti records, Final Ank & Rajdhani Chart links.'
        : 'Complete DPBoss Kalyan Jodi Chart archive since 2012 showing Mon–Sat 2-digit Jodi records, Kalyan Fix patterns & Rajdhani Chart links.'
    );
  }
  if (market.slug === 'kalyan-morning') {
    return normalizeDescription(
      type === 'panel'
        ? 'Browse old & 2026 Kalyan Morning Panel Chart (11:59 AM–12:59 PM IST): DPBoss Matka Panel book, Final Ank & 7-day Panna records.'
        : 'Complete Kalyan Morning Jodi Chart archive with chronological 2-digit pair history, Final Ank links & Kalyan Morning Panel Chart book.'
    );
  }
  if (market.slug === 'kalyan-night') {
    return normalizeDescription(
      type === 'panel'
        ? 'Browse weekly Kalyan Night Panel Chart since 2019 (9:40 PM–11:40 PM IST): 5-day Open Panna, central Jodi & Close Patti columns.'
        : 'Weekly Kalyan Night Jodi Chart archive since 2019 (Mon–Fri) with historical 2-digit pairs, Final Ank & live night result links.'
    );
  }
  if (market.slug === 'rajdhani-night') {
    return normalizeDescription(
      type === 'panel'
        ? 'Browse weekly Rajdhani Night Panel Chart (9:35 PM–11:45 PM IST) with Open Panna, Jodi & Close Patti tables plus Kalyan Chart comparison links.'
        : 'Weekly Rajdhani Night Jodi Chart archive (Mon–Fri) with DPBoss close updates, 2-digit pair history & Kalyan Chart quick links.'
    );
  }
  if (market.slug === 'main-bazar') {
    return normalizeDescription(
      type === 'panel'
        ? 'Weekly Main Bazar Panel Chart Night (9:55 PM–12:05 AM IST) preserving 5-day Open Panna, central Jodi & Close Patti historical columns.'
        : 'Browse verified Main Bazar Night Jodi Chart archives (Mon–Fri) with 2-digit Open-Close pairs and fast live result links.'
    );
  }
  if (market.slug === 'sridevi') {
    return normalizeDescription(
      type === 'panel'
        ? 'Complete 7-day Sridevi Matka Panel Chart (11:35 AM–12:35 PM IST) with daily Open Panna, Jodi & Close Patti archive for morning draws.'
        : 'Inspect weekly Sridevi Matka Jodi Chart (Mon–Sun) tracking 2-digit Open–Close outcomes and Guessing 143 OTC reference links.'
    );
  }
  if (market.slug === 'milan-day') {
    return normalizeDescription(
      type === 'panel'
        ? 'Weekly Milan Day Panel Chart (3:05 PM–5:05 PM IST) displaying verified 3-digit Open Panna, Jodi & Close Patti columns across Mon–Sat draws.'
        : 'Explore weekly Milan Day Jodi Chart (00–99) with afternoon open-close history and linked DPBoss panel records.'
    );
  }
  if (market.slug === 'time-bazar') {
    return normalizeDescription(
      type === 'panel'
        ? 'Browse Time Bazar Panel Chart (1:05 PM–2:05 PM IST) with historical Open Panna, central Jodi & Close Patti columns across weekday draws.'
        : 'Complete Time Bazar Day Jodi Chart featuring historical 2-digit results and verified afternoon IST schedule links.'
    );
  }
  if (market.slug === 'madhur-day') {
    return normalizeDescription(
      type === 'panel'
        ? 'Weekly Madhur Day Panel Chart (1:30 PM–2:30 PM IST) showing historical Open Panna, Jodi & Close Patti results with daily update links.'
        : 'Check verified Madhur Day Jodi Chart records (00–99 pairs) alongside afternoon Madhur Open-Close results and Panel tables.'
    );
  }

  const dur = formatDuration(market.durationMinutes);
  const variant = market.sourceOrder % 3;
  const daysPhrase =
    market.tradingDays === 5
      ? 'Monday to Friday (5 days/week)'
      : market.tradingDays === 6
      ? 'Monday to Saturday (6 days/week)'
      : 'Monday to Sunday (7 days/week)';
  const sincePhrase = market.chartSince ? ` since ${market.chartSince}` : '';

  if (type === 'jodi') {
    if (variant === 0) {
      return normalizeDescription(
        `Inspect the ${market.name} Jodi Chart${sincePhrase} with verified two-digit pairs organized ${daysPhrase} from ${market.openTimeDisplay}–${market.closeTimeDisplay} IST draws.`
      );
    }
    if (variant === 1) {
      return normalizeDescription(
        `Explore ${market.name} Satta Matka Jodi records (${daysPhrase})${sincePhrase} during the ${market.category} session (${market.openTimeDisplay} – ${market.closeTimeDisplay} IST).`
      );
    }
    return normalizeDescription(
      `View weekly ${market.name} Jodi history${sincePhrase} (00–99 pairs) running ${daysPhrase} alongside live result links for the ${dur} slot.`
    );
  }

  if (variant === 0) {
    return normalizeDescription(
      `Browse the ${market.name} Panel Chart${sincePhrase} featuring ${daysPhrase} 3-digit open panna, central jodi, and close patti columns (${market.openTimeDisplay}–${market.closeTimeDisplay} IST).`
    );
  }
  if (variant === 1) {
    return normalizeDescription(
      `Complete ${market.name} Patti and Panel archive${sincePhrase} tracking ${daysPhrase} ${market.category} open and close outcomes across a ${dur} IST schedule.`
    );
  }
  return normalizeDescription(
    `Check historical ${market.name} Panna records week by week${sincePhrase}, covering ${daysPhrase} open patti (${market.openTimeDisplay} IST), jodi, and close panna.`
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
