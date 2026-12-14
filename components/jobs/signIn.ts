// Sign in on the jobs host, then come back to the jobs home.
export const signInHref = (locale: string) =>
  `/login?callbackUrl=${encodeURIComponent(`/${locale}`)}`;
