# Full-Site SEO Audit Report — `https://sattamatkaresult.online/`

**Audit Date:** 2027-01-02  
**Business Type:** Live Results & Historical Charts Publisher (Satta Matka Reference Portal)  
**Scope:** All **147** active URLs live HTTP sweep + `dist/` static audit + `claude-seo` genuine tool checks (`sitemap_discovery.py`, `transport_check.py`, `agentic_check.py`, `page_checks.py`, `render_page.py`, `seo_updates.py`)  
**Repository HEAD:** `378108b` (plus local, uncommitted SWR latency fixes verified via build & unit test)

---

## Executive Summary

| Metric | Value | Status |
|---|---|---|
| **Measured SEO Health Score** | **87 / 100** *(weighted across 90% measured categories; Performance CWV field data not measured)* | Strong technical & on-page foundation |
| Live 147-URL Crawl | `147/147` HTTP `200`, `0` BAD, `0` missing SSR chart tables (`84/84`) | Pass |
| Live Latency (pre-fix) | `p50=678 ms`, `p90=1,659 ms`, `max=5,626 ms` (`18` URLs ≥ `1.5 s`) | **High — root cause fixed locally** |
| Warm vs. Cold `cfWorker` | Warm: `20 ms` (`/golden-ank/`), `97 ms` (`/panel-chart/kalyan/`). Cold: `1,041 ms` (`/`), `2.2–5.6 s` (chart misses) | **Fixed locally via non-blocking SWR** |
| Sitemap (`sitemap-0.xml`) | `147` unique URLs, `0` dupes, `0` invalid, `147/147` parity with `dist/` & `llms.txt` | Pass (`lastmod` `86.4%` identical post-edit, `91.2%` live pre-edit) |
| Transport / Security | TLSv1.3 (`54d` left), 1-hop `301` HTTP→HTTPS & `www`→apex, `0` Critical/High/Medium, `1` Low (`csp-weak`: `'unsafe-inline'`) | Pass |
| On-Page Quality (`147` URLs) | `0` bad `<title>` (`≤60`), `0` bad decoded `<meta description>` (`120–158`), `0` H1 errors, `0` canonical issues, `0` dup titles/descs | Pass |
| Internal Linking (`dist/`) | `0` orphans, `maxDepth = 1`, `avgInbound = 47.7`, `0` broken links | Pass |
| Structured Data | `0` invalid JSON-LD blocks, `0` `SoftwareApplication` on chart pages, `140` pages carry pre-existing `FAQPage` (`Info`) | Pass |
| AI / Agent Readiness | `agentic_check.py`: P0 `2 pass / 1 info`, P1 `4 pass / 1 info`; `llms.txt` `147/147`; `Content-Signal: search=yes, ai-input=yes, ai-train=no` | Pass |
| Backlinks / Google APIs | `google_auth.py`: `Tier -1` (no PSI/CrUX/GSC API); `backlinks_auth.py`: `Tier 0` (Common Crawl timed out, no Moz/Bing keys) | Not measured |

### Why `"Discovered – currently not indexed"` Is Happening

1. **Cold-cache `cfWorker` TTFB spikes (`1.0 s – 5.6 s`) — Fixed locally, pending deploy:** Googlebot auto-adjusts crawl rate downward on slow responses (there is no manual crawl-rate control in GSC since Jan 2024). Even though warm responses took `20–97 ms`, `getNativeChartHtml` (`CHART_TTL_SECONDS = 120`) and `getLiveResultsPayload` (`CACHE_TTL = 45`) blocked HTML SSR up to `2.0–2.2 s` waiting on upstream fetches even when cached fallback data was already in `caches.default`. Under concurrent crawling, 18 pages hit `1.6–5.6 s`.
2. **Post-prune & new-page pacing (expected):** The site pruned `569 → 147` URLs (`2026-12-28`, `153` slugs returning `410 Gone`) and launched 3 new pages (`/satta-matka-app-development/` on `2026-12-30`, `/golden-ank/` and `/final-ank/` on `2026-12-31`). Only 2–5 days have passed; Google commonly takes **1–3 weeks** to crawl and index newly discovered or recently consolidated URLs.
3. **Saturated `<lastmod>` dates (`91.2%` live / `86.4%` after local hub pinning):** Dynamic builds stamped `todayIstDate` on all non-static routes (`134/147` live; `127/147` locally after pinning the 4 market hub directories in `static-lastmod.json`). Google discounts `<lastmod>` when almost every URL shares one build timestamp.
4. **External authority (`Tier 0`):** Without Moz/Bing/GSC API credentials, backlink equity cannot be quantified here, and newly consolidated low-authority sites receive smaller crawl budgets than established portals. Note Google has **no Indexing API** for standard informational pages.

---

## Weighted Category Scores

