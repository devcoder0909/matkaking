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
  <span class="h8">KALYAN NIGHT</span>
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
assert.equal(parsedSample.results.length, 41);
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
  assert.ok(realParsed.matchedCount >= 35, `Expected >=35 matched markets, got ${realParsed.matchedCount}`);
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

// Regression tests: live ticker scoping, off-window partial results, weekend schedules, and broken-tbody charts
const { parseSourceHtml: parseHtml, isWithinLiveWindow: checkLiveWindow } = await import('../src/lib/results-parser.ts');
const { MARKETS_CATALOG: catalogList } = await import('../src/data/markets-catalog.ts');

const offWindowHtml = `
  <div class="lv-mc">Sabse Tezz Live Result Yahi Milega<br></div>
  <div class="tkt-val">
    <div><h4>MADHUR NIGHT</h4><span>166-3</span><p>08:30 PM &nbsp;&nbsp; 10:30 PM</p></div>
    <div><h4>SRIDEVI</h4><span>170-86-268</span><p>11:35 AM &nbsp;&nbsp; 12:35 PM</p></div>
  </div>
`;
// 2026-11-28 02:35 AM IST (UTC 2026-11-27T21:05:00Z): MADHUR NIGHT closed 4h earlier
const parsedOff = parseHtml(offWindowHtml, '2026-11-27T21:05:00.000Z');
const madhurOff = parsedOff.results.find((r) => r.slug === 'madhur-night');
assert.strictEqual(madhurOff?.status, 'closed', 'Off-window partial NNN-N outside lv-mc must be closed');
assert.strictEqual(parsedOff.results.filter((r) => r.status === 'live').length, 0, 'Must report 0 LIVE off-window');

// 2026-11-27 09:15 PM IST (UTC 2026-11-27T15:45:00Z): MADHUR NIGHT is inside open-close window on Friday
const parsedActive = parseHtml(offWindowHtml, '2026-11-27T15:45:00.000Z');
const madhurActive = parsedActive.results.find((r) => r.slug === 'madhur-night');
assert.strictEqual(madhurActive?.status, 'live', 'In-window partial NNN-N must be live');

// Explicit .lv-mc live ticker must stay scoped to .lv-mc without leaking into lower board
const scopedTickerHtml = `
  <div class="lv-mc"><span class="h8">MADHUR NIGHT</span><span class="h9">166-3</span></div>
  <div class="tkt-val"><h4>SUPREME DAY</h4><span>240-6</span><p>03:35 PM &nbsp;&nbsp; 05:35 PM</p></div>
`;
const parsedScoped = parseHtml(scopedTickerHtml, '2026-11-27T21:05:00.000Z');
assert.strictEqual(parsedScoped.results.find((r) => r.slug === 'madhur-night')?.status, 'live');
assert.strictEqual(parsedScoped.results.find((r) => r.slug === 'supreme-day')?.status, 'closed');

// Verify supreme-day timing and Mon-Sat vs Mon-Sun Sunday window behavior
const supremeDay = catalogList.find((m) => m.slug === 'supreme-day');
assert.ok(supremeDay && supremeDay.openTime === '15:35' && supremeDay.closeTime === '17:35');
assert.strictEqual(supremeDay.openTimeDisplay, '3:35 PM');
assert.strictEqual(supremeDay.closeTimeDisplay, '5:35 PM');

const timeBazar = catalogList.find((m) => m.slug === 'time-bazar');
const srideviMorning = catalogList.find((m) => m.slug === 'sridevi-morning');
assert.strictEqual(checkLiveWindow(timeBazar, '2026-11-29T08:00:00.000Z'), false, 'time-bazar (6d) must not be live on Sunday 1:30 PM IST');
assert.strictEqual(checkLiveWindow(srideviMorning, '2026-11-29T05:10:00.000Z'), true, 'sridevi-morning (7d) must be live on Sunday 10:40 AM IST');

