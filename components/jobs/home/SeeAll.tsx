import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";

export function SeeAll({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 shrink-0 items-center gap-1 text-sm font-semibold text-jobs-primary hover:underline"
    >
      {label}
      <ArrowRight aria-hidden className="size-4" />
    </Link>
  );
}
