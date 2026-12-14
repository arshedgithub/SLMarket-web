import Image from "next/image";
import { Link } from "@/i18n/navigation";

// The logo file is switchable by path (PNG today, SVG later). It has navy
// lettering, so in dark mode it sits on a small white plate.
export const JOBS_LOGO_SRC = "/images/jobs/logo.png";

export function JobsLogo({ priority = false }: { priority?: boolean }) {
  return (
    <Link
      href="/"
      aria-label="SLMarket Jobs home"
      className="inline-flex shrink-0 items-center rounded-md dark:bg-white dark:px-1.5 dark:py-1"
    >
      <Image
        src={JOBS_LOGO_SRC}
        alt="SLMarket Jobs"
        width={652}
        height={112}
        priority={priority}
        className="h-7 w-auto sm:h-8"
      />
    </Link>
  );
}
