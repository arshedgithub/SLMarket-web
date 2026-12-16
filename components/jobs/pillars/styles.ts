import type { PillarId } from "@/lib/jobs/pillars";

// Tailwind classes per pillar, written out in full so Tailwind finds them.
export const PILLAR_TEXT: Record<PillarId, string> = {
  private: "text-jobs-pillar-private",
  government: "text-jobs-pillar-government",
  overseas: "text-jobs-pillar-overseas",
  gazettes: "text-jobs-pillar-gazettes",
  walkins: "text-jobs-pillar-walkins",
};

export const PILLAR_SOFT: Record<PillarId, string> = {
  private: "bg-jobs-pillar-private-soft",
  government: "bg-jobs-pillar-government-soft",
  overseas: "bg-jobs-pillar-overseas-soft",
  gazettes: "bg-jobs-pillar-gazettes-soft",
  walkins: "bg-jobs-pillar-walkins-soft",
};

// On the white hero chips the chip is white in both themes, so the icon
// keeps its light-theme colour.
export const PILLAR_ON_WHITE: Record<PillarId, string> = {
  private: "text-[#0e7490]",
  government: "text-[#1e3a8a]",
  overseas: "text-[#0f766e]",
  gazettes: "text-[#b45309]",
  walkins: "text-[#6d28d9]",
};

// Solid tile behind a white icon (the phone hero tiles). Same hues as
// PILLAR_ON_WHITE; white on each is at least 4.5:1.
export const PILLAR_SOLID: Record<PillarId, string> = {
  private: "bg-[#0e7490]",
  government: "bg-[#1e3a8a]",
  overseas: "bg-[#0f766e]",
  gazettes: "bg-[#b45309]",
  walkins: "bg-[#6d28d9]",
};
