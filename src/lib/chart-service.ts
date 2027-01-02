import type { LiveResultsEnv } from './results-service.ts';

export interface ChartResponse {
  html: string;
  cached: boolean;
  available: boolean;
  hasMoreArchive: boolean;
  isFull: boolean;
  totalRows: number;
  shownRows: number;
  daysCount: number;
}

const DEFAULT_CHART_ORIGINS = [
  'https://dpbossss.com',
  'https://dpbossss.net',
  'https://dpbosssattamatka.com',
];

const CHART_TTL_SECONDS = 600; // 10m internal PoP cache with non-blocking SWR refresh (historical archives)
const CHART_FALLBACK_SECONDS = 86400; // 24h fallback
const CHART_TIMEOUT_MS = 3800;
const LONG_CHART_RECENT_ROWS = 208; // ~4 latest years of weekly rows for fast default view

const inflightCharts = new Map<string, Promise<ChartResponse>>();

function getCacheApi(): Cache | undefined {
  try {
    return (caches as unknown as { default?: Cache }).default;
  } catch {
    return undefined;
  }
}

function resolveChartOrigins(env: LiveResultsEnv): string[] {
  const list = [env.SOURCE_URL, env.SECONDARY_SOURCE_URL, env.TERTIARY_SOURCE_URL]
    .filter((u): u is string => Boolean(u))
    .map((u) => {
      try {
        return new URL(u).origin;
      } catch {
        return '';
      }
    })
    .filter(Boolean);
  return list.length > 0 ? list : DEFAULT_CHART_ORIGINS;
}

function buildNormalizedColgroup(type: 'jodi' | 'panel', daysCount: number): string {
  if (type === 'jodi') {
    const pct = (100 / daysCount).toFixed(2);
    return `<colgroup>${`<col style="width:${pct}%">`.repeat(daysCount)}</colgroup>`;
  }
  const datePct = daysCount === 5 ? '15%' : '14%';
  const dayTotal = daysCount === 5 ? 17 : daysCount === 6 ? 14.33 : 12.28;
  const pannaPct = (dayTotal * 0.26).toFixed(2);
  const jodiPct = (dayTotal * 0.48).toFixed(2);
  const dayCols = `<col style="width:${pannaPct}%"><col style="width:${jodiPct}%"><col style="width:${pannaPct}%">`;
  return `<colgroup><col style="width:${datePct}">${dayCols.repeat(daysCount)}</colgroup>`;
}

function buildNormalizedThead(type: 'jodi' | 'panel', daysCount: number): string {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].slice(0, daysCount);
  if (type === 'panel') {
    return `<thead><tr><th>Date</th>${days.map((d) => `<th colspan="3">${d}</th>`).join('')}</tr></thead>`;
  }
  return `<thead><tr>${days.map((d) => `<th>${d}</th>`).join('')}</tr></thead>`;
}

interface CleanedRow {
  html: string;
  tdCount: number;
  hasColspan: boolean;
}

function stripCellHtmlFast(raw: string): string {
  let lt = raw.indexOf('<');
  if (lt === -1) {
    return raw.trim();
  }
  let out = '';
  let cursor = 0;
  while (lt !== -1) {
    if (lt > cursor) out += raw.slice(cursor, lt);
    const gt = raw.indexOf('>', lt + 1);
    if (gt === -1) {
      cursor = raw.length;
      break;
    }
    const len = gt - lt - 1;
    if (len >= 2) {
      const c0 = raw.charCodeAt(lt + 1);
      const c1 = raw.charCodeAt(lt + 2);
      if ((c0 === 98 || c0 === 66) && (c1 === 114 || c1 === 82) && (len === 2 || raw.charCodeAt(lt + 3) === 32 || raw.charCodeAt(lt + 3) === 47)) {
        out += '<br>';
      }
    }
    cursor = gt + 1;
    lt = raw.indexOf('<', cursor);
  }
  if (cursor < raw.length) out += raw.slice(cursor);
  if (out.indexOf('\n') === -1 && out.indexOf('\r') === -1 && out.indexOf('\t') === -1 && out.indexOf('  ') === -1) {
    return out.trim();
  }
  return out.replace(/\s+/g, ' ').trim();
}

