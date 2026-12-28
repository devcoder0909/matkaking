import type { LiveResultsEnv } from './results-service.ts';
import { formatChartStatsBar, isDoubleOrCutJodi, type ChartResponse } from './chart-service.ts';

export interface ManualMarketConfig {
  slug: string;
  name: string;
  openTimeDisplay: string;
  closeTimeDisplay: string;
  tradingDays: string;
  open: string;
  jodi: string;
  close: string;
  status: 'waiting' | 'live' | 'closed';
  lotteryNumber?: string;
  lotteryTimeDisplay?: string;
  lotteryDate?: string;
  lotteryStatus?: 'waiting' | 'declared';
  updatedAt: string;
}

export interface ManualTableRow {
  id: string;
  date: string; // YYYY-MM-DD
  open: string;
  jodi: string;
  close: string;
  updatedAt: string;
}

export interface ManualMarketEnv extends LiveResultsEnv {
  MANUAL_ADMIN_PIN?: string;
}

const DEFAULT_MH13: ManualMarketConfig = {
  slug: 'mh13-main-bazar',
  name: 'MH13 MAIN BAZAR',
  openTimeDisplay: '04:00 PM',
  closeTimeDisplay: '06:00 PM',
  tradingDays: 'Monday – Sunday (7 Days)',
  open: '***',
  jodi: '**',
  close: '***',
  status: 'waiting',
  lotteryNumber: '***',
  lotteryTimeDisplay: '08:00 PM',
  lotteryDate: '',
  lotteryStatus: 'waiting',
  updatedAt: new Date().toISOString(),
};

function configKey(slug: string): string {
  return `manual:market:${slug}`;
}

function tableKey(slug: string): string {
  return `manual:table:${slug}`;
}

function pinKey(slug: string): string {
  return `manual:pin:${slug}`;
}

function backupKey(slug: string): string {
  return `manual:backup:${slug}`;
}

export interface ManualBackupPayload {
  version: 1;
  slug: string;
  exportedAt: string;
  config: ManualMarketConfig;
  table: ManualTableRow[];
}

