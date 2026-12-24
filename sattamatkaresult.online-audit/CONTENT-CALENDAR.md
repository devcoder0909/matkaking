# Content Calendar & Optimization Cadence — `https://sattamatkaresult.online/`

**Horizon:** 12-Week Core Cycle + Quarterly Ongoing Governance (starting 2026-12-24, `032082b`)  
**Evidence Inputs:** `gsc-top-500.tsv` (500 queries · 71 clicks · 1,411 imp · 90.6% zero-click) + `keywords-master.txt` (100 terms)  
**Cadence Fit:** Live-results utility site — prioritize **surgical refreshes, E-E-A-T documentation, and snippet/CTR discipline** over high-volume low-value blog spam.

---

## 1. Priority GSC Opportunities & Exact Script Breakdown

### Top Zero-Click / Low-CTR Queries Driving This Calendar
| Query (GSC Top-500) | Clicks | Imp | Target Page | Action |
|---|---:|---:|---|---|
| `matka result` | 2 | 200 | `/` | **Hold & measure** `39feabd` (58c title / 156c meta / H1) for 14–28 days |
| `andhra night guessing today 143` | 0 | 48 | `/andhra-night-result/` ↔ `/matka-guessing/` | Bridge shipped (`032082b`); monitor CTR & refine intro snippet if flat after 28d |
| `matka result live` | 0 | 17 | `/` | Covered in H1 & title (`39feabd`); track alongside `matka result` |
| `kalyan final ank 147 143 guessing` *(3c/12i — protect)* + `kalyan final ank 147 143` *(0c/11i)* | 3 | 23 | `/matka-guessing/` ↔ `/kalyan-result/` | Keep statistical framing clean; consider concise 1-line bridge on `/kalyan-result/` in Wk 5–6 |
| `sitara final ank` | 0 | 10 | `/sitara-bazar-result/` ↔ `/matka-guessing/` | Bridge shipped (`032082b`); measure impressions/clicks |
| `kalyan result` | 0 | 9 | `/kalyan-result/` | Audit snippet clarity, open/close IST visibility & FAQ alignment (Wk 4–5) |
| `main bazar` / `milan night` / `sridevi` / `time bazar` / `madhur-*` | — | Core list | Market + Jodi/Panel pairs | Verify titles `≤ 60c`, meta `120–158c`, and guessing cross-links (Wk 5–8) |

### Verified Regional-Script Demand (`94 / 500` queries = **18.8%**)
| Script | Queries | Clicks | Imp | CTR | Current Coverage | Next Decision |
|---|---:|---:|---:|---:|---|---|
| **Devanagari (Hindi / Marathi)** | 38 | 2 | 78 | 2.56% | FAQ entries on `/` | Decision gate at Week 8 (`>2×` imp or rising clicks → `/hi/`) |
| **Gujarati** | 17 | 2 | 45 | 4.44% | FAQ entries on `/` | Decision gate at Week 8 (`>2×` imp or rising clicks → `/gu/`) |
| **Telugu** | 14 | 3 | 26 | **11.54%** | FAQ entries on `/` | Strongest regional CTR; prime first candidate for `/te/` if gate passes |
| **Kannada** | 9 | 0 | 18 | 0.00% | Monitor only | No dedicated hub until demand justifies |
| **Bengali** | 4 | 0 | 8 | 0.00% | Monitor only | No dedicated hub until demand justifies |
| **Tamil** | 4 | 0 | 4 | 0.00% | Monitor only | No dedicated hub until demand justifies |
| **Other non-ASCII** (e.g., `matkà`) | 8 | 0 | 23 | 0.00% | Monitor only | Do not spin accent-variant URLs |

---

## 2. 12-Week Execution Calendar

