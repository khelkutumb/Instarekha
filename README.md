# insta rekha

**insta rekha** is a privacy-first Instagram followers and following relationship analyzer.

> Official product name: **insta rekha** (project slug: `instarekha`). Names appearing in design-reference images are not product branding and must never be copied into the UI, metadata, assets, or documentation.

## Product promise

Users can import their Instagram data export and understand follower/following relationships without sharing their Instagram password or uploading private export files. Core parsing, normalization, comparison, filtering, selection, and exports run locally in the browser.

## Stack

- React + TypeScript + Vite
- Tailwind CSS
- GitHub: `khelkutumb/Instarekha`
- Cloudflare Pages: static hosting, CDN and bandwidth
- Cloudflare R2: only for suitable public/static assets if a real need emerges; never for private Instagram exports
- Supabase: existing project **khelkutumb@gmail.com's Project**, for optional authentication only where a user-facing account feature genuinely needs it

## Privacy boundaries

- No Instagram password collection, account connection, scraping, or automated follow/unfollow actions.
- No mandatory registration.
- Instagram export files and derived follower/following lists stay in browser memory; no server upload for analysis.
- Do not send imported account data to analytics, logs, or third-party services.
- Reset must clear in-memory analysis and any temporary browser state created by the app.
- Parse JSON, HTML, and ZIP input as untrusted data. Never execute imported HTML.
- Do not claim live Instagram data; every result is an export snapshot.

## Naming convention

Use the correct project prefix `instarekha_` for project-specific files, database objects, storage keys, and resources where practical. Examples: `instarekha_profile.ts`, `instarekha_settings`, `instarekha_profiles`. Do not use the misspelled or unrelated names from reference images.

## Brand and UI references

Use the user's supplied monochrome Instagram-analytics logo as a symbol reference only. If the source image contains another wordmark, do not display that wordmark; use the approved product name **insta rekha** in text. Apply the user's Impeccable and UI/UX Pro Max references for layout quality, accessibility, responsive behavior, component consistency, and frontend implementation. Use the supplied follower-analyzer landing/dashboard/list references for information architecture and interaction patterns, not their brand names, sample identities, or fake profile data.

Visual direction: professional black-and-white interface, readable sans-serif typography, restrained neutral surfaces, subtle borders, accessible contrast, responsive mobile-first layouts, light and dark themes. Avoid gradients, glass effects, excessive shadows, decorative fonts, and unnecessary motion.

## Core product scope

- Instagram export import: JSON, HTML where practical, and ZIP archives
- Automatic file detection plus manual file selection
- Followers, following, mutual, not-following-back, you-don't-follow-back, pending incoming/outgoing requests when present, unique accounts, and custom selection
- Search, sorting, combined filters, selection, copy, profile opening, TXT/CSV/JSON export
- Optional two-snapshot comparison with completeness caveats
- Guides, privacy/security, FAQ, About, Contact, Terms, Disclaimer
- SEO metadata, sitemap, robots.txt, structured data where appropriate
- AdSense-ready placements that never interrupt analysis or controls; no promise of approval

## Development standard

Follow DISCOVER → PLAN → EXECUTE → VERIFY → ITERATE. Inspect before changing, keep commits incremental, preserve working code, run build/lint/type checks/tests, and do not report a feature complete until it has been verified.
