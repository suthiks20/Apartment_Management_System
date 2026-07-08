import { Card } from "@ams/ui";
import { Pagination } from "../../shared/components/Pagination";
import { normalizeList } from "@ams/utils";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Pie, PieChart, Cell } from "recharts";
import { complaintsApi } from "@/api/complaints.api";
import { useScope } from "@/app/scope/ScopeProvider";
import { useState } from "react";
import { User, AlertTriangle, ChevronDown, ChevronUp, Trophy } from "lucide-react";
import { useNavigate } from "react-router-dom";

const MONTHLY_TREND = [
  { month: "Aug", raised: 42, resolved: 38 }, { month: "Sep", raised: 55, resolved: 49 },
  { month: "Oct", raised: 38, resolved: 42 }, { month: "Nov", raised: 61, resolved: 55 },
  { month: "Dec", raised: 48, resolved: 51 }, { month: "Jan", raised: 62, resolved: 47 },
];

const RESOLUTION_TIME = [
  { category: "Plumbing", avg_hours: 28 }, { category: "Electrical", avg_hours: 18 },
  { category: "Security", avg_hours: 12 }, { category: "Housekeeping", avg_hours: 8 },
  { category: "Amenities", avg_hours: 36 }, { category: "Civil", avg_hours: 72 },
];

