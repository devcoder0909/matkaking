# SEO Strategy — `https://sattamatkaresult.online/`

**Plan Date:** 2026-12-24  
**Template Applied:** `publisher.md` (adapted for a real-time results & historical-archive portal)  
**Baseline Commit:** `032082b` (`origin/main`)  
**Companion Plans:** [SITE-STRUCTURE.md](./SITE-STRUCTURE.md) · [CONTENT-CALENDAR.md](./CONTENT-CALENDAR.md) · [IMPLEMENTATION-ROADMAP.md](./IMPLEMENTATION-ROADMAP.md) · [SEO-PLAN-AND-COMPETITOR-PAGES.md](./SEO-PLAN-AND-COMPETITOR-PAGES.md) *(existing competitor/comparison blueprint — cross-referenced, not duplicated)* · [FULL-AUDIT-REPORT.md](./FULL-AUDIT-REPORT.md) *(homepage baseline 82/100)*

> [!NOTE]
> Earlier root-level `SEO-PLAN.md` is superseded by this `sattamatkaresult.online-audit/` suite, which reflects the live post-`032082b` codebase (`569` indexable URLs including `MH13 MAIN BAZAR` and the 3 comparison guides).

---

## 1. Executive Summary & Current Baseline

`sattamatkaresult.online` is a free, zero-login, mobile-first Satta Matka live-results and historical-chart publisher running on Astro SSG + Cloudflare Workers (`X-Edge-Hydrated: 1`) + Cloudflare KV (`TELEGRAM_STATE_KV` for the manual `MH13 MAIN BAZAR` market and Telegram bot state).

| Dimension | Verified Baseline (2026-12-24, `032082b`) | Source |
|---|---|---|
| Homepage Audit Score | **82 / 100** (Technical `90`, On-Page `92`, Schema `88`, Content `76`, AI `72`, Images `74`, CWV `68`) | `FULL-AUDIT-REPORT.md` |
| Built HTML / Sitemap | **570** HTML files total · **569** indexable in `sitemap-0.xml` (1:1 parity) · `404.html` (`noindex`) · `/admin/*` & `/api/*` excluded | `dist/` + `sitemap-0.xml` |
| Market Coverage | **188** automated (`48` Morning, `72` Day, `68` Night) + **1** manual (`MH13 MAIN BAZAR`, Day + `08:00 PM` Lottery) = **189 total** | `src/data/markets.json` + KV |
| Chart Archives | **181** Jodi chart pages + **181** Panel chart pages (exact parity; **8** automated markets have result pages only) | `dist/` |
| GSC Top-500 (Last 3 mo.) | **500** queries · **71** clicks · **1,411** impressions · **5.03%** avg CTR · **453** zero-click (**90.6%**) | `gsc-top-500.tsv` |
| Regional Script Demand | **94 / 500** queries (**18.8%**) non-ASCII · **7** clicks · **202** impressions (Telugu **11.54%** CTR, Gujarati **4.44%**, Devanagari **2.56%**) | `gsc-top-500.tsv` |
| Homepage HTML Payload | `295,626` B static (`dist/index.html`) · `319,501` B live (~312 KB uncompressed) — primary CWV bottleneck | `dist/` + `fetch_page.py` |
| Core Technical & SEO Gates | **569 / 569** passing: titles `≤ 60` chars, meta `120–158` chars, single `<h1>`, self-canonical, valid JSON-LD, `0` orphans, `0` real broken links | Post-`032082b` audit |
| AI / Discovery Signals | `robots.txt` declares `Content-Signal: search=yes, ai-input=yes, ai-train=no`; `/llms.txt` live (`64f3cbe`); IndexNow key file `HTTP 200` (Bing `403` pending verification) | Live HTTP + `wrangler.jsonc` |

### Realistic Traffic Expectations

Previous goals requested reaching high-scale daily click targets (up to 1M/day). Search engines do not guarantee click volume from on-page optimization alone — traffic depends on domain authority, brand search demand, link equity, CTR, Core Web Vitals field scores, and competitive SERPs. This strategy focuses on **measurable compounding levers**: converting high-impression zero-click queries (`matka result`, `andhra night guessing today 143`, `kalyan`, `sitara`, regional scripts), improving CWV via CSS extraction, retaining repeat users through Telegram/PWA habits, and building authentic off-site authority.

---

## 2. Audience & Competitive Positioning

