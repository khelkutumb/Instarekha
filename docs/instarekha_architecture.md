# instarekha architecture

## 1. Runtime boundary

The browser is the primary application runtime. The import pipeline must not send the original archive, extracted files, usernames, profile URLs, or comparison results to any server.

```text
Instagram export ZIP / JSON / HTML
              |
              v
       Browser file picker
              |
              v
   ZIP extraction (in browser)
              |
              v
 Safe JSON / HTML text parsing
              |
              v
 Username + profile URL normalization
              |
              v
  Set-based relationship analysis
              |
              v
 Local dashboard, filters, selection
              |
              v
 Browser-generated TXT / CSV / JSON
```

Use a Web Worker for large imports or CPU-heavy parsing where profiling demonstrates a benefit. Keep the main UI responsive and support cancellation/reset.

## 2. Frontend modules

Suggested modules (adapt after the first scaffold and dependency review):

- `src/app/`: router, providers, app shell
- `src/components/`: shared accessible UI components
- `src/features/import/`: file detection, upload states, parser adapters
- `src/features/analysis/`: normalization, set comparisons, summary types
- `src/features/results/`: category views, search, sort, selection, pagination/virtualization
- `src/features/export/`: TXT, CSV, JSON and report generation
- `src/features/snapshots/`: optional local snapshot comparison
- `src/features/settings/`: theme and local preferences
- `src/pages/`: route-level pages
- `src/lib/`: safe helpers and browser-only utilities
- `src/workers/`: optional parsing/analysis workers
- `src/styles/`: Tailwind entry and design tokens
- `public/`: static assets and SEO files

Use `instarekha_` prefixes for named project assets and non-code resources where practical.

## 3. Data model

Normalize each imported record to a minimal local type:

- `username`: normalized canonical username used for comparison
- `displayUsername`: original or best-preserved spelling for display
- `profileUrl`: validated Instagram profile URL
- `timestamp`: optional source timestamp, if present and understood
- `source`: followers, following, pending-incoming, or pending-outgoing
- `warnings`: optional parse-quality warnings

Do not infer display names, profile photos, follower counts, account status, or deactivation.

## 4. Comparison rules

Let F be the set of normalized followers and G the set of normalized following.

- Mutual: F ∩ G
- Not following back: G − F
- You don't follow back: F − G
- Unique accounts: F ∪ G (pending categories remain separately labeled and are not silently mixed into F/G)

All calculations must operate on deduplicated canonical usernames. Pending incoming/outgoing sets are only shown when reliably detected in the export.

## 5. Persistence and Supabase

Basic analysis requires no account and no backend. Do not create database tables for imported lists, follower records, export contents, or reports.

Use the existing Supabase project **khelkutumb@gmail.com's Project** only for optional account functionality if implemented (for example, cross-device preferences). Any future tables must be project-prefixed, such as `instarekha_profiles` and `instarekha_settings`, protected by RLS and least-privilege policies. Never expose service-role credentials. No Supabase auth gate on the analyzer.

## 6. Cloudflare

Use Cloudflare Pages for the static React/Vite application, CDN delivery, and bandwidth as requested. Store static assets in the repository/Pages by default. Create an R2 bucket only if a concrete public-asset requirement exceeds the static hosting approach. R2 must never receive private Instagram exports or analysis data.

No Worker is required for core analysis. Add a Worker only for a specific server-side need that cannot be met safely in the browser or with static hosting.

## 7. Security controls

- Treat every imported file as untrusted.
- Validate extension, MIME hints, archive entry count, decompressed size, and total file size.
- Defend against ZIP bombs and path traversal during extraction.
- Parse HTML as inert text/DOM; never inject imported HTML into the live document.
- Never use `dangerouslySetInnerHTML` for imported content.
- Validate usernames and normalize profile URLs against the expected Instagram host.
- Use safe external-link attributes (`noopener noreferrer`).
- Keep credentials in deployment secrets/environment configuration, never in committed frontend source.
- Avoid analytics events containing usernames, URLs, filenames, or imported-data details.

## 8. Accessibility and UX

- Mobile-first layouts with desktop/tablet adaptations.
- Keyboard-operable file selection, filters, menus, dialogs, and tables/lists.
- Visible focus, semantic headings, accessible labels, and WCAG AA contrast targets.
- Light/dark theme with persistent preference only (not analysis data).
- Respect `prefers-reduced-motion`.
- Clear loading, parsing, incomplete-export, empty, error, and success states.
- Never show fabricated sample users as real results.

## 9. Verification

Automated tests must cover normalization, relationship math, JSON/HTML/ZIP parsing, pending-request detection, exports, snapshot comparisons, malformed input, size limits, reset behavior, and large datasets. CI must run build, lint, type checking, and tests.
