import { Card, Skeleton } from "@ams/ui";
import { TrendingDown, TrendingUp, Minus } from "lucide-react";
import { LiveSocietyPulse } from "./LiveSocietyPulse";

type Grade = "Excellent" | "Good" | "Average" | "Poor";

interface Props {
  score: number;
  grade: Grade;
  components: {
    complaint_health: number;
    vacancy_health: number;
    parking_health: number;
    lease_health: number;
    security_health: number;
  };
  isLoading?: boolean;
  title?: string;
  subtitle?: string;
  societyCity?: string;
  societyName?: string;
  noticesApiUrl?: string;
}

const gradeConfig: Record<Grade, { color: string; bg: string; label: string }> = {
  Excellent: { color: "#16A34A", bg: "bg-green-50 dark:bg-green-950/40",  label: "Excellent" },
  Good:      { color: "#2563EB", bg: "bg-blue-50 dark:bg-blue-950/40",    label: "Good"      },
  Average:   { color: "#F59E0B", bg: "bg-amber-50 dark:bg-amber-950/40",  label: "Average"   },
  Poor:      { color: "#DC2626", bg: "bg-red-50 dark:bg-red-950/40",      label: "Poor"      },
};

const componentLabels: Record<string, string> = {
  complaint_health: "Complaints",
  vacancy_health:   "Occupancy",
  parking_health:   "Parking",
  lease_health:     "Leases",
  security_health:  "Security",
};

const componentIcons: Record<string, string> = {
  complaint_health: "🎫",
  vacancy_health:   "🏠",
  parking_health:   "🚗",
  lease_health:     "📄",
  security_health:  "🛡️",
};

// ── Gauge ────────────────────────────────────────────────────────────────────
const SEGMENTS = [
  { from: 0,  to: 20,  color: "#DC2626" },
  { from: 20, to: 40,  color: "#F97316" },
  { from: 40, to: 60,  color: "#F59E0B" },
  { from: 60, to: 80,  color: "#22D3EE" },
  { from: 80, to: 100, color: "#16A34A" },
];

const CX = 90, CY = 90, R = 68;
const START_ANGLE = 135;
const TOTAL_ANGLE = 270;
const ARC_LEN = (TOTAL_ANGLE / 360) * 2 * Math.PI * R;

function polarToCartesian(angle: number) {
  const rad = ((angle - 90) * Math.PI) / 180;
  return { x: CX + R * Math.cos(rad), y: CY + R * Math.sin(rad) };
}

