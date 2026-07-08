import { RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";

interface Props {
  isFetching: boolean;
  lastUpdated: string | null;
}

export function LiveIndicator({ isFetching, lastUpdated }: Props) {
  const [isVisible, setIsVisible] = useState(!document.hidden);

  useEffect(() => {
    const handler = () => setIsVisible(!document.hidden);
    document.addEventListener("visibilitychange", handler);
    return () => document.removeEventListener("visibilitychange", handler);
  }, []);

  if (isFetching) {
    return (
      <span className="flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400">
        <RefreshCw size={11} className="animate-spin" />
        Syncing…
      </span>
    );
  }

  if (!isVisible) {
    return (
      <span className="flex items-center gap-1.5 text-xs font-medium text-slate-400 dark:text-slate-500">
        <span className="inline-block h-1.5 w-1.5 rounded-full border border-slate-400" />
        Paused
      </span>
    );
  }

  return (
    <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
      <span className="relative flex h-1.5 w-1.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
      </span>
      {lastUpdated ? `Updated ${lastUpdated}` : "LIVE"}
    </span>
  );
}
