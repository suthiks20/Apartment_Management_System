import { hasPermission, type Permission } from "@ams/permissions";
import type { ReactElement } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth/AuthProvider";
import { ScopeProvider } from "./scope/ScopeProvider";
import { AppShell } from "./shell/AppShell";
import { FeatureErrorBoundary } from "../features/shared/components/FeatureErrorBoundary";
import { LoginPage } from "../features/auth/pages/LoginPage";
import { AuditLogsPage } from "../features/audit-logs/pages/AuditLogsPage";
import { DashboardPage } from "../features/dashboard/pages/DashboardPage";
import { EXTRA_MODULE_ROUTES, MODULE_ROUTES } from "../features/registry";
import { ResourcePage } from "../features/shared/pages/ResourcePage";
import { SettingsPage } from "../features/settings/pages/SettingsPage";
import { RolesPage } from "../features/roles/pages/RolesPage";

// Resident pages
import { ResidentDirectoryPage } from "../features/residents/pages/ResidentDirectoryPage";
import { ResidentOverviewPage } from "../features/residents/pages/ResidentOverviewPage";
import { UnitManagementPage } from "../features/residents/pages/UnitManagementPage";
import { BlockWingPage } from "../features/residents/pages/BlockWingPage";
import { LeaseAgreementsPage } from "../features/residents/pages/LeaseAgreementsPage";
import { VehicleManagementPage } from "../features/residents/pages/VehicleManagementPage";
import { PetManagementPage } from "../features/residents/pages/PetManagementPage";
import { MoveInOutPage } from "../features/residents/pages/MoveInOutPage";
import { ResidentQRPassPage } from "../features/residents/pages/ResidentQRPassPage";
import { ResidentScanPage } from "../features/residents/pages/ResidentScanPage";
import { BulkImportPage } from "../features/residents/pages/BulkImportPage";
import { OccupancyHeatmapPage } from "../features/residents/pages/OccupancyHeatmapPage";
import { ParkingManagementPage } from "../features/residents/pages/ParkingManagementPage";

// Visitor pages
import { SecurityDashboardPage } from "../features/visitors/pages/SecurityDashboardPage";
import { VisitorCheckInPage } from "../features/visitors/pages/VisitorCheckInPage";
import { VisitorLogsPage } from "../features/visitors/pages/VisitorLogsPage";
import { TodayVisitorsPage } from "../features/visitors/pages/TodayVisitorsPage";
import { CurrentInsideVisitorsPage } from "../features/visitors/pages/CurrentInsideVisitorsPage";
import { GuardPanelPage } from "../features/visitors/pages/GuardPanelPage";
import { QREntrySystemPage } from "../features/visitors/pages/QREntrySystemPage";
import { DeliveryTrackingPage } from "../features/visitors/pages/DeliveryTrackingPage";
import { StaffAttendancePage } from "../features/visitors/pages/StaffAttendancePage";
import { SosEmergencyPage } from "../features/visitors/pages/SosEmergencyPage";
import { GuestPassesPage } from "../features/visitors/pages/GuestPassesPage";
import { PatrolDashboardPage }    from "../features/visitors/pages/PatrolDashboardPage";
import { PatrolQRManagementPage } from "../features/visitors/pages/PatrolQRManagementPage";
import { PatrolScanPage }         from "../features/visitors/pages/PatrolScanPage";
import { PatrolHistoryPage }      from "../features/visitors/pages/PatrolHistoryPage";
import { PatrolScanLogsPage }     from "../features/visitors/pages/PatrolScanLogsPage";
import { PatrolFraudFlagsPage }   from "../features/visitors/pages/PatrolFraudFlagsPage";
import { PatrolQRPointsListPage }  from "../features/visitors/pages/PatrolQRPointsListPage";
import { PatrolActivePage }        from "../features/visitors/pages/PatrolActivePage";
import { PatrolCompletedPage }     from "../features/visitors/pages/PatrolCompletedPage";

// Complaint pages
import { ComplaintDashboardPage } from "../features/complaints/pages/ComplaintDashboardPage";
import { RaiseComplaintPage } from "../features/complaints/pages/RaiseComplaintPage";
import { ComplaintTrackingPage } from "../features/complaints/pages/ComplaintTrackingPage";
import { SLAMonitoringPage } from "../features/complaints/pages/SLAMonitoringPage";
import { EscalationQueuePage } from "../features/complaints/pages/EscalationQueuePage";
import { MaintenanceRequestsPage } from "../features/complaints/pages/MaintenanceRequestsPage";
import { ComplaintAnalyticsPage } from "../features/complaints/pages/ComplaintAnalyticsPage";
import { ComplaintDetailPage } from "../features/complaints/pages/ComplaintDetailPage";
import { CategoriesPage } from "../features/complaints/pages/CategoriesPage";

