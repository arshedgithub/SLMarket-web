import type { JobSalaryPeriod } from "@prisma/client";

/*
 * Display formatting for jobs. Pure functions; words that need translating
 * are passed in (English defaults), numbers and dates use Intl with the
 * page locale. Calendar days are counted in Sri Lanka time, so "Closes
 * today" does not flip at UTC midnight (05:30 local).
 */

export const SL_TIME_ZONE = "Asia/Colombo";
const DAY_MS = 24 * 60 * 60 * 1000;

// ─── Salary ──────────────────────────────────────────────────────────────────

export type SalaryInput = {
  salaryMin: number | null;
  salaryMax: number | null;
  salaryPeriod: JobSalaryPeriod;
  salaryVisible: boolean;
  salaryCurrency?: string | null; // ISO 4217; LKR when missing
};

export type SalaryWords = {
  currency: string; // "Rs.", shown for LKR
  from: string; // "From"
  upTo: string; // "Up to"
  to: string; // "to", read aloud between the two ends of a range
  perWord: string; // "per", read aloud before the period
  per: Record<JobSalaryPeriod, string>; // "month"
};

export const SALARY_WORDS_EN: SalaryWords = {
  currency: "Rs.",
  from: "From",
  upTo: "Up to",
  to: "to",
  perWord: "per",
  per: { HOUR: "hour", DAY: "day", MONTH: "month", YEAR: "year" },
};

// Numeric ranges (salaries, years, times) use an en dash with spaces:
// "Rs. 60,000 – 80,000". Prose never uses it.
export const RANGE_DASH = "\u2013";

const amount = (n: number) => new Intl.NumberFormat("en-US").format(n);

type SalaryParts =
  | { kind: "range"; symbol: string; lo: string; hi: string }
  | { kind: "single" | "from" | "upTo"; symbol: string; value: string };

function salaryParts(s: SalaryInput, words: SalaryWords): SalaryParts | null {
  if (!s.salaryVisible) return null;
  const min = s.salaryMin && s.salaryMin > 0 ? s.salaryMin : null;
  const max = s.salaryMax && s.salaryMax > 0 ? s.salaryMax : null;
  const code = s.salaryCurrency?.trim().toUpperCase() || "LKR";
  const symbol = code === "LKR" ? words.currency : code;
  if (min && max) {
    const [lo, hi] = min <= max ? [min, max] : [max, min];
    return lo === hi
      ? { kind: "single", symbol, value: amount(lo) }
      : { kind: "range", symbol, lo: amount(lo), hi: amount(hi) };
  }
  if (min) return { kind: "from", symbol, value: amount(min) };
  if (max) return { kind: "upTo", symbol, value: amount(max) };
  return null;
}

// "Rs. 60,000 – 80,000 / month", "From Rs. 60,000 / month",
// "Up to Rs. 80,000 / month", "SAR 1,500 / month". null when hidden or
// not given (the card then shows its own "Salary not shown" wording).
export function formatSalary(
  s: SalaryInput,
  words: SalaryWords = SALARY_WORDS_EN,
): string | null {
  const p = salaryParts(s, words);
  if (!p) return null;
  const per = ` / ${words.per[s.salaryPeriod]}`;
  if (p.kind === "range")
    return `${p.symbol} ${p.lo} ${RANGE_DASH} ${p.hi}${per}`;
  if (p.kind === "from") return `${words.from} ${p.symbol} ${p.value}${per}`;
  if (p.kind === "upTo") return `${words.upTo} ${p.symbol} ${p.value}${per}`;
  return `${p.symbol} ${p.value}${per}`;
}

// The same salary in words for screen readers, which read "–" and "/"
// badly: "Rs. 60,000 to 80,000 per month".
export function formatSalaryLabel(
  s: SalaryInput,
  words: SalaryWords = SALARY_WORDS_EN,
): string | null {
  const p = salaryParts(s, words);
  if (!p) return null;
  const per = ` ${words.perWord} ${words.per[s.salaryPeriod]}`;
  if (p.kind === "range")
    return `${p.symbol} ${p.lo} ${words.to} ${p.hi}${per}`;
  if (p.kind === "from") return `${words.from} ${p.symbol} ${p.value}${per}`;
  if (p.kind === "upTo") return `${words.upTo} ${p.symbol} ${p.value}${per}`;
  return `${p.symbol} ${p.value}${per}`;
}

