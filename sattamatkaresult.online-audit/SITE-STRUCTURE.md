# Site Structure & URL Architecture — `https://sattamatkaresult.online/`

**Verified Against:** `dist/` build & `dist/sitemap-0.xml` at commit `032082b` (2026-12-24)  
**Totals:** **570** HTML files in `dist/` = **569** indexable URLs in `sitemap-0.xml` (1:1 exact match, zero mismatches) + **1** `404.html` (`noindex`).  
**Non-Indexed Operational Routes (Worker-only):** `/admin/mh13-main-bazar/` & `/api/*` (`X-Robots-Tag: noindex, nofollow`, absent from sitemap).

---

## 1. Visual Architecture

```mermaid
flowchart TD
    HOME["/ (Homepage — 189 Live Cards, Flat Sorted)"]

    HOME --> SESSIONS["Session Hubs (3)"]
    HOME --> PILLARS["Pillar & Reference Hubs (7)"]
    HOME --> COMPARE["Comparison Guides (3)"]
    HOME --> MANUAL["Manual Market: MH13 MAIN BAZAR (3)"]
    HOME --> TRUST["Trust & Legal Pages (4)"]

    SESSIONS --> SM["/morning-markets/ (48)"]
    SESSIONS --> SD["/day-markets/ (73 incl. MH13)"]
    SESSIONS --> SN["/night-markets/ (68)"]

    PILLARS --> PM["/markets/"]
    PILLARS --> PT["/satta-matka-time-table/"]
    PILLARS --> PG["/matka-guessing/"]
    PILLARS --> PP["/matka-panna-patti-chart/"]
    PILLARS --> PH["/how-to-read-matka-result/"]
    PILLARS --> PJ["/jodi-chart/"]
    PILLARS --> PL["/panel-chart/"]

    COMPARE --> C1["/jodi-chart-vs-panel-chart/"]
    COMPARE --> C2["/kalyan-chart-vs-rajdhani-night-chart/"]
    COMPARE --> C3["/free-matka-chart-portal-comparison/"]

    MANUAL --> MR["/mh13-main-bazar-result/"]
    MANUAL --> MJ["/jodi-chart/mh13-main-bazar/"]
    MANUAL --> MP["/panel-chart/mh13-main-bazar/"]

    SM --> RES["Automated Result Pages (188)"]
    SD --> RES
    SN --> RES
    PJ --> JODI["Automated Jodi Charts (180)"]
    PL --> PANEL["Automated Panel Charts (180)"]
    RES <--> JODI
    RES <--> PANEL
    PG <-->|"OTC / 143 bridges"| RES
```

---

## 2. Exact Page Inventory (`569` Indexable + `1` `404` + Excluded)

| Tier | Silo / Route Pattern | Count | Sitemap | Worker Hydration | Notes |
|---|---|---:|:---:|:---:|---|
| **Tier 1** | `/` | **1** | Yes | Yes (`/*`) | Flat sorted list (`MH13 MAIN BAZAR` first + 62 priority + 126 chronological = 189 live cards), spotlight table, regional FAQs, `ItemList` |
| **Tier 2** | Session hubs: `/morning-markets/`, `/day-markets/`, `/night-markets/` | **3** | Yes | Yes (`/*`) | Automated `48` Morning / `72` Day / `68` Night + `MH13 MAIN BAZAR` (Day) = `48` / `73` / `68` |
| **Tier 2** | Pillar/reference hubs: `/markets/`, `/satta-matka-time-table/`, `/matka-guessing/`, `/matka-panna-patti-chart/`, `/how-to-read-matka-result/`, `/jodi-chart/`, `/panel-chart/` | **7** | Yes | Mixed (see §4) | Core evergreen guides, directory, IST schedule, guessing hub, chart hub indexes |
| **Tier 3** | Comparison guides: `/jodi-chart-vs-panel-chart/`, `/kalyan-chart-vs-rajdhani-night-chart/`, `/free-matka-chart-portal-comparison/` | **3** | Yes | Static (`!/...`) | Shipped in `64f3cbe`, linked site-wide in `Footer.astro` (`032082b`) |
| **Tier 3** | Manual market (`MH13 MAIN BAZAR`): `/mh13-main-bazar-result/`, `/jodi-chart/mh13-main-bazar/`, `/panel-chart/mh13-main-bazar/` | **3** | Yes | Yes (KV) | Includes `ManualLotteryBar` (`08:00 PM` lottery, isolated from Matka result table); universal chart styling |
| **Tier 3** | Automated market result pages: `/[slug]-result/` | **188** | Yes | Yes (`/*`) | `188` automated + `1` manual = **189** market result pages (`190` dirs ending in `-result` when counting `/how-to-read-matka-result/`) |
| **Tier 3** | Automated Jodi chart pages: `/jodi-chart/[slug]/` | **180** | Yes | Yes (KV/cache) | `180` automated + `1` manual = **181** total |
| **Tier 3** | Automated Panel chart pages: `/panel-chart/[slug]/` | **180** | Yes | Yes (KV/cache) | `180` automated + `1` manual = **181** total |
| **Trust** | `/about/`, `/disclaimer/`, `/privacy/`, `/terms/` | **4** | Yes | Static (`!/...`) | Phase 2 will expand `/about/` with methodology & corrections policy |
| — | **Total Indexable (`sitemap-0.xml`)** | **569** | **569 / 569** | — | Zero orphans, zero missing/extra sitemap entries |
| Non-index | `/404.html` | **1** | No | Static (`!/404.html`) | `noindex` |
| Excluded | `/admin/mh13-main-bazar/`, `/api/*` | — | No | Yes (Worker) | `X-Robots-Tag: noindex, nofollow`; PIN-protected single-market admin + JSON/chart endpoints |

