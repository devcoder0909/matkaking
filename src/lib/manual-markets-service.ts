import type { LiveResultsEnv } from './results-service.ts';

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
  name: 'MH13-MAIN-BAZAR',
  openTimeDisplay: '04:00 PM',
  closeTimeDisplay: '06:00 PM',
  tradingDays: 'Monday – Sunday (7 Days)',
  open: '***',
  jodi: '**',
  close: '***',
  status: 'waiting',
  updatedAt: new Date().toISOString(),
};

function configKey(slug: string): string {
  return `manual:market:${slug}`;
}

function tableKey(slug: string): string {
  return `manual:table:${slug}`;
}

export function getTodayIST(): string {
  const now = new Date();
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

export function verifyAdminPin(request: Request, env: ManualMarketEnv): boolean {
  const expected = (env.MANUAL_ADMIN_PIN || '1313').trim();
  const headerPin = request.headers.get('X-Admin-Pin')?.trim();
  if (headerPin && headerPin === expected) return true;
  return false;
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
    } catch {
      // fallback to default
    }
  }

  let table: ManualTableRow[] = [];
  if (typeof rawTable === 'string' && rawTable) {
    try {
      const parsed = JSON.parse(rawTable);
      if (Array.isArray(parsed)) table = parsed;
    } catch {
      // fallback to empty
    }
  }

  return { config, table };
}

export async function updateManualMarket(
  env: ManualMarketEnv,
  slug: string,
  payload: Partial<ManualMarketConfig> & { saveToTable?: boolean; date?: string }
): Promise<{ config: ManualMarketConfig; table: ManualTableRow[] }> {
  const kv = env.TELEGRAM_STATE_KV;
  const current = await getManualMarket(env, slug);

  const nextConfig: ManualMarketConfig = {
    ...current.config,
    openTimeDisplay: payload.openTimeDisplay?.trim() || current.config.openTimeDisplay,
    closeTimeDisplay: payload.closeTimeDisplay?.trim() || current.config.closeTimeDisplay,
    tradingDays: payload.tradingDays?.trim() || current.config.tradingDays,
    open: payload.open !== undefined ? payload.open.trim() || '***' : current.config.open,
    jodi: payload.jodi !== undefined ? payload.jodi.trim() || '**' : current.config.jodi,
    close: payload.close !== undefined ? payload.close.trim() || '***' : current.config.close,
    status: payload.status || current.config.status,
    updatedAt: new Date().toISOString(),
  };

  let nextTable = [...current.table];

  // Auto-save to table when result fields are updated
  if (payload.saveToTable !== false && (payload.open !== undefined || payload.jodi !== undefined || payload.close !== undefined)) {
    const targetDate = payload.date?.trim() || getTodayIST();
    const existingIdx = nextTable.findIndex((r) => r.date === targetDate);
    const row: ManualTableRow = {
      id: existingIdx >= 0 ? nextTable[existingIdx].id : `${targetDate}-${Date.now()}`,
      date: targetDate,
      open: nextConfig.open,
      jodi: nextConfig.jodi,
      close: nextConfig.close,
      updatedAt: nextConfig.updatedAt,
    };

    if (existingIdx >= 0) {
      nextTable[existingIdx] = row;
    } else {
      nextTable.unshift(row);
    }
    nextTable.sort((a, b) => b.date.localeCompare(a.date));
  }

  if (kv) {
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
): Promise<ManualTableRow[]> {
  const kv = env.TELEGRAM_STATE_KV;
  const { table } = await getManualMarket(env, slug);
  let nextTable = [...table];
  const now = new Date().toISOString();

  if (action === 'delete' && rowInput.id) {
    nextTable = nextTable.filter((r) => r.id !== rowInput.id);
  } else if (action === 'edit' && rowInput.id) {
    const idx = nextTable.findIndex((r) => r.id === rowInput.id);
    if (idx >= 0) {
      nextTable[idx] = {
        ...nextTable[idx],
        date: rowInput.date?.trim() || nextTable[idx].date,
        open: rowInput.open?.trim() || '***',
        jodi: rowInput.jodi?.trim() || '**',
        close: rowInput.close?.trim() || '***',
        updatedAt: now,
      };
    }
  } else if (action === 'add') {
    const date = rowInput.date?.trim() || getTodayIST();
    nextTable.unshift({
      id: `${date}-${Date.now()}`,
      date,
      open: rowInput.open?.trim() || '***',
      jodi: rowInput.jodi?.trim() || '**',
      close: rowInput.close?.trim() || '***',
      updatedAt: now,
    });
  }

  nextTable.sort((a, b) => b.date.localeCompare(a.date));

  if (kv) {
    await kv.put(tableKey(slug), JSON.stringify(nextTable));
  }

  return nextTable;
}
