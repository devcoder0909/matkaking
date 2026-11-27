import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parseResultValue, parseSourceHtml, validateResultsPayload } from '../src/lib/results-parser.ts';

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

console.log('All parser tests passed!');
