import { Button, DataTable, Select, StatusBadge } from "@ams/ui";
import { Pagination } from "../../shared/components/Pagination";
import { normalizeList } from "@ams/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, LogOut, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { visitorsApi } from "@/api/visitors.api";
import { useScope } from "@/app/scope/ScopeProvider";


const TYPE_COLORS: Record<string, string> = {
  WALK_IN:      "bg-blue-100 text-blue-700",
  PRE_APPROVED: "bg-purple-100 text-purple-700",
  RECURRING:    "bg-green-100 text-green-700",
  DELIVERY:     "bg-amber-100 text-amber-700",
  VENDOR:       "bg-gray-100 text-gray-700",
  STAFF:        "bg-teal-100 text-teal-700",
  GUEST:        "bg-sky-100 text-sky-700",
  RELATIVE:     "bg-pink-100 text-pink-700",
  SERVICE:      "bg-indigo-100 text-indigo-700",
};

const OVERSTAY_THRESHOLD_MS = 4 * 60 * 60 * 1000;

function CheckOutButton({ id }: { id: string }) {
  const { queryParams } = useScope();
  const qc = useQueryClient();
  const mut = useMutation({
    mutationFn: () => visitorsApi.checkOut(id, { society_id: queryParams.society_id }),
    onSuccess: () => {
      toast.success("Visitor checked out");
      qc.invalidateQueries({ queryKey: ["visitors-logs"] });
      qc.invalidateQueries({ queryKey: ["guard-visitors"] });
      qc.invalidateQueries({ queryKey: ["visitors-security"] });
      qc.invalidateQueries({ queryKey: ["visitors-dashboard"] });
    },
    onError: () => toast.error("Checkout failed"),
  });

  return (
    <Button variant="secondary" className="h-8 px-3 text-xs" onClick={() => mut.mutate()} disabled={mut.isPending}>
      <LogOut size={12} className="mr-1" />Exit
    </Button>
  );
}

function isOverstayed(row: Record<string, unknown>) {
  const status = String(row.status ?? "").toUpperCase();
  const checkInAt = row.check_in_at ? new Date(String(row.check_in_at)).getTime() : 0;
  return status === "CHECKED_IN" && checkInAt > 0 && Date.now() - checkInAt > OVERSTAY_THRESHOLD_MS;
}

