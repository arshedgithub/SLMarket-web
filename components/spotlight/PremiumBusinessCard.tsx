"use client";

import type { Ref } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { ArrowRight, BadgeCheck, Crown, Star, Truck, Zap } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { rupees } from "@/lib/format";

/*
 * The paid premium storefront in the ads grid: an always-navy card with a gold
 * edge (tokens and .premium-shop-* styles in app/globals.css).
 *
 *   phone (<640)   one full-width card: info, then the tiles, then the CTA
 *   tablet         a full row: info 42% left, three square tiles right
 *   laptop+        two grid columns, one row tall: info left, the tiles as a
 *                  mosaic (one tall, two stacked) right
 *
 * One tab stop: the CTA is the only link, stretched over the whole card.
 * The tiles are pictures of the shop's ads, not links of their own.
 */

export type PremiumShop = {
  name: string;
  logoUrl: string | null;
  coverUrl: string | null;
  verified: boolean;
  rating: number | null; // null: no rating row
  reviewCount: number;
  category: string;
  city: string;
  replyTime: string | null; // already worded, e.g. "Replies within 1 hr"
  delivery: string | null; // already worded, e.g. "Islandwide delivery"
  adsCount: number;
  href: string;
  isPaidPlacement: boolean;
};

export type PremiumProduct = {
  imageUrl: string;
  // Rupees; 0 = free; null = no chip (contact for price).
  price: number | null;
  href: string;
  alt: string; // the ad's title: tiles show no names, the image says what it is
};

type Props = {
  shop: PremiumShop;
  products: PremiumProduct[]; // first 3 are shown
  // Spotlight plumbing: impression tracking, click tracking, outside links.
  cardRef?: Ref<HTMLElement>;
  onVisit?: () => void;
  external?: boolean;
};

// One line always ("Rs." never wraps from the number). 11px on phones so a
// seven-digit price still fits a ~96px tile; 12px from 640px.
const PRICE_CHIP =
  "absolute bottom-1 left-1 whitespace-nowrap rounded-full bg-[color:var(--premium-navy-1)]/85 px-1.5 py-1 text-[11px] font-bold leading-none tracking-tight text-white shadow-sm backdrop-blur-sm sm:bottom-1.5 sm:left-1.5 sm:px-2 sm:text-xs sm:tracking-normal";

