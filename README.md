# KEMET VACATION

Luxury Egypt tours website — https://kemetvacation.com/
Static React + Vite site, prerendered at build time, hosted on Cloudflare
(Worker + static assets, see `wrangler.jsonc` / `worker/index.js`).
Bookings end at WhatsApp; there is no backend, account system or payment.

## Develop

```bash
npm ci
npm run dev     # predev generates data splits + RAM knowledge first
npm test        # node --test guards (trust, links, headers, phone)
npm run lint    # eslint; warnings capped by --max-warnings (ratchet down)
npm run build   # generate + tsc + vite + images + prerender into dist/
```

## Rules that matter

- Phone/WhatsApp: one constant, `src/lib/contact.ts` (+20 113 131 2402).
  `src/data/trips.ts` holds a data copy for build scripts; a test asserts
  they match. Never hard-code the number elsewhere.
- Generated files are never committed (see `.gitignore`): trips splits,
  `src/data/enLocale.json`, `public/ram-knowledge.json` are rebuilt by
  `npm run generate` / `npm run build`. `public/sitemap.xml` stays in git
  because it is the seed URL list `scripts/generate-seo.mjs` expands.
- RAM (the AI concierge) is scripted over site data — no paid API, no LLM.
  Its knowledge index regenerates in every build; there is no scheduled
  refresh workflow any more.
- No push notifications: the old fake prompt is deleted and `public/sw.js`
  is a self-unregistering kill-switch for returning visitors.
- Images: one canonical file per photo in `public/images/` (deduped by
  hash, audit wave 2). Reference the canonical path; WebP variants are
  generated into `dist/` by `scripts/optimize-images.mjs`.
- CI (`.github/workflows/build-check.yml`) is read-only, Actions are
  pinned to full SHAs, installs use `npm ci --ignore-scripts`, and
  Dependabot opens weekly update PRs.