export function VisitorLogsPage() {
  const { queryParams } = useScope();
  const qc = useQueryClient();
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  useEffect(() => {
    setPage(1);
  }, [queryParams.society_id]);

  const statusFilter = status === "OVERSTAYED" ? "CHECKED_IN" : status || undefined;

  const [page,     setPage]     = useState(1);
  const [pageSize, setPageSize] = useState(10);


  const { data: raw, isLoading, isError, error } = useQuery({
    queryKey: ["visitors-logs", queryParams, type, status, dateFrom, dateTo, page, pageSize],
    queryFn: () => visitorsApi.getAll({
      ...queryParams,
      visitor_type: type || undefined,
      status: statusFilter,
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
      page,
      page_size: pageSize,
    }),
    enabled: Boolean(queryParams.society_id),
    retry: false,
  });

  // Surface query failures instead of silently rendering an empty table — a failed
  // request (e.g. a 400 from a stale/unsupported query param) previously looked
  // identical to "no visitors found".
  useEffect(() => {
    if (isError) {
      const message = (error as any)?.response?.data?.message ?? "Failed to load visitor logs";
      toast.error(message);
    }
  }, [isError, error]);

  const fetchedRows = normalizeList<Record<string, unknown>>(
    (raw as any)?.data?.data?.data ?? (raw as any)?.data?.data ?? raw?.data ?? raw
  );

  const rows = status === "OVERSTAYED"
    ? fetchedRows.filter(isOverstayed)
    : fetchedRows;

  const pagination = (raw as any)?.data?.data?.meta?.pagination ?? (raw as any)?.data?.meta?.pagination ?? (raw as any)?.meta?.pagination ?? { total: rows.length };
  const totalRows = Number(pagination.total ?? rows.length);

  const handleExport = () => {
    if (!rows.length) { toast.error("No data to export"); return; }
    const headers = ["visitor_name", "visitor_type", "unit_number", "purpose", "check_in_at", "check_out_at", "status"];
    const csv = [
      headers.join(","),
      ...rows.map((r) => headers.map((h) => `"${String(r[h] ?? "")}"`).join(",")),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "visitors_export.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const text = ev.target?.result as string;
      const lines = text.trim().split("\n");
      const headers = lines[0].split(",").map((h) => h.replace(/"/g, "").trim());
      let success = 0, failed = 0;
      for (const line of lines.slice(1)) {
        const values = line.split(",").map((v) => v.replace(/"/g, "").trim());
        const row: Record<string, string> = {};
        headers.forEach((h, i) => (row[h] = values[i] ?? ""));
        try {
          await visitorsApi.createVisitor({
            society_id: queryParams.society_id,
            visitor_name: row.visitor_name,
            visitor_type: row.visitor_type || "WALK_IN",
            visitor_mobile: row.visitor_mobile || undefined,
            purpose: row.purpose || undefined,
            vehicle_number: row.vehicle_number || undefined,
          });
          success++;
        } catch {
          failed++;
        }
      }
      toast.success(`Imported ${success} visitors${failed ? `, ${failed} failed` : ""}`);
      qc.invalidateQueries({ queryKey: ["visitors-logs"] });
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-gray-500">Visitor & Security / Visitor Logs</p>
          <h1 className="text-2xl font-bold text-gray-900">Visitor Logs</h1>
          <p className="mt-1 text-sm text-gray-500">{totalRows} visitor entries</p>
        </div>
        <div className="flex gap-2">
          <label className="cursor-pointer">
            <input type="file" accept=".csv" className="hidden" onChange={handleImport} />
            <button type="button" className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-gray-200 bg-white px-3 text-sm font-semibold transition hover:bg-gray-50 disabled:pointer-events-none disabled:opacity-50">
              <Upload size={15} className="mr-1" />Import
            </button>
          </label>
          <Button variant="secondary" onClick={handleExport}>
            <Download size={15} className="mr-1" />Export
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">


        <Select className="w-44" value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}>

          <option value="">All Types</option>
          <option value="WALK_IN">Walk-In</option>
          <option value="PRE_APPROVED">Pre-Approved</option>
          <option value="RECURRING">Recurring</option>
          <option value="DELIVERY">Delivery</option>
          <option value="VENDOR">Vendor</option>
          <option value="STAFF">Staff</option>
          <option value="GUEST">Guest</option>
          <option value="RELATIVE">Relative</option>
          <option value="SERVICE">Service</option>
        </Select>

        <Select className="w-44" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>

          <option value="">All Status</option>
          <option value="PENDING">Pending</option>
          <option value="CHECKED_IN">Checked In</option>
          <option value="CHECKED_OUT">Checked Out</option>
          <option value="REJECTED">Rejected</option>
          <option value="EXPIRED">Expired</option>
          <option value="OVERSTAYED">Overstayed</option>
        </Select>
        <input
          type="date"
          className="h-10 rounded-md border border-gray-200 px-3 text-sm outline-none focus:border-blue-400"
          value={dateFrom}

          onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}

        />
        <input
          type="date"
          className="h-10 rounded-md border border-gray-200 px-3 text-sm outline-none focus:border-blue-400"
          value={dateTo}

          onChange={(e) => { setDateTo(e.target.value); setPage(1); }}

        />
      </div>

      {isError ? (
        <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Unable to load visitor logs for the selected scope. Please try another society/block or refresh the page.
        </div>
      ) : null}

      <DataTable
        title="Visitor Log"
        rows={rows}
        isLoading={isLoading}
        columns={[
          { key: "visitor_name", header: "NAME" },
          {
            key: "visitor_type", header: "TYPE",
            render: (row) => (
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${TYPE_COLORS[String(row.visitor_type ?? "")] ?? "bg-gray-100 text-gray-700"}`}>
                {String(row.visitor_type ?? "-")}
              </span>
            )
          },
          { key: "unit_number", header: "UNIT" },
          { key: "purpose", header: "PURPOSE" },
          { key: "check_in_at", header: "CHECK-IN" },
          { key: "check_out_at", header: "CHECK-OUT", render: (row) => <span>{String(row.check_out_at ?? "—")}</span> },
          {
            key: "status",
            header: "STATUS",
            render: (row) => {
              const value = isOverstayed(row) ? "OVERSTAYED" : String(row.status ?? "");
              return <StatusBadge value={value} />;
            }
          },
          {
            key: "actions",
            header: "ACTIONS",
            render: (row) => {
              const currentStatus = String(row.status ?? "").toUpperCase();
              if (currentStatus === "CHECKED_IN") {
                return <CheckOutButton id={String(row.id)} />;
              }
              return null;
            }
          },
        ]}
      />


      <Pagination
        page={page}
        pageSize={pageSize}
        total={totalRows}
        onPageChange={setPage}
        onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
        itemLabel="visitor entries"
      />

    </div>
  );
}
