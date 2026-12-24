import type { APIRoute } from 'astro';
import { marketsChronological } from '../data/markets';

export const GET: APIRoute = () => {
  const manualMarkets = [
    {
      s: 'mh13-main-bazar',
      n: 'MH13 MAIN BAZAR',
      t: '04:00 PM – 06:00 PM',
      c: 'day',
      cs: 'mh13-main-bazar',
      d: 7,
    },
  ];
  const index = [
    ...manualMarkets,
    ...marketsChronological.map((m) => ({
      s: m.slug,
      n: m.name,
      t: `${m.openTimeDisplay} – ${m.closeTimeDisplay}`,
      c: m.category,
      cs: m.hasJodiChart && m.chartSlug ? m.chartSlug : '',
      d: m.tradingDays || 7,
    })),
  ];

  return new Response(JSON.stringify(index), {
    status: 200,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
