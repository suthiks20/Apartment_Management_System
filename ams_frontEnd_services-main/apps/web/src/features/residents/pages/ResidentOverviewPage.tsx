import { Card, Skeleton } from "@ams/ui";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Building2,
  Car,
  ChevronRight,
  FileText,
  Home,
  LayoutGrid,
  LogIn,
  LogOut,
  QrCode,
  Upload,
  UserPlus,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { dashboardApi } from "@/app/api/client";
import { useScope } from "@/app/scope/ScopeProvider";
import { QK } from "@/lib/queryKeys";
import { OccupancyDonut } from "../components/OccupancyDonut";

const QUICK_ACTIONS = [
  { label: "Add New Resident",   to: "/residents",          icon: UserPlus  },
  { label: "Generate QR Passes", to: "/residents/qr-pass",  icon: QrCode    },
  { label: "Bulk Import",        to: "/residents/import",   icon: Upload    },
  { label: "Lease Agreements",   to: "/residents/leases",   icon: FileText  },
  { label: "Vehicle Management", to: "/residents/vehicles", icon: Car       },
  { label: "Occupancy Heatmap",  to: "/residents/heatmap",  icon: LayoutGrid },
];

const ACCENT_COLORS = {
  blue:   { icon: "bg-blue-50 text-blue-600",     bar: "bg-blue-600"   },
  indigo: { icon: "bg-indigo-50 text-indigo-600", bar: "bg-indigo-600" },
  amber:  { icon: "bg-amber-50 text-amber-600",   bar: "bg-amber-500"  },
  rose:   { icon: "bg-rose-50 text-rose-600",     bar: "bg-rose-500"   },
} as const;

type AccentColor = keyof typeof ACCENT_COLORS;

function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  accent,
  to,
}: {
  label: string;
  value: number | string;
  sub?: string;
  icon: React.ElementType;
  accent: AccentColor;
  to?: string;
}) {
  const colors = ACCENT_COLORS[accent];
  const inner = (
    <Card className={`p-5 flex flex-col transition-shadow hover:shadow-md${to ? " cursor-pointer" : ""}`}>
      <div className="flex items-start justify-between mb-3">
        <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">{label}</p>
        <div className={`rounded-lg p-2 ${colors.icon} shrink-0`}>
          <Icon size={18} />
        </div>
      </div>
      <p className="text-3xl font-bold text-gray-900">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-gray-400">{sub}</p>}
      <div className={`mt-4 h-1 w-full rounded-full ${colors.bar}`} />
    </Card>
  );

  if (to) return <Link to={to} className="block">{inner}</Link>;
  return inner;
}

