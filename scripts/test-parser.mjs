import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parseResultValue, parseSourceHtml, validateResultsPayload } from '../src/lib/results-parser.ts';
import { sanitizeChartTableHtml } from '../src/lib/chart-service.ts';

// 1. Unit tests for parseResultValue across all formats
assert.deepEqual(parseResultValue('459-80-460'), {
  open: '459',
  jodi: '80',
  close: '460',
  raw: '459-80-460',
  status: 'closed',
});

assert.deepEqual(parseResultValue('479-0'), {
  open: '479',
  jodi: '0*',
  close: '***',
  raw: '479-0*-***',
  status: 'live',
});

assert.deepEqual(parseResultValue('479-0*'), {
  open: '479',
  jodi: '0*',
  close: '***',
  raw: '479-0*-***',
  status: 'live',
});

assert.deepEqual(parseResultValue('479-0-***'), {
  open: '479',
  jodi: '0*',
  close: '***',
  raw: '479-0*-***',
  status: 'live',
});

assert.deepEqual(parseResultValue('479-**-***'), {
  open: '479',
  jodi: '**',
  close: '***',
  raw: '479-**-***',
  status: 'live',
});

assert.deepEqual(parseResultValue('Loading...'), {
  open: '***',
  jodi: '**',
  close: '***',
  raw: '***-**-***',
  status: 'waiting',
});

assert.deepEqual(parseResultValue('WAIT'), {
  open: '***',
  jodi: '**',
  close: '***',
  raw: '***-**-***',
  status: 'waiting',
});

assert.equal(parseResultValue('<script>alert(1)</script>'), null);
assert.equal(parseResultValue('invalid-text'), null);

// 2. Test merge priority: if lv-mc lags at live (479-0) while tkt-val already updated to closed (479-06-268), closed must win
const sampleHtml = `
<div class="lv-mc">
  <span class="h8">RAJDHANI NIGHT</span>
  <span class="h9">479-0</span>
  <span class="h8">KALYAN RANI</span>
  <span class="h9">loading...</span>
</div>
<div class="tkt-val">
  <div class="bg-ylw">
    <h4>KALYAN MORNING</h4>
    <span>459-80-460</span>
    <p>11:59 AM &nbsp;&nbsp; 12:59 PM</p>
  </div>
  <div>
    <h4>RAJDHANI NIGHT</h4>
    <span>479-06-268</span>
    <p>09:35 PM &nbsp;&nbsp; 11:45 PM</p>
  </div>
  <div>
    <h4>MAIN BAZAR</h4>
    <span>468-8</span>
    <p>10:00 PM &nbsp;&nbsp; 12:10 AM</p>
  </div>
</div>
`;

const parsedSample = parseSourceHtml(sampleHtml, '2026-11-27T18:30:00.000Z');
assert.equal(parsedSample.matchedCount, 4);
assert.equal(parsedSample.results.length, 188);
assert.equal(validateResultsPayload(parsedSample.results), true);

const km = parsedSample.results.find((r) => r.slug === 'kalyan-morning');
assert.equal(km?.raw, '459-80-460');
assert.equal(km?.status, 'closed');

const rn = parsedSample.results.find((r) => r.slug === 'rajdhani-night');
assert.equal(rn?.raw, '479-06-268');
assert.equal(rn?.status, 'closed');
assert.equal(rn?.isLiveTicker, true);

const mb = parsedSample.results.find((r) => r.slug === 'main-bazar');
assert.equal(mb?.open, '468');
assert.equal(mb?.jodi, '8*');
assert.equal(mb?.close, '***');
assert.equal(mb?.status, 'live');

// 3. Optional real snapshot test if scratch file exists locally
const scratchPath = path.resolve(
  'C:/Users/MSI/.gemini/antigravity/brain/81b6f2c6-f290-442d-a1de-5ccd81a5937e/scratch/dpbossss_full.html'
);
if (fs.existsSync(scratchPath)) {
  const realHtml = fs.readFileSync(scratchPath, 'utf8');
  const realParsed = parseSourceHtml(realHtml, '2026-11-27T18:30:00.000Z');
  console.log(`Real source snapshot matched ${realParsed.matchedCount}/${realParsed.results.length} markets.`);
  assert.ok(realParsed.matchedCount >= 180, `Expected >=180 matched markets, got ${realParsed.matchedCount}`);
  assert.equal(validateResultsPayload(realParsed.results), true);
}