export function PremiumBusinessCard({
  shop,
  products,
  cardRef,
  onVisit,
  external = false,
}: Props) {
  const t = useTranslations("listings");
  const tiles = products.slice(0, 3);
  const trust = [
    shop.replyTime && { key: "reply", Icon: Zap, label: shop.replyTime },
    shop.delivery && { key: "delivery", Icon: Truck, label: shop.delivery },
  ].filter((f): f is { key: string; Icon: typeof Zap; label: string } =>
    Boolean(f),
  );
  const visit = t("premiumCard.visitShop", { count: shop.adsCount });
  const linkCls =
    // Not positioned: its ::after stretches over the whole card (the article).
    "flex h-12 w-full items-center justify-center gap-1.5 rounded-xl bg-[image:var(--premium-gold)] px-4 text-sm font-semibold text-[color:var(--premium-navy-1)] shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] transition-[filter] hover:brightness-105 focus-visible:outline-none sm:h-11 after:absolute after:inset-0 after:z-10 after:content-['']";
  // The card itself, not the button, gets the gold focus ring (globals.css).
  const ctaInner = (
    <>
      <span className="truncate">{visit}</span>
      <ArrowRight aria-hidden className="h-4 w-4 shrink-0" />
    </>
  );

  return (
    <article
      ref={cardRef}
      aria-label={shop.name}
      className="premium-shop-card spotlight-slot group isolate col-span-full grid grid-cols-1 overflow-hidden sm:grid-cols-[42%_58%] sm:grid-rows-[1fr_auto] lg:col-span-2 lg:h-full"
    >
      <span aria-hidden className="premium-shop-shine" />

      {shop.isPaidPlacement && (
        <span className="absolute right-3 top-3 z-20 rounded-md bg-white/15 px-1.5 py-0.5 text-[11px] font-medium leading-4 text-white/85">
          {t("premiumCard.ad")}
        </span>
      )}

      {/* Info: cover, identity, trust line. */}
      <div className="relative flex min-w-0 flex-col sm:col-start-1 sm:row-start-1">
        <div className="premium-shop-cover relative h-24 shrink-0">
          {shop.coverUrl && (
            <>
              <Image
                src={shop.coverUrl}
                alt=""
                fill
                unoptimized
                sizes="(min-width: 1024px) 260px, (min-width: 640px) 42vw, 100vw"
                className="object-cover"
              />
              {/* Keeps any banner on brand and the badge readable. */}
              <span
                aria-hidden
                className="absolute inset-0 bg-gradient-to-b from-[#0b1f4b]/35 to-[#0b1f4b]/70"
              />
            </>
          )}
          <span className="absolute left-3 top-3 z-10 inline-flex items-center gap-1 rounded-full bg-[image:var(--premium-gold)] px-2.5 py-1 text-xs font-bold leading-none text-[color:var(--premium-navy-1)] shadow-sm">
            <Crown aria-hidden className="h-3.5 w-3.5" />
            {t("premiumCard.premium")}
          </span>
        </div>

        <div className="flex min-w-0 flex-col gap-1 px-4 pb-3">
          <Logo shop={shop} alt={t("premiumCard.logoAlt", { name: shop.name })} />

          <h3
            title={shop.name}
            className="flex min-w-0 items-center gap-1.5 text-lg font-bold leading-6"
          >
            <span className="truncate">{shop.name}</span>
            {shop.verified && (
              <span title={t("premiumCard.verified")} className="shrink-0">
                <BadgeCheck
                  aria-hidden
                  className="h-[18px] w-[18px] fill-[color:var(--premium-gold-1)] text-[color:var(--premium-navy-1)]"
                />
                <span className="sr-only">{t("premiumCard.verified")}</span>
              </span>
            )}
          </h3>

          {shop.rating !== null && (
            <p className="flex items-center gap-1 text-[13px] text-[color:var(--premium-meta)]">
              <Star
                aria-hidden
                className="h-3.5 w-3.5 shrink-0 fill-[color:var(--premium-gold-1)] text-[color:var(--premium-gold-1)]"
              />
              <span className="font-semibold text-white">
                {shop.rating.toFixed(1)}
              </span>
              <span>({t("card.reviews", { count: shop.reviewCount })})</span>
            </p>
          )}

          <p className="flex min-w-0 items-center gap-1 text-[13px] text-[color:var(--premium-meta)]">
            <span className="shrink-0 whitespace-nowrap">{shop.category}</span>
            {shop.city && (
              <>
                <span aria-hidden>&middot;</span>
                <span className="min-w-0 truncate">{shop.city}</span>
              </>
            )}
          </p>

          {trust.length > 0 && (
            <p className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px] text-[color:var(--premium-meta)]">
              {trust.map(({ key, Icon, label }, i) => (
                <span key={key} className="inline-flex min-w-0 items-center gap-1">
                  {i > 0 && <span aria-hidden>&middot;</span>}
                  <Icon
                    aria-hidden
                    className="h-3.5 w-3.5 shrink-0 text-[color:var(--premium-gold-1)]"
                  />
                  <span className="truncate">{label}</span>
                </span>
              ))}
            </p>
          )}
        </div>
      </div>

      {/* Showcase: up to 3 of the shop's ads, centred when fewer. */}
      {tiles.length > 0 && (
        <ul
          className={`grid min-h-0 gap-2 px-4 pb-3 sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:py-3 sm:pl-0 sm:pr-3 sm:pt-9 ${showcaseGrid(tiles.length)}`}
        >
          {tiles.map((p, i) => (
            <li
              key={`${p.imageUrl}-${i}`}
              className={`relative min-h-24 overflow-hidden rounded-xl bg-white/10 ring-1 ring-white/10 ${
                tiles.length === 3 && i === 0 ? "lg:row-span-2" : ""
              } aspect-square lg:aspect-auto`}
            >
              <Image
                src={p.imageUrl}
                alt={p.alt}
                fill
                unoptimized
                sizes="(min-width: 1024px) 160px, (min-width: 640px) 18vw, 33vw"
                className="object-cover"
              />
              {p.price !== null && (
                <span className={PRICE_CHIP}>
                  {p.price === 0 ? t("adPage.free") : rupees(p.price)}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}

      {/* The one action. */}
      <div className="px-4 pb-4 sm:col-start-1 sm:row-start-2">
        {external ? (
          <a
            href={shop.href}
            target="_blank"
            rel="sponsored noopener noreferrer"
            onClick={onVisit}
            className={linkCls}
          >
            {ctaInner}
            <span className="sr-only"> ({t("spotlight.opensNewTab")})</span>
          </a>
        ) : (
          <Link href={shop.href} onClick={onVisit} className={linkCls}>
            {ctaInner}
          </Link>
        )}
      </div>
    </article>
  );
}

// 3 tiles: a row on phone and tablet, a mosaic (one tall, two stacked) from
// laptop. 1 or 2 tiles: centred, never an empty box.
function showcaseGrid(count: number): string {
  if (count === 3)
    return "grid-cols-3 lg:grid-cols-[1.15fr_1fr] lg:grid-rows-2 lg:[&>li:nth-child(2)]:col-start-2 lg:[&>li:nth-child(3)]:col-start-2";
  if (count === 2)
    return "mx-auto w-full max-w-[22rem] grid-cols-2 sm:self-center lg:max-w-none lg:self-stretch";
  return "mx-auto w-full max-w-[11rem] grid-cols-1 sm:self-center lg:max-w-[14rem]";
}

function Logo({ shop, alt }: { shop: PremiumShop; alt: string }) {
  return (
    // Gold ring around a 56px logo, a third of it over the cover.
    <span className="relative z-10 -mt-7 mb-1 flex h-14 w-14 shrink-0 rounded-full bg-[image:var(--premium-gold)] p-[2px] shadow-[0_4px_12px_rgba(0,0,0,0.3)]">
      {shop.logoUrl ? (
        <span className="relative h-full w-full overflow-hidden rounded-full bg-white">
          <Image
            src={shop.logoUrl}
            alt={alt}
            fill
            unoptimized
            sizes="56px"
            className="object-cover"
          />
        </span>
      ) : (
        <span
          role="img"
          aria-label={alt}
          className="flex h-full w-full items-center justify-center rounded-full bg-[color:var(--premium-navy-1)] text-base font-bold tracking-wide text-[color:var(--premium-gold-1)]"
        >
          {initials(shop.name)}
        </span>
      )}
    </span>
  );
}

function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters =
    words.length > 1 ? words[0][0] + words[1][0] : (words[0] ?? "").slice(0, 2);

  return letters.toUpperCase();
}

/* Same footprint while the slot loads: navy, no motion beyond a soft pulse. */
export function PremiumBusinessCardSkeleton() {
  return (
    <div
      aria-hidden
      className="premium-shop-card col-span-full grid grid-cols-1 overflow-hidden sm:grid-cols-[42%_58%] lg:col-span-2 lg:h-full lg:min-h-[296px]"
    >
      <div className="flex flex-col">
        <div className="h-24 bg-white/10" />
        <div className="flex flex-col gap-2 px-4 pb-4">
          <span className="-mt-7 h-14 w-14 rounded-full bg-[#1d3c7a] ring-2 ring-[#24478f]" />
          <span className="h-5 w-3/4 animate-pulse rounded bg-white/15" />
          <span className="h-3.5 w-1/2 animate-pulse rounded bg-white/10" />
          <span className="h-3.5 w-2/3 animate-pulse rounded bg-white/10" />
          <span className="mt-2 h-12 w-full animate-pulse rounded-xl bg-white/15 sm:h-11" />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 px-4 pb-4 sm:py-3 sm:pl-0 sm:pr-3 sm:pt-9 lg:grid-cols-[1.15fr_1fr] lg:grid-rows-2">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={`aspect-square animate-pulse rounded-xl bg-white/10 lg:aspect-auto ${
              i === 0 ? "lg:row-span-2" : "lg:col-start-2"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