export function ResidentOverviewPage() {
  const { selectedSocietyId } = useScope();
  const societyId = selectedSocietyId;

  const { data: stats, isLoading } = useQuery({
    queryKey: [...QK.dashboardStats(societyId!), "resident-overview"],
    queryFn: () => dashboardApi.stats(societyId),
    enabled: !!societyId,
    staleTime: 30_000,
    retry: false,
  });

  const occupancyPct  = stats?.occupancy_pct          ?? 0;
  const totalUnits    = stats?.total_units             ?? 0;
  const occupied      = stats?.occupied_units          ?? 0;
  const vacant        = stats?.vacant_units            ?? (totalUnits - occupied);
  const totalResidents = stats?.total_residents        ?? 0;
  const totalOwners   = stats?.total_owners            ?? 0;
  const totalTenants  = stats?.total_tenants           ?? 0;
  const activeLeases  = stats?.active_leases           ?? 0;
  const moveIns       = stats?.move_ins_this_month     ?? 0;
  const moveOuts      = stats?.move_outs_this_month    ?? 0;

  const ownerPct  = totalUnits > 0 ? (totalOwners  / totalUnits) * 100 : 0;
  const tenantPct = totalUnits > 0 ? (totalTenants / totalUnits) * 100 : 0;
  const vacantPct = totalUnits > 0 ? (vacant       / totalUnits) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex justify-between items-start">
        <div>
          <p className="text-sm text-gray-500">Residents / Overview</p>
          <h1 className="text-2xl font-bold text-gray-900">Resident Overview</h1>
          <p className="mt-1 text-sm text-gray-500">Occupancy and resident statistics</p>
        </div>
        <div className="flex items-center gap-2 mt-1 shrink-0">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
          </span>
          <span className="text-xs text-gray-400">Live · refreshes every 30s</span>
        </div>
      </div>

      {/* Occupancy Banner */}
      {isLoading ? (
        <Skeleton className="h-28 w-full rounded-xl" />
      ) : (
        <Link
          to="/residents/heatmap"
          className="block bg-blue-600 rounded-xl p-6 hover:bg-blue-700 transition-colors"
        >
          <div className="flex flex-col lg:flex-row lg:items-center gap-6">
            <div className="flex-1">
              <p className="text-5xl font-bold text-white">{occupancyPct}%</p>
              <p className="text-white/70 text-sm mt-1">Overall Occupancy</p>
              <p className="text-white/60 text-xs mt-0.5">
                {occupied} occupied · {vacant} vacant of {totalUnits} units
              </p>
            </div>
            <div className="flex-1 space-y-2">
              <div className="flex justify-end">
                <span className="text-white text-sm font-medium">{occupancyPct}%</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-2.5 rounded-full bg-white transition-all duration-500"
                  style={{ width: `${Math.min(100, occupancyPct)}%` }}
                />
              </div>
              <div className="flex items-center gap-1 text-white/60 text-xs">
                View Occupancy Heatmap <ArrowRight size={12} />
              </div>
            </div>
          </div>
        </Link>
      )}

      {/* KPI Row of 4 */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))
        ) : (
          <>
            <StatCard
              label="Total Units"
              value={totalUnits}
              sub={`${occupied} occupied`}
              icon={Home}
              accent="blue"
              to="/units"
            />
            <StatCard
              label="Total Residents"
              value={totalResidents}
              sub={`${totalOwners} owners · ${totalTenants} tenants`}
              icon={Users}
              accent="indigo"
              to="/residents"
            />
            <StatCard
              label="Active Leases"
              value={activeLeases}
              sub="active tenancy agreements"
              icon={FileText}
              accent="amber"
              to="/residents/leases"
            />
            <StatCard
              label="Vacancy"
              value={vacant}
              sub={`${occupancyPct}% occupied`}
              icon={Building2}
              accent="rose"
              to="/units"
            />
          </>
        )}
      </div>

      {/* Two-column layout */}
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Left column — 60% */}
        <div className="lg:col-span-3 space-y-6">
          {/* Resident Breakdown */}
          <Card className="p-5">
            <h2 className="text-base font-semibold text-gray-900 mb-4">Resident Breakdown</h2>
            {isLoading ? (
              <Skeleton className="h-40 rounded-xl" />
            ) : (
              <>
                <div className="flex h-3 w-full rounded-full overflow-hidden">
                  <div
                    className="bg-blue-500 transition-all duration-500"
                    style={{ width: `${ownerPct}%` }}
                  />
                  <div
                    className="bg-purple-500 transition-all duration-500"
                    style={{ width: `${tenantPct}%` }}
                  />
                  <div
                    className="bg-gray-200 transition-all duration-500"
                    style={{ width: `${vacantPct}%` }}
                  />
                </div>
                <div className="flex gap-4 mt-2">
                  <div className="flex items-center gap-1.5 text-xs text-gray-500">
                    <span className="h-2 w-2 rounded-full bg-blue-500 shrink-0" />
                    Owners
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-gray-500">
                    <span className="h-2 w-2 rounded-full bg-purple-500 shrink-0" />
                    Tenants
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-gray-500">
                    <span className="h-2 w-2 rounded-full bg-gray-200 shrink-0" />
                    Vacant
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4 mt-5 pt-4 border-t border-gray-100">
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-1.5 mb-1">
                      <span className="h-2 w-2 rounded-full bg-blue-500 shrink-0" />
                      <span className="text-xs text-gray-500">Owners</span>
                    </div>
                    <p className="text-2xl font-bold text-blue-600">{totalOwners}</p>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-1.5 mb-1">
                      <span className="h-2 w-2 rounded-full bg-purple-500 shrink-0" />
                      <span className="text-xs text-gray-500">Tenants</span>
                    </div>
                    <p className="text-2xl font-bold text-purple-600">{totalTenants}</p>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-1.5 mb-1">
                      <span className="h-2 w-2 rounded-full bg-gray-300 shrink-0" />
                      <span className="text-xs text-gray-500">Vacant Units</span>
                    </div>
                    <p className="text-2xl font-bold text-gray-600">{vacant}</p>
                  </div>
                </div>
              </>
            )}
          </Card>

          {/* Move Activity */}
          <Card className="p-5">
            <h2 className="text-base font-semibold text-gray-900 mb-4">Activity This Month</h2>
            {isLoading ? (
              <Skeleton className="h-24 rounded-xl" />
            ) : moveIns === 0 && moveOuts === 0 ? (
              <p className="text-sm text-gray-400 text-center py-4">
                No activity recorded this month
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-3 rounded-lg bg-green-50 p-4">
                  <div className="rounded-lg bg-green-100 p-2 shrink-0">
                    <LogIn size={18} className="text-green-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-green-600">{moveIns}</p>
                    <p className="text-xs text-gray-500 mt-0.5">Move-Ins</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-lg bg-red-50 p-4">
                  <div className="rounded-lg bg-red-100 p-2 shrink-0">
                    <LogOut size={18} className="text-red-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-red-600">{moveOuts}</p>
                    <p className="text-xs text-gray-500 mt-0.5">Move-Outs</p>
                  </div>
                </div>
              </div>
            )}
            <div className="mt-4 flex justify-end">
              <Link
                to="/residents/move-in-out"
                className="flex items-center gap-1 text-xs text-blue-600 font-medium hover:text-blue-800 transition-colors"
              >
                View Move-In / Move-Out <ArrowRight size={12} />
              </Link>
            </div>
          </Card>
        </div>

        {/* Right column — 40% */}
        <div className="lg:col-span-2 space-y-6">
          {/* Donut Chart */}
          <Card className="p-5">
            <h2 className="text-base font-semibold text-gray-900 mb-4">Unit Occupancy</h2>
            {isLoading ? (
              <Skeleton className="h-48 w-48 rounded-full mx-auto" />
            ) : (
              <OccupancyDonut
                occupied={occupied}
                vacant={vacant}
                total={totalUnits}
                occupancyPct={occupancyPct}
              />
            )}
          </Card>

          {/* Quick Actions */}
          <Card className="p-5">
            <h2 className="text-base font-semibold text-gray-900 mb-3">Quick Actions</h2>
            <ul className="divide-y divide-gray-100">
              {QUICK_ACTIONS.map((action) => (
                <li key={action.label}>
                  <Link
                    to={action.to}
                    className="flex items-center gap-3 py-2.5 px-1 rounded-lg group hover:bg-blue-50 transition-colors"
                  >
                    <span className="rounded-md p-1.5 bg-gray-100 group-hover:bg-blue-100 transition-colors shrink-0">
                      <action.icon
                        size={15}
                        className="text-gray-500 group-hover:text-blue-600 transition-colors"
                      />
                    </span>
                    <span className="flex-1 text-sm font-medium text-gray-800 group-hover:text-blue-700 transition-colors">
                      {action.label}
                    </span>
                    <ChevronRight
                      size={15}
                      className="text-gray-400 group-hover:text-blue-400 transition-colors shrink-0"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
