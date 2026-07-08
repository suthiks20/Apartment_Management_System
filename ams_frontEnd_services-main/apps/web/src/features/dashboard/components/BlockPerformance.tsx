import { Card, Skeleton } from "@ams/ui";
import type { BlockPerf } from "@/app/api/client";
import { AlertCircle, Building2, Car, ChevronRight, Users, X } from "lucide-react";
import { useState } from "react";

interface Props {
  blocks: BlockPerf[];
  isLoading?: boolean;
}

function statusBadge(pct: number) {
  if (pct >= 80) return { label: "Healthy",  bg: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400" };
  if (pct >= 50) return { label: "Warning",  bg: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400" };
  return           { label: "Critical", bg: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400" };
}

function gradientId(pct: number) {
  if (pct >= 80) return "grad-green";
  if (pct >= 50) return "grad-amber";
  return "grad-red";
}

function OccupancyBar({ occupied, total }: { occupied: number; total: number }) {
  const pct = total > 0 ? Math.round((occupied / total) * 100) : 0;
  const gId = gradientId(pct);
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" style={{ height: 6 }}>
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{
            width: `${pct}%`,
            background: pct >= 80
              ? "linear-gradient(90deg,#4ade80,#16a34a)"
              : pct >= 50
              ? "linear-gradient(90deg,#fbbf24,#f59e0b)"
              : "linear-gradient(90deg,#f87171,#dc2626)",
          }}
        />
      </div>
      <span className="w-9 text-right text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-400">{pct}%</span>
    </div>
  );
}

function BlockDetailDrawer({ block, onClose }: { block: BlockPerf; onClose: () => void }) {
  const occupancyPct = block.total_units > 0
    ? Math.round((block.occupied_units / block.total_units) * 100)
    : 0;
  const badge = statusBadge(occupancyPct);

  return (
    <div className="fixed inset-0 z-50 flex justify-end" onClick={onClose}>
      <div className="absolute inset-0 bg-black/20 backdrop-blur-sm dark:bg-black/40" />
      <div
        className="relative flex h-full w-full max-w-sm flex-col overflow-y-auto bg-white shadow-2xl dark:bg-gray-900 sm:w-96"
        style={{ animation: "slide-in-right 0.3s ease" }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-slate-900 dark:text-slate-50">{block.block_name}</h3>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${badge.bg}`}>{badge.label}</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Block performance details</p>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
          >
            <X size={16} />
          </button>
        </div>

        {/* Occupancy gauge */}
        <div className="border-b border-slate-100 px-5 py-5 dark:border-slate-800">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-4xl font-bold tabular-nums text-slate-900 dark:text-slate-50">{occupancyPct}%</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Occupancy rate</p>
            </div>
            <div className="text-right text-xs text-slate-500 dark:text-slate-400">
              <p className="text-base font-semibold text-slate-900 dark:text-slate-50">
                {block.occupied_units} / {block.total_units}
              </p>
              <p>units occupied</p>
            </div>
          </div>
          <div className="mt-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" style={{ height: 8 }}>
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${occupancyPct}%`,
                background: occupancyPct >= 80
                  ? "linear-gradient(90deg,#4ade80,#16a34a)"
                  : occupancyPct >= 50
                  ? "linear-gradient(90deg,#fbbf24,#f59e0b)"
                  : "linear-gradient(90deg,#f87171,#dc2626)",
              }}
            />
          </div>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-3 p-5">
          {[
            { label: "Total Units",    value: block.total_units,     icon: Building2 },
            { label: "Vacant Units",   value: block.vacant_units,    icon: Building2 },
            { label: "Residents",      value: block.total_residents, icon: Users },
            { label: "Vehicles",       value: block.total_vehicles,  icon: Car },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="flex items-center gap-1.5">
                <Icon size={13} className="text-slate-400" />
                <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
              </div>
              <p className="mt-1.5 text-xl font-bold tabular-nums text-slate-900 dark:text-slate-50">{value}</p>
            </div>
          ))}

          {/* Complaint indicator — red blinking badge if > 0 */}
          <div className="col-span-2 rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <AlertCircle size={13} className="text-slate-400" />
                <p className="text-xs text-slate-500 dark:text-slate-400">Open Complaints</p>
              </div>
              {block.open_complaints > 0 && (
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500" />
                </span>
              )}
            </div>
            <p className={`mt-1.5 text-xl font-bold tabular-nums ${block.open_complaints > 0 ? "text-red-600 dark:text-red-400" : "text-slate-900 dark:text-slate-50"}`}>
              {block.open_complaints}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function BlockPerformance({ blocks, isLoading }: Props) {
  const [selected, setSelected] = useState<BlockPerf | null>(null);

  return (
    <>
      <Card className="p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">Block Performance</h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Live occupancy and operational metrics per block
            </p>
          </div>
          {!isLoading && blocks.length > 0 && (
            <span className="text-xs text-slate-400">
              {blocks.length} block{blocks.length !== 1 ? "s" : ""}
            </span>
          )}
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)
          ) : blocks.length === 0 ? (
            <div className="col-span-full py-8 text-center text-sm text-slate-400">No blocks found</div>
          ) : (
            blocks.map(block => {
              const pct = block.total_units > 0
                ? Math.round((block.occupied_units / block.total_units) * 100)
                : 0;
              const badge = statusBadge(pct);
              return (
                <button
                  key={block.block_id}
                  onClick={() => setSelected(block)}
                  className="group w-full rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md dark:border-slate-800 dark:bg-gray-900 dark:hover:border-blue-900"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800">
                      <Building2 size={15} className="text-slate-500 dark:text-slate-400" />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${badge.bg}`}>
                        {badge.label}
                      </span>
                      <ChevronRight size={14} className="text-slate-300 group-hover:text-blue-500 dark:text-slate-600" />
                    </div>
                  </div>

                  <p className="mt-3 font-semibold text-slate-900 dark:text-slate-50">{block.block_name}</p>
                  <OccupancyBar occupied={block.occupied_units} total={block.total_units} />

                  <div className="mt-3 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1">
                      <Users size={11} />
                      {block.total_residents}
                    </span>
                    <span className="flex items-center gap-1">
                      <Car size={11} />
                      {block.total_vehicles}
                    </span>
                    {block.open_complaints > 0 && (
                      <span className="flex items-center gap-1 text-red-500">
                        <AlertCircle size={11} />
                        {block.open_complaints}
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </Card>

      {selected && (
        <BlockDetailDrawer block={selected} onClose={() => setSelected(null)} />
      )}
    </>
  );
}
