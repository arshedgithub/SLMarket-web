import { HERO_IMAGE } from "@/lib/jobs/heroImage";

/*
 * The hero background, behind the text and never in its way:
 *   phones (< 768px)   nothing is downloaded: no source matches and the
 *                      <img> holds a 1-pixel inline GIF; the navy gradient
 *                      shows instead
 *   tablets            the 1280px file only
 *   desktop            1280 / 1920 / 2172 by screen width and density
 *   Save-Data on       (prefers-reduced-data) nothing is downloaded
 * AVIF first, WebP second.
 *
 * The picture is 3:1 and its icons fill most of its height, so it is never
 * cropped top or bottom: it takes the hero's full height at its own aspect
 * ratio, sits on the right, and its left edge fades into the hero's navy.
 * On a wide screen that means navy on the left (where the text is) and the
 * whole picture on the right. At hero heights of 300 to 350px it renders
 * about 900 to 1050 CSS pixels wide, which is what `sizes` says.
 * While it loads, the dominant colour and a 24px blurred copy (inline) sit
 * in the same box, so there is no flash and no shift.
 */

const BLANK =
  "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
const TABLET = "(min-width: 768px) and (max-width: 1023px)";
const DESKTOP = "(min-width: 1024px)";

const SIZES = "1050px";

const set = (ext: "avif" | "webp", widths: readonly number[]) =>
  widths.map((w) => `${HERO_IMAGE.base}-${w}.${ext} ${w}w`).join(", ");

export const heroSrcSet = {
  tabletAvif: set("avif", [1280]),
  desktopAvif: set("avif", HERO_IMAGE.widths),
  TABLET,
  DESKTOP,
};

export function HeroImage() {
  return (
    <div
      aria-hidden
      className="jobs-hero-art absolute inset-y-0 right-0 -z-20 hidden aspect-[3/1] h-full bg-cover bg-center md:block"
      style={{
        backgroundColor: HERO_IMAGE.dominantColor,
        backgroundImage: `url(${HERO_IMAGE.placeholder})`,
      }}
    >
      <picture>
        <source media="(prefers-reduced-data: reduce)" srcSet={BLANK} />
        <source
          media={TABLET}
          type="image/avif"
          srcSet={set("avif", [1280])}
          sizes={SIZES}
        />
        <source
          media={TABLET}
          type="image/webp"
          srcSet={set("webp", [1280])}
          sizes={SIZES}
        />
        <source
          media={DESKTOP}
          type="image/avif"
          srcSet={set("avif", HERO_IMAGE.widths)}
          sizes={SIZES}
        />
        <source
          media={DESKTOP}
          type="image/webp"
          srcSet={set("webp", HERO_IMAGE.widths)}
          sizes={SIZES}
        />
        <img
          src={BLANK}
          alt=""
          width={HERO_IMAGE.width}
          height={HERO_IMAGE.height}
          decoding="async"
          fetchPriority="high"
          className="h-full w-full object-cover"
        />
      </picture>
    </div>
  );
}

// Preloads for the jobs home <head> only (React hoists <link> elements).
// They match the <picture> exactly, so the browser never fetches twice.
export function HeroPreload() {
  return (
    <>
      <link
        rel="preload"
        as="image"
        type="image/avif"
        imageSrcSet={heroSrcSet.tabletAvif}
        imageSizes={SIZES}
        media={TABLET}
      />
      <link
        rel="preload"
        as="image"
        type="image/avif"
        imageSrcSet={heroSrcSet.desktopAvif}
        imageSizes={SIZES}
        media={DESKTOP}
        fetchPriority="high"
      />
    </>
  );
}
