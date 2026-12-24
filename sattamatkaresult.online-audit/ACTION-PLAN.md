# Prioritized SEO Action Plan — `sattamatkaresult.online`

| Phase | Timeframe | Priority | Action | Effort | Expected Impact |
|---|---|---|---|---|---|
| **Phase 1: Quick Technical & Schema Wins** | Week 1 | Medium | Add `sameAs` (`@dpboss_sattaresult_kalyanresult`, `@MRTS777`) to `Organization` JSON-LD | Low | Better entity clarity / trust |
| **Phase 1** | Week 1 | Medium | Add `public/llms.txt` + `!/llms.txt` in `wrangler.jsonc` | Low | AI answer engine discovery |
| **Phase 1** | Week 1 | Low | Add `aria-hidden="true"` to duplicated CSS marquee loop elements in `index.astro` | Low | Cleaner accessibility tree & agent UX |
| **Phase 1** | Week 1 | High | Re-run `node scripts/submit-indexnow.mjs` once Bing completes verification | Low | Faster Bing / Copilot indexing |
| **Phase 1** | Week 1 | High | Request indexing in GSC for `/`, `/matka-guessing/`, `/kalyan-result/`, `/andhra-night-result/`, `/mh13-main-bazar-result/` | Low | Faster recrawl of `39feabd` changes |
| **Phase 2: Performance & Top-Query Silos** | Weeks 2–3 | High | Split critical vs. non-critical CSS (reduce 312 KB homepage HTML payload) | Medium | Improved LCP / TTFB on 3G/4G India mobile |
| **Phase 2** | Weeks 2–3 | High | Verify `GET /` cache behavior vs. `CF-Cache-Status: HIT` + measure PSI/CrUX baseline | Low | Ensure live numbers never serve stale |
| **Phase 2** | Weeks 2–3 | High | Enrich `/andhra-night-result/` and `/sitara-bazar-result/` with dedicated 143 / Final Ank Q&As & chart bridges | Medium | Capture 58+ zero-click impressions |
| **Phase 3: Comparison & Educational Pages** | Month 2 | Medium | Launch 3 verified informational comparison pages (see `SEO-PLAN-AND-COMPETITOR-PAGES.md`) | Medium | Capture "vs" / "alternative" / guide queries |
| **Phase 3** | Month 2 | Medium | Add dedicated regional hubs (`/hi/`, `/gu/`, `/te/`) *only if* GSC regional impressions grow >2× after FAQ rollout | High | Tap 18.8%+ non-English demand cleanly |
| **Phase 4: Authority & Monitoring** | Ongoing | High | Build genuine brand mentions (Telegram digest cross-links, clean social profiles, repeat-visitor UX/PWA install) | Ongoing | Core lever for competing on head terms (`satta matka`, `dpboss`, `kalyan result`) |
| **Phase 4** | Ongoing | Low | Re-export GSC top 500 queries in 30 days and compare CTR on `matka result`, `andhra night guessing today 143`, and regional queries | Low | Data-driven iteration |
