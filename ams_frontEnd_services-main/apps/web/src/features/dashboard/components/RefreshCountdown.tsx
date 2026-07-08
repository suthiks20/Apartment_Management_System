import { RefreshCw } from "lucide-react";

interface Props {
  intervalMs: number;
  isFetching: boolean;
  dataUpdatedAt: number;
  onRefresh: () => void;
}

const RADIUS = 9;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function RefreshCountdown({ intervalMs, isFetching, dataUpdatedAt, onRefresh }: Props) {
  const animDuration = `${intervalMs / 1000}s`;

  return (
    <button
      onClick={onRefresh}
      disabled={isFetching}
      title="Refresh dashboard"
      className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 hover:text-slate-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
    >
      {isFetching ? (
        <RefreshCw size={13} className="animate-spin text-blue-500" />
      ) : (
        <svg width="24" height="24" viewBox="0 0 24 24" className="-rotate-90">
          {/* Track */}
          <circle
            cx="12" cy="12" r={RADIUS}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeOpacity="0.15"
          />
          {/* Countdown arc — resets every time dataUpdatedAt changes */}
          <circle
            key={dataUpdatedAt}
            cx="12" cy="12" r={RADIUS}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset="0"
            style={{
              animation: `countdown ${animDuration} linear forwards`,
              animationFillMode: "forwards",
            }}
          />
          {/* Static refresh icon lines */}
          <RefreshCw size={8} x="8" y="8" strokeWidth={2.5} />
        </svg>
      )}
    </button>
  );
}