### Target Audience Segments
1. **Repeat Daily Result Checkers (IST peak windows: Morning, Day, Night)** — Want sub-second mobile loading, zero popups/redirects, live `Open-Jodi-Close` numbers immediately visible in the initial HTML, and quick filtering (`All` / `Morning` / `Day` / `Night`).
2. **Chart & Pattern Analysts** — Search historical `Jodi` and `Panel`/`Patti` records (`Kalyan`, `Main Bazar`, `Milan Day/Night`, `Rajdhani Night`, `Sridevi`, `MH13 MAIN BAZAR`) and require readable 5/6/7-day tables without horizontal mobile overflow.
3. **Final Ank / 143 / OTC Guessing Readers** — Account for **26 clicks / 316 impressions (8.23% CTR)** in GSC, with high-intent zero-click terms like `andhra night guessing today 143` (48 imp, 0 clicks) and `sitara final ank` (10 imp, 0 clicks).
4. **Regional-Language Mobile Users (India)** — **18.8%** of GSC queries use non-ASCII scripts (Devanagari 38q, Gujarati 17q, Telugu 14q, Kannada 9q, Bengali 4q, Tamil 4q).

### Competitive Moat & Comparison Strategy
Full competitor/comparison page blueprints live in [SEO-PLAN-AND-COMPETITOR-PAGES.md](./SEO-PLAN-AND-COMPETITOR-PAGES.md) (all 3 comparison pages shipped in `64f3cbe` and linked site-wide in `Footer.astro` in `032082b`):
- `/jodi-chart-vs-panel-chart/` — Educational format matrix + worked example + top 10 chart links.
- `/kalyan-chart-vs-rajdhani-night-chart/` — IST schedule, trading-days (`6d` vs `5d`), and archive-depth matrix.
- `/free-matka-chart-portal-comparison/` — Objective checklist comparing SattaMatkaResult.online (verified facts only, "As of December 2026") against general legacy ad-heavy portal traits.

**Core Differentiators (verifiable only):** Zero login & zero popups; edge SSR live HTML (`X-Edge-Hydrated: 1`); mobile zero-scroll normalized 5/6/7-day charts (multi-row `<thead>` & double-`%` width bugs fixed); statistical frequency framing with zero fake "100% fix leak" claims; early regional-script FAQ coverage; strict security headers (HSTS, CSP, `X-Frame-Options`, `X-Content-Type-Options`).

---

## 3. Keyword Strategy & GSC Insights

### Demand Clusters (from `gsc-top-500.tsv` + `keywords-master.txt`)
- **Exact overlap between `keywords-master.txt` (100 terms) and GSC Top-500:** Only **6** exact queries — meaning real search demand skews heavily toward long-tail chart, timing, guessing, and regional-script phrases.

| GSC Cluster | Clicks | Impressions | CTR | Strategic Action |
|---|---:|---:|---:|---|
| Panel / Chart / Timing | 24 | 153 | **15.69%** | Defend top rankings; keep normalized tables fast & clean; cross-link comparison pages |
| Specific Non-Kalyan Markets | 20 | 219 | **9.13%** | Expand concise OTC/chart bridges on `andhra-night`, `sitara-bazar`, `milan-night`, `sridevi`, `madhur-*` |
| Final Ank / 143 / Guessing / OTC | 26 | 316 | **8.23%** | Strengthen `/matka-guessing/` ↔ market-page loops (`032082b` shipped Andhra Night & Sitara bridges) |
| DPBoss Variants | 8 | 106 | **7.55%** | Natural coverage only on `/` & `/free-matka-chart-portal-comparison/` (no typo domains) |
| Kalyan Cluster | 15 | 345 | **4.35%** | Protect `/kalyan-result/` + `/jodi-chart/kalyan/` + `/panel-chart/kalyan/` + `/kalyan-chart-vs-rajdhani-night-chart/` |
| Matka Result / Live Head Terms | 29 | 970 | **2.99%** | Monitor `39feabd` title/H1/meta update for 14–28 days before re-editing |
| Non-ASCII Regional Scripts (94q) | 7 | 202 | **3.47%** | Telugu leads (**11.54%** CTR); test FAQ impressions before committing to `/hi/`, `/gu/`, `/te/` hubs |

*(Note: Individual queries can belong to multiple topical clusters, so cluster totals intentionally exceed 71/1,411.)*

### Keyword Governance Rules
- **Target:** Clean intent-aligned terms from `keywords-master.txt` (47/71 clean non-spam already woven naturally onto `/`) and verified GSC opportunities.
- **Never Target:** Repeated spam concatenations (e.g., `kalyan matka result kalyan matka result kalyan matka result`), gibberish misspellings (`kalan mataka chart com`, `matkarizalt`), trademark-squatting typo URLs, or "100% leak / fix game" claims.

---

## 4. Publisher E-E-A-T & Policy Adaptation (`publisher.md`)

Traditional newsrooms rely on named reporters and `NewsArticle` schema. A real-time results & archive portal must apply **adapted, honest publisher trust standards** — never fabricate personas or credentials:

