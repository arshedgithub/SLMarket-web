# SLMarket Jobs

jobs.slmarket.lk is served by this same Next.js app. `proxy.ts` sees the
jobs host and rewrites each page to `app/[locale]/(jobs)/jobs-host/...`
(see `lib/jobs/hostRouting.ts`). Visitors never see the `jobs-host`
segment; on any other host it is a 404.

## Turning it on

| Variable | Value |
| --- | --- |
| `JOBS_ENABLED` | `true` (off by default: the jobs site is a 404 without it) |
| `JOBS_HOST` | hosts served as the jobs site, comma separated |
| `NEXT_PUBLIC_JOBS_URL` | the jobs site base URL, for links and metadata |
| `ECOSYSTEM_SWITCHER_ENABLED` | `true` adds the Marketplace / Jobs / Businesses strip and app switcher to the marketplace header (the jobs site always has them) |

Per environment:

- **Local:** `JOBS_HOST=jobs.localhost:3000`, then open
  http://jobs.localhost:3000 (browsers resolve `*.localhost` to 127.0.0.1).
- **Dev:** add the domain `slmarket-jobs-dev.vercel.app` to the dev Vercel
  project, and set `JOBS_HOST=slmarket-jobs-dev.vercel.app` and
  `NEXT_PUBLIC_JOBS_URL=https://slmarket-jobs-dev.vercel.app` on it.
- **Production:** add `jobs.slmarket.lk` to the Vercel project (CNAME at the
  DNS provider), set `JOBS_HOST=jobs.slmarket.lk` and
  `NEXT_PUBLIC_JOBS_URL=https://jobs.slmarket.lk`.

## Sign in

Sign in, register and the account dashboard are the marketplace pages,
served as they are on the jobs host. The session cookie is host-only, so a
visitor signs in on each site separately. Accounts use email and password
with an emailed verification code (`lib/otp.ts`); there is no phone OTP on
the jobs site.

Firebase authorized domains only matter for chat and push notifications
(FCM). When chat comes to the jobs site, add the jobs host there.

## Demo data

The dev database gets demo jobs and government items from
`prisma/seed-jobs.ts` (Actions, "Seed dev database"). Employers are the
seed's fictional businesses; government items are marked "(Demo)".
Production never gets demo data.

## Where things live

- `lib/jobs/`: all jobs domain logic and every query on `job_*` and `gov_*`
  tables (`queries.ts`), plus routes, taxonomy, formatting, access rules.
- `components/jobs/`: the jobs site UI.
- `app/[locale]/(jobs)/jobs-host/`: the jobs site pages.
- Theme tokens: `[data-site="jobs"]` in `app/globals.css`, used as Tailwind
  colours such as `bg-jobs-primary` and `text-jobs-muted`, plus one text and
  soft colour per pillar (`text-jobs-pillar-overseas`, ...).
- Pillars (Private jobs, Government, Overseas, Gazettes, Walk-ins this
  week): defined once in `lib/jobs/pillars.ts`, drawn by
  `components/jobs/pillars/`. Counts come from `lib/jobs/stats.ts` (Redis,
  5 minutes) and follow one rule: the total from 100 up, else "N new
  today", else the label alone.
- Ecosystem strip and app switcher: `components/ecosystem/`, data from
  `lib/site/ecosystem.ts`. "One account for all of SLMarket" shows only
  when `AUTH_COOKIE_DOMAIN` is set.

## Images and icons

`npm run assets:jobs` (scripts/optimize-jobs-assets.mjs) builds everything in
`public/images/jobs/` from the originals in `resources-dev/` (not committed)
and writes `lib/jobs/heroImage.ts`:

- Hero background: AVIF and WebP at 1280, 1920 and the source width (2172;
  never upscaled). Phones download none of it (navy gradient only); tablets
  get the 1280 file; Save-Data skips it. The jobs home preloads the matching
  AVIF for tablet and desktop only.
- Header logo at 208x36 CSS px (files at 2x) as AVIF, WebP and PNG, plus a
  light-lettered `logo-dark` for dark mode and the footer.
- Favicons, touch and maskable icons and `manifest.webmanifest`, used on the
  jobs host only (the marketplace keeps `app/icon.png`).

TODO(svg): replace the PNG logos with SVG when the vector files exist (smaller
and sharper at every size).

## How people apply

- **In the app** (Easy apply, Apply with CV): sign-in required, and only while
  `JOBS_IN_APP_APPLY_ENABLED=true`. While it is off these methods are not shown
  anywhere (no disabled buttons, no "opens soon").
- **Straight to the employer**, no account: WhatsApp, email or the employer's
  https link. WhatsApp and email go through `/api/jobs/apply/{id}?via=...`, a
  rate-limited redirect, so the number and address are never in page HTML
  (`lib/jobs/contactPrivacy.test.ts` enforces it).
- There is no guest application and no guest CV upload.

## Curated listings

Jobs the team finds on a public source and lists in its own words
(`sourceType = CURATED`, `lib/jobs/curated.ts`, rules in
`lib/jobs/curatedSchema.ts`).

- Posted by the system account "SLMarket Jobs" (`jobs-team@slmarket.invalid`,
  no password, cannot sign in). `curatedById` records the admin.
- Apply only at the source: the company website or gazette link, or a published
  company email. Never Easy apply, Apply with CV or WhatsApp. No logo, no
  verified tick, no phone numbers (the schema rejects phone numbers in any text).
- The job page says "Listed by SLMarket Jobs · Source: {name}" with the source
  link, and its JSON-LD has `directApply: false`.
- "Are you the employer? Claim this job" (`/job/{slug}/claim`, sign-in): the
  team approves in **/admin/jobs/claims** by naming the business profile; the
  job moves to that profile and becomes an employer listing.
- "Request removal" (`/job/{slug}/remove`, any job, no account): handled in
  **/admin/jobs/removals**, target 24 hours (late ones are marked).
- Create and edit in **/admin/jobs/curated**.

**Weekly cron:** `GET /api/cron/jobs-curated` with the `x-cron-secret` header
(add it on cron-job.org next to the other crons, e.g. Mondays 04:00 Asia/Colombo).
It closes curated listings past their closing date, then sends a HEAD request to
at most 40 source links, one every 1.5 seconds. 404, 410 or an unknown host
flags the link (listed first in the admin list); 403, 405, 429 and 5xx prove
nothing and are left alone.