| Category | Weight | Score | Key Evidence |
|---|---:|---:|---|
| **Technical SEO** | 22% | **84** | `147/147` HTTP `200`, `0` broken/redirected sitemap URLs, `153` retired slugs return `410`, TLSv1.3 + full security headers (`1` Low: `'unsafe-inline'` CSP). **Deductions:** live cold-cache `cfWorker` TTFB `1.0–5.6 s` (fixed locally via SWR), `lastmod` uniform share `91.2%` live (`86.4%` local), missing `observability.traces.enabled` in `wrangler.jsonc`. |
| **Content Quality** | 23% | **78** | Rich pillars (`/` `3,764w`, `/satta-matka-app-development/` `3,374w`, `/matka-guessing/` `1,195w`, `/golden-ank/` `990w`, `/final-ank/` `795w`), real-data SSR `.chart-stats-bar` on `84/84` chart pages. 5-gram template overlap stays healthy (`jodi`: `16.2%` avg / `32.5%` max; `panel`: `15.8%` avg / `31.4%` max; `result`: `11.0%` avg / `28.4%` max). Legal pages are `194–209w` (expected). Limited author/brand E-E-A-T beyond site pages & Telegram/WhatsApp contact. |
| **On-Page SEO** | 20% | **96** | `page_checks.py`: `47/47` passed on `/`. Across all `147` pages: `0` bad titles (`≤60`), `0` bad decoded descriptions (`120–158`), `0` H1 issues, `0` canonical mismatches, `0` duplicate titles/descriptions, `maxDepth=1`, `0` orphans. Minor: `mh13-main-bazar` pages have `6–8` inbound links vs `146` for catalog markets; `/satta-matka-app-development/` has `0` `<main>` inbound links (intentional footer-only per user choice; `146` footer inbound). |
| **Schema / Structured Data** | 10% | **92** | `0` invalid JSON-LD blocks across `147` pages; `0` `SoftwareApplication` on chart pages; `Dataset` + `BreadcrumbList` valid on `/panel-chart/kalyan/` and `/golden-ank/`; `Service` + `AggregateOffer` valid on `/satta-matka-app-development/`. **Info:** `140` pages contain pre-existing `FAQPage` (Google retired FAQ rich results for all sites on May 7, 2026; do not remove and do not add new). |
| **Performance (CWV)** | 10% | **Not measured** | No PSI/CrUX API credentials (`google_auth.py` `Tier: -1`). Lab observations: `avgHtmlBytes=97.6 KB`, `avgInlineCssBytes=43.9 KB` (`45%` of avg HTML; `/` `200 KB`, chart pages `170–195 KB` live), well under Googlebot's 2 MB HTML cap. |
| **AI Search Readiness** | 10% | **90** | `agentic_check.py`: P0 `2 pass / 1 info`, P1 `4 pass / 1 info`; `llms.txt` covers `147/147` active URLs; `robots.txt` declares `Content-Signal: search=yes, ai-input=yes, ai-train=no`; all primary data is server-side HTML. Lighthouse Agentic Browsing fraction was not run (Chromium not invoked; `render_page.py` used `mode_used: "raw"`). |
| **Images** | 5% | **92** | `0` missing `alt` attributes across `147` pages; self-hosted WebP screenshots (`110 KB` total across 7 app-dev images). |
| **TOTAL (measured 90%)** | **90%** | **87 / 100** | `(18.48 + 17.94 + 19.20 + 9.20 + 9.00 + 4.60) / 0.90 = 87.1` |

---

## Local Fixes Applied in This Audit (Not Yet Pushed/Deployed)

1. **[src/lib/chart-service.ts](file:///c:/Users/MSI/Desktop/sattaking/src/lib/chart-service.ts)** — Raised `CHART_TTL_SECONDS` `120 → 600` (10m) and enabled non-blocking SWR in `getNativeChartHtml` when `maxWaitMs` is set and cached `fallbackData` exists (`waitUntil` refreshes in background; response returns immediately).
2. **[src/lib/results-service.ts](file:///c:/Users/MSI/Desktop/sattaking/src/lib/results-service.ts)** — Enabled non-blocking SWR in `getLiveResultsPayload` when `options.maxWaitMs` is set and cached `fallbackData` exists (`stale` computed honestly from `lastSync > 10m`; `/api/results.json` and Telegram cron stay blocking for live freshness).
3. **[src/worker.ts](file:///c:/Users/MSI/Desktop/sattaking/src/worker.ts)** — Excluded `/how-to-read-matka-result/` from `needsResults` so it always gets `static` cache headers if invoked through the Worker.
4. **[src/data/static-lastmod.json](file:///c:/Users/MSI/Desktop/sattaking/src/data/static-lastmod.json)** — Pinned `/markets/`, `/morning-markets/`, `/day-markets/`, and `/night-markets/` to `2026-12-28` (reducing identical build-date share from `134/147` [`91.2%`] to `127/147` [`86.4%`]).

**Verification:** `npx tsc --noEmit` (pass), `npm run build` (`148` pages built cleanly), `wrangler deploy --dry-run` (`162.12 KiB / gzip 36.82 KiB`, pass), mocked Node SWR test (`SWR_TEST_PASS { dtChart: 76, dtRes: 2, chartFetches: 1, resultFetches: 3 }`), recursive `history.pushState|replaceState` scan (`0` hits in `src/`).

---

## Audit Notes & Limitations

- **Google update ledger freshness:** `seo_updates.py --since 2026-01 --limit 0 --json` reported `freshness.stale: true` (`last_verified: 2026-11-10`, `53` days old). Updates released after `2026-11-10` may be missing; verify at `https://status.search.google.com/` before attributing late-2026 shifts to any update. Notable confirmed 2026 events: May 2026 Core Update (May 21–Jun 2), June 2026 Spam Update (Jun 24–26), September 2026 Spam Update (Sep 24), Back-button hijacking spam policy (enforced since Jun 15, 2026 — clean on this site), FAQ rich results retired May 7, 2026.
- **Rendering:** `render_page.py` ran in `mode_used: "raw"` (`js_gap: null`; Chromium was not invoked). All SSR HTML checks confirmed full tables and metadata in raw responses.
- **Worker observability:** `wrangler.jsonc` sets `observability.enabled: true` without `observability.traces.enabled: true` (flagged per Cloudflare Workers review checklist).
- **Exact affected GSC URL list:** Not supplied in this prompt; once pasted, each URL can be checked individually against live headers, inbound links, and `<lastmod>`.
