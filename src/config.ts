export const SITE = {
  title: 'Satta Matka Result',
  shortName: 'SattaMatkaResult',
  description:
    'Check live Satta Matka results today, Kalyan & Main Bazar open close timings, and verified Jodi and Panel charts across 188 markets.',
  url: 'https://sattamatkaresult.online',
  ogImage: '/og-default.png',
  lang: 'en',
  locale: 'en_IN',
} as const;

export const RESULT_API = '/api/results.json';
export const CACHE_TTL_SECONDS = 45;

export const SESSION_URLS = {
  morning: '/morning-markets/',
  day: '/day-markets/',
  night: '/night-markets/',
} as const;

export const PILLAR_URLS = {
  markets: '/markets/',
  timetable: '/satta-matka-time-table/',
  pannaGuide: '/matka-panna-patti-chart/',
  howToRead: '/how-to-read-matka-result/',
  jodiHub: '/jodi-chart/',
  panelHub: '/panel-chart/',
} as const;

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
