import { Card } from "@ams/ui";
import { Pagination } from "../../shared/components/Pagination";
import { normalizeList } from "@ams/utils";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle, Clock } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { complaintsApi } from "@/api/complaints.api";
import { useScope } from "@/app/scope/ScopeProvider";

const STATUS_COLORS: Record<string, string> = {
  OPEN:        "bg-blue-50 text-blue-700 border border-blue-100",
  ASSIGNED:    "bg-blue-50 text-blue-700 border border-blue-100",
  IN_PROGRESS: "bg-orange-50 text-orange-700 border border-orange-100",
  RESOLVED:    "bg-green-50 text-green-700 border border-green-100",
  CLOSED:      "bg-gray-100 text-gray-500 border border-gray-200",
};

const PRIORITY_COLORS: Record<string, string> = {
  CRITICAL: "bg-red-50 text-red-700 border border-red-200",
  HIGH:     "bg-orange-50 text-orange-700 border border-orange-200",
  MEDIUM:   "bg-amber-50 text-amber-700 border border-amber-200",
  LOW:      "bg-gray-100 text-gray-600 border border-gray-200",
};

export function SLAMonitoringPage() {
  const { queryParams } = useScope();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [search,      setSearch]      = useState("");
  const [unit,        setUnit]        = useState("");
  const [status,      setStatus]      = useState("");
  const [priority,    setPriority]    = useState("");
  const [escalated,   setEscalated]   = useState("");
  const [slaStatus,   setSlaStatus]   = useState(searchParams.get("sla_status") ?? "");
  const [assigned,    setAssigned]    = useState("");
  const [catId,       setCatId]       = useState("");
  const [fetchError, setFetchError]   = useState<string | null>(null);
  const [page,     setPage]     = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    setSlaStatus("");
  }, [location.key]);

  useEffect(() => {
    const statusParam = searchParams.get("status");
    const priorityParam = searchParams.get("priority");
    const slaBreachParam = searchParams.get("sla_breach");
    const escalatedParam = searchParams.get("escalated");

    setStatus(statusParam ? statusParam.toUpperCase() : "");
    setPriority(priorityParam ? priorityParam.toUpperCase() : "");
    if (slaBreachParam === "true") {
      setSlaStatus("breached");
    }
    setEscalated(escalatedParam ?? "");
  }, [searchParams]);

  const { data: catRaw } = useQuery({
    queryKey: ["complaint-categories-sla"],
    queryFn: async () => {
      const res = await complaintsApi.getCategories({ ...queryParams });
      return res?.data ?? res;
    },
  });
  const categories: Record<string, unknown>[] = Array.isArray(catRaw)
    ? catRaw
    : (catRaw as Record<string, unknown[]> | null)?.data ?? [];

  const { data: raw, isLoading } = useQuery({
    queryKey: ["sla-monitoring", queryParams, status, priority, catId, assigned, search, unit, slaStatus],
    queryFn: async () => {
      const res = await complaintsApi.getSlaMonitoring({
        ...queryParams,
        page_size:    99999,
        status:       status   || undefined,
        priority:     priority || undefined,
        cat_id:       catId    || undefined,
        unit_number:  unit     || undefined,
        search:       search   || undefined,
      });
      return res?.data ?? res;
    },
    retry: false,
    enabled: Boolean(queryParams?.society_id),
    onError: (err: unknown) => {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
        ?? (err as Error)?.message
        ?? "Unable to load SLA complaints";
      setFetchError(message);
    },
    onSuccess: () => setFetchError(null),
  } as any);

  let rows: Record<string, unknown>[] = normalizeList<Record<string, unknown>>((raw as { data?: unknown } | undefined)?.data ?? raw);
  const meta = (raw as Record<string, unknown>)?.meta as
    Record<string, number> | undefined;

  const selectedCategoryName = categories.find(c => String(c.id ?? "") === catId)?.category_name;
  const normalizedSearch = search.trim().toLowerCase();
  const normalizedUnit = unit.trim().toLowerCase();

  if (catId && selectedCategoryName) {
    rows = rows.filter(r =>
      String(r.category_name ?? "").toLowerCase() ===
      String(selectedCategoryName).toLowerCase()
    );
  }
  if (normalizedSearch) {
    rows = rows.filter(r => {
      const values = [
        r.ticket_number,
        r.title,
        r.category_name,
        r.unit_number,
        r.block_name,
      ];
      return values.some(value =>
        String(value ?? "").toLowerCase().includes(normalizedSearch)
      );
    });
  }
  if (normalizedUnit) {
    rows = rows.filter(r =>
      String(r.unit_number ?? "").toLowerCase().includes(normalizedUnit)
    );
  }
  if (status) {
    rows = rows.filter(r =>
      String(r.status ?? "").toLowerCase() === String(status).toLowerCase()
    );
  }
  if (priority) {
    rows = rows.filter(r =>
      String(r.priority ?? "").toLowerCase() === String(priority).toLowerCase()
    );
  }
  if (assigned === "unassigned") rows = rows.filter((r) => !r.assigned_to);
  if (assigned === "assigned")   rows = rows.filter((r) => !!r.assigned_to);

  // Snapshot before slaStatus filter — card counts always reflect full data
  const rowsBeforeSlaFilter = rows;

  const breachedRows = rowsBeforeSlaFilter.filter(r => r.sla_breach === true);
  const atRiskRows   = rowsBeforeSlaFilter.filter(r => {
    if (r.sla_breach) return false;
    const hoursElapsed = Number(r.hours_elapsed ?? 0);
    const slaHours     = Number(r.sla_hours ?? r.category_sla_hours ?? 48);
    const pct = (hoursElapsed / slaHours) * 100;
    return pct >= 75 && String(r.status) !== 'RESOLVED' && String(r.status) !== 'CLOSED';
  });
  const onTrackRows  = rowsBeforeSlaFilter.filter(r => {
    if (r.sla_breach) return false;
    const hoursElapsed = Number(r.hours_elapsed ?? 0);
    const slaHours     = Number(r.sla_hours ?? r.category_sla_hours ?? 48);
    const pct = (hoursElapsed / slaHours) * 100;
    return pct < 75;
  });

  // Apply slaStatus to get table rows (reuses the already-computed arrays)
  if (slaStatus === "breached")      rows = breachedRows;
  else if (slaStatus === "at_risk")  rows = atRiskRows;
  else if (slaStatus === "on_track") rows = onTrackRows;

  const pagedRows = rows.slice((page - 1) * pageSize, page * pageSize);

  const formatDate = (d: unknown) =>
    d ? new Date(String(d)).toLocaleString("en-IN", {
      day: "2-digit", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit"
    }) : "—";

  const formatHours = (h: unknown) => {
    const hours = Math.abs(Number(h ?? 0));
    if (hours < 1) return `${Math.round(hours * 60)}m`;
    if (hours < 24) return `${Math.round(hours)}h`;
    return `${Math.floor(hours / 24)}d ${Math.round(hours % 24)}h`;
  };

  const getSlaBar = (row: Record<string, unknown>) => {
    const elapsed = Number(row.hours_elapsed ?? 0);
    const slaHours = Number(row.sla_hours ?? row.category_sla_hours ?? 48);
    const pct = Math.min((elapsed / slaHours) * 100, 100);
    const color = row.sla_breach
      ? "bg-red-400"
      : pct >= 75 ? "bg-orange-400" : "bg-green-400";
    return { pct, color };
  };

  const summaryCards = [
    {
      label:       "SLA Breached",
      value:       breachedRows.length,
      icon:        AlertTriangle,
      color:       "text-red-600",
      border:      "border-gray-200 border-l-4 border-l-red-500",
      filterValue: "breached",
      activeRing:  "ring-2 ring-red-400 shadow-md",
    },
    {
      label:       "At Risk (>75%)",
      value:       atRiskRows.length,
      icon:        Clock,
      color:       "text-orange-600",
      border:      "border-gray-200 border-l-4 border-l-orange-400",
      filterValue: "at_risk",
      activeRing:  "ring-2 ring-amber-400 shadow-md",
    },
    {
      label:       "On Track",
      value:       onTrackRows.length,
      icon:        CheckCircle,
      color:       "text-green-600",
      border:      "border-gray-200 border-l-4 border-l-green-500",
      filterValue: "on_track",
      activeRing:  "ring-2 ring-green-400 shadow-md",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-gray-500">Complaints / SLA Monitoring</p>
        <h1 className="text-2xl font-bold text-gray-900">SLA Monitoring</h1>
        <p className="mt-1 text-sm text-gray-500">
          Track complaints against SLA deadlines — breached complaints shown first
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <input
          className="h-10 min-w-[180px] flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Search ticket, title, category, unit..."
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); }}
        />
        <input
          className="h-10 min-w-[180px] flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Search unit number"
          value={unit}
          onChange={e => { setUnit(e.target.value); setPage(1); }}
        />
        <select
          className="h-10 min-w-[130px] max-w-[180px] rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={status}
          onChange={e => { setStatus(e.target.value); setPage(1); }}
        >
          <option value="">All Status</option>
          <option value="OPEN">Open</option>
          <option value="ASSIGNED">Assigned</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="RESOLVED">Resolved</option>
          <option value="CLOSED">Closed</option>
        </select>
        <select
          className="h-10 min-w-[130px] max-w-[180px] rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={priority}
          onChange={e => { setPriority(e.target.value); setPage(1); }}
        >
          <option value="">All Priority</option>
          <option value="CRITICAL">Critical</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
        </select>
        <select
          className="h-10 min-w-[130px] max-w-[180px] rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={slaStatus}
          onChange={e => { setSlaStatus(e.target.value); setPage(1); }}
        >
          <option value="">All SLA Status</option>
          <option value="breached">SLA Breached</option>
          <option value="at_risk">At Risk (&gt;75%)</option>
          <option value="on_track">On Track</option>
        </select>
        <select
          className="h-10 min-w-[130px] max-w-[180px] rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={assigned}
          onChange={e => { setAssigned(e.target.value); setPage(1); }}
        >
          <option value="">All Assigned</option>
          <option value="unassigned">Unassigned</option>
          <option value="assigned">Assigned</option>
        </select>
        <select
          className="h-10 min-w-[130px] max-w-[180px] rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={catId}
          onChange={e => { setCatId(e.target.value); setPage(1); }}
        >
          <option value="">All Categories</option>
          {categories.map(c => (
            <option key={String(c.id ?? "")} value={String(c.id ?? "")}>
              {String(c.category_name ?? "")}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-3">
        {(search || unit || status || priority || catId || assigned || slaStatus) && (
          <button
            onClick={() => {
              setSearch(""); setUnit(""); setStatus(""); setPriority("");
              setCatId(""); setAssigned(""); setSlaStatus("");
            }}
            className="text-sm text-gray-400 hover:text-gray-700 underline"
          >
            Clear filters
          </button>
        )}
        <div className="ml-auto text-xs text-gray-400">
          {rows.length} complaints shown
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {summaryCards.map(card => {
          const isActive = slaStatus === card.filterValue;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() =>
                setSlaStatus(prev =>
                  prev === card.filterValue ? "" : card.filterValue
                )
              }
              className={`text-left w-full bg-white border border-gray-200 rounded-xl p-5
                transition-all cursor-pointer
                ${card.border}
                ${isActive
                  ? card.activeRing
                  : "hover:shadow-md"
                }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className={`text-2xl font-semibold ${card.color}`}>
                    {isLoading ? "..." : card.value}
                  </p>
                  <p className="text-sm text-gray-500 mt-1">{card.label}</p>
                  {isActive && (
                    <p className="mt-1 text-xs text-gray-400">
                      Click again to clear filter
                    </p>
                  )}
                </div>
                <div className={`rounded-lg p-2.5 bg-gray-50 ${card.color}`}>
                  <card.icon size={22} />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="rounded-lg border border-gray-200 bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr>
              {[
                "TICKET","COMPLAINT","UNIT / BLOCK","PRIORITY",
                "ASSIGNED TO","SLA OVERDUE","PROGRESS","ACTION"
              ].map(h => (
                <th key={h}
                  className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-4 py-3 bg-gray-50 border-b border-gray-200 text-left whitespace-nowrap">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={8}
                  className="px-4 py-10 text-center text-gray-400">
                  Loading SLA data...
                </td>
              </tr>
            ) : fetchError ? (
              <tr>
                <td colSpan={8}
                  className="px-4 py-10 text-center text-red-500">
                  {fetchError}
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={8}
                  className="px-4 py-10 text-center text-gray-400">
                  No complaints found
                </td>
              </tr>
            ) : pagedRows.map(row => {
              const isBreach = row.sla_breach === true;
              const { pct, color } = getSlaBar(row);
              const status   = String(row.status ?? "").toUpperCase();
              const priority = String(row.priority ?? "").toUpperCase();
              const isResolved = status === "RESOLVED" || status === "CLOSED";

              return (
                <tr
                  key={String(row.id ?? "")}
                  className="border-b border-gray-100 hover:bg-gray-50 transition-colors cursor-pointer"
                  onClick={() => navigate(
                    `/complaints/${String(row.id ?? "")}`
                  )}
                >
                  <td className={`px-4 py-3 ${isBreach ? "border-l-4 border-l-red-500" : "border-l-4 border-l-transparent"}`}>
                    <p className="font-mono text-xs text-blue-600 whitespace-nowrap">
                      {String(row.ticket_number ?? "")}
                    </p>
                    <span className={`mt-1 inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${isBreach ? "bg-red-50 text-red-700 border border-red-200" : pct >= 75 ? "bg-orange-50 text-orange-700 border border-orange-200" : "bg-green-50 text-green-700 border border-green-200"}`}>
                      {isBreach ? "Breached" : pct >= 75 ? "At Risk" : "On Track"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-sm font-medium text-gray-800 truncate">
                      {String(row.title ?? "")}
                    </p>
                    <span className="mt-0.5 inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-gray-100 text-gray-600">
                      {String(row.category_name ?? "—")}
                    </span>
                    <p className="text-xs text-gray-400 mt-0.5">
                      Raised: {formatDate(row.created_at)}
                    </p>
                    {row.raised_by_name ? (
                      <p className="text-xs text-gray-400">
                        {String(row.raised_by_name)}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 text-sm text-gray-600">
                      <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12"
                           viewBox="0 0 24 24" fill="none" stroke="currentColor"
                           strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                           className="text-gray-400 shrink-0">
                        <path d="m3 9 9-7 9 7"/><path d="M9 22V12h6v10"/><path d="M21 22H3"/>
                      </svg>
                      <span>
                        {String(row.unit_number ?? "—")}
                        {row.block_name ? ` · ${String(row.block_name)}` : ""}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${PRIORITY_COLORS[priority] ?? "bg-gray-100 text-gray-600 border border-gray-200"}`}>
                      {priority}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 text-sm text-gray-600">
                      <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12"
                           viewBox="0 0 24 24" fill="none" stroke="currentColor"
                           strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                           className="text-gray-400 shrink-0">
                        <path d="M20 21a8 8 0 0 0-16 0"/><circle cx="12" cy="7" r="4"/>
                      </svg>
                      <span>{String(row.assigned_to_name ?? "Unassigned")}</span>
                    </div>
                    <span className="hidden">{STATUS_COLORS[status]}</span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {isBreach ? (
                      <>
                        <p className="text-sm font-medium text-red-600">
                          {formatHours(row.hours_overdue)} overdue
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {formatHours(row.hours_elapsed)} elapsed
                        </p>
                        {row.sla_due && (
                          <p className="text-xs text-gray-400 mt-0.5">
                            Due: {new Date(String(row.sla_due)).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })}
                          </p>
                        )}
                      </>
                    ) : (
                      <>
                        {row.sla_due && (
                          <p className="text-xs text-gray-400 mt-0.5">
                            Due: {new Date(String(row.sla_due)).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })}
                          </p>
                        )}
                      </>
                    )}
                  </td>
                  <td className="px-4 py-3 min-w-[120px]">
                    <div className="w-20 h-1.5 bg-gray-100 rounded-full">
                      <div
                        className={`h-1.5 rounded-full ${color}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      {Math.round(pct)}%
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={e => {
                        e.stopPropagation();
                        navigate(`/complaints/${String(row.id ?? "")}`);
                      }}
                      className="border border-gray-200 bg-white text-gray-600 text-xs px-3 py-1.5 rounded-lg hover:bg-gray-50 hover:border-gray-300 transition-colors"
                    >
                      View
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!isLoading && rows.length > 0 && (
          <div className="border-t border-gray-100 px-4 py-2
                          text-xs text-gray-400">
            {breachedRows.length} breached •
            {atRiskRows.length} at risk •
            {onTrackRows.length} on track •
            {rows.length} total
          </div>
        )}
      </div>
      {rows.length > 0 && (
        <Pagination
          page={page}
          pageSize={pageSize}
          total={rows.length}
          onPageChange={setPage}
          onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
          itemLabel="complaints"
        />
      )}
    </div>
  );
}
