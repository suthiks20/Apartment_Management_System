import { Card, DataTable, Button, Input } from "@ams/ui";
import { normalizeList } from "@ams/utils";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Download, Search, Filter } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { patrolApi } from "@/api/patrol.api";
import { useScope } from "@/app/scope/ScopeProvider";

export function PatrolCompletedPage() {
  const navigate = useNavigate();
  const { queryParams } = useScope();
  const [filters, setFilters] = useState({ 
    search: "", 
    guard: "",
    date_from: "",
    date_to: "",
    page: 1 
  });

  const { data: raw, isLoading, error } = useQuery({
    queryKey: ["patrol-completed", queryParams, filters],
    queryFn: () => patrolApi.getHistory({
      society_id: queryParams.society_id,
      status: "COMPLETED",
      guard_id: filters.guard || undefined,
      date_from: filters.date_from || undefined,
      date_to: filters.date_to || undefined,
      page: filters.page,
      page_size: 20
    }),
    retry: false,
  });

  const response = (raw as any)?.data ?? {};
  const patrols = normalizeList<Record<string, unknown>>(response?.data ?? response);
  const pagination = response?.pagination ?? response?.meta?.pagination ?? {
    total: patrols.length,
    page: filters.page,
    page_size: 20,
    total_pages: 1
  };
  const errorDetails = (() => {
    const apiError = error as { response?: { status?: number; data?: { message?: string; error?: string } }; message?: string } | null;
    return {
      status: apiError?.response?.status,
      data: apiError?.response?.data,
      message: apiError?.response?.data?.message || apiError?.response?.data?.error || apiError?.message || "Unable to load completed patrols"
    };
  })();

  if (error) {
    console.error("Completed patrols API error", errorDetails);
  }

  const exportData = () => {
    if (!patrols || patrols.length === 0) {
      toast.error("No data to export");
      return;
    }

    const headers = ["Guard Name", "Route", "Start Time", "End Time", "Total Checkpoints", "Completion Status"];
    const rows = patrols.map((p: Record<string, unknown>) => [
      p.guard_name || "N/A",
      p.route_name || "N/A",
      new Date(p.started_at as string).toLocaleString(),
      p.completed_at ? new Date(p.completed_at as string).toLocaleString() : "N/A",
      p.total_points || 0,
      p.patrol_status
    ]);

    const csv = [
      headers.join(","),
      ...rows.map((r: unknown[]) => r.map((cell: unknown) => `"${cell}"`).join(","))
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `completed-patrols-${new Date().toISOString().split("T")[0]}.csv`;
    link.click();
    toast.success("Exported successfully");
  };

  if (error) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" onClick={() => navigate("/visitors/patrol")} className="h-10 w-10"><ArrowLeft size={16} /></Button>
          <h1 className="text-2xl font-bold">Completed Patrols</h1>
        </div>
        <Card className="p-8 text-center">
          <p className="text-red-600 font-medium">Unable to load completed patrols</p>
          <p className="text-sm text-gray-500 mt-1">{errorDetails.message}</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" onClick={() => navigate("/visitors/patrol")} className="h-10 w-10"><ArrowLeft size={16} /></Button>
          <div>
            <p className="text-sm text-gray-500">Visitor & Security / Patrol</p>
            <h1 className="text-2xl font-bold">Completed Patrols</h1>
            <p className="text-sm text-gray-500 mt-1">Finished patrol sessions</p>
          </div>
        </div>
        <Button variant="secondary" className="px-4" onClick={exportData}><Download size={16} className="mr-2" /> Export</Button>
      </div>

      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center gap-2 border rounded-lg px-3">
            <Search size={16} className="text-gray-400" />
            <Input
              type="text"
              placeholder="Guard ID..."
              value={filters.guard}
              onChange={(e) => setFilters({...filters, guard: e.target.value, page: 1})}
              className="border-0 outline-none"
            />
          </div>
          <Input
            type="date"
            value={filters.date_from}
            onChange={(e) => setFilters({...filters, date_from: e.target.value, page: 1})}
            placeholder="From date"
          />
          <Input
            type="date"
            value={filters.date_to}
            onChange={(e) => setFilters({...filters, date_to: e.target.value, page: 1})}
            placeholder="To date"
          />
          <Button
            variant="secondary"
            onClick={() => setFilters({search: "", guard: "", date_from: "", date_to: "", page: 1})}
            className="w-full"
          >
            <Filter size={14} className="mr-2" /> Clear Filters
          </Button>
        </div>
      </Card>

      {patrols.length === 0 && !isLoading ? (
        <Card className="p-8 text-center">
          <p className="text-gray-600 font-medium">No completed patrols found</p>
          <p className="text-sm text-gray-500 mt-1">Adjust your filters and try again</p>
        </Card>
      ) : (
        <DataTable
          title={`Completed Patrols (${pagination.total || 0} total)`}
          rows={patrols}
          isLoading={isLoading}
          columns={[
            { key: "guard_name", header: "GUARD NAME" },
            { key: "route_name", header: "ROUTE", render: (r) => String(r.route_name ?? "N/A") },
            {
              key: "started_at",
              header: "START TIME",
              render: (r) => new Date(r.started_at as string).toLocaleString()
            },
            {
              key: "completed_at",
              header: "END TIME",
              render: (r) => r.completed_at ? new Date(String(r.completed_at)).toLocaleString() : "N/A"
            },
            {
              key: "total_points",
              header: "TOTAL CHECKPOINTS",
              render: (r) => Number(r.total_points ?? 0)
            },
            {
              key: "completion_pct",
              header: "COMPLETION",
              render: (r) => (
                <div className="flex items-center gap-2">
                  <div className="w-16 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-green-500 rounded-full"
                      style={{ width: `${Number(r.completion_pct ?? 0)}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium">{Number(r.completion_pct ?? 0)}%</span>
                </div>
              )
            },
          ]}
        />
      )}
    </div>
  );
}