export function getTodayIST(): string {
  const now = new Date();
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

async function getExpectedAdminPin(env: ManualMarketEnv, slug = 'mh13-main-bazar'): Promise<string> {
  const kv = env.TELEGRAM_STATE_KV;
  if (kv) {
    const raw = await kv.get(pinKey(slug));
    if (typeof raw === 'string' && raw) {
      try {
        const parsed = JSON.parse(raw) as { pin?: string };
        if (parsed.pin && /^\d{4}$/.test(parsed.pin)) {
          return parsed.pin;
        }
      } catch {
        if (/^\d{4}$/.test(raw.trim())) return raw.trim();
      }
    }
  }
  return (env.MANUAL_ADMIN_PIN || '1313').trim();
}

export async function verifyAdminPin(
  request: Request,
  env: ManualMarketEnv,
  slug = 'mh13-main-bazar'
): Promise<boolean> {
  const expected = await getExpectedAdminPin(env, slug);
  const headerPin = request.headers.get('X-Admin-Pin')?.trim();
  return Boolean(headerPin && headerPin === expected);
}

export async function changeAdminPin(
  env: ManualMarketEnv,
  slug: string,
  currentPin: unknown,
  newPin: unknown
): Promise<void> {
  const expected = await getExpectedAdminPin(env, slug);
  const cur = String(currentPin ?? '').trim();
  const next = String(newPin ?? '').trim();
  if (cur !== expected) {
    throw new Error('Current 4-digit PIN is incorrect');
  }
  if (!/^\d{4}$/.test(next)) {
    throw new Error('New PIN must be exactly 4 digits (0-9)');
  }
  if (!env.TELEGRAM_STATE_KV) {
    throw new Error('KV storage is not configured');
  }
  await env.TELEGRAM_STATE_KV.put(
    pinKey(slug),
    JSON.stringify({ pin: next, updatedAt: new Date().toISOString() })
  );
}

async function saveAutoBackup(
  env: ManualMarketEnv,
  slug: string,
  snapshot: { config: ManualMarketConfig; table: ManualTableRow[] }
): Promise<void> {
  if (!env.TELEGRAM_STATE_KV) return;
  const payload: ManualBackupPayload = {
    version: 1,
    slug,
    exportedAt: new Date().toISOString(),
    config: snapshot.config,
    table: snapshot.table,
  };
  await env.TELEGRAM_STATE_KV.put(backupKey(slug), JSON.stringify(payload));
}

export async function getManualBackup(
  env: ManualMarketEnv,
  slug = 'mh13-main-bazar'
): Promise<ManualBackupPayload> {
  const current = await getManualMarket(env, slug);
  return {
    version: 1,
    slug,
    exportedAt: new Date().toISOString(),
    config: current.config,
    table: current.table,
  };
}

export async function restoreManualBackup(
  env: ManualMarketEnv,
  slug: string,
  input: { fromLastBackup?: boolean; config?: Partial<ManualMarketConfig>; table?: unknown }
): Promise<{ config: ManualMarketConfig; table: ManualTableRow[] }> {
  const kv = env.TELEGRAM_STATE_KV;
  const current = await getManualMarket(env, slug);

  let srcConfig: Partial<ManualMarketConfig> | undefined = input.config;
  let srcTable: unknown = input.table;

  if (input.fromLastBackup) {
    if (!kv) throw new Error('KV storage is not configured');
    const raw = await kv.get(backupKey(slug));
    if (typeof raw !== 'string' || !raw) {
      throw new Error('No auto-backup found yet');
    }
    const parsed = JSON.parse(raw) as ManualBackupPayload;
    srcConfig = parsed.config;
    srcTable = parsed.table;
  }

  if (!Array.isArray(srcTable)) {
    throw new Error('Backup file must contain a valid table array');
  }

  const now = new Date().toISOString();
  const validatedTable: ManualTableRow[] = [];
  const seenDates = new Set<string>();
  for (const rawRow of srcTable) {
    if (!rawRow || typeof rawRow !== 'object') continue;
    const r = rawRow as Record<string, unknown>;
    const date = String(r.date ?? '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || seenDates.has(date)) continue;
    const open = normalizeOpenClose(r.open);
    const jodi = normalizeJodi(r.jodi);
    const close = normalizeOpenClose(r.close);
    if (!open || !jodi || !close) continue;
    seenDates.add(date);
    validatedTable.push({
      id: typeof r.id === 'string' && r.id ? r.id : `${date}-${Date.now()}-${validatedTable.length}`,
      date,
      open,
      jodi,
      close,
      updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : now,
    });
  }
  validatedTable.sort((a, b) => b.date.localeCompare(a.date));

  const nextStatus =
    srcConfig?.status && VALID_STATUSES.has(srcConfig.status)
      ? srcConfig.status
      : current.config.status;
  const restoredLotteryNum =
    normalizeLotteryNumber(srcConfig?.lotteryNumber ?? current.config.lotteryNumber ?? '***') || '***';
  const restoredLotteryStatus =
    restoredLotteryNum === '***'
      ? 'waiting'
      : srcConfig?.lotteryStatus && VALID_LOTTERY_STATUSES.has(srcConfig.lotteryStatus)
      ? srcConfig.lotteryStatus
      : current.config.lotteryStatus || 'waiting';
  const nextConfig: ManualMarketConfig = {
    ...current.config,
    name: slug === 'mh13-main-bazar' ? 'MH13 MAIN BAZAR' : current.config.name,
    openTimeDisplay: srcConfig?.openTimeDisplay?.trim() || current.config.openTimeDisplay,
    closeTimeDisplay: srcConfig?.closeTimeDisplay?.trim() || current.config.closeTimeDisplay,
    tradingDays: srcConfig?.tradingDays?.trim() || current.config.tradingDays,
    open: normalizeOpenClose(srcConfig?.open ?? current.config.open) || '***',
    jodi: normalizeJodi(srcConfig?.jodi ?? current.config.jodi) || '**',
    close: normalizeOpenClose(srcConfig?.close ?? current.config.close) || '***',
    status: nextStatus,
    lotteryNumber: restoredLotteryNum,
    lotteryTimeDisplay: srcConfig?.lotteryTimeDisplay?.trim() || current.config.lotteryTimeDisplay || '08:00 PM',
    lotteryDate: srcConfig?.lotteryDate?.trim() ?? current.config.lotteryDate ?? '',
    lotteryStatus: restoredLotteryStatus,
    updatedAt: now,
  };

  if (kv) {
    await saveAutoBackup(env, slug, current);
    await Promise.all([
      kv.put(configKey(slug), JSON.stringify(nextConfig)),
      kv.put(tableKey(slug), JSON.stringify(validatedTable)),
    ]);
  }

  return { config: nextConfig, table: validatedTable };
}

function deriveStatusFromResult(
  open: string,
  close: string,
  fallback: ManualMarketConfig['status'] = 'waiting'
): ManualMarketConfig['status'] {
  const hasOpen = /^\d{3}$/.test(open);
  const hasClose = /^\d{3}$/.test(close);
  if (hasOpen && hasClose) return 'closed';
  if (hasOpen) return 'live';
  return fallback;
}

function isEmptyResult(r: { open: string; jodi: string; close: string }): boolean {
  return r.open === '***' && r.jodi === '**' && r.close === '***';
}

function dedupeAndSortTable(rows: ManualTableRow[]): ManualTableRow[] {
  const byDate = new Map<string, ManualTableRow>();
  for (const r of rows) {
    if (!r || !/^\d{4}-\d{2}-\d{2}$/.test(r.date)) continue;
    const prev = byDate.get(r.date);
    if (!prev || (r.updatedAt || '') >= (prev.updatedAt || '')) {
      byDate.set(r.date, r);
    }
  }
  return Array.from(byDate.values()).sort((a, b) => b.date.localeCompare(a.date));
}

function syncConfigWithLatestRow(
  config: ManualMarketConfig,
  table: ManualTableRow[],
  now: string
): ManualMarketConfig {
  const latest = table.find((r) => !isEmptyResult(r));
  if (!latest) {
    return { ...config, open: '***', jodi: '**', close: '***', status: 'waiting', updatedAt: now };
  }
  return {
    ...config,
    open: latest.open,
    jodi: latest.jodi,
    close: latest.close,
    status: deriveStatusFromResult(latest.open, latest.close, config.status),
    updatedAt: now,
  };
}

export async function getManualMarket(
  env: ManualMarketEnv,
  slug = 'mh13-main-bazar'
): Promise<{ config: ManualMarketConfig; table: ManualTableRow[] }> {
  const kv = env.TELEGRAM_STATE_KV;
  if (!kv) {
    return { config: { ...DEFAULT_MH13, slug }, table: [] };
  }

  const [rawConfig, rawTable] = await Promise.all([
    kv.get(configKey(slug)),
    kv.get(tableKey(slug)),
  ]);

  let config: ManualMarketConfig = { ...DEFAULT_MH13, slug };
  if (typeof rawConfig === 'string' && rawConfig) {
    try {
      config = { ...config, ...JSON.parse(rawConfig) };
      if (config.slug === 'mh13-main-bazar') {
        config.name = 'MH13 MAIN BAZAR';
      }
    } catch {
      // fallback to default
    }
  }

  let table: ManualTableRow[] = [];
  if (typeof rawTable === 'string' && rawTable) {
    try {
      const parsed = JSON.parse(rawTable);
      if (Array.isArray(parsed)) table = dedupeAndSortTable(parsed);
    } catch {
      // fallback to empty
    }
  }

  // Keep declared result visible on homepage, market, jodi, and panel pages until updated or deleted.
  if (isEmptyResult(config) && table.length > 0) {
    const latest = table.find((r) => !isEmptyResult(r));
    if (latest) {
      config = {
        ...config,
        open: latest.open,
        jodi: latest.jodi,
        close: latest.close,
        status: deriveStatusFromResult(latest.open, latest.close, 'closed'),
      };
    }
  }

  return { config, table };
}

const VALID_STATUSES = new Set<ManualMarketConfig['status']>(['waiting', 'live', 'closed']);
const VALID_LOTTERY_STATUSES = new Set<NonNullable<ManualMarketConfig['lotteryStatus']>>([
  'waiting',
  'declared',
]);

export function normalizeOpenClose(val: unknown): string | null {
  const s = String(val ?? '').trim();
  if (s === '' || s === '***') return '***';
  if (/^\d{3}$/.test(s)) return s;
  return null;
}

export function normalizeLotteryNumber(val: unknown): string | null {
  return normalizeOpenClose(val);
}

export function normalizeJodi(val: unknown): string | null {
  const s = String(val ?? '').trim();
  if (s === '' || s === '**') return '**';
  if (/^\d\*$/.test(s) || /^\d{2}$/.test(s)) return s;
  return null;
}

export function calcAnk(panna: string): string | null {
  if (!/^\d{3}$/.test(panna)) return null;
  const sum = Number(panna[0]) + Number(panna[1]) + Number(panna[2]);
  return String(sum % 10);
}

export async function updateManualMarket(
  env: ManualMarketEnv,
  slug: string,
  payload: Partial<ManualMarketConfig> & {
    saveToTable?: boolean;
    updateLive?: boolean;
    date?: string;
  }
): Promise<{ config: ManualMarketConfig; table: ManualTableRow[] }> {
  const kv = env.TELEGRAM_STATE_KV;
  const current = await getManualMarket(env, slug);
  const now = new Date().toISOString();
  const todayIST = getTodayIST();

  const targetDate = payload.date?.trim() || todayIST;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) {
    throw new Error('Date must be YYYY-MM-DD');
  }

  let openVal = current.config.open;
  let jodiVal = current.config.jodi;
  let closeVal = current.config.close;
  const hasResultInput =
    payload.open !== undefined || payload.jodi !== undefined || payload.close !== undefined;

  if (payload.open !== undefined) {
    const n = normalizeOpenClose(payload.open);
    if (!n) throw new Error('Open must be 3 digits (e.g. 989) or ***');
    openVal = n;
  }
  if (payload.jodi !== undefined) {
    const n = normalizeJodi(payload.jodi);
    if (!n) throw new Error('Jodi must be 2 digits (e.g. 60), 1 digit + * (e.g. 6*), or **');
    jodiVal = n;
  }
  if (payload.close !== undefined) {
    const n = normalizeOpenClose(payload.close);
    if (!n) throw new Error('Close must be 3 digits (e.g. 888) or ***');
    closeVal = n;
  }

  const nextStatus: ManualMarketConfig['status'] =
    payload.status && VALID_STATUSES.has(payload.status)
      ? payload.status
      : current.config.status;

  let nextLotteryNumber = current.config.lotteryNumber || '***';
  let nextLotteryTime = current.config.lotteryTimeDisplay || '08:00 PM';
  let nextLotteryDate = current.config.lotteryDate || '';
  let nextLotteryStatus: NonNullable<ManualMarketConfig['lotteryStatus']> =
    current.config.lotteryStatus && VALID_LOTTERY_STATUSES.has(current.config.lotteryStatus)
      ? current.config.lotteryStatus
      : 'waiting';

  if (payload.lotteryNumber !== undefined) {
    const ln = normalizeLotteryNumber(payload.lotteryNumber);
    if (!ln) throw new Error('Lottery number must be 3 digits (000–999) or ***');
    nextLotteryNumber = ln;
  }
  if (payload.lotteryTimeDisplay !== undefined) {
    nextLotteryTime = payload.lotteryTimeDisplay.trim() || '08:00 PM';
  }
  if (payload.lotteryDate !== undefined) {
    const ld = payload.lotteryDate.trim();
    if (ld !== '' && !/^\d{4}-\d{2}-\d{2}$/.test(ld)) {
      throw new Error('Lottery date must be YYYY-MM-DD');
    }
    nextLotteryDate = ld;
  }
  if (payload.lotteryStatus !== undefined && VALID_LOTTERY_STATUSES.has(payload.lotteryStatus)) {
    nextLotteryStatus = payload.lotteryStatus;
  }
  // Never keep status 'declared' without a 3-digit lottery number
  if (nextLotteryNumber === '***') {
    nextLotteryStatus = 'waiting';
  }

  let nextTable = dedupeAndSortTable(current.table);
  let nextConfig: ManualMarketConfig = {
    ...current.config,
    openTimeDisplay: payload.openTimeDisplay?.trim() || current.config.openTimeDisplay,
    closeTimeDisplay: payload.closeTimeDisplay?.trim() || current.config.closeTimeDisplay,
    tradingDays: payload.tradingDays?.trim() || current.config.tradingDays,
    lotteryNumber: nextLotteryNumber,
    lotteryTimeDisplay: nextLotteryTime,
    lotteryDate: nextLotteryDate,
    lotteryStatus: nextLotteryStatus,
    updatedAt: now,
  };

  if (payload.saveToTable !== false && hasResultInput) {
    const existingIdx = nextTable.findIndex((r) => r.date === targetDate);
    const row: ManualTableRow = {
      id: existingIdx >= 0 ? nextTable[existingIdx].id : `${targetDate}-${Date.now()}`,
      date: targetDate,
      open: openVal,
      jodi: jodiVal,
      close: closeVal,
      updatedAt: now,
    };
    if (existingIdx >= 0) {
      nextTable[existingIdx] = row;
    } else {
      nextTable.unshift(row);
    }
    nextTable = dedupeAndSortTable(nextTable);
    // Single source of truth: always show the latest declared row from the table on all pages.
    nextConfig = syncConfigWithLatestRow(nextConfig, nextTable, now);
    if (payload.status && VALID_STATUSES.has(payload.status) && targetDate === nextTable[0]?.date) {
      nextConfig.status = payload.status;
    }
  } else if (payload.updateLive !== false && (hasResultInput || payload.status !== undefined)) {
    nextConfig = {
      ...nextConfig,
      open: hasResultInput ? openVal : nextConfig.open,
      jodi: hasResultInput ? jodiVal : nextConfig.jodi,
      close: hasResultInput ? closeVal : nextConfig.close,
      status: payload.status && VALID_STATUSES.has(payload.status) ? payload.status : nextConfig.status,
      updatedAt: now,
    };
  }

  if (kv) {
    await saveAutoBackup(env, slug, current);
    await Promise.all([
      kv.put(configKey(slug), JSON.stringify(nextConfig)),
      kv.put(tableKey(slug), JSON.stringify(nextTable)),
    ]);
  }

  return { config: nextConfig, table: nextTable };
}

export async function mutateManualTable(
  env: ManualMarketEnv,
  slug: string,
  action: 'add' | 'edit' | 'delete',
  rowInput: { id?: string; date?: string; open?: string; jodi?: string; close?: string }
): Promise<{ config: ManualMarketConfig; table: ManualTableRow[] }> {
  const kv = env.TELEGRAM_STATE_KV;
  const current = await getManualMarket(env, slug);
  const { config, table } = current;
  let nextTable = dedupeAndSortTable(table);
  let nextConfig = { ...config };
  const now = new Date().toISOString();
  const todayIST = getTodayIST();

  if (action === 'delete' && rowInput.id) {
    nextTable = nextTable.filter((r) => r.id !== rowInput.id);
  } else if (action === 'edit' && rowInput.id) {
    const idx = nextTable.findIndex((r) => r.id === rowInput.id);
    if (idx < 0) throw new Error('Row not found');
    const date = rowInput.date?.trim() || nextTable[idx].date;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Date must be YYYY-MM-DD');
    const open = normalizeOpenClose(rowInput.open ?? nextTable[idx].open);
    const jodi = normalizeJodi(rowInput.jodi ?? nextTable[idx].jodi);
    const close = normalizeOpenClose(rowInput.close ?? nextTable[idx].close);
    if (!open) throw new Error('Open must be 3 digits (e.g. 989) or ***');
    if (!jodi) throw new Error('Jodi must be 2 digits (e.g. 60), 1 digit + * (e.g. 6*), or **');
    if (!close) throw new Error('Close must be 3 digits (e.g. 888) or ***');

    // Prevent duplicate date rows if edited date matches another existing row
    const editedRow: ManualTableRow = { ...nextTable[idx], date, open, jodi, close, updatedAt: now };
    nextTable = nextTable.filter((r, i) => i !== idx && r.date !== date);
    nextTable.unshift(editedRow);
  } else if (action === 'add') {
    const date = rowInput.date?.trim() || todayIST;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Date must be YYYY-MM-DD');
    const open = normalizeOpenClose(rowInput.open);
    const jodi = normalizeJodi(rowInput.jodi);
    const close = normalizeOpenClose(rowInput.close);
    if (!open || !jodi || !close) {
      throw new Error('Invalid Open/Jodi/Close format');
    }
    const existingIdx = nextTable.findIndex((r) => r.date === date);
    const row: ManualTableRow = {
      id: existingIdx >= 0 ? nextTable[existingIdx].id : `${date}-${Date.now()}`,
      date,
      open,
      jodi,
      close,
      updatedAt: now,
    };
    nextTable = nextTable.filter((r) => r.date !== date);
    nextTable.unshift(row);
  } else {
    throw new Error('Invalid table action');
  }

  nextTable = dedupeAndSortTable(nextTable);
  // Single source of truth: keep live card synced to latest declared row across all pages.
  nextConfig = syncConfigWithLatestRow(nextConfig, nextTable, now);

  if (kv) {
    await saveAutoBackup(env, slug, current);
    await Promise.all([
      kv.put(configKey(slug), JSON.stringify(nextConfig)),
      kv.put(tableKey(slug), JSON.stringify(nextTable)),
    ]);
  }

  return { config: nextConfig, table: nextTable };
}

function escapeCell(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isRedJodi(jodi: string): boolean {
  if (!/^\d{2}$/.test(jodi)) return false;
  const a = Number(jodi[0]);
  const b = Number(jodi[1]);
  return a === b || Math.abs(a - b) === 5;
}

function formatVerticalPanna(panna: string): string {
  const clean = (panna || '***').trim() || '***';
  return clean.split('').map(escapeCell).join('<br>');
}

function getMondayKey(dateStr: string): string | null {
  const m = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  const day = d.getUTCDay(); // 0=Sun..6=Sat
  const diffToMonday = day === 0 ? -6 : 1 - day;
  d.setUTCDate(d.getUTCDate() + diffToMonday);
  return d.toISOString().slice(0, 10);
}

function getDayIndexMon0(dateStr: string): number {
  const m = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return 0;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  const day = d.getUTCDay();
  return day === 0 ? 6 : day - 1;
}

function formatDateDMY(isoDate: string): string {
  const m = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return escapeCell(isoDate);
  return `${m[3]}/${m[2]}/${m[1]}`;
}

function addDaysISO(isoDate: string, days: number): string {
  const m = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return isoDate;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + days));
  return d.toISOString().slice(0, 10);
}

