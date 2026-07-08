import { Card, Skeleton } from "@ams/ui";
import type { ActivityEvent } from "@/app/api/client";
import {
  AlertCircle,
  Car,
  CheckCircle2,
  ChevronRight,
  FileText,
  Heart,
  LogOut,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
} from "lucide-react";

interface Props {
  events: ActivityEvent[];
  isLoading?: boolean;
}

const EVENT_CONFIG: Record<string, { icon: typeof UserPlus; iconBg: string; iconColor: string }> = {
  RESIDENT_ADDED:      { icon: UserPlus,     iconBg: "bg-green-100 dark:bg-green-950",  iconColor: "text-green-600 dark:text-green-400" },
  RESIDENT_MOVED_OUT:  { icon: LogOut,       iconBg: "bg-slate-100 dark:bg-slate-800",  iconColor: "text-slate-500 dark:text-slate-400" },
  VISITOR_CHECKED_IN:  { icon: UserCheck,    iconBg: "bg-blue-100 dark:bg-blue-950",    iconColor: "text-blue-600 dark:text-blue-400" },
  VISITOR_CHECKED_OUT: { icon: UserMinus,    iconBg: "bg-slate-100 dark:bg-slate-800",  iconColor: "text-slate-500 dark:text-slate-400" },
  COMPLAINT_CREATED:   { icon: AlertCircle,  iconBg: "bg-amber-100 dark:bg-amber-950",  iconColor: "text-amber-500 dark:text-amber-400" },
  COMPLAINT_RESOLVED:  { icon: CheckCircle2, iconBg: "bg-green-100 dark:bg-green-950",  iconColor: "text-green-600 dark:text-green-400" },
  VEHICLE_ADDED:       { icon: Car,          iconBg: "bg-blue-100 dark:bg-blue-950",    iconColor: "text-blue-600 dark:text-blue-400" },
  PET_ADDED:           { icon: Heart,        iconBg: "bg-slate-100 dark:bg-slate-800",  iconColor: "text-slate-500 dark:text-slate-400" },
  LEASE_CREATED:       { icon: FileText,     iconBg: "bg-blue-100 dark:bg-blue-950",    iconColor: "text-blue-600 dark:text-blue-400" },
};

const DEFAULT_CONFIG = {
  icon: Users,
  iconBg: "bg-slate-100 dark:bg-slate-800",
  iconColor: "text-slate-500 dark:text-slate-400",
};

function formatRelativeTime(ts: string | null | undefined): string {
  if (!ts) return "—";
  const diff = Date.now() - new Date(ts).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function timeBucket(ts: string | null | undefined): string {
  if (!ts) return "Unknown";
  const diffDays = Math.floor((Date.now() - new Date(ts).getTime()) / 86400000);
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays <= 7) return `${diffDays} days ago`;
  return new Date(ts).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function ActivityFeed({ events, isLoading }: Props) {
  // Group events by time bucket
  const groups: { bucket: string; items: ActivityEvent[] }[] = [];
  events.slice(0, 20).forEach(event => {
    const b = timeBucket(event.timestamp);
    const last = groups[groups.length - 1];
    if (last && last.bucket === b) {
      last.items.push(event);
    } else {
      groups.push({ bucket: b, items: [event] });
    }
  });

  let globalIdx = 0;

  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">Activity Feed</h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Last 30 days · newest first</p>
        </div>
        {!isLoading && events.length > 0 && (
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {events.length}
          </span>
        )}
      </div>

      <div className="relative mt-4 max-h-96 overflow-y-auto">
        {isLoading ? (
          <div className="space-y-0.5">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 py-2">
                <Skeleton className="h-7 w-7 rounded-full shrink-0" />
                <div className="flex-1 space-y-1">
                  <Skeleton className="h-3 w-3/4" />
                  <Skeleton className="h-2.5 w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
            <Users size={24} className="text-slate-300 dark:text-slate-600" />
            <p className="text-xs text-slate-400">No recent activity</p>
          </div>
        ) : (
          <>
            {/* Vertical timeline line */}
            <div className="absolute left-3.5 top-6 bottom-8 w-px bg-slate-100 dark:bg-slate-800" />

            {groups.map(({ bucket, items }) => (
              <div key={bucket}>
                {/* Bucket separator */}
                <div className="relative mb-1 flex items-center gap-2 py-1">
                  <span className="relative z-10 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-slate-400 dark:bg-gray-900 dark:text-slate-500">
                    {bucket}
                  </span>
                </div>

                {items.map((event) => {
                  const cfg = EVENT_CONFIG[event.event_type] ?? DEFAULT_CONFIG;
                  const Icon = cfg.icon;
                  const delay = Math.min(globalIdx, 10) * 30;
                  globalIdx++;
                  return (
                    <div
                      key={globalIdx}
                      className="relative flex items-start gap-3 rounded-lg py-2 pl-1 pr-2 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      style={{
                        animation: `fade-in 0.3s ease both`,
                        animationDelay: `${delay}ms`,
                      }}
                    >
                      {/* Icon sits ON the timeline line */}
                      <div className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-white dark:border-gray-900 ${cfg.iconBg}`}>
                        <Icon size={12} className={cfg.iconColor} />
                      </div>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <p className="truncate text-xs font-medium text-slate-700 dark:text-slate-300">
                          {event.label}
                        </p>
                        <p className="mt-0.5 text-[10px] text-slate-400 dark:text-slate-500">
                          {event.unit_number ? `Unit ${event.unit_number} · ` : ""}
                          {formatRelativeTime(event.timestamp)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}

            {events.length >= 20 && (
              <div className="relative z-10 mt-3 flex justify-end">
                <button className="flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:underline dark:text-blue-400">
                  Load earlier <ChevronRight size={11} />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </Card>
  );
}
