/*
 * Rules for the jobs site chrome, kept pure for tests.
 */

// The phone bottom nav is hidden on job pages (they have their own sticky
// apply bar) and anywhere in an apply flow.
export function bottomNavHidden(pathname: string): boolean {
  return (
    pathname.startsWith("/job/") ||
    pathname === "/apply" ||
    pathname.startsWith("/apply/") ||
    /\/apply(\/|$)/.test(pathname)
  );
}