// Stray mid-table </tbody> must not truncate rows after it (sridevi-jodi regression)
const strayTbodyHtml = `
  <table class="panel-chart chart-table">
    <tbody>
      <tr><td>11</td><td>22</td><td>33</td><td>44</td><td>55</td><td>66</td><td>77</td></tr>
      <tr><td>80</td><td>64</td><td>69</td><td>79</td><td>88</td><td>24</td><td>15</td></tr>
    </tbody>
    <tr><td>16</td><td>81</td><td>94</td><td>68</td><td>86</td><td></td><td></td></tr>
  </table>
`;
const strayOut = sanitizeChartTableHtml(strayTbodyHtml, 'jodi', true);
assert.ok(strayOut && strayOut.totalRows === 3 && strayOut.shownRows === 3, 'Must preserve all rows after stray </tbody>');
assert.ok(strayOut.html.includes('94'), 'Must retain latest row 94 after stray </tbody>');

// 6-day Panel header with first-week 5-day partial body must preserve all 6 days (bangalore-day regression)
const partial6dHtml = `
  <table class="panel-chart chart-table">
    <thead><tr><th>Date</th><th colspan="3">Mon</th><th colspan="3">Tue</th><th colspan="3">Wed</th><th colspan="3">Thu</th><th colspan="3">Fri</th><th colspan="3">Sat</th></tr></thead>
    <tbody><tr><td>23/11/2026<br/>to<br/>28/11/2026</td><td>1<br>2<br>3</td><td>60</td><td>4<br>5<br>6</td><td>1<br>2<br>3</td><td>60</td><td>4<br>5<br>6</td><td>1<br>2<br>3</td><td>60</td><td>4<br>5<br>6</td><td>1<br>2<br>3</td><td>60</td><td>4<br>5<br>6</td><td>1<br>2<br>3</td><td>60</td><td>4<br>5<br>6</td></tr></tbody>
  </table>
`;
const partial6dOut = sanitizeChartTableHtml(partial6dHtml, 'panel', false);
assert.ok(partial6dOut && partial6dOut.daysCount === 6 && partial6dOut.html.includes('Sat'), 'Must keep Sat header on 6-day market even with 5d partial body');

// Telegram publisher rules: only 8 selected markets, only live/closed in active window, no yesterday carry-over
const { isTelegramEligibleResult, isTelegramCronWindow, formatTelegramMessage, buildTelegramReplyMarkup, TELEGRAM_ALLOWED_SLUGS } = await import('../src/lib/telegram-service.ts');
assert.strictEqual(TELEGRAM_ALLOWED_SLUGS.size, 8, 'Must allow strictly the 8 selected markets');

const kalyanClosed = { market: 'KALYAN', slug: 'kalyan', open: '160', jodi: '74', close: '149', openTime: '3:45 PM', closeTime: '5:45 PM', timestamp: '2026-11-28T12:15:00.000Z', status: 'closed', isLiveTicker: false };
assert.strictEqual(isTelegramEligibleResult(kalyanClosed, '2026-11-28T12:15:00.000Z').eligible, false, 'Non-selected market must never publish to Telegram');

const kalyanMorningWait = { market: 'KALYAN MORNING', slug: 'kalyan-morning', open: '***', jodi: '**', close: '***', timestamp: '2026-11-28T06:30:00.000Z', status: 'waiting', isLiveTicker: false };
assert.strictEqual(isTelegramEligibleResult(kalyanMorningWait, '2026-11-28T06:30:00.000Z').eligible, false, 'Waiting result must never publish');

// 12:00 PM IST = 06:30 UTC (Kalyan Morning 11:59 AM - 12:59 PM live open)
const kalyanMorningLive = { market: 'KALYAN MORNING', slug: 'kalyan-morning', open: '459', jodi: '8*', close: '***', timestamp: '2026-11-28T06:30:00.000Z', status: 'live', isLiveTicker: true };
assert.strictEqual(isTelegramEligibleResult(kalyanMorningLive, '2026-11-28T06:30:00.000Z').eligible, true, 'Selected market live open must publish');

// 09:45 AM IST = 04:15 UTC (before Kalyan Morning opens: yesterday closed carry-over must be ignored)
const kalyanMorningClosed = { market: 'KALYAN MORNING', slug: 'kalyan-morning', open: '459', jodi: '80', close: '460', timestamp: '2026-11-28T04:15:00.000Z', status: 'closed', isLiveTicker: false };
assert.strictEqual(isTelegramEligibleResult(kalyanMorningClosed, '2026-11-28T04:15:00.000Z').eligible, false, 'Yesterday carry-over closed must not publish before close window');