**Sum verification:** `1 + 3 + 7 + 3 + 3 + 188 + 180 + 180 + 4 = 569` indexable pages (`+ 1` `404.html` = `570` total HTML files in `dist/`).

### 8 Automated Markets Without Historical Jodi/Panel Charts
Only `/[slug]-result/` exists for these 8 slugs (exact Jodi ↔ Panel parity holds for all other 181 markets):
`kalyan-king`, `kalyan-raja`, `kalyan-rani`, `samskara-day`, `samskara-night`, `thalaiva-morning`, `thalaiva-night`, `thalaiva`.
*Do not create empty placeholder chart pages for these (thin-content gate).* Add chart routes only if upstream historical archives become available.

---

## 3. Known Static Count Drift (`188` vs `189`) to Reconcile in Phase 2

Verified directly against `src/data/markets.json`, `dist/index.html`, and `src/components/Footer.astro`:
- `src/data/markets.json` holds **188 automated markets**: `Morning (48)`, `Day (72)`, `Night (68)`.
- Adding the 1 KV-backed manual market (`MH13 MAIN BAZAR`, Day) brings live totals to **189**: `Morning (48)`, `Day (73)`, `Night (68)`.
- **Current UI drift:**
  - `Footer.astro` line 37 says `Day Markets (73)` (includes manual), while lines 39, 42, and 92 still say `IST Time Table (188)`, `All 188 Markets`, and `across 188 markets`.
  - Homepage filter chips (`dist/index.html`) say `All (188)`, `Morning (48)`, `Day (72)`, `Night (68)` because they count `markets.json` statically while `#manual-first-grid` hydrates `MH13 MAIN BAZAR` at the edge.
- **Fix in Phase 2:** Align all static count strings to reflect `189` (`Day: 73`) or derive dynamically where appropriate — single surgical edit across `Footer.astro` and `index.astro` chips.

---

## 4. Cloudflare Worker vs. Static Bypass Map (`wrangler.jsonc`)

Every static guide, trust page, and discovery file bypasses the Worker via `assets.run_worker_first` exclusions (`!/...`) to save Worker invocations and TTFB:

- **Static Bypass (served straight from edge CDN assets):**
  - Core media & metadata: `/brand-logo.png`, `/hero-banner.webp`, `/favicon.*`, `/apple-touch-icon.png`, `/contact.svg`, `/og-default.png`, `/manifest.json`, `/search-index.json`, `/ads.txt`
  - SEO / AI discovery: `/robots.txt`, `/llms.txt`, `/sitemap.xml`, `/sitemap-index.xml`, `/sitemap-0.xml`, `/e4f8c9a12b3d4e5f90123456789abcde.txt` (IndexNow key)
  - Trust & legal: `/about/*`, `/disclaimer/*`, `/privacy/*`, `/terms/*`, `/404.html`
  - Evergreen guides & hub indexes: `/how-to-read-matka-result/*`, `/matka-panna-patti-chart/*`, `/matka-guessing/*`, `/satta-matka-time-table/*`, `/jodi-chart/`, `/panel-chart/`
  - Comparison guides (`032082b`): `/jodi-chart-vs-panel-chart/*`, `/kalyan-chart-vs-rajdhani-night-chart/*`, `/free-matka-chart-portal-comparison/*`
- **Worker-Handled (`/*`):**
  - `/` (edge HTMLRewriter hydration for live results, live counter, `MH13 MAIN BAZAR` card, `rc--featured` borders)
  - Session hubs, `/markets/`, all 189 `*-result/` pages, all 181 `/jodi-chart/[slug]/` & 181 `/panel-chart/[slug]/` pages
  - `/admin/mh13-main-bazar/` & `/api/*` (`X-Robots-Tag: noindex, nofollow`)

*(Future CSS split in Phase 2: add `!/assets/*` or `/_astro/*` bypass verification so extracted stylesheets are served immutable from CDN without hitting the Worker.)*

---

## 5. Internal Linking, Breadcrumbs & User Journeys

