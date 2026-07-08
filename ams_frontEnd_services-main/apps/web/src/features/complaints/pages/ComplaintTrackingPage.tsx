import { Button, Select, StatusBadge } from "@ams/ui";
import { Pagination } from "../../shared/components/Pagination";
import { normalizeList } from "@ams/utils";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpDown, Download } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { complaintsApi } from "@/api/complaints.api";
import { useScope } from "@/app/scope/ScopeProvider";

const PRIORITY_COLORS: Record<string, string> = {
  CRITICAL: "bg-red-50 text-red-700 border border-red-200",
  HIGH:     "bg-orange-50 text-orange-700 border border-orange-200",
  MEDIUM:   "bg-amber-50 text-amber-700 border border-amber-200",
  LOW:      "bg-gray-100 text-gray-600 border border-gray-200",
};

const STATUS_COLORS: Record<string, string> = {
  OPEN:        "bg-blue-50 text-blue-700 border border-blue-200",
  ASSIGNED:    "bg-blue-50 text-blue-700 border border-blue-200",
  IN_PROGRESS: "bg-orange-50 text-orange-700 border border-orange-200",
  RESOLVED:    "bg-green-50 text-green-700 border border-green-200",
  CLOSED:      "bg-gray-100 text-gray-500 border border-gray-200",
  ESCALATED:   "bg-red-50 text-red-700 border border-red-200",
};

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day:    "2-digit",
    month:  "short",
    year:   "numeric",
    hour:   "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export function ComplaintTrackingPage() {
  const { queryParams, society } = useScope();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [search,      setSearch]      = useState("");
  const [status,      setStatus]      = useState("");
  const [complaintType, setComplaintType] = useState(
    (location.state as { complaintType?: string } | null)?.complaintType ?? ""
  );
  const [priority,    setPriority]    = useState("");
  const [escalated,   setEscalated]   = useState(searchParams.get("escalated") ?? "");
  const [slaStatus,   setSlaStatus]   = useState(searchParams.get("sla_status") ?? "");
  const [assigned,    setAssigned]    = useState("");
  const [catId,       setCatId]       = useState("");
  const [unitSearch,  setUnitSearch]  = useState("");
  const [createdDate, setCreatedDate] = useState("");
  const [fetchError, setFetchError]   = useState<string | null>(null);
  const [blockFilter, setBlockFilter] = useState(searchParams.get("block_name") ?? "");
  const [floorFilter, setFloorFilter] = useState(searchParams.get("floor") ?? "");
  const [page,     setPage]     = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Clear location state after seeding so refresh doesn't re-apply the filter
  useEffect(() => {
    if ((location.state as { complaintType?: string } | null)?.complaintType) {
      window.history.replaceState({}, "");
    }
  }, []);

  // Pre-populate filters from URL query params (dashboard card clicks)
  useEffect(() => {
    const statusParam = searchParams.get("status");
    const priorityParam = searchParams.get("priority");
    const slaBreachParam = searchParams.get("sla_breach");
    const escalatedParam = searchParams.get("escalated");

    setStatus(statusParam ? statusParam.toUpperCase() : "");
    setPriority(priorityParam ? priorityParam.toUpperCase() : "");
    if (slaBreachParam === "true") {
      // SLA breach query param is supported by backend via the same filter key.
    }
    setEscalated(escalatedParam ?? "");
  }, [searchParams]);

  // Categories for the dropdown filter
  const societyId = queryParams?.society_id ?? society?.society_id ?? 1;
  const validSocietyId = typeof societyId === 'number' ? societyId : Number(societyId);

  const { data: catRaw } = useQuery({
    queryKey: ["complaint-categories-filter", validSocietyId],
    queryFn: async () => {
      const res = await complaintsApi.getCategories({ society_id: validSocietyId });
      return res?.data ?? res;
    },
    enabled: Boolean(validSocietyId),
  });
  const categories: Record<string, unknown>[] = Array.isArray(catRaw)
    ? catRaw
    : (catRaw as Record<string, unknown[]> | null)?.data ?? [];

  // Complaints with server-side filters
  const { data: raw, isLoading } = useQuery({
    queryKey: ["complaints-tracking", validSocietyId, status, priority, escalated, slaStatus, assigned, complaintType, catId, unitSearch, createdDate, search, floorFilter],
    queryFn: () => complaintsApi.getAll({
      society_id: validSocietyId,
      status:         status       || undefined,
      priority:       priority     || undefined,
      escalated:      escalated    || undefined,
      sla_breach:     slaStatus === "breached" ? "true" : undefined,
      assigned:       assigned === "assigned" ? "true" : assigned === "unassigned" ? "false" : undefined,
      complaint_type: complaintType || undefined,
      cat_id:         catId        || undefined,
      unit_number:    unitSearch   || undefined,
      created_date:   createdDate  || undefined,
      search:         search       || undefined,
      floor:          floorFilter  || undefined,
      page: 1,
      page_size: 99999,
    }),
    retry: false,
    enabled: Boolean(validSocietyId),
    onError: (err: unknown) => {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
        ?? (err as Error)?.message
        ?? "Unable to load complaints";
      setFetchError(message);
    },
    onSuccess: () => setFetchError(null),
  } as any);

  const allComplaints = normalizeList<Record<string, unknown>>((raw as { data?: unknown } | undefined)?.data ?? raw);
  const availableBlocks = useMemo(() => {
    if (!allComplaints?.length) return [];
    const blocks = allComplaints
      .map((c) => {
        const unit = String(c.unit ?? c.unit_number ?? "");
        const match = unit.match(/^([A-Z]+)-/);
        return match ? match[1] : null;
      })
      .filter((block): block is string => Boolean(block));
    return ["All", ...Array.from(new Set(blocks)).sort()];
  }, [allComplaints]);

  let rows = allComplaints;

  // SLA status client-side filtering — must run before block filter
  if (slaStatus === "breached") {
    rows = rows.filter((r) => r.sla_breach === true);
  } else if (slaStatus === "at_risk") {
    rows = rows.filter((r) => {
      if (r.sla_breach) return false;
      const statusValue = String(r.status ?? "").toLowerCase();
      if (statusValue === "resolved" || statusValue === "closed") return false;
      const elapsed = Number(r.hours_elapsed ?? (r.created_at ? (Date.now() - new Date(String(r.created_at)).getTime()) / 3600000 : 0));
      const slaHours = Number(r.sla_hours ?? 48);
      const pct = slaHours > 0 ? (elapsed / slaHours) * 100 : 0;
      return pct >= 75;
    });
  } else if (slaStatus === "on_track") {
    rows = rows.filter((r) => {
      if (r.sla_breach === true) return false;
      const statusValue = String(r.status ?? "").toLowerCase();
      if (statusValue === "resolved" || statusValue === "closed") return false;
      const elapsed = Number(r.hours_elapsed ?? (r.created_at ? (Date.now() - new Date(String(r.created_at)).getTime()) / 3600000 : 0));
      const slaHours = Number(r.sla_hours ?? 48);
      const pct = slaHours > 0 ? (elapsed / slaHours) * 100 : 0;
      return pct < 75;
    });
  }

  if (blockFilter && blockFilter !== "All") {
    rows = rows.filter((r) => {
      const unit = String(r.unit ?? r.unit_number ?? "");
      return unit.startsWith(blockFilter + "-");
    });
  }

  const pagedRows = rows.slice((page - 1) * pageSize, page * pageSize);

  const handleExport = () => {
    const csv = [
      ["Ticket", "Title", "Category", "Priority", "Status", "Unit", "Assigned", "Created", "SLA Due"],
      ...rows.map(r => [
        String(r.ticket_number ?? ""),
        String(r.title ?? ""),
        String(r.category_name ?? ""),
        String(r.priority ?? ""),
        String(r.status ?? ""),
        String(r.unit_number ?? ""),
        String(r.assigned_to_name ?? "Unassigned"),
        String(r.created_at ?? ""),
        String(r.sla_due ?? ""),
      ])
    ].map(row => row.map(v => `"${v.replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href = url; a.download = "complaints.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  const clearFilters = () => {
    setSearch("");
    setStatus("");
    setPriority("");
    setEscalated("");
    setSlaStatus("");
    setAssigned("");
    setCatId("");
    setUnitSearch("");
    setCreatedDate("");
    setBlockFilter("");
    setFloorFilter("");
    setComplaintType("");
    setPage(1);
    setFetchError(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-gray-500">Complaints / Complaint Tracking</p>
          <h1 className="text-2xl font-bold text-gray-900">Complaint Tracking</h1>
          <p className="mt-1 text-sm text-gray-500">{rows.length} complaints</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={clearFilters}>
            Clear filters
          </Button>
          <Button variant="secondary" onClick={handleExport}>
            <Download size={15} className="mr-1" />Export
          </Button>
        </div>
      </div>

      {/* Filter Row 1: Search + primary filters */}
      <div className="flex flex-wrap items-center gap-3 mb-3">
        <div className="relative flex-1 min-w-[180px]">
          <span className="absolute inset-y-0 left-3 flex items-center
                           pointer-events-none text-gray-400">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"
                 viewBox="0 0 24 24" fill="none" stroke="currentColor"
                 strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
          </span>
          <input
            type="text"
            placeholder="Search ticket, title, category, unit..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="h-10 w-full rounded-lg border border-gray-300 bg-white
                       py-2.5 pl-9 pr-4 text-sm text-gray-700
                       placeholder:text-gray-400
                       focus:border-blue-400 focus:outline-none
                       focus:ring-2 focus:ring-blue-100
                       transition-all"
          />
        </div>
        <Select className="h-10 min-w-[130px] max-w-[180px] rounded-lg border border-gray-300 bg-white text-sm text-gray-700" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All Status</option>
          <option value="OPEN">Open</option>
          <option value="ASSIGNED">Assigned</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="RESOLVED">Resolved</option>
          <option value="CLOSED">Closed</option>
        </Select>
        <Select className="h-10 min-w-[130px] max-w-[180px] rounded-lg border border-gray-300 bg-white text-sm text-gray-700" value={priority} onChange={(e) => { setPriority(e.target.value); setPage(1); }}>
          <option value="">All Priority</option>
          <option value="CRITICAL">Critical</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
        </Select>
        <select
          value={complaintType}
          onChange={(e) => { setComplaintType(e.target.value); setPage(1); }}
          className="h-10 min-w-[130px] max-w-[180px] rounded-lg border border-gray-300 bg-white
                     px-3 py-2 text-sm text-gray-700
                     focus:outline-none focus:ring-2
                     focus:ring-blue-100 focus:border-blue-400
                     transition-all"
        >
          <option value="">All Types</option>
          <option value="USER">User Complaint</option>
          <option value="MANAGEMENT">Management Complaint</option>
        </select>
        <Select className="h-10 min-w-[130px] max-w-[180px] rounded-lg border border-gray-300 bg-white text-sm text-gray-700" value={escalated} onChange={(e) => { setEscalated(e.target.value); setPage(1); }}>
          <option value="">All Escalation</option>
          <option value="true">Escalated Only</option>
        </Select>
      </div>

      {/* Filter Row 2: Secondary filters */}
      <div className="flex flex-wrap items-center gap-3 mb-3">
        <Select className="h-10 min-w-[130px] max-w-[180px] rounded-lg border border-gray-300 bg-white text-sm text-gray-700" value={slaStatus} onChange={(e) => { setSlaStatus(e.target.value); setPage(1); }}>
          <option value="">All SLA Status</option>
          <option value="breached">SLA Breached</option>
          <option value="at_risk">At Risk (&gt;75%)</option>
          <option value="on_track">On Track</option>
        </Select>
        <Select className="h-10 min-w-[130px] max-w-[180px] rounded-lg border border-gray-300 bg-white text-sm text-gray-700" value={assigned} onChange={(e) => { setAssigned(e.target.value); setPage(1); }}>
          <option value="">All Assigned</option>
          <option value="unassigned">Unassigned</option>
          <option value="assigned">Assigned</option>
        </Select>
        <Select className="h-10 min-w-[150px] max-w-[180px] rounded-lg border border-gray-300 bg-white text-sm text-gray-700" value={catId} onChange={(e) => { setCatId(e.target.value); setPage(1); }}>
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={String(c.id ?? "")} value={String(c.id ?? "")}>
              {String(c.category_name ?? "")}
            </option>
          ))}
        </Select>
        <input
          className="h-10 min-w-[130px] max-w-[180px] rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Unit number"
          value={unitSearch}
          onChange={(e) => { setUnitSearch(e.target.value); setPage(1); }}
        />
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-500 whitespace-nowrap">Created date (dd/mm/yyyy)</label>
          <input
            type="date"
            className="h-10 min-w-[150px] max-w-[180px] rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={createdDate}
            onChange={(e) => { setCreatedDate(e.target.value); setPage(1); }}
          />
        </div>
        <button className="flex h-10 items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50">
          <ArrowUpDown size={14} />
        </button>
      </div>

      {availableBlocks.length > 1 && (
        <div className="flex flex-wrap gap-2 mb-4">
          {availableBlocks.map((block) => (
            <button
              key={block}
              onClick={() => {
                setBlockFilter(block === "All" ? "" : block);
                setPage(1);
              }}
              className={`px-3 py-1 rounded-full text-sm font-medium
                border transition-colors
                ${
                  (block === "All" && !blockFilter) ||
                  block === blockFilter
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-white text-gray-600 border-gray-300 hover:border-blue-400 hover:text-blue-600"
                }`}
            >
              {block === "All" ? "All Blocks" : `Block ${block}`}
            </button>
          ))}
        </div>
      )}

      {/* Table */}
      <div className="rounded-lg border border-gray-200 bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr>
              {["TICKET","COMPLAINT","UNIT / BLOCK","PRIORITY","ASSIGNED TO","SLA STATUS","ACTION"].map(h => (
                <th key={h} className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-4 py-3 bg-gray-50 border-b border-gray-200 text-left whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">Loading...</td></tr>
            ) : fetchError ? (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-red-500">{fetchError}</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">No records found</td></tr>
            ) : pagedRows.map((row) => (
              <tr
                key={String(row.id ?? "")}
                className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
              >
                <td className={`px-4 py-3 ${String(row.is_escalated) === 'true' ? 'border-l-4 border-l-red-500' : 'border-l-4 border-l-transparent'}`}>
                  <button
                    onClick={() => navigate(`/complaints/${String(row.id ?? "")}`)}
                    className="font-mono text-xs text-blue-600 hover:underline"
                  >
                    {String(row.ticket_number ?? "")}
                  </button>
                  <div className="mt-1">
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLORS[String(row.is_escalated) === 'true' ? "ESCALATED" : String(row.status ?? "").toUpperCase()] ?? "bg-gray-100 text-gray-500 border border-gray-200"}`}>
                      {String(row.is_escalated) === 'true' ? "ESCALATED" : String(row.status ?? "")}
                    </span>
                    <span className="hidden"><StatusBadge value={row.status} /></span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <p className="text-sm font-medium text-gray-800">{String(row.title ?? "")}</p>
                  <span className="mt-0.5 inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-gray-100 text-gray-600">
                    {String(row.category_name ?? "â€”")}
                  </span>
                  <p className="text-xs text-gray-400 mt-0.5">Raised: {formatDateTime(row.created_at as string)}</p>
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
                      {String(row.unit_number ?? "â€”")}
                      {row.block_name ? ` Â· ${String(row.block_name)}` : ""}
                    </span>
                  </div>
                </td>
                <td className="hidden p-0">
                  <span className="hidden">
                    {String(row.category_name ?? "—")}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${PRIORITY_COLORS[String(row.priority ?? "")] ?? "bg-gray-100 text-gray-600 border border-gray-200"}`}>
                    {String(row.priority ?? "")}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {row.assigned_to_name ? (
                    <div className="flex items-center gap-1 text-sm text-gray-600">
                      <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12"
                           viewBox="0 0 24 24" fill="none" stroke="currentColor"
                           strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                           className="text-gray-400 shrink-0">
                        <path d="M20 21a8 8 0 0 0-16 0"/><circle cx="12" cy="7" r="4"/>
                      </svg>
                      <span>{String(row.assigned_to_name)}</span>
                    </div>
                  ) : (
                    <span className="text-xs text-gray-400 italic">Unassigned</span>
                  )}
                  <div className="hidden">
                    <StatusBadge value={row.status} />
                    {(() => {
                      const elapsed = Number(row.hours_elapsed ?? (row.created_at ? (Date.now() - new Date(String(row.created_at)).getTime()) / 3600000 : 0));
                      const slaHours = Number(row.sla_hours ?? 48);
                      const pct = slaHours > 0 ? (elapsed / slaHours) * 100 : 0;
                      const statusValue = String(row.status ?? "").toLowerCase();
                      const isResolved = statusValue === "resolved" || statusValue === "closed";
                      if (row.sla_breach || (!isResolved && pct >= 100)) {
                        return (
                          <span className="ml-1 rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-600 border border-red-200">
                            ⚠ SLA
                          </span>
                        );
                      }
                      if (!isResolved && pct >= 75) {
                        return (
                          <span className="ml-1 rounded-full bg-orange-50 px-2 py-0.5 text-xs font-medium text-orange-700 border border-orange-200">
                            ⏰ Risk
                          </span>
                        );
                      }
                      return null;
                    })()}
                    {(String(row.is_escalated) === 'true' || escalated === 'true') && (
                      <span className="ml-1 rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700 border border-red-200">
                        ⬆ ESC
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3">
                  {(() => {
                    const elapsed = Number(row.hours_elapsed ?? (row.created_at ? (Date.now() - new Date(String(row.created_at)).getTime()) / 3600000 : 0));
                    const slaHours = Number(row.sla_hours ?? 48);
                    const pct = slaHours > 0 ? (elapsed / slaHours) * 100 : 0;
                    const statusValue = String(row.status ?? "").toLowerCase();
                    const isResolved = statusValue === "resolved" || statusValue === "closed";
                    if (row.sla_breach || (!isResolved && pct >= 100)) {
                      return (
                        <>
                          <span className="text-xs font-medium text-red-600">
                            ⚠ SLA Breached
                          </span>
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
                      );
                    }
                    return (
                      <>
                        <span className="text-xs text-green-600">On Track</span>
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
                    );
                  })()}
                </td>
                <td className="hidden">{String(row.unit_number ?? "—")}</td>
                <td className="hidden">{String(row.assigned_to_name ?? "Unassigned")}</td>
                <td className="hidden">{formatDateTime(row.created_at as string)}</td>
                <td className="hidden">{formatDateTime(row.sla_due as string)}</td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => navigate(`/complaints/${String(row.id ?? "")}`)}
                    className="border border-gray-200 bg-white text-gray-600 text-xs px-3 py-1.5 rounded-lg hover:bg-gray-50 hover:border-gray-300 transition-colors"
                  >
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!isLoading && rows.length > 0 && (
          <div className="border-t border-gray-100 px-4 py-2 text-xs text-gray-400">
            Showing {rows.length} complaints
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
