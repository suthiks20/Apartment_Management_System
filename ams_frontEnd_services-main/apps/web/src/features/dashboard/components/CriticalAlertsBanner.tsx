import type { SosAlert } from "@/app/api/client";
import { AlertTriangle, X } from "lucide-react";
import { useState } from "react";

interface Props {
  sosCount: number;
  sosAlerts: SosAlert[];
  emergencyEvents: number;
}

const ALERT_TYPE_LABELS: Record<string, string> = {
  FIRE: "🔥 Fire",
  MEDICAL: "🚑 Medical",
  VIOLENCE: "⚠️ Violence",
  SECURITY_THREAT: "🔒 Security Threat",
  INTRUDER: "🚨 Intruder",
  THEFT: "⚠️ Theft",
  ACCIDENT: "⚠️ Accident",
  GENERAL: "❗ General",
  OTHER: "❗ Alert",
};

function alertLabel(a: SosAlert) {
  const type = ALERT_TYPE_LABELS[a.alert_type] ?? a.alert_type;
  const parts = [type];
  if (a.unit_number) parts.push(`Unit ${a.unit_number}`);
  if (a.resident_name) parts.push(a.resident_name);
  return parts.join(" · ");
}

export function CriticalAlertsBanner({ sosCount, sosAlerts, emergencyEvents }: Props) {
  const [dismissed, setDismissed] = useState(false);

  if ((sosCount === 0 && emergencyEvents === 0) || dismissed) return null;

  const useMarquee = sosAlerts.length > 2;

  return (
    <div className="relative flex items-center gap-3 overflow-hidden rounded-xl border border-red-200 bg-red-50 px-4 py-3 dark:border-red-900 dark:bg-red-950/40">
      {/* Pulsing icon */}
      <div className="relative flex shrink-0 h-7 w-7 items-center justify-center">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-40" />
        <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-red-600 shadow-sm">
          <AlertTriangle size={14} className="text-white" />
        </span>
      </div>

      <div className="min-w-0 flex-1 overflow-hidden">
        <p className="text-sm font-bold text-red-800 dark:text-red-200">
          {sosCount} Active SOS Alert{sosCount !== 1 ? "s" : ""}
          {emergencyEvents > 0 && ` · ${emergencyEvents} Emergency Event${emergencyEvents !== 1 ? "s" : ""}`}
        </p>

        {sosAlerts.length > 0 && (
          useMarquee ? (
            /* Marquee: duplicate content for seamless loop */
            <div className="mt-0.5 overflow-hidden whitespace-nowrap">
              <span
                className="inline-flex gap-6 text-xs text-red-700 dark:text-red-300"
                style={{ animation: "marquee 15s linear infinite" }}
              >
                {[...sosAlerts, ...sosAlerts].map((a, i) => (
                  <span key={i} className="flex items-center gap-1.5">
                    <span className="inline-block h-1 w-1 rounded-full bg-red-500" />
                    {alertLabel(a)}
                  </span>
                ))}
              </span>
            </div>
          ) : (
            <p className="mt-0.5 truncate text-xs text-red-700 dark:text-red-300">
              {sosAlerts.map(alertLabel).join("  ·  ")}
            </p>
          )
        )}
      </div>

      <button
        onClick={() => setDismissed(true)}
        className="ml-2 shrink-0 rounded p-1 text-red-400 hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-900"
        aria-label="Dismiss"
      >
        <X size={14} />
      </button>
    </div>
  );
}