1. **Transparent Editorial & Data Methodology (next high-ROI trust win on `/about/`):**
   - Document *how* automated market records are aggregated and refreshed (45s TTL / edge hydration), *how* `MH13 MAIN BAZAR` is manually published and audited, and *how* Jodi/Ank modulo-10 math is verified.
   - Add a clear **Corrections & Reporting Policy** (how discrepancies in historical rows are reported via `@MRTS777` and corrected, with visible "Last updated" dates).
   - Explicitly preserve the **Informational Disclaimer** (no wagering, no paid tips, no financial transactions).
2. **Authentic Brand Entity (live in `64f3cbe`):**
   - `Organization` schema includes `sameAs` (`https://t.me/dpboss_sattaresult_kalyanresult`, `https://t.me/MRTS777`) and `contactPoint` (`English`, `Hindi`, `Gujarati`, `Telugu`).
   - Do **not** add fictional `Person` author bios, fake credentials, or synthetic `AggregateRating` markup.
3. **2025–2026 Publisher Policy Guardrails:**
   - **Google News / Discover:** Manual Google News submission ended (March 2025); inclusion is automatic based on content quality & originality. Note that Satta Matka / gambling-adjacent verticals face elevated Discover/policy sensitivity — prioritize factual reference tables, original guides, and fast mobile UX.
   - **Site Reputation Abuse Risk:** Do **not** host third-party affiliate inserts, sponsored tipster sections, or unvetted guest posts on subdomains/subfolders (Google enforces site-reputation-abuse policies strictly, with EEA-specific separation rules effective 2026-08-30). Keep 100% first-party utility content.
   - **Ad Hygiene (`ads.txt`):** Keep `ads.txt` empty or omitted until genuine ad monetization is configured; never deploy deceptive interstitials or popups that break CLS/INP and erode the core zero-popup moat.

---

## 5. GEO & AI Search Readiness

| Signal | Status (`032082b`) | Planned Enhancement |
|---|---|---|
| Crawler Access & `Content-Signal` | ✅ Live (`search=yes, ai-input=yes, ai-train=no`) | Keep `robots.txt` aligned with policy; never block Googlebot/Bingbot/answer-engine retrieval agents unintentionally |
| `/llms.txt` Discovery File | ✅ Live (`64f3cbe`, excluded from Worker in `wrangler.jsonc`) | Refresh quarterly when adding hubs, comparison pages, or manual markets |
| Quotable Structured Tables | ✅ Spotlight table, IST Time Table, comparison matrices, 5/6/7d charts | Keep concise "As of [Month Year]" stamps on comparison pages & data tables |
| Q&A Passage Structure | ✅ `FAQPage` JSON-LD + regional-script FAQs on `/` | Expand concise definition-first answers on guide/chart hub pages |
| Schema Completeness | ✅ 11-type `@graph` on `/` (`Organization` + `sameAs`, `WebSite` + `SearchAction`, `ItemList`, `FAQPage`) | Add `datePublished` alongside `dateModified` on key evergreen guides & comparisons |
| Agentic Accessibility | ✅ Marquee duplicates marked `aria-hidden="true" tabindex="-1"` (`64f3cbe`) | Re-run `agentic_check.py` when Lighthouse timeout allows to capture baseline Agentic Browsing fraction |
| **Standalone AI KPI** | Not yet tracked | Log monthly citation checks across Google AI Overviews, ChatGPT, Perplexity, and Bing Copilot for 10 seed queries |

---

## 6. Technical Foundation Summary

- **Hosting & Rendering:** Cloudflare Workers (`src/worker.ts`) wrapping static Astro `dist/` assets with `HTMLRewriter` edge hydration (`X-Edge-Hydrated: 1`) for live numbers, `MH13 MAIN BAZAR` card/lottery bar, and live-market counts.
- **Static Bypass (`wrangler.jsonc`):** `25`+ explicit `!/...` exclusions bypass the Worker for assets, sitemaps, `llms.txt`, trust pages, hub indexes, and the 3 comparison guides (plus `/how-to-read-matka-result/`).
- **Schema Plan by Page Type:**
  - `/` → `Organization` (`sameAs`, `contactPoint`), `WebSite` + `SearchAction`, `CollectionPage`, `ItemList` (`MH13 MAIN BAZAR` at pos. 1), `FAQPage`.
  - Market Result (`*-result`) → `WebPage`, `BreadcrumbList`, `FAQPage` (where present).
  - Jodi & Panel Charts → `WebPage`, `BreadcrumbList` (+ clean `<table>` semantics).
  - Comparison Guides → `WebPage`, `BreadcrumbList`, `FAQPage` (no fake `Product` / `AggregateRating`).
  - `/admin/*` & `/api/*` → Excluded from sitemap; `X-Robots-Tag: noindex, nofollow`.