// 01:02 PM IST = 07:32 UTC (just after Kalyan Morning 12:59 PM close)
assert.strictEqual(isTelegramEligibleResult(kalyanMorningClosed, '2026-11-28T07:32:00.000Z').eligible, true, 'Declared result inside close window must publish');
const kmMeta = catalogList.find(m => m.slug === 'kalyan-morning');
assert.ok(formatTelegramMessage(kalyanMorningClosed, kmMeta, '2026-11-28T07:32:00.000Z').includes('459 - 80 - 460'));
const kmMarkup = buildTelegramReplyMarkup(kalyanMorningClosed, kmMeta);
assert.strictEqual(kmMarkup.inline_keyboard.length, 2);
assert.ok(kmMarkup.inline_keyboard[0][0].url.includes('/panel-chart/kalyan-morning/'));

assert.strictEqual(isTelegramCronWindow('2026-11-28T04:30:00.000Z'), true, '10:00 AM IST is inside Telegram cron window');
assert.strictEqual(isTelegramCronWindow('2026-11-28T10:30:00.000Z'), false, '04:00 PM IST is outside morning Telegram cron window');

// Prediction engine: historical Jodi extraction, 8-market allowlist, Open-locked Close forecast, and HIT badges
const {
  PREDICTION_SLUGS,
  extractRecentDrawsFromJodiHtml,
  computeMarketPrediction,
  buildStaticBaselinePredictions,
} = await import('../src/lib/prediction-service.ts');
assert.strictEqual(PREDICTION_SLUGS.length, 8);
const sampleJodiChart = `
  <table class="panel-chart chart-table">
    <tbody>
      <tr><td>12</td><td>34</td><td>56</td><td>78</td><td>90</td><td>14</td><td>25</td></tr>
      <tr><td>47</td><td>48</td><td>49</td><td>41</td><td>42</td><td>43</td><td>45</td></tr>
    </tbody>
  </table>
`;
const parsedDraws = extractRecentDrawsFromJodiHtml(sampleJodiChart, 10);
assert.strictEqual(parsedDraws.length, 14);
const liveMadhuri = { market: 'MADHURI', slug: 'madhuri', open: '130', jodi: '4*', close: '***', timestamp: '2026-11-28T06:30:00.000Z', status: 'live', isLiveTicker: true };
const predLive = computeMarketPrediction('madhuri', parsedDraws, liveMadhuri, '2026-11-28T06:30:00.000Z');
assert.strictEqual(predLive.otc.length, 4);
assert.strictEqual(predLive.jodis.length, 6);
assert.strictEqual(predLive.pannas.length, 6);
assert.strictEqual(predLive.lockedOpenAnk, '4');
assert.strictEqual(predLive.closeAnks.length, 4);
assert.ok(predLive.closeJodis.every((j) => j.startsWith('4')), 'Live close Jodis must lock Open digit 4');
const baselinePreds = buildStaticBaselinePredictions();
assert.strictEqual(baselinePreds.predictions.length, 8);

// Lucky Number (Golden Ank & Final Ank) live source parsing
const luckyHtml = `
  <div class="f-pti">
    <h3>Today Lucky Number</h3>
    <div><h4>Golden Ank</h4><p>1-6-0-5</p></div>
    <div><h4>Final Ank</h4><div class="amthltg"><p>
      KALYAN MORNING - 0<br>
      SRIDEVI - 8<br>
      KALYAN - 2<br>
    </p></div></div>
  </div>
`;
const parsedLucky = parseHtml(luckyHtml, '2026-11-28T07:50:00.000Z');
assert.strictEqual(parsedLucky.luckyNumber?.goldenAnk, '1-6-0-5');
assert.strictEqual(parsedLucky.luckyNumber?.finalAnk.length, 3);
assert.strictEqual(parsedLucky.luckyNumber?.finalAnk[0].slug, 'kalyan-morning');
assert.strictEqual(parsedLucky.luckyNumber?.finalAnk[2].slug, 'kalyan');
assert.strictEqual(parsedLucky.luckyNumber?.finalAnk[2].digit, '2');

console.log('All parser tests passed!');