function cleanRowMarkup(rawRow: string): CleanedRow {
  let row = rawRow;
  let lower = row.toLowerCase();
  if (lower.indexOf('<script') !== -1 || lower.indexOf('<style') !== -1 || lower.indexOf('<iframe') !== -1) {
    row = row.replace(/<(script|style|iframe|object|embed|noscript|form|button|input)[^>]*>[\s\S]*?<\/\1>/gi, '');
    lower = row.toLowerCase();
  }
  if (row.indexOf('<!--') !== -1) {
    row = row.replace(/<!--[\s\S]*?-->/g, '');
    lower = row.toLowerCase();
  }

  const hasTd = lower.indexOf('<td') !== -1;
  const hasTh = !hasTd && lower.indexOf('<th') !== -1;

  if (hasTh) {
    let out = '<tr>';
    let pos = lower.indexOf('<th');
    while (pos !== -1) {
      const nextChar = lower.charCodeAt(pos + 3);
      if (nextChar !== 32 && nextChar !== 62 && nextChar !== 9 && nextChar !== 10 && nextChar !== 13) {
        pos = lower.indexOf('<th', pos + 3);
        continue;
      }
      const gt = row.indexOf('>', pos + 3);
      if (gt === -1) break;
      const thAttrs = row.slice(pos + 3, gt);
      const closeTh = lower.indexOf('</th>', gt + 1);
      const nextTh = lower.indexOf('<th', gt + 1);
      const endInner =
        closeTh !== -1 && (nextTh === -1 || closeTh < nextTh)
          ? closeTh
          : nextTh !== -1
          ? nextTh
          : row.length;
      const cleanInner = stripCellHtmlFast(row.slice(gt + 1, endInner));
      const attrs: string[] = [];
      if (thAttrs.indexOf('colspan') !== -1 || thAttrs.indexOf('COLSPAN') !== -1) {
        const cm = thAttrs.match(/\bcolspan\s*=\s*["']?(\d+)["']?/i);
        if (cm) attrs.push(`colspan="${cm[1]}"`);
      }
      if (thAttrs.indexOf('rowspan') !== -1 || thAttrs.indexOf('ROWSPAN') !== -1) {
        const rm = thAttrs.match(/\browspan\s*=\s*["']?(\d+)["']?/i);
        if (rm) attrs.push(`rowspan="${rm[1]}"`);
      }
      out += `<th${attrs.length ? ' ' + attrs.join(' ') : ''}>${cleanInner}</th>`;
      pos = nextTh;
    }
    out += '</tr>';
    return { html: out, tdCount: 0, hasColspan: out.indexOf('colspan') !== -1 };
  }

  let out = '<tr>';
  let tdCount = 0;
  let hasColspan = false;
  let pos = lower.indexOf('<td');
  while (pos !== -1) {
    const nc = lower.charCodeAt(pos + 3);
    if (nc !== 32 && nc !== 62 && nc !== 9 && nc !== 10 && nc !== 13 && !Number.isNaN(nc)) {
      pos = lower.indexOf('<td', pos + 3);
      continue;
    }
    const gt = row.indexOf('>', pos + 3);
    if (gt === -1) break;
    const tdAttrs = row.slice(pos + 3, gt);
    const closeTd = lower.indexOf('</td>', gt + 1);
    const nextTd = lower.indexOf('<td', gt + 1);
    const endInner =
      closeTd !== -1 && (nextTd === -1 || closeTd < nextTd)
        ? closeTd
        : nextTd !== -1
        ? nextTd
        : row.length;
    const innerRaw = row.slice(gt + 1, endInner);
    const cleanInner = stripCellHtmlFast(innerRaw);

    let isRed = false;
    let attrStr = '';
    const trimmedAttr = tdAttrs.trim();
    if (trimmedAttr.length === 0 || trimmedAttr === 'class=""' || trimmedAttr === "class=''") {
      if (innerRaw.indexOf('<') !== -1 && (innerRaw.indexOf('class') !== -1 || innerRaw.indexOf('color') !== -1)) {
        isRed =
          /\bclass\s*=\s*["'][^"']*\br\b[^"']*["']/i.test(innerRaw) ||
          /color\s*:\s*(red|#ff00|#cb20|#d904|#e21b)/i.test(innerRaw);
      }
    } else if (trimmedAttr === 'class="r"' || trimmedAttr === "class='r'") {
      isRed = true;
    } else {
      const lowerAttr = tdAttrs.toLowerCase();
      if (lowerAttr.indexOf('class') !== -1 || lowerAttr.indexOf('color') !== -1 || innerRaw.indexOf('class') !== -1 || innerRaw.indexOf('color') !== -1) {
        isRed =
          /\bclass\s*=\s*["'][^"']*\br\b[^"']*["']/i.test(tdAttrs) ||
          (innerRaw.indexOf('class') !== -1 && /\bclass\s*=\s*["'][^"']*\br\b[^"']*["']/i.test(innerRaw)) ||
          /color\s*:\s*(red|#ff00|#cb20|#d904|#e21b)/i.test(tdAttrs + innerRaw);
      }
      if (lowerAttr.indexOf('col') !== -1) {
        const cm = tdAttrs.match(/\bcolspan\s*=\s*["']?(\d+)["']?/i);
        if (cm) {
          attrStr += ` colspan="${cm[1]}"`;
          hasColspan = true;
        }
      }
      if (lowerAttr.indexOf('row') !== -1) {
        const rm = tdAttrs.match(/\browspan\s*=\s*["']?(\d+)["']?/i);
        if (rm) attrStr += ` rowspan="${rm[1]}"`;
      }
    }
    if (isRed) attrStr += ' class="r"';

    out += `<td${attrStr}>${cleanInner}</td>`;
    tdCount++;
    pos = nextTd;
  }
  out += '</tr>';
  return { html: out, tdCount, hasColspan };
}

/**
 * Extracts <tr...> row bounds from tbody using indexOf on already-lowercased HTML so unclosed
 * final weeks are kept and older rows are never string-copied unless full archive is requested.
 */
function extractRawTableRows(fragmentHtml: string, lowerFragment: string, hasThead: boolean, recentLimit?: number): {
  totalRows: number;
  slicedRows: string[];
} {
  const validBounds: { from: number; to: number }[] = [];
  let pos = lowerFragment.indexOf('<tr');
  const starts: number[] = [];
  while (pos !== -1) {
    const nc = lowerFragment.charCodeAt(pos + 3);
    if (nc === 32 || nc === 62 || nc === 47 || nc === 9 || nc === 10 || nc === 13) {
      starts.push(pos);
    }
    pos = lowerFragment.indexOf('<tr', pos + 3);
  }

  for (let i = 0; i < starts.length; i++) {
    const gt = lowerFragment.indexOf('>', starts[i] + 3);
    if (gt === -1) break;
    const nextStart = i + 1 < starts.length ? starts[i + 1] : lowerFragment.length;
    if (!hasThead && i === 0 && lowerFragment.indexOf('<td', gt + 1) === -1) continue;
    const firstTd = lowerFragment.indexOf('<td', gt + 1);
    if (firstTd === -1 || firstTd >= nextStart) continue;
    const endTr = lowerFragment.lastIndexOf('</tr>', nextStart - 1);
    const rowEnd = endTr > gt ? endTr : nextStart;
    validBounds.push({ from: gt + 1, to: rowEnd });
  }

  const totalRows = validBounds.length;
  const target =
    recentLimit && totalRows > recentLimit + 20
      ? validBounds.slice(-recentLimit)
      : validBounds;

  const slicedRows = new Array<string>(target.length);
  for (let k = 0; k < target.length; k++) {
    slicedRows[k] = fragmentHtml.slice(target[k].from, target[k].to);
  }
  return { totalRows, slicedRows };
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatShortDate(raw: string): string | null {
  const m = raw.match(/(\d{1,2})[\/-](\d{1,2})[\/-](\d{2,4})/);
  if (!m) return null;
  const mon = Number(m[2]);
  const yr = m[3].length === 2 ? `20${m[3]}` : m[3];
  if (mon < 1 || mon > 12) return null;
  return `${MONTH_NAMES[mon - 1]} ${yr}`;
}

export function isDoubleOrCutJodi(jodi: string): boolean {
  if (!/^\d{2}$/.test(jodi)) return false;
  const a = Number(jodi[0]);
  const b = Number(jodi[1]);
  return a === b || Math.abs(a - b) === 5;
}

export interface ChartStats {
  weeks: number;
  spanLabel?: string;
  jodis: string[];
  redCount: number;
}

export function formatChartStatsBar(stats: ChartStats): string {
  const windowText = stats.spanLabel
    ? `${stats.weeks} wk${stats.weeks === 1 ? '' : 's'} (${stats.spanLabel})`
    : `${stats.weeks} wk${stats.weeks === 1 ? '' : 's'}`;
  const parts: string[] = [`<span><strong>Window:</strong> ${windowText}</span>`];

  if (stats.jodis.length > 0) {
    const counts = new Map<string, number>();
    for (const j of stats.jodis) counts.set(j, (counts.get(j) || 0) + 1);
    const top = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 3)
      .filter(([, c]) => c >= 2);
    if (top.length > 0) {
      parts.push(
        `<span><strong>Top Jodis:</strong> ${top.map(([j, c]) => `${j} (${c}&times;)`).join(', ')}</span>`
      );
    }
    const redPct = ((stats.redCount / stats.jodis.length) * 100).toFixed(1);
    parts.push(`<span><strong>Red Pairs:</strong> ${stats.redCount} (${redPct}%)</span>`);
    parts.push(`<span><strong>Latest:</strong> ${stats.jodis[stats.jodis.length - 1]}</span>`);
  }

  return `<div class="chart-stats-bar" aria-label="Chart summary statistics">${parts.join('')}</div>`;
}

function extractStatsFromRows(rows: string[], type: 'jodi' | 'panel', daysCount: number): ChartStats {
  const jodis: string[] = [];
  let redCount = 0;
  let firstDate: string | null = null;
  let lastDate: string | null = null;

  for (const row of rows) {
    if (row.includes('colspan=')) continue;
    const cells = Array.from(row.matchAll(/<td([^>]*)>([\s\S]*?)<\/td>/g));
    if (cells.length === 0) continue;

    if (type === 'panel') {
      const dateText = cells[0][2].replace(/<br>/gi, ' ').trim();
      const dates = dateText.match(/\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}/g);
      if (dates && dates.length > 0) {
        if (!firstDate) firstDate = formatShortDate(dates[0]);
        lastDate = formatShortDate(dates[dates.length - 1]) || lastDate;
      }
      for (let d = 0; d < daysCount; d++) {
        const cell = cells[1 + d * 3 + 1];
        if (!cell) break;
        const val = cell[2].replace(/<[^>]*>/g, '').trim();
        if (/^\d{2}$/.test(val)) {
          jodis.push(val);
          if (cell[1].includes('class="r"') || isDoubleOrCutJodi(val)) redCount++;
        }
      }
    } else {
      for (const cell of cells) {
        const val = cell[2].replace(/<[^>]*>/g, '').trim();
        if (/^\d{2}$/.test(val)) {
          jodis.push(val);
          if (cell[1].includes('class="r"') || isDoubleOrCutJodi(val)) redCount++;
        }
      }
    }
  }

  const spanLabel =
    firstDate && lastDate
      ? firstDate === lastDate
        ? firstDate
        : `${firstDate} &ndash; ${lastDate}`
      : undefined;

  return { weeks: rows.length, spanLabel, jodis, redCount };
}

export interface SanitizedChartResult {
  html: string;
  hasMoreArchive: boolean;
  totalRows: number;
  shownRows: number;
  daysCount: number;
  isFull: boolean;
}

/**
 * Extracts exact chart rows & column structure (5-day, 6-day, or 7-day), fixes
 * misaligned upstream <thead> headers when tbody has more days (e.g. Sun missing in header),
 * and serves either recent ~4 years or complete full archive cleanly.
 */
export function sanitizeChartTableHtml(
  rawHtml: string,
  type: 'jodi' | 'panel',
  full: boolean
): SanitizedChartResult | null {
  const lowerHtml = rawHtml.toLowerCase();
  let tableIdx = lowerHtml.indexOf('chart-table');
  if (tableIdx === -1) tableIdx = lowerHtml.indexOf('panel-chart');
  let tableStart = tableIdx !== -1 ? lowerHtml.lastIndexOf('<table', tableIdx) : lowerHtml.indexOf('<table');
  if (tableStart === -1) tableStart = lowerHtml.indexOf('<table');
  if (tableStart === -1) return null;

  const tableEnd = lowerHtml.indexOf('</table>', tableStart);
  const rawTable = tableEnd !== -1 ? rawHtml.slice(tableStart, tableEnd + 8) : rawHtml.slice(tableStart);
  const lowerTable = tableEnd !== -1 ? lowerHtml.slice(tableStart, tableEnd + 8) : lowerHtml.slice(tableStart);
  const hasUpstreamFullBtn = lowerHtml.indexOf('full_chart') !== -1;

  const theadStart = lowerTable.indexOf('<thead');
  const theadEnd = theadStart !== -1 ? lowerTable.indexOf('</thead>', theadStart) : -1;
  const theadRaw = theadStart !== -1 && theadEnd !== -1 ? rawTable.slice(theadStart, theadEnd + 8) : '';

  const bodySliceStart = theadEnd !== -1 ? theadEnd + 8 : 0;
  const tbodyRaw = rawTable.slice(bodySliceStart);
  const lowerTbody = lowerTable.slice(bodySliceStart);

  const { totalRows, slicedRows: targetSlices } = extractRawTableRows(
    tbodyRaw,
    lowerTbody,
    Boolean(theadRaw),
    full ? undefined : LONG_CHART_RECENT_ROWS
  );
  if (totalRows === 0) return null;

  const hasMoreArchive = hasUpstreamFullBtn || (!full && totalRows > LONG_CHART_RECENT_ROWS + 20);
  const cleanedRows = targetSlices.map(cleanRowMarkup).filter((r) => r.tdCount > 0);
  if (cleanedRows.length === 0) return null;

  let maxTds = 0;
  const sampleStart = Math.max(0, cleanedRows.length - 25);
  for (let i = sampleStart; i < cleanedRows.length; i++) {
    if (!cleanedRows[i].hasColspan && cleanedRows[i].tdCount > maxTds) {
      maxTds = cleanedRows[i].tdCount;
    }
  }
  if (maxTds === 0) {
    for (let i = 0; i < Math.min(cleanedRows.length, 25); i++) {
      if (cleanedRows[i].tdCount > maxTds) maxTds = cleanedRows[i].tdCount;
    }
  }

  // Parse individual <tr> rows inside <thead> so a banner/title row (e.g. "Kalyan Panel Chart – Complete Historical Records")
  // never inflates daysCount or merges into the day header columns.
  const theadRows = theadRaw ? theadRaw.match(/<tr\b[\s\S]*?<\/tr>/gi) || [theadRaw] : [];
  let bestHeaderThCount = 0;
  for (const tr of theadRows) {
    const cnt = (tr.match(/<th\b/gi) || []).length;
    if (cnt > bestHeaderThCount) bestHeaderThCount = cnt;
  }
  const headerDaysCount = type === 'panel' ? bestHeaderThCount - 1 : bestHeaderThCount;
  const validHeaderDays = headerDaysCount >= 5 && headerDaysCount <= 7 ? headerDaysCount : 0;

  let bodyDaysCount = type === 'panel' ? Math.round((maxTds - 1) / 3) : maxTds;
  if (bodyDaysCount < 5 || bodyDaysCount > 7) {
    bodyDaysCount = validHeaderDays || 6;
  }
  // Trust tbody cell count so a broken upstream <thead> cannot add phantom columns.
  const daysCount = Math.max(5, Math.min(7, bodyDaysCount));

  const expectedColCount = type === 'panel' ? 1 + daysCount * 3 : daysCount;
  const rowsToRender = cleanedRows.map((cr) => {
    if (!cr.hasColspan && cr.tdCount < expectedColCount) {
      const missing = expectedColCount - cr.tdCount;
      return cr.html.slice(0, -5) + '<td></td>'.repeat(missing) + '</tr>';
    }
    return cr.html;
  });

  // Always emit a clean normalized <thead> matching <colgroup> and body daysCount.
  const cleanThead = buildNormalizedThead(type, daysCount);
  const colgroupHtml = buildNormalizedColgroup(type, daysCount);

  const shownRows = rowsToRender.length;
  const statsHtml = formatChartStatsBar(extractStatsFromRows(rowsToRender, type, daysCount));
  const tableHtml = `${statsHtml}<table class="native-chart-table native-chart--${type} native-chart--${daysCount}d" data-days="${daysCount}" data-has-more="${hasMoreArchive ? '1' : '0'}" data-is-full="${full ? '1' : '0'}" data-total-rows="${totalRows}" data-shown-rows="${shownRows}">${colgroupHtml}${cleanThead}<tbody>${rowsToRender.join('')}</tbody></table>`;

  return {
    html: tableHtml,
    hasMoreArchive,
    totalRows,
    shownRows,
    daysCount,
    isFull: full,
  };
}

async function fetchChartFromOrigins(
  origins: string[],
  type: 'jodi' | 'panel',
  chartSlug: string,
  full: boolean
): Promise<SanitizedChartResult | null> {
  const pathPrefix = type === 'jodi' ? 'jodi-chart-record' : 'panel-chart-record';
  const query = full ? '?full_chart' : '';

  for (const base of origins) {
    const cleanBase = base.replace(/\/+$/, '');
    const targetUrl = `${cleanBase}/${pathPrefix}/${chartSlug}.php${query}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), CHART_TIMEOUT_MS);

    try {
      const res = await fetch(targetUrl, {
        method: 'GET',
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; SattaMatkaResult/1.0)',
          Accept: 'text/html,application/xhtml+xml',
        },
        signal: controller.signal,
        cf: { cacheTtl: 0, cacheEverything: false },
      } as RequestInit);

      if (!res.ok) continue;
      const html = await res.text();
      const cleaned = sanitizeChartTableHtml(html, type, full);
      if (cleaned) return cleaned;
    } catch {
      // Fall back to next configured origin
    } finally {
      clearTimeout(timer);
    }
  }

  return null;
}

export async function getNativeChartHtml(
  origin: string,
  env: LiveResultsEnv,
  type: 'jodi' | 'panel',
  chartSlug: string,
  full = false,
  waitUntil?: (p: Promise<unknown>) => void,
  maxWaitMs?: number
): Promise<ChartResponse> {
  if (!/^[a-z0-9-]+$/.test(chartSlug)) {
    return {
      html: '',
      cached: false,
      available: false,
      hasMoreArchive: false,
      isFull: full,
      totalRows: 0,
      shownRows: 0,
      daysCount: 6,
    };
  }

  const modeKey = full ? 'full' : 'recent';
  const cache = getCacheApi();
  const primaryKey = new Request(`${origin}/__internal/chart-${type}-${chartSlug}-${modeKey}-v8.json`, {
    method: 'GET',
  });
  const fallbackKey = new Request(`${origin}/__internal/chart-${type}-${chartSlug}-${modeKey}-fb-v8.json`, {
    method: 'GET',
  });

  if (cache) {
    try {
      const hit = await cache.match(primaryKey);
      if (hit) {
        const data = (await hit.json()) as SanitizedChartResult;
        return { ...data, cached: true, available: Boolean(data.html) };
      }
    } catch {
      // Cache miss or invalid entry
    }
  }

  let fallbackData: SanitizedChartResult | null = null;
  if (cache) {
    try {
      const fb = await cache.match(fallbackKey);
      if (fb) fallbackData = (await fb.json()) as SanitizedChartResult;
    } catch {
      fallbackData = null;
    }
  }

  const flightKey = `${type}:${chartSlug}:${modeKey}`;
  let inflight = inflightCharts.get(flightKey);
  if (!inflight) {
    const origins = resolveChartOrigins(env);
    inflight = (async (): Promise<ChartResponse> => {
      const parsed = await fetchChartFromOrigins(origins, type, chartSlug, full);
      if (parsed) {
        if (cache) {
          const jsonStr = JSON.stringify(parsed);
          const putPrimary = cache.put(
            primaryKey,
            new Response(jsonStr, {
              headers: {
                'Content-Type': 'application/json; charset=utf-8',
                'Cache-Control': `public, max-age=${CHART_TTL_SECONDS}`,
              },
            })
          );
          const putFallback = cache.put(
            fallbackKey,
            new Response(jsonStr, {
              headers: {
                'Content-Type': 'application/json; charset=utf-8',
                'Cache-Control': `public, max-age=${CHART_FALLBACK_SECONDS}`,
              },
            })
          );
          if (waitUntil) {
            waitUntil(putPrimary);
            waitUntil(putFallback);
          }
        }
        return { ...parsed, cached: false, available: true };
      }
      if (fallbackData) {
        return { ...fallbackData, cached: true, available: true };
      }
      return {
        html: '',
        cached: false,
        available: false,
        hasMoreArchive: false,
        isFull: full,
        totalRows: 0,
        shownRows: 0,
        daysCount: 6,
      };
    })().finally(() => {
      inflightCharts.delete(flightKey);
    });
    inflightCharts.set(flightKey, inflight);
  }

  if (maxWaitMs && maxWaitMs > 0) {
    if (waitUntil) waitUntil(inflight);
    // Non-blocking SWR: when a valid cached fallback exists, serve it immediately
    // while refreshing in the background so cold-cache chart requests never stall TTFB.
    if (fallbackData) {
      return { ...fallbackData, cached: true, available: true };
    }
    const winner = await Promise.race<ChartResponse | 'timeout'>([
      inflight,
      new Promise<'timeout'>((resolve) => setTimeout(() => resolve('timeout'), maxWaitMs)),
    ]);
    if (winner === 'timeout') {
      return {
        html: '',
        cached: false,
        available: false,
        hasMoreArchive: false,
        isFull: full,
        totalRows: 0,
        shownRows: 0,
        daysCount: 6,
      };
    }
    return winner;
  }

  return await inflight;
}

export async function handleChartApiRequest(
  request: Request,
  env: LiveResultsEnv,
  waitUntil?: (p: Promise<unknown>) => void
): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method not allowed', { status: 405 });
  }

  const url = new URL(request.url);
  const typeParam = url.searchParams.get('type');
  const slugParam = (url.searchParams.get('slug') || '').trim().toLowerCase();
  const full = url.searchParams.get('full') === '1';

  if ((typeParam !== 'jodi' && typeParam !== 'panel') || !/^[a-z0-9-]+$/.test(slugParam)) {
    return new Response('<p class="chart-empty">Chart record unavailable.</p>', {
      status: 400,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      },
    });
  }

  const result = await getNativeChartHtml(url.origin, env, typeParam, slugParam, full, waitUntil);
  const body = result.available
    ? result.html
    : '<p class="chart-empty">Historical chart record is updating. Please check again shortly.</p>';

  return new Response(request.method === 'HEAD' ? null : body, {
    status: result.available ? 200 : 503,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      'CDN-Cache-Control': 'no-store',
      'X-Chart-Days': String(result.daysCount),
      'X-Chart-Has-More': result.hasMoreArchive ? '1' : '0',
      'X-Chart-Full': result.isFull ? '1' : '0',
    },
  });
}