// Finance pages
import { FinanceDashboardPage } from "../features/financials/pages/FinanceDashboardPage";
import { InvoicesPage } from "../features/financials/pages/InvoicesPage";
import { PaymentsPage } from "../features/financials/pages/PaymentsPage";
import { ExpenseTrackingPage } from "../features/financials/pages/ExpenseTrackingPage";
import { GSTReportsPage } from "../features/financials/pages/GSTReportsPage";
import { PenaltyManagementPage } from "../features/financials/pages/PenaltyManagementPage";
import { FinancialReportsPage } from "../features/financials/pages/FinancialReportsPage";

// Slugs that have custom page components (skip ResourcePage for these)
const CUSTOM_SLUGS = new Set([
  "roles", "users",
  "residents", "residents/overview", "residents/leases", "residents/vehicles", "residents/pets",
  "residents/move", "residents/qr-pass", "residents/import", "residents/parking", "residents/heatmap",
  "units", "blocks",
  "visitors/security", "visitors/checkin", "visitors/logs", "visitors/guard", "visitors/qr",
  "visitors/today", "visitors/current-inside",
  "visitors/deliveries", "visitors/attendance", "visitors/sos", "visitors/passes",
  "visitors/patrol", "visitors/patrol/qr", "visitors/patrol/scan",
  "visitors/patrol/history", "visitors/patrol/scan-logs/:patrolId", "visitors/patrol/fraud",
    "visitors/patrol/qr-points", "visitors/patrol/active", "visitors/patrol/completed", "visitors/patrol/fraud-flags",
  "complaints/dashboard", "complaints/new", "complaints", "complaints/sla",
  "complaints/escalation", "complaints/maintenance", "complaints/analytics",
  "complaints/categories",
  "financials", "financials/invoices", "financials/payments", "financials/expenses",
  "financials/gst", "financials/penalties", "financials/reports",
]);

