import type { ManualMarketConfig } from './manual-markets-service.ts';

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
  const statusDot =
    config.status === 'live' ? '<span class="status-dot" aria-hidden="true"></span>' : '';
  return `<article class="rc rc--featured${liveClass}" data-market="${esc(config.slug)}" data-category="day" data-search="${esc(config.name.toLowerCase())}" data-manual="true"><div class="rc-head"><div class="rc-title-col"><div class="rc-name-row"><a class="rc-name" href="/${esc(config.slug)}-result/">${esc(config.name)}</a><span class="rc-feat-badge">FEATURED</span></div><span class="rc-time">${esc(config.openTimeDisplay)} – ${esc(config.closeTimeDisplay)}</span></div><span class="status-indicator" data-sm="${esc(config.slug)}" data-status="${esc(config.status)}">${statusDot}<span class="status-text">${statusLabel}</span></span></div><div class="rc-body"><a class="rc-num" href="/${esc(config.slug)}-result/" data-rv="${esc(config.slug)}" aria-live="polite"><span class="res-open">${esc(config.open)}</span><span>-</span><span class="res-jodi">${esc(config.jodi)}</span><span>-</span><span class="res-close">${esc(config.close)}</span></a><div class="rc-chips"><a class="rc-chip" href="/jodi-chart/${esc(config.slug)}/">Jodi</a><a class="rc-chip" href="/panel-chart/${esc(config.slug)}/">Panel</a></div></div></article>`;
}

