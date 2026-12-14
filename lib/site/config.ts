import { routing, type Locale } from "@/i18n/routing";

/*
 * The one place new code gets base URLs from:
 *   MARKET_URL  slmarket.lk       (NEXT_PUBLIC_APP_URL)
 *   JOBS_URL    jobs.slmarket.lk  (NEXT_PUBLIC_JOBS_URL)
 * Both are public (NEXT_PUBLIC_), so this module is safe in client code.
 * Older code still reads NEXT_PUBLIC_APP_URL / NEXT_PUBLIC_SITE_URL directly;
 * it moves here as those files are touched.
 */

const DEFAULT_MARKET_URL = "https://slmarket.lk";
const DEFAULT_JOBS_URL = "https://jobs.slmarket.lk";

// Empty values count as unset (a blank Vercel variable must not produce
// "Invalid URL"), and a trailing slash is dropped so paths join cleanly.
export function normalizeBaseUrl(value: string | undefined, fallback: string) {
  const v = value?.trim();
  if (!v) return fallback;
  try {
    const url = new URL(v);
    return `${url.protocol}//${url.host}`;
  } catch {
    return fallback;
  }
}

export const MARKET_URL = normalizeBaseUrl(
  process.env.NEXT_PUBLIC_APP_URL,
  DEFAULT_MARKET_URL,
);
export const JOBS_URL = normalizeBaseUrl(
  process.env.NEXT_PUBLIC_JOBS_URL,
  DEFAULT_JOBS_URL,
);

// "/ads" or "ads" -> "/ads"; "" or "/" -> "" (the locale home).
function cleanPath(path: string): string {
  const p = path.trim();
  if (p === "" || p === "/") return "";
  return p.startsWith("/") ? p : `/${p}`;
}

function isLocale(value: string): value is Locale {
  return (routing.locales as readonly string[]).includes(value);
}

// Absolute URL on a base, with the locale prefix every page uses
// (localePrefix "always"). A query string or hash in `path` is kept.
export function withBase(base: string, path: string, locale: string): string {
  const loc = isLocale(locale) ? locale : routing.defaultLocale;
  return `${base}/${loc}${cleanPath(path)}`;
}

export function marketUrl(path: string, locale: string): string {
  return withBase(MARKET_URL, path, locale);
}

export function jobsUrl(path: string, locale: string): string {
  return withBase(JOBS_URL, path, locale);
}
