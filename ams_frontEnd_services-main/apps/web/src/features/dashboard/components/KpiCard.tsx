import { Skeleton } from "@ams/ui";
import type { LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";

type KpiVariant = "default" | "success" | "warning" | "muted";

interface Props {
  label: string;
  value: string | number;
  icon: LucideIcon;
  variant?: KpiVariant;
  to?: string;
  sub?: string;
  isLoading?: boolean;
}

const variantStyles: Record<KpiVariant, {
  accent: string;
  iconText: string;
  bg: string;
}> = {
  default: {
    accent: "bg-blue-500",
    iconText: "text-blue-500 dark:text-blue-400",
    bg: "",
  },
  success: {
    accent: "bg-green-500",
    iconText: "text-green-600 dark:text-green-400",
    bg: "",
  },
  warning: {
    accent: "bg-amber-400",
    iconText: "text-amber-500 dark:text-amber-400",
    bg: "bg-amber-50/40 dark:bg-amber-950/10",
  },
  muted: {
    accent: "bg-slate-300 dark:bg-slate-600",
    iconText: "text-slate-400 dark:text-slate-500",
    bg: "",
  },
};

const sparklinePath = "M0,16 C4,14 6,8 10,10 S16,4 20,6 S26,2 30,4 S36,8 40,6 S46,2 50,4 S56,8 60,6 S66,10 70,8 S76,12 80,10";

function Inner({ label, value, icon: Icon, variant = "default", sub, isLoading }: Omit<Props, "to">) {
  const s = variantStyles[variant];
  return (
    <div
      className={`group relative flex h-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:shadow-lg dark:border-slate-800 dark:bg-gray-900 ${s.bg}`}
    >
      {/* Left accent bar */}
      <div className={`w-1 shrink-0 self-stretch rounded-l-xl ${s.accent}`} />

      <div className="flex min-w-0 flex-1 flex-col p-4">
        {/* Label + icon row */}
        <div className="flex items-center gap-1.5">
          <Icon size={12} className={s.iconText} />
          <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">
            {label}
          </p>
        </div>

        {/* Value */}
        <div className="mt-2">
          {isLoading ? (
            <Skeleton className="h-9 w-20" />
          ) : (
            <p className="text-3xl font-bold tabular-nums leading-none text-slate-900 dark:text-slate-50">
              {String(value)}
            </p>
          )}
        </div>

        {/* Sub + sparkline */}
        <div className="mt-3 flex items-end justify-between gap-2">
          <p className="text-xs text-slate-400 dark:text-slate-500 truncate">{sub ?? ""}</p>
          <div className="h-8 w-20 shrink-0 opacity-20 dark:opacity-15">
            <svg viewBox="0 0 80 20" preserveAspectRatio="none" className="h-full w-full">
              <polyline
                points={sparklinePath.replace(/[MC]/g, "").replace(/[A-Z]/g, "")}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={s.iconText}
              />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}

export function KpiCard({ to, ...rest }: Props) {
  if (to) {
    return (
      <Link to={to} className="block h-full">
        <Inner {...rest} />
      </Link>
    );
  }
  return <Inner {...rest} />;
}
