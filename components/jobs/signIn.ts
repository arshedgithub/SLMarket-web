import { isSafeReturnPath } from "@/lib/jobs/routes";

// Sign in on the jobs host, then come back to `returnTo` (a path on this
// site without the locale, "/" by default).
export const signInHref = (locale: string, returnTo = "/") => {
  const back = isSafeReturnPath(returnTo) ? returnTo : "/";
  const target = back === "/" ? `/${locale}` : `/${locale}${back}`;
  return `/login?callbackUrl=${encodeURIComponent(target)}`;
};
