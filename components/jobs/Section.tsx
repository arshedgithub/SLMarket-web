import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";

export function Section({
  title,
  subtitle,
  more,
  children,
  id,
}: {
  title: string;
  subtitle?: string;
  more?: { href: string; label: string };
  children: React.ReactNode;
  id?: string;
}) {
  return (
    <section aria-labelledby={id} className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <h2 id={id} className="font-heading text-xl font-bold text-jobs-text sm:text-2xl">
            {title}
          </h2>
          {subtitle && <p className="mt-1 text-sm text-jobs-muted">{subtitle}</p>}
        </div>
        {more && (
          <Link
            href={more.href}
            className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-jobs-primary hover:underline"
          >
            {more.label}
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-jobs-border bg-jobs-surface px-6 py-10 text-center">
      <p className="text-base font-semibold text-jobs-text">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-jobs-muted">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