1. **Max Click Depth ≤ 3:** `/` → Session / Pillar / Comparison / Result → Jodi / Panel Chart. Every one of the `569` indexable pages is reachable in ≤ 3 clicks (`0` orphans verified).
2. **Bidirectional Market ↔ Chart Triangle:** Every market with charts links Result ↔ Jodi ↔ Panel (and back to its Session hub + `/satta-matka-time-table/`).
3. **Guessing / 143 Cross-Links:** `/matka-guessing/` links out to high-demand markets (`Andhra Night`, `Kalyan`, `Main Bazar`, `Sitara`, `Sridevi`, `Milan Night`), and `/andhra-night-result/` + `/sitara-bazar-result/` now link back (`032082b`). Expand this same concise 1-paragraph bridge to `kalyan`, `milan-night`, `main-bazar`, and `sridevi` only if GSC justifies it in Phase 2.
4. **Comparison Guide Distribution:** All 3 comparison pages live in `Footer.astro` site-wide (`032082b`), giving them strong baseline internal link equity while linking back into flagship charts.
5. **Breadcrumb Standard:** `Home` → `Hub` (Session or Jodi/Panel Charts) → `Market Result` → `Chart Record`, mirrored 1:1 in `BreadcrumbList` JSON-LD.
6. **Search Index Parity:** `/search-index.json` merges static 188 markets + `MH13 MAIN BAZAR` (hyphen-insensitive matching).

---

## 6. Sitemap Quality Gates & Future URL Rules

Before any new URL enters `sitemap-0.xml`:
- Unique search intent (must not overlap an existing row in the anti-cannibalization matrix below).
- Hard gates: `<title> ≤ 60` chars, `<meta name="description"> 120–158` chars, exactly 1 `<h1>`, self-canonical, valid JSON-LD, `0` broken links, non-thin unique data/utility.
- **No dynamic query-parameter URLs**, no `/admin/`, no `/api/`, no duplicate slug variants (`mh13-main-bazar` stays slug-stable while display name stays `MH13 MAIN BAZAR`), no typo/brand-concatenation doorway URLs.
- **Conditional Tier 2 Expansion (Phase 3 Gate):** Only add `/hi/`, `/gu/`, `/te/` landing hubs (with full bidirectional `hreflang` + `x-default` + translated UI/FAQs, **not** machine-spun duplicates) if GSC regional impressions exceed 2× baseline or regional clicks grow materially.

---

## 7. Anti-Cannibalization Keyword-to-URL Map

| Canonical URL | Primary Intent | Protected Secondary Terms | Do NOT Compete Here |
|---|---|---|---|
| `/` | `matka result live`, `satta matka`, `dpboss` | `dpboss satta matka`, `satta result`, `final ank`, `satta matta matka`, `satta batta`, `satta game`, Hindi/Gujarati/Telugu FAQs | Deep single-market timings or chart tutorials |
| `/matka-guessing/` | `matka guessing`, `matka guessing today 143` | `final ank 143`, `andhra night guessing today 143`, `sitara final ank`, `otc`, `open pana` | Historical table archives |
| `/kalyan-result/` | `kalyan result`, `kalyan matka` | `kalyan satta matka`, `dp boss kalyan`, `kalyan open close` | Multi-market comparisons |
| `/jodi-chart/kalyan/` · `/panel-chart/kalyan/` | `kalyan jodi chart` · `kalyan panel chart` | `kalyan patti record`, `kalyan chart weekly` | Live draw headline intent on `/kalyan-result/` |
| `/andhra-night-result/` | `andhra night result` | `andhra night guessing today 143` (bridged to `/matka-guessing/`) | Site-wide guessing hub |
| `/sitara-bazar-result/` | `sitara bazar result` | `sitara final ank` (bridged to `/matka-guessing/`) | Site-wide guessing hub |
| `/mh13-main-bazar-result/` (+ Jodi/Panel) | `mh13 main bazar result` | `mh13 main bazar lottery 8pm`, `mh13 main bazar panel/jodi` | Generic `main bazar` (`/` + `/main-bazar-result/`) |
| `/jodi-chart-vs-panel-chart/` | `jodi chart vs panel chart` | `difference between jodi and panel chart`, `patti chart meaning` | Individual market archives |
| `/kalyan-chart-vs-rajdhani-night-chart/` | `kalyan vs rajdhani night chart` | `kalyan rajdhani timing comparison` | Single-market result lookups |
| `/free-matka-chart-portal-comparison/` | `free dpboss alternative` | `fast satta matka result portal` | Trademark typo impersonation |
| `/satta-matka-time-table/` | `satta matka time table` | `all market open close time ist` | Guessing / OTC tips |
| `/matka-panna-patti-chart/` | `220 patti` / `panna patti chart` | `single double triple panna list` | Live daily draw results |
| `/how-to-read-matka-result/` | `how to read matka result` | `ank jodi panna modulo 10 explained` | Specific market results |
