import { dashboardApi } from "@/app/api/client";
import { useAuth } from "@/app/auth/AuthProvider";
import { useScope } from "@/app/scope/ScopeProvider";
import { QK } from "@/lib/queryKeys";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Building,
  Car,
  ClipboardList,
  FileText,
  Home,
  ParkingSquare,
  Shield,
  Users,
} from "lucide-react";

import { ActivityFeed }         from "../components/ActivityFeed";
import { AlertCenter }          from "../components/AlertCenter";
import { AlertCountCard }       from "../components/AlertCountCard";
import { BlockPerformance }     from "../components/BlockPerformance";
import { CriticalAlertsBanner } from "../components/CriticalAlertsBanner";
import { HealthScore }          from "../components/HealthScore";
import { KpiCard }              from "../components/KpiCard";
import { LiveIndicator }        from "../components/LiveIndicator";
import { QuickActions }         from "../components/QuickActions";
import { RefreshCountdown }     from "../components/RefreshCountdown";
import { ResidentDashboard }    from "../components/ResidentDashboard";
import { StaffDashboard }       from "../components/StaffDashboard";

export function DashboardPage() {
  const { user }     = useAuth();
  const { society }  = useScope();
  const societyId    = society?.society_id;

  // Owners/tenants (resident_id set) → personalised resident view
  if (user?.resident_id) {
    return <ResidentDashboard />;
  }

  // Staff members (staff_id set) → personalised staff view
  if (user?.staff_id) {
    return <StaffDashboard />;
  }

  const ccQuery = useQuery({
    queryKey:        QK.dashboardCommandCenter(societyId ?? 0),
    queryFn:         () => dashboardApi.commandCenter(societyId),
    enabled:         !!societyId,
    staleTime:       30_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });

  const statsQuery = useQuery({
    queryKey:  QK.dashboardStats(societyId ?? 0),
    queryFn:   () => dashboardApi.stats(societyId),
    enabled:   !!societyId,
    staleTime: 60_000,
  });

  const cc        = ccQuery.data;
  const stats     = statsQuery.data;
  const isLoading = ccQuery.isLoading;

  // ── Critical counters ────────────────────────────────────────────────────────
  const sosCount          = cc?.top_section.sos_count          ?? 0;
  const sosAlerts         = cc?.top_section.sos_alerts         ?? [];
  const emergencyEvents   = cc?.top_section.emergency_events   ?? 0;
  const securityIncidents = cc?.top_section.security_incidents ?? 0;
  const openComplaints    = cc?.top_section.open_complaints    ?? stats?.open_complaints    ?? 0;
  const visitorWaiting    = cc?.top_section.visitor_waiting    ?? 0;
  const activeVisitors    = cc?.top_section.active_visitors    ?? 0;

  // ── Society overview ─────────────────────────────────────────────────────────
  const overview        = cc?.society_overview;
  const totalUnits      = overview?.total_units         ?? stats?.total_units       ?? 0;
  const occupiedUnits   = overview?.occupied_units      ?? stats?.occupied_units    ?? 0;
  const vacantUnits     = overview?.vacant_units        ?? stats?.vacant_units      ?? 0;
  const totalResidents  = overview?.total_residents     ?? stats?.total_residents   ?? 0;
  const totalOwners     = overview?.total_owners        ?? stats?.total_owners      ?? 0;
  const totalTenants    = overview?.total_tenants       ?? stats?.total_tenants     ?? 0;
  const totalVehicles   = overview?.total_vehicles      ?? 0;
  const totalPets       = overview?.total_pets          ?? 0;
  const totalParking    = overview?.total_parking_slots ?? 0;
  const parkingOccupied = overview?.parking_occupied    ?? stats?.parking_occupied  ?? 0;
  const parkingPct      = overview?.parking_occupancy_pct
    ?? (totalParking > 0 ? Math.round((parkingOccupied / totalParking) * 100) : 0);
  const occupancyPct    = overview?.occupancy_pct       ?? stats?.occupancy_pct     ?? 0;

  const healthScore = cc?.health_score ?? {
    score: 0,
    grade: "Average" as const,
    components: { complaint_health: 0, vacancy_health: 0, parking_health: 0, lease_health: 0, security_health: 0 },
  };

  const alertCenter = cc?.alert_center ?? {
    total: 0,
    critical: { count: 0, items: [] },
    high:     { count: 0, items: [] },
    medium:   { count: 0, items: [] },
    low:      { count: 0, items: [] },
  };

  const activityFeed     = cc?.activity_feed     ?? [];
  const blockPerformance = cc?.block_performance ?? [];

  const activeLeases       = stats?.active_leases ?? 0;
  const leaseCompliancePct = totalTenants > 0
    ? Math.round((activeLeases / totalTenants) * 100)
    : 100;

  const lastUpdated = ccQuery.dataUpdatedAt
    ? new Date(ccQuery.dataUpdatedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
    : null;

  return (
    <div className="flex flex-col gap-5 px-4 py-3 pb-8">

      {/* ── Sticky page header ──────────────────────────────────────────── */}
      <div className="sticky top-0 z-10 -mx-4 flex items-center justify-between gap-4 border-b border-slate-100 bg-white/90 px-4 py-2.5 backdrop-blur-sm dark:border-slate-800 dark:bg-gray-950/90">
        <div className="min-w-0">
          <h1 className="truncate text-base font-bold text-slate-900 dark:text-slate-50">
            Operations Command Center
          </h1>
          <div className="mt-0.5 flex items-center gap-2">
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
              {society?.society_name ?? "All Societies"}
            </p>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <LiveIndicator isFetching={ccQuery.isFetching} lastUpdated={lastUpdated} />
          </div>
        </div>

        <RefreshCountdown
          intervalMs={60_000}
          isFetching={ccQuery.isFetching}
          dataUpdatedAt={ccQuery.dataUpdatedAt ?? 0}
          onRefresh={() => ccQuery.refetch()}
        />
      </div>

      {/* ── Critical SOS banner ─────────────────────────────────────────── */}
      <CriticalAlertsBanner
        sosCount={sosCount}
        sosAlerts={sosAlerts}
        emergencyEvents={emergencyEvents}
      />

      {/* ── Section 1: Critical Counters (4-col) ────────────────────────── */}
      <section>
        <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500">
          Critical Counters
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <AlertCountCard
            label="SOS Alerts"
            value={sosCount}
            icon={AlertTriangle}
            severity={sosCount > 0 ? "critical" : "neutral"}
            to="/visitors/sos"
            sub={sosCount > 0
              ? `${emergencyEvents} emergency event${emergencyEvents !== 1 ? "s" : ""}`
              : "No active SOS"}
            isLoading={isLoading}
          />
          <AlertCountCard
            label="Security Incidents"
            value={securityIncidents}
            icon={Shield}
            severity={securityIncidents > 0 ? "critical" : "neutral"}
            to="/visitors/security"
            sub={securityIncidents > 0 ? "Requires immediate attention" : "No incidents"}
            isLoading={isLoading}
          />
          <AlertCountCard
            label="Open Complaints"
            value={openComplaints}
            icon={ClipboardList}
            severity={openComplaints > 10 ? "critical" : openComplaints > 0 ? "warning" : "neutral"}
            to="/complaints"
            sub={
              alertCenter.high.items.filter(i => i.type === "OPEN_COMPLAINT_7_DAYS").length > 0
                ? `${alertCenter.high.items.filter(i => i.type === "OPEN_COMPLAINT_7_DAYS").length} overdue 7+ days`
                : undefined
            }
            isLoading={isLoading}
          />
          <AlertCountCard
            label="Visitor Queue"
            value={visitorWaiting}
            icon={Users}
            severity={visitorWaiting > 5 ? "warning" : "neutral"}
            to="/visitors/checkin"
            sub={activeVisitors > 0 ? `${activeVisitors} currently inside` : "No pending visitors"}
            isLoading={isLoading}
          />
        </div>
      </section>

      {/* ── Section 2: Society Overview KPIs (6-col) ─────────────────────── */}
      <section>
        <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500">
          Society Overview
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <KpiCard
            label="Occupied Units"
            value={occupiedUnits}
            icon={Building}
            variant="success"
            to="/units"
            sub={`${occupancyPct}% occupancy · ${vacantUnits} vacant`}
            isLoading={isLoading || statsQuery.isLoading}
          />
          <KpiCard
            label="Vacant Units"
            value={vacantUnits}
            icon={Home}
            variant="muted"
            to="/units"
            sub={`${totalUnits} total units`}
            isLoading={isLoading || statsQuery.isLoading}
          />
          <KpiCard
            label="Active Residents"
            value={totalResidents}
            icon={Users}
            variant="default"
            to="/residents"
            sub={`${totalOwners} owners · ${totalTenants} tenants`}
            isLoading={isLoading || statsQuery.isLoading}
          />
          <KpiCard
            label="Parking Utilization"
            value={`${parkingPct}%`}
            icon={ParkingSquare}
            variant={parkingPct >= 90 ? "warning" : "success"}
            to="/residents/parking"
            sub={`${parkingOccupied} / ${totalParking} slots`}
            isLoading={isLoading || statsQuery.isLoading}
          />
          <KpiCard
            label="Lease Compliance"
            value={`${leaseCompliancePct}%`}
            icon={FileText}
            variant={leaseCompliancePct >= 80 ? "success" : "warning"}
            to="/residents/leases"
            sub={`${activeLeases} active lease${activeLeases !== 1 ? "s" : ""}`}
            isLoading={isLoading || statsQuery.isLoading}
          />
          <KpiCard
            label="Vehicles & Pets"
            value={totalVehicles}
            icon={Car}
            variant="muted"
            to="/residents/vehicles"
            sub={`${totalPets} pet${totalPets !== 1 ? "s" : ""} registered`}
            isLoading={isLoading}
          />
        </div>
      </section>

      {/* ── Section 3: 3-col grid — HealthScore | AlertCenter | Activity+Actions ── */}
      <div className="grid gap-4 xl:grid-cols-[1fr_1.5fr_1fr] xl:items-start">

        {/* Col 1: Health Score */}
        <HealthScore
          score={healthScore.score}
          grade={healthScore.grade}
          components={healthScore.components}
          isLoading={isLoading}
          societyCity={society?.city ?? "Coimbatore"}
          societyName={society?.society_name}
          noticesApiUrl={societyId ? `/notices?society_id=${societyId}&page_size=4&sort=created_at:desc` : undefined}
        />

        {/* Col 2: Alert Center */}
        <AlertCenter
          total={alertCenter.total}
          critical={alertCenter.critical}
          high={alertCenter.high}
          medium={alertCenter.medium}
          low={alertCenter.low}
          isLoading={isLoading}
        />

        {/* Col 3: Activity Feed + Quick Actions stacked */}
        <div className="flex flex-col gap-4">
          <ActivityFeed events={activityFeed} isLoading={isLoading} />
          <QuickActions />
        </div>

      </div>

      {/* ── Section 4: Block Performance (full width) ────────────────────── */}
      <BlockPerformance blocks={blockPerformance} isLoading={isLoading} />

      {/* ── Section 5: Visitor Queue table (conditional) ─────────────────── */}
      {(cc?.visitor_queue?.pending_count ?? 0) > 0 && (
        <section>
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500">
            Visitor Approval Queue · {cc!.visitor_queue.pending_count} waiting
          </p>
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-gray-900">
            <table className="min-w-full divide-y divide-slate-100 text-sm dark:divide-slate-800">
              <thead className="bg-slate-50 dark:bg-slate-800/50">
                <tr>
                  {["Visitor", "Type", "Unit", "Purpose", "Waiting"].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {cc!.visitor_queue.visitors.slice(0, 8).map(v => {
                  const waited = v.created_at
                    ? Math.round((Date.now() - new Date(v.created_at).getTime()) / 60000)
                    : null;
                  return (
                    <tr key={v.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-slate-50">{v.visitor_name}</td>
                      <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400">{v.visitor_type ?? "—"}</td>
                      <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400">{v.unit_number ?? "—"}</td>
                      <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400">{v.purpose ?? "—"}</td>
                      <td className="px-4 py-2.5">
                        <span className={`text-xs font-medium ${waited !== null && waited > 15 ? "text-amber-500" : "text-slate-500 dark:text-slate-400"}`}>
                          {waited !== null ? `${waited}m` : "—"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
