import type { ManualMarketConfig, ManualTableRow } from './manual-markets-service.ts';

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildManualHomeCardHtml(config: ManualMarketConfig): string {
  const statusLabel =
    config.status === 'live' ? 'LIVE' : config.status === 'closed' ? 'DECLARED' : 'WAITING';
  const liveClass = config.status === 'live' ? ' rc--live' : '';
  return `<article class="rc${liveClass}" data-market="${esc(config.slug)}" data-category="day" data-manual="true">
  <div class="rc-head">
    <div class="rc-title-col">
      <a class="rc-name" href="/${esc(config.slug)}-result/">${esc(config.name)}</a>
      <span class="badge-featured">FEATURED</span>
      <span class="rc-time">${esc(config.openTimeDisplay)} – ${esc(config.closeTimeDisplay)}</span>
    </div>
    <span class="status-indicator" data-status="${esc(config.status)}">
      <span class="status-dot" aria-hidden="true"></span>
      <span class="status-text">${statusLabel}</span>
    </span>
  </div>
  <div class="rc-body">
    <a class="rc-num" href="/${esc(config.slug)}-result/" aria-live="polite">
      <span class="res-open">${esc(config.open)}</span><span>-</span><span class="res-jodi">${esc(config.jodi)}</span><span>-</span><span class="res-close">${esc(config.close)}</span>
    </a>
    <div class="rc-chips">
      <a class="rc-chip" href="/${esc(config.slug)}-result/#table">Result Table</a>
    </div>
  </div>
</article>`;
}

