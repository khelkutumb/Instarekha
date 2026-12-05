# instarekha sitemap

## Public marketing and help pages

- `/` — Home and product introduction
- `/analyze` — Dedicated import and analysis workspace
- `/how-it-works` — Privacy-first workflow and relationship definitions
- `/guides/download-instagram-data` — Step-by-step Instagram export download guide
- `/guides/followers-vs-following` — Explain follower/following differences
- `/privacy-security` — Browser-only processing and security explanation
- `/faq` — Frequently asked questions
- `/about` — About insta rekha
- `/contact` — Contact and support
- `/privacy-policy` — Privacy policy
- `/terms` — Terms and conditions
- `/disclaimer` — Disclaimer

## Analyzer routes

- `/analyze/import` — Import flow (may share the /analyze shell)
- `/analyze/results` — Dashboard summary
- `/analyze/followers` — All followers
- `/analyze/following` — All following
- `/analyze/mutual` — Mutual followers
- `/analyze/not-following-back` — Accounts the user follows that do not follow back
- `/analyze/not-followed-back` — Followers the user does not follow back
- `/analyze/pending/incoming` — Pending incoming requests, only when detected
- `/analyze/pending/outgoing` — Pending outgoing requests, only when detected
- `/analyze/unique` — Union of followers and following
- `/analyze/selection` — Custom selection
- `/analyze/compare` — Optional local two-export comparison

## Account routes (optional only)

- `/account/sign-in` — Optional Supabase sign-in
- `/account/settings` — Optional account preferences
- Basic analysis and every core category must work without signing in.

## Shared application shell

- Global header/navigation, footer, light/dark mode, accessible mobile menu.
- Analyzer shell with category navigation, export actions, reset/delete data, privacy status.
- Every result route must support search, sort, selection, copy, export, and profile links where relevant.

Routes must not expose imported usernames in the URL, browser title, analytics, or logs.