// 4. Chart sanitizer test: preserve trailing unclosed <tr> current-week row (e.g. Kalyan Morning 23/11/2026)
const unclosedPanelSample = `
<table class="panel-chart">
  <thead><tr><th>Date</th><th>Mon</th><th>Tue</th><th>Wed</th><th>Thu</th><th>Fri</th><th>Sat</th><th>Sun</th></tr></thead>
  <tbody>
    <tr>
      <td>16/11/2026<br/>to<br/>22/11/2026</td>
      <td>2<br>2<br>8</td><td>22</td><td>6<br>7<br>9</td>
      <td>2<br>8<br>8</td><td>80</td><td>1<br>2<br>7</td>
      <td>3<br>4<br>7</td><td class="r">49</td><td>4<br>6<br>9</td>
      <td>3<br>6<br>6</td><td>58</td><td>1<br>3<br>4</td>
      <td>3<br>9<br>0</td><td>25</td><td>2<br>6<br>7</td>
      <td>2<br>7<br>0</td><td>95</td><td>6<br>9<br>0</td>
      <td>1<br>4<br>7</td><td>28</td><td>3<br>6<br>9</td>
    </tr>
    <tr>
      <td>23/11/2026<br/>to<br/>29/11/2026</td>
      <td>1<br>3<br>5</td><td>95</td><td>4<br>5<br>6</td>
      <td class="r">6<br>6<br>0</td><td class="r">27</td><td class="r">1<br>2<br>4</td>
      <td>1<br>3<br>0</td><td>43</td><td>3<br>3<br>7</td>
      <td>2<br>3<br>7</td><td>28</td><td>5<br>6<br>7</td>
      <td>4<br>5<br>9</td><td>80</td><td>4<br>6<br>0</td>
  </tbody>
</table>`;
const chartOut = sanitizeChartTableHtml(unclosedPanelSample, 'panel', false);
assert.ok(chartOut, 'Chart output must not be null');
assert.equal(chartOut.totalRows, 2, 'Expected both completed week and unclosed current week');
assert.equal(chartOut.daysCount, 7, 'Expected 7-day panel layout');
assert.ok(chartOut.html.includes('<colgroup>'), 'Expected responsive <colgroup> in panel table');
assert.ok(chartOut.html.includes('23/11/2026'), 'Latest unclosed week date must be present');
assert.ok(chartOut.html.includes('4<br>5<br>9'), 'Latest Open Panna 459 must be present');
assert.ok(chartOut.html.includes('80'), 'Latest Jodi 80 must be present');
assert.ok(chartOut.html.includes('4<br>6<br>0'), 'Latest Close Panna 460 must be present');

// CPU budget benchmark: 720-row 6-day Panel table in default (!full) mode must finish well inside Cloudflare 10ms limit
const bigRowHtml = '<tr><td>23/11/2026<br/>to<br/>28/11/2026</td>' + '<td>1<br>2<br>3</td><td>60</td><td>4<br>5<br>6</td>'.repeat(6) + '</tr>';
const bigTableHtml = `<table class="panel-chart"><thead><tr><th>Date</th><th>Mon</th><th>Tue</th><th>Wed</th><th>Thu</th><th>Fri</th><th>Sat</th></tr></thead><tbody>${bigRowHtml.repeat(720)}</tbody></table>`;
const t0 = performance.now();
const bigRecent = sanitizeChartTableHtml(bigTableHtml, 'panel', false);
const elapsedMs = performance.now() - t0;
console.log(`720-row Panel SSR (!full) sanitized in ${elapsedMs.toFixed(2)}ms`);
assert.ok(bigRecent && bigRecent.shownRows === 208 && bigRecent.totalRows === 720);
assert.ok(elapsedMs < 10, `Expected <10ms SSR parse CPU for 720-row chart, got ${elapsedMs.toFixed(2)}ms`);

console.log('All parser tests passed!');
