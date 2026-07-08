import { Skeleton } from "@ams/ui";
import type { LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";

type Severity = "critical" | "warning" | "info" | "neutral";

interface Props {
  label: string;
  value: number;
  icon: LucideIcon;
  severity: Severity;
  to: string;
  sub?: string;
  isLoading?: boolean;
}

const severityStyles: Record<Severity, {
  border: string;
  glow: string;
  iconBg: string;
  iconText: string;
  valueText: string;
  subText: string;
  pingColor: string;
}> = {
  critical: {
    border: "border-red-200 dark:border-red-900",
    glow: "shadow-red-100 dark:shadow-red-950",
    iconBg: "bg-red-100 dark:bg-red-950",
    iconText: "text-red-600 dark:text-red-400",
    valueText: "text-red-600 dark:text-red-400",
    subText: "text-red-500 dark:text-red-400",
    pingColor: "bg-red-400",
  },
  warning: {
    border: "border-amber-200 dark:border-amber-800",
    glow: "shadow-amber-100 dark:shadow-amber-950",
    iconBg: "bg-amber-100 dark:bg-amber-950",
    iconText: "text-amber-600 dark:text-amber-400",
    valueText: "text-amber-600 dark:text-amber-400",
    subText: "text-amber-500 dark:text-amber-400",
    pingColor: "bg-amber-400",
  },
  info: {
    border: "border-blue-200 dark:border-blue-900",
    glow: "",
    iconBg: "bg-blue-100 dark:bg-blue-950",
    iconText: "text-blue-600 dark:text-blue-400",
    valueText: "text-blue-700 dark:text-blue-300",
    subText: "text-blue-500 dark:text-blue-400",
    pingColor: "bg-blue-400",
  },
  neutral: {
    border: "border-slate-200 dark:border-slate-800",
    glow: "",
    iconBg: "bg-slate-100 dark:bg-slate-800",
    iconText: "text-slate-500 dark:text-slate-400",
    valueText: "text-slate-700 dark:text-slate-300",
    subText: "text-slate-400 dark:text-slate-500",
    pingColor: "bg-slate-400",
  },
};

export function AlertCountCard({ label, value, icon: Icon, severity, to, sub, isLoading }: Props) {
  const s = severityStyles[severity];
  const isActive = value > 0 && (severity === "critical" || severity === "warning");
  const isCriticalActive = value > 0 && severity === "critical";

  return (
    <Link
      to={to}
      className={`group relative block overflow-hidden rounded-xl border bg-white p-4 shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:shadow-lg dark:bg-gray-900 ${s.border} ${isActive ? s.glow : ""}`}
    >
      {/* Pulse ring overlay for critical + active */}
      {isCriticalActive && (
        <span className="pointer-events-none absolute inset-0 rounded-xl ring-2 ring-red-400 ring-offset-0 animate-pulse" />
      )}

      {/* Warning: static amber border glow */}
      {value > 0 && severity === "warning" && (
        <span className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-amber-300 dark:ring-amber-700" />
      )}

      <div className="flex items-start justify-between gap-3">
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${s.iconBg}`}>
          <Icon size={17} className={s.iconText} />
        </div>

        {/* Live pulse dot when value > 0 */}
        {value > 0 && (
          <span className="relative flex h-2.5 w-2.5 mt-1">
            <span className={`absolute inline-flex h-full w-full animate-ping rounded-full ${s.pingColor} opacity-60`} />
            <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${s.pingColor}`} />
          </span>
        )}
      </div>

      <div className="mt-3">
        {isLoading ? (
          <Skeleton className="h-9 w-16" />
        ) : (
          <p className={`text-3xl font-bold tabular-nums tracking-tight ${s.valueText}`}>
            {value}
          </p>
        )}
        <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          {label}
        </p>
        {sub && <p className={`mt-0.5 text-[11px] ${s.subText}`}>{sub}</p>}
      </div>
    </Link>
  );
}
