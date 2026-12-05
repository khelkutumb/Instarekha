# instarekha implementation plan

## Phase 0 — Repository and infrastructure

- [x] Confirm the GitHub repository and default branch.
- [x] Initialize project brief and privacy boundaries.
- [x] Record architecture and data-flow boundaries.
- [x] Record public and analyzer sitemap.
- [ ] Scaffold React, TypeScript, Vite, Tailwind and routing.
- [ ] Add monochrome SVG brand mark with the official wordmark rendered as `insta rekha`.
- [ ] Configure Cloudflare Pages for the GitHub repository.
- [ ] Add deployment documentation and safe environment-variable placeholders.

## Phase 1 — Design system and application shell

- Build a shared design token system for light/dark themes.
- Implement responsive marketing navigation and analyzer navigation.
- Build reusable accessible buttons, cards, fields, dialogs, menus, tabs, tables/lists, badges and empty states.
- Apply the supplied analyzer references for information architecture, not their brand names or example user data.
- Verify mobile layouts and keyboard interaction.

## Phase 2 — Import pipeline

- Support Instagram ZIP archives, JSON exports, and HTML exports where practical.
- Detect nested archive paths and split follower files.
- Provide manual file selection when detection is ambiguous.
- Validate file size, archive entry count, decompressed size and allowed file formats.
- Parse imported content as untrusted data; never execute imported HTML.
- Provide clear incomplete-export and malformed-file feedback.

## Phase 3 — Analysis engine

- Implement pure, independently tested normalization functions.
- Deduplicate canonical usernames.
- Calculate followers, following, mutual, not-following-back, you-don't-follow-back and unique-account sets.
- Detect pending request files only when the export format provides reliable evidence.
- Preserve provenance and incompleteness warnings.

## Phase 4 — Results and list management

- Interactive summary cards and category routes.
- Search, sorting, combined filters, selection and pagination/virtualization.
- Open validated Instagram profiles in a new tab.
- Copy usernames and profile URLs.
- Export TXT, CSV and JSON for selections, categories and complete reports.
- No automated Instagram actions.

## Phase 5 — Snapshot comparison

- Compare two exports locally.
- Show gained/lost followers and following changes.
- Explain that differences can reflect incomplete or differently scoped exports.
- Provide a clear delete/reset control for both snapshots.

## Phase 6 — Optional authentication

- Use the existing Supabase project only if optional sign-in is implemented.
- Never gate analysis behind authentication.
- Do not persist imported follower/following lists.
- Use `instarekha_` prefixes for any future database objects, with RLS and least privilege.
- Keep all public-client keys publishable; never commit service-role secrets.

## Phase 7 — Content, SEO and ads preparation

- Complete the public guide, FAQ, about, contact and legal pages.
- Add unique metadata, canonical URLs, Open Graph, sitemap, robots.txt and suitable structured data.
- Add non-intrusive ad placeholders only in informational areas; do not interrupt file handling or controls.
- Do not claim Instagram/Meta affiliation or live account access.

## Phase 8 — Verification and launch

- Unit tests for parsing, normalization, comparison, exports, snapshots, validation and reset.
- Build, lint, TypeScript and automated test checks.
- Test large files, malformed files and mobile layouts.
- Review accessibility, privacy boundaries, performance and SEO.
- Deploy to Cloudflare Pages and verify the actual deployed build before calling it live.

## Acceptance rule

A phase is complete only when its acceptance checks pass. Never report a successful deployment, test, or integration without a confirming result.
