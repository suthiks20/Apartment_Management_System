import { useEffect, useState } from "react";

const RADIUS = 70;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

interface OccupancyDonutProps {
  occupied: number;
  vacant: number;
  total: number;
  occupancyPct: number;
}

export function OccupancyDonut({ occupied, vacant, total, occupancyPct }: OccupancyDonutProps) {
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setAnimated(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const occupiedDash = total > 0 ? (occupied / total) * CIRCUMFERENCE : 0;
  const strokeDashoffset = animated ? CIRCUMFERENCE - occupiedDash : CIRCUMFERENCE;

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative inline-flex items-center justify-center">
        <svg viewBox="0 0 200 200" width={180} height={180}>
          <circle
            cx={100}
            cy={100}
            r={RADIUS}
            fill="none"
            stroke="#e5e7eb"
            strokeWidth={28}
          />
          <circle
            cx={100}
            cy={100}
            r={RADIUS}
            fill="none"
            stroke="#2563eb"
            strokeWidth={28}
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            transform="rotate(-90 100 100)"
            style={{ transition: "stroke-dashoffset 700ms ease-in-out" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-2xl font-bold text-gray-900">{occupancyPct}%</span>
          <span className="text-xs text-gray-500">Occupied</span>
        </div>
      </div>
      <div className="w-full space-y-1.5 px-2">
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-blue-600 shrink-0" />
            <span className="text-gray-600">Occupied</span>
          </div>
          <span className="font-medium text-gray-900">{occupied} units</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-gray-200 border border-gray-300 shrink-0" />
            <span className="text-gray-600">Vacant</span>
          </div>
          <span className="font-medium text-gray-900">{vacant} units</span>
        </div>
      </div>
    </div>
  );
}
