# Panel Pages SEO & Content Rollout Plan (`sattamatkaresult.online`)

**Date:** 2027-01-02  
**Canonical Page Pattern:** `/panel-chart/<slug>/` *(unified Live Result + 2027 Panel & Patti Chart)*  
**Total Active Market Pages:** **42** (`41` automated + `1` manual `MH13 MAIN BAZAR`)

---

## 1. Rollout Waves (Prioritized by Search Demand)

### Wave 1 — Top 6 Flagship Markets *(Implemented — Updated Maroon/Gold Banners)*
| # | Market | URL | Focus Keyword | Image Status |
|---:|---|---|---|---|
| 1 | **Kalyan** | `/panel-chart/kalyan/` | `Kalyan Result` / `Kalyan Panel Chart` | ✅ `/images/panel/kalyan-result.webp` (`75 KB` + `31 KB` `640w`) |
| 2 | **Kalyan Night** | `/panel-chart/kalyan-night/` | `Kalyan Night Result` / `Kalyan Night Panel Chart` | ✅ `/images/panel/kalyan-night-result.webp` (`70 KB` + `32 KB` `640w`) |
| 3 | **Main Bazar** | `/panel-chart/main-bazar/` | `Main Bazar Result` / `Main Bazar Panel Chart` | ✅ `/images/panel/main-bazar-result.webp` (`75 KB` + `32 KB` `640w`) |
| 4 | **Milan Day** | `/panel-chart/milan-day/` | `Milan Day Result` / `Milan Day Panel Chart` | ✅ `/images/panel/milan-day-result.webp` (`71 KB` + `32 KB` `640w`) |
| 5 | **Rajdhani Night** | `/panel-chart/rajdhani-night/` | `Rajdhani Night Result` / `Rajdhani Night Panel Chart` | ✅ `/images/panel/rajdhani-night-result.webp` (`70 KB` + `30 KB` `640w`) |
| 6 | **Sridevi** | `/panel-chart/sridevi/` | `Sridevi Result` / `Sridevi Panel Chart` | ✅ `/images/panel/sridevi-result.webp` (`73 KB` + `31 KB` `640w`) |

### Wave 2 — High-Volume Priority & Featured (`9` Markets *(Content + Banners Live Locally)*)
| # | Market | URL | Focus Keyword | Image Status |
|---:|---|---|---|---|
| 7 | **MH13 MAIN BAZAR** | `/panel-chart/mh13-main-bazar/` | `MH13 MAIN BAZAR Result` | ✅ `/images/panel/mh13-main-bazar-result.webp` (`75 KB` + `31 KB` `640w`) |
| 8 | **Milan Night** | `/panel-chart/milan-night/` | `Milan Night Result` | ✅ `/images/panel/milan-night-result.webp` (`72 KB` + `31 KB` `640w`) |
| 9 | **Rajdhani Day** | `/panel-chart/rajdhani-day/` | `Rajdhani Day Result` | ✅ `/images/panel/rajdhani-day-result.webp` (`74 KB` + `31 KB` `640w`) |
| 10 | **Time Bazar** | `/panel-chart/time-bazar/` | `Time Bazar Result` | ✅ `/images/panel/time-bazar-result.webp` (`67 KB` + `30 KB` `640w`) |
| 11 | **Sridevi Night** | `/panel-chart/sridevi-night/` | `Sridevi Night Result` | ✅ `/images/panel/sridevi-night-result.webp` (`71 KB` + `31 KB` `640w`) |
| 12 | **Madhur Day** | `/panel-chart/madhur-day/` | `Madhur Day Result` | ✅ `/images/panel/madhur-day-result.webp` (`69 KB` + `25 KB` `640w`) |
| 13 | **Madhur Night** | `/panel-chart/madhur-night/` | `Madhur Night Result` | ✅ `/images/panel/madhur-night-result.webp` (`73 KB` + `31 KB` `640w`) |
| 14 | **Supreme Day** | `/panel-chart/supreme-day/` | `Supreme Day Result` | ✅ `/images/panel/supreme-day-result.webp` (`76 KB` + `30 KB` `640w`) |
| 15 | **Supreme Night** | `/panel-chart/supreme-night/` | `Supreme Night Result` | ✅ `/images/panel/supreme-night-result.webp` (`73 KB` + `32 KB` `640w`) |

