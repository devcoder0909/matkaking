export const SITE = {
  title: 'Satta Matka Result',
  shortName: 'SattaMatkaResult',
  description:
    'Check live Satta Matka results, IST market timings, Jodi charts, and Panel charts across 188 verified markets including Kalyan, Main Bazar, and Milan.',
  url: 'https://sattamatkaresult.online',
  ogImage: '/og-default.png',
  lang: 'en',
  locale: 'en_IN',
} as const;

export const RESULT_API = '/api/results.json';
export const CACHE_TTL_SECONDS = 60;

/** Upstream public source websites (primary, secondary, tertiary) */
export const SOURCE_URLS = [
  'https://dpbossss.com/',
  'https://dpbossss.net/',
  'https://dpbosssattamatka.com/',
] as const;

/** Base paths for internal chart routes */
export const CHART_BASE_URLS = {
  jodi: '/jodi-chart',
  panel: '/panel-chart',
} as const;

/** External permitted source chart endpoints (for iframe & fallback link) */
export const SOURCE_CHART_URLS = {
  jodi: 'https://dpbossss.com/jodi-chart-record',
  panel: 'https://dpbossss.com/panel-chart-record',
} as const;

/** Optional analytics & verification tokens injected via build env vars */
export const GA4_ID = import.meta.env.PUBLIC_GA4_ID || '';
export const GSC_VERIFICATION = import.meta.env.PUBLIC_GSC_VERIFICATION || '';
export const CF_BEACON_TOKEN = import.meta.env.PUBLIC_CF_BEACON_TOKEN || '';
