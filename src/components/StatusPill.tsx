import { HealthStatus } from "@/types/costcontrol";

interface StatusPillProps {
  status: HealthStatus;
  compact?: boolean;
}

const STYLES: Record<
  HealthStatus,
  { label: string; bg: string; text: string; dot: string; ring: string }
> = {
  aman: {
    label: "Aman",
    bg: "bg-emerald-50",
    text: "text-emerald-800",
    dot: "bg-emerald-600",
    ring: "ring-emerald-200",
  },
  waspada: {
    label: "Waspada",
    bg: "bg-amber-50",
    text: "text-amber-800",
    dot: "bg-amber-500",
    ring: "ring-amber-200",
  },
  boncos: {
    label: "Boncos",
    bg: "bg-red-50",
    text: "text-red-800",
    dot: "bg-red-600",
    ring: "ring-red-200",
  },
};

export function StatusPill({ status, compact = false }: StatusPillProps) {
  const cfg = STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md font-semibold ring-1 ring-inset ${cfg.bg} ${cfg.text} ${cfg.ring} ${
        compact ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-xs"
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} aria-hidden="true" />
      {cfg.label}
    </span>
  );
}
