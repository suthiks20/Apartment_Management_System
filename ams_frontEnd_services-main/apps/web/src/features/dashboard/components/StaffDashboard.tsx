import { dashboardApi } from "@/app/api/client";
import { QK } from "@/lib/queryKeys";
import { useQuery } from "@tanstack/react-query";
import {
  Briefcase,
  Calendar,
  CheckCircle,
  Clock,
  Loader2,
  Phone,
  Shield,
  Users,
  XCircle,
} from "lucide-react";

function StatPill({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className={`flex flex-col items-center rounded-xl border p-4 ${color}`}>
      <span className="text-2xl font-bold">{value}</span>
      <span className="mt-0.5 text-xs font-medium">{label}</span>
    </div>
  );
}

function AttendanceBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    PRESENT: "bg-green-100 text-green-700",
    ABSENT:  "bg-red-100   text-red-700",
    LATE:    "bg-amber-100 text-amber-700",
    HALF_DAY:"bg-blue-100  text-blue-700",
  };
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${map[status] ?? "bg-gray-100 text-gray-600"}`}>
      {status}
    </span>
  );
}

function formatDate(d?: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}

function formatTime(ts?: string | null) {
  if (!ts) return "—";
  return new Date(ts).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

// ── Staff Admin dashboard ────────────────────────────────────────────────────
function StaffAdminView({ data }: { data: any }) {
  const { staff, attendance, roster_count } = data;
  return (
    <div className="flex flex-col gap-5 px-4 py-3 pb-8">
      <div className="sticky top-0 z-10 -mx-4 border-b border-slate-100 bg-white/90 px-4 py-2.5 backdrop-blur-sm dark:border-slate-800 dark:bg-gray-950/90">
        <div className="flex items-center gap-2">
          <Shield size={16} className="text-blue-600" />
          <h1 className="text-base font-bold text-slate-900 dark:text-slate-50">Staff Admin Dashboard</h1>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {staff.department ?? "All Departments"}
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-gray-900">
        <p className="mb-1 text-sm font-semibold text-slate-800 dark:text-slate-100">{staff.name}</p>
        <p className="text-xs text-slate-400">
          {staff.department && <span>{staff.department} · </span>}
          {staff.shift && <span>{staff.shift} · </span>}
          <span className="flex items-center gap-1 inline-flex"><Phone size={10} />{staff.mobile}</span>
        </p>
      </div>

      {roster_count !== null && (
        <div className="flex items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-800/40 dark:bg-blue-900/20">
          <Users size={20} className="shrink-0 text-blue-600" />
          <div>
            <p className="text-sm font-semibold text-blue-800 dark:text-blue-300">
              {roster_count} staff member{roster_count !== 1 ? "s" : ""} in your department
            </p>
            <p className="text-xs text-blue-600 dark:text-blue-400">
              {staff.department ?? "your department"}
            </p>
          </div>
        </div>
      )}

      <div>
        <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500">
          My Attendance This Month
        </p>
        <div className="grid grid-cols-3 gap-3">
          <StatPill label="Present"  value={attendance.present_days} color="border-green-200 bg-green-50 text-green-800 dark:border-green-800/30 dark:bg-green-900/20 dark:text-green-300" />
          <StatPill label="Absent"   value={attendance.absent_days}  color="border-red-200   bg-red-50   text-red-800   dark:border-red-800/30   dark:bg-red-900/20   dark:text-red-300" />
          <StatPill label="Late"     value={attendance.late_days}    color="border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/30 dark:bg-amber-900/20 dark:text-amber-300" />
        </div>
      </div>

      {attendance.recent.length > 0 && (
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500">
            Recent Attendance (7 days)
          </p>
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-gray-900">
            <table className="min-w-full divide-y divide-slate-100 text-sm dark:divide-slate-800">
              <thead className="bg-slate-50 dark:bg-slate-800/50">
                <tr>
                  {["Date", "Status", "Clock In", "Clock Out"].map(h => (
                    <th key={h} className="px-4 py-2 text-left text-xs font-semibold text-slate-500 dark:text-slate-400">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {attendance.recent.map((row: any, i: number) => (
                  <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-2 text-slate-700 dark:text-slate-200">{formatDate(row.attendance_date)}</td>
                    <td className="px-4 py-2"><AttendanceBadge status={row.status} /></td>
                    <td className="px-4 py-2 text-slate-500 dark:text-slate-400">{formatTime(row.clock_in_at)}</td>
                    <td className="px-4 py-2 text-slate-500 dark:text-slate-400">{formatTime(row.clock_out_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Regular staff member dashboard ──────────────────────────────────────────
function StaffMemberView({ data }: { data: any }) {
  const { staff, attendance } = data;
  return (
    <div className="flex flex-col gap-5 px-4 py-3 pb-8">
      <div className="sticky top-0 z-10 -mx-4 border-b border-slate-100 bg-white/90 px-4 py-2.5 backdrop-blur-sm dark:border-slate-800 dark:bg-gray-950/90">
        <div className="flex items-center gap-2">
          <Briefcase size={16} className="text-slate-500" />
          <h1 className="text-base font-bold text-slate-900 dark:text-slate-50">My Staff Dashboard</h1>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {staff.role}{staff.department ? ` · ${staff.department}` : ""}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-gray-900">
          <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-400">My Details</p>
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <Briefcase size={13} className="shrink-0 text-slate-400" />
              <span className="text-slate-700 dark:text-slate-200">{staff.role}</span>
            </div>
            {staff.department && (
              <div className="flex items-center gap-2 text-sm">
                <Users size={13} className="shrink-0 text-slate-400" />
                <span className="text-slate-700 dark:text-slate-200">{staff.department}</span>
              </div>
            )}
            {staff.shift && (
              <div className="flex items-center gap-2 text-sm">
                <Clock size={13} className="shrink-0 text-slate-400" />
                <span className="text-slate-700 dark:text-slate-200">{staff.shift}</span>
              </div>
            )}
            {staff.reporting_to && (
              <div className="flex items-center gap-2 text-sm">
                <Shield size={13} className="shrink-0 text-slate-400" />
                <span className="text-slate-500 dark:text-slate-400">Reports to: {staff.reporting_to}</span>
              </div>
            )}
            <div className="flex items-center gap-2 text-sm">
              <Phone size={13} className="shrink-0 text-slate-400" />
              <span className="text-slate-700 dark:text-slate-200">{staff.mobile}</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-gray-900">
          <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-400">This Month</p>
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                <CheckCircle size={13} className="text-green-500" /> Present
              </div>
              <span className="font-semibold text-green-700 dark:text-green-400">{attendance.present_days}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                <XCircle size={13} className="text-red-500" /> Absent
              </div>
              <span className="font-semibold text-red-700 dark:text-red-400">{attendance.absent_days}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                <Clock size={13} className="text-amber-500" /> Late
              </div>
              <span className="font-semibold text-amber-700 dark:text-amber-400">{attendance.late_days}</span>
            </div>
          </div>
        </div>
      </div>

      {attendance.recent.length > 0 && (
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500">
            <Calendar size={11} className="mr-1 inline" />
            Recent Attendance (7 days)
          </p>
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-gray-900">
            <table className="min-w-full divide-y divide-slate-100 text-sm dark:divide-slate-800">
              <thead className="bg-slate-50 dark:bg-slate-800/50">
                <tr>
                  {["Date", "Status", "Clock In", "Clock Out"].map(h => (
                    <th key={h} className="px-4 py-2 text-left text-xs font-semibold text-slate-500">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {attendance.recent.map((row: any, i: number) => (
                  <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-2 text-slate-700 dark:text-slate-200">{formatDate(row.attendance_date)}</td>
                    <td className="px-4 py-2"><AttendanceBadge status={row.status} /></td>
                    <td className="px-4 py-2 text-slate-500 dark:text-slate-400">{formatTime(row.clock_in_at)}</td>
                    <td className="px-4 py-2 text-slate-500 dark:text-slate-400">{formatTime(row.clock_out_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Public component ─────────────────────────────────────────────────────────
export function StaffDashboard() {
  const query = useQuery({
    queryKey: QK.dashboardStaffView(),
    queryFn:  dashboardApi.staffView,
    staleTime: 60_000,
  });

  if (query.isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 size={24} className="animate-spin text-slate-400" />
      </div>
    );
  }

  if (query.isError || !query.data) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-2 text-center">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Could not load your staff dashboard. Please try refreshing.
        </p>
        <button type="button" onClick={() => query.refetch()} className="text-xs text-blue-600 underline">
          Retry
        </button>
      </div>
    );
  }

  return query.data.view_type === 'STAFF_ADMIN'
    ? <StaffAdminView  data={query.data} />
    : <StaffMemberView data={query.data} />;
}