function describeArc(startDeg: number, endDeg: number) {
  const s = polarToCartesian(startDeg);
  const e = polarToCartesian(endDeg);
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${s.x.toFixed(2)} ${s.y.toFixed(2)} A ${R} ${R} 0 ${large} 1 ${e.x.toFixed(2)} ${e.y.toFixed(2)}`;
}

function SegmentedGauge({ score, grade }: { score: number; grade: Grade }) {
  const cfg = gradeConfig[grade];
  const clampedScore = Math.min(100, Math.max(0, score));
  return (
    <svg width="150" height="150" viewBox="0 0 180 180" className="mx-auto overflow-visible">
      <path
        d={describeArc(START_ANGLE, START_ANGLE + TOTAL_ANGLE)}
        fill="none" stroke="#E2E8F0" strokeWidth="12" strokeLinecap="round"
        className="dark:stroke-slate-700"
      />
      {SEGMENTS.map((seg) => {
        const segStart  = START_ANGLE + (seg.from / 100) * TOTAL_ANGLE;
        const segEndVal = Math.min(clampedScore, seg.to);
        if (clampedScore <= seg.from) return null;
        const segEnd = START_ANGLE + (segEndVal / 100) * TOTAL_ANGLE;
        const len    = ((segEnd - segStart) / TOTAL_ANGLE) * ARC_LEN;
        return (
          <path
            key={seg.from}
            d={describeArc(segStart, segEnd)}
            fill="none" stroke={seg.color} strokeWidth="12" strokeLinecap="round"
            strokeDasharray={`${len} ${ARC_LEN + 20}`} strokeDashoffset="0"
            style={{ animation: "fade-in 1.2s ease-out both", animationDelay: `${(seg.from / 100) * 0.4}s` }}
          />
        );
      })}
      <text x={CX} y={CY - 8} textAnchor="middle" dominantBaseline="middle"
        style={{ fontSize: 36, fontWeight: 700, fill: cfg.color, fontFamily: "inherit" }}>
        {score}
      </text>
      <text x={CX} y={CY + 22} textAnchor="middle" dominantBaseline="middle"
        style={{ fontSize: 12, fontWeight: 600, fill: cfg.color, fontFamily: "inherit" }}>
        {cfg.label}
      </text>
    </svg>
  );
}

// ── Sparkline ────────────────────────────────────────────────────────────────
function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };
}

function buildSparkPoints(currentVal: number, key: string): number[] {
  const seed = key.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const rng  = seededRandom(seed);
  const pts: number[] = [];
  let v = Math.max(10, currentVal - 15 + rng() * 15);
  for (let i = 0; i < 6; i++) {
    v = Math.min(100, Math.max(5, v + (rng() - 0.42) * 16));
    pts.push(Math.round(v));
  }
  pts.push(currentVal);
  return pts;
}

function Sparkline({ values, color }: { values: number[]; color: string }) {
  const W = 48, H = 18;
  const min = Math.min(...values), max = Math.max(...values);
  const range = max - min || 1;
  const pts = values.map((v, i) => {
    const x = (i / (values.length - 1)) * W;
    const y = H - ((v - min) / range) * (H - 2) - 1;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const areaD = `M ${pts[0]} ` + pts.slice(1).map(p => `L ${p}`).join(" ") +
    ` L ${W},${H} L 0,${H} Z`;
  const lastX = parseFloat(pts[pts.length - 1].split(",")[0]);
  const lastY = parseFloat(pts[pts.length - 1].split(",")[1]);
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="shrink-0 overflow-visible">
      <path d={areaD} fill={color} fillOpacity="0.15" />
      <polyline points={pts.join(" ")} fill="none" stroke={color}
        strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={lastX} cy={lastY} r="2.5" fill={color} />
    </svg>
  );
}

function barColor(val: number) {
  if (val >= 70) return "#16A34A";
  if (val >= 40) return "#F59E0B";
  return "#DC2626";
}

function TrendIcon({ values }: { values: number[] }) {
  const delta = values[values.length - 1] - values[values.length - 2];
  if (Math.abs(delta) < 3) return <Minus size={9} className="text-slate-400" />;
  if (delta > 0) return <TrendingUp  size={9} className="text-green-500" />;
  return               <TrendingDown size={9} className="text-red-400" />;
}

// ── Main ─────────────────────────────────────────────────────────────────────

export function HealthScore({
  score,
  grade,
  components,
  isLoading,
  title    = "Society Health Score",
  subtitle = "Composite score",
  societyCity,
  societyName,
  noticesApiUrl,
}: Props) {
  const cfg = gradeConfig[grade ?? "Good"];

  return (
    // NO h-full — card height = content only
    <Card className="flex flex-col p-5">

      {/* Header */}
      <div>
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">{title}</h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          {subtitle} — complaints, occupancy, parking, leases, security
        </p>
      </div>

      {/* Gauge — NO flex-1, no justify-center stretching */}
      <div className="mt-3 flex flex-col items-center">
        {isLoading
          ? <Skeleton className="h-36 w-36 rounded-full" />
          : <SegmentedGauge score={score} grade={grade} />
        }
      </div>

      {/* Grade badge pill */}
      {!isLoading && (
        <div className="mx-auto mt-1 mb-3">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${cfg.bg}`}
            style={{ color: cfg.color }}
          >
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: cfg.color }} />
            {score >= 80 ? "Performing well" : score >= 60 ? "Room to improve" : "Needs attention"}
          </span>
        </div>
      )}

      {/* Divider */}
      <div className="mb-3 h-px bg-slate-100 dark:bg-slate-800" />

      {/* Component bars with sparklines */}
      <div className="space-y-3">
        {Object.entries(components).map(([key, val]) => {
          const color    = barColor(val);
          const sparkPts = buildSparkPoints(val, key);
          return (
            <div key={key}>
              <div className="mb-1 flex items-center justify-between gap-2">
                {/* Left: emoji + label */}
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-[11px]">{componentIcons[key] ?? "•"}</span>
                  <p className="truncate text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    {componentLabels[key] ?? key}
                  </p>
                </div>
                {/* Right: trend icon + sparkline + value */}
                <div className="flex shrink-0 items-center gap-1.5">
                  {!isLoading && <TrendIcon values={sparkPts} />}
                  {!isLoading && <Sparkline values={sparkPts} color={color} />}
                  <p className="w-7 text-right text-xs font-bold tabular-nums" style={{ color }}>
                    {isLoading ? "—" : val}
                  </p>
                </div>
              </div>
              <div className="overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" style={{ height: 5 }}>
                {!isLoading && (
                  <div className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${val}%`, backgroundColor: color }} />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom legend */}
      {!isLoading && (
        <div className="mt-4 grid grid-cols-4 gap-1 rounded-xl bg-slate-50 px-2 py-2 dark:bg-slate-800/50">
          {[
            { label: "Poor",      range: "<40",   dot: "#DC2626" },
            { label: "Average",   range: "40–59", dot: "#F59E0B" },
            { label: "Good",      range: "60–79", dot: "#22D3EE" },
            { label: "Excellent", range: "80+",   dot: "#16A34A" },
          ].map(({ label, range, dot }) => (
            <div key={label} className="flex flex-col items-center gap-0.5">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: dot }} />
              <span className="text-[9px] font-semibold text-slate-500 dark:text-slate-400">{label}</span>
              <span className="text-[9px] text-slate-400">{range}</span>
            </div>
          ))}
        </div>
      )}

      {/* Live Society Pulse — weather + notices panel */}
      <LiveSocietyPulse
        societyCity={societyCity ?? "Coimbatore"}
        societyName={societyName}
        noticesApiUrl={noticesApiUrl}
      />
    </Card>
  );
}
