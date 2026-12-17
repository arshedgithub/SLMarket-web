import { isSafeReturnPath } from "@/lib/jobs/routes";

// Sign in on the jobs host, then come back to `returnTo` (a path on this
// site without the locale, "/" by default). Neither part carries the locale:
// Link and the proxy add it to /login, and the login page's router adds it
// to the return path. `locale` is kept for callers and future use.
export const signInHref = (_locale: string, returnTo = "/") => {
  const back = isSafeReturnPath(returnTo) ? returnTo : "/";
  return `/login?callbackUrl=${encodeURIComponent(back)}`;
};
