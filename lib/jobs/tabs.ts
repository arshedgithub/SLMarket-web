/*
 * Tabs that keep the selected tab in the URL (?tab=government), so a
 * shared or reloaded link opens the same tab. Pure, for tests.
 */

// The tab to show: the URL's value when it is one of `ids`, else the first.
export function tabFromParam<T extends string>(
  ids: readonly T[],
  value: string | null | undefined,
): T {
  return ids.includes(value as T) ? (value as T) : ids[0];
}

// `href` with ?param= set to `tab`, or removed when `tab` is the default,
// so the plain page URL stays clean. Other query values and the hash stay.
export function hrefWithTab(
  href: string,
  param: string,
  tab: string,
  defaultTab: string,
): string {
  const url = new URL(href, "http://x");
  if (tab === defaultTab) url.searchParams.delete(param);
  else url.searchParams.set(param, tab);
  const qs = url.searchParams.toString();
  return `${url.pathname}${qs ? `?${qs}` : ""}${url.hash}`;
}