/**
 * Generates native-chart-table HTML matching chart-service.ts exactly
 * so manual market Jodi & Panel charts share the universal site styling.
 */
export function buildManualChartResponse(
  type: 'jodi' | 'panel',
  table: ManualTableRow[]
): ChartResponse {
  const daysCount = 7;
  const colgroupHtml =
    type === 'jodi'
      ? `<colgroup>${`<col style="width:${(100 / daysCount).toFixed(2)}%">`.repeat(daysCount)}</colgroup>`
      : `<colgroup><col style="width:14%">${'<col style="width:3.19%"><col style="width:5.89%"><col style="width:3.19%">'.repeat(daysCount)}</colgroup>`;
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const theadHtml =
    type === 'panel'
      ? `<thead><tr><th>Date</th>${days.map((d) => `<th colspan="3">${d}</th>`).join('')}</tr></thead>`
      : `<thead><tr>${days.map((d) => `<th>${d}</th>`).join('')}</tr></thead>`;

  const weeks = new Map<string, (ManualTableRow | null)[]>();
  for (const row of table) {
    const monKey = getMondayKey(row.date);
    if (!monKey) continue;
    let slots = weeks.get(monKey);
    if (!slots) {
      slots = new Array<ManualTableRow | null>(daysCount).fill(null);
      weeks.set(monKey, slots);
    }
    const idx = getDayIndexMon0(row.date);
    if (idx >= 0 && idx < daysCount) {
      slots[idx] = row;
    }
  }

  const sortedWeekKeys = Array.from(weeks.keys()).sort((a, b) => a.localeCompare(b));
  const bodyRows: string[] = [];

  if (sortedWeekKeys.length === 0) {
    const colspan = type === 'panel' ? 1 + daysCount * 3 : daysCount;
    bodyRows.push(
      `<tr><td colspan="${colspan}" style="padding:18px;font-size:13px;font-weight:500;color:var(--muted);">No records saved yet. Results updated in admin appear here automatically.</td></tr>`
    );
  } else {
    for (const monKey of sortedWeekKeys) {
      const slots = weeks.get(monKey)!;
      if (type === 'jodi') {
        const cells = slots
          .map((r) => {
            if (!r) return '<td></td>';
            const cls = isRedJodi(r.jodi) ? ' class="r"' : '';
            return `<td${cls}>${escapeCell(r.jodi || '**')}</td>`;
          })
          .join('');
        bodyRows.push(`<tr>${cells}</tr>`);
      } else {
        const sunKey = addDaysISO(monKey, 6);
        const dateCell = `<td>${formatDateDMY(monKey)}<br>to<br>${formatDateDMY(sunKey)}</td>`;
        const cells = slots
          .map((r) => {
            if (!r) return '<td></td><td></td><td></td>';
            const cls = isRedJodi(r.jodi) ? ' class="r"' : '';
            return `<td${cls}>${formatVerticalPanna(r.open)}</td><td${cls}>${escapeCell(r.jodi || '**')}</td><td${cls}>${formatVerticalPanna(r.close)}</td>`;
          })
          .join('');
        bodyRows.push(`<tr>${dateCell}${cells}</tr>`);
      }
    }
  }

  const totalRows = sortedWeekKeys.length;
  const validRows = [...table]
    .filter((r) => /^\d{2}$/.test(r.jodi || ''))
    .sort((a, b) => a.date.localeCompare(b.date));
  const spanLabel =
    validRows.length > 0
      ? validRows[0].date === validRows[validRows.length - 1].date
        ? formatDateDMY(validRows[0].date)
        : `${formatDateDMY(validRows[0].date)} &ndash; ${formatDateDMY(validRows[validRows.length - 1].date)}`
      : undefined;
  const statsHtml =
    totalRows > 0
      ? formatChartStatsBar({
          weeks: totalRows,
          spanLabel,
          jodis: validRows.map((r) => r.jodi),
          redCount: validRows.filter((r) => isDoubleOrCutJodi(r.jodi)).length,
        })
      : '';
  const tableHtml = `${statsHtml}<table class="native-chart-table native-chart--${type} native-chart--${daysCount}d" data-days="${daysCount}" data-has-more="0" data-is-full="0" data-total-rows="${totalRows}" data-shown-rows="${totalRows}">${colgroupHtml}${theadHtml}<tbody>${bodyRows.join('')}</tbody></table>`;

  return {
    html: tableHtml,
    cached: false,
    available: true,
    hasMoreArchive: false,
    isFull: false,
    totalRows,
    shownRows: totalRows,
    daysCount,
  };
}