- **Core Web Vitals Focus (Mobile-First):**
  - Static homepage HTML is `295,626` bytes (~289 KB); live hydrated HTML is `319,501` bytes (~312 KB). Root cause: ~2,100 lines of inlined CSS in `BaseLayout.astro` + 189 cards + marquee loops + 14.7 KB JSON-LD.
  - Priority engineering fix (Phase 2): extract shared/non-critical CSS into an immutable hashed stylesheet while keeping critical above-the-fold CSS inlined — preserving the flat 189-market list the user requested.
  - Confirm `GET /` (not just `HEAD`) returns fresh edge-hydrated HTML and not stale cached output.
  - Target field CWV (CrUX): **LCP ≤ 2.5s**, **INP ≤ 200ms**, **CLS ≤ 0.1**.
- **Search Discovery:** Verify domain in Bing Webmaster Tools to clear IndexNow `HTTP 403 SiteVerificationNotCompleted`, then re-run `node scripts/submit-indexnow.mjs` (Microsoft Copilot citations draw directly from the Bing index).

---

## 7. KPI Targets (`Baseline → 3M → 6M → 12M`)

*Targets below are planning benchmarks conditional on execution, Bing/GSC verification, and organic link growth — not guaranteed outcomes.*

| Metric | Baseline (Dec 2026) | 3 Month | 6 Month | 12 Month |
|---|---:|---:|---:|---:|
| GSC Clicks (Top-500 / 90d rolling) | 71 clicks / 1,411 imp | 200–350 clicks | 600–1,200 clicks | 2,000–5,000+ clicks |
| `matka result` CTR (200 imp baseline) | 1.0% (2/200) | 2.5–3.5% | 4.0–5.5% | 5.5%+ |
| Zero-Click Query Share (Top-500) | 90.6% (453/500) | < 82% | < 74% | < 65% |
| Regional-Script Clicks (90d) | 7 clicks / 202 imp | 20–35 clicks | 60–120 clicks *(gate for `/hi/`, `/gu/`, `/te/`)* | 200–500+ clicks |
| Indexed Pages (Sitemap Parity) | 569 / 569 (100%) | 569+ (100%) | 572–580+ *(conditional regional hubs)* | 580+ (100%, 0 thin bloat) |
| Homepage HTML Payload (uncompressed) | 289 KB static / 312 KB live | **< 160 KB** (CSS split) | **< 140 KB** | **< 140 KB** |
| Core Web Vitals (CrUX Field, Mobile) | *Not yet collected* | Baseline logged via PSI/CrUX | LCP ≤ 2.5s · INP ≤ 200ms · CLS ≤ 0.1 | All Good (`≥ 75%` visits) |
| Repeat / Direct Engagement | *GA4 / CF Beacon optional* | Telegram + PWA baseline logged | +25% repeat-visit / Telegram clicks | +60% repeat-visit / Telegram clicks |
| AI Overview / Answer-Engine Citations | *Not yet tracked* | 10-query manual benchmark | Present in ≥ 2/10 tracked queries | Present in ≥ 4/10 tracked queries |
| Domain Authority / Brand Mentions | Early-stage | Bing + GSC verified; brand profiles synced | Organic mentions on community/directory refs | Steady clean referring domains (zero link schemes) |

---

## 8. Success Criteria, Dependencies & Risk Mitigation

- **Dependencies:** External GSC URL Inspection/indexing requests, Bing Webmaster Tools domain verification (unlocks IndexNow), PageSpeed Insights / CrUX field baseline, optional Cloudflare Web Analytics (`PUBLIC_CF_BEACON_TOKEN`) or GA4 (`PUBLIC_GA4_ID`) env vars.
- **Risks & Mitigations:**
  - *Risk: Unstable CTR from over-editing titles.* → **Mitigation:** Lock `/` and `/matka-guessing/` titles for 14–28 days post-`39feabd` before testing variants.
  - *Risk: Gambling/policy/Discover sensitivity.* → **Mitigation:** Maintain zero-wagering informational framing, no "fix/leak" claims, no paid-tip funnels, and transparent disclaimers.
  - *Risk: Thin-content / doorway bloat from premature regional/typo pages.* → **Mitigation:** Gate `/hi/`, `/gu/`, `/te/` behind real GSC growth; never build typo/concatenation URLs.
  - *Risk: HTML weight regression hurting mobile LCP.* → **Mitigation:** Enforce payload check on every build in Phase 2+ once CSS extraction lands.
  - *Risk: Manual KV market drifting from static counts/labels.* → **Mitigation:** Align `Footer.astro` & filter-chip counts (`188` vs `189`) in Phase 2 and verify sitemap/schema parity on each build.