function RequireAuth({ children }: { children: ReactElement }) {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return <div className="grid min-h-screen place-items-center text-sm text-slate-500">Loading AMS...</div>;
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

function PermissionRoute({ permission, children }: { permission: Permission; children: ReactElement }) {
  const { permissions } = useAuth();
  return hasPermission(permissions, permission)
    ? <FeatureErrorBoundary>{children}</FeatureErrorBoundary>
    : <Navigate to="/dashboard" replace />;
}

// Defense-in-depth: self-service accounts (owner/tenant, identified by a resident_id on
// the JWT) are hard-blocked from every admin-only route below, regardless of whatever
// permission bitmask their custom role happens to carry. The API-side scoping in
// Phase 1 is the real fix; this just stops the admin UI from rendering at all for them.
function SelfServiceBlock({ children }: { children: ReactElement }) {
  const { user } = useAuth();
  return user?.resident_id
    ? <Navigate to="/dashboard" replace />
    : children;
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      {/* Public resident scan page — no auth required, works on any device */}
      <Route path="/r" element={<ResidentScanPage />} />
      <Route
        path="/"
        element={
          <RequireAuth>
            <ScopeProvider>
              <AppShell />
            </ScopeProvider>
          </RequireAuth>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<PermissionRoute permission="dashboard.view"><DashboardPage /></PermissionRoute>} />
        <Route path="settings" element={<PermissionRoute permission="settings.manage"><SettingsPage /></PermissionRoute>} />
        <Route path="audit-logs" element={<SelfServiceBlock><PermissionRoute permission="audit-logs.view"><AuditLogsPage /></PermissionRoute></SelfServiceBlock>} />
        <Route path="roles" element={<SelfServiceBlock><PermissionRoute permission="roles.view"><RolesPage /></PermissionRoute></SelfServiceBlock>} />
        <Route path="users" element={<SelfServiceBlock><PermissionRoute permission="users.view"><RolesPage /></PermissionRoute></SelfServiceBlock>} />

        {/* ── Resident custom routes ── */}
        <Route path="residents" element={<SelfServiceBlock><PermissionRoute permission="residents.view"><ResidentDirectoryPage /></PermissionRoute></SelfServiceBlock>} />
        <Route path="residents/overview" element={<SelfServiceBlock><PermissionRoute permission="residents.view"><ResidentOverviewPage /></PermissionRoute></SelfServiceBlock>} />
        <Route path="residents/leases" element={<SelfServiceBlock><PermissionRoute permission="residents.view"><LeaseAgreementsPage /></PermissionRoute></SelfServiceBlock>} />
        <Route path="residents/vehicles" element={<SelfServiceBlock><PermissionRoute permission="residents.view"><VehicleManagementPage /></PermissionRoute></SelfServiceBlock>} />
        <Route path="residents/pets" element={<SelfServiceBlock><PermissionRoute permission="residents.view"><PetManagementPage /></PermissionRoute></SelfServiceBlock>} />
        <Route path="residents/move" element={<SelfServiceBlock><PermissionRoute permission="residents.view"><MoveInOutPage /></PermissionRoute></SelfServiceBlock>} />
        <Route path="residents/qr-pass" element={<PermissionRoute permission="residents.view"><ResidentQRPassPage /></PermissionRoute>} />
        <Route path="residents/import" element={<SelfServiceBlock><PermissionRoute permission="residents.view"><BulkImportPage /></PermissionRoute></SelfServiceBlock>} />
        <Route path="residents/heatmap" element={<SelfServiceBlock><PermissionRoute permission="residents.view"><OccupancyHeatmapPage /></PermissionRoute></SelfServiceBlock>} />
        <Route path="residents/parking" element={<PermissionRoute permission="residents.view"><ParkingManagementPage /></PermissionRoute>} />

        {/* ── Unit / Block custom routes ── */}
        <Route path="units" element={<SelfServiceBlock><PermissionRoute permission="units.view"><UnitManagementPage /></PermissionRoute></SelfServiceBlock>} />
        <Route path="blocks" element={<SelfServiceBlock><PermissionRoute permission="blocks.view"><BlockWingPage /></PermissionRoute></SelfServiceBlock>} />

        {/* ── Visitor custom routes ── */}
        <Route path="visitors/security" element={<SelfServiceBlock><PermissionRoute permission="visitors.view"><SecurityDashboardPage /></PermissionRoute></SelfServiceBlock>} />
        <Route path="visitors/checkin" element={<PermissionRoute permission="visitors.view"><VisitorCheckInPage /></PermissionRoute>} />
        <Route path="visitors/logs" element={<SelfServiceBlock><PermissionRoute permission="visitors.view"><VisitorLogsPage /></PermissionRoute></SelfServiceBlock>} />
        <Route path="visitors/today" element={<PermissionRoute permission="visitors.view"><TodayVisitorsPage /></PermissionRoute>} />
        <Route path="visitors/current-inside" element={<PermissionRoute permission="visitors.view"><CurrentInsideVisitorsPage /></PermissionRoute>} />
        <Route path="visitors/guard" element={<PermissionRoute permission="visitors.view"><GuardPanelPage /></PermissionRoute>} />
        <Route path="visitors/qr" element={<PermissionRoute permission="visitors.view"><QREntrySystemPage /></PermissionRoute>} />
        <Route path="visitors/deliveries" element={<PermissionRoute permission="visitors.view"><DeliveryTrackingPage /></PermissionRoute>} />
        <Route path="visitors/attendance" element={<PermissionRoute permission="visitors.view"><StaffAttendancePage /></PermissionRoute>} />
        <Route path="visitors/attendance/:status" element={<PermissionRoute permission="visitors.view"><StaffAttendancePage /></PermissionRoute>} />
        <Route path="visitors/sos" element={<PermissionRoute permission="visitors.view"><SosEmergencyPage /></PermissionRoute>} />
        <Route path="visitors/passes" element={<PermissionRoute permission="visitors.view"><GuestPassesPage /></PermissionRoute>} />
        <Route path="visitors/patrol"          element={<PermissionRoute permission="visitors.view"><PatrolDashboardPage /></PermissionRoute>} />
        <Route path="visitors/patrol/qr"       element={<PermissionRoute permission="visitors.view"><PatrolQRManagementPage /></PermissionRoute>} />
        <Route path="visitors/patrol/scan"     element={<PermissionRoute permission="visitors.view"><PatrolScanPage /></PermissionRoute>} />
        <Route path="visitors/patrol/history"  element={<PermissionRoute permission="visitors.view"><PatrolHistoryPage /></PermissionRoute>} />
        <Route path="visitors/patrol/scan-logs/:patrolId" element={<PermissionRoute permission="visitors.view"><PatrolScanLogsPage /></PermissionRoute>} />
        <Route path="visitors/patrol/fraud"    element={<PermissionRoute permission="visitors.view"><PatrolFraudFlagsPage /></PermissionRoute>} />
  <Route path="visitors/patrol/qr-points" element={<PermissionRoute permission="visitors.view"><PatrolQRPointsListPage /></PermissionRoute>} />
  <Route path="visitors/patrol/active"    element={<PermissionRoute permission="visitors.view"><PatrolActivePage /></PermissionRoute>} />
  <Route path="visitors/patrol/completed" element={<PermissionRoute permission="visitors.view"><PatrolCompletedPage /></PermissionRoute>} />
  <Route path="visitors/patrol/fraud-flags" element={<PermissionRoute permission="visitors.view"><PatrolFraudFlagsPage /></PermissionRoute>} />

        {/* ── Complaint custom routes ── */}
        <Route path="complaints/dashboard" element={<PermissionRoute permission="complaints.view"><ComplaintDashboardPage /></PermissionRoute>} />
        <Route path="complaints/new" element={<PermissionRoute permission="complaints.view"><RaiseComplaintPage /></PermissionRoute>} />
        <Route path="complaints" element={<PermissionRoute permission="complaints.view"><ComplaintTrackingPage /></PermissionRoute>} />
        <Route path="complaints/sla" element={<PermissionRoute permission="complaints.view"><SLAMonitoringPage /></PermissionRoute>} />
        <Route path="complaints/escalation" element={<PermissionRoute permission="complaints.view"><EscalationQueuePage /></PermissionRoute>} />
        <Route path="complaints/maintenance" element={<PermissionRoute permission="complaints.view"><MaintenanceRequestsPage /></PermissionRoute>} />
        <Route path="complaints/analytics" element={<PermissionRoute permission="complaints.view"><ComplaintAnalyticsPage /></PermissionRoute>} />
        <Route path="complaints/categories" element={<PermissionRoute permission="complaints.view"><CategoriesPage /></PermissionRoute>} />
        <Route path="complaints/:id" element={<PermissionRoute permission="complaints.view"><ComplaintDetailPage /></PermissionRoute>} />

        {/* ── Finance custom routes ── */}
        <Route path="financials" element={<SelfServiceBlock><PermissionRoute permission="finance.view"><FinanceDashboardPage /></PermissionRoute></SelfServiceBlock>} />
        <Route path="financials/invoices" element={<SelfServiceBlock><PermissionRoute permission="finance.view"><InvoicesPage /></PermissionRoute></SelfServiceBlock>} />
        <Route path="financials/payments" element={<SelfServiceBlock><PermissionRoute permission="finance.view"><PaymentsPage /></PermissionRoute></SelfServiceBlock>} />
        <Route path="financials/expenses" element={<SelfServiceBlock><PermissionRoute permission="finance.view"><ExpenseTrackingPage /></PermissionRoute></SelfServiceBlock>} />
        <Route path="financials/gst" element={<SelfServiceBlock><PermissionRoute permission="finance.view"><GSTReportsPage /></PermissionRoute></SelfServiceBlock>} />
        <Route path="financials/penalties" element={<SelfServiceBlock><PermissionRoute permission="finance.view"><PenaltyManagementPage /></PermissionRoute></SelfServiceBlock>} />
        <Route path="financials/reports" element={<SelfServiceBlock><PermissionRoute permission="finance.view"><FinancialReportsPage /></PermissionRoute></SelfServiceBlock>} />

        {/* ── Generic ResourcePage for all remaining registry routes ── */}
        {[...MODULE_ROUTES, ...EXTRA_MODULE_ROUTES]
          .filter((module) => !CUSTOM_SLUGS.has(module.slug))
          .map((module) => (
            <Route
              key={module.slug}
              path={module.slug}
              element={
                <PermissionRoute permission={`${module.permission}.view` as Permission}>
                  <ResourcePage module={module} />
                </PermissionRoute>
              }
            />
          ))}
      </Route>
    </Routes>
  );
}
