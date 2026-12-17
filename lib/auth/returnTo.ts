import { routing } from "@/i18n/routing";

/*
 * Where to go after signing in or registering, from ?next= or ?callbackUrl=.
 * The auth pages navigate with the locale-aware router, which adds the
 * locale itself, so a leading "/en" (or "/si", "/ta") is dropped here;
 * otherwise "/en/jobs" would become "/en/en/jobs". Only same-site paths
 * are accepted ("/x", not "//host" or "https://host").
 */
export function authReturnPath(raw: string | null | undefined): string | null {
  if (
    !raw ||
    !raw.startsWith("/") ||
    raw.startsWith("//") ||
    raw.includes("\\")
  )
    return null;
  for (const locale of routing.locales) {
    if (raw === `/${locale}`) return "/";
    if (raw.startsWith(`/${locale}/`) || raw.startsWith(`/${locale}?`)) {
      const rest = raw.slice(locale.length + 1);
      return rest.startsWith("?") ? `/${rest}` : rest;
    }
  }
  return raw;
}

export function authReturnPathFromUrl(): string | null {
  const p = new URLSearchParams(window.location.search);
  return authReturnPath(p.get("next") ?? p.get("callbackUrl"));
}
