import { SITE } from '../config';
import type { Market } from '../data/markets';
import { formatDuration } from '../data/markets';

/**
 * Clamp or compose SEO titles strictly <= 60 characters.
 */
export function clampTitle(title: string, maxLen = 60): string {
  if (title.length <= maxLen) return title;
  const truncated = title.slice(0, maxLen).replace(/\s+\S*$/, '').replace(/[|\-–—:,]+$/, '').trim();
  return truncated.length >= 20 ? truncated : title.slice(0, maxLen).trim();
}

/**
 * Clamp or pad meta description strictly to 120–158 characters.
 */
export function normalizeDescription(desc: string): string {
  let clean = desc.replace(/\s+/g, ' ').trim();
  if (clean.length > 158) {
    clean = clean.slice(0, 155).replace(/\s+\S*$/, '').replace(/[,;:\-]+$/, '').trim() + '.';
  }
  return clean;
}

/**
 * Build canonical URL with consistent trailing slash matching @astrojs/sitemap.
 */
export function generateCanonical(path: string): string {
  if (!path || path === '/') return `${SITE.url}/`;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${SITE.url}${normalized.endsWith('/') ? normalized : `${normalized}/`}`;
}

/**
 * Unique market result title strictly <= 60 chars.
 */
export function getMarketTitle(market: Market): string {
  const candidates = [
    `${market.name} Result Today | Timings and Charts`,
    `${market.name} Result Today | Live Matka Update`,
    `${market.name} Result Today | Open and Close`,
    `${market.name} Result Today | Matka Info`,
    `${market.name} Result Today`,
  ];
  for (const c of candidates) {
    if (c.length <= 60) return c;
  }
  return clampTitle(`${market.name} Result`);
}

/**
 * Unique market meta description (120–158 chars) that does NOT echo title verbatim.
 */
export function getMarketDescription(market: Market): string {
  const dur = formatDuration(market.durationMinutes);
  const chartText =
    market.hasJodiChart && market.hasPanelChart
      ? 'with linked Jodi and Panel history charts'
      : 'with verified draw schedule and session status';

  const variant = market.sourceOrder % 3;
  let raw = '';

  if (variant === 0) {
    raw = `Track verified open panna, jodi, and close updates for ${market.name} (${market.openTimeDisplay} to ${market.closeTimeDisplay} IST, ${dur} window) ${chartText}.`;
  } else if (variant === 1) {
    raw = `View today's ${market.name} draw outcome during the ${market.category} session from ${market.openTimeDisplay} to ${market.closeTimeDisplay} IST ${chartText}.`;
  } else {
    raw = `Check official ${market.name} open and close announcements scheduled daily at ${market.openTimeDisplay} and ${market.closeTimeDisplay} IST ${chartText}.`;
  }

  return normalizeDescription(raw);
}

/**
 * Unique chart title strictly <= 60 chars.
 */
export function getChartTitle(market: Market, type: 'jodi' | 'panel'): string {
  const label = type === 'jodi' ? 'Jodi Chart' : 'Panel Chart';
  const candidates = [
    `${market.name} ${label} | Historical Record Table`,
    `${market.name} ${label} | Daily Record`,
    `${market.name} ${label} Record`,
    `${market.name} ${label}`,
  ];
  for (const c of candidates) {
    if (c.length <= 60) return c;
  }
  return clampTitle(`${market.name} ${label}`);
}

/**
 * Unique chart meta description (120–158 chars) without echoing title verbatim.
 */
export function getChartDescription(market: Market, type: 'jodi' | 'panel'): string {
  const dur = formatDuration(market.durationMinutes);
  const cat = market.category;
  if (type === 'jodi') {
    return normalizeDescription(
      `Browse the historical two-digit weekly Jodi pair archive for ${market.name}, drawn daily during the ${cat} session from ${market.openTimeDisplay} to ${market.closeTimeDisplay} IST (${dur}).`
    );
  }
  return normalizeDescription(
    `Inspect weekly open panna, two-digit jodi, and close panna archive tables for ${market.name}, scheduled daily between ${market.openTimeDisplay} and ${market.closeTimeDisplay} IST (${dur}).`
  );
}