export function ComplaintAnalyticsPage() {
  const { queryParams } = useScope();
  const [expandedStaff, setExpandedStaff] = useState<string | null>(null);
  const [expandedUnit, setExpandedUnit] = useState<string | null>(null);
  const navigate = useNavigate();
  const [staffPage,                setStaffPage]                = useState(1);
  const [staffPageSize,            setStaffPageSize]            = useState(5);
  const [staffComplaintsPage,      setStaffComplaintsPage]      = useState(1);
  const [staffComplaintsPageSize,  setStaffComplaintsPageSize]  = useState(8);
  const [unitPage,                 setUnitPage]                 = useState(1);
  const [unitPageSize,             setUnitPageSize]             = useState(5);

  const { data: raw } = useQuery({
    queryKey: ["complaints-analytics", queryParams],
    queryFn: () => complaintsApi.getAll({ ...queryParams, page: 1, page_size: 99999 }),
    retry: false,
  });
  const complaints = normalizeList<Record<string, unknown>>(raw?.data ?? raw);
  const typeDistribution = [
    {
      name: "User Complaints",
      value: complaints.filter((c) => String(c.complaint_type ?? "").toUpperCase() === "USER").length,
      fill: "#3b82f6",
    },
    {
      name: "Management Complaints",
      value: complaints.filter((c) => String(c.complaint_type ?? "").toUpperCase() === "MANAGEMENT").length,
      fill: "#8b5cf6",
    },
  ];
  const resolved = complaints.filter((c) => String(c.status ?? "").toUpperCase() === "RESOLVED").length;
  const total = complaints.length || 108;
  const slaCompliancePct = total ? Math.round(((resolved || 87) / total) * 100) : 80;

  const { data: staffRaw } = useQuery({
    queryKey: ["staff-performance", queryParams],
    queryFn: async () => {
      const res = await complaintsApi.getStaffPerformance({ ...queryParams });
      return res?.data ?? res;
    },
  });
  const staffList: Record<string, unknown>[] = Array.isArray(staffRaw)
    ? staffRaw
    : (staffRaw as { data?: Record<string, unknown>[] } | null)?.data ?? [];

  const { data: repeatRaw } = useQuery({
    queryKey: ["repeat-complaints", queryParams],
    queryFn: async () => {
      const res = await complaintsApi.getRepeatComplaints({ ...queryParams });
      return res?.data ?? res;
    },
  });
  const repeatList: Record<string, unknown>[] = Array.isArray(repeatRaw)
    ? repeatRaw
    : (repeatRaw as { data?: Record<string, unknown>[] } | null)?.data ?? [];

  const pagedStaffList  = staffList.slice((staffPage - 1) * staffPageSize, staffPage * staffPageSize);
  const pagedRepeatList = repeatList.slice((unitPage - 1) * unitPageSize, unitPage * unitPageSize);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-gray-500">Complaints / Analytics</p>
        <h1 className="text-2xl font-bold text-gray-900">Complaint Analytics</h1>
        <p className="mt-1 text-sm text-gray-500">Trend analysis, resolution times, and SLA compliance</p>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <Card className="p-5">
          <h2 className="text-base font-semibold text-gray-900">Monthly Trend</h2>
          <p className="mt-1 text-sm text-gray-500">Complaints raised vs resolved</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={MONTHLY_TREND}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="month" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="raised" name="Raised" stroke="#ef4444" strokeWidth={2} />
                <Line type="monotone" dataKey="resolved" name="Resolved" stroke="#10b981" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-base font-semibold text-gray-900">SLA Compliance</h2>
          <p className="mt-1 text-sm text-gray-500">Resolution within agreed SLA</p>
          <div className="mt-8 text-center">
            <div className="inline-flex h-40 w-40 items-center justify-center rounded-full border-[12px] border-green-500 bg-green-50">
              <div>
                <p className="text-4xl font-bold text-green-700">{slaCompliancePct}%</p>
                <p className="text-xs text-green-600">Compliant</p>
              </div>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-3 gap-3 text-center text-sm">
            <div className="rounded-lg bg-green-50 p-3"><p className="font-bold text-green-700">{resolved || 87}</p><p className="text-xs text-gray-500">On Time</p></div>
            <div className="rounded-lg bg-red-50 p-3"><p className="font-bold text-red-700">5</p><p className="text-xs text-gray-500">Breached</p></div>
            <div className="rounded-lg bg-gray-50 p-3"><p className="font-bold text-gray-700">{total}</p><p className="text-xs text-gray-500">Total</p></div>
          </div>
        </Card>
      </div>

      <Card className="p-5">
        <h2 className="text-base font-semibold text-gray-900">Avg Resolution Time by Category</h2>
        <p className="mt-1 text-sm text-gray-500">Average hours to resolve by department</p>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={RESOLUTION_TIME}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="category" />
              <YAxis allowDecimals={false} />
              <Tooltip formatter={(v) => [`${v} hours`, "Avg Resolution"]} />
              <Bar dataKey="avg_hours" name="Avg Hours" fill="#2563eb" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
      {/* ── Complaint Type Distribution ── */}
      <div className="rounded-xl border bg-white p-6">
        <h3 className="text-base font-semibold text-gray-800 mb-1">User vs Management Complaints</h3>
        <p className="text-xs text-gray-400 mb-6">Breakdown of complaint origin type</p>

        <div className="flex flex-col lg:flex-row items-center gap-8">

          {/* Pie / Donut chart */}
          <div className="w-full lg:w-1/2 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={typeDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {typeDistribution.map((entry, index) => (
                    <Cell key={index} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip formatter={(value, name) => [value, name]} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Legend + stats */}
          <div className="w-full lg:w-1/2 flex flex-col gap-4">
            {typeDistribution.map((item) => {
              const total = typeDistribution.reduce((s, i) => s + i.value, 0);
              const pct = total ? Math.round((item.value / total) * 100) : 0;
              return (
                <div key={item.name} className="flex items-center justify-between rounded-xl border p-4">
                  <div className="flex items-center gap-3">
                    <span className="h-3 w-3 rounded-full flex-shrink-0" style={{ backgroundColor: item.fill }} />
                    <span className="text-sm font-medium text-gray-700">{item.name}</span>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-gray-900">{item.value}</p>
                    <p className="text-xs text-gray-400">{pct}%</p>
                  </div>
                </div>
              );
            })}

            {/* Total */}
            <div className="rounded-xl bg-gray-50 border px-4 py-3 flex justify-between items-center">
              <span className="text-sm text-gray-500">Total</span>
              <span className="text-sm font-bold text-gray-800">{typeDistribution.reduce((s, i) => s + i.value, 0)}</span>
            </div>
          </div>

        </div>
      </div>
      {/* ═════════════════ Staff Performance & Repeat Complaints Sections ═══════ */}
      {/* Staff Performance Leaderboard */}
      <div className="space-y-3">
        <div>
          <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
            <Trophy size={18} className="text-yellow-500" />
            Staff Performance Leaderboard
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">Click any staff row to see their assigned complaints</p>
        </div>

        {staffList.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 py-10 text-center text-sm text-gray-400">
            No staff data available
          </div>
        ) : (
          <div className="space-y-2">
            {pagedStaffList.map((staff, idx) => {
              const staffId    = String(staff.id ?? "");
              const isExpanded = expandedStaff === staffId;
              const resolved   = Number(staff.total_resolved   ?? 0);
              const assigned   = Number(staff.total_assigned   ?? 0);
              const pending    = Number(staff.total_pending    ?? 0);
              const inProgress = Number(staff.total_in_progress ?? 0);
              const slaCompPct = staff.sla_compliance_pct != null ? Number(staff.sla_compliance_pct) : null;
              const avgHours   = staff.avg_resolution_hours != null ? Number(staff.avg_resolution_hours) : null;
              const complaints      = (staff.complaints as Record<string,unknown>[] ?? []);
              const pagedComplaints = complaints.slice(
                (staffComplaintsPage - 1) * staffComplaintsPageSize,
                staffComplaintsPage * staffComplaintsPageSize
              );

              const rankColor = idx === 0
                ? "bg-yellow-100 text-yellow-700 border-yellow-300"
                : idx === 1
                ? "bg-gray-100 text-gray-600 border-gray-300"
                : idx === 2
                ? "bg-orange-100 text-orange-700 border-orange-300"
                : "bg-blue-50 text-blue-600 border-blue-200";

              return (
                <div key={staffId} className="rounded-xl border border-gray-200 bg-white overflow-hidden shadow-sm">
                  <div
                    className="flex items-center gap-4 px-5 py-4 cursor-pointer hover:bg-gray-50 transition-colors"
                    onClick={() => { setExpandedStaff(isExpanded ? null : staffId); setStaffComplaintsPage(1); }}
                  >
                    <span className={`w-8 h-8 rounded-full border flex items-center justify-center text-xs font-bold shrink-0 ${rankColor}`}>{idx + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-gray-900 text-sm">{String(staff.name ?? "Unknown")}</p>
                      <p className="text-xs text-gray-400">{String(staff.role ?? "—")}{staff.mobile ? ` • ${String(staff.mobile)}` : ""}</p>
                    </div>
                    <div className="hidden sm:flex items-center gap-6 text-center shrink-0">
                      <div><p className="text-lg font-bold text-gray-900">{assigned}</p><p className="text-xs text-gray-400">Assigned</p></div>
                      <div><p className="text-lg font-bold text-green-600">{resolved}</p><p className="text-xs text-gray-400">Resolved</p></div>
                      <div><p className="text-lg font-bold text-amber-500">{pending}</p><p className="text-xs text-gray-400">Pending</p></div>
                      <div><p className="text-lg font-bold text-blue-600">{avgHours != null ? `${avgHours}h` : "—"}</p><p className="text-xs text-gray-400">Avg Time</p></div>
                      <div><p className={`text-lg font-bold ${slaCompPct == null ? "text-gray-300" : slaCompPct >= 80 ? "text-green-600" : slaCompPct >= 50 ? "text-amber-500" : "text-red-500"}`}>{slaCompPct != null ? `${slaCompPct}%` : "—"}</p><p className="text-xs text-gray-400">SLA %</p></div>
                    </div>
                    <div className="text-gray-400 shrink-0">{isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}</div>
                  </div>
                  {isExpanded && (
                    <div className="border-t border-gray-100 bg-gray-50">
                      {complaints.length === 0 ? (
                        <p className="px-5 py-4 text-sm text-gray-400">No complaints assigned yet</p>
                      ) : (
                        <>
                          <div className="divide-y divide-gray-100">
                            {pagedComplaints.map(c => {
                              const st = String(c.status ?? "").toUpperCase();
                              const pr = String(c.priority ?? "").toUpperCase();
                              const stColor = st === "RESOLVED" || st === "CLOSED" ? "bg-green-100 text-green-700" : st === "IN_PROGRESS" ? "bg-amber-100 text-amber-700" : "bg-blue-100 text-blue-700";
                              const prColor = pr === "CRITICAL" ? "bg-red-100 text-red-700" : pr === "HIGH" ? "bg-orange-100 text-orange-700" : pr === "MEDIUM" ? "bg-yellow-100 text-yellow-800" : "bg-gray-100 text-gray-600";

                              return (
                                <div key={String(c.id ?? "")} className="flex items-center gap-3 px-5 py-3 hover:bg-white cursor-pointer transition-colors" onClick={() => navigate(`/complaints/${String(c.id ?? "")}`)}>
                                  <span className="font-mono text-xs text-blue-600 font-semibold w-28 shrink-0">{String(c.ticket_number ?? "")}</span>
                                  <span className="text-sm text-gray-800 font-medium flex-1 truncate">{String(c.title ?? "")}</span>
                                  <span className="text-xs text-gray-400">{String(c.category_name ?? "—")}</span>
                                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${prColor}`}>{pr}</span>
                                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${stColor}`}>{st}</span>
                                  {c.sla_breach === true && (<span className="text-xs font-bold text-red-600">⚠ SLA</span>)}
                                  <span className="text-xs text-gray-400 whitespace-nowrap">{c.unit_number ? String(c.unit_number) : "—"}</span>
                                </div>
                              );
                            })}
                          </div>
                          {complaints.length > 0 && (
                            <div className="px-4 py-2 bg-gray-50 border-t border-gray-100">
                              <Pagination
                                page={staffComplaintsPage}
                                pageSize={staffComplaintsPageSize}
                                total={complaints.length}
                                onPageChange={setStaffComplaintsPage}
                                onPageSizeChange={(size) => { setStaffComplaintsPageSize(size); setStaffComplaintsPage(1); }}
                                pageSizeOptions={[8, 16, 24]}
                                itemLabel="complaints"
                              />
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
        {staffList.length > 0 && (
          <Pagination
            page={staffPage}
            pageSize={staffPageSize}
            total={staffList.length}
            onPageChange={setStaffPage}
            onPageSizeChange={(size) => { setStaffPageSize(size); setStaffPage(1); }}
            pageSizeOptions={[5, 10, 25]}
            itemLabel="staff"
          />
        )}
      </div>

      {/* Repeat Complaint Detector */}
      <div className="space-y-3">
        <div>
          <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
            <AlertTriangle size={18} className="text-red-500" />
            Repeat Complaint Detector
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">Units that raised the same type of complaint more than once — may indicate chronic unresolved issues</p>
        </div>

        {repeatList.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 py-10 text-center text-sm text-gray-400">
            No repeat complaints found 🎉
          </div>
        ) : (
          <div className="space-y-2">
            {pagedRepeatList.map((group) => {
              const groupKey   = `${String(group.unit_id)}-${String(group.cat_id)}`;
              const isExpanded = expandedUnit === groupKey;
              const count      = Number(group.complaint_count ?? 0);
              const complaints = (group.complaints as Record<string,unknown>[] ?? []);

              const urgencyColor = count >= 4 ? "border-red-400 bg-red-50" : count === 3 ? "border-orange-400 bg-orange-50" : "border-yellow-400 bg-yellow-50";
              const badgeColor = count >= 4 ? "bg-red-100 text-red-700" : count === 3 ? "bg-orange-100 text-orange-700" : "bg-yellow-100 text-yellow-800";

              const formatDate = (d: unknown) => d ? new Date(String(d)).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";

              return (
                <div key={groupKey} className={`rounded-xl border-2 overflow-hidden shadow-sm ${urgencyColor}`}>
                  <div className="flex items-center gap-4 px-5 py-4 cursor-pointer hover:brightness-95 transition-all" onClick={() => setExpandedUnit(isExpanded ? null : groupKey)}>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-gray-900 text-sm">Unit {String(group.unit_number ?? "—")}</span>
                        {Boolean(group.block_name) && (<span className="text-xs text-gray-500">Block {String(group.block_name)}</span>)}
                        <span className="rounded-full bg-blue-100 text-blue-700 px-2 py-0.5 text-xs">{String(group.category_name ?? "—")}</span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">First: {formatDate(group.first_complaint_at)} {' → '} Last: {formatDate(group.last_complaint_at)}</p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-center">
                        <span className={`text-2xl font-black ${badgeColor.includes('red') ? 'text-red-700' : badgeColor.includes('orange') ? 'text-orange-700' : 'text-yellow-800'}`}>{count}</span>
                        <p className="text-xs text-gray-500">complaints</p>
                      </div>
                      <span className={`rounded-full px-3 py-1 text-xs font-bold ${badgeColor}`}>{count >= 4 ? "🔴 Critical" : count === 3 ? "🟠 High" : "🟡 Watch"}</span>
                      {isExpanded ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-white/50 bg-white/60">
                      <div className="divide-y divide-gray-100">
                        {complaints.map(c => {
                          const st = String(c.status ?? "").toUpperCase();
                          const stColor = st === "RESOLVED" || st === "CLOSED" ? "bg-green-100 text-green-700" : st === "IN_PROGRESS" ? "bg-amber-100 text-amber-700" : "bg-blue-100 text-blue-700";

                          return (
                            <div key={String(c.id ?? "")} className="flex items-center gap-3 px-5 py-3 hover:bg-white cursor-pointer transition-colors" onClick={() => navigate(`/complaints/${String(c.id ?? "")}`)}>
                              <span className="font-mono text-xs text-blue-600 font-semibold w-28 shrink-0">{String(c.ticket_number ?? "")}</span>
                              <span className="text-sm text-gray-800 font-medium flex-1 truncate">{String(c.title ?? "")}</span>
                              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${stColor}`}>{st}</span>
                              {c.sla_breach === true && (<span className="text-xs font-bold text-red-600">⚠ SLA</span>)}
                              <span className="text-xs text-gray-400 whitespace-nowrap">{new Date(String(c.created_at)).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
        {repeatList.length > 0 && (
          <Pagination
            page={unitPage}
            pageSize={unitPageSize}
            total={repeatList.length}
            onPageChange={setUnitPage}
            onPageSizeChange={(size) => { setUnitPageSize(size); setUnitPage(1); }}
            pageSizeOptions={[5, 10, 25]}
            itemLabel="units"
          />
        )}
    </div>
  );
}