| Week | Focus Area | Deliverable / Page(s) | Primary Intent / Keyword Target | Success Metric / Gate |
|---|---|---|---|---|
| **Wk 1** | Indexing & Baseline | Request GSC indexing on `/`, `/matka-guessing/`, `/kalyan-result/`, `/andhra-night-result/`, `/sitara-bazar-result/`, `/mh13-main-bazar-result/`, and all 3 comparison guides | Force recrawl of `39feabd`, `64f3cbe`, `032082b` | All 9 URLs show *URL is on Google* with post-`032082b` crawl date |
| **Wk 1** | Bing & CWV Baseline | Complete Bing Webmaster verification → re-run `node scripts/submit-indexnow.mjs`; run PSI / CrUX on `/` | Microsoft Copilot / Bing discovery + field CWV baseline | IndexNow `HTTP 200`/`202` (no `403`); LCP/INP/CLS recorded |
| **Wk 2** | Do-No-Harm Hold | Monitor `/` & `/matka-guessing/` in GSC (**no title/meta edits** during settle window) | `matka result`, `matka result live`, `andhra night guessing today 143` | Impressions/position logged daily; zero accidental churn |
| **Wk 3** | Trust & E-E-A-T Content | Expand `/about/` with **Editorial & Data Methodology**, **Corrections Policy** (via `@MRTS777`), automated vs. `MH13 MAIN BAZAR` publishing disclosure, and visible `Last updated` stamp | Publisher E-E-A-T (`publisher.md` adaptation) | Clear methodology + corrections section live, no fake authors |
| **Wk 4** | 28-Day Snippet Review | Read GSC delta for `/` (`matka result`), `/andhra-night-result/`, `/sitara-bazar-result/`, `/matka-guessing/` | Validate `39feabd` + `032082b` CTR shift | Decide *hold* vs. single controlled meta-description test |
| **Wk 5** | Flagship Market Audit | Audit `/kalyan-result/`, `/main-bazar-result/`, `/milan-night-result/` content clarity, open/close IST display, FAQs, and `dateModified` | `kalyan result`, `main bazar`, `milan night`, `kalyan open close` | Zero bloat, crisp answer-first summary above fold, titles `≤ 60c` |
| **Wk 6** | Secondary Priority Audit | Audit `/sridevi-result/`, `/time-bazar-result/`, `/madhur-morning-result/`, `/madhur-day-result/` + `/sridevi-night-result/` | `sridevi chart`, `time bazar`, `madhur morning`, `madhur day` | Complete internal triangles (Result ↔ Jodi ↔ Panel ↔ Time Table) |
| **Wk 7** | Evergreen Guide & Schema Polish | Review `/matka-panna-patti-chart/` (`220patti`) & `/how-to-read-matka-result/`; add `datePublished` alongside `dateModified` on guides & 3 comparison pages | `220patti`, `how to read matka result`, GEO quotable definitions | Concise Q&A lead paragraphs + clean schema validation |
| **Wk 8** | Regional Decision Gate | Evaluate 60-day GSC regional-script data (Devanagari, Gujarati, Telugu) | `18.8%` non-ASCII demand | **If** imp > `2×` baseline or clicks ≥ `15`, draft `/te/` (+ `/hi/`, `/gu/`) brief with bidirectional `hreflang`; **else** refine homepage regional FAQs only |
| **Wk 9** | `2026 → 2027` Archive Prep | Check chart archive range copy, footer copyright year (auto via `new Date().getFullYear()`), `MH13 MAIN BAZAR` history table integrity, and `"As of ..."` stamps | Annual freshness signals (no fake date bumping) | Zero stale `"2026"` labels where `"2027"` applies |
| **Wk 10** | Comparison & `llms.txt` Refresh | Update `/free-matka-chart-portal-comparison/` date stamp + verify all facts still match live site (`189` markets, payload size, etc.); refresh `/llms.txt` if any hubs changed | `free dpboss alternative`, `jodi chart vs panel chart`, AI discovery | All 3 comparisons accurate & internally linked; `/llms.txt` current |
| **Wk 11** | GEO Citation Audit | Run manual citation check across Google AI Overviews, ChatGPT, Perplexity, and Bing Copilot for 10 benchmark queries (`satta matka result format`, `kalyan vs rajdhani timing`, `220 panna patti list`, etc.) | Standalone AI citation KPI (`publisher.md`) | Baseline table logged (cited / not cited / URL cited) |
| **Wk 12** | Quarterly Consolidation | Full site-wide automated audit (`569+` URLs), chart alignment spot-check (5d/6d/7d), drift check vs. `032082b`, review `MH13 MAIN BAZAR` live & lottery publishing consistency | Technical & quality-gate regression prevention | `0` broken links, `0` title/meta/canonical regressions, next-quarter plan set |

---

## 3. Ongoing Publishing Cadence (Post-Week 12)

| Frequency | Task | Owner / Channel |
|---|---|---|
| **Daily** | Publish accurate `MH13 MAIN BAZAR` Open/Close + `08:00 PM` Lottery via `/admin/mh13-main-bazar/` (zero mismatches between card & table) | Market Admin |
| **Weekly** | Spot-check Telegram alerts (`@dpboss_sattaresult_kalyanresult`) & `@MRTS777` inquiries for broken-chart reports or missing regional questions | Site Operator |
| **Monthly** | Export GSC query delta (top 500 + regional scripts + 3 comparison pages), track AI citation check (10 queries), check CrUX field CWV trend | SEO Review |
| **Quarterly** | Refresh `"As of ..."` stamps on comparison pages **only when facts are re-verified**; refresh `/llms.txt`; audit chart completeness (check if any of the 8 chart-less markets gained archives); run full `dist/` gate audit | Engineering / SEO |
| **Annually (Dec/Jan)** | `Year → Year+1` archive rollover check across chart metadata, `llms.txt`, comparison pages, and guides | Engineering / SEO |

---

## 4. Explicit "Never Target" Exclusion List

Do **not** create pages, headings, FAQs, or anchor text for these patterns (verified present in `keywords-master.txt` or `gsc-top-500.tsv`):

1. **Keyword-stuffed repetitions:** `kalyan matka result kalyan matka result kalyan matka result`, `kalyan matka chart kalyan matka chart`, `boss matka boss matka`, `final ank final ank`, `matka result matka result matka result`.
2. **Garbled misspellings / typo domains:** `kalan mataka chart com`, `matkarizalt`, `sattakalyanmatka`, `dpbossresults`, `saataa matka com`, `sataa matka kalyan com`, `boss matak com`, `madhur sataa matka com`.
3. **Competitor brand impersonation / deceptive terms:** Do not imply affiliation with `dpbossss.com` / `dpbossss.net` or claim `100% fix leak`, `guaranteed guessing`, or `paid fix game`.
4. **Unrelated verticals / third-party spam:** No `king satta king` Gali/Desawar doorway spam unless genuinely covered with verified records, no third-party coupons/affiliate sections (site-reputation-abuse protection).
5. **Thin single-query doorway pages:** Do not generate individual pages for `andhra night guessing today 143` or `sitara final ank` — handle them cleanly inside `/matka-guessing/` and the existing market-result cross-links.
