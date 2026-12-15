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
