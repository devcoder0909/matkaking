export const SITE = {
  title: 'Satta Matka Result',
  shortName: 'SattaMatkaResult',
  description:
    'Fastest Satta Matka & Satta Matta Matka live result today: Kalyan Matka open close, Final Ank, Matka Guessing, Main Bazar, Jodi & Panel Charts.',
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

export const TELEGRAM_CHANNEL_URL = 'https://t.me/dpboss_sattaresult_kalyanresult';

export const PILLAR_URLS = {
  markets: '/markets/',
  timetable: '/satta-matka-time-table/',
  pannaGuide: '/matka-panna-patti-chart/',
  howToRead: '/how-to-read-matka-result/',
  guessing: '/matka-guessing/',
  jodiHub: '/jodi-chart/',
  panelHub: '/panel-chart/',
} as const;

/** Base paths for internal chart routes */
export const CHART_BASE_URLS = {
  jodi: '/jodi-chart',
  panel: '/panel-chart',
} as const;

/** Optional analytics & verification tokens injected via build env vars */
export const GA4_ID = import.meta.env.PUBLIC_GA4_ID || '';
export const GSC_VERIFICATION = import.meta.env.PUBLIC_GSC_VERIFICATION || '';
export const CF_BEACON_TOKEN = import.meta.env.PUBLIC_CF_BEACON_TOKEN || '';
