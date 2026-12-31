export const SITE = {
  title: 'Satta Matka Result',
  shortName: 'SattaMatkaResult',
  description:
    'Fastest DPBoss Satta Matka live result today: Kalyan Chart, Kalyan Fix Jodi, Open Close Pana, Final Ank, Night Result & Rajdhani Chart.',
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
export const CONTACT_WHATSAPP_URL = 'https://wa.me/917735966513';
export const CONTACT_WHATSAPP_DISPLAY = '+91 77359 66513';

export const PILLAR_URLS = {
  markets: '/markets/',
  timetable: '/satta-matka-time-table/',
  pannaGuide: '/matka-panna-patti-chart/',
  howToRead: '/how-to-read-matka-result/',
  guessing: '/matka-guessing/',
  goldenAnk: '/golden-ank/',
  finalAnk: '/final-ank/',
  jodiHub: '/jodi-chart/',
  panelHub: '/panel-chart/',
  appDev: '/satta-matka-app-development/',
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
