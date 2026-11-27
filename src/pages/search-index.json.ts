import type { APIRoute } from 'astro';
import { marketsChronological } from '../data/markets';

export const GET: APIRoute = () => {
  const index = marketsChronological.map((m) => ({
    s: m.slug,
    n: m.name,
    t: `${m.openTimeDisplay} – ${m.closeTimeDisplay}`,
    c: m.category,
    cs: m.hasJodiChart && m.chartSlug ? m.chartSlug : '',
    d: m.tradingDays || 7,
  }));

  return new Response(JSON.stringify(index), {
    status: 200,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