// ─── Counts ──────────────────────────────────────────────────────────────────

// Chip counts: exact below 1,000, then "1K+", "12K+" (rounded down, so it
// never overstates).
export function formatCompactCount(n: number): string {
  if (n < 1000) return String(n);
  return `${Math.floor(n / 1000)}K+`;
}

// ─── Dates ───────────────────────────────────────────────────────────────────

// "YYYY-MM-DD" of the instant in Sri Lanka.
export function slDayKey(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: SL_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

// Midnight in Sri Lanka (UTC+05:30, no daylight saving) as an instant.
export function startOfSlDay(now: Date): Date {
  return new Date(`${slDayKey(now)}T00:00:00+05:30`);
}

// Whole Sri Lanka calendar days from `from` to `to` (negative if earlier).
export function calendarDaysBetween(from: Date, to: Date): number {
  const a = Date.parse(`${slDayKey(from)}T00:00:00Z`);
  const b = Date.parse(`${slDayKey(to)}T00:00:00Z`);
  return Math.round((b - a) / DAY_MS);
}

// "30 Dec", or "30 Dec 2027" when not in the current year.
export function formatShortDate(
  date: Date,
  locale: string,
  now: Date = new Date(),
): string {
  const sameYear = slDayKey(date).slice(0, 4) === slDayKey(now).slice(0, 4);
  return new Intl.DateTimeFormat(localeTag(locale), {
    timeZone: SL_TIME_ZONE,
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
  }).format(date);
}

// "today", "1 day ago", "3 weeks ago" (Intl, so si/ta come out translated).
export function formatPostedAgo(
  date: Date,
  locale: string,
  now: Date = new Date(),
): string {
  const days = Math.max(0, calendarDaysBetween(date, now));
  const tag = localeTag(locale);
  if (days === 0)
    return new Intl.RelativeTimeFormat(tag, { numeric: "auto" }).format(
      0,
      "day",
    );
  const rtf = new Intl.RelativeTimeFormat(tag, { numeric: "always" });
  if (days < 14) return rtf.format(-days, "day");
  if (days < 60) return rtf.format(-Math.floor(days / 7), "week");
  return rtf.format(-Math.floor(days / 30), "month");
}

// "Today" -> "Today": the first letter upper-cased, for a relative date that
// starts a line. Scripts without case (Sinhala, Tamil) come back unchanged.
export function capitalizeFirst(text: string, locale: string): string {
  if (!text) return text;
  const first = text.codePointAt(0)!;
  const ch = String.fromCodePoint(first);
  return ch.toLocaleUpperCase(localeTag(locale)) + text.slice(ch.length);
}

// ─── Place ───────────────────────────────────────────────────────────────────

// "Peradeniya, Kandy", or just "Kandy" when the town is missing or is the
// district itself (never "Kandy, Kandy").
export function formatPlace(
  city: string | null | undefined,
  district: string | null | undefined,
): string {
  const c = city?.trim();
  const d = district?.trim() ?? "";
  // Remote jobs may have neither: the country stands in.
  if (!c && !d) return "Sri Lanka";
  if (!c) return d;
  if (!d || c.localeCompare(d, undefined, { sensitivity: "base" }) === 0)
    return c;
  return `${c}, ${d}`;
}

// ─── Closing date ────────────────────────────────────────────────────────────

export const CLOSING_SOON_DAYS = 3;

export type ClosingState =
  | { kind: "none" } // no closing date
  | { kind: "open"; daysLeft: number }
  | { kind: "soon"; daysLeft: number } // 0 (today) to CLOSING_SOON_DAYS
  | { kind: "closed" };

export function closingState(
  closingDate: Date | null,
  now: Date = new Date(),
): ClosingState {
  if (!closingDate) return { kind: "none" };
  const daysLeft = calendarDaysBetween(now, closingDate);
  if (daysLeft < 0) return { kind: "closed" };
  if (daysLeft <= CLOSING_SOON_DAYS) return { kind: "soon", daysLeft };
  return { kind: "open", daysLeft };
}

// ─── Locale ──────────────────────────────────────────────────────────────────

// Sri Lankan Sinhala and Tamil. English uses en-GB: day before month
// ("30 Dec"), as Sri Lanka writes dates (en-LK gives "Dec 30").
export function localeTag(locale: string): string {
  if (locale === "si") return "si-LK";
  if (locale === "ta") return "ta-LK";
  return "en-GB";
}
