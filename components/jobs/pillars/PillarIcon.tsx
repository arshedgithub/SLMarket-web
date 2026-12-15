import {
  Briefcase,
  CalendarClock,
  CircleCheck,
  FileBadge,
  Globe,
  Landmark,
  type LucideIcon,
} from "lucide-react";
import type { Pillar } from "@/lib/jobs/pillars";

const ICONS: Record<Pillar["icon"], LucideIcon> = {
  Briefcase,
  Landmark,
  Globe,
  FileBadge,
  CalendarClock,
};

// A pillar's icon. Overseas gets a small check in the corner: licensed
// agencies only. Decorative: the label next to it carries the meaning.
export function PillarIcon({
  pillar,
  className = "size-4",
}: {
  pillar: Pillar;
  className?: string;
}) {
  const Icon = ICONS[pillar.icon];
  if (!pillar.checkBadge) return <Icon aria-hidden className={`shrink-0 ${className}`} />;
  return (
    <span aria-hidden className="relative inline-flex shrink-0">
      <Icon className={className} />
      <CircleCheck
        className="absolute -bottom-1 -right-1 size-[55%] rounded-full bg-current fill-current stroke-white"
        strokeWidth={3}
      />
    </span>
  );
}