export function renderManualResultPage(
  config: ManualMarketConfig,
  table: ManualTableRow[]
): string {
  const rowsHtml =
    table.length === 0
      ? '<tr><td colspan="4" style="text-align:center;color:#64748b;padding:18px;">No records yet.</td></tr>'
      : table
          .map(
            (r) => `<tr>
        <td>${esc(r.date)}</td>
        <td>${esc(r.open)}</td>
        <td><strong>${esc(r.jodi)}</strong></td>
        <td>${esc(r.close)}</td>
      </tr>`
          )
          .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${esc(config.name)} Live Result &amp; Chart Table</title>
  <style>
    body{font-family:system-ui,-apple-system,sans-serif;background:#0f172a;color:#f8fafc;margin:0;padding:20px;}
    .wrap{max-width:760px;margin:0 auto;}
    .back{color:#93c5fd;text-decoration:none;font-size:14px;display:inline-block;margin-bottom:14px;}
    .card{background:#1e293b;border:1px solid #334155;border-radius:14px;padding:20px;margin-bottom:20px;}
    .title{margin:0 0 6px;font-size:24px;}
    .meta{color:#94a3b8;font-size:14px;margin-bottom:14px;}
    .res{font-size:32px;font-weight:800;letter-spacing:2px;color:#fbbf24;}
    table{width:100%;border-collapse:collapse;background:#1e293b;border-radius:12px;overflow:hidden;}
    th,td{padding:11px 12px;border-bottom:1px solid #334155;text-align:center;font-size:14px;}
    th{background:#0f172a;color:#cbd5e1;font-weight:600;}
  </style>
</head>
<body>
  <div class="wrap">
    <a class="back" href="/">← Back to Home</a>
    <div class="card">
      <h1 class="title">${esc(config.name)}</h1>
      <div class="meta">${esc(config.openTimeDisplay)} – ${esc(config.closeTimeDisplay)} • ${esc(config.tradingDays)}</div>
      <div class="res">${esc(config.open)} - ${esc(config.jodi)} - ${esc(config.close)}</div>
    </div>
    <div class="card" id="table">
      <h2 style="margin:0 0 12px;font-size:18px;">Result History Table</h2>
      <table>
        <thead><tr><th>Date</th><th>Open</th><th>Jodi</th><th>Close</th></tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  </div>
</body>
</html>`;
}

export function renderManualAdminPage(slug: string, marketName: string): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${esc(marketName)} — Admin Dashboard</title>
  <style>
    *{box-sizing:border-box}
    body{font-family:system-ui,-apple-system,sans-serif;background:#0b1120;color:#e2e8f0;margin:0;padding:18px;}
    .wrap{max-width:780px;margin:0 auto;}
    .top{display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;gap:12px;flex-wrap:wrap;}
    h1{margin:0;font-size:20px;color:#fff;}
    .card{background:#111827;border:1px solid #1f2937;border-radius:12px;padding:16px;margin-bottom:16px;}
    .card h2{margin:0 0 12px;font-size:15px;color:#93c5fd;text-transform:uppercase;letter-spacing:.5px;}
    .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;}
    label{display:block;font-size:12px;color:#94a3b8;margin-bottom:4px;}
    input,select{width:100%;padding:9px 10px;border-radius:8px;border:1px solid #334155;background:#0f172a;color:#fff;font-size:14px;}
    button{padding:9px 14px;border-radius:8px;border:0;background:#2563eb;color:#fff;font-weight:600;cursor:pointer;font-size:14px;}
    button:hover{background:#1d4ed8;}
    button.sec{background:#334155;}
    button.del{background:#dc2626;padding:5px 9px;font-size:12px;}
    button.edit{background:#0284c7;padding:5px 9px;font-size:12px;margin-right:6px;}
    .row-actions{margin-top:12px;display:flex;gap:10px;align-items:center;}
    .msg{font-size:13px;color:#34d399;}
    .err{font-size:13px;color:#f87171;}
    table{width:100%;border-collapse:collapse;margin-top:8px;}
    th,td{padding:9px 8px;border-bottom:1px solid #1f2937;text-align:center;font-size:13px;}
    th{color:#94a3b8;font-weight:600;}
    .hidden{display:none;}
  </style>
</head>
<body>
  <div class="wrap">
    <div class="top">
      <h1>${esc(marketName)} Admin</h1>
      <a href="/" style="color:#93c5fd;font-size:13px;text-decoration:none;">View Homepage →</a>
    </div>

    <div id="pinGate" class="card">
      <h2>Enter 4-Digit Admin PIN</h2>
      <div class="grid" style="max-width:320px;">
        <div>
          <label for="pinInput">4-Digit PIN</label>
          <input id="pinInput" type="password" maxlength="4" inputmode="numeric" placeholder="••••" />
        </div>
      </div>
      <div class="row-actions">
        <button id="unlockBtn" type="button">Unlock Dashboard</button>
        <span id="pinErr" class="err"></span>
      </div>
    </div>

    <div id="dashboard" class="hidden">
      <div class="card">
        <h2>Timings &amp; Status</h2>
        <div class="grid">
          <div><label>Open Time</label><input id="openTime" placeholder="09:30 PM" /></div>
          <div><label>Close Time</label><input id="closeTime" placeholder="11:55 PM" /></div>
          <div><label>Days</label><input id="tradingDays" placeholder="Mon–Sun (7 Days)" /></div>
          <div>
            <label>Status</label>
            <select id="status">
              <option value="waiting">WAITING</option>
              <option value="live">LIVE</option>
              <option value="closed">DECLARED</option>
            </select>
          </div>
        </div>
        <div class="row-actions">
          <button id="saveTimingsBtn" type="button">Save Timings</button>
          <span id="timingsMsg" class="msg"></span>
        </div>
      </div>

      <div class="card">
        <h2>Today's Result (Auto-saves to Table)</h2>
        <div class="grid">
          <div><label>Date</label><input id="resDate" type="date" /></div>
          <div><label>Open (3-digit)</label><input id="resOpen" placeholder="123" maxlength="5" /></div>
          <div><label>Jodi (2-digit)</label><input id="resJodi" placeholder="67" maxlength="4" /></div>
          <div><label>Close (3-digit)</label><input id="resClose" placeholder="456" maxlength="5" /></div>
        </div>
        <div class="row-actions">
          <button id="saveResultBtn" type="button">Save Result &amp; Add to Table</button>
          <span id="resultMsg" class="msg"></span>
        </div>
      </div>

      <div class="card">
        <h2>Result Table</h2>
        <table>
          <thead><tr><th>Date</th><th>Open</th><th>Jodi</th><th>Close</th><th>Actions</th></tr></thead>
          <tbody id="tableBody"></tbody>
        </table>
      </div>
    </div>
  </div>

  <script>
    const SLUG = ${JSON.stringify(slug)};
    const PIN_KEY = 'manual_admin_pin_' + SLUG;
    const $ = (id) => document.getElementById(id);

    function getPin() { return localStorage.getItem(PIN_KEY) || ''; }

    async function api(path, method = 'GET', body = null) {
      const headers = { 'Content-Type': 'application/json' };
      const pin = getPin();
      if (pin) headers['X-Admin-Pin'] = pin;
      const res = await fetch(path, { method, headers, body: body ? JSON.stringify(body) : null });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Request failed');
      return data;
    }

    function renderTable(rows) {
      const tb = $('tableBody');
      if (!rows.length) {
        tb.innerHTML = '<tr><td colspan="5" style="color:#64748b;">No records yet.</td></tr>';
        return;
      }
      tb.innerHTML = rows.map(r => \`
        <tr>
          <td>\${r.date}</td>
          <td>\${r.open}</td>
          <td><strong>\${r.jodi}</strong></td>
          <td>\${r.close}</td>
          <td>
            <button class="edit" onclick="editRow('\${r.id}','\${r.date}','\${r.open}','\${r.jodi}','\${r.close}')">Edit</button>
            <button class="del" onclick="deleteRow('\${r.id}')">Delete</button>
          </td>
        </tr>
      \`).join('');
    }

    async function loadData() {
      const data = await api('/api/manual/' + SLUG);
      $('openTime').value = data.config.openTimeDisplay || '';
      $('closeTime').value = data.config.closeTimeDisplay || '';
      $('tradingDays').value = data.config.tradingDays || '';
      $('status').value = data.config.status || 'waiting';
      $('resDate').value = new Date(Date.now() + 5.5*3600*1000).toISOString().slice(0,10);
      $('resOpen').value = data.config.open || '***';
      $('resJodi').value = data.config.jodi || '**';
      $('resClose').value = data.config.close || '***';
      renderTable(data.table || []);
    }

    $('unlockBtn').onclick = async () => {
      const pin = $('pinInput').value.trim();
      if (pin.length !== 4) { $('pinErr').textContent = 'Enter 4-digit PIN'; return; }
      localStorage.setItem(PIN_KEY, pin);
      try {
        await api('/api/manual/' + SLUG + '/verify', 'POST', {});
        $('pinGate').classList.add('hidden');
        $('dashboard').classList.remove('hidden');
        $('pinErr').textContent = '';
        await loadData();
      } catch (e) {
        localStorage.removeItem(PIN_KEY);
        $('pinErr').textContent = 'Invalid PIN';
      }
    };

    $('saveTimingsBtn').onclick = async () => {
      $('timingsMsg').textContent = 'Saving...';
      await api('/api/manual/' + SLUG + '/update', 'POST', {
        openTimeDisplay: $('openTime').value,
        closeTimeDisplay: $('closeTime').value,
        tradingDays: $('tradingDays').value,
        status: $('status').value,
        saveToTable: false
      });
      $('timingsMsg').textContent = 'Saved!';
    };

    $('saveResultBtn').onclick = async () => {
      $('resultMsg').textContent = 'Saving...';
      const data = await api('/api/manual/' + SLUG + '/update', 'POST', {
        date: $('resDate').value,
        open: $('resOpen').value,
        jodi: $('resJodi').value,
        close: $('resClose').value,
        status: $('status').value,
        saveToTable: true
      });
      renderTable(data.table || []);
      $('resultMsg').textContent = 'Saved & added to table!';
    };

    window.editRow = async (id, date, open, jodi, close) => {
      const nOpen = prompt('Open:', open); if (nOpen === null) return;
      const nJodi = prompt('Jodi:', jodi); if (nJodi === null) return;
      const nClose = prompt('Close:', close); if (nClose === null) return;
      const data = await api('/api/manual/' + SLUG + '/table', 'POST', {
        action: 'edit', id, date, open: nOpen, jodi: nJodi, close: nClose
      });
      renderTable(data.table || []);
    };

    window.deleteRow = async (id) => {
      if (!confirm('Delete this row?')) return;
      const data = await api('/api/manual/' + SLUG + '/table', 'POST', { action: 'delete', id });
      renderTable(data.table || []);
    };

    if (getPin()) {
      api('/api/manual/' + SLUG + '/verify', 'POST', {}).then(() => {
        $('pinGate').classList.add('hidden');
        $('dashboard').classList.remove('hidden');
        loadData();
      }).catch(() => localStorage.removeItem(PIN_KEY));
    }
  </script>
</body>
</html>`;
}
