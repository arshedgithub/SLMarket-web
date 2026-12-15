import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getViewer } from "@/lib/jobs/viewer";
import { searchPath } from "@/lib/jobs/routes";
import { signInHref } from "@/components/jobs/signIn";

// The signed-in user, or a redirect to sign in that comes back to `path`.
export async function requireViewer(locale: string, path: string) {
  const viewer = await getViewer();
  if (!viewer) redirect(signInHref(locale, path));
  return viewer;
}

export function MePage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <h1 className="jobs-h1">{title}</h1>
      <div className="mt-6">{children}</div>
    </div>
  );
}

export async function MeEmpty({ body }: { body: string }) {
  const t = await getTranslations("jobs.me");
  return (
    <div className="rounded-xl border border-jobs-border bg-jobs-surface p-6 text-center">
      <p className="mx-auto max-w-md text-jobs-body">{body}</p>
      <Link
        href={searchPath()}
        className="mt-4 inline-flex min-h-11 items-center rounded-[10px] bg-jobs-primary px-4 text-sm font-semibold text-jobs-primary-text hover:bg-jobs-primary-hover"
      >
        {t("browseJobs")}
      </Link>
    </div>
  );
}
