import { Card, Skeleton } from "@ams/ui";
import type { AlertBucket, AlertItem } from "@/app/api/client";
import {
  AlertCircle,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Info,
  Shield,
} from "lucide-react";
import { useState } from "react";

interface Props {
  total: number;
  critical: AlertBucket;
  high: AlertBucket;
  medium: AlertBucket;
  low: AlertBucket;
  isLoading?: boolean;
}

type Level = "critical" | "high" | "medium" | "low";

const levelConfig: Record<Level, {
  icon: typeof AlertTriangle;
  dot: string;
  badge: string;
  iconColor: string;
  labelText: string;
  emptyText: string;
}> = {
  critical: {
    icon: AlertTriangle,
    dot: "bg-red-500",
    badge: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
    iconColor: "text-red-500",
    labelText: "Critical",
    emptyText: "No critical alerts",
  },
  high: {
    icon: AlertCircle,
    dot: "bg-amber-500",
    badge: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
    iconColor: "text-amber-500",
    labelText: "High",
    emptyText: "No high alerts",
  },
  medium: {
    icon: Shield,
    dot: "bg-blue-500",
    badge: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
    iconColor: "text-blue-500",
    labelText: "Medium",
    emptyText: "No medium alerts",
  },
  low: {
    icon: Info,
    dot: "bg-slate-400",
    badge: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
    iconColor: "text-slate-400",
    labelText: "Low",
    emptyText: "No low priority items",
  },
};

function relativeTimeChip(dateStr: string | undefined | null): string | null {
  if (!dateStr) return null;
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function AlertSection({ level, bucket }: { level: Level; bucket: AlertBucket }) {
  const [open, setOpen] = useState(level === "critical" || level === "high");
  const cfg = levelConfig[level];
  const Icon = cfg.icon;

  return (
    <div>
      <button
        onClick={() => setOpen(o => !o)}
        className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50"
      >
        <span className={`inline-block h-2 w-2 shrink-0 rounded-full ${cfg.dot}`} />
        <span className="flex-1 text-xs font-semibold text-slate-700 dark:text-slate-300">{cfg.labelText}</span>
        <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${cfg.badge}`}>{bucket.count}</span>
        {open ? <ChevronDown size={13} className="text-slate-400" /> : <ChevronRight size={13} className="text-slate-400" />}
      </button>

      {open && (
        <div className="mt-1 space-y-0.5 pl-4">
          {bucket.items.length === 0 ? (
            <p className="px-2 py-2 text-xs text-slate-400">{cfg.emptyText}</p>
          ) : (
            bucket.items.slice(0, 5).map((item: AlertItem, idx: number) => {
              const chip = relativeTimeChip(item.created_at as string | undefined);
              return (
                <div
                  key={idx}
                  className="group flex items-start gap-2 rounded-md px-2 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                >
                  <Icon size={13} className={`mt-0.5 shrink-0 ${cfg.iconColor}`} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs text-slate-700 dark:text-slate-300">{item.label}</p>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      {item.unit_number && (
                        <span className="text-[10px] text-slate-400">Unit {item.unit_number}</span>
                      )}
                      {chip && (
                        <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                          {chip}
                        </span>
                      )}
                    </div>
                  </div>
                  {/* Hover arrow */}
                  <ChevronRight
                    size={12}
                    className="mt-0.5 shrink-0 translate-x-0 text-slate-300 opacity-0 transition-all duration-150 group-hover:translate-x-1 group-hover:opacity-100 dark:text-slate-600"
                  />
                </div>
              );
            })
          )}
          {bucket.count > 5 && (
            <p className="px-2 py-1 text-[11px] text-slate-400">+{bucket.count - 5} more</p>
          )}
        </div>
      )}
    </div>
  );
}

export function AlertCenter({ total, critical, high, medium, low, isLoading }: Props) {
  return (
    <Card className="flex h-full flex-col p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">Alert Center</h2>
          {/* Flashing dot when critical alerts exist */}
          {critical.count > 0 && (
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500" />
            </span>
          )}
        </div>
        {total > 0 && (
          <span
            className="rounded-full bg-slate-900 px-2.5 py-0.5 text-xs font-bold text-white dark:bg-slate-100 dark:text-slate-900"
            style={{ animation: "scale-in 0.2s ease" }}
          >
            {total}
          </span>
        )}
      </div>
      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Prioritised operational alerts</p>

      <div className="mt-4 flex-1 space-y-1 overflow-y-auto">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-9 w-full" />)
        ) : (
          <>
            <AlertSection level="critical" bucket={critical} />
            <AlertSection level="high"     bucket={high} />
            <AlertSection level="medium"   bucket={medium} />
            <AlertSection level="low"      bucket={low} />
          </>
        )}
      </div>

      {total === 0 && !isLoading && (
        <div className="mt-4 flex flex-col items-center justify-center gap-2 py-6 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 dark:bg-green-950">
            <Shield size={18} className="text-green-600 dark:text-green-400" />
          </div>
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">All Clear</p>
          <p className="text-xs text-slate-400">No active alerts at this time</p>
        </div>
      )}
    </Card>
  );
}