export function renderManualAdminPage(slug: string, marketName: string): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="robots" content="noindex,nofollow" />
  <title>${esc(marketName)} — Admin Dashboard</title>
  <style>
    :root{--bg:#F5EBDC;--surface:#FFFFFF;--fg:#000000;--muted:#524940;--border:#E5D8C5;--brand:#D62700;--brand-dark:#B02000;--accent:#FF8733;--ok:#15803d;--err:#D62700;}
    *{box-sizing:border-box}
    body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:var(--bg);color:var(--fg);margin:0;padding:16px;}
    .wrap{max-width:780px;margin:0 auto;}
    .top{display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;gap:10px;flex-wrap:wrap;}
    .top-brand{display:flex;align-items:center;gap:10px;}
    .top-badge{background:var(--brand);color:#fff;font-size:10px;font-weight:800;padding:3px 7px;border-radius:6px;letter-spacing:.04em;}
    h1{margin:0;font-size:19px;font-weight:800;color:var(--fg);}
    .links{display:flex;gap:8px;flex-wrap:wrap;align-items:center;}
    .links a,.btn-link{color:var(--fg);background:var(--surface);border:1px solid var(--border);padding:6px 10px;border-radius:8px;font-size:12.5px;font-weight:600;text-decoration:none;cursor:pointer;}
    .links a:hover,.btn-link:hover,button.btn-link:hover{background:#fff;border-color:var(--brand);color:var(--brand);}
    .card{background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:18px;margin-bottom:14px;box-shadow:0 2px 8px rgba(0,0,0,.04);}
    .card h2{margin:0 0 14px;padding-bottom:10px;border-bottom:1px solid #efefe9;font-size:13.5px;color:var(--brand);text-transform:uppercase;letter-spacing:.05em;font-weight:800;display:flex;justify-content:space-between;align-items:center;gap:8px;}
    .card-sub{font-size:11.5px;color:var(--muted);font-weight:600;text-transform:none;letter-spacing:0;background:#f4f4f1;border:1px solid var(--border);padding:2px 8px;border-radius:999px;}
    .preview{border:2px solid var(--brand);border-radius:14px;padding:14px 16px;background:#fff;margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;box-shadow:0 3px 12px rgba(214,39,0,.1);}
    .preview--live{background:#FFFFFF;border:1.5px solid #FF8733;border-left:4px solid #D62700;color:#000000;}
    .preview-name{font-weight:800;font-size:15px;color:var(--brand);}
    .preview--live .preview-name,.preview--live .preview-num{color:#000000;}
    .preview--live .preview-time{color:var(--muted);}
    .preview-time{font-size:12px;color:var(--muted);margin-top:2px;}
    .preview-num{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:22px;font-weight:800;letter-spacing:1px;}
    .preview-num .j{color:var(--brand);}
    .preview--live .preview-num .j{color:#D62700;}
    .pill{display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:800;border:1px solid var(--border);background:#F5EBDC;color:var(--muted);}
    .pill[data-status="live"]{background:#D62700;color:#FFFFFF;border-color:#D62700;}
    .pill[data-status="closed"]{background:#dcfce7;color:#15803d;border-color:#bbf7d0;}
    .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;}
    label{display:block;font-size:12px;color:var(--muted);font-weight:600;margin-bottom:4px;}
    input,select{width:100%;padding:9px 10px;border-radius:8px;border:1px solid #d1d1cb;background:#fff;color:var(--fg);font-size:14px;font-weight:600;}
    input:focus,select:focus{outline:none;border-color:var(--brand);box-shadow:0 0 0 2px rgba(214,39,0,.18);}
    button{padding:9px 14px;border-radius:8px;border:0;background:var(--brand);color:#fff;font-weight:700;cursor:pointer;font-size:13.5px;}
    button:hover{background:var(--brand-dark);}
    button:disabled{opacity:.6;cursor:not-allowed;}
    button.sec{background:#f1f1ed;color:var(--fg);border:1px solid var(--border);}
    button.sec:hover{border-color:var(--brand);color:var(--brand);background:#fff;}
    button.sm{padding:5px 10px;font-size:12px;}
    button.del{background:#fef2f2;color:var(--err);border:1px solid #fecaca;}
    button.del:hover{background:var(--err);color:#fff;}
    button.edit{background:#f1f5f9;color:#0f172a;border:1px solid #cbd5e1;margin-right:6px;}
    button.edit:hover{background:#0f172a;color:#fff;}
    .row-actions{margin-top:12px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;}
    .msg{font-size:13px;font-weight:600;color:var(--ok);}
    .msg.err{color:var(--err);}
    .hint{font-size:12px;color:var(--muted);margin-top:8px;}
    .table-wrap{overflow:auto;max-height:460px;border:1px solid var(--border);border-radius:10px;background:#fff;-webkit-overflow-scrolling:touch;}
    .table-wrap::-webkit-scrollbar{width:7px;height:7px;}
    .table-wrap::-webkit-scrollbar-thumb{background:#d4d4cc;border-radius:999px;}
    .table-wrap::-webkit-scrollbar-track{background:#f7f7f5;}
    table{width:100%;border-collapse:separate;border-spacing:0;margin:0;min-width:440px;}
    th,td{padding:10px 8px;border-bottom:1px solid #ecece6;text-align:center;font-size:13.5px;vertical-align:middle;}
    thead th{position:sticky;top:0;z-index:2;background:#000000;color:#FFFFFF;font-weight:700;font-size:11.5px;text-transform:uppercase;letter-spacing:.05em;border-bottom:2px solid var(--brand);}
    tbody tr:nth-child(even){background:#FBF6EF;}
    tbody tr:hover{background:#F5EBDC;}
    tbody tr:last-child td{border-bottom:0;}
    td.num{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-variant-numeric:tabular-nums;font-weight:700;}
    td.r{color:var(--brand);font-weight:800;}
    .scroll-note{font-size:11.5px;color:var(--muted);margin-top:6px;text-align:right;}
    .tbl-actions{display:inline-flex;gap:6px;align-items:center;justify-content:center;flex-wrap:wrap;}
    button.edit{margin-right:0;}
    .editing-banner{background:#fef3c7;border:1px solid #fde68a;color:#92400e;padding:8px 12px;border-radius:8px;font-size:12.5px;font-weight:600;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;}
    .hidden{display:none !important;}
    .err-text{color:var(--err);font-size:13px;font-weight:600;}
    @media (max-width: 600px){
      body{padding:10px;}
      .top{flex-direction:column;align-items:stretch;gap:8px;margin-bottom:12px;}
      .top-brand{justify-content:space-between;}
      h1{font-size:17px;}
      .links{display:grid;grid-template-columns:repeat(2,1fr);gap:6px;}
      .links a,.btn-link{text-align:center;padding:8px 10px;font-size:12.5px;min-height:38px;display:inline-flex;align-items:center;justify-content:center;}
      #lockBtn{grid-column:1 / -1;}
      .card{padding:14px;border-radius:10px;margin-bottom:12px;}
      .card h2{flex-direction:column;align-items:flex-start;gap:2px;font-size:13px;margin-bottom:10px;}
      .preview{flex-direction:column;align-items:flex-start;gap:8px;padding:12px;}
      .preview-num{font-size:24px;letter-spacing:1.2px;}
      .grid{grid-template-columns:repeat(2,1fr);gap:8px;}
      #pinForm .grid,#pinChangeForm .grid{grid-template-columns:1fr;max-width:none !important;}
      input,select{font-size:16px;min-height:44px;padding:9px 11px;}
      button{min-height:44px;font-size:14px;}
      .row-actions{flex-direction:column;align-items:stretch;gap:8px;}
      .row-actions button{width:100%;}
      .row-actions .msg,.row-actions .err-text{text-align:center;}
      .editing-banner button{width:auto;min-height:34px;}
      table{min-width:0;font-size:12.5px;}
      th,td{padding:8px 4px;font-size:12px;}
      th{font-size:10.5px;}
      td:first-child{white-space:nowrap;font-size:11px;}
      .tbl-actions{flex-direction:column;gap:4px;}
      button.sm{min-height:32px;padding:4px 8px;font-size:11.5px;width:100%;}
    }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="top">
      <div class="top-brand">
        <h1>${esc(marketName)} Admin</h1>
        <span class="top-badge">MANUAL</span>
      </div>
      <div class="links">
        <a href="/${esc(slug)}-result/">Market Page</a>
        <a href="/jodi-chart/${esc(slug)}/">Jodi Chart</a>
        <a href="/panel-chart/${esc(slug)}/">Panel Chart</a>
        <a href="/">Homepage</a>
        <button id="lockBtn" type="button" class="btn-link hidden">Lock</button>
      </div>
    </div>

    <div id="pinGate" class="card">
      <h2>Enter 4-Digit Admin PIN</h2>
      <form id="pinForm">
        <div class="grid" style="max-width:260px;">
          <div>
            <label for="pinInput">4-Digit PIN</label>
            <input id="pinInput" type="password" maxlength="4" inputmode="numeric" autocomplete="current-password" placeholder="••••" />
          </div>
        </div>
        <div class="row-actions">
          <button id="unlockBtn" type="submit">Unlock Dashboard</button>
          <span id="pinErr" class="err-text"></span>
        </div>
      </form>
    </div>

    <div id="dashboard" class="hidden">
      <div id="livePreview" class="preview">
        <div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="preview-name">${esc(marketName)}</span>
            <span id="prevStatus" class="pill" data-status="waiting">WAITING</span>
          </div>
          <div class="preview-time" id="prevTime">04:00 PM – 06:00 PM · Monday – Sunday (7 Days)</div>
          <div class="preview-time" id="prevLottery">Lottery: Not published</div>
        </div>
        <div class="preview-num" id="prevNum">***-<span class="j">**</span>-***</div>
      </div>

      <div class="card">
        <h2>
          <span>Result Entry</span>
          <span class="card-sub">Auto-saves to Jodi &amp; Panel charts</span>
        </h2>
        <div id="editingBanner" class="editing-banner hidden">
          <span id="editingText">Editing row</span>
          <button id="cancelEditBtn" type="button" class="sec sm">Cancel Edit</button>
        </div>
        <div class="grid">
          <div><label for="resDate">Date</label><input id="resDate" type="date" /></div>
          <div><label for="resOpen">Open (3 digits or ***)</label><input id="resOpen" placeholder="989" maxlength="3" inputmode="numeric" /></div>
          <div><label for="resJodi">Jodi (auto or manual)</label><input id="resJodi" placeholder="60" maxlength="2" /></div>
          <div><label for="resClose">Close (3 digits or ***)</label><input id="resClose" placeholder="888" maxlength="3" inputmode="numeric" /></div>
          <div>
            <label for="status">Live Status</label>
            <select id="status">
              <option value="waiting">WAITING</option>
              <option value="live">LIVE</option>
              <option value="closed">DECLARED</option>
            </select>
          </div>
        </div>
        <div class="hint" id="autoHint">Tip: Entering 3-digit Open/Close automatically calculates Jodi (e.g. 9+8+9=26→6, 8+8+8=24→4 → 64). Backfilling a past date updates the table only.</div>
        <div class="row-actions">
          <button id="saveResultBtn" type="button">Save Result &amp; Add to Table</button>
          <button id="resetTodayBtn" type="button" class="sec">Reset Live (***-**-***)</button>
          <span id="resultMsg" class="msg"></span>
        </div>
      </div>

      <div class="card">
        <h2>
          <span>Lottery Result</span>
          <span class="card-sub">Shown on Market, Jodi &amp; Panel pages</span>
        </h2>
        <div class="grid">
          <div><label for="lotDate">Date</label><input id="lotDate" type="date" /></div>
          <div><label for="lotNumber">Number (000–999)</label><input id="lotNumber" placeholder="878" maxlength="3" inputmode="numeric" /></div>
          <div><label for="lotTime">Draw Time</label><input id="lotTime" placeholder="08:00 PM" /></div>
          <div>
            <label for="lotStatus">Status</label>
            <select id="lotStatus">
              <option value="declared">DECLARED (Show)</option>
              <option value="waiting">WAITING (Hide)</option>
            </select>
          </div>
        </div>
        <div class="row-actions">
          <button id="saveLotteryBtn" type="button">Publish / Update Lottery</button>
          <span id="lotteryMsg" class="msg"></span>
        </div>
        <div class="table-wrap" style="margin-top:12px;">
          <table>
            <thead><tr><th>Date</th><th>Number</th><th>Time</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody id="lotteryTableBody"></tbody>
          </table>
        </div>
        <div class="scroll-note hidden" id="lotScrollNote">Showing 10 rows per view · Scroll for more</div>
      </div>

      <div class="card">
        <h2>Timings &amp; Schedule</h2>
        <div class="grid">
          <div><label for="openTime">Open Time</label><input id="openTime" placeholder="04:00 PM" /></div>
          <div><label for="closeTime">Close Time</label><input id="closeTime" placeholder="06:00 PM" /></div>
          <div><label for="tradingDays">Weekly Schedule</label><input id="tradingDays" placeholder="Monday – Sunday (7 Days)" /></div>
        </div>
        <div class="row-actions">
          <button id="saveTimingsBtn" type="button">Save Timings</button>
          <span id="timingsMsg" class="msg"></span>
        </div>
      </div>

      <div class="card">
        <h2>
          <span>Result History Table</span>
          <span class="card-sub" id="rowCount">0 records</span>
        </h2>
        <div id="tableMsg" class="msg" style="margin-bottom:6px;"></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Date</th><th>Open</th><th>Jodi</th><th>Close</th><th>Actions</th></tr></thead>
            <tbody id="tableBody"></tbody>
          </table>
        </div>
        <div class="scroll-note hidden" id="tblScrollNote">Showing 10 rows per view · Scroll for more</div>
      </div>

      <div class="card">
        <h2>
          <span>Change / Create New Password (4-Digit PIN)</span>
        </h2>
        <form id="pinChangeForm">
          <div class="grid">
            <div><label for="curPin">Current 4-Digit PIN</label><input id="curPin" type="password" maxlength="4" inputmode="numeric" placeholder="••••" /></div>
            <div><label for="newPin">New 4-Digit PIN</label><input id="newPin" type="password" maxlength="4" inputmode="numeric" placeholder="••••" /></div>
            <div><label for="confirmPin">Confirm New PIN</label><input id="confirmPin" type="password" maxlength="4" inputmode="numeric" placeholder="••••" /></div>
          </div>
          <div class="row-actions">
            <button id="changePinBtn" type="submit">Update Password</button>
            <span id="pinChangeMsg" class="msg"></span>
          </div>
        </form>
      </div>
    </div>
  </div>

  <script>
    const SLUG = ${JSON.stringify(slug)};
    const PIN_KEY = 'manual_admin_pin_' + SLUG;
    const $ = (id) => document.getElementById(id);
    let editingRowId = null;

    function escHtml(s) {
      return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function getTodayIST() {
      return new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
    }

    function getPin() { return localStorage.getItem(PIN_KEY) || ''; }

    function setMsg(id, text, isErr) {
      const el = $(id);
      el.textContent = text;
      el.className = isErr ? 'msg err' : 'msg';
    }

    function calcAnk(panna) {
      if (!/^\\d{3}$/.test(panna)) return null;
      return String((Number(panna[0]) + Number(panna[1]) + Number(panna[2])) % 10);
    }

    function isRedJodi(j) {
      if (!/^\\d{2}$/.test(j)) return false;
      return j[0] === j[1] || Math.abs(Number(j[0]) - Number(j[1])) === 5;
    }

    function autoCalcJodi() {
      if (editingRowId) return;
      const o = calcAnk($('resOpen').value.trim());
      const c = calcAnk($('resClose').value.trim());
      if (o !== null && c !== null) {
        $('resJodi').value = o + c;
      } else if (o !== null && ($('resClose').value.trim() === '' || $('resClose').value.trim() === '***')) {
        $('resJodi').value = o + '*';
      } else if (o === null && c === null && $('resOpen').value.trim() === '***' && $('resClose').value.trim() === '***') {
        $('resJodi').value = '**';
      }
    }

    function renderPreview(cfg) {
      const prev = $('livePreview');
      prev.className = cfg.status === 'live' ? 'preview preview--live' : 'preview';
      const st = $('prevStatus');
      st.setAttribute('data-status', cfg.status || 'waiting');
      st.textContent = cfg.status === 'live' ? 'LIVE' : cfg.status === 'closed' ? 'DECLARED' : 'WAITING';
      $('prevTime').textContent = (cfg.openTimeDisplay || '') + ' – ' + (cfg.closeTimeDisplay || '') + ' · ' + (cfg.tradingDays || '');
      $('prevNum').innerHTML = escHtml(cfg.open || '***') + '-<span class="j">' + escHtml(cfg.jodi || '**') + '</span>-' + escHtml(cfg.close || '***');
      const lotShown = /^\\d{3}$/.test(cfg.lotteryNumber || '');
      $('prevLottery').textContent = lotShown
        ? 'Lottery: ' + cfg.lotteryNumber + ' (' + (cfg.lotteryTimeDisplay || '08:00 PM') + (cfg.lotteryDate ? ' · ' + cfg.lotteryDate : '') + ')'
        : 'Lottery: Not published';
      const ltb = $('lotteryTableBody');
      if (lotShown) {
        ltb.innerHTML = '<tr>'
          + '<td>' + escHtml(cfg.lotteryDate || getTodayIST()) + '</td>'
          + '<td class="num r"><strong>' + escHtml(cfg.lotteryNumber) + '</strong></td>'
          + '<td>' + escHtml(cfg.lotteryTimeDisplay || '08:00 PM') + '</td>'
          + '<td><span class="pill" data-status="closed">PUBLISHED</span></td>'
          + '<td><div class="tbl-actions">'
          + '<button type="button" class="edit sm" data-lot-action="edit">Edit</button>'
          + '<button type="button" class="del sm" data-lot-action="delete">Delete</button>'
          + '</div></td>'
          + '</tr>';
      } else {
        ltb.innerHTML = '<tr><td colspan="5" style="color:#686865;padding:16px;">No lottery result published.</td></tr>';
      }
    }

    async function api(path, method = 'GET', body = null) {
      const headers = { 'Content-Type': 'application/json' };
      const pin = getPin();
      if (pin) headers['X-Admin-Pin'] = pin;
      const res = await fetch(path, { method, headers, body: body ? JSON.stringify(body) : null });
      let data = {};
      try { data = await res.json(); } catch {}
      if (!res.ok) throw new Error(data.error || ('HTTP ' + res.status));
      return data;
    }

    function renderTable(rows) {
      $('rowCount').textContent = rows.length + (rows.length === 1 ? ' record' : ' records');
      $('tblScrollNote').classList.toggle('hidden', rows.length <= 10);
      const tb = $('tableBody');
      if (!rows.length) {
        tb.innerHTML = '<tr><td colspan="5" style="color:#686865;padding:18px;">No records yet.</td></tr>';
        return;
      }
      tb.innerHTML = rows.map(r => \`
        <tr>
          <td>\${escHtml(r.date)}</td>
          <td class="num">\${escHtml(r.open)}</td>
          <td class="num \${isRedJodi(r.jodi) ? 'r' : ''}"><strong>\${escHtml(r.jodi)}</strong></td>
          <td class="num">\${escHtml(r.close)}</td>
          <td>
            <div class="tbl-actions">
              <button type="button" class="edit sm" data-action="edit" data-id="\${escHtml(r.id)}" data-date="\${escHtml(r.date)}" data-open="\${escHtml(r.open)}" data-jodi="\${escHtml(r.jodi)}" data-close="\${escHtml(r.close)}">Edit</button>
              <button type="button" class="del sm" data-action="delete" data-id="\${escHtml(r.id)}" data-date="\${escHtml(r.date)}">Delete</button>
            </div>
          </td>
        </tr>
      \`).join('');
    }

    function exitEditMode() {
      editingRowId = null;
      $('editingBanner').classList.add('hidden');
      $('saveResultBtn').textContent = 'Save Result & Add to Table';
      $('resDate').value = getTodayIST();
    }

    $('cancelEditBtn').onclick = () => {
      exitEditMode();
      loadData();
    };

    $('resOpen').addEventListener('input', autoCalcJodi);
    $('resClose').addEventListener('input', autoCalcJodi);

    $('tableBody').addEventListener('click', async (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;
      if (action === 'edit') {
        editingRowId = btn.dataset.id;
        $('resDate').value = btn.dataset.date;
        $('resOpen').value = btn.dataset.open;
        $('resJodi').value = btn.dataset.jodi;
        $('resClose').value = btn.dataset.close;
        $('editingText').textContent = 'Editing record for ' + btn.dataset.date;
        $('editingBanner').classList.remove('hidden');
        $('saveResultBtn').textContent = 'Update Table Row';
        setMsg('tableMsg', '', false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (action === 'delete') {
        if (!confirm('Delete record for ' + btn.dataset.date + '?')) return;
        setMsg('tableMsg', 'Deleting...', false);
        try {
          const data = await api('/api/manual/' + SLUG + '/table', 'POST', { action: 'delete', id: btn.dataset.id });
          if (data.config) renderPreview(data.config);
          renderTable(data.table || []);
          setMsg('tableMsg', 'Deleted record for ' + btn.dataset.date, false);
        } catch (err) {
          setMsg('tableMsg', 'Error: ' + err.message, true);
        }
      }
    });

    async function loadData() {
      const data = await api('/api/manual/' + SLUG);
      renderPreview(data.config);
      $('openTime').value = data.config.openTimeDisplay || '';
      $('closeTime').value = data.config.closeTimeDisplay || '';
      $('tradingDays').value = data.config.tradingDays || '';
      $('status').value = data.config.status || 'waiting';
      if (!editingRowId) $('resDate').value = getTodayIST();
      $('resOpen').value = data.config.open || '***';
      $('resJodi').value = data.config.jodi || '**';
      $('resClose').value = data.config.close || '***';
      $('lotDate').value = data.config.lotteryDate || getTodayIST();
      $('lotNumber').value = data.config.lotteryNumber && data.config.lotteryNumber !== '***' ? data.config.lotteryNumber : '';
      $('lotTime').value = data.config.lotteryTimeDisplay || '08:00 PM';
      $('lotStatus').value = data.config.lotteryStatus === 'waiting' && !/^\\d{3}$/.test(data.config.lotteryNumber || '') ? 'waiting' : (data.config.lotteryStatus === 'waiting' ? 'waiting' : 'declared');
      renderTable(data.table || []);
    }

    function showDashboard() {
      $('pinGate').classList.add('hidden');
      $('dashboard').classList.remove('hidden');
      $('lockBtn').classList.remove('hidden');
    }

    function lockDashboard() {
      localStorage.removeItem(PIN_KEY);
      $('pinInput').value = '';
      $('pinGate').classList.remove('hidden');
      $('dashboard').classList.add('hidden');
      $('lockBtn').classList.add('hidden');
      exitEditMode();
    }

    $('lockBtn').onclick = lockDashboard;

    $('pinForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const pin = $('pinInput').value.trim();
      if (pin.length !== 4) { $('pinErr').textContent = 'Enter 4-digit PIN'; return; }
      localStorage.setItem(PIN_KEY, pin);
      $('unlockBtn').disabled = true;
      try {
        await api('/api/manual/' + SLUG + '/verify', 'POST', {});
        showDashboard();
        $('pinErr').textContent = '';
        await loadData();
      } catch {
        localStorage.removeItem(PIN_KEY);
        $('pinErr').textContent = 'Invalid PIN';
      } finally {
        $('unlockBtn').disabled = false;
      }
    });

    $('saveTimingsBtn').onclick = async () => {
      const btn = $('saveTimingsBtn');
      btn.disabled = true;
      setMsg('timingsMsg', 'Saving...', false);
      try {
        const data = await api('/api/manual/' + SLUG + '/update', 'POST', {
          openTimeDisplay: $('openTime').value,
          closeTimeDisplay: $('closeTime').value,
          tradingDays: $('tradingDays').value,
          status: $('status').value,
          saveToTable: false,
          updateLive: true
        });
        renderPreview(data.config);
        setMsg('timingsMsg', 'Saved!', false);
      } catch (err) {
        setMsg('timingsMsg', 'Error: ' + err.message, true);
      } finally {
        btn.disabled = false;
      }
    };

    $('saveResultBtn').onclick = async () => {
      const btn = $('saveResultBtn');
      btn.disabled = true;
      setMsg('resultMsg', 'Saving...', false);
      const date = $('resDate').value.trim();
      const open = $('resOpen').value.trim() || '***';
      const jodi = $('resJodi').value.trim() || '**';
      const close = $('resClose').value.trim() || '***';
      try {
        let data;
        if (editingRowId) {
          data = await api('/api/manual/' + SLUG + '/table', 'POST', {
            action: 'edit', id: editingRowId, date, open, jodi, close
          });
          exitEditMode();
          setMsg('resultMsg', 'Updated row for ' + date + '!', false);
        } else {
          data = await api('/api/manual/' + SLUG + '/update', 'POST', {
            date, open, jodi, close,
            status: $('status').value,
            saveToTable: true
          });
          const isBackfill = date < getTodayIST();
          setMsg('resultMsg', isBackfill ? 'Added to table for ' + date + '!' : 'Saved live & updated charts!', false);
        }
        if (data.config) renderPreview(data.config);
        renderTable(data.table || []);
      } catch (err) {
        setMsg('resultMsg', 'Error: ' + err.message, true);
      } finally {
        btn.disabled = false;
      }
    };

    $('resetTodayBtn').onclick = async () => {
      if (!confirm('Reset live homepage card to ***-**-*** (WAITING)? Your history table will NOT be deleted.')) return;
      const btn = $('resetTodayBtn');
      btn.disabled = true;
      setMsg('resultMsg', 'Resetting...', false);
      try {
        const data = await api('/api/manual/' + SLUG + '/update', 'POST', {
          open: '***', jodi: '**', close: '***', status: 'waiting',
          saveToTable: false, updateLive: true
        });
        renderPreview(data.config);
        $('status').value = 'waiting';
        $('resOpen').value = '***';
        $('resJodi').value = '**';
        $('resClose').value = '***';
        setMsg('resultMsg', 'Live card reset to ***-**-***', false);
      } catch (err) {
        setMsg('resultMsg', 'Error: ' + err.message, true);
      } finally {
        btn.disabled = false;
      }
    };

    $('saveLotteryBtn').onclick = async () => {
      const btn = $('saveLotteryBtn');
      const num = $('lotNumber').value.trim();
      if (!/^\\d{3}$/.test(num)) {
        setMsg('lotteryMsg', 'Enter a 3-digit number (000–999)', true);
        return;
      }
      // Publishing a 3-digit lottery number always sets DECLARED (visible on all pages).
      btn.disabled = true;
      setMsg('lotteryMsg', 'Saving lottery...', false);
      try {
        const data = await api('/api/manual/' + SLUG + '/update', 'POST', {
          lotteryNumber: num,
          lotteryDate: $('lotDate').value.trim() || getTodayIST(),
          lotteryTimeDisplay: $('lotTime').value.trim() || '08:00 PM',
          lotteryStatus: 'declared',
          saveToTable: false,
          updateLive: false
        });
        $('lotStatus').value = 'declared';
        if (data.config) renderPreview(data.config);
        setMsg('lotteryMsg', 'Lottery ' + num + ' published to all pages!', false);
      } catch (err) {
        setMsg('lotteryMsg', 'Error: ' + err.message, true);
      } finally {
        btn.disabled = false;
      }
    };

    $('lotteryTableBody').addEventListener('click', async (e) => {
      const btn = e.target.closest('button[data-lot-action]');
      if (!btn) return;
      const action = btn.dataset.lotAction;
      if (action === 'edit') {
        $('lotNumber').focus();
        $('lotNumber').select();
        setMsg('lotteryMsg', 'Edit number/time above and click Publish / Update Lottery.', false);
      } else if (action === 'delete') {
        if (!confirm('Delete the published lottery result from Market, Jodi, and Panel pages?')) return;
        btn.disabled = true;
        setMsg('lotteryMsg', 'Deleting...', false);
        try {
          const data = await api('/api/manual/' + SLUG + '/update', 'POST', {
            lotteryNumber: '***',
            lotteryDate: '',
            lotteryStatus: 'waiting',
            saveToTable: false,
            updateLive: false
          });
          $('lotNumber').value = '';
          $('lotStatus').value = 'declared';
          if (data.config) renderPreview(data.config);
          setMsg('lotteryMsg', 'Lottery deleted from all pages.', false);
        } catch (err) {
          setMsg('lotteryMsg', 'Error: ' + err.message, true);
        } finally {
          btn.disabled = false;
        }
      }
    });

    $('pinChangeForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const curPin = $('curPin').value.trim();
      const newPin = $('newPin').value.trim();
      const confirmPin = $('confirmPin').value.trim();
      if (!/^\\d{4}$/.test(newPin)) {
        setMsg('pinChangeMsg', 'New PIN must be exactly 4 digits (0-9)', true);
        return;
      }
      if (newPin !== confirmPin) {
        setMsg('pinChangeMsg', 'New PIN and Confirm PIN do not match', true);
        return;
      }
      const btn = $('changePinBtn');
      btn.disabled = true;
      setMsg('pinChangeMsg', 'Updating password...', false);
      try {
        await api('/api/manual/' + SLUG + '/pin', 'POST', { currentPin: curPin, newPin });
        localStorage.setItem(PIN_KEY, newPin);
        $('curPin').value = '';
        $('newPin').value = '';
        $('confirmPin').value = '';
        setMsg('pinChangeMsg', 'Password updated! New 4-digit PIN is active.', false);
      } catch (err) {
        setMsg('pinChangeMsg', 'Error: ' + err.message, true);
      } finally {
        btn.disabled = false;
      }
    });

    if (getPin()) {
      api('/api/manual/' + SLUG + '/verify', 'POST', {}).then(() => {
        showDashboard();
        loadData();
      }).catch(() => localStorage.removeItem(PIN_KEY));
    }
  </script>
</body>
</html>`;
}
