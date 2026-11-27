# Civic Historical & Legal Archive (Track A Static Scaffold)

> **Compliance Gate Status:** Track B (live results, third-party Matka charts, edge Worker scraping/proxy, and `dpbossss.com` embeds/links) is **halted and unimplemented** pending written Indian legal clearance under the *Promotion and Regulation of Online Gaming Act, 2025* / *2026 Rules* and express written source authorization.

## What Is Included (Track A Only)

- **Static-First Frontend (`public/`)**: Semantic HTML5, single lightweight CSS design system (`public/assets/styles.css`), zero client-side JS, zero databases, zero logins, zero trackers.
- **Neutral Placeholder Origin**: Canonical URLs, JSON-LD structured data, `public/sitemap.xml`, and `public/robots.txt` use the RFC 2606 placeholder `https://archive.example.org` while qualified Indian counsel reviews target-domain suitability (`sattamatkaresult.online`).
- **Cloudflare Workers Static Assets / Pages Configuration**:
  - `wrangler.toml`: Uses `[assets]` (`directory = "./public"`, `not_found_handling = "404-page"`, `html_handling = "auto-trailing-slash"`) so `npx wrangler deploy` in Cloudflare Workers Builds serves pure static files for free with zero Worker invocations, KV, or D1 bindings.
  - `public/_headers`: Security headers (`Strict-Transport-Security`, `Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`), caching rules, and `X-Robots-Tag: noindex, nofollow` on `*.workers.dev` and `*.pages.dev`.
  - `public/404.html`: Native `404` page with `<meta name="robots" content="noindex, nofollow">`.
- **Automated Gate Validation (`scripts/validate_site.py` + `.github/workflows/validate.yml`)**: Validates HTML size, CSS size, Title ($\le 60$ chars), Meta Description (`120–158` chars), single `<h1>`, heading hierarchy, JSON-LD syntax, internal links, sitemap parity, and banned/ungated term exclusions.

## Local Verification

```bash
python scripts/validate_site.py
```

To preview locally with Wrangler (optional):

```bash
npx wrangler dev
```

## Cloudflare Workers Static Assets / Pages Deployment (After Legal & Domain Review)

1. Replace the placeholder origin `https://archive.example.org` across `public/` only after written legal clearance confirms your production domain.
2. Push this directory to `https://github.com/devcoder0909/matkaonline.git` (`main` branch).
3. In Cloudflare Dashboard → **Workers & Pages**:
   - **Workers Builds (default `npx wrangler deploy`):** Connects directly to `devcoder0909/matkaonline` (`main`), reads `[assets]` from `wrangler.toml`, and serves `public/` as unlimited free static assets.
   - **Classic Cloudflare Pages (optional alternative):** Use **Create** → **"Looking to deploy Pages? Get started"** → **Import an existing Git repository**, leave Build command empty, set Build output directory to `public`, and remove `npx wrangler deploy` as the deploy command.
4. Migrate custom domain DNS off Hostinger LiteSpeed onto Cloudflare custom domains, and add a Cloudflare Redirect Rule (free tier) consolidating `www.<domain>` → `https://<domain>/` (`301`).
5. Never commit secrets, API keys, or `.env` files to the repository.
