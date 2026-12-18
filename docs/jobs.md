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

## Employers posting jobs

- **Post a job** (`/employer/jobs/new`, sign-in) is a six-step form
  (`components/jobs/post/`): job, where, pay, details, how to apply, review.
  Everything is checked again on the server by `parseJobPosting`
  (`lib/jobs/postingSchema.ts`), and problems are shown on the step they belong to.
- A job can be posted under one of the poster's business profiles, or as a
  person. Text that contains a phone number is rejected; WhatsApp and email go in
  their own fields and are only reached through the apply redirect.
- Optional: salary, experience, and the district for remote and overseas jobs
  (a remote job without one shows "Sri Lanka" and is marked TELECOMMUTE in its
  JSON-LD). The agency licence number for overseas jobs is optional for now; when
  given it is shown on the job page and the "licensed agencies" collection uses it.
- The "Apply link" method takes any https link: the employer's careers page or the
  same job on another job site.
- Closing date: 30 days by default, at most 60 days ahead. A walk-in date must be
  before closing.
- **Who goes live straight away:** jobs from a verified, active business profile.
  Jobs from anyone else, and every overseas job, wait in **/admin/jobs/moderation**.
  Editing a live job sends it back to review under the same rule. Editing a
  rejected job resubmits it.
- **My jobs** (`/employer/jobs`): status, rejection reason, views, saves and apply
  clicks; edit, close, and change the closing date.
- **After a job ends** (`lib/jobs/lifecycle.ts`): an open job's closing date can be
  moved at any time. A closed or expired job can be reopened with a new date for
  7 days (`endedAt`); a job that was live before goes live again, one never
  approved goes back to review. After 7 days the daily cron deletes it, with its
  saves, apply clicks and claim/removal requests. Phase 5 must also delete CV
  files when it adds applications.
- **Limits** (`lib/billing/entitlements.ts`): from the business's active plan
  (`limits.jobPostsPerDay`, `limits.activeJobs`), else the free plan, else
  5 posts a day and 20 open jobs. The API also rate-limits each user.
- **Moderation:** approve, reject (reason shown to the employer), take down a live
  job (reason required), restore. Each action is in the audit log and notifies the
  poster.
- **Expiry:** the existing `GET /api/cron/expire` also marks open jobs past their
  closing date as expired and deletes jobs that ended more than 7 days ago
  (`expiredJobs` and `deletedJobs` in its response). No new cron entry.

## Jobs on the marketplace

While `JOBS_ENABLED` is on:

- `slmarket.lk/ads/jobs` and `/ads/jobs/<sub>` list live vacancies from the
  jobs site (`JobsCategoryPage.tsx`). Each marketplace jobs subcategory maps
  to a jobs search (`lib/jobs/marketplace.ts`, `LEGACY_SUBCATEGORY_MAP`).
  Cards, "See all" and "Post a job" open jobs.slmarket.lk with `?src=`.
- Old marketplace job ads stay out of the ad feed (`feedCategoryIds`), and
  the Jobs tile counts live vacancies.
- Picking Jobs in the post-ad flow shows a card linking to
  `/employer/jobs/new?title=...` on the jobs site. The title survives
  sign-in. The listings API refuses new job ads.

With the jobs site off, the Jobs category works as a normal marketplace
category.

Only the categories in `LAUNCH_CATEGORY_IDS` (`config/const/navLinks.ts`)
are open: vehicles, property and jobs. Others are greyed out in the post-ad
picker, refused by the API, hidden from browsing, and their category pages
redirect (307) to `/ads`. Existing ads in them still open by direct link.