### Wave 3 — Regular Secondary Markets (`27` Markets)
`kalyan-morning`, `milan-morning`, `sridevi-morning`, `sridevi-day`, `madhur-morning`, `supreme-morning`, `time-bazar-morning`, `time-bazar-day`, `night-time-bazar`, `main-bazar-day`, `main-bazar-night`, `worli-mumbai`, `tara-mumbai-day`, `tara-mumbai-night`, `karnataka-day`, `madhuri`, `madhuri-night`, `prabhat`, `old-main-mumbai`, `ratan-khatri`, `delhi-bazar`, `maharani`, `maharani-day`, `maharani-night`, `padmavathi`, `bombay-day`, `bombay-night`

---

## 2. Manual Image Drop Guide (For Any Market)

Send raw `.png` / `.jpg` / `.webp` images anytime and name which market each belongs to. We will optimize every image automatically to:
- **Desktop WebP:** `1200×675` px (16:9, Google Discover & OG ready), `< 90 KB` → `/public/images/panel/<slug>-result.webp`
- **Mobile WebP:** `640×360` px, `< 40 KB` → `/public/images/panel/<slug>-result-640.webp`
- **Bypass rule:** Already add `!/images/panel/*` to `wrangler.jsonc` when the first `/images/panel/` file is uploaded
- **Markup:** Explicit `width`, `height`, `loading="lazy"`, `decoding="async"`, responsive `srcset`, descriptive `<figcaption>`, and focus-keyword `alt` text (zero CLS).

---

## 3. RankMath & Google Quality Checklist (Applied to Every Wave 1 Page)

- Focus keyword at the **start of SEO `<title>`** (`≤ 60` chars, `2027` only — no past-year spans)
- Focus keyword in `<meta description>` (`120–158` chars, zero repeated brand suffix)
- Focus keyword in URL slug (`/panel-chart/<slug>/`)
- Focus keyword in `<h1>`, opening prose sentence, and at least one `<h2>`
- **850–1,050 unique prose words** per flagship page (short 2–3 sentence paragraphs, comparison tables, bullet points — zero repetitive AI stuffing)
- In-page **Table of Contents** (`<nav class="prose-toc">`) with valid `#section-id` jump links
- Contextual internal links to companion **Jodi Chart**, **Session Hub**, **Golden Ank**, **Final Ank 143**, **220 Panna Chart**, **Matka Guessing**, and **sibling markets**
- Image with focus-keyword `alt` text (`kalyan` live immediately; slot wired for all other markets)
- Valid `BreadcrumbList` + `Dataset` JSON-LD (no new `FAQPage` rich-result claims; no `SoftwareApplication` on chart pages)

---

## 4. KPI Targets

| Metric | Baseline (2027-01-02) | 3 Months | 6 Months | 12 Months |
|---|---:|---:|---:|---:|
| Active Indexed Pages (target) | `105` submitted (consolidation pending) | `85–105` | `95–105` | `105` |
| Wave 1 Panel Impressions (GSC) | Track post-deploy | +150% | +400% | +800% |
| Top 6 Market Image Results | 0 panel images indexed | 6 / 6 live | Ranking in Images | Discover eligibility |
| Core Web Vitals (CrUX Mobile) | Not measured (`Tier -1` API) | Add PSI key & baseline | LCP `≤ 2.5 s`, CLS `≤ 0.1` | Green p75 all URLs |
| Referring Domains | Not measured (`Tier 0`) | +10 clean mentions | +25 clean mentions | +50+ clean mentions |
