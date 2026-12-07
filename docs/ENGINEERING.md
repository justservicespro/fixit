# Engineering notes

## Done
- **Leads database (Neon)**: every form submission is saved first, then emailed and synced to Sheets. `/api/health`, `/api/leads` (admin), admin Website Leads panel with status tracking and CSV export. See `docs/DATABASE.md`.
- **formsubmit.co removed** from all five forms and the client fallback. If a submission cannot be saved or emailed, the visitor now sees an error with call/WhatsApp options instead of being silently redirected. Everything else in the pipeline (SMTP email, autoresponses, Sheets sync, OneSignal) is unchanged.
- **Admin hardening**: the passcode is no longer in `admin.html`; it is verified by `/api/admin-check` and compared in constant time; Apps Script's admin token now lives in Script properties; secrets removed from `ENV_VARS.md`, `vercel.json` and the admin page (rotate them: see `ENV_VARS.md`).
- **Technician records download** (admin): Premium, General and Automotive, merged from the Sheet and the database.
- **Security headers** in `vercel.json` (HSTS, nosniff, referrer, permissions, frame) plus a **CSP in report-only mode**; violations are logged by `/api/csp-report` (Vercel logs). After a week with no legitimate violations, rename the header to `Content-Security-Policy` to enforce it.
- **Tests and CI**: `npm test` runs site validation (markup, JSON-LD, titles, links, sitemap, secrets) and unit/DOM tests for the directory, skill picker, feed API, technician records, email pipeline, admin endpoints and Android section pages. GitHub Actions runs it on every push and pull request.
- **Generators committed** in `tools/` (service pages, skills taxonomy, seed listings).
- **Accessibility**: modal dialogs now trap and restore keyboard focus.
- **Service worker**: network-first for pages, scripts, styles, JSON and `/api`, so returning visitors never see stale listings.

## Deliberately not done yet (and why)
- **Static-site generator (Astro/Eleventy)**: the right next step to end copy-pasted headers and footers, but it re-platforms about 35 pages and should be its own planned migration. `tools/` already centralises the generated pages.
- **Blog source**: the blog pages are committed as HTML, but the generator that produced them is not in the repo. Export the posts to Markdown when migrating.
- **Self-hosting images**: Pexels/Unsplash hotlinks still exist. Download, convert to WebP and add `srcset`; needs access to those hosts, so run it on a normal machine.
- **Clean URLs and per-technician pages**: changing URL structure affects indexing; do it together with the generator migration.
- **Single `/api/submit` endpoint**: not changed, per your instruction to keep the existing form paths other than formsubmit.co.
- **Real user accounts for admin**: the shared passcode is acceptable for one or two admins; use proper login (e.g. Auth.js with the Neon database) before adding staff.
