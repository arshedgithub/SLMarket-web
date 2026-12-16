import { Link } from "@/i18n/navigation";

/*
 * The jobs logo, built by scripts/optimize-jobs-assets.mjs at the exact
 * rendered size (208x36 CSS px, files at 2x): AVIF, then WebP, then PNG.
 * Dark mode swaps to logo-dark (light lettering) by the theme class; both
 * pictures have the same box, so the swap never moves anything. The dark
 * one loads lazily, so light-mode visitors never download it.
 * TODO(svg): replace with SVG files when the vector logo exists.
 */

const W = 208;
const H = 36;

function LogoPicture({
  name,
  eager,
  className,
}: {
  name: "logo" | "logo-dark";
  eager: boolean;
  className: string;
}) {
  const base = `/images/jobs/${name}`;
  return (
    <picture className={className}>
      <source type="image/avif" srcSet={`${base}.avif 2x`} />
      <source type="image/webp" srcSet={`${base}.webp 2x`} />
      <img
        src={`${base}.png`}
        alt="SLMarket Jobs"
        width={W}
        height={H}
        decoding="async"
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : "auto"}
        className="h-7 w-auto lg:h-9"
      />
    </picture>
  );
}

export function JobsLogo({
  priority = false,
  tone = "auto",
}: {
  priority?: boolean;
  // "onDark": always the light-lettered logo (navy footer).
  tone?: "auto" | "onDark";
}) {
  return (
    <Link href="/" className="inline-flex shrink-0 items-center">
      {tone === "onDark" ? (
        <LogoPicture name="logo-dark" eager={false} className="block" />
      ) : (
        <>
          <LogoPicture
            name="logo"
            eager={priority}
            className="block dark:hidden"
          />
          <LogoPicture
            name="logo-dark"
            eager={false}
            className="hidden dark:block"
          />
        </>
      )}
    </Link>
  );
}
